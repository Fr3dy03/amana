import { AlertTriangle, CheckCircle2, Clock, Info, ShieldCheck, XCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function MetricItem({
  label,
  value,
  note,
  highlight = false,
}: {
  label: string;
  value: string;
  note?: string;
  highlight?: boolean;
}) {
  return (
    <div className="py-4 sm:py-5">
      <p className="text-[13px] font-medium text-[#575B62]">{label}</p>
      <p
        className={`mt-1.5 text-[26px] sm:text-[30px] leading-[1.15] font-semibold tracking-tight tabular-nums ${
          highlight ? "text-[#0B6E75]" : "text-[#0E0E10]"
        }`}
      >
        {value}
      </p>
      {note && <p className="mt-1.5 text-[12px] text-[#575B62]">{note}</p>}
    </div>
  );
}

export type StatusKey = "pending_approval" | "ready_for_execution" | "paid" | "cancelled";

interface StatusMeta {
  label: string;
  textClass: string;
  Icon: LucideIcon;
}

const STATUS_META: Record<StatusKey, StatusMeta> = {
  pending_approval: { label: "Pending approval", textClass: "text-[#A16207]", Icon: Clock },
  ready_for_execution: {
    label: "Ready for execution",
    textClass: "text-[#0B6E75]",
    Icon: ShieldCheck,
  },
  paid: { label: "Paid", textClass: "text-[#0B6E75]", Icon: CheckCircle2 },
  cancelled: { label: "Cancelled", textClass: "text-[#737880]", Icon: XCircle },
};

export function statusKeyFor(
  record: { status: number; approvals: number },
  threshold: number,
): StatusKey {
  if (record.status === 1) return "paid";
  if (record.status === 2) return "cancelled";
  return record.approvals >= threshold ? "ready_for_execution" : "pending_approval";
}

export function statusTextFor(
  record: { status: number; approvals: number },
  threshold: number,
): string {
  return STATUS_META[statusKeyFor(record, threshold)].label;
}

export function DisbursementStatusLabel({
  record,
  threshold,
  className = "",
}: {
  record: { status: number; approvals: number };
  threshold: number;
  className?: string;
}) {
  const meta = STATUS_META[statusKeyFor(record, threshold)];
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap ${meta.textClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function ApprovalProgress({
  completed,
  required,
  totalSignatories,
  compact = false,
}: {
  completed: number;
  required: number;
  totalSignatories: number;
  compact?: boolean;
}) {
  const capped = Math.max(0, Math.min(completed, required));
  const ratio = required > 0 ? capped / required : 0;
  const thresholdMet = completed >= required;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="font-medium text-[#0E0E10] tabular-nums">
          {completed} of {required} required approvals
        </span>
        {!compact && (
          <span className="text-[#575B62] text-[12px] tabular-nums">
            {totalSignatories} designated signatories
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuenow={completed}
        aria-valuemin={0}
        aria-valuemax={required}
        aria-label={`${completed} of ${required} required signatory approvals completed`}
        className="h-1.5 w-full bg-[#E5E5E0] overflow-hidden rounded-[1px]"
      >
        <div
          className={`h-full w-full origin-left transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            thresholdMet ? "bg-[#0B6E75]" : "bg-[#D93B1E]"
          }`}
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, ratio))})` }}
        />
      </div>
    </div>
  );
}

/** Visible Testnet disclosure — shown at the top of every workspace page. */
export function TestnetNotice({ message, compact = false }: { message?: string; compact?: boolean }) {
  return (
    <div
      role="status"
      className={`border border-[#DDDDD7] bg-[#FFFFFF] text-[#484C52] rounded-[10px] flex items-center gap-2.5 ${
        compact ? "px-3.5 py-2 text-[12.5px]" : "px-4 py-2.5 text-[13px]"
      }`}
    >
      <Info className="w-4 h-4 text-[#A16207] shrink-0" strokeWidth={1.8} aria-hidden="true" />
      <p className="leading-[1.45]">
        <span className="font-semibold text-[#0E0E10]">Stellar Testnet</span>
        <span className="mx-1.5 text-[#B7C0BB]" aria-hidden="true">
          ·
        </span>
        <span>
          {message ??
            "Live on-chain state. Amounts are test stablecoins (USDC, EURC) with no monetary value, and all names are fictional demonstration data."}
        </span>
      </p>
    </div>
  );
}

export function ErrorLine({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-[6px] border border-[#E8BEB6] bg-[#FCECE9] px-3.5 py-2.5 text-[13px] text-[#B82D14]"
    >
      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[10px] border border-dashed border-[#C5C5BD] bg-[#FFFFFF] px-6 py-12 text-center">
      <p className="text-[15px] font-semibold text-[#0E0E10]">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-[13.5px] text-[#575B62]">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
