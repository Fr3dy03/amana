import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { DocsShell } from "../DocsLayout";
import { docBySlug } from "../nav";
import { DataArchitectureDiagram, SystemArchitectureDiagram } from "../../components/docs/diagrams";
import { Callout, Code, DataTable, H2, KeyFacts, Lead } from "../../components/docs/ui";

const EXPLORER = "https://stellar.expert/explorer/testnet";

/* -------------------------------------------------------------------------- */
/* SECTION F — What Stellar makes possible                                    */
/* -------------------------------------------------------------------------- */
const stellar = docBySlug("stellar")!;

export function DocsStellarPage() {
  return (
    <DocsShell meta={stellar}>
      <Lead>
        Built on Stellar. Designed for accountability. Stellar gives Amana three things it needs —
        real asset transfers, enforceable contract rules and a public record — and nothing
        decorative.
      </Lead>

      <div className="not-prose mt-7">
        <SystemArchitectureDiagram />
      </div>

      <H2 id="transfers">Asset transfers</H2>
      <p>
        Stellar has native support for issued assets. The USDC and EURC held by the fund are
        classic Stellar assets issued by Circle on Testnet, moved between accounts as balances of
        those assets. Amana does not mint a token or take custody through an intermediary.{" "}
        <strong>Function in Amana:</strong> the fund&apos;s deposits and payouts are real transfers
        of the approved asset to real Stellar accounts.
      </p>

      <H2 id="soroban">Soroban smart contracts</H2>
      <p>
        Soroban is Stellar&apos;s smart-contract environment. The <Code>amana_fund</Code> contract
        stores the fund configuration, request records, approvals and per-asset totals, and runs the
        authorisation rules on every state-changing call.{" "}
        <strong>Function in Amana:</strong> the rule &ldquo;pay only after 2 of 3 approvals&rdquo;
        is contract code, not application logic that a server could skip.
      </p>
      <p>
        The interface talks to the contract through Stellar RPC (simulation, submission, status
        polling and event queries) and uses Horizon only for an advisory trustline check on a
        recipient account before a request is created; the setup scripts also use Horizon for the
        DEX funding swap. There is no backend and no database.
      </p>

      <H2 id="sac">Stellar Asset Contracts</H2>
      <p>
        Every classic Stellar asset has a Stellar Asset Contract (SAC): a built-in SEP-41 token
        contract for that exact asset. Amana recognises an asset by its SAC address, reads its{" "}
        <Code>decimals()</Code> at initialisation, reads its live <Code>balance(contract)</Code>,
        and calls its <Code>transfer</Code> at execution.
      </p>
      <p>
        <strong>Function in Amana:</strong> one token interface for USDC and EURC, with no custom
        bridge or wrapper, and authorisation tied to the contract address rather than a text code.
      </p>

      <H2 id="auth">Contract authorization</H2>
      <p>
        Soroban&apos;s <Code>require_auth</Code> makes the contract demand a signed authorisation
        entry for a specific address on a specific invocation. Deposits authorise the depositor;
        request creation authorises the administrator; approvals authorise each signatory; execution
        requires no caller authorisation because the threshold is the permission.
      </p>
      <p>
        <strong>Function in Amana:</strong> approvals cannot be forged by the application. The
        transaction a signatory signs is the transaction the contract checks.
      </p>

      <H2 id="events">Transaction events</H2>
      <p>
        The contract emits typed events for the fund lifecycle:{" "}
        <Code>fund_initialized</Code>, <Code>deposit</Code>, <Code>disbursement_created</Code>,{" "}
        <Code>disbursement_approved</Code>, <Code>disbursement_paid</Code> and{" "}
        <Code>disbursement_cancelled</Code>. Each carries its asset where relevant.
      </p>
      <p>
        <strong>Function in Amana:</strong> the Activity page rebuilds the audit trail from these
        events and links each row to its transaction hash. Disbursement records and balances are
        permanent contract state; events are a convenience for the timeline and are limited by RPC
        retention.
      </p>

      <H2 id="verification">Independent verification</H2>
      <p>
        Anyone can read contract state with Stellar RPC or a block explorer without a wallet, and
        re-check every recorded hash. The repository includes <Code>npm run e2e:verify</Code>,
        which re-reads the allowlist, probes SAC metadata, checks per-asset invariants and confirms
        every recorded transaction is <Code>SUCCESS</Code>.{" "}
        <strong>Function in Amana:</strong> a donor, judge or auditor can confirm the record
        without trusting the interface.
      </p>

      <H2 id="not-claimed">What is not claimed</H2>
      <ul>
        <li>No claim that blockchain is required for every organisation; it is used here for enforceable rules and shared verification.</li>
        <li>No privacy claim for on-chain data: amounts, addresses and approvals are public on Testnet.</li>
        <li>No claim of mainnet readiness, audit status, or regulatory compliance.</li>
        <li>No cross-chain messaging, oracles or off-chain computation.</li>
      </ul>

      <H2 id="live-proof">Next</H2>
      <p>
        See how these capabilities combine in <Link to="/docs/verify-payment">Verify a payment</Link>{" "}
        or read the exact contract details in <Link to="/docs/developers">For developers</Link>.
      </p>
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION G — How anyone can verify a payment                                */
/* -------------------------------------------------------------------------- */
const verify = docBySlug("verify-payment")!;

const EURC_SAC = "CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ";
const USDC_SAC = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
const CONTRACT = "CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3";
const REVIEWER = "GBKR6RP4P3R3Q3ZC5KUJVENY7XIK4OJQDV3HDFBFMNFS6FAG2BNOCOJL";

export function DocsVerifyPaymentPage() {
  return (
    <DocsShell meta={verify}>
      <Lead>
        Don&apos;t just trust the record. Verify the transaction. Every payment Amana reports can be
        checked from public data without a wallet, without an account and without asking the
        administrator.
      </Lead>

      <H2 id="evidence">Three kinds of evidence</H2>
      <DataTable
        headers={["Kind", "What it is", "How much it proves"]}
        rows={[
          [
            "Application record",
            "What the interface displays from contract state and configuration",
            "A useful reading aid, but it is still a presentation layer. Check the sources it links to.",
          ],
          [
            "Pending transaction",
            "A submitted transaction whose final status is not yet known",
            "Only that a submission was sent. It can still fail. Amana never shows a pending transaction as confirmed.",
          ],
          [
            "Confirmed on-chain transaction",
            "A transaction with status SUCCESS included in a Stellar ledger, plus the contract state it changed",
            "The strongest evidence Amana offers: the payment occurred as recorded, with public inputs and outputs.",
          ],
        ]}
      />

      <H2 id="checklist">What to inspect</H2>
      <ol>
        <li>
          <strong>Transaction hash.</strong> The identifier shown in the interface. Re-fetch it from
          Stellar RPC or open it on Stellar Expert; the result must be <Code>SUCCESS</Code>.
        </li>
        <li>
          <strong>Network.</strong> Stellar Testnet. Testnet transactions and assets have no
          monetary value.
        </li>
        <li>
          <strong>Contract address.</strong>{" "}
          <Code>{CONTRACT}</Code> — confirm the Wasm hash matches the manifest.
        </li>
        <li>
          <strong>Asset contract.</strong> The request&apos;s asset must be the approved SAC: USDC{" "}
          <Code>{USDC_SAC}</Code> or EURC <Code>{EURC_SAC}</Code>. A code string is never enough.
        </li>
        <li>
          <strong>Recipient.</strong> The stored recipient address, shown in the request record and
          the <Code>disbursement_paid</Code> event. The recipient for the recorded demo is{" "}
          <Code>{REVIEWER}</Code>.
        </li>
        <li>
          <strong>Amount.</strong> Integer base units in the asset (7 decimals). The request amount
          is immutable from creation.
        </li>
        <li>
          <strong>Transaction status.</strong> Confirmed success, with the ledger number, or failed.
          There is no partial state.
        </li>
        <li>
          <strong>Contract events and state.</strong> <Code>disbursement_paid</Code> carries asset,
          amount and timestamp; <Code>get_asset_stats(asset)</Code> shows the balance, reserved and
          total paid after the payment.
        </li>
      </ol>

      <H2 id="live-example">A live example</H2>
      <p>
        On 29 December 2026 the demonstration fund paid <strong>5.00 EURC</strong> to the approved
        maintenance provider for request #3 (&ldquo;Community Equipment&rdquo;), after a{" "}
        <strong>0.20 EURC</strong> pilot tranche (request #2) had run the same path earlier. The
        5 EURC request was created, approved by two signatories and executed:
      </p>
      <DataTable
        headers={["Step", "Transaction hash", "Status"]}
        rows={[
          ["Sweep 20 EURC faucet claim to admin", <Code>c133441faf021139d45e772fb9854e948fd1e34a15c052b43d8c8eb718b9a8d2</Code>, "SUCCESS"],
          ["Deposit 10 EURC", <Code>7dcfd7d73ab6f1355bb872dda8d2a9594501b7bfd9034f5a542455e25f1fb777</Code>, "SUCCESS"],
          ["Create request #3 — 5.00 EURC", <Code>4bdf0cc9697a95a9d495fb946512e7e5f0ec93bd07be321688a6350de7012935</Code>, "SUCCESS"],
          ["Signatory A approves", <Code>d4dd6018dad58cc4958fbe7ef138bb885820991e3f28f268ef2d367b13069e92</Code>, "SUCCESS"],
          ["Signatory B approves", <Code>d119426f11c1ed835f019386c05b2c2db532b1ba5e387d7e2e5a6134076be82a</Code>, "SUCCESS"],
          ["Execute payment", <Code>32d798ad68630678977d22955b0d31ea2b5c08b18e63a6a922f80d08f64b61e2</Code>, "SUCCESS"],
        ]}
        caption="All hashes are re-fetched from Stellar RPC by npm run e2e:verify."
      />
      <p>
        Open the payment on Stellar Expert:{" "}
        <a href={`${EXPLORER}/tx/32d798ad68630678977d22955b0d31ea2b5c08b18e63a6a922f80d08f64b61e2`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold">
          32d798ad…f64b61e2 <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
        . After this payment the contract EURC balance is 5.20 EURC (10.40 deposited − 5.20 paid,
        including the 0.20 pilot tranche), and the USDC balance is unchanged at 400.00 USDC. The{" "}
        <Link to="/verify">public verification page</Link> shows both lanes live.
      </p>

      <Callout kind="note" title="Refusal is evidence too">
        <p>
          In the same run, an attempt to execute the USDC request with only one approval was
          refused with <Code>ThresholdNotMet</Code>, and a 6.2 EURC request was refused with{" "}
          <Code>InsufficientAvailable</Code> while 5.2 EURC was available and 400 USDC sat in the
          contract (same refusal at 1.2 EURC vs 0.2 during the pilot). Refusals happen at
          simulation: no transaction exists, so the evidence is the unchanged state.
        </p>
      </Callout>

      <H2 id="limits">What a transaction proves — and what it does not</H2>
      <DataTable
        headers={["A confirmed transaction proves", "It does not prove"]}
        rows={[
          ["The contract accepted this invocation and the ledger recorded it", "That the payment was lawful, fair or properly budgeted"],
          ["The recipient received the stated amount of the stated asset", "That the recipient is a real supplier"],
          ["At least two designated signatory addresses approved before execution", "That a meeting occurred or the resolution reference is genuine"],
          ["The relevant contract state changed as Amana reports", "That the signers are authorised under the organisation's bylaws"],
        ]}
      />
      <p>
        To verify the whole picture, combine the transaction, the contract state (
        <Code>get_fund</Code>, <Code>get_asset_stats</Code>, <Code>list_disbursements</Code>,{" "}
        <Code>get_approvals</Code>) and the repository&apos;s verification script. Instructions are
        in <Link to="/docs/developers">For developers</Link>; the evidence page is{" "}
        <Link to="/verify">/verify</Link>.
      </p>

      <KeyFacts
        items={[
          { k: "Contract", v: <Code>{CONTRACT}</Code> },
          { k: "Explorer", v: <a href={`${EXPLORER}/contract/${CONTRACT}`} target="_blank" rel="noreferrer">stellar.expert contract page ↗</a> },
          { k: "Command", v: <Code>npm run e2e:verify</Code> },
          { k: "Wallet needed", v: "None — read-only" },
        ]}
      />
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION H — What stays private                                             */
/* -------------------------------------------------------------------------- */
const privacy = docBySlug("privacy")!;

export function DocsPrivacyPage() {
  return (
    <DocsShell meta={privacy}>
      <Lead>
        Amana runs on a public ledger. That is a feature for verification and a warning for
        privacy. Nothing written to Stellar Testnet is confidential.
      </Lead>

      <div className="not-prose mt-7">
        <DataArchitectureDiagram />
      </div>

      <H2 id="onchain">What is public on-chain</H2>
      <p>Assume anyone can see and keep everything in this list permanently:</p>
      <ul>
        <li>the fund configuration: admin address, signatory addresses, threshold, fund id and approved asset SACs;</li>
        <li>every disbursement record: asset, recipient address, amount, category, purpose text, resolution reference, status and timestamps;</li>
        <li>every approval: which signatory address approved which request and when;</li>
        <li>every deposit and payment: sender, recipient, asset, amount and transaction hash;</li>
        <li>per-asset totals and live token balances of the contract.</li>
      </ul>

      <H2 id="offchain">What stays off-chain</H2>
      <ul>
        <li>the display names, fund description and allocation plan in the frontend configuration;</li>
        <li>role labels such as &ldquo;Committee Chair&rdquo; shown in the interface;</li>
        <li>the deployment manifest containing public addresses and transaction hashes;</li>
        <li>operator-held demo keys and local script state, which are git-ignored and not part of the ledger.</li>
      </ul>
      <p>
        Off-chain configuration is descriptive only. It cannot make a payment allowed or blocked,
        and the interface is designed to present it as metadata, not as contract facts.
      </p>

      <H2 id="wallet">What stays in the wallet</H2>
      <p>
        Private keys never leave the user&apos;s wallet. The app never asks for, receives or stores
        a secret key. Wallet connectivity reveals the public address when the user connects, which
        is needed to show their role and build transactions. Signing happens inside the wallet
        extension or app.
      </p>

      <H2 id="guidance">Handling sensitive data</H2>
      <p>
        Because request fields are public, sensitive personal details should not be placed in{" "}
        <Code>purpose</Code> or <Code>resolution_ref</Code>. Use a neutral description and an
        internal reference; keep beneficiary names, identity numbers, bank details, medical or
        payroll information, and confidential documents in an appropriate off-chain system.
      </p>

      <Callout kind="warn" title="Not implemented: confidential storage">
        <p>
          Amana does not implement private or encrypted document storage, zero-knowledge proofs,
          selective disclosure or an access-controlled off-chain database. Do not represent
          on-chain data as private. This Testnet prototype has no such feature.
        </p>
      </Callout>

      <p>
        Data boundaries are summarised in <Link to="/docs/developers">For developers</Link>, and
        the on-chain/public distinction is also noted on <Link to="/verify">the public record</Link>.
      </p>
    </DocsShell>
  );
}
