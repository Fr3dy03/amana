import type { FundConfig } from "@amana/contract-client";
import type { AuditEvent } from "./events";
import { formatAssetWithCode, assetForSac } from "./assets";
import { FUND_META, ACCOUNTS, IS_LOCAL_FUND } from "./config";
import { categoryLabelByCode } from "./categories";

/** Human label for an address based on the public deployment + fund config. */
export function actorLabel(address: string | undefined, fund: FundConfig | null): string {
  if (!address) return "—";
  if (IS_LOCAL_FUND) {
    if (address === fund?.admin) return "Administrator";
    const localIdx = fund?.signatories.findIndex((s) => s === address) ?? -1;
    if (localIdx >= 0) return `Signatory ${String.fromCharCode(65 + localIdx)}`;
    return "Recipient";
  }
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
  /** Formatted amount WITH the asset code, e.g. "200.00 USDC". */
  amount?: string;
  /** Asset code for filtering, when the event is asset-specific. */
  assetCode?: string;
  /** SAC address for filtering, when the event is asset-specific. */
  asset?: string;
  txHash: string;
  date: string;
}

/** Plain-language description of one on-chain audit event. */
export function describeAuditEvent(ev: AuditEvent, fund: FundConfig | null): EventDescription {
  const asset = ev.asset ? assetForSac(ev.asset) : undefined;
  const amount =
    ev.amount !== undefined && asset ? formatAssetWithCode(asset, ev.amount) : undefined;
  const assetCode = asset?.code;
  switch (ev.kind) {
    case "fund_initialized":
      return {
        title: "Fund initialized",
        detail: `${ev.fundId ?? ""} configured with a ${ev.threshold ?? "?"}-of-${
          fund?.signatories.length ?? "?"
        } approval threshold${ev.assetCount !== undefined ? ` and ${ev.assetCount} approved settlement assets` : ""}`,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
    case "deposit":
      return {
        title: "Contribution received",
        detail: `${amount ?? ""} deposited into the fund contract by ${actorLabel(ev.actor, fund)}`,
        amount,
        assetCode,
        asset: ev.asset,
        txHash: ev.txHash,
        date: ev.closedAt,
      };
    case "disbursement_created":
      return {
        title: "Disbursement request created",
        detail: `${ev.purpose ?? "Request"} submitted in ${assetCode ?? "an approved asset"} under ${categoryLabelByCode(
          ev.category ?? 7,
        )} with reference ${ev.resolutionRef ?? "—"}`,
        amount,
        assetCode,
        asset: ev.asset,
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
        assetCode,
        asset: ev.asset,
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
        amount,
        assetCode,
        asset: ev.asset,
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
