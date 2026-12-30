import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Category } from "@amana/contract-client";
import { StrKey } from "@stellar/stellar-sdk";
import { AppShell } from "../components/layout/AppShell";
import { ErrorLine, TestnetNotice } from "../components/ui/data";
import {
  Button,
  FieldLabel,
  INPUT_CLASSES,
  MONO_INPUT_CLASSES,
} from "../components/ui/controls";
import { TxProgressPanel } from "../components/ui/tx";
import { useChainData, roleFor, statsForAsset } from "../hooks/useChainData";
import { useWallet } from "../services/wallet";
import { runTx, type TxProgress } from "../services/tx";
import { shortAddr } from "../services/format";
import {
  assetForSac,
  formatAssetWithCode,
  parseAssetAmount,
} from "../services/assets";
import { checkRecipientAsset, type RecipientAssetCheck } from "../services/stellar";
import { CATEGORY_LABELS, CONTRACT_ID, POLICY } from "../services/config";

const CATEGORY_OPTIONS = [
  Category.Water,
  Category.Education,
  Category.Health,
  Category.Energy,
  Category.Infrastructure,
  Category.Environment,
  Category.Enterprise,
  Category.Other,
].map((value) => ({
  value,
  label: CATEGORY_LABELS[Category[value] ?? "Other"] ?? "Other",
}));

