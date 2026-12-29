import { Link } from "react-router-dom";
import { DocsShell } from "../DocsLayout";
import { docBySlug } from "../nav";
import { Callout, Code, DataTable, H2, KeyFacts, Lead } from "../../components/docs/ui";
import { AssetLogo } from "../../components/ui/AssetLogo";

/* -------------------------------------------------------------------------- */
/* SECTION A — Understand Amana                                               */
/* -------------------------------------------------------------------------- */
const understand = docBySlug("understand")!;

export function DocsUnderstandPage() {
  return (
    <DocsShell meta={understand}>
      <Lead>
        Community funds. Accountable decisions. Verifiable payments. Amana gives community fund
        administrators one place to receive, allocate and disburse approved stablecoins under rules
        that a contract enforces and anyone can check.
      </Lead>

      <H2 id="purpose">Product purpose</H2>
      <p>
        Community development funds collect contributions, agree on priorities, receive requests for
        expenditure, obtain sign-offs from a committee and pay providers. Much of that process ends
        with a recorded decision. Amana connects the decision to the money movement itself: the
        approved signatories must sign, the threshold must be met, and the payment is released in
        the exact asset and amount that was approved.
      </p>
      <p>
        The project is a <strong>Testnet prototype</strong> with fictional demonstration data. It is
        not a bank, a custodian, a legal-compliance tool or a production treasury system.
      </p>

      <H2 id="users">Who uses Amana</H2>
      <DataTable
        headers={["Role", "What they do", "How they sign"]}
        rows={[
          ["Fund administrator", "Creates structured requests and cancels pending ones; any address may deposit into the fund", "Wallet of the configured admin address"],
          ["Designated signatories", "Review requests and approve from their own wallet; the contract records who approved", "Each signatory's own wallet"],
          ["Recipient / provider", "Receives the exact approved amount in the request's asset; needs a trustline for that asset", "No wallet action in Amana; settles to their Stellar account"],
          ["Public reader, donor or auditor", "Reads balances, requests, approvals and payment hashes at /verify; exports activity as CSV", "No wallet or login required"],
        ]}
      />

      <H2 id="capabilities">Core functionality</H2>
      <ul>
        <li>
          <strong>One fund, multiple approved stablecoins.</strong> USDC and EURC live in one
          contract with independent balances, reservations and totals.
        </li>
        <li>
          <strong>Rule-enforced disbursements.</strong> Requests reserve the amount in the selected
          asset; the threshold releases it.
        </li>
        <li>
          <strong>Wallet-based approvals.</strong> Signing happens in the user&rsquo;s own Stellar
          wallet; the app never sees a secret key.
        </li>
        <li>
          <strong>Atomic settlement.</strong> A failed token transfer reverts the whole invocation;
          a request is never marked paid without the transfer succeeding.
        </li>
        <li>
          <strong>Public audit trail.</strong> Contract state and events rebuild the activity list;
          every row links to a transaction hash on Stellar Expert.
        </li>
        <li>
          <strong>Read-only verification.</strong> A wallet-free page shows per-asset balances,
          invariants and payment references.
        </li>
      </ul>

      <H2 id="different">What is different</H2>
      <p>
        Amana is not a wallet, exchange, DEX or portfolio product. It does not convert currencies,
        pool prices or display a combined fiat total. Each approved asset is accounted for
        separately, and the same programme logic runs across them. The contract refuses payments
        that break the rule before any money moves, and the refusal path is exercised against the
        live Testnet contract in the recorded run.
      </p>

      <H2 id="assets">Supported settlement assets</H2>
      <DataTable
        headers={["Asset", "Issuer", "Stellar Asset Contract", "Decimals", "In Amana"]}
        rows={[
          [
            <span className="inline-flex items-center gap-2"><AssetLogo code="USDC" className="h-4 w-4" /> USDC (USD Coin) · Testnet</span>,
            <Code>GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5</Code>,
            <Code>CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA</Code>,
            "7",
            "Approved at initialisation",
          ],
          [
            <span className="inline-flex items-center gap-2"><AssetLogo code="EURC" className="h-4 w-4" /> EURC (Euro Coin) · Testnet</span>,
            <Code>GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO</Code>,
            <Code>CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ</Code>,
            "7",
            "Approved at initialisation",
          ],
        ]}
        caption="Symbol, name and decimals were read from each SAC on-chain and are re-checked by npm run e2e:verify."
      />
      <p>
        Both assets are issuer-controlled. On Testnet, USDC has revocable authorisation; EURC has no
        revocable flag or clawback enabled. See <Link to="/docs/multi-asset">Multi-stablecoin settlement</Link>{" "}
        for issuer notes and <Link to="/docs/status">What works today</Link> for limitations.
      </p>

      <H2 id="status">Current Testnet status</H2>
      <KeyFacts
        items={[
          { k: "Contract", v: <Code>CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3</Code> },
          { k: "Wasm sha256", v: <Code>3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205</Code> },
          { k: "USDC in fund", v: "400.00 balance · 600.00 deposited · 200.00 disbursed (1 payment)" },
          { k: "EURC in fund", v: "5.20 balance · 10.40 deposited · 5.20 disbursed (2 payments)" },
          { k: "Policy", v: "1 admin · 3 signatories · threshold 2 · fund id MBCF-DEMO-001" },
          { k: "Tests", v: "23 Rust unit tests · 2 Wasm integration tests · build + strict TypeScript pass" },
        ]}
      />
      <Callout kind="note" title="About the EURC amount">
        <p>
          Circle&rsquo;s Testnet faucet dispenses 20 EURC per claim. A 20 EURC claim was swept to the
          administrator and 10 EURC deposited, funding a 5 EURC payout (request #3). Before the claim
          arrived the faucet was in an outage, so a 0.4 EURC pilot tranche was bought with 50 USDC on
          the Stellar DEX and paid as 0.2 EURC (request #2). The demo therefore pays 5.2 EURC in
          total, not the brief&rsquo;s example of 150. No fake EURC or EURC-like token was used.
        </p>
      </Callout>

      <H2 id="next">Where this leads</H2>
      <p>
        The next page explains the problem in detail: <Link to="/docs/why">Why Amana exists</Link>.
      </p>
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION B — Why Amana exists                                               */
/* -------------------------------------------------------------------------- */
const why = docBySlug("why")!;

export function DocsWhyPage() {
  return (
    <DocsShell meta={why}>
      <Lead>
        A financial decision should not end at a meeting. A recorded approval is a memory of intent;
        an enforced approval is a rule that decides whether money moves.
      </Lead>

      <H2 id="meeting">The meeting is not the payment</H2>
      <p>
        Community fund administration follows a familiar sequence of work. Each step usually lives
        in a different place — a bank account, a spreadsheet, minutes, a messaging group and a
        payment instruction.
      </p>
      <ol>
        <li>Contributions are received into the fund.</li>
        <li>Allocations are agreed for categories of work.</li>
        <li>Projects and providers request expenditure.</li>
        <li>Decisions are documented in a meeting or resolution.</li>
        <li>Financial authorisations are collected from designated people.</li>
        <li>Payments are executed by whoever holds the account.</li>
        <li>Activity is reported afterwards, often by the same person who executed it.</li>
      </ol>
      <p>
        None of these steps is wrong. The difficulty is that the rule agreed at step 5 — who must
        approve, and how many of them — is usually enforced by <em>care</em>, not by the system that
        moves the money.
      </p>

      <H2 id="recorded-vs-enforced">Recorded is not enforced</H2>
      <p>
        A minute that says &ldquo;approved by the committee&rdquo; records an approval. It does not
        stop a payment when the required signatures are missing. A payment instruction that only one
        person can authorise turns a multi-signature rule into a trust assumption. In a
        spreadsheet, a status column saying &ldquo;approved&rdquo; can be edited by anyone with the
        file.
      </p>
      <p>
        There is a second, quieter problem: <strong>reporting is produced by the party being
        checked</strong>. Even an honest report is harder to trust than a record the recipient,
        donor or auditor can verify directly.
      </p>

      <H2 id="gap">The gap Amana closes</H2>
      <DataTable
        headers={["Question", "Conventional record keeping", "Amana on Stellar"]}
        rows={[
          ["Are the required approvals present?", "Read from minutes or a status column", "Checked by the contract at execution; below threshold it refuses (ThresholdNotMet)"],
          ["Was the payment the approved one?", "Compare the invoice with the statement", "Recipient, amount, asset and reference are stored on-chain and cannot be edited after creation"],
          ["Who authorised it?", "Names in minutes, signatures on paper", "Signatory addresses recorded per request by approve_disbursement; verifiable on-chain"],
          ["Can one currency hide another?", "Single balance reported in a base currency", "USDC and EURC have independent balances and reservations; no conversion or netting exists"],
          ["How does a donor or auditor check?", "Ask the administrator for records", "Read contract state at /verify or call Stellar RPC directly; every payment has a public hash"],
        ]}
      />
      <p>
        Amana is the application connecting these processes. The contract holds the funds and applies
        the rule. The interface lets the committee work with structured requests and approvals. The
        public record lets anyone check the result.
      </p>

      <H2 id="no-claims">What Amana does not allege</H2>
      <p>
        Amana makes no allegation about community fund administrators or existing systems. Most fund
        staff act in good faith. The product exists because good faith is not the same as a
        verifiable control, and because manual reconciliation is costly even when everyone is
        honest. Amana does not claim to prevent fraud by insiders who control the threshold, nor to
        validate whether a payment is lawful, wise or properly documented outside the contract.
      </p>

      <Callout kind="note" title="The honest boundary">
        <p>
          Amana moves the trust question from &ldquo;do you believe the report?&rdquo; to &ldquo;does
          the rule hold, and does the ledger show the payment?&rdquo; The second question can be
          answered by anyone, without asking the administrator.
        </p>
      </Callout>

      <H2 id="next">Where this leads</H2>
      <p>
        See the mechanism directly in <Link to="/docs/payment-flow">How a payment flows</Link>, or
        the authorisation model in <Link to="/docs/authorization">How authorization works</Link>.
      </p>
    </DocsShell>
  );
}
