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
  const usdcDeposit = DEMO_FUNDING.deposits?.USDC?.txHash;
  const eurcDeposit = DEMO_FUNDING.deposits?.EURC?.txHash;

  return (
    <AppShell title="Guide">
      <div className="max-w-3xl space-y-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#0E0E10]">
            Judge &amp; demo guide
          </h1>
          <p className="text-[14.5px] leading-[1.6] text-[#575B62]">
            How to test {FUND_META.shortName} — one multi-stablecoin fund on Stellar Testnet —
            without any developer help.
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
              — independent USDC and EURC balances (balance, reserved, available, disbursed per
              asset), read from the contract. No combined totals.
            </li>
            <li>
              <Link to="/disbursements" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Requests
              </Link>{" "}
              — open request #1 (&ldquo;Borehole Pump Repair&rdquo;, 200 USDC) and request #2
              (&ldquo;Community Equipment&rdquo;, 0.2 EURC): two independent signatory approvals
              each, then a contract-executed payment in the request&apos;s own asset.
            </li>
            <li>
              <Link to="/fund" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Fund
              </Link>{" "}
              — supported settlement assets with issuer, SAC contract address, network and
              issuer-control notes.
            </li>
            <li>
              <Link to="/verify" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Public verification
              </Link>{" "}
              — a wallet-free page showing each asset&apos;s individual balance, deposits and
              disbursements by currency, invariants and Stellar Expert links.
            </li>
            <li>
              <Link to="/activity" className="font-semibold text-[#0B6E75] underline underline-offset-2">
                Activity
              </Link>{" "}
              — the audit trail rebuilt from contract events, with an asset column, asset filter
              and CSV export.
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
              the same button executes the payment in the request&apos;s own asset — execution is
              permissionless by design; the rule, not the caller, releases funds.
            </li>
          </ol>
        </section>

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#0E0E10]">The recorded multi-asset demo run</h2>
          <p className="text-[13.5px] leading-[1.6] text-[#575B62]">
            The Maji Bora demonstration uses one fund with two approved stablecoins: 600 USDC and
            0.4 EURC deposited, 200 USDC and 0.2 EURC paid, 400 USDC and 0.2 EURC remaining. EURC
            is scaled small because Circle&apos;s Testnet faucet is down; the admin bought 0.46 EURC
            with 50 USDC on the Stellar DEX. Recorded Testnet transactions:
          </p>
          <p className="text-[13px] font-semibold text-[#0E0E10]">Scenario A — USDC payment (200 USDC)</p>
          <ul className="space-y-2 text-[13.5px] text-[#575B62]">
            <li className="flex flex-wrap items-center gap-2">
              Deposit 600 USDC into the fund:{" "}
              {usdcDeposit ? <TxHashLink hash={usdcDeposit} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Create request #1 (USDC): {runHashes?.create ? <TxHashLink hash={runHashes.create} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Signatory A approves: {runHashes?.approve1 ? <TxHashLink hash={runHashes.approve1} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Signatory B approves: {runHashes?.approve2 ? <TxHashLink hash={runHashes.approve2} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Execute payment (200 USDC):{" "}
              {runHashes?.execute ? <TxHashLink hash={runHashes.execute} /> : "—"}
            </li>
          </ul>
          <p className="text-[12.5px] text-[#737880]">
            Between the first and second approvals, execution was attempted and refused by the
            contract with <Mono>ThresholdNotMet</Mono>.
          </p>

          <p className="pt-2 text-[13px] font-semibold text-[#0E0E10]">
            Scenario B — EURC payment (0.2 EURC)
          </p>
          <ul className="space-y-2 text-[13.5px] text-[#575B62]">
            <li className="flex flex-wrap items-center gap-2">
              Deposit 0.4 EURC into the fund: {eurcDeposit ? <TxHashLink hash={eurcDeposit} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Create request #2 (EURC):{" "}
              {runHashes?.eurc_create ? <TxHashLink hash={runHashes.eurc_create} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Signatory A approves:{" "}
              {runHashes?.eurc_approve1 ? <TxHashLink hash={runHashes.eurc_approve1} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Signatory B approves:{" "}
              {runHashes?.eurc_approve2 ? <TxHashLink hash={runHashes.eurc_approve2} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Execute payment (0.2 EURC):{" "}
              {runHashes?.eurc_execute ? <TxHashLink hash={runHashes.eurc_execute} /> : "—"}
            </li>
          </ul>

          <p className="pt-2 text-[13px] font-semibold text-[#0E0E10]">
            Scenario C — cross-asset protection
          </p>
          <p className="text-[13px] leading-[1.6] text-[#575B62]">
            An EURC request above the fund&apos;s available EURC is refused with{" "}
            <Mono>InsufficientAvailable</Mono>, even while USDC sits in the contract. A USDC balance
            can never satisfy an EURC liability. The refusal is enforced at contract simulation,
            so no transaction is submitted and balances stay unchanged.
          </p>
        </section>

        <section className="rounded-[10px] border border-[#DDDDD7] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#0E0E10]">Re-run the scenario yourself</h2>
          <ul className="space-y-2 text-[13.5px] leading-[1.6] text-[#575B62]">
            <li>
              <Mono>npm install</Mono> then <Mono>npm run e2e:verify</Mono> — re-reads contract
              state and asset metadata (SAC symbol/decimals), checks per-asset accounting
              invariants and re-fetches every recorded transaction hash from Stellar RPC.
            </li>
            <li>
              <Mono>npm run contract:test</Mono> and <Mono>npm run contract:test:wasm</Mono> — the
              Rust test suite (asset allowlist, per-asset accounting, cross-asset protection,
              authorization, atomic revert).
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
              Testnet prototype — test USDC and EURC have no monetary value; all organisations and
              allocations are fictional.
            </li>
            <li>
              The approved stablecoins (USDC, EURC) are fixed in an immutable allowlist at
              initialization; enabling or disabling an asset needs a new fund contract.
            </li>
            <li>
              No currency conversion or FX: each asset is independently denominated, with no
              combined fiat valuation.
            </li>
            <li>
              Issuers can control their assets (e.g. USDC has revocable authorisation on Testnet);
              Amana does not guarantee redeemability or a peg. Recipients need a trustline for the
              selected asset.
            </li>
            <li>
              The signatory policy is fixed at deployment (no signer rotation in this MVP).
            </li>
            <li>
              Category budgets are off-chain display metadata; the contract enforces per-asset
              availability, not per-category caps.
            </li>
            <li>
              Not a regulated financial service; see <Mono>docs/SECURITY.md</Mono> and{" "}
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
