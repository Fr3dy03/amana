import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { StellarMark } from "../ui/brand";
import { shortAddr } from "../../services/format";
import { CONTRACT_ID } from "../../services/config";

export function LandingFooter() {
  return (
    <footer className="bg-[#153D32] text-[#F7F6F0]">
      <div className="mx-auto max-w-[1280px] px-5 pt-20 pb-10 sm:px-8">
        <div className="flex flex-col gap-8 border-b border-[#2E4A3F] pb-14 md:flex-row md:items-end md:justify-between">
          <div className="space-y-4">
            <h2 className="font-display text-[clamp(3.25rem,8vw,6.5rem)] font-semibold leading-[0.9] tracking-[-0.045em] text-[#FDFCFA]">
              Amana<span className="text-[#B58C50]">.</span>
            </h2>
            <p className="max-w-md text-[15px] leading-[1.6] text-[#B9C6BD]">
              One fund. Multiple currencies. Accountable disbursements. Community development funds
              with signatory-enforced approvals and a public, verifiable record on Stellar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to="/dashboard"
              className="group inline-flex items-center justify-center gap-2 bg-[#FDFCFA] px-6 py-3.5 text-[14px] font-semibold text-[#153D32] hover:bg-[#DDE8DF] transition-colors whitespace-nowrap"
            >
              <span>Open application</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <Link
              to="/docs"
              className="inline-flex items-center justify-center border border-[#4A6658] px-5 py-3.5 text-[14px] font-medium text-[#F7F6F0] hover:border-[#FDFCFA] transition-colors whitespace-nowrap"
            >
              Read the documentation
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-10 gap-y-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
          <div className="space-y-2 text-[13px] leading-[1.65] text-[#B9C6BD]">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#B58C50]">Amana</p>
            <p>
              A financial operations product that uses Stellar to enforce agreed authorisation rules
              and publish verifiable payment records. Stellar Testnet prototype; test tokens have no
              monetary value.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#B58C50]">Application</p>
            <ul className="mt-3 space-y-2 text-[13.5px] text-[#DDE8DF]">
              <li><Link to="/dashboard" className="hover:text-[#FDFCFA]">Dashboard</Link></li>
              <li><Link to="/fund" className="hover:text-[#FDFCFA]">Fund &amp; assets</Link></li>
              <li><Link to="/disbursements" className="hover:text-[#FDFCFA]">Requests</Link></li>
              <li><Link to="/activity" className="hover:text-[#FDFCFA]">Activity</Link></li>
              <li><Link to="/allocations" className="hover:text-[#FDFCFA]">Allocations</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#B58C50]">Trust &amp; evidence</p>
            <ul className="mt-3 space-y-2 text-[13.5px] text-[#DDE8DF]">
              <li><Link to="/verify" className="hover:text-[#FDFCFA]">Public verification</Link></li>
              <li><Link to="/docs/verify-payment" className="hover:text-[#FDFCFA]">How to verify a payment</Link></li>
              <li><Link to="/docs/authorization" className="hover:text-[#FDFCFA]">Authorization</Link></li>
              <li><Link to="/docs/multi-asset" className="hover:text-[#FDFCFA]">Multi-stablecoin settlement</Link></li>
              <li><Link to="/docs/status" className="hover:text-[#FDFCFA]">What works today</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#B58C50]">Documentation</p>
            <ul className="mt-3 space-y-2 text-[13.5px] text-[#DDE8DF]">
              <li><Link to="/docs" className="hover:text-[#FDFCFA]">Documentation overview</Link></li>
              <li><Link to="/docs/payment-flow" className="hover:text-[#FDFCFA]">How a payment flows</Link></li>
              <li><Link to="/docs/testnet" className="hover:text-[#FDFCFA]">Try Amana on Testnet</Link></li>
              <li><Link to="/docs/developers" className="hover:text-[#FDFCFA]">For developers</Link></li>
              <li><Link to="/guide" className="hover:text-[#FDFCFA]">Recorded run guide</Link></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-[#2E4A3F] pt-7 text-[12.5px] text-[#9FB0A6] md:flex-row md:items-center md:justify-between">
          <span>© 2026 Amana · Stellar Hacks: Full Orbit submission · Testnet demonstration only</span>
          <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-1.5 text-[#CFDCD2]">
              <StellarMark className="w-3.5 h-3.5 text-[#B58C50]" />
              Stellar Testnet
            </span>
            <span className="font-mono text-[11px] text-[#9FB0A6]">
              contract {shortAddr(CONTRACT_ID, 6)}
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}
