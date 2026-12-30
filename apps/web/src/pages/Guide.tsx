import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { AppShell } from "../components/layout/AppShell";
import { TestnetNotice } from "../components/ui/data";
import { TxHashLink } from "../components/ui/controls";
import { CONTRACT_ID, DEMO_FUNDING, FUND_META, POLICY } from "../services/config";
import { assetByCode } from "../services/assets";
import demoRun from "../config/demo-run.json";

const runHashes = demoRun?.summary?.txHashes as Record<string, string> | undefined;

function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[12.5px] text-[#202923]">{children}</span>;
}

export function GuidePage() {
  const usdcDeposit = DEMO_FUNDING.deposits?.USDC?.txHash;
  const eurcDeposit = DEMO_FUNDING.deposits?.EURC?.txHash;
  const usdc = assetByCode("USDC");
  const eurc = assetByCode("EURC");

  return (
    <AppShell title="Guide">
      <div className="max-w-3xl space-y-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#202923]">
            Judge &amp; demo guide
          </h1>
          <p className="text-[14.5px] leading-[1.6] text-[#4B544E]">
            How to test {FUND_META.shortName} — one multi-stablecoin fund on Stellar Testnet —
            without any developer help.
          </p>
        </div>

        <TestnetNotice compact />

        <section
          id="wallet"
          aria-labelledby="wallet-help-title"
          className="scroll-mt-24 rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3"
        >
          <h2 id="wallet-help-title" className="text-[17px] font-semibold text-[#202923]">
            Setting up a Testnet wallet
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-[13.5px] leading-[1.6] text-[#4B544E]">
            <li>
              Install a Stellar wallet — Varial, xBull, Albedo, LOBSTR, Hana or Rabet — and create
              an account.
            </li>
            <li>
              Switch the wallet&apos;s network to{" "}
              <strong className="text-[#202923]">Testnet</strong>.
            </li>
            <li>
              Add free test XLM at{" "}
              <a
                href="https://friendbot.stellar.org"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#27664F] underline underline-offset-2"
              >
                friendbot.stellar.org
              </a>{" "}
              (paste your address there). XLM pays the network fee for approvals, requests and
              payouts.
            </li>
            <li>
              To hold or deposit a stablecoin, add a trustline for it in your wallet. The verified
              Testnet assets are:
              <span className="mt-1 block rounded-[6px] bg-[#F7F6F0] px-3 py-2 font-mono text-[11.5px] leading-[1.7] text-[#3A453F] break-all">
                USDC — issuer {usdc?.issuer ?? "—"}
                <br />
                EURC — issuer {eurc?.issuer ?? "—"}
              </span>
              Never add an asset that reuses these codes from a different issuer.
            </li>
            <li>
              Approving a request needs only XLM for the fee — not USDC or EURC. Executing an
              approved payment can be done from any connected wallet.
            </li>
          </ol>
          <p className="text-[12.5px] text-[#66706A]">
            The{" "}
            <Link
              to="/docs/testnet"
              className="font-semibold text-[#27664F] underline underline-offset-2"
            >
              Testnet walkthrough
            </Link>{" "}
            and the repository file docs/WALLET_SETUP.md cover trustlines and faucets in more
            detail.
          </p>
        </section>

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#202923]">The 60-second tour</h2>
          <ol className="list-decimal pl-5 space-y-2 text-[13.5px] leading-[1.6] text-[#4B544E]">
            <li>
              <Link to="/dashboard" className="font-semibold text-[#27664F] underline underline-offset-2">
                Dashboard
              </Link>{" "}
              — independent USDC and EURC balances (balance, reserved, available, disbursed per
              asset), read from the contract. No combined totals.
            </li>
            <li>
              <Link to="/disbursements" className="font-semibold text-[#27664F] underline underline-offset-2">
                Requests
              </Link>{" "}
              — open request #1 (&ldquo;Borehole Pump Repair&rdquo;, 200 USDC) and request #3
              (&ldquo;Community Equipment&rdquo;, 5 EURC): two independent signatory approvals
              each, then a contract-executed payment in the request&apos;s own asset. Request #2
              is the 0.2 EURC pilot tranche paid before the faucet claim arrived.
            </li>
            <li>
              <Link to="/fund" className="font-semibold text-[#27664F] underline underline-offset-2">
                Fund
              </Link>{" "}
              — supported settlement assets with issuer, SAC contract address, network and
              issuer-control notes.
            </li>
            <li>
              <Link to="/verify" className="font-semibold text-[#27664F] underline underline-offset-2">
                Public verification
              </Link>{" "}
              — a wallet-free page showing each asset&apos;s individual balance, deposits and
              disbursements by currency, invariants and Stellar Expert links.
            </li>
            <li>
              <Link to="/activity" className="font-semibold text-[#27664F] underline underline-offset-2">
                Activity
              </Link>{" "}
              — the audit trail rebuilt from contract events, with an asset column, asset filter
              and CSV export.
            </li>
          </ol>
        </section>

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#202923]">
            Try the rule yourself — connect any Testnet wallet
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-[13.5px] leading-[1.6] text-[#4B544E]">
            <li>
              Connect a Stellar wallet (Varial, xBull, Albedo, LOBSTR, Hana, Rabet) on{" "}
              <strong className="text-[#202923]">Testnet</strong>. You start as an observer —
              approvals are reserved for the three designated signatory addresses.
            </li>
            <li>
              Open a <strong className="text-[#202923]">pending</strong> request and press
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

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#202923]">The recorded multi-asset demo run</h2>
          <p className="text-[13.5px] leading-[1.6] text-[#4B544E]">
            The Maji Bora demonstration uses one fund with two approved stablecoins. Deposited:
            600 USDC and 10.4 EURC (a 0.4 EURC pilot tranche plus 10 EURC from a 20 EURC Circle
            Testnet faucet claim swept to the fund admin). Paid: 200 USDC and 5.2 EURC (0.2 EURC
            pilot + 5 EURC main tranche). Remaining in the contract: 400 USDC and 5.2 EURC.
            Recorded Testnet transactions:
          </p>
          <p className="text-[13px] font-semibold text-[#202923]">Scenario A — USDC payment (200 USDC)</p>
          <ul className="space-y-2 text-[13.5px] text-[#4B544E]">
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
          <p className="text-[12.5px] text-[#66706A]">
            Between the first and second approvals, execution was attempted and refused by the
            contract with <Mono>ThresholdNotMet</Mono>.
          </p>

          <p className="pt-2 text-[13px] font-semibold text-[#202923]">
            Scenario B — EURC payment (5 EURC, main equipment tranche)
          </p>
          <ul className="space-y-2 text-[13.5px] text-[#4B544E]">
            <li className="flex flex-wrap items-center gap-2">
              Deposit 10 EURC into the fund (from the 20 EURC faucet claim):{" "}
              {eurcDeposit ? <TxHashLink hash={eurcDeposit} /> : "—"}
            </li>
            <li className="flex flex-wrap items-center gap-2">
              Create request #3 (EURC, MBCF-RES-004):{" "}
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
              Execute payment (5 EURC):{" "}
              {runHashes?.eurc_execute ? <TxHashLink hash={runHashes.eurc_execute} /> : "—"}
            </li>
          </ul>
          <p className="text-[12.5px] text-[#66706A]">
            Earlier pilot tranche: request #2 (0.2 EURC, MBCF-RES-002) was paid from a 0.4 EURC
            deposit bought on the Stellar DEX before the faucet claim arrived; its approval and
            payout transactions are on request #2 and in Activity. EURC amounts are scaled from
            the brief&apos;s 400 / 150 because Circle&apos;s faucet dispenses 20 EURC per claim.
          </p>

          <p className="pt-2 text-[13px] font-semibold text-[#202923]">
            Scenario C — cross-asset protection
          </p>
          <p className="text-[13px] leading-[1.6] text-[#4B544E]">
            An EURC request above the fund&apos;s available EURC is refused with{" "}
            <Mono>InsufficientAvailable</Mono>, even while USDC sits in the contract. A USDC balance
            can never satisfy an EURC liability. The refusal is enforced at contract simulation,
            so no transaction is submitted and balances stay unchanged.
          </p>
        </section>

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#202923]">Re-run the scenario yourself</h2>
          <ul className="space-y-2 text-[13.5px] leading-[1.6] text-[#4B544E]">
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
              <Mono>docs/DEPLOYMENT.md</Mono>; the scripts under <Mono>scripts/</Mono> can
              re-deploy and re-seed a fresh demo fund with disposable keys.
            </li>
          </ul>
          <Link
            to="/verify"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#27664F] hover:text-[#153D32]"
          >
            Open public verification <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </section>

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[#202923]">Honest limitations</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-[13.5px] leading-[1.6] text-[#4B544E]">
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
          <p className="text-[12px] text-[#66706A]">
            Contract under test: <span className="font-mono">{CONTRACT_ID}</span>
          </p>
        </section>
      </div>
    </AppShell>
  );
}
