import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  Landmark,
  Network,
  ShieldCheck,
} from "lucide-react";
import { LandingHeader } from "../components/landing/LandingHeader";
import { LifecycleConsole } from "../components/landing/LifecycleConsole";
import { FaqSection } from "../components/landing/FaqSection";
import { LandingFooter } from "../components/landing/LandingFooter";
import { Reveal } from "../components/ui/Reveal";
import { AssetLogo } from "../components/ui/AssetLogo";
import { AuthorizationFlowDiagram } from "../components/docs/diagrams";
import { useChainData, statsForAsset } from "../hooks/useChainData";
import { assetByCode, formatAssetWithCode } from "../services/assets";

const HOW_IT_WORKS = [
  {
    n: "01",
    title: "Record the decision",
    body: "The administrator creates a structured request on-chain: asset, recipient, amount, category, purpose and resolution reference. Once created, none of it can be edited.",
  },
  {
    n: "02",
    title: "Reserve in that asset",
    body: "The amount is reserved from the available balance of the selected stablecoin only. A USDC request reserves USDC; an EURC request reserves EURC.",
  },
  {
    n: "03",
    title: "Collect approvals",
    body: "Designated signatories approve from their own wallets. The contract counts each signatory once and refuses to execute below the configured threshold.",
  },
  {
    n: "04",
    title: "Settle and verify",
    body: "The contract transfers the exact approved amount to the stored recipient through the asset's Stellar Asset Contract. Anyone can check the hash and the result.",
  },
];

