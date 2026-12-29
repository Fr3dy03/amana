import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useChainData } from "../hooks/useChainData";
import { useWallet } from "../services/wallet";
import { runTx, type TxProgress } from "../services/tx";
import { assetForSac, parseAssetAmount } from "../services/assets";
import { AssetLogo } from "./ui/AssetLogo";
import { Button, FieldLabel, INPUT_CLASSES } from "./ui/controls";
import { TxProgressPanel } from "./ui/tx";

/**
 * Wallet-signed deposit into the fund contract. Any address may deposit an
 * approved asset; the deposit is recorded in that asset's lane only.
 */
export function DepositPanel() {
  const wallet = useWallet();
  const { fund, refresh } = useChainData();
  const sacs = useMemo(() => fund?.assets ?? [], [fund]);

  const [assetSac, setAssetSac] = useState("");
  useEffect(() => {
    if (!assetSac && sacs.length > 0) setAssetSac(sacs[0] ?? "");
  }, [sacs, assetSac]);

  const asset = assetSac ? assetForSac(assetSac) : null;
  const [amountText, setAmountText] = useState("");
  const [progress, setProgress] = useState<TxProgress | null>(null);
  const [busy, setBusy] = useState(false);

  const parsed = useMemo(
    () =>
      asset
        ? parseAssetAmount(asset, amountText)
        : { ok: false as const, error: "Select an approved asset" },
    [asset, amountText],
  );
  const canSubmit = asset !== null && parsed.ok && Boolean(wallet.address) && !busy;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!asset || !parsed.ok || !wallet.address) return;
    setBusy(true);
    setProgress(null);
    try {
      await runTx({
        wallet,
        build: (client) =>
          client.deposit({
            asset: asset.sacAddress,
            from: wallet.address as string,
            amount: parsed.value,
          }),
        onProgress: setProgress,
      });
      setAmountText("");
      await refresh();
    } catch {
      // TxProgressPanel shows the failure or pending state
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-[17px] font-semibold text-[#202923]">Deposit into the fund</h2>
        <p className="mt-1 text-[12.5px] leading-[1.55] text-[#4B544E]">
          Any address may fund the contract. A deposit moves the selected stablecoin from your
          connected wallet into the fund and records it in that asset&apos;s lane only.
        </p>
      </div>

      {!wallet.address ? (
        <div className="space-y-2">
          <Button size="sm" onClick={() => void wallet.connect()} busy={wallet.connecting}>
            Connect wallet to deposit
          </Button>
          <p className="text-[12px] text-[#66706A]">
            Your wallet needs Testnet USDC or EURC and a trustline for the selected asset.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          <fieldset>
            <legend className="text-[13px] font-semibold text-[#202923]">Asset</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {sacs.map((sac) => {
                const a = assetForSac(sac);
                const active = sac === assetSac;
                return (
                  <button
                    key={sac}
                    type="button"
                    onClick={() => setAssetSac(sac)}
                    aria-pressed={active}
                    disabled={busy}
                    className={`inline-flex items-center gap-2 rounded-[6px] border px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? "border-[#27664F] bg-[#DDE8DF] text-[#153D32]"
                        : "border-[#DDE8DF] bg-[#FDFCFA] text-[#4B544E] hover:border-[#B58C50]"
                    }`}
                  >
                    <AssetLogo code={a.code} className="h-4 w-4" />
                    {a.code}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="deposit-amount"
              hint={asset ? `${asset.code} · ${asset.decimals} decimals` : undefined}
            >
              Amount
            </FieldLabel>
            <div className="relative">
              <input
                id="deposit-amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                disabled={busy}
                aria-invalid={amountText.trim().length > 0 && !parsed.ok}
                className={`${INPUT_CLASSES} pr-16 font-mono`}
              />
              {asset && (
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[12px] font-semibold text-[#66706A]">
                  {asset.code}
                </span>
              )}
            </div>
            {amountText.trim().length > 0 && !parsed.ok && (
              <p className="text-[12px] text-[#8A6428]">{parsed.error}</p>
            )}
          </div>

          <Button type="submit" size="sm" busy={busy} disabled={!canSubmit}>
            {asset && parsed.ok ? `Deposit ${amountText.trim()} ${asset.code}` : "Deposit"}
          </Button>
        </form>
      )}

      <TxProgressPanel progress={progress} />

      <p className="text-[12px] leading-[1.55] text-[#66706A]">
        The contract accepts only allowlisted assets and records the deposit against that asset
        only. It requires your wallet signature for the transfer from your address.
      </p>
    </div>
  );
}