export function NewDisbursementPage() {
  const wallet = useWallet();
  const { fund, stats, refresh } = useChainData();
  const navigate = useNavigate();

  const approvedSacs = useMemo(() => fund?.assets ?? [], [fund]);
  const [assetSac, setAssetSac] = useState<string>("");
  useEffect(() => {
    if (!assetSac && approvedSacs.length > 0) setAssetSac(approvedSacs[0] ?? "");
  }, [approvedSacs, assetSac]);

  const selectedAsset = assetSac ? assetForSac(assetSac) : null;
  const selectedStats = selectedAsset ? statsForAsset(stats, selectedAsset.sacAddress) : null;

  const [category, setCategory] = useState<number>(Category.Water);
  const [amountText, setAmountText] = useState("");
  const [recipient, setRecipient] = useState("");
  const [purpose, setPurpose] = useState("");
  const [resolution, setResolution] = useState("");
  const [progress, setProgress] = useState<TxProgress | null>(null);
  const [busy, setBusy] = useState(false);
  const [recipientCheck, setRecipientCheck] = useState<RecipientAssetCheck | null>(null);

  const threshold = fund?.threshold ?? POLICY.threshold;
  const role = roleFor(wallet.address, fund);
  const parsedAmount = useMemo(
    () =>
      selectedAsset
        ? parseAssetAmount(selectedAsset, amountText)
        : { ok: false as const, error: "Select an approved settlement asset" },
    [amountText, selectedAsset],
  );

  // Advisory recipient pre-flight: account exists? trustline for the selected asset?
  useEffect(() => {
    const trimmed = recipient.trim();
    if (!selectedAsset || !StrKey.isValidEd25519PublicKey(trimmed)) {
      setRecipientCheck(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkRecipientAsset(trimmed, selectedAsset).then((res) => {
        if (!cancelled) setRecipientCheck(res);
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [recipient, selectedAsset]);

  const errors = useMemo(() => {
    const list: string[] = [];
    if (!selectedAsset) list.push("Select an approved settlement asset.");
    if (!parsedAmount.ok) list.push(parsedAmount.error);
    else if (selectedStats && parsedAmount.value > selectedStats.available && selectedAsset) {
      list.push(
        `Exceeds the fund's available ${selectedAsset.code} balance (${formatAssetWithCode(selectedAsset, selectedStats.available)} available).`,
      );
    }
    if (recipient.trim().length === 0) list.push("Recipient address is required.");
    else if (recipient.trim() === CONTRACT_ID) list.push("Recipient cannot be the fund contract.");
    else if (!StrKey.isValidEd25519PublicKey(recipient.trim())) {
      list.push("Recipient must be a valid Stellar account address (starts with G…).");
    }
    if (purpose.trim().length === 0) list.push("Purpose and justification are required.");
    else if (purpose.trim().length > 200) list.push("Purpose must be 200 characters or fewer.");
    if (resolution.trim().length === 0) list.push("Resolution reference is required.");
    else if (resolution.trim().length > 64) {
      list.push("Resolution reference must be 64 characters or fewer.");
    }
    return list;
  }, [parsedAmount, recipient, purpose, resolution, selectedStats, selectedAsset]);

  const ready = errors.length === 0 && !busy && selectedAsset !== null;

  async function submit() {
    if (!parsedAmount.ok || !wallet.address || !selectedAsset) return;
    setBusy(true);
    try {
      const res = await runTx({
        wallet,
        build: (client) =>
          client.create_disbursement({
            creator: wallet.address as string,
            asset: selectedAsset.sacAddress,
            recipient: recipient.trim(),
            amount: parsedAmount.value,
            category,
            purpose: purpose.trim(),
            resolution_ref: resolution.trim(),
          }),
        onProgress: setProgress,
      });
      const id = res.result.unwrap();
      await refresh();
      window.setTimeout(() => navigate(`/disbursements/${id.toString()}`), 900);
    } catch {
      // TxProgressPanel shows the human-readable failure
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Requests"
      breadcrumb={
        <>
          <Link to="/disbursements" className="hover:text-[#202923]">
            Requests
          </Link>{" "}
          / <span className="font-medium text-[#202923]">New request</span>
        </>
      }
    >
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#202923]">
            New request
          </h1>
        </div>

        <TestnetNotice compact />

        {role.kind === "disconnected" && (
          <div className="max-w-xl rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 space-y-4">
            <p className="text-[13.5px] leading-[1.6] text-[#3A453F]">
              Only the administrator wallet can create requests
              {fund ? (
                <>
                  {" "}
                  (<span className="font-mono text-[12px]">{shortAddr(fund.admin, 5)}</span>)
                </>
              ) : null}
              .
            </p>
            <Button onClick={() => void wallet.connect()} busy={wallet.connecting}>
              Connect wallet
            </Button>
          </div>
        )}

        {role.kind !== "disconnected" && role.kind !== "admin" && (
          <div className="max-w-xl space-y-3">
            <ErrorLine
              message={`This wallet (${shortAddr(wallet.address ?? "", 5)}) is not the administrator.`}
            />
          </div>
        )}

        {role.kind === "admin" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-5">
              <div className="space-y-2">
                <FieldLabel htmlFor="asset">Currency</FieldLabel>
                <select
                  id="asset"
                  value={assetSac}
                  onChange={(e) => setAssetSac(e.target.value)}
                  className={INPUT_CLASSES}
                >
                  {approvedSacs.map((sac) => {
                    const a = assetForSac(sac);
                    return (
                      <option key={sac} value={sac}>
                        {a.code} — {a.name} ({a.fiatCurrency})
                      </option>
                    );
                  })}
                </select>
                {selectedAsset && (
                  <div className="rounded-[6px] bg-[#F7F6F0] px-3.5 py-2.5 text-[12px] leading-[1.55] text-[#4B544E]">
                    <p>
                      <span className="font-semibold text-[#202923]">{selectedAsset.code}</span> ·{" "}
                      {selectedAsset.name} · {selectedAsset.fiatCurrency} · {selectedAsset.network}
                    </p>
                    <details className="mt-1">
                      <summary className="cursor-pointer select-none text-[11.5px] font-medium text-[#66706A] hover:text-[#202923]">
                        Technical details of this asset
                      </summary>
                      <p className="mt-1 break-all font-mono text-[11px]">
                        SAC {selectedAsset.sacAddress}
                      </p>
                      <p className="break-all">Issuer {selectedAsset.issuer}</p>
                    </details>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="category">Expenditure category</FieldLabel>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(Number(e.target.value))}
                  className={INPUT_CLASSES}
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <FieldLabel
                  htmlFor="amount"
                  hint={
                    selectedAsset && selectedStats
                      ? `Available: ${formatAssetWithCode(selectedAsset, selectedStats.available)}`
                      : selectedAsset
                        ? `Available: … ${selectedAsset.code}`
                        : undefined
                  }
                >
                  Amount ({selectedAsset?.code ?? "asset"})
                </FieldLabel>
                <input
                  id="amount"
                  inputMode="decimal"
                  placeholder={selectedAsset?.code === "EURC" ? "8" : "200"}
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  className={`${MONO_INPUT_CLASSES} tabular-nums`}
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="recipient">Recipient wallet address</FieldLabel>
                <input
                  id="recipient"
                  placeholder="G…"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className={MONO_INPUT_CLASSES}
                />
                {recipientCheck && (
                  <p
                    className={`rounded-[6px] px-3.5 py-2.5 text-[12px] leading-[1.5] ${
                      recipientCheck.hasTrustline && recipientCheck.authorized !== false
                        ? "bg-[#DDE8DF] text-[#27664F]"
                        : "bg-[#F7EFDF] text-[#8A6428]"
                    }`}
                  >
                    {recipientCheck.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="purpose" hint={`${purpose.length}/200`}>
                  Purpose and justification
                </FieldLabel>
                <textarea
                  id="purpose"
                  rows={3}
                  maxLength={200}
                  placeholder="Borehole Pump Repair — repair and replacement of a community borehole pump"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className={INPUT_CLASSES}
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="resolution">Community resolution reference</FieldLabel>
                <input
                  id="resolution"
                  placeholder="MBCF-RES-001"
                  maxLength={64}
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className={MONO_INPUT_CLASSES}
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-4">
                <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
                  Summary
                </h2>
                <dl className="space-y-2.5 text-[13.5px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Asset</dt>
                    <dd className="text-[#202923] font-semibold">
                      {selectedAsset ? `${selectedAsset.code} — ${selectedAsset.name}` : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Category</dt>
                    <dd className="text-[#202923]">
                      {CATEGORY_LABELS[Category[category] ?? "Other"] ?? "Other"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Amount</dt>
                    <dd className="font-mono font-medium tabular-nums text-[#202923]">
                      {parsedAmount.ok && selectedAsset
                        ? formatAssetWithCode(selectedAsset, parsedAmount.value)
                        : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Recipient</dt>
                    <dd className="font-mono text-[12px] text-[#202923]">
                      {recipient.trim() ? shortAddr(recipient.trim(), 6) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#4B544E]">Purpose</dt>
                    <dd className="mt-0.5 text-[#202923]">{purpose.trim() || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Resolution ref</dt>
                    <dd className="font-mono text-[12px] text-[#202923]">
                      {resolution.trim() || "—"}
                    </dd>
                  </div>
                </dl>

                {errors.length > 0 && (
                  <ul className="space-y-1 rounded-[6px] border border-[#E9DCC2] bg-[#F7EFDF] px-3.5 py-2.5 text-[12.5px] text-[#8A6428]">
                    {errors.map((e) => (
                      <li key={e}>• {e}</li>
                    ))}
                  </ul>
                )}

                <Button className="w-full" onClick={() => void submit()} disabled={!ready} busy={busy}>
                  Submit for approval — sign in your wallet
                </Button>
                <p className="text-[12px] leading-[1.5] text-[#66706A]">
                  {parsedAmount.ok && selectedAsset
                    ? `Reserves ${formatAssetWithCode(selectedAsset, parsedAmount.value)} · needs ${threshold} of ${fund?.signatories.length ?? 3} approvals.`
                    : `Needs ${threshold} of ${fund?.signatories.length ?? 3} approvals.`}
                </p>
              </div>
              <TxProgressPanel progress={progress} />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
