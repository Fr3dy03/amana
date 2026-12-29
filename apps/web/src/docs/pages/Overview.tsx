import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  FileCheck2,
  KeyRound,
  Rocket,
  Terminal,
} from "lucide-react";
import { DocsShell } from "../DocsLayout";
import { docBySlug } from "../nav";
import { FundFlowIllustration } from "../../components/docs/diagrams";
import { Callout, Code, DataTable, H2, KeyFacts, Lead } from "../../components/docs/ui";

const meta = docBySlug("")!;

const START_LINKS: {
  to: string;
  title: string;
  desc: string;
  icon: typeof BookOpen;
}[] = [
  {
    to: "/docs/understand",
    title: "Understand Amana",
    desc: "What the product is, who uses it and what is live on Testnet today.",
    icon: BookOpen,
  },
  {
    to: "/docs/payment-flow",
    title: "Follow a payment",
    desc: "The eight stages from an administrator's request to a confirmed transfer.",
    icon: FileCheck2,
  },
  {
    to: "/docs/multi-asset",
    title: "Multi-stablecoin settlement",
    desc: "One fund, two asset lanes, independent balances and no cross-currency netting.",
    icon: Coins,
  },
  {
    to: "/docs/authorization",
    title: "Understand authorization",
    desc: "Designated signatories, wallet signatures and what a 2-of-3 threshold really enforces.",
    icon: KeyRound,
  },
  {
    to: "/docs/testnet",
    title: "Try Amana on Testnet",
    desc: "A step-by-step walkthrough against the live demonstration fund.",
    icon: Rocket,
  },
  {
    to: "/docs/developers",
    title: "Explore the implementation",
    desc: "Repository layout, toolchain, contract interface, events and test commands.",
    icon: Terminal,
  },
];

export function DocsOverviewPage() {
  return (
    <DocsShell meta={meta}>
      <Lead>
        Amana connects community funding decisions with authorised, verifiable financial execution —
        across multiple stablecoins on Stellar.
      </Lead>

      <H2 id="what-amana-is">What Amana is</H2>
      <p>
        Amana is a <strong>multi-stablecoin community fund management and settlement platform</strong>{" "}
        built on Stellar. Community fund administrators receive, allocate and disburse approved
        stablecoins, while designated financial authorisation rules are enforced by a Soroban smart
        contract rather than trusted to a spreadsheet, a chat thread or a single signer.
      </p>
      <p>
        The core product principle runs through every screen and every contract function:{" "}
        <strong>a payment should only happen when the agreed financial authorisation requirements
        have been satisfied.</strong> Amana is a financial operations product that uses a public
        ledger to enforce and verify important financial actions — not a wallet, an exchange, a DEX
        or a portfolio tracker.
      </p>

      <KeyFacts
        items={[
          { k: "Demo fund", v: "Maji Bora Community Development Fund (fictional demonstration data)" },
          { k: "Network", v: "Stellar Testnet · test stablecoins only, no monetary value" },
          { k: "Settlement assets", v: "USDC and EURC (Circle Testnet issuers), immutable allowlist" },
          { k: "Authorisation", v: "Admin creates requests · 3 designated signatories · threshold 2 of 3" },
          {
            k: "Contract",
            v: <Code>CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3</Code>,
          },
          { k: "Live balance", v: "400.00 USDC and 5.20 EURC held by the contract (after the recorded demo run)" },
        ]}
      />

      <div className="not-prose mt-8">
        <FundFlowIllustration />
      </div>

      <H2 id="the-rule">The rule the fund enforces</H2>
      <p>
        Amana does not ask a server to remember whether a payment was approved. The rule lives in
        contract state and is re-checked on every state-changing call:
      </p>
      <ul>
        <li>
          <strong>The asset must be on the immutable allowlist</strong> fixed at initialisation. The
          allowlist stores Stellar Asset Contract addresses, never asset codes.
        </li>
        <li>
          <strong>Only the administrator can create a request</strong>, and once created its asset,
          recipient, amount, category, purpose and reference cannot change.
        </li>
        <li>
          <strong>Each designated signatory approves from their own wallet</strong>, once per
          request. The contract rejects duplicates and anyone outside the signatory registry.
        </li>
        <li>
          <strong>Execution requires the threshold.</strong> Below it, the contract refuses with{" "}
          <Code>ThresholdNotMet</Code>. Once met, anyone may submit execution — the rule, not the
          caller, releases funds.
        </li>
        <li>
          <strong>The recipient is paid in the request&apos;s own asset</strong> through the
          asset&apos;s Stellar Asset Contract. If the transfer fails, the whole invocation reverts:
          nothing is marked paid.
        </li>
      </ul>

      <Callout kind="boundary" title="Trust boundary">
        <p>
          A wallet signature proves control of an account. It does not prove that the signer is a
          lawful committee member, that a meeting took place, or that the payment is a good use of
          funds. Amana enforces the configured rule and publishes evidence of what happened.
        </p>
      </Callout>

      <H2 id="where-to-go">Explore the documentation</H2>
      <p>
        Explore how Amana manages community funds, enforces designated signatory approvals and
        settles multiple stablecoins through one accountable financial workflow.
      </p>

      <div className="not-prose my-8 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
        {START_LINKS.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="group flex items-start gap-3 border-t border-[#DDE8DF] py-4 pr-2 hover:border-[#B58C50] transition-colors"
          >
            <l.icon className="mt-0.5 h-4 w-4 shrink-0 text-[#27664F]" aria-hidden="true" />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 font-display text-[17px] font-medium text-[#202923] group-hover:text-[#153D32]">
                {l.title}
                <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
              </span>
              <span className="mt-0.5 block text-[12.5px] leading-[1.55] text-[#66706A]">{l.desc}</span>
            </span>
          </Link>
        ))}
      </div>

      <DataTable
        headers={["If you want to…", "Read"]}
        rows={[
          ["Understand the product in plain language", <Link to="/docs/understand">Understand Amana</Link>],
          ["See why the product exists", <Link to="/docs/why">Why Amana exists</Link>],
          ["Trace a real payment from request to settlement", <Link to="/docs/payment-flow">How a payment flows</Link>],
          ["Check what a 2-of-3 approval actually enforces", <Link to="/docs/authorization">How authorization works</Link>],
          ["See how USDC and EURC stay separate inside one fund", <Link to="/docs/multi-asset">Multi-stablecoin settlement</Link>],
          ["Inspect the live fund without a wallet", <Link to="/verify">Public verification page</Link>],
          ["Build, test or deploy it yourself", <Link to="/docs/developers">For developers</Link>],
        ]}
        caption="Every page links to the next in the order of the story: problem → product → mechanism → evidence → try it → build."
      />

      <div className="not-prose mt-10 flex flex-wrap items-center gap-3">
        <Link
          to="/docs/understand"
          className="inline-flex items-center gap-2 bg-[#153D32] px-4 py-2.5 text-[13.5px] font-semibold text-[#FDFCFA] hover:bg-[#27664F] transition-colors"
        >
          Start with Understand Amana <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
        <Link
          to="/verify"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32]"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Open the live public record
        </Link>
      </div>
    </DocsShell>
  );
}
