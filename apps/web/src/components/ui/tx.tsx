import { CheckCircle2, Clock3, Loader2, ShieldAlert, XCircle } from "lucide-react";
import type { TxProgress } from "../../services/tx";
import { TxHashLink } from "./controls";

const PHASE_TEXT: Record<string, string> = {
  simulating: "Simulating against the contract…",
  "awaiting-wallet": "Check your wallet — waiting for your signature…",
  submitting: "Submitting the signed transaction…",
};

/** Inline status panel for a wallet transaction lifecycle. */
export function TxProgressPanel({ progress }: { progress: TxProgress | null }) {
  if (!progress || progress.phase === "idle") return null;

  if (
    progress.phase === "simulating" ||
    progress.phase === "awaiting-wallet" ||
    progress.phase === "submitting"
  ) {
    return (
      <div className="flex items-center gap-2 rounded-[6px] border border-[#DDDDD7] bg-[#FFFFFF] px-3.5 py-2.5 text-[13px] text-[#484C52]">
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        {PHASE_TEXT[progress.phase]}
      </div>
    );
  }

  if (progress.phase === "confirmed") {
    return (
      <div className="flex flex-col gap-1 rounded-[6px] border border-[#B7DCD8] bg-[#E8F5F6] px-3.5 py-2.5 text-[13px] text-[#0B6E75]">
        <span className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> Confirmed on-chain
        </span>
        {progress.hash && (
          <span className="text-[#484C52]">
            Transaction: <TxHashLink hash={progress.hash} />
          </span>
        )}
      </div>
    );
  }

  if (progress.phase === "pending") {
    return (
      <div className="flex flex-col gap-1 rounded-[6px] border border-[#EAD9AE] bg-[#FDF5E6] px-3.5 py-2.5 text-[13px] text-[#A16207]">
        <span className="flex items-center gap-2 font-semibold">
          <Clock3 className="w-4 h-4 shrink-0" aria-hidden="true" /> Submitted — awaiting
          confirmation
        </span>
        <span className="text-[#484C52]">
          {progress.message ?? "Polling the network for the result."}
        </span>
        {progress.hash && (
          <span>
            Transaction: <TxHashLink hash={progress.hash} /> — keep the hash and check the
            explorer at any time.
          </span>
        )}
      </div>
    );
  }

  if (progress.phase === "rejected") {
    return (
      <div className="flex items-center gap-2 rounded-[6px] border border-[#DDDDD7] bg-[#F7F7F5] px-3.5 py-2.5 text-[13px] text-[#484C52]">
        <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
        {progress.message ?? "Signature request rejected in the wallet — nothing was submitted."}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex flex-col gap-1 rounded-[6px] border border-[#E8BEB6] bg-[#FCECE9] px-3.5 py-2.5 text-[13px] text-[#B82D14]"
    >
      <span className="flex items-center gap-2 font-semibold">
        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> Not completed
      </span>
      <span>{progress.message ?? "The action failed."}</span>
      {progress.hash && (
        <span className="text-[#484C52]">
          Transaction: <TxHashLink hash={progress.hash} />
        </span>
      )}
    </div>
  );
}
