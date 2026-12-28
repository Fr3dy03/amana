import { AppShell } from "../components/layout/AppShell";
import { ErrorLine, MetricItem, TestnetNotice } from "../components/ui/data";
import { CopyButton } from "../components/ui/controls";
import { StellarMark, UsdcMark } from "../components/ui/brand";
import { useChainData } from "../hooks/useChainData";
import { formatUsdc, parseUsdcInput, explorerContract } from "../services/format";
import {
  CONTRACT_ID,
  DEPLOYED_AT,
  FUND_META,
  POLICY,
  TOKEN,
  WASM_SHA256,
} from "../services/config";

const COLORS = ["#D93B1E", "#0E0E10", "#0B6E75", "#7E8791", "#4B5057", "#DFDFD9"] as const;

export function FundPage() {
  const { fund, stats, error } = useChainData();
  const threshold = fund?.threshold ?? POLICY.threshold;

  const plan = FUND_META.allocations.map((a, i) => {
    const parsed = parseUsdcInput(a.assignedUsdc);
    return {
      label: a.label,
      assigned: parsed.ok ? parsed.value : 0n,
      color: COLORS[i % COLORS.length] ?? "#DFDFD9",
    };
  });
  const planTotal = plan.reduce((acc, p) => acc + p.assigned, 0n);

  return (
    <AppShell
      title="Fund"
      breadcrumb={
        <>
          <span>Fund</span> / <span className="font-medium text-[#0E0E10]">{FUND_META.shortName}</span>
        </>
      }
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[#C05621]">
            Community Development Agreement · fictional Testnet demonstration
          </p>
          <h1 className="font-display text-[clamp(1.9rem,3.4vw,2.8rem)] font-semibold tracking-[-0.035em] leading-[1.04] text-[#0E0E10]">
            {FUND_META.fundName}
          </h1>
          <p className="max-w-2xl text-[14.5px] leading-[1.6] text-[#575B62]">
            {FUND_META.context}
          </p>
        </div>

        <TestnetNotice />
        {error && <ErrorLine message={error} />}

        {stats && (
          <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E5E0] [&>*]:px-5 sm:[&>*]:px-6">
            <MetricItem
              label="Contract balance"
              value={`${formatUsdc(stats.token_balance)} USDC`}
              note="Held by the fund contract"
              highlight
            />
            <MetricItem
              label="Planned budget (display)"
              value={`${formatUsdc(planTotal)} USDC`}
              note={`${plan.length} priorities in the plan`}
            />
            <MetricItem
              label="Reserved"
              value={`${formatUsdc(stats.reserved)} USDC`}
              note="Pending requests lock funds"
            />
            <MetricItem
              label="Disbursed"
              value={`${formatUsdc(stats.total_paid)} USDC`}
              note="Executed through approvals"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#0E0E10] border-b border-[#E5E5E0] pb-3">
                Configuration details
              </h2>
              <dl className="divide-y divide-[#EEEEEA] text-[13.5px]">
                {[
                  ["On-chain fund ID", fund?.fund_id ?? "—"],
                  ["Contract address", `${CONTRACT_ID.slice(0, 14)}…${CONTRACT_ID.slice(-8)}`],
                  ["Configured asset", `${TOKEN.code} · official Stellar Testnet USDC`],
                  ["Network", "Stellar Testnet"],
                  [
                    "Approval threshold",
                    `${threshold} of ${fund?.signatories.length ?? 3} designated signatories`,
                  ],
                  ["Deployed", DEPLOYED_AT],
                  ["Wasm SHA-256", `${WASM_SHA256.slice(0, 16)}…`],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <dt className="text-[#575B62]">{label}</dt>
                    <dd className="font-mono text-[12px] text-[#0E0E10] text-right">{value}</dd>
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <dt className="text-[#575B62]">Contract explorer</dt>
                  <dd className="flex items-center gap-3">
                    <a
                      href={explorerContract(CONTRACT_ID)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[13px] font-semibold text-[#0B6E75] underline underline-offset-2"
                    >
                      Stellar Expert ↗
                    </a>
                    <CopyButton text={CONTRACT_ID} label="Copy ID" />
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6">
              <h2 className="text-[17px] font-semibold text-[#0E0E10] border-b border-[#E5E5E0] pb-3">
                Designated signatories
              </h2>
              <ul className="divide-y divide-[#EEEEEA]">
                <li className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-[#0E0E10]">{FUND_META.adminLabel}</p>
                    <p className="font-mono text-[12px] text-[#737880] break-all">
                      {fund?.admin ?? "—"}
                    </p>
                  </div>
                  <span className="text-[12.5px] font-medium text-[#575B62]">
                    Administrator · creates requests
                  </span>
                </li>
                {(fund?.signatories ?? []).map((addr, i) => (
                  <li key={addr} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#0E0E10]">
                        {(FUND_META.signatoryLabels as Record<string, string>)[`signatory${i + 1}`] ??
                          `Signatory ${i + 1}`}
                      </p>
                      <p className="font-mono text-[12px] text-[#737880] break-all">{addr}</p>
                    </div>
                    <span className="text-[12.5px] font-medium text-[#0B6E75]">
                      Designated signatory
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-[6px] bg-[#FDF5E6] px-3.5 py-2.5 text-[12.5px] text-[#A16207]">
                {FUND_META.policyNote}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
              <h2 className="text-[17px] font-semibold text-[#0E0E10]">Allocation summary</h2>
              <div className="flex h-2.5 w-full bg-[#E5E5E0] overflow-hidden rounded-[2px]" aria-hidden="true">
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
              <ul className="divide-y divide-[#EEEEEA] text-[13.5px]">
                {plan.map((p) => (
                  <li key={p.label} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 text-[#484C52]">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-[1px]"
                        style={{ backgroundColor: p.color }}
                        aria-hidden="true"
                      />
                      {p.label}
                    </span>
                    <span className="tabular-nums font-semibold text-[#0E0E10]">
                      {formatUsdc(p.assigned)} USDC
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-[12px] text-[#737880]">
                Planning metadata — the contract enforces fund-wide availability, not category
                budgets.
              </p>
            </div>

            <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
              <h2 className="text-[17px] font-semibold text-[#0E0E10]">Governance note</h2>
              <p className="text-[13.5px] leading-[1.6] text-[#575B62]">
                Every expenditure request drawn from this fund requires at least{" "}
                <strong className="text-[#0E0E10]">{threshold} approvals</strong> from the{" "}
                {fund?.signatories.length ?? 3} designated signatories before the contract
                releases payment. The policy is fixed at initialization — changing it requires a
                new fund contract.
              </p>
              <p className="flex items-center gap-2 text-[12.5px] text-[#575B62]">
                <StellarMark className="w-3.5 h-3.5" /> Stellar Testnet
                <span className="text-[#B7BCB4]">·</span>
                <UsdcMark className="w-3.5 h-3.5" /> {TOKEN.code}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
