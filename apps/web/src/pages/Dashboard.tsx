import { Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import {
  ApprovalProgress,
  DisbursementStatusLabel,
  EmptyState,
  ErrorLine,
  MetricItem,
  TestnetNotice,
  statusKeyFor,
} from "../components/ui/data";
import { TxHashLink } from "../components/ui/controls";
import { useChainData, roleFor } from "../hooks/useChainData";
import { useWallet } from "../services/wallet";
import { describeAuditEvent, shortDateTime } from "../services/describe";
import { formatDateTime, formatUsdc } from "../services/format";
import { categoryLabelByCode } from "../services/categories";
import { FUND_META, POLICY } from "../services/config";

export function DashboardPage() {
  const { fund, stats, disbursements, events, loading, error } = useChainData();
  const wallet = useWallet();
  const role = roleFor(wallet.address, fund);

  const threshold = fund?.threshold ?? POLICY.threshold;
  const signerCount = fund?.signatories.length ?? POLICY.signatories;
  const pending = disbursements
    .filter((d) => d.status === 0)
    .sort((a, b) => (a.id < b.id ? 1 : -1));

  const greeting =
    role.kind === "admin"
      ? "Good day, Administrator."
      : role.kind === "signatory"
        ? `Good day, Signatory ${String.fromCharCode(65 + role.index)}.`
        : "The community fund, at a glance.";

  const recent = [...events].reverse().slice(0, 5);

  return (
    <AppShell
      title="Dashboard"
      actions={
        <Link
          to="/disbursements/new"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] bg-[#0E0E10] hover:bg-[#24242A] rounded-[5px] transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New request</span>
        </Link>
      }
    >
      <div className="space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#0E0E10]">
              {greeting}
            </h1>
            <p className="text-[14.5px] text-[#575B62]">
              {FUND_META.fundName} · live on Stellar Testnet
            </p>
          </div>
          <Link
            to="/verify"
            className="text-[13.5px] font-semibold text-[#0B6E75] hover:text-[#08565c] underline underline-offset-4 whitespace-nowrap"
          >
            Public verification view
          </Link>
        </div>

        <TestnetNotice />
        {error && <ErrorLine message={`Could not read on-chain state: ${error}`} />}

        {stats && (
          <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E5E0] [&>*]:px-5 sm:[&>*]:px-6">
            <MetricItem
              label="Fund balance"
              value={`${formatUsdc(stats.token_balance)} USDC`}
              note="Held by the fund contract"
              highlight
            />
            <MetricItem
              label="Available"
              value={`${formatUsdc(stats.available)} USDC`}
              note="Balance minus reservations"
            />
            <MetricItem
              label="Pending disbursement"
              value={`${formatUsdc(stats.reserved)} USDC`}
              note={
                stats.pending_count > 0
                  ? `${stats.pending_count} request(s) awaiting approvals`
                  : "No pending requests"
              }
            />
            <MetricItem
              label="Successfully disbursed"
              value={`${formatUsdc(stats.total_paid)} USDC`}
              note={
                stats.paid_count > 0
                  ? `${stats.paid_count} executed payment(s)`
                  : "No completed payments yet"
              }
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="text-[17px] font-semibold text-[#0E0E10]">Pending attention</h2>
                <Link
                  to="/disbursements"
                  className="text-[13px] font-semibold text-[#0B6E75] hover:text-[#08565c]"
                >
                  View all requests
                </Link>
              </div>

              {pending.length === 0 && !loading ? (
                <EmptyState
                  title="Nothing awaiting approval"
                  description="New expenditure requests will appear here with their live approval progress."
                />
              ) : (
                <ul className="space-y-3">
                  {pending.map((d) => {
                    const key = statusKeyFor(d, threshold);
                    return (
                      <li
                        key={d.id.toString()}
                        className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <DisbursementStatusLabel record={d} threshold={threshold} />
                              <span className="font-mono text-[12px] text-[#737880]">
                                #{d.id.toString()}
                              </span>
                            </div>
                            <p className="text-[18px] font-semibold text-[#0E0E10]">{d.purpose}</p>
                            <p className="text-[13px] text-[#575B62]">
                              {categoryLabelByCode(d.category)} · {d.resolution_ref} · created{" "}
                              {formatDateTime(d.created_at)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-display text-[22px] font-semibold tracking-[-0.02em] tabular-nums text-[#0E0E10]">
                              {formatUsdc(d.amount)}{" "}
                              <span className="text-[13px] font-medium text-[#737880]">USDC</span>
                            </p>
                            <p className="text-[12px] text-[#575B62]">
                              {key === "ready_for_execution"
                                ? "Threshold met — executable"
                                : `Awaiting ${threshold}-of-${signerCount} authorisation`}
                            </p>
                          </div>
                        </div>

                        <ApprovalProgress
                          completed={d.approvals}
                          required={threshold}
                          totalSignatories={signerCount}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <p className="text-[12.5px] text-[#737880]">
                            Recipient{" "}
                            <span className="font-mono text-[12px] text-[#484C52]">
                              {d.recipient.slice(0, 6)}…{d.recipient.slice(-4)}
                            </span>
                          </p>
                          <Link
                            to={`/disbursements/${d.id.toString()}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] bg-[#0E0E10] hover:bg-[#24242A] rounded-[5px] transition-colors"
                          >
                            <span>Review request</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E5E5E0]">
                <h2 className="text-[17px] font-semibold text-[#0E0E10]">Financial position</h2>
                <Link
                  to="/fund"
                  className="text-[13px] font-semibold text-[#0B6E75] hover:text-[#08565c]"
                >
                  Fund profile
                </Link>
              </div>
              {stats ? (
                <dl className="divide-y divide-[#EEEEEA] text-[13.5px]">
                  {[
                    ["Contract balance (current)", `${formatUsdc(stats.token_balance)} USDC`],
                    ["Reserved for pending requests", `${formatUsdc(stats.reserved)} USDC`],
                    ["Available to commit", `${formatUsdc(stats.available)} USDC`],
                    ["Total deposited", `${formatUsdc(stats.total_deposited)} USDC`],
                    ["Total disbursed", `${formatUsdc(stats.total_paid)} USDC`],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-[#575B62]">{label}</dt>
                      <dd className="font-mono text-[13px] font-medium text-[#0E0E10] tabular-nums">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="pt-3 text-[13px] text-[#737880]">Reading on-chain state…</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E5E5E0]">
                <h2 className="text-[17px] font-semibold text-[#0E0E10]">Recent activity</h2>
                <Link
                  to="/activity"
                  className="text-[13px] font-semibold text-[#0B6E75] hover:text-[#08565c]"
                >
                  Full audit trail
                </Link>
              </div>
              {recent.length === 0 ? (
                <p className="pt-3 text-[13px] text-[#737880]">No contract events found yet.</p>
              ) : (
                <ul className="divide-y divide-[#EEEEEA]">
                  {recent.map((ev) => {
                    const d = describeAuditEvent(ev, fund);
                    return (
                      <li key={ev.key} className="py-3.5 space-y-1 first:pt-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[14px] font-semibold text-[#0E0E10]">{d.title}</p>
                          {d.amount && (
                            <span className="font-mono text-[13px] font-medium text-[#0E0E10] tabular-nums whitespace-nowrap">
                              {d.amount}
                            </span>
                          )}
                        </div>
                        <p className="text-[12.5px] leading-[1.5] text-[#575B62]">{d.detail}</p>
                        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#737880]">
                          <span>{shortDateTime(d.date)}</span>
                          <span className="text-[#0B6E75] font-medium">On-chain verified</span>
                          <TxHashLink hash={d.txHash} />
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
