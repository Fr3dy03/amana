import { rpc } from "@stellar/stellar-sdk";
import { readClient, server } from "./stellar";
import { CONTRACT_ID, DEPLOYMENT_TX } from "./config";

export type AuditEventKind =
  | "fund_initialized"
  | "deposit"
  | "disbursement_created"
  | "disbursement_approved"
  | "disbursement_paid"
  | "disbursement_cancelled";

export interface AuditEvent {
  key: string;
  kind: AuditEventKind;
  ledger: number;
  closedAt: string;
  txHash: string;
  requestId?: bigint;
  amount?: bigint;
  actor?: string;
  recipient?: string;
  category?: number;
  purpose?: string;
  resolutionRef?: string;
  approvals?: number;
  threshold?: number;
  totalDeposited?: bigint;
  fundId?: string;
  actorRole?: string;
}

export interface AuditTrailResult {
  events: AuditEvent[];
  /** false when the RPC retention window cut off part of the event history */
  complete: boolean;
}

const KIND_BY_NAME: Record<string, AuditEventKind> = {
  FundInitialized: "fund_initialized",
  Deposit: "deposit",
  DisbursementCreated: "disbursement_created",
  DisbursementApproved: "disbursement_approved",
  DisbursementPaid: "disbursement_paid",
  DisbursementCancelled: "disbursement_cancelled",
};

function toAuditEvent(ev: rpc.Api.EventResponse): AuditEvent | null {
  const parsed = readClient().parseEvent(ev.topic, ev.value);
  if (!parsed) return null;
  const kind = KIND_BY_NAME[parsed.name];
  if (!kind) return null;

  const base: AuditEvent = {
    key: ev.id,
    kind,
    ledger: ev.ledger,
    closedAt: ev.ledgerClosedAt,
    txHash: ev.txHash ?? "",
  };

  switch (parsed.name) {
    case "FundInitialized":
      return {
        ...base,
        actor: parsed.data.admin,
        threshold: parsed.data.threshold,
        fundId: parsed.data.fund_id,
      };
    case "Deposit":
      return {
        ...base,
        actor: parsed.data.from,
        amount: parsed.data.amount,
        totalDeposited: parsed.data.total_deposited,
      };
    case "DisbursementCreated":
      return {
        ...base,
        requestId: parsed.data.id,
        category: parsed.data.category,
        actor: parsed.data.creator,
        recipient: parsed.data.recipient,
        amount: parsed.data.amount,
        purpose: parsed.data.purpose,
        resolutionRef: parsed.data.resolution_ref,
      };
    case "DisbursementApproved":
      return {
        ...base,
        requestId: parsed.data.id,
        actor: parsed.data.signer,
        approvals: parsed.data.approvals,
        threshold: parsed.data.threshold,
      };
    case "DisbursementPaid":
      return {
        ...base,
        requestId: parsed.data.id,
        recipient: parsed.data.recipient,
        amount: parsed.data.amount,
      };
    case "DisbursementCancelled":
      return {
        ...base,
        requestId: parsed.data.id,
        actor: parsed.data.caller,
        amount: parsed.data.amount,
      };
    default:
      return null;
  }
}

/**
 * Fetch the contract's full event history (paginated via cursor).
 * Falls back to the RPC retention window if the deployment ledger has aged out.
 */
export async function fetchAuditEvents(): Promise<AuditTrailResult> {
  const filters = [
    { type: "contract" as const, contractIds: [CONTRACT_ID] },
  ];
  let startLedger: number | undefined;
  let complete = true;

  try {
    const deployTx = await server.getTransaction(DEPLOYMENT_TX.deploy);
    if ("ledger" in deployTx && typeof deployTx.ledger === "number" && deployTx.ledger > 0) {
      startLedger = deployTx.ledger;
    }
  } catch {
    startLedger = undefined;
  }
  if (!startLedger || startLedger <= 0) {
    const latest = await server.getLatestLedger();
    startLedger = Math.max(1, latest.sequence - 17_000);
    complete = false;
  }

  const raw: rpc.Api.EventResponse[] = [];
  let cursor: string | undefined;

  for (let page = 0; page < 25; page += 1) {
    let resp: rpc.Api.GetEventsResponse;
    try {
      resp = cursor
        ? await server.getEvents({ filters, cursor, limit: 100 })
        : await server.getEvents({ startLedger, filters, limit: 100 });
    } catch (err) {
      if (page === 0 && !cursor) {
        // startLedger likely outside retention: retry from the retained window.
        complete = false;
        const latest = await server.getLatestLedger();
        resp = await server.getEvents({
          startLedger: Math.max(1, latest.sequence - 17_000),
          filters,
          limit: 100,
        });
      } else {
        throw err;
      }
    }
    raw.push(...resp.events);
    if (!resp.cursor || resp.events.length < 100) break;
    cursor = resp.cursor;
  }

  const events = raw
    .map(toAuditEvent)
    .filter((e): e is AuditEvent => e !== null);

  return { events, complete };
}
