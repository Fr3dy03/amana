import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Printer, ShieldCheck } from "lucide-react";
import { BrandLogo, StellarMark } from "../components/ui/brand";
import {
  ApprovalProgress,
  DisbursementStatusLabel,
  ErrorLine,
  TestnetNotice,
} from "../components/ui/data";
import { CopyButton, TxHashLink } from "../components/ui/controls";
import { AssetLogo } from "../components/ui/AssetLogo";
import { useChainData, statsForAsset } from "../hooks/useChainData";
import { fetchApprovals } from "../services/stellar";
import { formatDateTime, explorerContract } from "../services/format";
import {
  assetByCode,
  assetForSac,
  formatAssetAmount,
  formatAssetWithCode,
  parsePlanAmountUsdc,
} from "../services/assets";
import { categoryLabelByCode } from "../services/categories";
import { CONTRACT_ID, FUND_META, POLICY, WASM_SHA256 } from "../services/config";

const COLORS = ["#27664F", "#202923", "#27664F", "#6F7A74", "#3D4640", "#E3E6DC"] as const;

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
  const assetSacs = fund?.assets ?? [];

  const usdcAsset = assetByCode("USDC") ?? assetForSac("");
  const usdcSac = assetSacs.find((sac) => assetForSac(sac).code === "USDC") ?? "";

  const allocations = useMemo(() => {
    const rows = FUND_META.allocations.map((a, i) => {
      const parsed = parsePlanAmountUsdc(a.assignedUsdc);
      const assigned = parsed.ok ? parsed.value : 0n;
      let spent = 0n;
      let reserved = 0n;
      for (const d of disbursements) {
        if (categoryLabelByCode(d.category) !== a.label) continue;
        if (d.asset !== usdcSac) continue; // USDC planning plan; other assets never mixed in
        if (d.status === 1) spent += d.amount;
        else if (d.status === 0) reserved += d.amount;
      }
      return { label: a.label, assigned, spent, reserved, color: COLORS[i % COLORS.length] ?? "#E3E6DC" };
    });
    const total = rows.reduce((acc, r) => acc + r.assigned, 0n);
    return { rows, total };
  }, [disbursements, usdcSac]);

  const sorted = [...disbursements].sort((a, b) => (a.id < b.id ? 1 : -1));

  return (
    <div className="min-h-screen bg-[#F7F6F0] text-[#202923]">
      <header className="sticky top-0 z-30 h-[62px] bg-[#FDFCFA]/95 backdrop-blur-md border-b border-[#DDE8DF] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" aria-label="Amana home">
            <BrandLogo tone="dark" size="sm" />
          </Link>
          <span className="text-[#B9C6BD]" aria-hidden="true">
            /
          </span>
          <span className="text-[13.5px] text-[#4B544E] truncate">Public verification</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/docs/verify-payment"
            className="hidden sm:inline-flex items-center px-2 text-[13px] font-medium text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32] whitespace-nowrap"
          >
            How to verify
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#202923] bg-[#FDFCFA] border border-[#C9D3CA] hover:bg-[#EDEAE0] rounded-[5px] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" /> Print report
          </button>
          <Link
            to="/dashboard"
            className="inline-flex items-center px-3.5 py-2 text-[13px] font-medium text-[#FDFCFA] bg-[#202923] hover:bg-[#2A352F] rounded-[5px] transition-colors whitespace-nowrap"
          >
            Open workspace
          </Link>
        </div>
      </header>

      <main className="max-w-[1000px] mx-auto px-5 sm:px-8 py-9 space-y-7">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4B544E] hover:text-[#202923] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Return to Amana
        </Link>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#8A6428]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" /> The evidence layer · no wallet required
            </p>
            <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold tracking-[-0.04em] leading-[1.02] text-[#202923]">
              {FUND_META.fundName}
            </h1>
            <p className="text-[14.5px] leading-[1.6] text-[#4B544E]">
              Inspect approved settlement assets, each asset&apos;s individual fund balance,
              deposits and disbursements by currency, approval progress and payment references —
              read directly from the deployed contract. Everything tagged{" "}
              <span className="font-medium text-[#153D32]">on-chain verified</span> comes from
              contract state or a confirmed transaction; planning figures are marked as display
              metadata.
            </p>
          </div>
          <div className="md:text-right shrink-0">
            <p className="text-[12px] text-[#66706A]">Approved settlement assets</p>
            {assetSacs.length > 0 ? (
              <p className="flex items-center justify-end gap-2 font-display text-[clamp(1.9rem,3.4vw,2.7rem)] font-bold tracking-[-0.03em] tabular-nums text-[#27664F]">
                {assetSacs.map((sac) => (
                  <AssetLogo key={sac} code={assetForSac(sac).code} className="h-8 w-8" />
                ))}
                <span>{assetSacs.map((sac) => assetForSac(sac).code).join(" · ")}</span>
              </p>
            ) : (
              <p className="font-display text-[clamp(1.9rem,3.4vw,2.7rem)] font-bold tracking-[-0.03em] tabular-nums text-[#27664F]">
                —
              </p>
            )}
          </div>
        </div>

        <TestnetNotice />
        {error && <ErrorLine message={error} />}

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA]">
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[#202923]">
                Fund summary &amp; contract reference
              </h2>
              <span className="inline-flex items-center gap-1.5 border border-[#B9D2C0] bg-[#EEF3EC] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#27664F]">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> On-chain verified
              </span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-[13px]">
              <div className="space-y-1 min-w-0">
                <dt className="text-[#66706A]">Fund contract</dt>
                <dd className="font-mono text-[11.5px] break-all text-[#202923]">{CONTRACT_ID}</dd>
                <dd className="flex flex-wrap items-center gap-3">
                  <CopyButton text={CONTRACT_ID} label="Copy" />
                  <a
                    href={explorerContract(CONTRACT_ID)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12px] font-semibold text-[#27664F] underline underline-offset-2"
                  >
                    Stellar Expert ↗
                  </a>
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#66706A]">Network</dt>
                <dd className="inline-flex items-center gap-1.5 text-[#202923] font-medium">
                  <StellarMark className="w-3.5 h-3.5" /> Stellar Testnet
                </dd>
                <dd className="text-[12px] text-[#66706A]">public test funds only</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#66706A]">Authorisation rule</dt>
                <dd className="font-medium text-[#202923]">
                  {threshold} of {signerCount} designated signatories
                </dd>
                <dd className="text-[12px] text-[#66706A]">
                  same rule for every approved asset · fixed at initialization
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#66706A]">Deployed wasm hash</dt>
                <dd className="font-mono text-[11.5px] text-[#202923]">
                  {WASM_SHA256.slice(0, 16)}…
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-[#E7E3D6] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[#202923]">
                Supported settlement assets &amp; individual balances
              </h2>
              <span className="inline-flex items-center gap-1.5 border border-[#B9D2C0] bg-[#EEF3EC] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#27664F]">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> On-chain verified
              </span>
            </div>
            {assetSacs.length === 0 ? (
              <p className="text-[13px] text-[#66706A]">Reading approved assets from the contract…</p>
            ) : (
              <div className="space-y-4">
                {assetSacs.map((sac) => {
                  const asset = assetForSac(sac);
                  const st = statsForAsset(stats, sac);
                  const invariantOk =
                    st !== null && st.available === st.token_balance - st.reserved && st.token_balance >= st.reserved;
                  return (
                    <div
                      key={sac}
                      className="rounded-[8px] border border-[#DDE8DF] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-start gap-2.5">
                            <AssetLogo code={asset.code} className="mt-0.5 h-6 w-6" />
                            <p className="text-[15px] font-semibold text-[#202923]">
                              {asset.code} — {asset.name}{" "}
                              <span className="text-[12px] font-medium text-[#66706A]">
                                · {asset.fiatCurrency} · {asset.network} · {asset.decimals} decimals
                              </span>
                            </p>
                          </div>
                          <p className="font-mono text-[11px] text-[#3A453F] break-all">
                            SAC {asset.sacAddress}
                          </p>
                          <p className="font-mono text-[11px] text-[#66706A] break-all">
                            Issuer {asset.issuer}
                          </p>
                          <p className="flex flex-wrap items-center gap-3 text-[12px]">
                            {asset.explorerUrl && (
                              <a
                                href={asset.explorerUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-[#27664F] underline underline-offset-2"
                              >
                                Asset on Stellar Expert ↗
                              </a>
                            )}
                            <CopyButton text={asset.sacAddress} label="Copy SAC" />
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[12px] text-[#66706A]">Asset-specific fund balance</p>
                          <p className="font-display text-[26px] font-bold tracking-[-0.03em] tabular-nums text-[#27664F]">
                            {st ? formatAssetWithCode(asset, st.token_balance) : "—"}
                          </p>
                        </div>
                      </div>
                      {st && (
                        <>
                          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12.5px]">
                            <div>
                              <dt className="text-[#66706A]">Reserved (pending)</dt>
                              <dd className="font-mono font-medium text-[#202923] tabular-nums">
                                {formatAssetWithCode(asset, st.reserved)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#66706A]">Available</dt>
                              <dd className="font-mono font-medium text-[#202923] tabular-nums">
                                {formatAssetWithCode(asset, st.available)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#66706A]">Total deposited</dt>
                              <dd className="font-mono font-medium text-[#202923] tabular-nums">
                                {formatAssetWithCode(asset, st.total_deposited)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#66706A]">Total disbursed</dt>
                              <dd className="font-mono font-medium text-[#202923] tabular-nums">
                                {formatAssetWithCode(asset, st.total_paid)}
                                <span className="ml-1 font-normal text-[#66706A]">
                                  ({st.paid_count} payment{st.paid_count === 1 ? "" : "s"})
                                </span>
                              </dd>
                            </div>
                          </dl>
                          <p className="inline-flex flex-wrap items-center gap-2 rounded-[6px] bg-[#DDE8DF] px-3 py-2 text-[12.5px] text-[#27664F]">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            {asset.code}: available = balance − reserved:{" "}
                            {invariantOk ? "holds" : "MISMATCH"}
                            {st.token_balance - (st.total_deposited - st.total_paid) !== 0n && (
                              <span className="text-[#8A6428]">
                                · unattributed {asset.code} (direct transfer outside deposit()):{" "}
                                {formatAssetWithCode(
                                  asset,
                                  st.token_balance - (st.total_deposited - st.total_paid),
                                )}
                              </span>
                            )}
                          </p>
                          <p className="text-[11.5px] leading-[1.5] text-[#8A6428]">
                            Issuer controls — auth required:{" "}
                            {asset.issuerRiskMetadata.authRequired ? "yes" : "no"}; revocable:{" "}
                            {asset.issuerRiskMetadata.authRevocable ? "yes" : "no"}; clawback:{" "}
                            {asset.issuerRiskMetadata.clawbackEnabled ? "yes" : "no"}.{" "}
                            {asset.issuerRiskMetadata.note}
                          </p>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-[12px] leading-[1.55] text-[#66706A]">
              Balances are never summed across currencies. A USDC balance can never satisfy a EURC
              reservation, and no exchange rate or conversion is applied anywhere in Amana.
            </p>
          </div>

          <div className="border-t border-[#E7E3D6] p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-[#202923]">
              Deposits by asset (from contract events)
            </h2>
            <p className="mt-1 text-[12.5px] text-[#66706A]">
              Event history is limited by RPC retention; contract state above is permanent.
            </p>
            <ul className="mt-3 divide-y divide-[#F0EEE4] text-[13px]">
              {events
                .filter((e) => e.kind === "deposit")
                .map((e) => {
                  const asset = e.asset ? assetForSac(e.asset) : undefined;
                  return (
                    <li key={e.key} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[#4B544E]">
                        {asset?.code ?? "?"} deposit by{" "}
                        <span className="font-mono text-[11.5px]">{e.actor?.slice(0, 10)}…</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="font-mono font-medium tabular-nums text-[#202923]">
                          {e.amount !== undefined && asset
                            ? formatAssetWithCode(asset, e.amount)
                            : "—"}
                        </span>
                        {e.txHash && <TxHashLink hash={e.txHash} />}
                      </span>
                    </li>
                  );
                })}
              {events.every((e) => e.kind !== "deposit") && (
                <li className="py-2 text-[#66706A]">No deposit events in the retained window.</li>
              )}
            </ul>
          </div>

          <div className="border-t border-[#E7E3D6] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[#202923]">
                Allocation information (USDC plan)
              </h2>
              <span className="inline-flex items-center border border-[#D8C39A] bg-[#F7EFDF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#8A6428]">
                Descriptive metadata
              </span>
            </div>
            <p className="mt-1 text-[12.5px] text-[#66706A]">
              Planned budgets are display metadata; spent and reserved come from on-chain USDC
              records.
            </p>
            <div
              className="mt-4 flex h-2.5 w-full bg-[#E7E3D6] overflow-hidden rounded-[2px]"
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
                  <p className="flex items-center gap-2 text-[#4B544E]">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-[1px]"
                      style={{ backgroundColor: a.color }}
                      aria-hidden="true"
                    />
                    {a.label}
                  </p>
                  <p className="pl-4.5 flex flex-wrap items-baseline gap-x-2 whitespace-nowrap">
                    <span className="font-semibold text-[#202923] tabular-nums">
                      {formatAssetAmount(usdcAsset, a.assigned)} USDC
                    </span>
                    <span className="text-[11.5px] text-[#66706A] tabular-nums">
                      spent {formatAssetAmount(usdcAsset, a.spent)} · reserved{" "}
                      {formatAssetAmount(usdcAsset, a.reserved)}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-[clamp(1.4rem,2.4vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#202923]">
            Disbursements by currency
          </h2>
          <p className="text-[13.5px] text-[#4B544E]">
            Every entry below reflects current contract state with its original asset, signatory
            counts and transaction references.
          </p>

          {sorted.length === 0 ? (
            <p className="rounded-[10px] border border-dashed border-[#C9D3CA] bg-[#FDFCFA] p-6 text-[13.5px] text-[#66706A]">
              No disbursement records found.
            </p>
          ) : (
            <ul className="space-y-3">
              {sorted.map((d) => {
                const approvers = approvalsBy[d.id.toString()] ?? [];
                const asset = assetForSac(d.asset);
                const createdEvent = events.find(
                  (e) => e.requestId === d.id && e.kind === "disbursement_created",
                );
                const paidEvent = events.find(
                  (e) => e.requestId === d.id && e.kind === "disbursement_paid",
                );
                const approvalEvents = events.filter(
                  (e) => e.requestId === d.id && e.kind === "disbursement_approved",
                );
                return (
                  <li
                    key={d.id.toString()}
                    className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#4B544E]">
                          <DisbursementStatusLabel record={d} threshold={threshold} />
                          <span className="font-mono text-[12px] text-[#66706A]">
                            #{d.id.toString()}
                          </span>
                          <span className="inline-flex items-center rounded-[4px] border border-[#C9D3CA] px-2 py-0.5 text-[12px] font-semibold text-[#202923]">
                            {asset.code}
                          </span>
                          <span>
                            {categoryLabelByCode(d.category)} · {d.resolution_ref}
                          </span>
                        </p>
                        <p className="text-[17px] font-semibold text-[#202923]">{d.purpose}</p>
                        <p className="text-[12px] text-[#66706A]">
                          created {formatDateTime(d.created_at)}
                          {d.executed_at > 0n && <> · executed {formatDateTime(d.executed_at)}</>}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display text-[22px] font-bold tracking-[-0.02em] tabular-nums text-[#27664F]">
                          {formatAssetAmount(asset, d.amount)}{" "}
                          <span className="text-[12px] font-medium text-[#66706A]">{asset.code}</span>
                        </p>
                        <p className="text-[12px] text-[#4B544E]">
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

                    {approvers.length > 0 && (
                      <div className="rounded-[6px] border border-[#E7E3D6] bg-[#F7F6F0] px-3.5 py-2.5 text-[12px] text-[#4B544E]">
                        <p className="font-medium text-[#202923]">Signatory approvals</p>
                        <ul className="mt-1 space-y-1">
                          {approvers.map((addr) => {
                            const ev = approvalEvents.find((e) => e.actor === addr);
                            return (
                              <li
                                key={addr}
                                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
                              >
                                <span className="break-all font-mono text-[11px] text-[#3A453F]">
                                  {addr}
                                </span>
                                {ev?.txHash ? (
                                  <span className="inline-flex items-center gap-1.5 text-[11.5px]">
                                    approval tx <TxHashLink hash={ev.txHash} />
                                  </span>
                                ) : (
                                  <span className="text-[11.5px] text-[#66706A]">
                                    on-chain approval recorded
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#66706A]">
                      <span className="break-all font-mono text-[11px]">
                        recipient {d.recipient} · asset {d.asset}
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

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3">
          <h2 className="text-[16px] font-semibold text-[#202923]">Verify it yourself</h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-[13.5px] leading-[1.6] text-[#4B544E]">
            <li>
              Open the contract in Stellar Expert (link above) and inspect its Wasm hash and
              transaction history directly.
            </li>
            <li>
              Clone the repository and run{" "}
              <span className="font-mono text-[12px] text-[#202923]">npm run e2e:verify</span> — it
              re-reads contract state and asset metadata (SAC symbol/decimals), re-checks the
              per-asset accounting invariants, and re-fetches every recorded transaction hash from
              Stellar RPC.
            </li>
            <li>
              Or call Stellar RPC yourself (simulate{" "}
              <span className="font-mono text-[12px] text-[#202923]">get_stats</span>,{" "}
              <span className="font-mono text-[12px] text-[#202923]">get_asset_stats(asset)</span>,{" "}
              <span className="font-mono text-[12px] text-[#202923]">get_fund</span>,{" "}
              <span className="font-mono text-[12px] text-[#202923]">list_disbursements</span>). No
              wallet or signature can change these numbers — they are contract state.
            </li>
          </ol>
          <p className="text-[13px] leading-[1.65] text-[#4B544E]">
            Read the full verification method, the three kinds of evidence and the recorded Testnet
            example in the documentation:{" "}
            <Link
              to="/docs/verify-payment"
              className="font-semibold text-[#153D32] underline underline-offset-2 decoration-[#B7C9BC] hover:decoration-[#153D32]"
            >
              How anyone can verify a payment
            </Link>
            .
          </p>
          <p className="text-[12px] text-[#66706A]">
            Testnet prototype: funds are test stablecoins (USDC, EURC) with no monetary value.
            Deployed wasm hash <span className="font-mono">{WASM_SHA256.slice(0, 16)}…</span>.
            Amana does not guarantee redeemability or a peg for any issuer-controlled stablecoin.
          </p>
        </section>
      </main>
    </div>
  );
}
