import { Link } from "react-router-dom";
import { DocsShell } from "../DocsLayout";
import { docBySlug } from "../nav";
import {
  AuthorizationFlowDiagram,
  LifecycleDiagram,
  MultiAssetDiagram,
} from "../../components/docs/diagrams";
import { Callout, Code, DataTable, H2, H3, KeyFacts, Lead } from "../../components/docs/ui";
import { AssetLogo } from "../../components/ui/AssetLogo";

/* -------------------------------------------------------------------------- */
/* SECTION C — How a payment flows                                            */
/* -------------------------------------------------------------------------- */
const flow = docBySlug("payment-flow")!;

export function DocsPaymentFlowPage() {
  return (
    <DocsShell meta={flow}>
      <Lead>
        One disbursement involves two contracts — the fund contract and the asset&apos;s Stellar
        Asset Contract — plus the administrator, designated signatories and recipient. Here is
        exactly what each stage does, what it writes on-chain, and where it can be refused.
      </Lead>

      <H2 id="flow-diagram">The flow at a glance</H2>
      <div className="not-prose mt-6">
        <LifecycleDiagram />
      </div>
      <p>
        The diagram above shows contract state. A <strong>Draft</strong> exists only in the browser
        and reserves nothing. Everything from <strong>Pending</strong> onward is contract state on
        Stellar Testnet.
      </p>

      <H2 id="stages">The eight stages</H2>
      <ol>
        <li>
          <strong>An administrator creates a disbursement request.</strong> The admin wallet signs{" "}
          <Code>create_disbursement(creator, asset, recipient, amount, category, purpose, resolution_ref)</Code>.
          Only the configured admin address is accepted.
        </li>
        <li>
          <strong>The selected stablecoin and amount are recorded.</strong> The contract checks that{" "}
          <Code>asset</Code> is on the allowlist, that the amount is positive, the recipient is not
          the contract, the strings are within bounds and no identical pending request exists.
        </li>
        <li>
          <strong>The request is validated against available funds.</strong> The contract reads{" "}
          <Code>balance(asset)</Code> from the asset&apos;s SAC and requires{" "}
          <Code>amount ≤ balance(asset) − reserved(asset)</Code>. The amount is then reserved in
          that asset only, and request ID <Code>n</Code> is stored with status <Code>Pending</Code>.
        </li>
        <li>
          <strong>Designated signatories approve.</strong> Each signatory signs{" "}
          <Code>approve_disbursement(signer, request_id)</Code> from their own wallet. The contract
          checks the signatory registry, rejects duplicates and increments the approval count.
        </li>
        <li>
          <strong>The approval threshold is satisfied.</strong> In the demonstration fund the
          threshold is 2 of 3. Approvals beyond the threshold are allowed. No state changes from
          &ldquo;Ready&rdquo; to &ldquo;Paid&rdquo; until execution.
        </li>
        <li>
          <strong>Soroban authorises the transfer.</strong> Anyone may call{" "}
          <Code>execute_disbursement(request_id)</Code>. The contract requires status{" "}
          <Code>Pending</Code>, <Code>approvals ≥ threshold</Code>, the asset still allowlisted and
          the contract balance at least the amount.
        </li>
        <li>
          <strong>The token contract executes settlement.</strong> The contract updates state
          (status <Code>Paid</Code>, executed timestamp, reserved down, total paid up), clears the
          duplicate guard, then calls <Code>transfer(contract → recipient, amount)</Code> on the
          request&apos;s own SAC.
        </li>
        <li>
          <strong>The transaction can be independently verified.</strong> The payment emits a{" "}
          <Code>disbursement_paid</Code> event; the transaction hash, contract state and balances
          are public. <Link to="/docs/verify-payment">How anyone can verify a payment</Link> shows
          the checklist.
        </li>
      </ol>

      <H2 id="what-changes">What changes on-chain</H2>
      <DataTable
        headers={["Stage", "Contract function", "State written", "Event"]}
        rows={[
          ["1–3", <Code>create_disbursement</Code>, "Disbursement(n) Pending · Reserved(asset) += amount · dedupe key set", <Code>disbursement_created</Code>],
          ["4–5", <Code>approve_disbursement</Code>, "Approved(n, signer) = true · approvals += 1", <Code>disbursement_approved</Code>],
          ["6–7", <Code>execute_disbursement</Code>, "Status Paid · Reserved(asset) −= amount · TotalPaid(asset) += amount · dedupe key cleared · SAC transfer", <Code>disbursement_paid</Code>],
          ["Cancel", <Code>cancel_disbursement</Code>, "Status Cancelled · Reserved(asset) −= amount · dedupe key cleared", <Code>disbursement_cancelled</Code>],
        ]}
        caption="Amounts are integer base units (i128) of the asset's SAC. USDC and EURC both use 7 decimals: 1.00 = 10,000,000 base units."
      />

      <H2 id="failure">When a step fails</H2>
      <H3 id="below-threshold">Execution below the threshold</H3>
      <p>
        The call fails simulation with <Code>ThresholdNotMet</Code>. Nothing is submitted, the
        request stays <Code>Pending</Code>, and the reserved amount stays reserved. The demo run
        records this attempt explicitly.
      </p>
      <H3 id="transfer-fails">The transfer cannot complete</H3>
      <p>
        If the recipient has no trustline for that asset, is deauthorised, or the contract balance
        is short, the SAC transfer fails and the whole invocation reverts. No state is persisted, no
        event is emitted, the request stays <Code>Pending</Code>, and the other asset is untouched.
      </p>
      <H3 id="replay">A second execution attempt</H3>
      <p>
        Once paid, the status is terminal. A replay fails with <Code>NotPending</Code>. Cancelled
        requests behave the same way.
      </p>

      <Callout kind="boundary" title="Atomicity">
        <p>
          State updates and the token transfer happen in the same contract invocation. Either the
          payment is recorded and the tokens move, or neither happens.
        </p>
      </Callout>

      <H2 id="live-proof">See it on Testnet</H2>
      <p>
        The recorded run paid a 200 USDC request and EURC requests (0.2 EURC pilot and 5 EURC main
        tranche) through this exact flow.
        Inspect the evidence on the <Link to="/verify">public verification page</Link>, or read the
        per-stage hashes in <Link to="/docs/verify-payment">Verify a payment</Link>.
      </p>
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION D — How authorization works                                        */
/* -------------------------------------------------------------------------- */
const auth = docBySlug("authorization")!;

export function DocsAuthorizationPage() {
  return (
    <DocsShell meta={auth}>
      <Lead>
        Approval is more than a status. In Amana, an approval is a signed transaction from a
        designated address, recorded against one immutable request and counted by the contract.
      </Lead>

      <H2 id="model">The authorization model</H2>
      <KeyFacts
        items={[
          { k: "Administrator", v: "1 address, fixed at initialisation. Creates and cancels requests." },
          { k: "Designated signatories", v: "3 addresses in the demo, fixed at initialisation. Approve or decline to approve." },
          { k: "Threshold", v: "2 approvals required for execution in the demo." },
          { k: "Execution", v: "Permissionless once the threshold is met. The executor cannot change asset, recipient or amount." },
        ]}
      />
      <p>
        Creating, approving, cancelling and depositing each require that address&apos;s own wallet
        signature through Soroban&apos;s <Code>require_auth</Code>. Execution is the exception:
        once the threshold is met, any caller may submit it. The browser app builds the
        transaction; the wallet shows it and signs an authorization entry. No server holds a
        signing key.
      </p>

      <H2 id="two-of-three">A 2-of-3 approval, step by step</H2>
      <div className="not-prose mt-6">
        <AuthorizationFlowDiagram />
      </div>
      <p>
        Both diagrams reflect the live request #1 (USDC) and request #2 (EURC) on Testnet:
      </p>
      <DataTable
        headers={["Moment", "Approvals", "What the contract allows", "Recorded on Testnet"]}
        rows={[
          ["Request created", "0 of 2", "Nothing can execute. Amount is reserved in the request's asset.", "Request #1 (200 USDC), #2 (0.2 EURC pilot) and #3 (5 EURC) created"],
          ["After Signatory A", "1 of 2", "Execution refused: ThresholdNotMet. No state change.", "Approve hash recorded; execution attempt refused in the demo run"],
          ["After Signatory B", "2 of 2", "execute_disbursement succeeds; SAC transfer to the stored recipient.", "Payment executed; recipient credited; contract balance reduced in that asset only"],
        ]}
      />

      <H2 id="prevented">What the contract prevents</H2>
      <ul>
        <li>
          <strong>Unauthorised request creation:</strong> a non-admin caller fails with{" "}
          <Code>Unauthorized</Code>.
        </li>
        <li>
          <strong>Non-signatory or duplicate approvals:</strong> an address outside the registry
          fails with <Code>Unauthorized</Code>; a second approval from the same signer fails with{" "}
          <Code>AlreadyApproved</Code>.
        </li>
        <li>
          <strong>Early execution:</strong> below the threshold (including zero approvals),{" "}
          <Code>ThresholdNotMet</Code>; after payment or cancellation, <Code>NotPending</Code>{" "}
          covers replay.
        </li>
        <li>
          <strong>Changing the deal after approval:</strong> no function edits the asset, recipient,
          amount, category, purpose or reference; approvals apply only to the stored fields.
        </li>
        <li>
          <strong>Overspending:</strong> creation beyond <Code>available</Code> fails with{" "}
          <Code>InsufficientAvailable</Code>; execution re-checks the balance.
        </li>
        <li>
          <strong>Silent asset swap:</strong> the asset is an immutable field of the request; a USDC
          request can only be paid through the USDC SAC.
        </li>
      </ul>

      <H2 id="cannot-prove">What a contract cannot prove</H2>
      <p>A wallet signature proves control of an account. It does not prove that:</p>
      <ul>
        <li>the signer is lawfully a member of the committee under local rules;</li>
        <li>a meeting took place, or that the resolution reference is genuine;</li>
        <li>the recipient is a real supplier or that the price is fair;</li>
        <li>the payment complies with tax, procurement, sanctions or charity law;</li>
        <li>all relevant people were consulted, or that dissent was recorded.</li>
      </ul>
      <p>
        Those questions remain with the organisation. Amana&apos;s job is to make the configured
        rule verifiable, not to replace human governance or legal advice.
      </p>

      <H2 id="immutability">Request immutability</H2>
      <p>
        Request creation is the only place financial fields are written. There is no edit function.
        If the committee needs to change a request, they cancel it (admin only, while pending) and
        create a new one, which leaves a visible record of the change. Cancellation returns the
        reserved amount to the pool; it never moves money.
      </p>

      <Callout kind="note" title="Fixed policy">
        <p>
          The signatory list, threshold and asset allowlist are fixed at <Code>initialize</Code>.
          Rotating a signer or adding an asset requires deploying and initialising a new fund, which
          is an honest limitation of this Testnet prototype.
        </p>
      </Callout>

      <H2 id="live-proof">See it on Testnet</H2>
      <p>
        <Link to="/docs/verify-payment">Verify a payment</Link> lists the live approval hashes for
        requests #1 and #2; <Link to="/docs/payment-flow">How a payment flows</Link> shows the state
        transitions behind them.
      </p>
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION E — Multi-stablecoin settlement                                    */
/* -------------------------------------------------------------------------- */
const multi = docBySlug("multi-asset")!;

export function DocsMultiAssetPage() {
  return (
    <DocsShell meta={multi}>
      <Lead>
        One fund. Multiple currencies. Amana holds approved stablecoins in a single governed fund
        while keeping each currency&apos;s accounting completely separate.
      </Lead>

      <H2 id="why-multiple">Why more than one stablecoin</H2>
      <p>
        Community programmes do not always receive and spend money in one currency. A donor may
        contribute USDC, a provider may invoice in EURC, and the committee needs one set of rules
        for both rather than separate spreadsheets and separate treasuries. Amana lets both assets
        live under the same mandate, signatories and public record — without pretending they are
        interchangeable.
      </p>

      <H2 id="accounts">Two asset lanes, one fund</H2>
      <div className="not-prose mt-6">
        <MultiAssetDiagram />
      </div>
      <p>
        The contract stores a separate ledger per asset: <Code>TotalDeposited(asset)</Code>,{" "}
        <Code>TotalPaid(asset)</Code> and <Code>Reserved(asset)</Code>. The live token balance is
        read from the asset&apos;s SAC. For each approved asset the invariant is:
      </p>
      <p>
        <Code>balance(asset) ≥ reserved(asset)</Code> and{" "}
        <Code>available(asset) = balance(asset) − reserved(asset)</Code>. Request records carry an
        immutable <Code>asset</Code> field. Views such as <Code>get_asset_stats(asset)</Code> and{" "}
        <Code>get_stats()</Code> return one entry per asset and never a combined figure.
      </p>

      <H2 id="registry">The asset registry</H2>
      <p>
        At <Code>initialize</Code>, the administrator supplies a list of approved asset addresses.
        The contract requires 1–4 entries with no duplicates, probes each one through its{" "}
        <Code>decimals()</Code> function, and records it in an <Code>AllowedAsset(address)</Code>{" "}
        map. The list can never change afterwards.
      </p>
      <ul>
        <li>
          <strong>Keyed by SAC address, never by asset code.</strong> Anyone can create a token
          called &ldquo;USDC&rdquo; on Stellar. Amana authorises by contract address, so a lookalike
          code cannot enter the fund.
        </li>
        <li>
          <strong>Immutable.</strong> There is no admin function to add, disable or swap an asset.
          An asset with outstanding balance or reservations can never be silently removed.
        </li>
        <li>
          <strong>Verified metadata.</strong> Codes and decimals are display metadata read from
          each SAC on-chain and recorded in the deployment manifest.
        </li>
      </ul>

      <H2 id="sacs">Stellar Asset Contracts</H2>
      <p>
        Each approved asset is a classic Stellar asset wrapped by its Stellar Asset Contract — the
        canonical SEP-41 token contract for that asset on Stellar. Stellar does not create a new
        token for Amana; the fund simply calls the existing USDC or EURC SAC:
      </p>
      <DataTable
        headers={["Asset lane", "Issuer", "SAC", "On-chain probe"]}
        rows={[
          [
            <span className="inline-flex items-center gap-2"><AssetLogo code="USDC" className="h-4 w-4" /> USDC · USD Coin</span>,
            <Code>GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5</Code>,
            <Code>CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA</Code>,
            "symbol = USDC · decimals = 7",
          ],
          [
            <span className="inline-flex items-center gap-2"><AssetLogo code="EURC" className="h-4 w-4" /> EURC · Euro Coin</span>,
            <Code>GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO</Code>,
            <Code>CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ</Code>,
            "symbol = EURC · decimals = 7",
          ],
        ]}
        caption="Probed with Stellar CLI and re-checked by npm run e2e:verify against the deployed contract."
      />

      <H2 id="no-cross">Why an EURC payment cannot consume a USDC balance</H2>
      <p>
        Four rules work together:
      </p>
      <ol>
        <li>
          <strong>Creation checks the request&apos;s own asset.</strong>{" "}
          <Code>create_disbursement</Code> compares the amount only with{" "}
          <Code>balance(asset) − reserved(asset)</Code>. With 5.2 EURC available and 400 USDC in
          the fund, a 6.2 EURC request is refused with <Code>InsufficientAvailable</Code> (the pilot
          round recorded the same refusal at 1.2 EURC vs 0.2 available).
        </li>
        <li>
          <strong>Reservations are per asset.</strong> An EURC request raises only{" "}
          <Code>Reserved(EURC_SAC)</Code>. The USDC available figure does not move.
        </li>
        <li>
          <strong>Execution pays from the request&apos;s own SAC.</strong> The transfer is made
          through <Code>record.asset</Code>; there is no code path that pays another token.
        </li>
        <li>
          <strong>Smaller asset lanes are visible, not hidden.</strong> The interface shows every
          asset separately, including the live 5.20 EURC balance next to 400.00 USDC.
        </li>
      </ol>

      <H2 id="shared-rule">One authorization framework</H2>
      <p>
        The admin, signatories, threshold and approval functions are fund-wide. A signatory approves
        a request in whichever approved asset it is denominated in, using the same rule: 2 of 3 in
        the demonstration fund. The event trail keeps the asset visible on every deposit, request
        and payment.
      </p>

      <H2 id="conversion">No conversion or combined totals</H2>
      <Callout kind="warn" title="No FX or netting">
        <p>
          Amana does not swap USDC for EURC, route through a DEX, read an oracle or display a
          combined fiat total. There is no exchange rate anywhere in the contract or interface.
          Each amount is always displayed with its asset code. The setup script&apos;s one-time DEX
          purchase of EURC was a manual funding step for the demo, not a product feature.
        </p>
      </Callout>

      <H2 id="supported">Supported and not supported</H2>
      <DataTable
        headers={["Asset", "Status", "Notes"]}
        rows={[
          [<span className="inline-flex items-center gap-2"><AssetLogo code="USDC" className="h-4 w-4" /> USDC (Circle Testnet)</span>, "Supported — approved at initialisation", "Issuer auth is revocable on Testnet; issuer can freeze/deauthorise a holder"],
          [<span className="inline-flex items-center gap-2"><AssetLogo code="EURC" className="h-4 w-4" /> EURC (Circle Testnet)</span>, "Supported — approved at initialisation", "Fallback issuer authorisation policy; no clawback flag enabled"],
          ["Any other stablecoin", "Not approved in this deployment", "Would require a new fund deployment with a new allowlist; the prototype allows up to 4 assets per fund"],
          ["Automatic currency conversion", "Not implemented", "Out of scope by design"],
        ]}
      />

      <Callout kind="boundary" title="Issuer risk">
        <p>
          Both assets are issuer-controlled. Amana does not guarantee redeemability, a peg, or that
          an issuer will not freeze or deauthorise an address. This is a property of the assets,
          not of Amana&apos;s accounting.
        </p>
      </Callout>

      <H2 id="live-proof">See it on Testnet</H2>
      <p>
        The <Link to="/verify">public record</Link> shows both asset lanes, their separate balances
        and invariants, and the cross-asset refusal result. The contract design is summarised in{" "}
        <Link to="/docs/developers">For developers</Link>.
      </p>
    </DocsShell>
  );
}
