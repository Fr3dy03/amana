import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Landmark, ShieldCheck, Users, Wallet } from "lucide-react";
import { Button } from "../ui/controls";
import { useWallet } from "../../services/wallet";

const DISMISS_KEY = "amana.startHere.dismissed.v1";

function isDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * First-time guidance.
 *  - `visitor`: no wallet connected yet — what Amana is, which wallet to use, how to get
 *    test XLM, and who can do what.
 *  - `observer`: a wallet is connected but it is neither the administrator nor a signatory —
 *    what that wallet can still do (inspect, pay out approved requests).
 * Dismissible; the choice is remembered in this browser only.
 */
export function StartHere({ mode }: { mode: "visitor" | "observer" }) {
  const wallet = useWallet();
  const [hidden, setHidden] = useState(isDismissed);
  if (hidden) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // localStorage unavailable — the card simply returns on the next visit.
    }
    setHidden(true);
  }

  if (mode === "observer") {
    return (
      <section
        aria-labelledby="observer-note-title"
        className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#27664F]" aria-hidden="true" />
            <div className="space-y-1">
              <h2 id="observer-note-title" className="text-[14.5px] font-semibold text-[#202923]">
                Observer wallet
              </h2>
              <p className="max-w-2xl text-[13px] leading-[1.6] text-[#4B544E]">
                This wallet is not the administrator or a signatory. You can inspect the fund and
                release approved payments.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/disbursements"
              className="text-[13px] font-semibold text-[#27664F] underline underline-offset-2 hover:text-[#153D32]"
            >
              Requests
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="text-[12.5px] font-medium text-[#66706A] underline underline-offset-2 hover:text-[#202923] cursor-pointer"
            >
              Hide
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="start-here-title"
      className="rounded-[12px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h2
            id="start-here-title"
            className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#202923]"
          >
            Getting started
          </h2>
          <p className="max-w-2xl text-[13.5px] leading-[1.6] text-[#4B544E]">
            Fund money moves only when the required signatories approve. Everything here is live
            Stellar Testnet data — test assets, no monetary value.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 text-[12.5px] font-medium text-[#66706A] underline underline-offset-2 hover:text-[#202923] cursor-pointer"
        >
          Hide
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-[10px] border border-[#DDE8DF] bg-[#F7F6F0] p-4 space-y-2.5">
          <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#66706A]">
            <Wallet className="h-3.5 w-3.5 text-[#27664F]" aria-hidden="true" /> 1 · Wallet
          </p>
          <p className="text-[13px] leading-[1.6] text-[#4B544E]">
            Varial, xBull, Albedo, LOBSTR, Hana or Rabet — switch to{" "}
            <strong className="text-[#202923]">Testnet</strong>. Free test XLM at{" "}
            <a
              href="https://friendbot.stellar.org"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#27664F] underline underline-offset-2"
            >
              friendbot.stellar.org
            </a>
            .
          </p>
          <Button size="sm" onClick={() => void wallet.connect()} busy={wallet.connecting}>
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            Connect wallet
          </Button>
        </div>

        <div className="rounded-[10px] border border-[#DDE8DF] bg-[#F7F6F0] p-4 space-y-2.5">
          <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#66706A]">
            <Users className="h-3.5 w-3.5 text-[#27664F]" aria-hidden="true" /> 2 · Roles
          </p>
          <ul className="space-y-1.5 text-[13px] leading-[1.55] text-[#4B544E]">
            <li>
              <strong className="text-[#202923]">Administrator</strong> — creates requests.
            </li>
            <li>
              <strong className="text-[#202923]">Signatories</strong> — approve from their own
              wallets (2 of 3 here).
            </li>
            <li>
              <strong className="text-[#202923]">Anyone</strong> — releases approved payments.
            </li>
          </ul>
        </div>

        <div className="rounded-[10px] border border-[#DDE8DF] bg-[#F7F6F0] p-4 space-y-2.5">
          <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#66706A]">
            <Landmark className="h-3.5 w-3.5 text-[#27664F]" aria-hidden="true" /> 3 · Explore
          </p>
          <ul className="space-y-2 text-[13px] leading-[1.5]">
            <li>
              <Link
                to="/disbursements"
                className="inline-flex items-center gap-1 font-semibold text-[#27664F] hover:text-[#153D32]"
              >
                Requests <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <span className="block text-[12px] text-[#66706A]">Approvals per signatory.</span>
            </li>
            <li>
              <Link
                to="/verify"
                className="inline-flex items-center gap-1 font-semibold text-[#27664F] hover:text-[#153D32]"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Public record
              </Link>
              <span className="block text-[12px] text-[#66706A]">Verify without a wallet.</span>
            </li>
            <li>
              <Link
                to="/guide#wallet"
                className="text-[13px] font-semibold text-[#27664F] underline underline-offset-2 hover:text-[#153D32]"
              >
                Wallet help
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}