import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Lock } from "lucide-react";
import { StellarMark } from "../ui/brand";
import { useChainData } from "../../hooks/useChainData";
import { assetForSac, formatAssetAmount, assetByCode } from "../../services/assets";
import { categoryLabelByCode } from "../../services/categories";
import { FUND_META, POLICY } from "../../services/config";
import demoRun from "../../config/demo-run.json";

const runHashes = demoRun?.summary?.txHashes as Record<string, string> | undefined;

type SlotState = "signed" | "actionable" | "standby";

interface Stage {
  num: string;
  label: string;
  status: string;
  color: string;
  approvals: [number, number];
  slots: [SlotState, SlotState, SlotState];
  note: string;
  hash?: string;
}

function buildStages(): Stage[] {
  return [
    {
      num: "01",
      label: "Request recorded",
      status: "Recorded · reservation applied",
      color: "#B58C50",
      approvals: [0, 2],
      slots: ["standby", "standby", "standby"],
      note: "The administrator submits the request on-chain. Its amount is reserved from the fund's available balance.",
      hash: runHashes?.create,
    },
    {
      num: "02",
      label: "First signature",
      status: "Awaiting threshold · 1 / 2",
      color: "#B58C50",
      approvals: [1, 2],
      slots: ["signed", "actionable", "standby"],
      note: "Signatory A approves in their own transaction. One required signature remains — the payment stays locked.",
      hash: runHashes?.approve1,
    },
    {
      num: "03",
      label: "Refused early",
      status: "Refused · ThresholdNotMet",
      color: "#D93B1E",
      approvals: [1, 2],
      slots: ["signed", "actionable", "standby"],
      note: "An execution attempt is made with a signature missing. The contract refuses it — nothing is submitted and no funds move.",
    },
    {
      num: "04",
      label: "Threshold met",
      status: "Ready · 2 / 2",
      color: "#2CC1CC",
      approvals: [2, 2],
      slots: ["signed", "signed", "standby"],
      note: "Signatory B approves. The configured threshold is satisfied and the request becomes executable.",
      hash: runHashes?.approve2,
    },
    {
      num: "05",
      label: "Paid",
      status: "Executed · 2 / 2",
      color: "#2CC1CC",
      approvals: [2, 2],
      slots: ["signed", "signed", "standby"],
      note: "The payment executes: the contract transfers the exact approved amount to the stored recipient — once.",
      hash: runHashes?.execute,
    },
  ];
}

const SIGNER_SLOTS = [
  { idx: "01", role: "Chairperson", short: "Signatory A" },
  { idx: "02", role: "Treasurer", short: "Signatory B" },
  { idx: "03", role: "Community rep", short: "Signatory C" },
];

