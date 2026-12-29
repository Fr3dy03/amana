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
import { formatDateTime } from "../services/format";
import { assetForSac, formatAssetAmount, formatAssetWithCode } from "../services/assets";
import { categoryLabelByCode } from "../services/categories";
import { FUND_META, POLICY } from "../services/config";

export function DashboardPage() {
  const { fund, stats, disbursements, events, error } = useChainData();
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
  const statList = stats ?? [];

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
              {FUND_META.fundName} · multi-stablecoin fund on Stellar Testnet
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

        {statList.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#737880]">
              Asset-specific fund balance
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {statList.map((st) => {
                const asset = assetForSac(st.asset);
                return (
                  <div
                    key={st.asset}
                    className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-b border-[#E5E5E0] bg-[#F7F7F5]">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#0E0E10]">
                          {asset.code}{" "}
                          <span className="text-[12.5px] font-medium text-[#737880]">
                            · {asset.name} · {asset.network}
                          </span>
                        </p>
                        <p className="font-mono text-[11px] text-[#737880] truncate">
                          SAC {st.asset}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-[4px] border border-[#C5C5BD] px-2 py-0.5 text-[11px] font-medium text-[#575B62]">
                        {asset.fiatCurrency}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#E5E5E0] [&>*]:px-4 sm:[&>*]:px-5 [&>*]:py-3.5">
                      <MetricItem
                        label="Balance"
                        value={formatAssetWithCode(asset, st.token_balance)}
                        note="Held by the contract"
                        highlight
                      />
                      <MetricItem
                        label="Available"
                        value={formatAssetWithCode(asset, st.available)}
                        note="Balance minus reserved"
                      />
                      <MetricItem
                        label="Reserved"
                        value={formatAssetWithCode(asset, st.reserved)}
                        note={
                          st.pending_count > 0
                            ? `${st.pending_count} pending request(s)`
                            : "No pending requests"
                        }
                      />
                      <MetricItem
                        label="Disbursed"
                        value={formatAssetWithCode(asset, st.total_paid)}
                        note={
                          st.paid_count > 0
                            ? `${st.paid_count} paid payment(s)`
                            : "No payments yet"
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[12px] text-[#737880]">
              Each approved stablecoin is accounted for separately. Amana never adds different
              currencies together.
            </p>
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

              {pending.length === 0 && !error ? (
                <EmptyState
                  title="Nothing awaiting approval"
                  description="New expenditure requests will appear here with their live approval progress."
                />
              ) : (
                <ul className="space-y-3">
                  {pending.map((d) => {
                    const key = statusKeyFor(d, threshold);
                    const asset = assetForSac(d.asset);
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
                              {formatAssetAmount(asset, d.amount)}{" "}
                              <span className="text-[13px] font-medium text-[#737880]">
                                {asset.code}
                              </span>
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
              {statList.length > 0 ? (
                <div className="pt-1 space-y-4">
                  {statList.map((st) => {
                    const asset = assetForSac(st.asset);
                    const rows: [string, string][] = [
                      ["Contract balance (current)", formatAssetWithCode(asset, st.token_balance)],
                      ["Reserved for pending requests", formatAssetWithCode(asset, st.reserved)],
                      ["Available to commit", formatAssetWithCode(asset, st.available)],
                      ["Total deposited", formatAssetWithCode(asset, st.total_deposited)],
                      ["Total disbursed", formatAssetWithCode(asset, st.total_paid)],
                    ];
                    return (
                      <div key={st.asset}>
                        <p className="pt-2 pb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#737880]">
                          {asset.code} — {asset.name}
                        </p>
                        <dl className="divide-y divide-[#EEEEEA] text-[13.5px]">
                          {rows.map(([label, value]) => (
                            <div
                              key={label}
                              className="flex items-center justify-between gap-4 py-2.5"
                            >
                              <dt className="text-[#575B62]">{label}</dt>
                              <dd className="font-mono text-[13px] font-medium text-[#0E0E10] tabular-nums">
                                {value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    );
                  })}
                </div>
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
