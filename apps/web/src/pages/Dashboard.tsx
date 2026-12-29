import { Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import {
  ApprovalProgress,
  DisbursementStatusLabel,
  EmptyState,
  ErrorLine,
  TestnetNotice,
  statusKeyFor,
} from "../components/ui/data";
import { TxHashLink } from "../components/ui/controls";
import { AssetLogo } from "../components/ui/AssetLogo";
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
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#FDFCFA] bg-[#202923] hover:bg-[#2A352F] rounded-[5px] transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New request</span>
        </Link>
      }
    >
      <div className="space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#202923]">
              {greeting}
            </h1>
            <p className="text-[14.5px] text-[#4B544E]">
              {FUND_META.fundName} · multi-stablecoin fund on Stellar Testnet
            </p>
          </div>
          <Link
            to="/verify"
            className="text-[13.5px] font-semibold text-[#27664F] hover:text-[#153D32] underline underline-offset-4 whitespace-nowrap"
          >
            Public verification view
          </Link>
        </div>

        <TestnetNotice />
        {error && <ErrorLine message={`Could not read on-chain state: ${error}`} />}

        {statList.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#66706A]">
              Asset-specific fund balance
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {statList.map((st) => {
                const asset = assetForSac(st.asset);
                const isEurc = asset.code === "EURC";
                const accentText = isEurc ? "text-[#8A6428]" : "text-[#27664F]";
                const accentBg = isEurc ? "bg-[#B58C50]" : "bg-[#27664F]";
                const surface = isEurc
                  ? "bg-[linear-gradient(155deg,#F8F1E4_0%,#FDFCFA_58%)]"
                  : "bg-[linear-gradient(155deg,#EDF3EE_0%,#FDFCFA_58%)]";
                const reservedPct =
                  st.token_balance > 0n
                    ? Math.min(100, Number((st.reserved * 1000n) / st.token_balance) / 10)
                    : 0;

                return (
                  <div
                    key={st.asset}
                    className={`relative overflow-hidden rounded-[14px] border border-[#DDE8DF] ${surface} shadow-[0_1px_0_rgba(21,61,50,0.03)]`}
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AssetLogo
                            code={asset.code}
                            className="h-10 w-10"
                            fallbackClass={`${accentBg} text-[#FDFCFA]`}
                          />
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold leading-tight text-[#202923]">
                              {asset.code}
                              <span className="ml-2 text-[12.5px] font-medium text-[#66706A]">
                                {asset.name}
                              </span>
                            </p>
                            <p className="mt-1 text-[11.5px] text-[#66706A]">
                              {asset.network} · {asset.fiatCurrency} stablecoin
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#D5DED4] bg-[#FDFCFA]/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#4B544E]">
                          Testnet
                        </span>
                      </div>

                      <div className="mt-6">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#66706A]">
                          Contract balance
                        </p>
                        <p className="mt-1.5 flex items-baseline gap-2 text-[#202923]">
                          <span className="font-display text-[clamp(2.35rem,4.4vw,3.25rem)] font-semibold leading-[0.95] tracking-[-0.045em] tabular-nums">
                            {formatAssetAmount(asset, st.token_balance)}
                          </span>
                          <span
                            className={`font-display text-[17px] font-semibold tracking-[-0.01em] ${accentText}`}
                          >
                            {asset.code}
                          </span>
                        </p>
                        <p className="mt-2 text-[12.5px] text-[#4B544E]">
                          <span className="font-medium text-[#202923]">
                            {formatAssetWithCode(asset, st.available)}
                          </span>{" "}
                          available to commit · held by the fund contract
                        </p>
                      </div>

                      <div
                        className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6EBE3]"
                        role="img"
                        aria-label={`Available ${formatAssetWithCode(asset, st.available)}, reserved ${formatAssetWithCode(asset, st.reserved)}`}
                      >
                        <div className="flex h-full w-full">
                          <div
                            className="h-full bg-[#27664F]"
                            style={{ width: `${100 - reservedPct}%` }}
                          />
                          {reservedPct > 0 && (
                            <div
                              className="h-full bg-[#B58C50]"
                              style={{ width: `${reservedPct}%` }}
                            />
                          )}
                        </div>
                      </div>

                      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-[#E4E9E0] pt-4">
                        <div>
                          <dt className="text-[11px] font-medium text-[#66706A]">Reserved</dt>
                          <dd className="mt-1 font-mono text-[12.5px] font-medium tabular-nums text-[#202923]">
                            {formatAssetWithCode(asset, st.reserved)}
                          </dd>
                          <p className="mt-1 text-[11px] leading-snug text-[#66706A]">
                            {st.pending_count > 0
                              ? `${st.pending_count} pending request(s)`
                              : "No pending requests"}
                          </p>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-[#66706A]">Disbursed</dt>
                          <dd className="mt-1 font-mono text-[12.5px] font-medium tabular-nums text-[#202923]">
                            {formatAssetWithCode(asset, st.total_paid)}
                          </dd>
                          <p className="mt-1 text-[11px] leading-snug text-[#66706A]">
                            {st.paid_count > 0
                              ? `${st.paid_count} paid payment(s)`
                              : "No payments yet"}
                          </p>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium text-[#66706A]">Deposited</dt>
                          <dd className="mt-1 font-mono text-[12.5px] font-medium tabular-nums text-[#202923]">
                            {formatAssetWithCode(asset, st.total_deposited)}
                          </dd>
                          <p className="mt-1 text-[11px] leading-snug text-[#66706A]">
                            Total into the fund
                          </p>
                        </div>
                      </dl>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-[#E4E9E0] bg-[#FDFCFA]/60 px-5 py-2.5 sm:px-6">
                      <span className="truncate font-mono text-[10.5px] text-[#66706A]">
                        SAC {st.asset}
                      </span>
                      <Link
                        to="/verify"
                        className="shrink-0 text-[11.5px] font-semibold text-[#27664F] hover:text-[#153D32]"
                      >
                        Verify on-chain →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[12px] text-[#66706A]">
              Each approved stablecoin is accounted for separately. Amana never adds different
              currencies together.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="text-[17px] font-semibold text-[#202923]">Pending attention</h2>
                <Link
                  to="/disbursements"
                  className="text-[13px] font-semibold text-[#27664F] hover:text-[#153D32]"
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
                        className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <DisbursementStatusLabel record={d} threshold={threshold} />
                              <span className="font-mono text-[12px] text-[#66706A]">
                                #{d.id.toString()}
                              </span>
                            </div>
                            <p className="text-[18px] font-semibold text-[#202923]">{d.purpose}</p>
                            <p className="text-[13px] text-[#4B544E]">
                              {categoryLabelByCode(d.category)} · {d.resolution_ref} · created{" "}
                              {formatDateTime(d.created_at)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-display text-[22px] font-semibold tracking-[-0.02em] tabular-nums text-[#202923]">
                              {formatAssetAmount(asset, d.amount)}{" "}
                              <span className="text-[13px] font-medium text-[#66706A]">
                                {asset.code}
                              </span>
                            </p>
                            <p className="text-[12px] text-[#4B544E]">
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
                          <p className="text-[12.5px] text-[#66706A]">
                            Recipient{" "}
                            <span className="font-mono text-[12px] text-[#3A453F]">
                              {d.recipient.slice(0, 6)}…{d.recipient.slice(-4)}
                            </span>
                          </p>
                          <Link
                            to={`/disbursements/${d.id.toString()}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#FDFCFA] bg-[#202923] hover:bg-[#2A352F] rounded-[5px] transition-colors"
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

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E7E3D6]">
                <h2 className="text-[17px] font-semibold text-[#202923]">Financial position</h2>
                <Link
                  to="/fund"
                  className="text-[13px] font-semibold text-[#27664F] hover:text-[#153D32]"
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
                        <p className="pt-2 pb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#66706A]">
                          {asset.code} — {asset.name}
                        </p>
                        <dl className="divide-y divide-[#F0EEE4] text-[13.5px]">
                          {rows.map(([label, value]) => (
                            <div
                              key={label}
                              className="flex items-center justify-between gap-4 py-2.5"
                            >
                              <dt className="text-[#4B544E]">{label}</dt>
                              <dd className="font-mono text-[13px] font-medium text-[#202923] tabular-nums">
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
                <p className="pt-3 text-[13px] text-[#66706A]">Reading on-chain state…</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E7E3D6]">
                <h2 className="text-[17px] font-semibold text-[#202923]">Recent activity</h2>
                <Link
                  to="/activity"
                  className="text-[13px] font-semibold text-[#27664F] hover:text-[#153D32]"
                >
                  Full audit trail
                </Link>
              </div>
              {recent.length === 0 ? (
                <p className="pt-3 text-[13px] text-[#66706A]">No contract events found yet.</p>
              ) : (
                <ul className="divide-y divide-[#F0EEE4]">
                  {recent.map((ev) => {
                    const d = describeAuditEvent(ev, fund);
                    return (
                      <li key={ev.key} className="py-3.5 space-y-1 first:pt-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[14px] font-semibold text-[#202923]">{d.title}</p>
                          {d.amount && (
                            <span className="font-mono text-[13px] font-medium text-[#202923] tabular-nums whitespace-nowrap">
                              {d.amount}
                            </span>
                          )}
                        </div>
                        <p className="text-[12.5px] leading-[1.5] text-[#4B544E]">{d.detail}</p>
                        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#66706A]">
                          <span>{shortDateTime(d.date)}</span>
                          <span className="text-[#27664F] font-medium">On-chain verified</span>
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