export function LifecycleConsole() {
  const { fund, stats, disbursements } = useChainData();
  const [stageIdx, setStageIdx] = useState(4);
  const stages = buildStages();
  const stage: Stage = stages[stageIdx] ?? stages[4]!;
  const record = disbursements.find((d) => d.status === 1) ?? disbursements[0];
  const threshold = fund?.threshold ?? POLICY.threshold;
  const signerCount = fund?.signatories.length ?? POLICY.signatories;

  const recordAsset = record ? assetForSac(record.asset) : assetByCode("USDC") ?? assetForSac("");
  const amountText = record ? formatAssetAmount(recordAsset, record.amount) : "200.00";
  const amountCode = recordAsset.code;
  const stroops = record
    ? record.amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
    : "2,000,000,000";
  const usdcSac = assetByCode("USDC")?.sacAddress ?? "";
  const usdcStats = stats?.find((s) => s.asset === usdcSac) ?? stats?.[0] ?? null;
  const balance = usdcStats ? formatAssetAmount(assetForSac(usdcStats.asset), usdcStats.token_balance) : "—";
  const reserved = usdcStats ? formatAssetAmount(assetForSac(usdcStats.asset), usdcStats.reserved) : "—";

  return (
    <div className="w-full rounded-[10px] bg-[#0E0E10] text-[#F7F7F5] overflow-hidden border border-[#1E1E24] shadow-[0_24px_60px_-24px_rgba(14,14,16,0.38)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 sm:px-7 py-3.5 border-b border-[#222228]">
        <div
          role="tablist"
          aria-label="Recorded lifecycle steps"
          className="relative flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {stages.map((s, idx) => {
            const active = idx === stageIdx;
            return (
              <button
                key={s.num}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStageIdx(idx)}
                className={`relative px-3.5 py-2 rounded-[5px] text-[13px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer flex items-center gap-2 ${
                  active
                    ? "bg-[#1D1D23] text-[#FFFFFF]"
                    : "text-[#8C909A] hover:text-[#E5E5E0] hover:bg-[#17171C]"
                }`}
              >
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="font-mono text-[12px]">{s.num}</span>
                <span className="hidden md:inline text-[12.5px] opacity-85">{s.label}</span>
              </button>
            );
          })}
        </div>

        <p className="inline-flex items-center gap-2 text-[12px] text-[#8C909A] font-mono shrink-0">
          <StellarMark className="w-3.5 h-3.5 text-[#D93B1E]" />
          <span>{FUND_META.shortName} · Stellar Testnet</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div
          key={stage.num}
          className="lg:col-span-8 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-[#222228] animate-amana-in"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[13px] text-[#9A9DA6]">
                {record
                  ? `${record.purpose} · ${categoryLabelByCode(record.category)}`
                  : "Awaiting the first recorded request"}
              </p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display font-bold text-[clamp(2.9rem,6vw,4.9rem)] leading-[0.94] tracking-[-0.048em] text-[#FFFFFF] tabular-nums">
                  {amountText}
                </span>
                <span className="font-display text-[clamp(1.1rem,2vw,1.5rem)] font-medium text-[#8C909A]">
                  {amountCode}
                </span>
              </div>
              <p className="font-mono text-[12px] text-[#787C86] tabular-nums pt-0.5">
                {stroops} stroops · {record?.resolution_ref ?? "—"}
              </p>
            </div>

            <span
              className="font-mono text-[12.5px] font-medium tabular-nums transition-colors duration-300 pt-1"
              style={{ color: stage.color }}
            >
              {stage.status}
            </span>
          </div>

          <div className="space-y-5">
            <div className="h-[3px] w-full bg-[#222228] overflow-hidden rounded-full">
              <div
                className="h-full origin-left transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  transform: `scaleX(${Math.max(0.04, stage.approvals[0] / stage.approvals[1])})`,
                  backgroundColor: stage.color,
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {SIGNER_SLOTS.map((signer, i) => {
                const state = stage.slots[i] ?? "standby";
                return (
                  <div
                    key={signer.idx}
                    className={`rounded-[6px] border px-4 py-3.5 transition-[border-color,background-color] duration-300 ${
                      state === "signed"
                        ? "border-[#1E4B4F] bg-[#102022]"
                        : state === "actionable"
                          ? "border-[#5C251B] bg-[#1B1211]"
                          : "border-[#222228] bg-[#131317]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[11px] text-[#787C86] tabular-nums">
                        {signer.idx} · {signer.role}
                      </span>
                      {state === "signed" ? (
                        <Check className="w-3.5 h-3.5 text-[#2CC1CC] shrink-0" strokeWidth={2.5} aria-hidden="true" />
                      ) : state === "actionable" ? (
                        <Lock className="w-3.5 h-3.5 text-[#F07A62] shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3A3A44]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-[14px] font-semibold text-[#FFFFFF] truncate">{signer.short}</p>
                    <p className="font-mono text-[11px] text-[#787C86] mt-0.5">
                      {state === "signed"
                        ? "signed · recorded"
                        : state === "actionable"
                          ? "signature required"
                          : "standby"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="max-w-[46ch] text-[13px] leading-[1.55] text-[#A3A6AE]">{stage.note}</p>
            <div className="flex items-center gap-5 shrink-0">
              {stage.hash && (
                <a
                  href={`https://stellar.expert/explorer/testnet/tx/${stage.hash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[12px] text-[#8C909A] hover:text-[#FFFFFF] transition-colors underline underline-offset-2"
                >
                  tx {stage.hash.slice(0, 8)}…
                </a>
              )}
              <Link
                to={record ? `/disbursements/${record.id.toString()}` : "/disbursements"}
                className="group inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#FFFFFF] hover:text-[#2CC1CC] transition-colors whitespace-nowrap"
              >
                <span>Inspect in workspace</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between gap-7 bg-[#121216]">
          <div className="space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#222228]">
              <p className="text-[12.5px] text-[#8C909A]">Fund balance</p>
              <p className="font-mono text-[17px] font-medium text-[#FFFFFF] tabular-nums">
                {balance} USDC
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-[#8C909A]">Reserved for pending</span>
                <span className="font-mono text-[#FFFFFF] tabular-nums">{reserved} USDC</span>
              </div>
              <div className="flex h-[8px] w-full gap-[2px] overflow-hidden rounded-[2px]">
                {[
                  { w: 40, c: "#D93B1E" },
                  { w: 20, c: "#F7F7F5" },
                  { w: 15, c: "#2CC1CC" },
                  { w: 25, c: "#2B2B33" },
                ].map((seg, i) => (
                  <div key={i} style={{ width: `${seg.w}%`, backgroundColor: seg.c }} className="h-full" />
                ))}
              </div>
              <p className="font-mono text-[11.5px] text-[#787C86] tabular-nums">
                allocation plan · display metadata
              </p>
            </div>

            <dl className="space-y-3 pt-4 border-t border-[#222228] text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#8C909A]">Network</dt>
                <dd className="font-mono text-[#E5E5E0]">Stellar Testnet</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#8C909A]">Threshold rule</dt>
                <dd className="font-mono text-[#E5E5E0] tabular-nums">
                  {threshold}-of-{signerCount} keys
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#8C909A]">Payment receipt</dt>
                <dd className="font-mono text-[#787C86]">
                  {runHashes?.execute ? `${runHashes.execute.slice(0, 10)}…` : "—"}
                </dd>
              </div>
            </dl>
          </div>

          <Link
            to="/verify"
            className="pt-4 border-t border-[#222228] flex items-center justify-between text-[13px] font-medium text-[#A3A6AE] hover:text-[#FFFFFF] transition-colors group"
          >
            <span>Verify the public record</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
