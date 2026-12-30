import { AppShell } from "../components/layout/AppShell";
import { ErrorLine, MetricItem, TestnetNotice } from "../components/ui/data";
import { CopyButton } from "../components/ui/controls";
import { DepositPanel } from "../components/DepositPanel";
import { AssetLogo } from "../components/ui/AssetLogo";
import { useChainData, statsForAsset } from "../hooks/useChainData";
import { explorerContract, explorerTx } from "../services/format";
import {
  assetForSac,
  formatAssetAmount,
  formatAssetWithCode,
  parsePlanAmountUsdc,
} from "../services/assets";
import {
  ACTIVE_FUND_DEPLOYED_AT,
  ACTIVE_FUND_NAME,
  ACTIVE_FUND_SHORT,
  CONTRACT_ID,
  DEMO_FUNDING,
  FUND_META,
  IS_LOCAL_FUND,
  POLICY,
  WASM_SHA256,
} from "../services/config";

const COLORS = ["#27664F", "#202923", "#27664F", "#6F7A74", "#3D4640", "#E3E6DC"] as const;

export function FundPage() {
  const { fund, stats, error } = useChainData();
  const threshold = fund?.threshold ?? POLICY.threshold;
  const usdcStats = statsForAsset(stats, fund?.assets[0] ?? "");

  const plan = (IS_LOCAL_FUND ? [] : FUND_META.allocations).map((a, i) => {
    const parsed = parsePlanAmountUsdc(a.assignedUsdc);
    return {
      label: a.label,
      assigned: parsed.ok ? parsed.value : 0n,
      color: COLORS[i % COLORS.length] ?? "#E3E6DC",
    };
  });
  const planTotal = plan.reduce((acc, p) => acc + p.assigned, 0n);
  const usdcAsset = usdcStats ? assetForSac(usdcStats.asset) : null;

  return (
    <AppShell
      title="Fund"
      breadcrumb={
        <>
          <span>Fund</span> / <span className="font-medium text-[#202923]">{ACTIVE_FUND_SHORT}</span>
        </>
      }
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-[clamp(1.9rem,3.4vw,2.8rem)] font-semibold tracking-[-0.035em] leading-[1.04] text-[#202923]">
            {ACTIVE_FUND_NAME}
          </h1>
        </div>

        <TestnetNotice compact />
        {error && <ErrorLine message={error} />}

        {stats && stats.length > 0 && (
          <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E7E3D6] [&>*]:px-5 sm:[&>*]:px-6">
            <MetricItem
              label="Currencies"
              value={fund?.assets.map((sac) => assetForSac(sac).code).join(" · ") || "—"}
              highlight
            />
            <MetricItem
              label="USDC balance"
              value={usdcAsset && usdcStats ? formatAssetWithCode(usdcAsset, usdcStats.token_balance) : "—"}
            />
            {!IS_LOCAL_FUND && (
              <MetricItem
                label="Planned budget"
                value={`${formatAssetAmount(usdcAsset ?? assetForSac(""), planTotal)} USDC`}
                note="Display only"
              />
            )}
            <MetricItem
              label="Disbursed"
              value={usdcAsset && usdcStats ? formatAssetWithCode(usdcAsset, usdcStats.total_paid) : "—"}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
                Currencies
              </h2>
              <div className="divide-y divide-[#E7E3D6]">
                {(fund?.assets ?? []).map((sac) => {
                  const asset = assetForSac(sac);
                  const st = statsForAsset(stats, sac);
                  return (
                    <div key={sac} className="space-y-3 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <AssetLogo code={asset.code} className="h-8 w-8" />
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-[#202923]">
                              {asset.code}{" "}
                              <span className="font-normal text-[#66706A]">· {asset.name}</span>
                            </p>
                            <p className="text-[11.5px] text-[#66706A]">
                              {asset.fiatCurrency} · {asset.network} · {asset.decimals} decimals
                            </p>
                          </div>
                        </div>
                        {asset.explorerUrl && (
                          <a
                            href={asset.explorerUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="whitespace-nowrap text-[11.5px] font-semibold text-[#27664F] underline underline-offset-2"
                          >
                            Asset on Stellar Expert ↗
                          </a>
                        )}
                      </div>
                      <dl className="grid grid-cols-3 gap-2 rounded-[6px] bg-[#F7F6F0] px-3 py-2.5 sm:gap-3 sm:px-3.5">
                        <div>
                          <dt className="text-[11px] font-medium text-[#66706A]">Balance</dt>
                          <dd className="mt-0.5 font-mono text-[12px] font-medium tabular-nums text-[#202923]">
                            {st ? `${formatAssetAmount(asset, st.token_balance)} ${asset.code}` : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-[#66706A]">Reserved</dt>
                          <dd className="mt-0.5 font-mono text-[12px] font-medium tabular-nums text-[#202923]">
                            {st ? `${formatAssetAmount(asset, st.reserved)} ${asset.code}` : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-[#66706A]">Available</dt>
                          <dd className="mt-0.5 font-mono text-[12px] font-medium tabular-nums text-[#202923]">
                            {st ? `${formatAssetAmount(asset, st.available)} ${asset.code}` : "—"}
                          </dd>
                        </div>
                      </dl>
                      <details className="group">
                        <summary className="cursor-pointer select-none text-[11.5px] font-medium text-[#66706A] hover:text-[#202923]">
                          Technical details (issuer and asset contract)
                        </summary>
                        <dl className="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
                          <div>
                            <dt className="text-[11px] font-medium text-[#66706A]">Issuer</dt>
                            <dd className="mt-0.5 font-mono text-[11px] break-all text-[#3A453F]">
                              {asset.issuer}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-medium text-[#66706A]">
                              Stellar Asset Contract
                            </dt>
                            <dd className="mt-0.5 font-mono text-[11px] break-all text-[#3A453F]">
                              {sac}
                            </dd>
                          </div>
                        </dl>
                      </details>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[12px] leading-[1.55] text-[#66706A]">
                  Fixed at creation. Balances and reservations are tracked per currency — no
                  conversion between currencies.
              </p>
              {(fund?.assets ?? []).map((sac) => {
                const asset = assetForSac(sac);
                const controls = [
                  asset.issuerRiskMetadata.authRevocable ? "revocable authorisation" : null,
                  asset.issuerRiskMetadata.clawbackEnabled ? "clawback" : null,
                ].filter(Boolean);
                return (
                  <p key={`risk-${sac}`} className="mt-1.5 text-[12px] leading-[1.55] text-[#66706A]">
                    <strong className="font-medium text-[#8A6428]">{asset.code}</strong> —
                    issuer-controlled{controls.length > 0 ? `, ${controls.join(", ")}` : ""}. No
                    redeemability or peg guarantee.
                  </p>
                );
              })}
            </div>

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
  Fund configuration
</h2>
<dl className="divide-y divide-[#F0EEE4] text-[13.5px]">
  {[
    ["Fund name", ACTIVE_FUND_NAME],
    [
      "Currencies",
      (fund?.assets ?? []).map((sac) => assetForSac(sac).code).join(" and ") || "—",
    ],
    [
      "Approval rule",
      `Any ${threshold} of the ${fund?.signatories.length ?? POLICY.signatories} designated signatories must approve each payment`,
    ],
    ["Network", "Stellar Testnet — test assets only"],
    [
      "Created",
      new Date(ACTIVE_FUND_DEPLOYED_AT).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    ],
  ].map(([label, value]) => (
    <div key={label} className="flex flex-wrap items-start justify-between gap-3 py-3">
      <dt className="text-[#4B544E]">{label}</dt>
      <dd className="max-w-[62%] text-right font-medium text-[#202923]">{value}</dd>
    </div>
  ))}
</dl>
<p className="mt-3 text-[12.5px] leading-[1.55] text-[#66706A]">
  The configuration is fixed when the fund is created. Changing signatories, the
  threshold or the approved currencies means deploying a new fund.
</p>
<details className="mt-3 rounded-[8px] border border-[#E7E3D6] bg-[#F7F6F0] px-3.5 py-2.5">
  <summary className="cursor-pointer select-none text-[12.5px] font-semibold text-[#4B544E] hover:text-[#202923]">
    Technical details and deployment record
  </summary>
  <dl className="mt-1.5 divide-y divide-[#EAE7DC] text-[12.5px]">
    <div className="flex flex-wrap items-start justify-between gap-3 py-2.5">
      <dt className="text-[#4B544E]">On-chain fund ID</dt>
      <dd className="font-mono text-[11.5px] text-[#202923]">{fund?.fund_id ?? "—"}</dd>
    </div>
    <div className="flex flex-wrap items-start justify-between gap-3 py-2.5">
      <dt className="text-[#4B544E]">Wasm SHA-256</dt>
      <dd className="max-w-[62%] break-all text-right font-mono text-[11px] text-[#202923]">
        {WASM_SHA256}
      </dd>
    </div>
    <div className="flex flex-wrap items-start justify-between gap-3 py-2.5">
      <dt className="text-[#4B544E]">Contract address</dt>
      <dd className="flex max-w-[62%] flex-wrap items-center justify-end gap-2">
        <span className="break-all text-right font-mono text-[11px] text-[#202923]">
          {CONTRACT_ID}
        </span>
        <CopyButton text={CONTRACT_ID} label="Copy ID" />
      </dd>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
      <dt className="text-[#4B544E]">Contract explorer</dt>
      <dd>
        <a
          href={explorerContract(CONTRACT_ID)}
          target="_blank"
          rel="noreferrer"
          className="text-[12.5px] font-semibold text-[#27664F] underline underline-offset-2"
        >
          Stellar Expert ↗
        </a>
      </dd>
    </div>
    {!IS_LOCAL_FUND && DEMO_FUNDING.deposits &&
      Object.entries(DEMO_FUNDING.deposits).map(([code, rec]) => (
        <div
          key={`dep-${code}`}
          className="flex flex-wrap items-center justify-between gap-3 py-2.5"
        >
          <dt className="text-[#4B544E]">
            Recorded {code} deposit ({rec.amount})
          </dt>
          <dd>
            <a
              href={explorerTx(rec.txHash)}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[11.5px] font-semibold text-[#27664F] underline underline-offset-2"
            >
              {rec.txHash.slice(0, 10)}… ↗
            </a>
          </dd>
        </div>
      ))}
  </dl>
</details>
</div>

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
                Signatories
              </h2>
              <ul className="divide-y divide-[#F0EEE4]">
                <li className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-[#202923]">{IS_LOCAL_FUND ? "Administrator" : FUND_META.adminLabel}</p>
                    <p className="font-mono text-[12px] text-[#66706A] break-all">
                      {fund?.admin ?? "—"}
                    </p>
                  </div>
                  <span className="text-[12.5px] font-medium text-[#4B544E]">
                    Administrator
                  </span>
                </li>
                {(fund?.signatories ?? []).map((addr, i) => (
                  <li key={addr} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#202923]">
                        {IS_LOCAL_FUND
                          ? `Signatory ${String.fromCharCode(65 + i)}`
                          : ((FUND_META.signatoryLabels as Record<string, string>)[
                              `signatory${i + 1}`
                            ] ?? `Signatory ${i + 1}`)}
                      </p>
                      <p className="font-mono text-[12px] text-[#66706A] break-all">{addr}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <DepositPanel />
            {!IS_LOCAL_FUND && (
<div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-4">
              <h2 className="text-[17px] font-semibold text-[#202923]">
                Budget plan
              </h2>
              <div className="flex h-2.5 w-full bg-[#E7E3D6] overflow-hidden rounded-[2px]" aria-hidden="true">
                {plan.map((p) => (
                  <div
                    key={p.label}
                    style={{
                      width: `${planTotal > 0n ? Number((p.assigned * 100n) / planTotal) : 0}%`,
                      backgroundColor: p.color,
                    }}
                    className="h-full"
                  />
                ))}
              </div>
              <ul className="divide-y divide-[#F0EEE4] text-[13.5px]">
                {plan.map((p) => (
                  <li key={p.label} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 text-[#3A453F]">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-[1px]"
                        style={{ backgroundColor: p.color }}
                        aria-hidden="true"
                      />
                      {p.label}
                    </span>
                    <span className="tabular-nums font-semibold text-[#202923]">
                      {formatAssetAmount(usdcAsset ?? assetForSac(""), p.assigned)} USDC
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-[12px] text-[#66706A]">
                Display only — not enforced on-chain.
              </p>
            </div>
)}

          </div>
        </div>
      </div>
    </AppShell>
  );
}
