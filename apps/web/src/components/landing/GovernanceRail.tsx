import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Reveal } from "../ui/Reveal";

interface Stage {
  num: string;
  label: string;
  headline: string;
  summary: string;
  artifact: string;
  detail: string;
  ctaLabel: string;
  ctaHref: string;
}

const STAGES: Stage[] = [
  {
    num: "01",
    label: "Earmark",
    headline: "The decision is written down first.",
    summary:
      "Committees record purpose, category and meeting reference before any request is drafted.",
    artifact: "MBCF-RES-001",
    detail: "Borehole Pump Repair · 250 USDC · Water",
    ctaLabel: "See allocations",
    ctaHref: "/allocations",
  },
  {
    num: "02",
    label: "Approve",
    headline: "No single administrator releases funds alone.",
    summary:
      "The administrator creates the request; the amount is reserved and the record is frozen. Signatories approve one at a time, each in their own wallet.",
    artifact: "2-of-3 threshold",
    detail: "approve_disbursement(signer, id) · one signature per transaction",
    ctaLabel: "Review the recorded request",
    ctaHref: "/disbursements/1",
  },
  {
    num: "03",
    label: "Prove",
    headline: "Anyone can check the books — with or without a wallet.",
    summary:
      "Contract state, approval counts and hashes are public. Export CSV or open any record in Stellar Expert.",
    artifact: "/verify",
    detail: "Read-only · no login · verifiable hashes",
    ctaLabel: "Open public verification",
    ctaHref: "/verify",
  },
];

export function GovernanceRail() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current: Stage = STAGES[activeIdx] ?? STAGES[0]!;

  return (
    <section id="governance" className="bg-[#FFFFFF] border-y border-[#E5E5E0] py-24 sm:py-28 scroll-mt-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-12">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-2.5">
              <p className="text-[13px] font-medium text-[#575B62]">How Amana works</p>
              <h2 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold tracking-[-0.038em] leading-[1.04] text-[#0E0E10]">
                Three checks before a payment moves.
              </h2>
            </div>
            <p className="text-[14.5px] text-[#575B62] max-w-sm leading-relaxed">
              Every stage stays legible to the committee in the workspace and to the public
              checking the ledger.
            </p>
          </div>
        </Reveal>

        <Reveal delay={60}>
          <div className="space-y-10">
            <div role="tablist" aria-label="Amana workflow stages" className="grid grid-cols-3 border-b border-[#DDDDD7] relative">
              {STAGES.map((stage, idx) => {
                const isSelected = idx === activeIdx;
                return (
                  <button
                    key={stage.num}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveIdx(idx)}
                    className={`group text-left py-4 sm:py-5 pr-4 transition-colors duration-200 cursor-pointer ${
                      isSelected ? "text-[#0E0E10]" : "text-[#848891] hover:text-[#3A3D43]"
                    }`}
                  >
                    <span
                      className={`font-mono text-[12px] block mb-1 transition-colors duration-200 ${
                        isSelected ? "text-[#D93B1E]" : "text-[#A0A3AA]"
                      }`}
                    >
                      {stage.num}
                    </span>
                    <span className="font-display text-[17px] sm:text-[21px] font-semibold tracking-[-0.025em]">
                      {stage.label}
                    </span>
                  </button>
                );
              })}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[-1px] left-0 h-[2px] w-1/3 bg-[#D93B1E] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ transform: `translateX(${activeIdx * 100}%)` }}
              />
            </div>

            <div key={current.num} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start animate-amana-in">
              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-display text-[clamp(1.6rem,2.8vw,2.3rem)] font-semibold tracking-[-0.032em] leading-[1.12] text-[#0E0E10] max-w-[24ch]">
                  {current.headline}
                </h3>
                <p className="text-[16px] leading-[1.65] text-[#575B62] max-w-[54ch]">{current.summary}</p>
                <div className="pt-2">
                  <Link
                    to={current.ctaHref}
                    className="group inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#0E0E10] hover:text-[#D93B1E] transition-colors"
                  >
                    <span>{current.ctaLabel}</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 lg:border-l lg:border-[#E5E5E0] lg:pl-10 space-y-3 pt-1">
                <p className="text-[12px] text-[#737880]">Primary record</p>
                <p className="font-mono text-[clamp(1.4rem,2.4vw,1.95rem)] font-medium text-[#0E0E10] tracking-[-0.02em]">
                  {current.artifact}
                </p>
                <p className="text-[13.5px] text-[#575B62] font-mono">{current.detail}</p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
