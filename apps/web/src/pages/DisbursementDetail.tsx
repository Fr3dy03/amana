import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Clock,
  Play,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Disbursement } from "@amana/contract-client";
import { AppShell } from "../components/layout/AppShell";
import {
  ApprovalProgress,
  DisbursementStatusLabel,
  ErrorLine,
  TestnetNotice,
} from "../components/ui/data";
import { Button, CopyButton, TxHashLink } from "../components/ui/controls";
import { TxProgressPanel } from "../components/ui/tx";
import { useChainData, roleFor } from "../hooks/useChainData";
import { useWallet } from "../services/wallet";
import { runTx, type TxProgress } from "../services/tx";
import {
  checkRecipientAsset,
  describeError,
  fetchApprovals,
  fetchDisbursement,
  type RecipientAssetCheck,
} from "../services/stellar";
import { formatDateTime } from "../services/format";
import { assetForSac, formatAssetAmount } from "../services/assets";
import { categoryLabelByCode } from "../services/categories";
import { actorLabel } from "../services/describe";
import { FUND_META, POLICY } from "../services/config";

type ActionKind = "approve" | "execute" | "cancel";

export function DisbursementDetailPage() {
  const { id: idParam } = useParams();
  const wallet = useWallet();
  const { fund, disbursements, events, loading, lastLoadedAt, refresh } = useChainData();
  const threshold = fund?.threshold ?? POLICY.threshold;

  const requestId = useMemo(() => {
    if (!idParam || !/^\d+$/.test(idParam)) return null;
    return BigInt(idParam);
  }, [idParam]);

  const fromContext = disbursements.find((d) => requestId !== null && d.id === requestId) ?? null;
  const [fetched, setFetched] = useState<Disbursement | null>(null);
  const [approvers, setApprovers] = useState<string[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const record = fromContext ?? fetched;

  const loadExtras = useCallback(async () => {
    if (requestId === null) return;
    try {
      if (!fromContext) setFetched(await fetchDisbursement(requestId));
      setApprovers(await fetchApprovals(requestId));
      setLoadError(null);
    } catch (err) {
      setLoadError(describeError(err));
    }
  }, [requestId, fromContext]);

  useEffect(() => {
    void loadExtras();
  }, [loadExtras, lastLoadedAt]);

  const [progress, setProgress] = useState<TxProgress | null>(null);
  const [activeAction, setActiveAction] = useState<ActionKind | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [recipientCheck, setRecipientCheck] = useState<RecipientAssetCheck | null>(null);

  // Recipient pre-flight for the request's own asset (advisory; the SAC transfer decides).
  useEffect(() => {
    if (!record || record.status !== 0) {
      setRecipientCheck(null);
      return;
    }
    let cancelled = false;
    const assetForCheck = assetForSac(record.asset);
    void checkRecipientAsset(record.recipient, assetForCheck).then((res) => {
      if (!cancelled) setRecipientCheck(res);
    });
    return () => {
      cancelled = true;
    };
  }, [record, lastLoadedAt]);

  const role = roleFor(wallet.address, fund);
  const eventFor = useCallback(
    (kind: string, signer?: string) =>
      events.find(
        (e) =>
          e.kind === kind &&
          e.requestId === requestId &&
          (signer === undefined || e.actor === signer),
      ),
    [events, requestId],
  );
  const createdEvent = eventFor("disbursement_created");
  const paidEvent = eventFor("disbursement_paid");

  async function act(kind: ActionKind) {
    if (!wallet.address || activeAction !== null || requestId === null) return;
    setActiveAction(kind);
    setProgress({ phase: "simulating" });
    try {
      if (kind === "approve") {
        await runTx({
          wallet,
          build: (client) =>
            client.approve_disbursement({ signer: wallet.address as string, request_id: requestId }),
          onProgress: setProgress,
        });
      } else if (kind === "execute") {
        await runTx({
          wallet,
          build: (client) => client.execute_disbursement({ request_id: requestId }),
          onProgress: setProgress,
        });
      } else {
        await runTx({
          wallet,
          build: (client) =>
            client.cancel_disbursement({ caller: wallet.address as string, request_id: requestId }),
          onProgress: setProgress,
        });
      }
      await refresh();
      await loadExtras();
    } catch {
      // TxProgressPanel shows the human-readable reason
    } finally {
      setActiveAction(null);
      setConfirmCancel(false);
    }
  }

  if (requestId === null) {
    return (
      <AppShell title="Requests">
        <ErrorLine message="Invalid request id in the URL." />
      </AppShell>
    );
  }

  if (!record && loading) {
    return (
      <AppShell title="Requests">
        <p className="text-[13.5px] text-[#4B544E]">Reading the request from Stellar Testnet…</p>
      </AppShell>
    );
  }

  if (!record) {
    return (
      <AppShell title="Requests">
        <div className="max-w-xl space-y-4">
          <Link
            to="/disbursements"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#27664F] hover:text-[#153D32]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to requests
          </Link>
          <ErrorLine message={loadError ?? "Request not found on-chain."} />
        </div>
      </AppShell>
    );
  }

  const pending = record.status === 0;
  const thresholdMet = record.approvals >= threshold;
  const isSignatory = role.kind === "signatory";
  const hasApproved = approvers?.includes(wallet.address ?? "") ?? false;
  const isAdmin = role.kind === "admin";
  const busy = activeAction !== null;
  const recipientLabel = actorLabel(record.recipient, fund);
  const asset = assetForSac(record.asset);

  return (
    <AppShell
      title="Requests"
      breadcrumb={
        <>
          <Link to="/disbursements" className="hover:text-[#202923]">
            Requests
          </Link>{" "}
          / <span className="font-medium text-[#202923]">#{record.id.toString()}</span>
        </>
      }
    >
      <div className="space-y-6">
        <Link
          to="/disbursements"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#4B544E] hover:text-[#202923] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to disbursements
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <p className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#4B544E]">
              <DisbursementStatusLabel record={record} threshold={threshold} />
              <span className="font-mono text-[12px] text-[#66706A]">#{record.id.toString()}</span>
              <span aria-hidden="true">·</span>
              <span>{categoryLabelByCode(record.category)}</span>
            </p>
            <h1 className="font-display text-[clamp(1.9rem,3.4vw,2.8rem)] font-semibold tracking-[-0.035em] leading-[1.03] text-[#202923]">
              {record.purpose}
            </h1>
          </div>
          <div className="lg:text-right shrink-0">
            <p className="text-[12px] text-[#66706A]">Requested amount</p>
            <p className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-bold tracking-[-0.03em] tabular-nums text-[#27664F]">
              {formatAssetAmount(asset, record.amount)}{" "}
              <span className="text-[15px] font-medium text-[#66706A] tracking-normal">{asset.code}</span>
            </p>
          </div>
        </div>

        <TestnetNotice
          compact
          message={`Signatory approvals and payment release below execute as real transactions on Stellar Testnet — with test ${asset.code} that has no monetary value.`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-5">
              <h2 className="text-[17px] font-semibold text-[#202923] border-b border-[#E7E3D6] pb-3">
                Request details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-[13.5px]">
                <div className="space-y-1 sm:col-span-2">
                  <p className="text-[12px] text-[#66706A]">Settlement asset (immutable)</p>
                  <p className="font-semibold text-[#202923]">
                    {asset.code} — {asset.name} ({asset.fiatCurrency}, {asset.network})
                  </p>
                  <p className="font-mono text-[11px] text-[#3A453F] break-all">
                    SAC {record.asset}
                  </p>
                  <p className="font-mono text-[11px] text-[#3A453F] break-all">Issuer {asset.issuer}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[12px] text-[#66706A]">Recipient</p>
                  <p className="font-semibold text-[#202923]">{recipientLabel}</p>
                  <p className="flex items-center gap-2 font-mono text-[12px] text-[#3A453F]">
                    <span className="truncate">{record.recipient}</span>
                    <CopyButton text={record.recipient} label="Copy address" />
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[12px] text-[#66706A]">Resolution reference</p>
                  <p className="font-mono text-[14px] font-medium text-[#202923]">
                    {record.resolution_ref}
                  </p>
                  <p className="text-[12px] text-[#66706A]">
                    Category: {categoryLabelByCode(record.category)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[12px] text-[#66706A]">Created by</p>
                  <p className="font-semibold text-[#202923]">{actorLabel(record.creator, fund)}</p>
                  <p className="font-mono text-[12px] text-[#3A453F] truncate">{record.creator}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[12px] text-[#66706A]">Timeline</p>
                  <p className="text-[#202923]">Created {formatDateTime(record.created_at)}</p>
                  {record.executed_at > 0n && (
                    <p className="text-[#202923]">Executed {formatDateTime(record.executed_at)}</p>
                  )}
                  {createdEvent?.txHash && (
                    <p className="flex flex-wrap items-center gap-2 text-[12px] text-[#66706A]">
                      <span>Creation tx:</span>
                      <TxHashLink hash={createdEvent.txHash} />
                    </p>
                  )}
                </div>
              </div>

              <p className="rounded-[6px] bg-[#F7F6F0] px-3.5 py-2.5 text-[12.5px] leading-[1.55] text-[#4B544E]">
                Financial fields are fixed at creation: no contract function can change the
                recipient, amount, category, purpose or reference afterwards.
              </p>
            </div>

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#E7E3D6] pb-3">
                <h2 className="text-[17px] font-semibold text-[#202923]">Approval progress</h2>
                <Link
                  to="/verify"
                  className="text-[13px] font-semibold text-[#27664F] hover:text-[#153D32]"
                >
                  Public verification
                </Link>
              </div>

              <ApprovalProgress
                completed={record.approvals}
                required={threshold}
                totalSignatories={fund?.signatories.length ?? 3}
              />

              <ul className="divide-y divide-[#F0EEE4]">
                {(fund?.signatories ?? []).map((addr, i) => {
                  const approved = approvers?.includes(addr) ?? false;
                  const ev = eventFor("disbursement_approved", addr);
                  const label =
                    (FUND_META.signatoryLabels as Record<string, string>)[`signatory${i + 1}`] ??
                    `Signatory ${i + 1}`;
                  return (
                    <li key={addr} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[#202923]">
                          {label}
                          {wallet.address === addr && (
                            <span className="ml-2 text-[12px] font-medium text-[#27664F]">
                              (you)
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[12px] text-[#66706A]">
                          {addr.slice(0, 8)}…{addr.slice(-4)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {ev?.txHash && <TxHashLink hash={ev.txHash} label="approval tx" />}
                        {approved ? (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#27664F]">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#66706A]">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {record.status === 0 ? "Awaiting approval" : "No approval recorded"}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            {record.status === 1 && (
              <div className="rounded-[10px] border border-[#C9D9CC] bg-[#DDE8DF]/70 p-5 sm:p-6 space-y-4">
                <h2 className="flex items-center gap-2 text-[17px] font-semibold text-[#27664F]">
                  <BadgeCheck className="w-5 h-5" aria-hidden="true" /> Payment executed
                </h2>
                <p className="text-[13.5px] leading-[1.55] text-[#3A453F]">
                  The contract released the reserved funds to the approved recipient. The executor
                  could not alter the recipient or the amount.
                </p>
                <dl className="space-y-2 text-[13.5px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Amount</dt>
                    <dd className="font-mono font-medium text-[#202923] tabular-nums">
                      {formatAssetAmount(asset, record.amount)} {asset.code}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Executed at</dt>
                    <dd className="text-[#202923]">{formatDateTime(record.executed_at)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#4B544E]">Transaction</dt>
                    <dd>
                      {paidEvent?.txHash ? (
                        <TxHashLink hash={paidEvent.txHash} label="payment tx" />
                      ) : (
                        <span className="text-[12px] text-[#66706A]">see explorer</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {record.status === 2 && (
              <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-2">
                <h2 className="flex items-center gap-2 text-[17px] font-semibold text-[#202923]">
                  <Ban className="w-5 h-5" aria-hidden="true" /> Request cancelled
                </h2>
                <p className="text-[13.5px] leading-[1.55] text-[#4B544E]">
                  The administrator cancelled this request before execution. Its reserved amount
                  was released back to the fund&apos;s available balance.
                </p>
              </div>
            )}
            {pending && (
              <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-5">
                <div className="border-b border-[#E7E3D6] pb-3">
                  <h2 className="text-[17px] font-semibold text-[#202923]">Authorisation actions</h2>
                  <p className="mt-1 text-[12.5px] text-[#4B544E]">
                    Threshold: {record.approvals} of {threshold} approvals completed
                    {thresholdMet ? " — ready to execute" : ""}.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Button
                    className="w-full"
                    onClick={() => void act("approve")}
                    disabled={!isSignatory || hasApproved || busy}
                    busy={activeAction === "approve"}
                  >
                    Approve request
                  </Button>
                  <p className="text-[12.5px] leading-[1.5] text-[#4B544E]">
                    {!wallet.address
                      ? "Connect a designated signatory wallet to approve."
                      : !isSignatory
                        ? "The connected wallet is not a designated signatory — only signatories can approve."
                        : hasApproved
                          ? "You have already approved this request."
                          : "Your wallet signs the approval transaction; the contract records it on-chain."}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Button
                    variant={thresholdMet ? "brass" : "secondary"}
                    className="w-full"
                    onClick={() => void act("execute")}
                    disabled={!wallet.address || busy}
                    busy={activeAction === "execute"}
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {thresholdMet ? "Execute payment" : "Attempt execution (will be refused)"}
                  </Button>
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
                  <p className="text-[12.5px] leading-[1.5] text-[#4B544E]">
                    {!wallet.address
                      ? "Connect any wallet to submit execution (it pays the network fee)."
                      : !thresholdMet
                        ? `Approvals ${record.approvals}/${threshold} — the contract refuses to release funds until the threshold is met. You can try: the refusal is enforced on-chain.`
                        : "Threshold met. Execution is permissionless — the contract pays the stored recipient the stored amount."}
                  </p>
                </div>

                {isAdmin && (
                  <div className="pt-4 border-t border-[#E7E3D6]">
                    {confirmCancel ? (
                      <div className="space-y-3">
                        <p className="text-[13px] text-[#4B544E]">
                          Cancel request #{record.id.toString()} and release{" "}
                          {formatAssetAmount(asset, record.amount)} {asset.code}? This cannot be undone.
                        </p>
                        <div className="flex gap-2">
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => void act("cancel")}
                            busy={activeAction === "cancel"}
                          >
                            Confirm cancel
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setConfirmCancel(false)}>
                            Keep request
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        variant="danger"
                        size="sm"
                        className="w-full"
                        onClick={() => setConfirmCancel(true)}
                        disabled={busy}
                      >
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Cancel request
                        (administrator)
                      </Button>
                    )}
                  </div>
                )}

                {progress && (
                  <div>
                    <TxProgressPanel progress={progress} />
                  </div>
                )}
              </div>
            )}

            <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5">
              <p className="flex items-start gap-2 text-[12.5px] leading-[1.55] text-[#4B544E]">
                <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-[#27664F]" aria-hidden="true" />
                Every action on this page is verified against the deployed Soroban contract and
                linked to its Stellar Testnet transaction.
              </p>
              <Link
                to="/verify"
                className="mt-3 inline-flex text-[13px] font-semibold text-[#27664F] hover:text-[#153D32] underline underline-offset-2"
              >
                Open public verification
              </Link>
            </div>

          </div>
        </div>
      </div>
    </AppShell>
  );
}

