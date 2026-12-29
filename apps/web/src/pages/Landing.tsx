import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { LandingHeader } from "../components/landing/LandingHeader";
import { LifecycleConsole } from "../components/landing/LifecycleConsole";
import { GovernanceRail } from "../components/landing/GovernanceRail";
import { BudgetSculpture } from "../components/landing/BudgetSculpture";
import { ReconciliationSandbox } from "../components/landing/ReconciliationSandbox";
import { FaqSection } from "../components/landing/FaqSection";
import { LandingFooter } from "../components/landing/LandingFooter";
import { Reveal } from "../components/ui/Reveal";

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#0E0E10]">
      <LandingHeader />

      <main className="flex-1">
        {/* Headline + live lifecycle console */}
        <section className="bg-[#F7F7F5] pt-6 sm:pt-9 pb-14 sm:pb-20">
          <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-6 sm:space-y-7">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-4 max-w-3xl">
                <h1
                  className="font-display font-bold text-[clamp(2.55rem,5.4vw,4.6rem)] leading-[0.95] tracking-[-0.048em] text-[#0E0E10] animate-hero-rise"
                  style={{ animationDelay: "0ms" }}
                >
                  Approved by committee.
                  <br />
                  Enforced by contract<span className="text-[#D93B1E]">.</span>
                </h1>
              </div>

              <div
                className="flex flex-col sm:flex-row lg:flex-col lg:items-end gap-4 sm:gap-6 lg:gap-4 shrink-0 animate-hero-rise"
                style={{ animationDelay: "80ms" }}
              >
                <p className="text-[15px] sm:text-[16px] leading-[1.52] text-[#575B62] max-w-[44ch] lg:text-right text-balance">
                  Amana manages community development funds on Stellar: planned allocations,
                  multi-signatory approvals, and multi-stablecoin disbursements (USDC, EURC) the
                  contract only releases once the threshold is met.
                </p>

                <div className="flex flex-wrap items-center gap-5">
                  <Link
                    to="/dashboard"
                    className="group inline-flex items-center justify-center gap-2 px-5.5 py-2.5 text-[14px] font-semibold text-[#FFFFFF] bg-[#0E0E10] hover:bg-[#232329] rounded-[5px] transition-[background-color,transform] duration-150 active:scale-[0.985] whitespace-nowrap"
                  >
                    <span>Open workspace</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    to="/verify"
                    className="text-[14px] font-semibold text-[#0E0E10] hover:text-[#D93B1E] underline underline-offset-4 transition-colors whitespace-nowrap"
                  >
                    Public record
                  </Link>
                </div>
              </div>
            </div>

            <div className="animate-hero-rise" style={{ animationDelay: "150ms" }}>
              <LifecycleConsole />
            </div>
          </div>
        </section>

        <GovernanceRail />
        <BudgetSculpture />
        <ReconciliationSandbox />

        {/* Manifesto + workspace/verify split */}
        <section id="principles" className="bg-[#FFFFFF] py-24 sm:py-32 scroll-mt-16">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-16">
            <Reveal>
              <blockquote className="py-10 sm:py-14 border-y border-[#0E0E10] space-y-6">
                <p className="font-display font-medium text-[clamp(1.75rem,3.6vw,3.15rem)] leading-[1.12] tracking-[-0.032em] text-[#0E0E10] max-w-[26ch]">
                  “The contract can prove who authorised a payment and where it went.{" "}
                  <span className="text-[#D93B1E]">People</span> still decide what is worth paying
                  for.”
                </p>
                <footer className="text-[13.5px] text-[#575B62]">
                  The boundary Amana is built around — verifiable execution without pretending to
                  replace human stewardship.
                </footer>
              </blockquote>
            </Reveal>

            <Reveal delay={70}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
                <div className="space-y-4">
                  <p className="font-mono text-[12px] text-[#737880]">Inside the workspace</p>
                  <h3 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-[#0E0E10]">
                    Draft, review, and sign as a committee.
                  </h3>
                  <p className="text-[15.5px] leading-[1.65] text-[#575B62]">
                    The administrator creates structured requests with the recipient address and
                    meeting reference. Each designated signatory approves from their own wallet —
                    the contract records who signed, rejects duplicates and blocks anyone else.
                  </p>
                  <Link
                    to="/dashboard"
                    className="group inline-flex items-center gap-1.5 pt-2 text-[14.5px] font-semibold text-[#0E0E10] hover:text-[#D93B1E] transition-colors"
                  >
                    <span>Open workspace</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                <div className="space-y-4">
                  <p className="font-mono text-[12px] text-[#737880]">At /verify</p>
                  <h3 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-[#0E0E10]">
                    Read the books without a wallet.
                  </h3>
                  <p className="text-[15.5px] leading-[1.65] text-[#575B62]">
                    One read-only page for residents, donors and auditors: contract balances,
                    approval counts, payment references and links into Stellar Expert. Print it
                    from the browser, or export the activity trail as CSV.
                  </p>
                  <Link
                    to="/verify"
                    className="group inline-flex items-center gap-1.5 pt-2 text-[14.5px] font-semibold text-[#0E0E10] hover:text-[#D93B1E] transition-colors"
                  >
                    <span>Open the public record</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <FaqSection />
      </main>

      <LandingFooter />
    </div>
  );
}
