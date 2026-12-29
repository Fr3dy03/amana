import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Reveal } from "../ui/Reveal";
import { useChainData } from "../../hooks/useChainData";
import { assetByCode, assetForSac, formatAssetAmount, parsePlanAmountUsdc } from "../../services/assets";
import { FUND_META } from "../../services/config";
import { categoryLabelByCode } from "../../services/categories";

const COLORS = ["#27664F", "#202923", "#27664F", "#6F7A74", "#3D4640", "#E3E6DC"] as const;

export function BudgetSculpture() {
  const { disbursements, stats } = useChainData();
  const [activeIdx, setActiveIdx] = useState(0);
  const usdcAsset = assetByCode("USDC") ?? assetForSac("");
  const usdcSac = usdcAsset.sacAddress;
  const usdcStats = stats?.find((s) => s.asset === usdcSac) ?? null;
  const fmt = (v: bigint) => formatAssetAmount(usdcAsset, v);

  const segments = useMemo(() => {
    const rows = FUND_META.allocations.map((a, i) => {
      const parsed = parsePlanAmountUsdc(a.assignedUsdc);
      const assigned = parsed.ok ? parsed.value : 0n;
      let spent = 0n;
      let reserved = 0n;
      for (const d of disbursements) {
        if (categoryLabelByCode(d.category) !== a.label) continue;
        if (d.asset !== usdcSac) continue; // USDC plan; other assets never mixed in
        if (d.status === 1) spent += d.amount;
        else if (d.status === 0) reserved += d.amount;
      }
      return {
        id: a.category,
        label: a.label,
        note: a.description,
        assigned,
        spent,
        reserved,
        color: COLORS[i % COLORS.length] ?? "#E3E6DC",
        darkText: i === 5,
      };
    });
    const total = rows.reduce((acc, r) => acc + r.assigned, 0n);
    return rows.map((r) => ({
      ...r,
      share: total > 0n ? Number((r.assigned * 100n) / total) : 0,
    }));
  }, [disbursements, usdcSac]);

  const active = segments[activeIdx] ?? segments[0];
  const totalAssigned = segments.reduce((acc, s) => acc + s.assigned, 0n);
  if (!active) return null;

  return (
    <section id="ledger" className="bg-[#F7F6F0] py-24 sm:py-28 scroll-mt-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-12">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-3">
              <p className="text-[13px] font-medium text-[#4B544E]">01 · Budget earmarking</p>
              <h2 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold tracking-[-0.038em] leading-[1.04] text-[#202923]">
                Priorities set before a single payout.
              </h2>
            </div>
            <div className="md:text-right">
              <p className="font-display font-bold text-[clamp(2.2rem,4vw,3.25rem)] leading-none tracking-[-0.04em] text-[#202923] tabular-nums">
                {fmt(usdcStats?.total_deposited ?? totalAssigned)}{" "}
                <span className="text-[18px] font-medium text-[#66706A] tracking-normal">USDC</span>
              </p>
              <p className="font-mono text-[12px] text-[#66706A] mt-1.5 tabular-nums">
                total deposited · {FUND_META.shortName}
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={70}>
          <div className="space-y-8">
            <div
              role="tablist"
              aria-label="Inspect fund allocation priorities"
              className="flex w-full gap-[3px] items-end h-[88px] sm:h-[96px]"
            >
              {segments.map((seg, idx) => {
                const isSelected = idx === activeIdx;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveIdx(idx)}
                    style={{
                      width: `${Math.max(6, seg.share)}%`,
                      backgroundColor: seg.color,
                      color: seg.darkText ? "#202923" : "#FDFCFA",
                    }}
                    className={`relative px-3 sm:px-4 flex flex-col justify-between py-2.5 text-left rounded-[3px] transition-[height,filter] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                      isSelected
                        ? "h-full brightness-100"
                        : "h-[72%] brightness-95 hover:h-[82%] hover:brightness-100"
                    }`}
                  >
                    <span className="font-mono text-[11px] sm:text-[12px] font-medium tabular-nums truncate">
                      {seg.share}%
                    </span>
                    <span className="text-[12px] sm:text-[13px] font-semibold truncate hidden sm:block">
                      {seg.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              key={active.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-6 border-t border-[#DDDCD0] animate-amana-in"
            >
              <div className="md:col-span-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-[2px] shrink-0"
                    style={{ backgroundColor: active.color }}
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-[#202923]">
                    {active.label}
                  </h3>
                </div>
                <p className="text-[15px] leading-[1.6] text-[#4B544E] max-w-md">{active.note}</p>
              </div>

              <div className="md:col-span-5 grid grid-cols-2 gap-6">
                <div>
                  <p className="text-[12px] text-[#66706A]">Planned budget</p>
                  <p className="font-mono text-[20px] font-medium text-[#202923] mt-1 tabular-nums">
                    {fmt(active.assigned)} USDC
                  </p>
                  <p className="font-mono text-[11.5px] text-[#66706A] mt-0.5 tabular-nums">
                    spent {fmt(active.spent)} · reserved {fmt(active.reserved)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#66706A]">Share of plan</p>
                  <p className="font-mono text-[20px] font-medium text-[#202923] mt-1 tabular-nums">
                    {active.share}%
                  </p>
                  <p className="text-[12px] text-[#66706A] mt-0.5">plan vs. on-chain spend</p>
                </div>
              </div>

              <div className="md:col-span-2 flex md:justify-end items-start pt-1">
                <Link
                  to="/allocations"
                  className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#202923] hover:text-[#27664F] transition-colors whitespace-nowrap"
                >
                  <span>Inspect fund</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <p className="text-[12.5px] text-[#66706A] max-w-[78ch]">
              The plan above is planning metadata. The contract enforces fund-wide availability
              and reservations — not per-category budgets; spent and reserved figures come from
              on-chain records.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
