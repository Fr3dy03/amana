import type { FundConfig } from "@amana/contract-client";
import type { AuditEvent } from "./events";
import { formatUsdc } from "./format";
import { FUND_META, ACCOUNTS } from "./config";
import { categoryLabelByCode } from "./categories";

/** Human label for an address based on the public deployment + fund config. */
export function actorLabel(address: string | undefined, fund: FundConfig | null): string {
  if (!address) return "—";
  if (address === (fund?.admin ?? ACCOUNTS.admin)) return FUND_META.adminLabel;
  if (address === ACCOUNTS.recipient) return FUND_META.recipientLabel;
  const idx = fund?.signatories.findIndex((s) => s === address) ?? -1;
  if (idx >= 0) {
    const key = `signatory${idx + 1}`;
    return (FUND_META.signatoryLabels as Record<string, string>)[key] ?? `Signatory ${idx + 1}`;
  }
  return "External wallet";
}

export interface EventDescription {
  title: string;
  detail: string;
  amount?: string;
  txHash: string;
  date: string;
}

/** Plain-language description of one on-chain audit event. */
export function describeAuditEvent(ev: AuditEvent, fund: FundConfig | null): EventDescription {
  const amount = ev.amount !== undefined ? `${formatUsdc(ev.amount)} USDC` : undefined;
  switch (ev.kind) {
    case "fund_initialized":
      return {
        title: "Fund initialized",
        detail: `${ev.fundId ?? ""} configured with a ${ev.threshold ?? "?"}-of-${
          fund?.signatories.length ?? "?"
        } approval threshold`,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
    case "deposit":
      return {
        title: "Contribution received",
        detail: `${amount ?? ""} deposited into the fund contract by ${actorLabel(ev.actor, fund)}`,
        amount,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
    case "disbursement_created":
      return {
        title: "Disbursement request created",
        detail: `${ev.purpose ?? "Request"} submitted under ${categoryLabelByCode(
          ev.category ?? 7,
        )} with reference ${ev.resolutionRef ?? "—"}`,
        amount,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
    case "disbursement_approved":
      return {
        title: "Signatory approval recorded",
        detail: `${actorLabel(ev.actor, fund)} approved request #${ev.requestId?.toString() ?? "?"} (${
          ev.approvals ?? "?"
        } of ${ev.threshold ?? fund?.threshold ?? "?"} required approvals)`,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
    case "disbursement_paid":
      return {
        title: "Payment executed",
        detail: `${amount ?? ""} paid to ${actorLabel(ev.recipient, fund)} for request #${
          ev.requestId?.toString() ?? "?"
        }`,
        amount,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
    case "disbursement_cancelled":
      return {
        title: "Request cancelled",
        detail: `Request #${ev.requestId?.toString() ?? "?"} cancelled by ${actorLabel(
          ev.actor,
          fund,
        )}; ${amount ?? "reserved funds"} released`,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
  }
}

/** Short UTC date like "28 Dec 2026 · 15:04 UTC". */
export function shortDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
