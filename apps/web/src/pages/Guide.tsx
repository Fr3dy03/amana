import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { AppShell } from "../components/layout/AppShell";
import { TestnetNotice } from "../components/ui/data";
import { TxHashLink } from "../components/ui/controls";
import { CONTRACT_ID, DEMO_FUNDING, FUND_META, POLICY } from "../services/config";
import demoRun from "../config/demo-run.json";

const runHashes = demoRun?.summary?.txHashes as Record<string, string> | undefined;

function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[12.5px] text-[#0E0E10]">{children}</span>;
}

export function GuidePage() {
  return (
    <AppShell title="Guide">
      <div className="max-w-3xl space-y-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#0E0E10]">
            Judge &amp; demo guide
          </h1>
          <p className="text-[14.5px] leading-[1.6] text-[#575B62]">
            How to test {FUND_META.shortName} on Stellar Testnet without any developer help.
          </p>
        </div>

        <TestnetNotice compact />

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#0E0E10]">The 60-second tour</h2>
          <ol className="list-decimal pl-5 space-y-2 text-[13.5px] leading-[1.6] text-[#575B62]">
            <li>
              <Link to="/dashboard" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Dashboard
              </Link>{" "}
              — live balance, reserved funds and pending requests, read from the contract.
            </li>
            <li>
              <Link to="/disbursements" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Requests
              </Link>{" "}
              — open request #1 ("Borehole Pump Repair", 250 USDC): two independent signatory
              approvals, then a contract-executed payment with a Testnet transaction hash.
            </li>
            <li>
              <Link to="/verify" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Public verification
              </Link>{" "}
              — a wallet-free page showing contract state, invariants and Stellar Expert links.
            </li>
            <li>
              <Link to="/activity" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Activity
              </Link>{" "}
              — the audit trail rebuilt from contract events, with CSV export.
            </li>
          </ol>
        </section>

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#0E0E10]">
            Try the rule yourself — connect any Testnet wallet
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-[13.5px] leading-[1.6] text-[#575B62]">
            <li>
              Connect a Stellar wallet (Freighter, xBull, Albedo, LOBSTR, Hana, Rabet) on{" "}
              <strong className="text-[#0E0E10]">Testnet</strong>. You start as an observer —
              approvals are reserved for the three designated signatory addresses.
            </li>
            <li>
              Open a <strong className="text-[#0E0E10]">pending</strong> request and press
              &ldquo;Attempt execution&rdquo; while approvals are below the threshold. The contract
              simulation refuses with <Mono>ThresholdNotMet</Mono> — nothing is submitted and no
              state changes.
            </li>
            <li>
              Once the threshold is met ({POLICY.threshold} of {POLICY.signatories} in this demo),
              the same button executes the payment — execution is permissionless by design; the
              rule, not the caller, releases funds.
            </li>
          </ol>
        </section>

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#0E0E10]">The recorded demo run</h2>
          <p className="text-[13.5px] leading-[1.6] text-[#575B62]">
            The initial Maji Bora demonstration (1,000 USDC deposited, 250 USDC paid, 750 USDC
            remaining) produced these Stellar Testnet transactions:
          </p>
          <ul className="space-y-2 text-[13.5px] text-[#575B62]">
            <li className="flex flex-wrap items-center gap-2">
              Deposit 1,000 USDC into the fund:{" "}
              {DEMO_FUNDING.depositTxHash ? (
                <TxHashLink hash={DEMO_FUNDING.depositTxHash} />
              ) : (
                "—"
              )}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Create request #1: {runHashes?.create ? <TxHashLink hash={runHashes.create} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Signatory A approves:{" "}
              {runHashes?.approve1 ? <TxHashLink hash={runHashes.approve1} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Signatory B approves:{" "}
              {runHashes?.approve2 ? <TxHashLink hash={runHashes.approve2} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Execute payment (250 USDC):{" "}
              {runHashes?.execute ? <TxHashLink hash={runHashes.execute} /> : "—"}
            </li>
          </ul>
          <p className="text-[12.5px] text-[#737880]">
            Between the first and second approvals, execution was attempted and refused by the
            contract with <Mono>ThresholdNotMet</Mono> — the refusal happens at contract
            simulation, so nothing was submitted.
          </p>
        </section>

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#0E0E10]">Re-run the scenario yourself</h2>
          <ul className="space-y-2 text-[13.5px] leading-[1.6] text-[#575B62]">
            <li>
              <Mono>npm install</Mono> then <Mono>npm run e2e:verify</Mono> — re-reads contract
              state, checks the accounting invariants and re-fetches every recorded transaction
              hash from Stellar RPC.
            </li>
            <li>
              <Mono>npm run contract:test</Mono> and <Mono>npm run contract:test:wasm</Mono> — the
              Rust test suite (authorization, accounting, atomic revert, compiled Wasm).
            </li>
            <li>
              <Mono>npm run dev</Mono> — this web app locally. Redeploy instructions live in{" "}
              <Mono>docs/TESTNET_DEPLOYMENT.md</Mono>; the scripts under <Mono>scripts/</Mono> can
              re-deploy and re-seed a fresh demo fund with disposable keys.
            </li>
          </ul>
          <Link
            to="/verify"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0B6E75] hover:text-[#08565c]"
          >
            Open public verification <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </section>

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#0E0E10]">Honest limitations</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-[13.5px] leading-[1.6] text-[#575B62]">
            <li>
              Testnet prototype — demo USDC has no monetary value; all organisations and
              allocations are fictional.
            </li>
            <li>
              The signatory policy is fixed at deployment (no signer rotation in this MVP); a new
              policy needs a new fund contract.
            </li>
            <li>
              Category budgets are off-chain display metadata; the contract enforces fund-wide
              availability, not per-category caps.
            </li>
            <li>
              A wallet signature proves authorisation of the transaction — it does not establish
              the legal validity of the underlying community resolution.
            </li>
            <li>
              Not a regulated financial service; production custody and legal arrangements need
              professional review. See <Mono>docs/SECURITY.md</Mono> and{" "}
              <Mono>docs/KNOWN_LIMITATIONS.md</Mono>.
            </li>
          </ul>
          <p className="text-[12px] text-[#737880]">
            Contract under test: <span className="font-mono">{CONTRACT_ID}</span>
          </p>
        </section>
      </div>
    </AppShell>
  );
}