export function LandingPage() {
  const { stats } = useChainData();
  const usdc = assetByCode("USDC");
  const eurc = assetByCode("EURC");
  const usdcStat = usdc ? statsForAsset(stats, usdc.sacAddress) : null;
  const eurcStat = eurc ? statsForAsset(stats, eurc.sacAddress) : null;
  const show = (asset: typeof usdc, value: bigint | undefined) =>
    asset && value !== undefined ? formatAssetWithCode(asset, value) : asset ? `— ${asset.code}` : "—";

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F0] text-[#202923]">
      <LandingHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#F7F6F0] pb-16 pt-10 sm:pb-24 sm:pt-16">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
              <div className="animate-hero-rise">
                <p className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A6428]">
                  <span className="inline-block h-1.5 w-1.5 bg-[#B58C50]" aria-hidden="true" />
                  Community finance · Stellar Testnet prototype
                </p>
                <h1 className="font-display mt-5 max-w-[15ch] text-[clamp(2.65rem,6vw,4.9rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-[#202923]">
                  Community funding deserves{" "}
                  <span className="text-[#153D32]">accountable execution.</span>
                </h1>
                <p className="mt-6 max-w-[54ch] text-[16px] leading-[1.65] text-[#4B544E] sm:text-[17px]">
                  Amana connects community development decisions with authorised, verifiable payments
                  across multiple stablecoins. One fund, USDC and EURC, and a rule the contract
                  enforces before any money moves.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <Link
                    to="/dashboard"
                    className="group inline-flex items-center justify-center gap-2 bg-[#153D32] px-6 py-3.5 text-[14.5px] font-semibold text-[#FDFCFA] hover:bg-[#27664F] transition-[background-color,transform] duration-150 active:scale-[0.985]"
                  >
                    Open the application
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/docs"
                    className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32] transition-colors"
                  >
                    Read the documentation
                  </Link>
                  <Link
                    to="/verify"
                    className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#4B544E] hover:text-[#153D32] transition-colors"
                  >
                    Public record <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-[#DDE8DF] pt-6">
                  {[
                    { k: "Approved assets", v: "USDC · EURC" },
                    { k: "Authorisation", v: "2 of 3 signatories" },
                    { k: "Payments recorded", v: "2 on Testnet" },
                  ].map((f) => (
                    <div key={f.k}>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#66706A]">{f.k}</dt>
                      <dd className="mt-1 font-display text-[19px] font-medium leading-tight text-[#153D32]">{f.v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Live fund statement preview */}
              <div className="animate-hero-rise" style={{ animationDelay: "120ms" }}>
                <div className="relative">
                  <div className="absolute -inset-3 -z-0 border border-[#DDE8DF]" aria-hidden="true" />
                  <div className="relative border border-[#C9D3CA] bg-[#FDFCFA] shadow-[0_28px_70px_-42px_rgba(21,61,50,0.5)]">
                    <div className="flex items-center justify-between gap-3 border-b border-[#DDE8DF] px-5 py-3">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#66706A]">
                        Maji Bora Fund · Testnet
                      </p>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#27664F]">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#27664F]" aria-hidden="true" />
                        Live contract state
                      </span>
                    </div>
                    <div className="space-y-4 px-5 py-5">
                      <p className="font-display text-[24px] font-medium leading-tight text-[#202923]">
                        One fund, two currencies, separate books.
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="border border-[#DDE8DF] bg-[#F7F6F0] px-4 py-3.5">
                          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#27664F]">
                            <AssetLogo code="USDC" className="h-3.5 w-3.5" /> USDC
                          </p>
                          <p className="mt-1.5 font-display text-[26px] font-medium leading-none tabular-nums text-[#202923]">
                            {show(usdc, usdcStat?.token_balance)}
                          </p>
                          <p className="mt-2 text-[11.5px] text-[#66706A]">
                            {show(usdc, usdcStat?.total_paid)} disbursed
                          </p>
                        </div>
                        <div className="border border-[#DDE8DF] bg-[#F7F6F0] px-4 py-3.5">
                          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#8A6428]">
                            <AssetLogo code="EURC" className="h-3.5 w-3.5" /> EURC
                          </p>
                          <p className="mt-1.5 font-display text-[26px] font-medium leading-none tabular-nums text-[#202923]">
                            {show(eurc, eurcStat?.token_balance)}
                          </p>
                          <p className="mt-2 text-[11.5px] text-[#66706A]">
                            {show(eurc, eurcStat?.total_paid)} disbursed
                          </p>
                        </div>
                      </div>
                      <ul className="divide-y divide-[#E7E3D6] border-y border-[#E7E3D6] text-[12.5px]">
                        <li className="flex items-center justify-between gap-3 py-2.5">
                          <span className="flex items-center gap-2 text-[#202923]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#27664F]" aria-hidden="true" />
                            Borehole Pump Repair
                          </span>
                          <span className="font-mono text-[11px] text-[#4B544E]">200.00 USDC · Paid</span>
                        </li>
                        <li className="flex items-center justify-between gap-3 py-2.5">
                          <span className="flex items-center gap-2 text-[#202923]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#27664F]" aria-hidden="true" />
                            Community Equipment
                          </span>
                          <span className="font-mono text-[11px] text-[#4B544E]">5.00 EURC · Paid</span>
                        </li>
                        <li className="flex items-center justify-between gap-3 py-2.5">
                          <span className="flex items-center gap-2 text-[#4B544E]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#B58C50]" aria-hidden="true" />
                            Cross-asset overcommit
                          </span>
                          <span className="font-mono text-[11px] text-[#8A6428]">Refused</span>
                        </li>
                      </ul>
                      <p className="text-[11.5px] leading-[1.55] text-[#66706A]">
                        Balances read directly from the deployed contract. Each asset is accounted for
                        separately — never added together.
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#DDE8DF] bg-[#F7F6F0] px-5 py-3">
                      <span className="font-mono text-[10px] text-[#66706A]">Contract CB34AH…6YLVW3</span>
                      <Link to="/dashboard" className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#153D32] hover:text-[#27664F]">
                        Open dashboard <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="border-y border-[#DDE8DF] bg-[#FDFCFA] py-20 sm:py-28">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <Reveal>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A6428]">The problem</p>
                  <h2 className="font-display mt-4 text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#202923]">
                    A financial decision should not end at a meeting.
                  </h2>
                </div>
                <div className="space-y-5 text-[15.5px] leading-[1.7] text-[#4B544E]">
                  <p>
                    Community funds agree budgets, collect sign-offs and record resolutions. Then
                    someone with access to the account makes the payment. The rule that mattered —
                    <span className="font-semibold text-[#153D32]"> who must approve, and how many of them</span> —
                    usually lives in minutes and goodwill, not in the system that moves money.
                  </p>
                  <p>
                    Amana closes that gap. The fund holds approved stablecoins in a Soroban contract.
                    Requests are recorded on-chain, signatories approve from their own wallets, and
                    the contract releases funds only when the configured threshold is met. Anyone
                    can verify the result without asking the administrator.
                  </p>
                  <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                    {[
                      { t: "Recorded", d: "Minutes and status columns remember intent." },
                      { t: "Enforced", d: "The contract refuses payment until the rule is satisfied." },
                      { t: "Verifiable", d: "Hashes, balances and approvals are public on Stellar." },
                    ].map((x) => (
                      <div key={x.t} className="border-t-2 border-[#B58C50] pt-3">
                        <p className="font-display text-[18px] font-medium text-[#153D32]">{x.t}</p>
                        <p className="mt-1 text-[12.5px] leading-[1.55] text-[#66706A]">{x.d}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Product preview */}
        <section id="product" className="scroll-mt-20 bg-[#F7F6F0] py-20 sm:py-28">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <Reveal>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A6428]">Inside Amana</p>
                  <h2 className="font-display mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#202923]">
                    Follow one request through the rule.
                  </h2>
                </div>
                <p className="max-w-sm text-[14px] leading-[1.6] text-[#4B544E]">
                  The recorded Testnet run of request #1 (200 USDC): recorded, one signature,
                  execution refused, second signature, paid. Every step links to its public hash.
                </p>
              </div>
            </Reveal>
            <Reveal delay={70}>
              <div className="border border-[#C9D3CA] bg-[#FDFCFA] p-2 sm:p-3">
                <LifecycleConsole />
              </div>
            </Reveal>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 border-y border-[#DDE8DF] bg-[#FDFCFA] py-20 sm:py-28">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <Reveal>
              <div className="max-w-3xl">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A6428]">How it works</p>
                <h2 className="font-display mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#202923]">
                  Four steps from decision to settlement.
                </h2>
                <p className="mt-4 text-[15.5px] leading-[1.7] text-[#4B544E]">
                  Each step is a real transaction with a public hash. Failure is part of the design:
                  a request below the threshold cannot be paid, and a failed transfer changes nothing.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((s, i) => (
                <Reveal key={s.n} delay={i * 60}>
                  <div className="border-t border-[#202923] pt-5">
                    <span className="font-mono text-[11px] tracking-[0.12em] text-[#B58C50]">{s.n}</span>
                    <h3 className="font-display mt-2 text-[22px] font-medium leading-tight text-[#153D32]">{s.title}</h3>
                    <p className="mt-2.5 text-[13.5px] leading-[1.65] text-[#4B544E]">{s.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[13.5px] font-semibold">
              <Link to="/docs/payment-flow" className="inline-flex items-center gap-1.5 text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32]">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" /> Read the full payment flow
              </Link>
              <Link to="/docs/authorization" className="inline-flex items-center gap-1.5 text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32]">
                <KeyRound className="h-4 w-4" aria-hidden="true" /> How authorization works
              </Link>
            </div>
          </div>
        </section>

        {/* Multi-stablecoin */}
        <section id="currencies" className="scroll-mt-20 bg-[#153D32] py-20 text-[#F7F6F0] sm:py-28">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <Reveal>
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#B58C50]">Multi-stablecoin settlement</p>
                  <h2 className="font-display mt-3 text-[clamp(2.1rem,4.2vw,3.3rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-[#FDFCFA]">
                    One fund. Multiple currencies.
                  </h2>
                  <p className="mt-5 max-w-[50ch] text-[15.5px] leading-[1.7] text-[#C6D5CB]">
                    A donor may give USDC; a provider may invoice in EURC. Amana keeps both under one
                    mandate, one set of signatories and one public record — while keeping every
                    currency&apos;s balance, reservations and totals completely separate.
                  </p>
                  <ul className="mt-7 space-y-3 text-[14px] leading-[1.65] text-[#DDE8DF]">
                    <li className="flex gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B58C50]" aria-hidden="true" />
                      An immutable allowlist keyed by Stellar Asset Contract address, never by asset code.
                    </li>
                    <li className="flex gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B58C50]" aria-hidden="true" />
                      Each payment is made in the request&apos;s own asset: EURC can never consume a USDC balance.
                    </li>
                    <li className="flex gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B58C50]" aria-hidden="true" />
                      No conversion, no FX rate, no combined fiat total. Each amount is always shown with its asset code.
                    </li>
                  </ul>
                  <Link
                    to="/docs/multi-asset"
                    className="mt-8 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#FDFCFA] underline underline-offset-4 decoration-[#B58C50] hover:decoration-[#FDFCFA]"
                  >
                    Explore multi-stablecoin settlement <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

                <div className="border border-[#3B574A] bg-[#1B473A] p-6 sm:p-8">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#B58C50]">Live fund · separate asset lanes</p>
                  <div className="mt-6 space-y-5">
                    <div className="border border-[#3B574A] bg-[#153D32] p-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <AssetLogo code="USDC" className="h-7 w-7" />
                          <p className="font-display text-[24px] font-medium text-[#FDFCFA]">USDC</p>
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#C6D5CB]">Circle · 7 decimals</span>
                      </div>
                      <p className="mt-3 font-display text-[38px] font-medium leading-none tabular-nums text-[#FDFCFA]">
                        {show(usdc, usdcStat?.token_balance)}
                      </p>
                      <div className="mt-4 grid grid-cols-3 gap-3 text-[11.5px] text-[#C6D5CB]">
                        <span>Deposited<br /><span className="font-mono text-[12.5px] text-[#FDFCFA]">{show(usdc, usdcStat?.total_deposited)}</span></span>
                        <span>Disbursed<br /><span className="font-mono text-[12.5px] text-[#FDFCFA]">{show(usdc, usdcStat?.total_paid)}</span></span>
                        <span>Available<br /><span className="font-mono text-[12.5px] text-[#FDFCFA]">{show(usdc, usdcStat?.available)}</span></span>
                      </div>
                    </div>
                    <div className="border border-[#6E5E3F] bg-[#153D32] p-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <AssetLogo code="EURC" className="h-7 w-7" />
                          <p className="font-display text-[24px] font-medium text-[#FDFCFA]">EURC</p>
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#D9C8A4]">Circle · 7 decimals</span>
                      </div>
                      <p className="mt-3 font-display text-[38px] font-medium leading-none tabular-nums text-[#FDFCFA]">
                        {show(eurc, eurcStat?.token_balance)}
                      </p>
                      <div className="mt-4 grid grid-cols-3 gap-3 text-[11.5px] text-[#D9C8A4]">
                        <span>Deposited<br /><span className="font-mono text-[12.5px] text-[#FDFCFA]">{show(eurc, eurcStat?.total_deposited)}</span></span>
                        <span>Disbursed<br /><span className="font-mono text-[12.5px] text-[#FDFCFA]">{show(eurc, eurcStat?.total_paid)}</span></span>
                        <span>Available<br /><span className="font-mono text-[12.5px] text-[#FDFCFA]">{show(eurc, eurcStat?.available)}</span></span>
                      </div>
                    </div>
                  </div>
                  <p className="mt-6 text-[12px] leading-[1.6] text-[#C6D5CB]">
                    EURC comes from Circle&apos;s Testnet faucet (a 20 EURC claim swept to the fund
                    admin); a small 0.4 EURC pilot tranche was bought on the Stellar DEX before the
                    claim arrived. No fake EURC was used.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Accountability + authorization */}
        <section className="border-y border-[#DDE8DF] bg-[#FDFCFA] py-20 sm:py-28">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <Reveal>
              <div className="max-w-3xl">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A6428]">Accountability</p>
                <h2 className="font-display mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#202923]">
                  Approval is more than a status.
                </h2>
                <p className="mt-4 text-[15.5px] leading-[1.7] text-[#4B544E]">
                  A signature from a designated wallet is recorded against one immutable request.
                  One approval is not enough. Two do not bypass the rule — they satisfy it. The
                  contract can prove who authorised a payment and where it went; people still decide
                  what is worth paying for.
                </p>
              </div>
            </Reveal>
            <Reveal delay={70}>
              <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
                <AuthorizationFlowDiagram />
                <ul className="space-y-4 text-[13.5px] leading-[1.65] text-[#4B544E]">
                  {[
                    { t: "Refused early", d: "Execution with one of two approvals fails with ThresholdNotMet. No transaction, no state change, funds stay reserved." },
                    { t: "Recorded on-chain", d: "Each approval is its own signed transaction from a designated signatory address." },
                    { t: "Immutable request", d: "No function edits the asset, recipient, amount, category, purpose or reference after creation." },
                    { t: "Honest boundary", d: "A wallet signature proves control of an account — not lawful committee membership or a valid meeting." },
                  ].map((x) => (
                    <li key={x.t} className="border-l-2 border-[#B58C50] pl-4">
                      <span className="block font-semibold text-[#202923]">{x.t}</span>
                      {x.d}
                    </li>
                  ))}
                  <li className="pt-1">
                    <Link to="/docs/authorization" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32]">
                      How authorization works <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                </ul>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Why Stellar */}
        <section id="stellar" className="scroll-mt-20 bg-[#F7F6F0] py-20 sm:py-28">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div className="max-w-2xl">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A6428]">Why Stellar</p>
                  <h2 className="font-display mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#202923]">
                    Built on Stellar. Designed for accountability.
                  </h2>
                </div>
                <p className="max-w-sm text-[14px] leading-[1.65] text-[#4B544E]">
                  Stellar gives Amana real asset transfers, enforceable contract rules and a public
                  record. Nothing decorative — every capability maps to a function in the product.
                </p>
              </div>
            </Reveal>
            <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Landmark, t: "Native asset transfers", d: "USDC and EURC move as issued Stellar assets. No bridge, no wrapper token, no intermediary custody." },
                { icon: Network, t: "Soroban contract rules", d: "The allowlist, threshold and per-asset reservations live in contract code, not in application logic." },
                { icon: ShieldCheck, t: "Authorised by signature", d: "Soroban require_auth demands a wallet signature for each admin or signatory action." },
                { icon: CheckCircle2, t: "Public verification", d: "Transaction hashes, events and balances can be checked by anyone without a wallet." },
              ].map((x, i) => (
                <Reveal key={x.t} delay={i * 60}>
                  <div className="border border-[#DDE8DF] bg-[#FDFCFA] p-5">
                    <x.icon className="h-5 w-5 text-[#27664F]" aria-hidden="true" />
                    <h3 className="font-display mt-4 text-[20px] font-medium leading-tight text-[#153D32]">{x.t}</h3>
                    <p className="mt-2 text-[13px] leading-[1.65] text-[#4B544E]">{x.d}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <div className="mt-8">
              <Link to="/docs/stellar" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32]">
                What Stellar makes possible in Amana <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Testnet + docs CTA */}
        <section className="border-t border-[#DDE8DF] bg-[#FDFCFA] py-20 sm:py-24">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <Reveal>
              <div className="grid grid-cols-1 gap-8 border border-[#C9D3CA] bg-[#F7F6F0] p-8 sm:p-12 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#8A6428]">Try it on Testnet</p>
                  <h2 className="font-display mt-3 text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium leading-[1.07] tracking-[-0.025em] text-[#202923]">
                    Inspect the live fund. Then follow the guide.
                  </h2>
                  <p className="mt-4 max-w-[58ch] text-[15px] leading-[1.7] text-[#4B544E]">
                    The public record needs no wallet: per-asset balances, approvals and payment
                    hashes, read straight from the contract. The documentation explains the whole
                    mechanism and walks through every Testnet step.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <Link
                      to="/verify"
                      className="group inline-flex items-center gap-2 bg-[#153D32] px-5 py-3 text-[14px] font-semibold text-[#FDFCFA] hover:bg-[#27664F] transition-colors"
                    >
                      Open the public record <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/docs/testnet"
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32]"
                    >
                      Try Amana on Testnet
                    </Link>
                  </div>
                </div>
                <div className="space-y-3 border-t border-[#DDE8DF] pt-6 text-[12.5px] leading-[1.65] text-[#4B544E] lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#66706A]">Testnet scope</p>
                  <p>Test stablecoins only — no monetary value. Policy and asset allowlist are fixed at deployment. Browser-wallet signing is implemented but not yet verified end-to-end.</p>
                  <Link to="/docs/status" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#153D32] underline underline-offset-4">
                    Read what works today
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
