import type { Disbursement } from "@amana/contract-client";
import type { AuditEvent } from "./events";
import { ACTIVE_FUND_SHORT, CATEGORY_LABELS } from "./config";
import { explorerTx } from "./format";
import { assetForSac, formatAssetAmount } from "./assets";

function csvCell(value: string | number | bigint | undefined | null): string {
  if (value === undefined || value === null) return "";
  const text = typeof value === "bigint" ? value.toString() : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

const HEADER = [
  "timestamp_utc",
  "record_type",
  "disbursement_id",
  "asset_code",
  "asset_contract",
  "amount",
  "amount_base_units",
  "status",
  "actor",
  "recipient",
  "category",
  "purpose",
  "resolution_ref",
  "tx_hash",
  "explorer_url",
] as const;

function categoryLabel(code: number | undefined): string {
  if (code === undefined) return "";
  const names = [
    "Water",
    "Education",
    "Health",
    "Energy",
    "Infrastructure",
    "Environment",
    "Enterprise",
    "Other",
  ];
  const name = names[code] ?? "Other";
  return CATEGORY_LABELS[name] ?? name;
}

/**
 * Build the audit-trail CSV from CONFIRMED on-chain events, plus one clearly
 * marked row per PENDING (reserved, not yet paid) disbursement so that
 * pending requests can never be mistaken for completed payments.
 * Every row preserves the original asset and amount (base units + formatted).
 */
export function buildAuditCsv(events: AuditEvent[], disbursements: Disbursement[]): string {
  const lines: string[] = [HEADER.join(",")];
  const push = (cells: (string | number | bigint | undefined)[]) => {
    lines.push(cells.map(csvCell).join(","));
  };

  for (const ev of events) {
    const asset = ev.asset ? assetForSac(ev.asset) : undefined;
    push([
      ev.closedAt,
      ev.kind,
      ev.requestId !== undefined ? ev.requestId.toString() : "",
      asset?.code ?? "",
      ev.asset ?? "",
      ev.amount !== undefined && asset ? formatAssetAmount(asset, ev.amount) : "",
      ev.amount !== undefined ? ev.amount.toString() : "",
      "confirmed",
      ev.actor ?? "",
      ev.recipient ?? "",
      categoryLabel(ev.category),
      ev.purpose ?? "",
      ev.resolutionRef ?? "",
      ev.txHash,
      ev.txHash ? explorerTx(ev.txHash) : "",
    ]);
  }

  const createTxByRequest = new Map<string, string>();
  for (const ev of events) {
    if (ev.kind === "disbursement_created" && ev.requestId !== undefined && ev.txHash) {
      createTxByRequest.set(ev.requestId.toString(), ev.txHash);
    }
  }

  for (const d of disbursements) {
    if (d.status !== 0) continue; // only Pending rows here; paid/cancelled come from events
    const tx = createTxByRequest.get(d.id.toString()) ?? "";
    const asset = assetForSac(d.asset);
    push([
      "",
      "disbursement_pending",
      d.id.toString(),
      asset.code,
      d.asset,
      formatAssetAmount(asset, d.amount),
      d.amount.toString(),
      "pending — reserved, not yet paid",
      d.creator,
      d.recipient,
      categoryLabel(d.category),
      d.purpose,
      d.resolution_ref,
      tx,
      tx ? explorerTx(tx) : "",
    ]);
  }

  return lines.join("\r\n");
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function auditCsvFilename(): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const fund = ACTIVE_FUND_SHORT.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
  return `amana-audit-${fund}-${stamp}.csv`;
}
