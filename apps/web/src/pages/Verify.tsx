import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo, StellarMark, UsdcMark } from "../components/ui/brand";
import {
  ApprovalProgress,
  DisbursementStatusLabel,
  ErrorLine,
  TestnetNotice,
} from "../components/ui/data";
import { CopyButton, TxHashLink } from "../components/ui/controls";
import { useChainData } from "../hooks/useChainData";
import { fetchApprovals } from "../services/stellar";
import { formatDateTime, formatUsdc, parseUsdcInput } from "../services/format";
import { categoryLabelByCode } from "../services/categories";
import { CONTRACT_ID, FUND_META, POLICY, TOKEN, WASM_SHA256 } from "../services/config";
import { explorerContract } from "../services/format";

const COLORS = ["#D93B1E", "#0E0E10", "#0B6E75", "#7E8791", "#4B5057", "#DFDFD9"] as const;

export function VerifyPage() {
  const { fund, stats, disbursements, events, error, lastLoadedAt } = useChainData();
  const [approvalsBy, setApprovalsBy] = useState<Record<string, string[]>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const map: Record<string, string[]> = {};
      for (const d of disbursements) {
        try {
          map[d.id.toString()] = await fetchApprovals(d.id);
        } catch {
          map[d.id.toString()] = [];
        }
      }
      if (!cancelled) setApprovalsBy(map);
    }
    if (disbursements.length > 0) void load();
    return () => {
      cancelled = true;
    };
  }, [disbursements, lastLoadedAt]);

  const threshold = fund?.threshold ?? POLICY.threshold;
  const signerCount = fund?.signatories.length ?? POLICY.signatories;

  const allocations = useMemo(() => {
    const rows = FUND_META.allocations.map((a, i) => {
      const parsed = parseUsdcInput(a.assignedUsdc);
      const assigned = parsed.ok ? parsed.value : 0n;
      let spent = 0n;
      let reserved = 0n;
      for (const d of disbursements) {
        if (categoryLabelByCode(d.category) !== a.label) continue;
        if (d.status === 1) spent += d.amount;
        else if (d.status === 0) reserved += d.amount;
      }
      return { label: a.label, assigned, spent, reserved, color: COLORS[i % COLORS.length] ?? "#DFDFD9" };
    });
    const total = rows.reduce((acc, r) => acc + r.assigned, 0n);
    return { rows, total };
  }, [disbursements]);

  const invariantOk =
    stats !== null &&
    stats.available === stats.token_balance - stats.reserved &&
    stats.token_balance >= stats.reserved;

  const sorted = [...disbursements].sort((a, b) => (a.id < b.id ? 1 : -1));

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#0E0E10]">
      <header className="sticky top-0 z-30 h-[62px] bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#DDDDD7] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" aria-label="Amana home">
            <BrandLogo tone="dark" size="sm" />
          </Link>
          <span className="text-[#B7BCB4]" aria-hidden="true">
            /
          </span>
          <span className="text-[13.5px] text-[#575B62] truncate">Public verification</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#0E0E10] bg-[#FFFFFF] border border-[#C5C5BD] hover:bg-[#ECECE8] rounded-[5px] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" /> Print report
          </button>
          <Link
            to="/dashboard"
            className="inline-flex items-center px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] bg-[#0E0E10] hover:bg-[#24242A] rounded-[5px] transition-colors whitespace-nowrap"
          >
            Open workspace
          </Link>
        </div>
      </header>

      <main className="max-w-[1000px] mx-auto px-5 sm:px-8 py-9 space-y-7">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#575B62] hover:text-[#0E0E10] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Return to Amana
        </Link>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0B6E75]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Public record · no wallet
              required
            </p>
            <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold tracking-[-0.04em] leading-[1.02] text-[#0E0E10]">
              {FUND_META.fundName}
            </h1>
            <p className="text-[14.5px] leading-[1.6] text-[#575B62]">
              Inspect fund configuration, balances, approval progress and payment references —
              read directly from the deployed contract.
            </p>
          </div>
          <div className="md:text-right shrink-0">
            <p className="text-[12px] text-[#737880]">Current contract balance</p>
            <p className="font-display text-[clamp(1.9rem,3.4vw,2.7rem)] font-bold tracking-[-0.03em] tabular-nums text-[#0B6E75]">
              {stats ? formatUsdc(stats.token_balance) : "—"}{" "}
              <span className="text-[15px] font-medium text-[#737880] tracking-normal">USDC</span>
            </p>
          </div>
        </div>

        <TestnetNotice />
        {error && <ErrorLine message={error} />}

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF]">
          <div className="p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-[#0E0E10]">
              Fund summary &amp; contract reference
            </h2>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-[13px]">
              <div className="space-y-1 min-w-0">
                <dt className="text-[#737880]">Fund contract</dt>
                <dd className="font-mono text-[11.5px] break-all text-[#0E0E10]">{CONTRACT_ID}</dd>
                <dd className="flex flex-wrap items-center gap-3">
                  <CopyButton text={CONTRACT_ID} label="Copy" />
                  <a
                    href={explorerContract(CONTRACT_ID)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12px] font-semibold text-[#0B6E75] underline underline-offset-2"
                  >
                    Stellar Expert ↗
                  </a>
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#737880]">Network &amp; asset</dt>
                <dd className="inline-flex items-center gap-1.5 text-[#0E0E10] font-medium">
                  <StellarMark className="w-3.5 h-3.5" /> Stellar Testnet
                  <span className="text-[#B7BCB4]">·</span>
                  <UsdcMark className="w-3.5 h-3.5" /> {TOKEN.code}
                </dd>
                <dd className="font-mono text-[11px] text-[#737880] break-all">
                  SAC {TOKEN.sacContractId.slice(0, 10)}…{TOKEN.sacContractId.slice(-6)}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#737880]">Authorisation rule</dt>
                <dd className="font-medium text-[#0E0E10]">
                  {threshold} of {signerCount} designated signatories
                </dd>
                <dd className="text-[12px] text-[#737880]">fixed at initialization</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#737880]">Total disbursed</dt>
                <dd className="font-mono font-medium text-[#0E0E10] tabular-nums">
                  {stats ? `${formatUsdc(stats.total_paid)} USDC` : "—"}
                </dd>
                <dd className="text-[12px] text-[#737880]">
                  {stats ? `${stats.paid_count} executed payment(s)` : ""}
                </dd>
              </div>
            </dl>
            {stats && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-[6px] bg-[#E8F5F6] px-3 py-2 text-[12.5px] text-[#0B6E75]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                available = balance − reserved: {invariantOk ? "holds" : "MISMATCH"} · reserved{" "}
                {formatUsdc(stats.reserved)} USDC · available {formatUsdc(stats.available)} USDC
              </p>
            )}

          </div>
          <div className="border-t border-[#E5E5E0] p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-[#0E0E10]">Allocation information</h2>
            <p className="mt-1 text-[12.5px] text-[#737880]">
              Planned budgets are display metadata; spent and reserved come from on-chain records.
            </p>
            <div
              className="mt-4 flex h-2.5 w-full bg-[#E5E5E0] overflow-hidden rounded-[2px]"
              role="img"
              aria-label="Fund allocation breakdown"
            >
              {allocations.rows.map((a) => (
                <div
                  key={a.label}
                  style={{
                    width: `${allocations.total > 0n ? Number((a.assigned * 100n) / allocations.total) : 0}%`,
                    backgroundColor: a.color,
                  }}
                  className="h-full"
                />
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 text-[13px]">
              {allocations.rows.map((a) => (
                <div key={a.label} className="space-y-0.5">
                  <p className="flex items-center gap-2 text-[#575B62]">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-[1px]"
                      style={{ backgroundColor: a.color }}
                      aria-hidden="true"
                    />
                    {a.label}
                  </p>
                  <p className="pl-4.5 flex flex-wrap items-baseline gap-x-2 whitespace-nowrap">
                    <span className="font-semibold text-[#0E0E10] tabular-nums">
                      {formatUsdc(a.assigned)} USDC
                    </span>
                    <span className="text-[11.5px] text-[#737880] tabular-nums">
                      spent {formatUsdc(a.spent)} · reserved {formatUsdc(a.reserved)}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>

        </section>

        <section className="space-y-3">
          <h2 className="font-display text-[clamp(1.4rem,2.4vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0E0E10]">
            Disbursement requests and approval progress
          </h2>
          <p className="text-[13.5px] text-[#575B62]">
            Every entry below reflects current contract state with signatory counts and
            transaction references.
          </p>

          {sorted.length === 0 ? (
            <p className="rounded-[10px] border border-dashed border-[#C5C5BD] bg-[#FFFFFF] p-6 text-[13.5px] text-[#737880]">
              No disbursement records found.
            </p>
          ) : (
            <ul className="space-y-3">
              {sorted.map((d) => {
                const approvers = approvalsBy[d.id.toString()] ?? [];
                const createdEvent = events.find(
                  (e) => e.requestId === d.id && e.kind === "disbursement_created",
                );
                const paidEvent = events.find(
                  (e) => e.requestId === d.id && e.kind === "disbursement_paid",
                );
                return (
                  <li
                    key={d.id.toString()}
                    className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#575B62]">
                          <DisbursementStatusLabel record={d} threshold={threshold} />
                          <span className="font-mono text-[12px] text-[#737880]">
                            #{d.id.toString()}
                          </span>
                          <span>
                            {categoryLabelByCode(d.category)} · {d.resolution_ref}
                          </span>
                        </p>
                        <p className="text-[17px] font-semibold text-[#0E0E10]">{d.purpose}</p>
                        <p className="text-[12px] text-[#737880]">
                          created {formatDateTime(d.created_at)}
                          {d.executed_at > 0n && <> · executed {formatDateTime(d.executed_at)}</>}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display text-[22px] font-bold tracking-[-0.02em] tabular-nums text-[#0B6E75]">
                          {formatUsdc(d.amount)}{" "}
                          <span className="text-[12px] font-medium text-[#737880]">USDC</span>
                        </p>
                        <p className="text-[12px] text-[#575B62]">
                          {approvers.length} of {threshold} approvals recorded
                        </p>
                      </div>
                    </div>

                    <ApprovalProgress
                      completed={d.approvals}
                      required={threshold}
                      totalSignatories={signerCount}
                      compact
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#737880]">
                      <span className="break-all font-mono text-[11px]">
                        recipient {d.recipient}
                      </span>
                      <span className="flex flex-wrap items-center gap-4">
                        {createdEvent?.txHash && (
                          <span className="inline-flex items-center gap-1.5">
                            creation <TxHashLink hash={createdEvent.txHash} />
                          </span>
                        )}
                        {paidEvent?.txHash && (
                          <span className="inline-flex items-center gap-1.5">
                            payment <TxHashLink hash={paidEvent.txHash} />
                          </span>
                        )}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[16px] font-semibold text-[#0E0E10]">Verify it yourself</h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-[13.5px] leading-[1.6] text-[#575B62]">
            <li>
              Open the contract in Stellar Expert (link above) and inspect its Wasm hash and
              transaction history directly.
            </li>
            <li>
              Clone the repository and run{" "}
              <span className="font-mono text-[12px] text-[#0E0E10]">npm run e2e:verify</span> — it
              re-reads contract state, re-checks the accounting invariants and re-fetches every
              recorded transaction hash from Stellar RPC.
            </li>
            <li>
              Or call Stellar RPC yourself (simulate{" "}
              <span className="font-mono text-[12px] text-[#0E0E10]">get_stats</span>,{" "}
              <span className="font-mono text-[12px] text-[#0E0E10]">get_fund</span>,{" "}
              <span className="font-mono text-[12px] text-[#0E0E10]">list_disbursements</span>). No
              wallet or signature can change these numbers — they are contract state.
            </li>
          </ol>
          <p className="text-[12px] text-[#737880]">
            Testnet prototype: funds are test tokens with no monetary value. Deployed wasm hash{" "}
            <span className="font-mono">{WASM_SHA256.slice(0, 16)}…</span>.
          </p>
        </section>
      </main>
    </div>
  );
}
