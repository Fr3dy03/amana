import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { DocsShell } from "../DocsLayout";
import { docBySlug } from "../nav";
import { SystemArchitectureDiagram } from "../../components/docs/diagrams";
import {
  Callout,
  Code,
  CodeBlock,
  DataTable,
  H2,
  KeyFacts,
  Lead,
  Step,
  StepList,
} from "../../components/docs/ui";

const CONTRACT = "CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3";
const ADMIN = "GDYRWIDBJAMPAJV6BB6CPUYKQJPIA7RZKABNH5H4DN2M6RLSVN7VAYAL";
const RECIPIENT = "GBKR6RP4P3R3Q3ZC5KUJVENY7XIK4OJQDV3HDFBFMNFS6FAG2BNOCOJL";

/* -------------------------------------------------------------------------- */
/* SECTION I — Try Amana on Testnet                                           */
/* -------------------------------------------------------------------------- */
const testnet = docBySlug("testnet")!;

export function DocsTestnetPage() {
  return (
    <DocsShell meta={testnet}>
      <Lead>
        The live demonstration fund is on Stellar Testnet. You can inspect everything without a
        wallet, or connect a Testnet wallet and run the full approval workflow on your own
        deployment.
      </Lead>

      <H2 id="before">Before you start</H2>
      <KeyFacts
        items={[
          { k: "Network", v: "Stellar Testnet (Test SDF Network ; September 2015)" },
          { k: "App", v: "Run locally with npm install && npm run dev (http://localhost:5173)" },
          { k: "Fund contract", v: <Code>{CONTRACT}</Code> },
          { k: "Fund id", v: "MBCF-DEMO-001 · threshold 2 of 3 · assets USDC and EURC" },
          { k: "Token value", v: "None. Testnet USDC and EURC have no monetary value." },
          { k: "Demo roles", v: "Admin and signatory keys are operator-held CLI keys, not published in the repository" },
        ]}
      />

      <Callout kind="boundary" title="What a visitor can do">
        <p>
          The live fund is operated with disposable keys that are not in the repository. As a
          visitor with any Testnet wallet you connect as an <strong>observer</strong>: you can read
          everything, check hashes and press execution attempts where the page offers it, but you
          cannot create or approve requests for the demo roles. To sign as admin or signatory,
          deploy your own fund with the scripts (step 5 below) and import your keys into a Stellar
          wallet.
        </p>
      </Callout>

      <H2 id="steps">The walkthrough</H2>
      <StepList>
        <Step n={1} title="Connect a supported wallet" result="The sidebar wallet panel shows your public address and your role (observer, admin or signatory).">
          <p>
            Open the <Link to="/dashboard">workspace</Link> and press <strong>Connect wallet</strong>.
            Supported wallets: Varial, xBull, Albedo, LOBSTR, Hana and Rabet (Stellar Wallets Kit
            v2). Approve the connection in the wallet.
          </p>
        </Step>
        <Step n={2} title="Select Stellar Testnet" result="The wallet shows the Testnet network and your Testnet address.">
          <p>
            In the wallet settings switch the network to <strong>Testnet</strong>. Amana only reads
            and builds transactions for Stellar Testnet.
          </p>
        </Step>
        <Step n={3} title="Obtain Testnet XLM" result="Your account exists on Testnet and can pay transaction fees.">
          <p>
            Fund the account with a Testnet friendbot (for example{" "}
            <a href="https://lab.stellar.org/account/fund" target="_blank" rel="noreferrer">
              Stellar Lab account funding <ExternalLink className="inline h-3 w-3" aria-hidden="true" />
            </a>
            ). Testnet XLM is free and covers fees only.
          </p>
        </Step>
        <Step n={4} title="Obtain approved Testnet USDC and EURC" result="Your wallet shows USDC and EURC trustlines with a non-zero balance if you need them for your own deployment.">
          <p>
            Add trustlines for Circle Testnet USDC and EURC, then obtain the tokens. See{" "}
            <a href="#obtain-assets">Getting Testnet USDC and EURC</a> below. For simply inspecting
            the live fund you do not need either token.
          </p>
        </Step>
        <Step n={5} title="Open the demonstration fund" result="The dashboard reads the live fund: admin, signatories, threshold and the two approved assets.">
          <p>
            Open <Link to="/dashboard">/dashboard</Link> (or <Link to="/verify">/verify</Link> for
            the wallet-free view). To create your own fund for signing exercises, run the scripts in{" "}
            <Link to="/docs/developers">For developers</Link>: they deploy and initialise a fund
            with your admin and signatory keys.
          </p>
        </Step>
        <Step n={6} title="Review separate asset balances" result="USDC and EURC each show balance, reserved and available; no combined total appears.">
          <p>
            On the dashboard and the Fund page, confirm the two asset cards. The live demo currently
            holds <strong>400.00 USDC</strong> and <strong>5.20 EURC</strong>.
          </p>
        </Step>
        <Step n={7} title="Create a disbursement request" result="Request created; status Pending; the amount is reserved in the selected asset only.">
          <p>
            As the admin wallet, open <strong>New request</strong>, choose an approved asset, the
            recipient address, amount, category, purpose and resolution reference. The form checks
            the recipient&rsquo;s trustline as a courtesy; the contract is authoritative. The live
            demo already has request #1 (200 USDC), #2 (0.20 EURC pilot) and #3 (5 EURC).
          </p>
        </Step>
        <Step n={8} title="Inspect the selected asset" result="The request page shows the asset code, SAC address and issuer, and the amount with its asset code.">
          <p>
            Open the request. The asset is fixed at creation; it cannot be changed by any role
            afterwards.
          </p>
        </Step>
        <Step n={9} title="Approve using designated signatory wallets" result="Each approval is a separate transaction; the page shows 1 of 2 required approvals and the approver's address.">
          <p>
            Connect a designated signatory wallet, or your own deployment&rsquo;s signatory key, and
            press <strong>Approve request</strong>. Sign the transaction in the wallet. Repeat with a second
            signatory. The same signer cannot approve twice.
          </p>
        </Step>
        <Step n={10} title="Attempt an unauthorised execution" result="The contract refuses with ThresholdNotMet; nothing is submitted and no state changes.">
          <p>
            With only one approval, press <strong>Attempt execution (will be refused)</strong>. The
            request stays Pending and its reserved amount stays reserved.
          </p>
        </Step>
        <Step n={11} title="Complete the required approvals" result="Approval progress reaches 2 of 2; the request becomes ready to execute.">
          <p>
            Connect the second designated signatory and approve. A third signatory may still approve
            (up to 3 of 3), but the threshold is already met.
          </p>
        </Step>
        <Step n={12} title="Execute the payment" result="Status becomes Paid; the contract transfers the stored amount to the stored recipient through the asset's SAC.">
          <p>
            Press <strong>Execute payment</strong>. Any connected wallet may submit this call; the
            rule, not the caller, releases funds. A second attempt fails with NotPending.
          </p>
        </Step>
        <Step n={13} title="Inspect the transaction hash" result="The transaction appears on Stellar Expert with status SUCCESS.">
          <p>
            Copy the execution hash from the request page and open it on Stellar Expert Testnet. The
            request page also links creation and approval hashes.
          </p>
        </Step>
        <Step n={14} title="Verify the updated asset balance" result="The request's asset balance falls by exactly the amount; the other asset is unchanged; available = balance − reserved holds.">
          <p>
            Return to the dashboard or open <Link to="/verify">/verify</Link>. On Testnet, run{" "}
            <Code>npm run e2e:verify</Code> to re-check everything independently.
          </p>
        </Step>
      </StepList>

      <H2 id="obtain-assets">Getting Testnet USDC and EURC</H2>
      <DataTable
        headers={["Asset", "Ways to obtain on Testnet", "Status on 2026-12-29"]}
        rows={[
          [
            "USDC",
            "Circle public faucet (faucet.circle.com); or swap Testnet XLM → USDC on the Stellar DEX; scripts/setup-demo.mjs does this automatically for a new deployment.",
            "Working — the demo admin swapped 348 XLM for USDC on the SDEX, then deposited 600 USDC into the fund.",
          ],
          [
            "EURC",
            "Circle public faucet (20 EURC per claim; claim addresses are prepared by scripts/eurc-claims.mjs and swept to the admin by scripts/eurc-claims.mjs sweep or setup-demo.mjs). If no claim has arrived, setup-demo.mjs can fall back to a small SDEX purchase with USDC.",
            "Working — a 20 EURC faucet claim was swept to the admin and 10 EURC deposited; request #3 paid 5 EURC. An earlier 0.4 / 0.2 pilot ran during a faucet outage. No fake token was used.",
          ],
        ]}
      />
      <Callout kind="warn" title="Do not use lookalike tokens">
        <p>
          Amana authorises by SAC address. Any token using the code &ldquo;USDC&rdquo; or
          &ldquo;EURC&rdquo; from another issuer is not the approved asset and will fail with{" "}
          <Code>AssetNotApproved</Code> on deposit or request creation.
        </p>
      </Callout>

      <H2 id="roles">Which wallet can do what</H2>
      <DataTable
        headers={["Role", "Live demo address", "Can do"]}
        rows={[
          ["Admin", <Code>{ADMIN}</Code>, "Create and cancel requests; deposit into the fund (any address may deposit)"],
          ["Signatory A", <Code>GB35EQLRMVDKYMHSKR3I7BMYENEEIQZKSR5PXXGLMHICWH6SCB24HGZU</Code>, "Approve or decline requests once each"],
          ["Signatory B", <Code>GAD6O7YQQJXGBRNLRHKGGRPATKNO3PNJWR5G6NAXWAQEGAGDKLZ6MJU2</Code>, "Approve or decline requests once each"],
          ["Signatory C", <Code>GAHA5WJ5NESXG2XS7JJSZ2B7H6R7FCXPB3LPQWUWPDO2FUFSBWAEHMSF</Code>, "Approve or decline requests once each (not required for the 2-of-3 threshold)"],
          ["Recipient", <Code>{RECIPIENT}</Code>, "Receives paid requests; needs a trustline for the paid asset"],
        ]}
      />

      <H2 id="trouble">If something fails</H2>
      <DataTable
        headers={["Message", "Cause", "What to do"]}
        rows={[
          ["ThresholdNotMet", "Fewer approvals than the threshold", "Collect the remaining required approvals first"],
          ["NotPending", "Request already paid or cancelled, or no approvals yet", "Refresh; a terminal request cannot be executed again"],
          ["InsufficientAvailable", "Request exceeds that asset's available balance", "Use funds in the same asset; another asset cannot cover it"],
          ["AssetNotApproved", "Token is not on the immutable allowlist", "Use the verified Circle USDC/EURC SACs"],
          ["Unauthorized", "Connected wallet is not the admin or a designated signatory for this action", "Switch to the correct role wallet"],
          ["InsufficientBalance / simulation error at execute", "Recipient lacks a trustline for that asset, or is deauthorised", "Add the trustline or fix recipient authorisation; the request stays Pending"],
          ["Wallet connection fails", "Wallet is on the wrong network or the extension is locked", "Switch to Testnet, unlock the wallet, reload"],
        ]}
      />
      <p>
        The same failure modes are documented in the route-level troubleshooting notes and in{" "}
        <Code>docs/TROUBLESHOOTING.md</Code> in the repository.
      </p>
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION J — For developers                                                 */
/* -------------------------------------------------------------------------- */
const developers = docBySlug("developers")!;

export function DocsDevelopersPage() {
  return (
    <DocsShell meta={developers}>
      <Lead>
        Everything in this page comes from the repository at its current commit. Commands, versions
        and contract methods are the real ones used for the Testnet deployment.
      </Lead>

      <H2 id="repo">Repository overview</H2>
      <DataTable
        headers={["Path", "Contents"]}
        rows={[
          [<span className="whitespace-nowrap"><Code>contracts/amana_fund/</Code></span>, "Rust Soroban contract (src/lib.rs), unit tests (src/test.rs), Wasm integration tests (tests/wasm_integration.rs), Cargo.toml"],
          [<span className="whitespace-nowrap"><Code>packages/contract-client/</Code></span>, "Typed TypeScript client generated with stellar contract bindings typescript, plus parseEvent helper"],
          [<span className="whitespace-nowrap"><Code>apps/web/</Code></span>, "React single-page application: workspace pages, /verify, /docs, wallet service, RPC service, event decoder"],
          [<span className="whitespace-nowrap"><Code>scripts/</Code></span>, "Node scripts: deploy-testnet, setup-demo, demo-scenario, verify, sync-deployment, eurc-claims and shared helpers"],
          [<span className="whitespace-nowrap"><Code>deployments/testnet/</Code></span>, "Public deployment manifest (deployment.json) and recorded run (demo-run.json) — no secrets"],
          [<span className="whitespace-nowrap"><Code>docs/</Code></span>, "Engineering documentation (architecture, contract specification, security, QA, test results, limitations)"],
        ]}
      />

      <H2 id="architecture">Architecture</H2>
      <div className="not-prose mt-6">
        <SystemArchitectureDiagram />
      </div>
      <p>
        There is no backend and no database. The browser reads contract state through Stellar RPC,
        simulates calls before submission, sends signed transactions and decodes contract events
        into the activity trail. Horizon is used for classic account data (trustlines, balances,
        the setup-time DEX swap). Off-chain configuration in{" "}
        <Code>apps/web/src/config/fund.config.json</Code> is descriptive metadata only.
      </p>

      <H2 id="toolchain">Required toolchain and SDKs</H2>
      <DataTable
        headers={["Tool / package", "Version", "Used for"]}
        rows={[
          ["Node.js", ">= 22.12 (checked on 24.20.0)", "Workspaces, scripts, Vite"],
          ["Rust / Cargo", "1.98.1 (rustc)", "Contract and tests"],
          ["Stellar CLI", "30.0.1", "Contract build, deploy, bindings, invoke"],
          ["soroban-sdk (Rust)", "30.1.0", "Contract SDK, events, auth, testutils"],
          ["@stellar/stellar-sdk", "^17.5.0", "Horizon, RPC, transaction building in web and scripts"],
          ["@creit.tech/stellar-wallets-kit", "^2.8.0", "Browser wallet connection and signing"],
          ["react / react-dom", "^19.3.1", "Application"],
          ["react-router-dom", "^7.18.8", "Routes for workspace and /docs"],
          ["vite", "^8.4.6", "Dev server and production build"],
          ["typescript", "^7.1.2", "Strict type checking"],
          ["tailwindcss + @tailwindcss/vite", "^4.3.5", "Styling"],
          ["lucide-react", "^1.96.0", "Interface icons"],
        ]}
      />

      <H2 id="install">Install and run locally</H2>
      <CodeBlock
        filename="bash"
        lang="bash"
        code={`git clone <your-fork-or-repo> && cd stellarbest
npm install

# build the typed contract client, then start the web app
npm run dev            # http://localhost:5173

# production build + strict typecheck
npm run build
npm run typecheck`}
      />

      <H2 id="env">Configuration</H2>
      <DataTable
        headers={["Variable / file", "Purpose"]}
        rows={[
          [<Code>STELLAR_RPC_URL</Code>, "Optional override for scripts; default https://soroban-testnet.stellar.org"],
          [<Code>STELLAR_HORIZON_URL</Code>, "Optional override for scripts; default https://horizon-testnet.stellar.org"],
          [<Code>apps/web/src/config/deployment.json</Code>, "Mirrored copy of deployments/testnet/deployment.json (contract id, assets, demo data)"],
          [<Code>apps/web/src/config/demo-run.json</Code>, "Mirrored copy of the recorded scenario run"],
          [<Code>stellar keys</Code>, "Local CLI identities used by scripts (amana-admin, amana-s1..s3, amana-recipient). Keys are never committed."],
        ]}
      />
      <Callout kind="note" title="No secrets in the repo">
        <p>
          The deployment manifest contains public addresses and hashes only. Script identities live
          in the local Stellar CLI key store; faucet claim keys, when used, live in the git-ignored{" "}
          <Code>scripts/.state/</Code> folder.
        </p>
      </Callout>

      <H2 id="contract">Contract build and test</H2>
      <CodeBlock
        filename="bash"
        lang="bash"
        code={`npm run contract:build         # cd contracts/amana_fund && stellar contract build
npm run contract:test          # cargo test  -> 23 unit tests
npm run contract:test:wasm     # cargo test --features wasm-tests -> 2 Wasm tests
                               # (requires the built target/wasm32v1-none/release/amana_fund.wasm)

# regenerate the TypeScript client after changing the contract
stellar contract bindings typescript \\
  --contract-id CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3 \\
  --network testnet --output-dir packages/contract-client --overwrite
npm run build --workspace @amana/contract-client`}
      />
      <p>
        The 23 unit tests cover initialisation, the immutable allowlist, per-asset deposits,
        reservations, duplicate protection, cross-asset isolation, approvals, replay and
        unattributed balances. The 2 Wasm tests run the compiled artifact end-to-end.
      </p>

      <H2 id="deploy">Testnet deployment</H2>
      <CodeBlock
        filename="bash"
        lang="bash"
        code={`# 1. upload Wasm, deploy and initialise the fund with [USDC SAC, EURC SAC]
node scripts/deploy-testnet.mjs

# 2. trustlines for demo accounts, faucet-claim sweep / funding swaps, deposit 600 USDC and 10 EURC
node scripts/setup-demo.mjs

# 3. run the recorded scenario (USDC payout, EURC payout, cross-asset refusal)
node scripts/demo-scenario.mjs          # or: node scripts/demo-scenario.mjs --eurc-only

# 4. copy manifests into the web app, verify on-chain state, rebuild
npm run sync:deployment
npm run e2e:verify
npm run build`}
      />
      <p>
        The live deployment recorded in <Code>deployments/testnet/deployment.json</Code> is contract{" "}
        <Code>{CONTRACT}</Code> with Wasm sha256{" "}
        <Code>3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205</Code> (19,596 bytes).
      </p>

      <H2 id="methods">Contract interface</H2>
      <DataTable
        headers={["Function", "Auth", "What it does"]}
        rows={[
          [<Code>initialize(admin, assets, fund_id, signatories, threshold)</Code>, "admin", "One-time setup: validates 1–4 unique asset SACs (decimals probe), 1–10 unique signatories, 1 ≤ threshold ≤ signatories, fund id length; stores config and immutable allowlist; emits fund_initialized"],
          [<Code>deposit(asset, from, amount) → i128</Code>, "from", "Allowlisted asset only; SAC transfer from → contract; TotalDeposited(asset) += amount; emits deposit. Permissionless funding"],
          [<Code>create_disbursement(creator, asset, recipient, amount, category, purpose, resolution_ref) → u64</Code>, "creator = admin", "Validates asset, amount, recipient, strings, duplicate guard and available(asset); stores Pending request; Reserved(asset) += amount; emits disbursement_created"],
          [<Code>approve_disbursement(signer, request_id) → u32</Code>, "signer", "Signatory registry check, Pending check, duplicate check; records Approved(id, signer); approvals += 1; emits disbursement_approved"],
          [<Code>execute_disbursement(request_id) → Disbursement</Code>, "none (permissionless)", "Requires Pending, approvals ≥ threshold, allowlisted asset, balance ≥ amount; marks Paid; Reserved −= amount; TotalPaid += amount; SAC transfer contract → recipient; emits disbursement_paid"],
          [<Code>cancel_disbursement(caller, request_id)</Code>, "caller = admin", "Pending only; marks Cancelled; Reserved(asset) −= amount; clears duplicate guard; emits disbursement_cancelled"],
        ]}
        caption="Views (no auth, no state change): get_fund, get_assets, get_signatories, get_balance(asset), get_asset_stats(asset), get_stats, get_disbursement(id), list_disbursements(start_id, limit), has_approved(request_id, signer), get_approvals(request_id)."
      />

      <H2 id="authorization">Authorization rules</H2>
      <ul>
        <li>
          <Code>create_disbursement</Code> requires <Code>creator.require_auth()</Code> and that the
          creator equals the stored admin.
        </li>
        <li>
          <Code>approve_disbursement</Code> requires <Code>signer.require_auth()</Code> and{" "}
          <Code>Signatory(signer) == true</Code>.
        </li>
        <li>
          <Code>deposit</Code> requires the depositor&apos;s authorization; anyone may deposit.
        </li>
        <li>
          <Code>execute_disbursement</Code> has no caller authorization: the threshold is the
          permission, and the stored fields cannot be altered by the caller.
        </li>
        <li>
          <Code>cancel_disbursement</Code> requires the admin&apos;s authorization; otherwise{" "}
          <Code>CancellationNotAllowed</Code>.
        </li>
      </ul>

      <H2 id="events">Events</H2>
      <p>
        Events use <Code>#[contractevent]</Code>: topic 0 is the snake_case event name, followed by{" "}
        <Code>#[topic]</Code> fields; the remaining fields form a data map.
      </p>
      <DataTable
        headers={["Event", "Topics", "Data"]}
        rows={[
          [<Code>fund_initialized</Code>, "admin", "threshold, fund_id, assets"],
          [<Code>deposit</Code>, "asset, from", "amount, total_deposited"],
          [<Code>disbursement_created</Code>, "id, asset, category", "creator, recipient, amount, purpose, resolution_ref"],
          [<Code>disbursement_approved</Code>, "id, signer", "approvals, threshold"],
          [<Code>disbursement_paid</Code>, "id, recipient", "asset, amount, executed_at"],
          [<Code>disbursement_cancelled</Code>, "id, caller", "asset, amount"],
        ]}
      />
      <p>
        The web app decodes these with <Code>scValToNative</Code> in{" "}
        <Code>apps/web/src/services/events.ts</Code> (with a <Code>parseEvent</Code> helper added to
        the generated client). Event history depends on RPC retention; contract state is permanent.
      </p>

      <H2 id="errors">Errors</H2>
      <DataTable
        headers={["Code", "Name", "Raised when"]}
        rows={[
          ["1", "AlreadyInitialized", "initialize on an initialized contract"],
          ["2", "NotInitialized", "Any call before initialize"],
          ["3", "InvalidThreshold", "threshold == 0 or above signatory count"],
          ["4", "InvalidSignatories", "Empty list, more than 10 entries, or duplicate address"],
          ["5", "InvalidAmount", "amount ≤ 0"],
          ["6", "InvalidRecipient", "recipient is the contract address"],
          ["7", "InvalidInput", "Empty or over-length string (fund_id ≤ 64, purpose ≤ 200, resolution_ref ≤ 64), or an internal counter overflow"],
          ["8", "InsufficientAvailable", "Request exceeds balance(asset) − reserved(asset)"],
          ["9", "Unauthorized", "Caller is not the required admin or signatory"],
          ["10", "RequestNotFound", "Unknown disbursement id"],
          ["11", "NotPending", "Action requires a Pending request"],
          ["12", "AlreadyApproved", "Signer approves the same request twice"],
          ["13", "ThresholdNotMet", "execute before approvals ≥ threshold"],
          ["14", "DuplicateRequest", "Identical (asset, recipient, amount, resolution_ref) already pending"],
          ["15", "InsufficientBalance", "Asset balance below amount at execution"],
          ["16", "CancellationNotAllowed", "Caller is not the admin"],
          ["17", "InvalidToken", "Asset address fails the decimals() probe at initialize"],
          ["18", "InvalidAssets", "Asset list empty, more than 4 entries, or duplicate SAC address"],
          ["19", "AssetNotApproved", "Asset SAC is not on the fund allowlist"],
        ]}
        dense
      />

      <H2 id="integration">Integration example</H2>
      <p>
        Use the generated client from <Code>@amana/contract-client</Code> with a Node signer (the
        same pattern as <Code>scripts/lib/common.mjs</Code>) or with a browser wallet:
      </p>
      <CodeBlock
        filename="create-request.mjs"
        lang="ts"
        code={`import { Client } from "@amana/contract-client";
import { Keypair, Networks } from "@stellar/stellar-sdk";
import { basicNodeSigner } from "@stellar/stellar-sdk/contract";

const admin = Keypair.fromSecret(process.env.ADMIN_SECRET);
const USDC_SAC = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

const client = new Client({
  contractId: "CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: Networks.TESTNET,
  publicKey: admin.publicKey(),
  ...basicNodeSigner(admin, Networks.TESTNET),
});

// Read-only views (simulation, no signature)
const stats = await client.get_stats();               // one entry per approved asset
const fund = await client.get_fund();                 // assets, admin, threshold

// Create a 200.00 USDC request (7 decimals -> base units)
const tx = await client.create_disbursement({
  creator: admin.publicKey(),
  asset: USDC_SAC,
  recipient: "GBKR6RP4P3R3Q3ZC5KUJVENY7XIK4OJQDV3HDFBFMNFS6FAG2BNOCOJL",
  amount: 200n * 10_000_000n,
  category: 0,                       // 0 = Water
  purpose: "Borehole Pump Repair",
  resolution_ref: "MBCF-RES-001",
});
const sent = await tx.signAndSend();  // simulate -> sign -> submit -> poll
console.log(sent.result.unwrap());    // new request id (bigint)`}
      />
      <p>
        Always work with base units in <Code>bigint</Code>/<Code>i128</Code>; never use floating
        point for money. Asset decimals are verified on-chain at initialisation and by{" "}
        <Code>npm run e2e:verify</Code>.
      </p>

      <H2 id="next">Next</H2>
      <p>
        Read <Link to="/docs/status">What works today</Link> for verified versus unverified
        behaviour and known limitations.
      </p>
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION K — What works today                                               */
/* -------------------------------------------------------------------------- */
const status = docBySlug("status")!;

export function DocsStatusPage() {
  return (
    <DocsShell meta={status}>
      <Lead>
        An honest inventory of the Testnet prototype: what was actually executed on Stellar
        Testnet, what is implemented but not exercised end-to-end in a browser wallet, what is
        display-only, what is planned, and the limitations that remain.
      </Lead>

      <H2 id="verified">Implemented and verified</H2>
      <p>Tested on the live Stellar Testnet deployment on 29 December 2026:</p>
      <DataTable
        headers={["Capability", "Evidence"]}
        rows={[
          ["Multi-asset contract deployment and initialisation", "Contract CB34AHUQ…YW3, Wasm sha256 3c06be88…e205; allowlist = [USDC SAC, EURC SAC]; 2-of-3 policy; manifest + e2e:verify"],
          ["USDC deposit and payout", "600.00 USDC deposited; request #1 (200.00 USDC) created, refused at 1 approval (ThresholdNotMet), approved twice, executed; recipient +200.00 USDC; contract 400.00 USDC"],
          ["EURC deposit and payout (scaled to Circle's faucet)", "Faucet claim of 20 EURC swept to admin, 10 EURC deposited, request #3 (5 EURC) paid after two approvals, recipient +5 EURC; contract 5.2 EURC; USDC unchanged. Earlier pilot: 50 USDC → 0.4634750 EURC SDEX swap, 0.40 EURC deposited, request #2 (0.20 EURC) paid"],
          ["Cross-asset protection on Testnet", "6.2 EURC request refused with InsufficientAvailable while 5.2 EURC was available and 400 USDC sat in the contract (same refusal at 1.2 EURC vs 0.2 during the pilot); balances unchanged"],
          ["Per-asset invariants", "e2e:verify confirms live SAC balance == contract balance, available == balance − reserved, reserved == Σ pending, paid == Σ paid for both assets"],
          ["Every recorded transaction hash", "Re-fetched from Stellar RPC with status SUCCESS (deposits, swaps, allowlist tests, approvals, executions, trustlines)"],
          ["Contract tests", "23 Rust unit tests and 2 Wasm integration tests pass, including cross-asset isolation, replay and atomic revert cases"],
          ["Application", "Strict TypeScript checks and the production build pass; the main routes were rendered in a headless browser against live Testnet RPC"],
          ["Public verification and docs", "/verify reads the live contract without a wallet; /docs provides this portal; all checks are reproducible with npm run e2e:verify"],
        ]}
      />

      <H2 id="not-verified">Implemented but not verified in a browser wallet</H2>
      <ul>
        <li>
          Full transaction signing through Stellar Wallets Kit in a desktop browser (connect,
          create, approve, execute). The wallet wiring and transaction building exist and the same
          contract calls were executed on Testnet via Node signers in the scripts, but the
          extension-based signing path was not exercised end-to-end during this review.
        </li>
        <li>
          Recipient trustline pre-flight warnings in the browser against a missing or deauthorised
          trustline (the atomic revert is covered by contract tests, not by a recorded Testnet
          failure).
        </li>
        <li>
          Multi-tab or multi-wallet conflict handling and event reconnection after long network
          interruptions.
        </li>
      </ul>

      <H2 id="preview">Preview-only</H2>
      <ul>
        <li>
          <strong>Allocation plan and category budgets.</strong> The plan is off-chain display
          metadata; the contract does not enforce per-category caps. The Allocations page is a
          planning aid only and never submits a transaction.
        </li>
        <li>
          <strong>Fund names, signatory labels and category descriptions.</strong> Display metadata,
          not contract facts.
        </li>
      </ul>

      <H2 id="planned">Planned (not implemented)</H2>
      <ul>
        <li>Signer rotation and threshold changes without redeploying the fund.</li>
        <li>Adding or disabling an asset after initialisation.</li>
        <li>A multi-fund factory or per-organisation deployments from the interface.</li>
        <li>Confidential off-chain document storage or selective disclosure.</li>
        <li>Mainnet deployment, professional security audit and operational monitoring.</li>
        <li>Native support for more than four assets in one fund.</li>
      </ul>

      <H2 id="limitations">Known limitations</H2>
      <DataTable
        headers={["Limitation", "Impact"]}
        rows={[
          ["Testnet only; test tokens have no value", "No real funds, no peg or redeemability guarantee"],
          ["Immutable asset allowlist and fixed signatory policy", "Changes require a new fund deployment; no admin pause or asset switch"],
          ["EURC amounts scaled to Circle's faucet", "20 EURC per claim; demo EURC is 10.4 deposited / 5.2 paid in two rounds (pilot 0.4 / 0.2 while the faucet was down), not 400/150"],
          ["No FX, conversion, oracle or combined fiat totals", "Each asset is reported separately by design"],
          ["Issuer-controlled assets", "USDC on Testnet has revocable auth; issuer can freeze or deauthorise an address"],
          ["Recipients need a trustline for the selected asset", "A payout fails atomically without one; the UI warns beforehand"],
          ["No sensitive-data privacy on-chain", "Request purpose and reference are public; use neutral text"],
          ["Event retention limited on public Testnet RPC", "Activity history may be partial over time; contract state is permanent"],
          ["Contract and signatory keys are operator-held demo keys", "Testnet prototype, not production custody; not audited"],
          ["No hosted URL", "Run locally with npm run dev or npm run preview"],
        ]}
      />

      <Callout kind="boundary" title="Bottom line">
        <p>
          The financial workflow, per-asset accounting, refusal paths and public verification are
          real and reproducible on Stellar Testnet. Browser-wallet signing and production hardening
          are not yet verified. Amana should be evaluated as a well-engineered prototype, not a
          production financial system.
        </p>
      </Callout>

      <p>
        Engineering detail lives in the repository: <Code>docs/CONTRACT_SPECIFICATION.md</Code>,{" "}
        <Code>docs/MULTI_ASSET_TEST_RESULTS.md</Code>, <Code>docs/KNOWN_LIMITATIONS.md</Code> and{" "}
        <Code>docs/SECURITY.md</Code>. Return to the <Link to="/docs">documentation overview</Link>{" "}
        or open the <Link to="/verify">public record</Link>.
      </p>
    </DocsShell>
  );
}
