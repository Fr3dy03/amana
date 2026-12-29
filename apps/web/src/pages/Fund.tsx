import { AppShell } from "../components/layout/AppShell";
import { ErrorLine, MetricItem, TestnetNotice } from "../components/ui/data";
import { CopyButton } from "../components/ui/controls";
import { DepositPanel } from "../components/DepositPanel";
import { StellarMark } from "../components/ui/brand";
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
  CONTRACT_ID,
  DEPLOYED_AT,
  DEMO_FUNDING,
  FUND_META,
  POLICY,
  WASM_SHA256,
} from "../services/config";

const COLORS = ["#27664F", "#202923", "#27664F", "#6F7A74", "#3D4640", "#E3E6DC"] as const;

export function FundPage() {
  const { fund, stats, error } = useChainData();
  const threshold = fund?.threshold ?? POLICY.threshold;
  const usdcStats = statsForAsset(stats, fund?.assets[0] ?? "");

  const plan = FUND_META.allocations.map((a, i) => {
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
          <span>Fund</span> / <span className="font-medium text-[#202923]">{FUND_META.shortName}</span>
        </>
      }
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[#8A6428]">
            Community Development Agreement · fictional Testnet demonstration
          </p>
          <h1 className="font-display text-[clamp(1.9rem,3.4vw,2.8rem)] font-semibold tracking-[-0.035em] leading-[1.04] text-[#202923]">
            {FUND_META.fundName}
          </h1>
          <p className="max-w-2xl text-[14.5px] leading-[1.6] text-[#4B544E]">
            {FUND_META.context}
          </p>
        </div>

        <TestnetNotice />
        {error && <ErrorLine message={error} />}

        {stats && stats.length > 0 && (
          <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E7E3D6] [&>*]:px-5 sm:[&>*]:px-6">
            <MetricItem
              label="Approved settlement assets"
              value={`${stats.length}`}
              note={fund?.assets.map((sac) => assetForSac(sac).code).join(" · ") ?? ""}
              highlight
            />
            <MetricItem
              label="USDC balance (contract)"
              value={usdcAsset && usdcStats ? formatAssetWithCode(usdcAsset, usdcStats.token_balance) : "—"}
              note="Held by the fund contract"
            />
            <MetricItem
              label="Planned budget (USDC, display)"
              value={`${formatAssetAmount(usdcAsset ?? assetForSac(""), planTotal)} USDC`}
              note={`${plan.length} priorities in the plan`}
            />
            <MetricItem
              label="USDC disbursed"
              value={usdcAsset && usdcStats ? formatAssetWithCode(usdcAsset, usdcStats.total_paid) : "—"}
              note="Executed through approvals"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
                Supported settlement assets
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
                      <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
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
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[12px] leading-[1.55] text-[#66706A]">
                The allowlist is fixed at contract initialization and identified by Stellar Asset
                Contract address, not by asset code. Each asset has its own balance and
                reservations. No FX conversion or combined fiat totals exist.
              </p>
              {(fund?.assets ?? []).map((sac) => {
                const asset = assetForSac(sac);
                return (
                  <p
                    key={`risk-${sac}`}
                    className="mt-2 rounded-[6px] bg-[#F7EFDF] px-3.5 py-2.5 text-[12px] leading-[1.55] text-[#8A6428]"
                  >
                    <strong>{asset.code} issuer controls:</strong> auth required{" "}
                    {asset.issuerRiskMetadata.authRequired ? "yes" : "no"}, revocable{" "}
                    {asset.issuerRiskMetadata.authRevocable ? "yes" : "no"}, clawback{" "}
                    {asset.issuerRiskMetadata.clawbackEnabled ? "yes" : "no"}.{" "}
                    {asset.issuerRiskMetadata.note}
                  </p>
                );
              })}
            </div>

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
                Configuration details
              </h2>
              <dl className="divide-y divide-[#F0EEE4] text-[13.5px]">
                {[
                  ["On-chain fund ID", fund?.fund_id ?? "—"],
                  ["Contract address", `${CONTRACT_ID.slice(0, 14)}…${CONTRACT_ID.slice(-8)}`],
                  [
                    "Approved settlement assets",
                    (fund?.assets ?? []).map((sac) => `${assetForSac(sac).code}`).join(", ") || "—",
                  ],
                  ["Network", "Stellar Testnet"],
                  [
                    "Approval threshold",
                    `${threshold} of ${fund?.signatories.length ?? 3} designated signatories`,
                  ],
                  ["Deployed", DEPLOYED_AT],
                  ["Wasm SHA-256", `${WASM_SHA256.slice(0, 16)}…`],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <dt className="text-[#4B544E]">{label}</dt>
                    <dd className="font-mono text-[12px] text-[#202923] text-right">{value}</dd>
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <dt className="text-[#4B544E]">Contract explorer</dt>
                  <dd className="flex items-center gap-3">
                    <a
                      href={explorerContract(CONTRACT_ID)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[13px] font-semibold text-[#27664F] underline underline-offset-2"
                    >
                      Stellar Expert ↗
                    </a>
                    <CopyButton text={CONTRACT_ID} label="Copy ID" />
                  </dd>
                </div>
                {DEMO_FUNDING.deposits &&
                  Object.entries(DEMO_FUNDING.deposits).map(([code, rec]) => (
                    <div
                      key={`dep-${code}`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <dt className="text-[#4B544E]">Recorded {code} deposit ({rec.amount})</dt>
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
            </div>

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
                Designated signatories
              </h2>
              <ul className="divide-y divide-[#F0EEE4]">
                <li className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-[#202923]">{FUND_META.adminLabel}</p>
                    <p className="font-mono text-[12px] text-[#66706A] break-all">
                      {fund?.admin ?? "—"}
                    </p>
                  </div>
                  <span className="text-[12.5px] font-medium text-[#4B544E]">
                    Administrator · creates requests
                  </span>
                </li>
                {(fund?.signatories ?? []).map((addr, i) => (
                  <li key={addr} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#202923]">
                        {(FUND_META.signatoryLabels as Record<string, string>)[`signatory${i + 1}`] ??
                          `Signatory ${i + 1}`}
                      </p>
                      <p className="font-mono text-[12px] text-[#66706A] break-all">{addr}</p>
                    </div>
                    <span className="text-[12.5px] font-medium text-[#27664F]">
                      Designated signatory
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-[6px] bg-[#F7EFDF] px-3.5 py-2.5 text-[12.5px] text-[#8A6428]">
                {FUND_META.policyNote}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <DepositPanel />
            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-4">
              <h2 className="text-[17px] font-semibold text-[#202923]">
                Allocation summary (USDC plan, display only)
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
                Planning metadata — the contract enforces per-asset availability, not category
                budgets.
              </p>
            </div>

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3">
              <h2 className="text-[17px] font-semibold text-[#202923]">Governance note</h2>
              <p className="text-[13.5px] leading-[1.6] text-[#4B544E]">
                Every expenditure request drawn from this fund requires at least{" "}
                <strong className="text-[#202923]">{threshold} approvals</strong> from the{" "}
                {fund?.signatories.length ?? 3} designated signatories before the contract
                releases payment — the same rule for every approved stablecoin. The policy is
                fixed at initialization; changing it requires a new fund contract.
              </p>
              <p className="flex items-center gap-2 text-[12.5px] text-[#4B544E]">
                <StellarMark className="w-3.5 h-3.5" /> Stellar Testnet
                <span className="text-[#B9C6BD]">·</span>
                {(fund?.assets ?? []).map((sac) => assetForSac(sac).code).join(" · ") || "Testnet assets"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
