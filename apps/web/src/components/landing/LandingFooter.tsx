import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { StellarMark, UsdcMark } from "../ui/brand";
import { shortAddr } from "../../services/format";
import { CONTRACT_ID } from "../../services/config";

export function LandingFooter() {
  return (
    <footer className="bg-[#0E0E10] text-[#F7F7F5]">
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 pt-20 pb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-16 border-b border-[#24242B]">
          <div className="space-y-4">
            <h2 className="font-display font-bold text-[clamp(3.25rem,8vw,6.75rem)] leading-[0.88] tracking-[-0.05em] text-[#FFFFFF]">
              Amana<span className="text-[#D93B1E]">.</span>
            </h2>
            <p className="text-[15.5px] text-[#9A9DA6] max-w-md leading-[1.55]">
              Community development funds with signatory-enforced approvals and a public,
              verifiable record on Stellar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to="/dashboard"
              className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 text-[14.5px] font-semibold text-[#0E0E10] bg-[#FFFFFF] hover:bg-[#ECECE8] rounded-[5px] transition-[background-color,transform] duration-150 active:scale-[0.985] whitespace-nowrap"
            >
              <span>Open workspace</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <Link
              to="/verify"
              className="inline-flex items-center justify-center px-5 py-3.5 text-[14.5px] font-medium text-[#F7F7F5] border border-[#34343D] hover:border-[#FFFFFF] rounded-[5px] transition-colors whitespace-nowrap"
            >
              Public record
            </Link>
          </div>
        </div>

        <div className="pt-8 flex flex-col md:flex-row md:items-center justify-between gap-5 text-[13px] text-[#8E919B]">
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link to="/dashboard" className="hover:text-[#FFFFFF] transition-colors">
              Dashboard
            </Link>
            <Link to="/fund" className="hover:text-[#FFFFFF] transition-colors">
              Fund
            </Link>
            <Link to="/disbursements" className="hover:text-[#FFFFFF] transition-colors">
              Requests
            </Link>
            <Link to="/activity" className="hover:text-[#FFFFFF] transition-colors">
              Activity
            </Link>
            <Link to="/verify" className="hover:text-[#FFFFFF] transition-colors">
              Verify
            </Link>
            <Link to="/guide" className="hover:text-[#FFFFFF] transition-colors">
              Guide
            </Link>
          </nav>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-1.5 text-[#C8CBD2]">
              <StellarMark className="w-3.5 h-3.5 text-[#D93B1E]" />
              <span>Stellar</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#C8CBD2]">
              <UsdcMark className="w-3.5 h-3.5" />
              <span>USDC</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#C8CBD2]">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#0B6E75] text-[#FFFFFF] text-[8px] font-bold">
                €
              </span>
              <span>EURC</span>
            </span>
            <span className="font-mono text-[11.5px] text-[#737680]">
              contract {shortAddr(CONTRACT_ID, 6)} · Testnet
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
