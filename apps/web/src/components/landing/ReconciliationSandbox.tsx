import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Reveal } from "../ui/Reveal";
import { useChainData } from "../../hooks/useChainData";
import { assetByCode, assetForSac, formatAssetAmount, parseAssetAmount } from "../../services/assets";
import { FUND_META } from "../../services/config";

/**
 * Open-canvas draft planner: test an amount against the live available balance.
 * Nothing is submitted from here.
 */
export function ReconciliationSandbox() {
  const { stats } = useChainData();
  const [draftText, setDraftText] = useState("200");
  const usdcAsset = assetByCode("USDC") ?? assetForSac("");
  const usdcStats = stats?.find((s) => s.asset === usdcAsset.sacAddress) ?? null;
  const available = usdcStats?.available ?? null;
  const parsed = useMemo(() => parseAssetAmount(usdcAsset, draftText), [draftText, usdcAsset]);
  const draft = parsed.ok ? parsed.value : 0n;
  const remaining = available !== null ? available - draft : null;
  const over = remaining !== null && parsed.ok && remaining < 0n;
  const utilizationPct =
    available !== null && available > 0n && parsed.ok
      ? Math.min(100, Number((draft * 100n) / available))
      : 0;

  return (
    <section id="sandbox" className="bg-[#EDEAE0] py-24 sm:py-28 border-y border-[#DDDCD0] scroll-mt-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <Reveal className="lg:col-span-4 space-y-8">
            <div className="space-y-3">
              <p className="text-[13px] font-medium text-[#4B544E]">02 · Draft planner</p>
              <h2 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] font-semibold tracking-[-0.038em] leading-[1.04] text-[#202923]">
                Test an amount first.
              </h2>
              <p className="text-[15px] leading-[1.6] text-[#4B544E]">
                Draft a figure against the live available balance — after pending requests have
                already reserved their amounts.
              </p>
            </div>

            <div className="pt-6 border-t border-[#D9D9CE] space-y-1.5">
              <p className="text-[12.5px] font-medium text-[#4B544E]">Available after this draft</p>
              <p
                className={`font-display font-bold text-[clamp(2.75rem,4.5vw,3.75rem)] leading-none tracking-[-0.045em] tabular-nums transition-colors ${
                  over ? "text-[#27664F]" : "text-[#202923]"
                }`}
              >
                {remaining !== null ? formatAssetAmount(usdcAsset, remaining < 0n ? -remaining : remaining) : "—"}{" "}
                <span className="text-[18px] font-medium text-[#66706A] tracking-normal">USDC</span>
              </p>
              <p className="font-mono text-[12px] text-[#66706A] tabular-nums">
                {over
                  ? "exceeds available balance"
                  : available !== null
                    ? `of ${formatAssetAmount(usdcAsset, available)} USDC available`
                    : "reading live balance…"}
              </p>
            </div>
          </Reveal>

          <Reveal delay={80} className="lg:col-span-8">
            <div className="border-t border-[#C9D3CA] divide-y divide-[#D9D9CE]">
              <div className="py-6 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5 min-w-0">
                    <label htmlFor="planner-draft" className="block text-[17px] font-semibold text-[#202923]">
                      Draft request amount
                    </label>
                    <p className="font-mono text-[12px] text-[#5F6A64]">
                      the contract checks fund-wide availability at creation
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      id="planner-draft"
                      type="text"
                      inputMode="decimal"
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      className={`w-28 text-right font-mono text-[15px] font-medium px-3 py-2 rounded-[5px] border tabular-nums transition-colors ${
                        over || !parsed.ok
                          ? "border-[#27664F] bg-[#DDE8DF] text-[#153D32]"
                          : "border-[#BDBDB5] bg-[#FDFCFA] text-[#202923] focus:border-[#202923]"
                      }`}
                    />
                    <span className="font-mono text-[12px] text-[#5F6A64]">USDC</span>
                  </div>
                </div>
                <div className="h-[3px] w-full bg-[#D8D8D2] overflow-hidden">
                  <div
                    className="h-full origin-left transition-[transform,background-color] duration-200"
                    style={{
                      transform: `scaleX(${utilizationPct / 100})`,
                      backgroundColor: over ? "#27664F" : "#27664F",
                    }}
                  />
                </div>
              </div>

              <div className="py-6 flex flex-wrap items-center justify-between gap-4 text-[13.5px]">
                <p className={over || !parsed.ok ? "text-[#27664F] font-medium" : "text-[#4B544E]"}>
                  {!parsed.ok
                    ? "Enter a positive USDC amount with up to 7 decimals."
                    : over
                      ? "This draft exceeds the live available balance — the contract would refuse it."
                      : "Within the live available balance. A reservation happens only when the administrator signs create_disbursement."}
                </p>
                <Link
                  to="/disbursements/new"
                  className="group inline-flex items-center gap-1.5 font-semibold text-[#202923] hover:text-[#27664F] transition-colors"
                >
                  <span>Open request builder</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <p className="pt-5 text-[12.5px] text-[#5F6A64]">
              Planner only — nothing is submitted here. Category budgets in the {FUND_META.shortName}{" "}
              plan are display metadata; the contract enforces fund-wide availability.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
