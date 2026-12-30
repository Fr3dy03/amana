# Amana

**One fund. Multiple currencies. Accountable disbursements.**

Amana is a multi-stablecoin community fund platform on Stellar. A fund's money is held by a
Soroban smart contract. An administrator records payment requests, designated signatories approve
them from their own wallets, and the contract releases funds only when the configured approval
rule is met, in the currency that was recorded.

![Amana overview page with separate USDC and EURC balances](docs/screenshots/amana-dashboard.png)

Amana runs on Stellar Testnet. Test USDC and EURC have no monetary value, and the fund,
organisations and resolutions shown in the app are fictional demonstration data.

**Jump to:** [Try Amana](#try-amana) | [On-chain deployment](#on-chain-deployment) |
[Local development](#local-development) | [Documentation](#documentation)

## The problem

A community fund has to do more than hold money. It has to show that every payment was decided
properly, approved by the people who are meant to approve it, and actually made to the right
recipient.

That is harder than it sounds:

- Funds often sit in an account that one person controls. A signature page in a meeting record
  does not stop that person from paying someone else.
- Community funds increasingly receive more than one currency. USDC and EURC cannot be added
  together, so each one needs its own balance, its own reservations and its own reporting.
- Approval requests travel through messaging apps and paper. Nobody can tell from a dashboard
  which approvals are real and which are only claimed.
- After a payment is made, a committee member or auditor has to rely on screenshots to confirm
  that it happened at all.

None of this is a blockchain problem by itself. It is an accountability problem that appears
wherever several people share control of money.

## The solution

Amana puts the fund's rule where it cannot be edited afterwards: in a Soroban contract on
Stellar.

- The contract holds the approved stablecoins and tracks balance, reserved and paid amounts
  separately for each currency.
- A request records the recipient, amount, currency, category, purpose and resolution reference.
  Once created, none of those fields can change.
- An approval is a transaction signed by a designated signatory's own wallet. The contract counts
  approvals and rejects duplicates, outsiders and requests that are already settled.
- Execution releases the exact amount, in the recorded currency, to the recorded recipient. It is
  refused below the threshold and it can happen only once.
- Every step emits an event with a public transaction hash, so anyone can check the record
  without trusting the operator.

The interface gives the fund team a normal workspace: overview, balances per currency, requests,
approvals, activity and a public verification page. The difference is that the parts that matter,
which are the approval count, the asset restriction and the payout itself, are enforced by the
contract rather than by a status column.

## How Amana works

```mermaid
flowchart LR
    D["Deposit by any address"] --> F["amana_fund contract"]
    R["Administrator creates a request"] --> V["Amount reserved in its currency"]
    V --> P["Signatories approve from their own wallets"]
    P --> Q{"Threshold met?"}
    Q -->|"not yet"| P
    Q -->|"yes"| E["Anyone submits execute_disbursement"]
    E --> T["Contract transfers the recorded asset to the recorded recipient"]
    F --> T
```

1. **Fund configuration.** One contract per fund. The administrator, signatories, approval
   threshold and approved currencies are fixed once at initialization. The deployed demo fund uses
   three signatories, a threshold of two and two currencies, USDC and EURC.
2. **Deposits.** Any address can deposit an approved asset. The contract pulls the tokens through
   the asset's Stellar Asset Contract and records the deposit for that currency alone.
3. **Requests.** The administrator creates a disbursement request in one of the approved
   currencies. The contract reserves the amount from that currency's available balance and freezes
   the record.
4. **Approvals.** Each designated signatory approves from their own wallet in their own
   transaction. One approval per signatory per request; non-signatories, duplicates and settled
   requests are rejected.
5. **Threshold.** The contract counts approvals. Below the threshold, execution is refused with
   `ThresholdNotMet`.
6. **Settlement.** Once the threshold is met, any account may submit the execution. The contract
   pays the stored recipient the stored amount of the stored currency, marks the request as paid
   and releases its reservation. A second execution fails.
7. **Verification.** Contract events rebuild the activity trail. The public record page shows
   balances, approvals and transaction hashes without a wallet, and `npm run e2e:verify`
   re-reads the chain and re-checks every recorded hash.

## The application

<table>
<tr>
<td width="50%"><img src="docs/screenshots/amana-fund-deposit.png" alt="Fund page showing the two approved currencies, balances and the deposit form" width="440"><br><sub>Fund: supported currencies, per-currency balances and deposits.</sub></td>
<td width="50%"><img src="docs/screenshots/amana-new-request.png" alt="New request page, restricted to the administrator wallet" width="440"><br><sub>New request. The form opens for the configured administrator wallet.</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/amana-request-pending.png" alt="Pending request with zero of two approvals and disabled actions" width="440"><br><sub>A pending request at 0 of 2 approvals. Payment actions stay disabled.</sub></td>
<td><img src="docs/screenshots/amana-request-detail.png" alt="Executed 5 EURC request with per-signatory approval transactions" width="440"><br><sub>An executed 5.00 EURC payment, with each signatory and approval transaction.</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/amana-verify.png" alt="Public record page showing per-currency balances and invariants" width="440"><br><sub>Public record: balances, invariants and approvals, no wallet needed.</sub></td>
<td><img src="docs/screenshots/amana-activity.png" alt="Activity page listing contract events with transaction links" width="440"><br><sub>Activity: the audit trail rebuilt from contract events, exportable as CSV.</sub></td>
</tr>
</table>

More screenshots, including the landing page, fund setup and allocations, are in
[`docs/screenshots`](docs/screenshots).

## Product capabilities

**Multi-stablecoin fund.** Each approved currency has its own balance, reservations and totals:
`available = contract balance - reserved`. The app never sums USDC and EURC and there is no
conversion between them. A USDC balance cannot cover an EURC request.

**Disbursement requests.** A request carries the currency, amount, recipient, category, purpose
and resolution reference. The form checks the recipient's trustline before submission as a
courtesy, reserves the amount, and refuses invalid addresses, zero amounts and requests above the
available balance. Identical pending duplicates are rejected.

**Signatory approvals.** Every approval is a separate transaction from a designated signatory
wallet. The request page shows who has approved, who has not and the transaction for each
approval. A signatory cannot approve twice and a non-signatory cannot approve at all.

**Contract settlement.** Execution is permissionless once the threshold is met, so the fund does
not depend on any one operator to pay out. The contract pays the stored recipient the stored
amount of the stored currency, and a failed transfer reverts the whole invocation, which means a
request is never marked paid without tokens moving.

**Audit trail and public verification.** Contract events carry the asset, amount, request and
actors. The activity page rebuilds the history from them and exports CSV. The public record page
(`/verify`) shows balances, the accounting invariants and each approval with its transaction hash
without connecting a wallet.

**Fund setup and in-app deployment.** The `/fund/setup` page shows the live configuration in plain
language. For a new fund, it turns the details (name, signatories, threshold, currencies) into a
contract: the connected wallet signs the Wasm upload, contract creation and initialization, pays
the fees and becomes the administrator. The page also exports a `fund-setup.json` for the Stellar
CLI and can switch the browser back to the bundled demo fund.

## Why Stellar

Amana's requirements line up with a small set of Stellar features:

- **Stablecoins as native issued assets.** USDC and EURC on Stellar have issuers, trustlines and
  standard behaviour that wallets already understand. Amana uses the existing Testnet assets and
  does not issue a token of its own.
- **Stellar Asset Contracts (SAC).** Each issued asset has a contract address that exposes the
  same balances to Soroban. Amana's contract holds funds through the SAC and approves assets by
  contract address, not by the letters "USDC", so a lookalike token from another issuer is
  rejected.
- **Soroban authorization.** `require_auth` lets the contract demand a wallet signature for the
  exact address performing the action. That is what makes a signatory approval something the
  contract can check rather than something the interface reports.
- **A public ledger and open RPC.** Transaction hashes, contract events and balances are readable
  by anyone through Stellar RPC, Horizon or Stellar Expert. Verification does not depend on Amana
  being honest about its own database.

Stellar provides settlement and contract execution. Amana provides the fund workflow on top:
requests, approval coordination, per-currency accounting and a record that a committee member or
auditor can read.

## Architecture

```mermaid
flowchart TD
    subgraph browser["Browser (apps/web)"]
        UI["React app: Overview, Fund, Fund setup, Requests, Activity, Public record"]
        WK["Stellar Wallets Kit v2"]
    end
    UI -->|"reads and simulations"| RPC["Stellar RPC (Testnet)"]
    UI -->|"invocation to sign"| WK
    WK -->|"signed envelope and auth entries"| UI
    UI -->|"submit and poll status"| RPC
    RPC --> C["amana_fund contract"]
    C --> USDC["USDC Stellar Asset Contract"]
    C --> EURC["EURC Stellar Asset Contract"]
    UI -->|"account and trustline checks"| HZ["Horizon (Testnet)"]
```

| Component | Responsibility |
|---|---|
| `contracts/amana_fund` | Soroban contract. Holds funds, enforces the asset allowlist, reserves amounts per currency, records approvals, executes payments and emits events. The only authority for financial rules. |
| `apps/web` | React app. Reads chain state through Stellar RPC simulations and contract events, builds contract invocations and sends them to the user's wallet to sign. Never holds a key. |
| `packages/contract-client` | TypeScript client generated from the compiled Wasm. Typed arguments and results for every contract function. |
| `scripts/` | Node scripts for deployment, demo funding, the recorded scenario, verification, documentation checks and sync of the deployment manifest into the app. |
| `deployments/testnet/` | Public records: `deployment.json` (addresses, wasm hash, deployment transactions), `demo-run.json` (recorded scenario), `verification.json` (28 re-checked transactions). |

There is no backend service and no database. The contract and its events are the source of truth.
The only off-chain data is display metadata in `apps/web/src/config/fund.config.json` (fund name,
description, budget plan) and the public manifests above. Nothing in the app can declare a payment
successful; status is read back from contract state and transactions.

### The financial boundary

Every rule that decides whether money can move lives in the contract. The browser and the scripts
can propose calls, but they cannot approve them. Concretely:

- No server key exists that could act for a signatory or bypass the threshold.
- The contract exposes no function that pays anyone except the recorded recipient of an approved
  request.
- A modified frontend would still be refused by the contract for any action that lacks the right
  signature, the right asset or the right approval count.

## Authorization and trust model

**Configuration.** At initialization the contract stores one administrator address, a set of
designated signatory addresses, an approval threshold, and the list of approved asset contract
addresses. The deployed demo fund uses three signatories, a threshold of two and two assets (USDC
and EURC). The list cannot be extended or shortened later, and the policy is fixed; changing
either means deploying a new fund.

**Approvals.** `approve_disbursement(signer, request_id)` requires authorization from `signer`,
checks that the address is a registered signatory, that the request is pending and that the
signatory has not already approved it. Each signatory signs their own transaction. Approvals past
the threshold are allowed and harmless.

**Creation and cancellation.** Only the stored administrator address can create a request or
cancel a pending one. Cancelling releases the reservation in the request's currency.

**Asset restriction.** Assets are identified by Stellar Asset Contract address. A deposit,
request, execution or statistics read for any other address fails with `AssetNotApproved`, even
if the token calls itself USDC.

**Settlement.** `execute_disbursement(request_id)` can be called by any account, but the contract
checks that the request is pending, that approvals meet the threshold and that the contract holds
enough of the request's currency. It marks the request paid, releases the reservation and
transfers the recorded amount of the recorded asset to the recorded recipient. A second execution
fails with `NotPending`. If the transfer fails, the whole invocation reverts, so state never says
paid unless tokens moved.

**What a signature proves, and what it does not.** A wallet signature proves control of a Stellar
account at the time of signing. It does not prove that the signer holds a committee office, that
the referenced resolution (`MBCF-RES-004`, for example) exists or matches the request, or that the
funded work was delivered. The resolution reference is stored as text and is not validated
on-chain. Amana enforces the financial rule that the fund configured; the governance behind that
configuration stays off-chain.

**Custody and issuer risk.** Funds sit in the contract. Neither the administrator nor the Amana
team can withdraw them directly; money leaves only through an approved request. Both assets are
issued by third parties. On Testnet, USDC has revocable authorization enabled, so the issuer can
freeze or deauthorise an address; EURC is also issuer-controlled. Amana does not guarantee
redeemability or a peg for either asset, and recipients need a trustline to receive them.

## Try Amana

Amana is not hosted publicly yet. It runs locally from this repository in two commands:

```bash
npm install
npm run dev
# open http://localhost:5173
```

The app talks to Stellar Testnet. Test USDC and EURC have no monetary value.

**What you can do without a wallet.** Open the app and browse: the overview, the fund page, the
four recorded requests, the activity trail and the public record at `/verify`. Everything is read
from the chain. `/docs` and `/guide` cover the details.

**What you need for anything that signs.** A Stellar wallet on Testnet. The app supports Varial,
xBull, Albedo, LOBSTR, Hana and Rabet through Stellar Wallets Kit v2.

1. Install one of those wallets and switch it to Testnet.
2. Get free test XLM from the Friendbot faucet: open
   `https://friendbot.stellar.org?addr=YOUR_ADDRESS` in a browser. XLM pays the network fee.
3. To hold or deposit USDC or EURC, add a trustline for it using the issuer addresses in the
   table below. Approving and executing payments need only XLM.

**What each role can do.** The app shows your role when you connect.

- Any wallet can inspect everything and deposit into the fund once it holds an approved asset.
- Any wallet can submit the execution of a fully approved request.
- Only the administrator wallet can create or cancel requests.
- Only the three designated signatory wallets can approve.

The demo fund's administrator and signatory keys are disposable Testnet keys held by the
operator and are not published. The recorded requests are already settled (three paid, one
cancelled), so the demo fund currently has nothing pending. To run the whole flow with your own
keys, deploy your own fund from `/fund/setup`: connect a Testnet wallet, enter the fund name, three
signatory addresses and the threshold, and press Deploy with the connected wallet. The wallet
signs three transactions and becomes the administrator. The new fund then opens in the app, ready
for a deposit, a request from the administrator wallet, two signatory approvals and a payment.

## On-chain deployment

| Component | Network | Address |
|---|---|---|
| Fund contract `amana_fund` | Stellar Testnet | [`CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3`](https://stellar.expert/explorer/testnet/contract/CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3) |
| USDC (Circle, issuer `GBBD47IF...FLA5`) | Stellar Testnet | [`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`](https://stellar.expert/explorer/testnet/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5) |
| EURC (Circle, issuer `GB3Q6QDZ...ZTVO`) | Stellar Testnet | [`CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ`](https://stellar.expert/explorer/testnet/asset/EURC-GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO) |

The fund is `MBCF-DEMO-001` with a 2-of-3 approval rule. Wasm sha256
`3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205` (19,596 bytes). It was deployed
on 29 Dec 2026: upload
[`d22f7cad…`](https://stellar.expert/explorer/testnet/tx/d22f7cadcdf7b76c8483621655ff3dcf43ed778263058611abcc31304a4ff715),
deploy
[`2dbbfc03…`](https://stellar.expert/explorer/testnet/tx/2dbbfc03a9bcb050d5dec03d8e54393bf728f3ad0388db2dd82cb0b499de2274),
initialize
[`58d5f9ff…`](https://stellar.expert/explorer/testnet/tx/58d5f9ff1d327845a96abc3471685508a5d0e7ad1bcf65c4365af1f736eea87a).

The recorded run left **400.00 USDC** and **5.20 EURC** in the contract, with nothing reserved.
A few reference transactions:

| What | Amount | Transaction |
|---|---|---|
| USDC deposit | 600 USDC | [`b13968aa…`](https://stellar.expert/explorer/testnet/tx/b13968aa257ebae3acbb18144e412fedb68d6f27db7367dce78f8accfe259a38) |
| Request #1 executed, Borehole Pump Repair | 200 USDC | [`a39517ad…`](https://stellar.expert/explorer/testnet/tx/a39517ad42c1b66e22dad79dbf2ec98b8e7ce82654518524112670afad69dc1f) |
| EURC deposit (faucet claim of 20 EURC swept, 10 deposited) | 10 EURC | [`7dcfd7d7…`](https://stellar.expert/explorer/testnet/tx/7dcfd7d73ab6f1355bb872dda8d2a9594501b7bfd9034f5a542455e25f1fb777) |
| Request #3 executed, Community Equipment | 5 EURC | [`32d798ad…`](https://stellar.expert/explorer/testnet/tx/32d798ad68630678977d22955b0d31ea2b5c08b18e63a6a922f80d08f64b61e2) |
| Request #4 cancelled, reservation released | 5 USDC | [`8ad57e59…`](https://stellar.expert/explorer/testnet/tx/8ad57e59ff6f3d1831b027c580024ed9e9154a19f0f23ed6d9188a3ac0938615) |

Each payment also has two approval transactions, one from each signatory. Every recorded
transaction (40 in total: the deployment and demo run, the cancelled request #4, and the browser
wallet run described below) is in
[`deployments/testnet/verification.json`](deployments/testnet/verification.json); the step by
step tables are in [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md). Addresses, hashes and accounts are
in [`deployments/testnet/deployment.json`](deployments/testnet/deployment.json).

**Verify it yourself.** The verifier needs no keys and does not trust the app:

```bash
npm run e2e:verify
```

It reads the fund configuration, the asset allowlist and each asset's `symbol`, `decimals` and
`name` from the Stellar Asset Contracts; checks the accounting invariants per currency
(`available = balance - reserved`, reserved equals the sum of pending requests, paid equals the
sum of paid requests); re-fetches every recorded transaction hash from Stellar RPC and confirms
`SUCCESS` (40 recorded: the demo fund, the cancelled request #4, and the browser wallet run);
and rewrites `verification.json` with the result. Latest run: ALL CHECKS PASSED.

## Local development

**Requirements.** Node.js 22.12 or newer (`.nvmrc` pins 24) and npm, which runs the workspace
setup. Only if you want to build or test the contract: Rust with the `wasm32v1-none` target and
the Stellar CLI 30.x.

```bash
git clone https://github.com/Fr3dy03/amana.git amana
cd amana
npm install
npm run dev        # http://localhost:5173
```

`npm run dev` builds the typed contract client first, then starts the Vite dev server. The web
app needs no environment variables. `.env.example` documents the only optional settings, the
`STELLAR_RPC_URL` and `STELLAR_HORIZON_URL` overrides used by the Node scripts.

```bash
npm run typecheck      # strict TypeScript, no emit
npm run build          # typecheck plus production bundle
npm run preview        # serve the build at http://localhost:4173
npm run docs:check     # Markdown links, anchors, images and Mermaid fences
```

**Contract build and tests.** `npm run contract:build` calls `stellar contract build` and writes
`contracts/amana_fund/target/wasm32v1-none/release/amana_fund.wasm`.

```bash
rustup target add wasm32v1-none
npm run contract:build
npm run wasm:sync            # copy the built Wasm into apps/web/public for in-app deployment
npm run contract:test        # 23 Rust unit tests
npm run contract:test:wasm   # 2 Wasm integration tests (needs the build above first)
```

**Deploying your own fund to Testnet.** The deployment scripts use disposable keys from the
Stellar CLI identity store and target Testnet only. Full steps are in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md); the short version after a contract build:

```bash
node scripts/deploy-testnet.mjs --check-config fund-setup.json   # validate a setup file
node scripts/deploy-testnet.mjs --config fund-setup.json         # deploy and initialize
node scripts/setup-demo.mjs                                      # trustlines, funding, deposits
node scripts/demo-scenario.mjs                                   # recorded USDC and EURC scenarios
node scripts/sync-deployment.mjs                                 # copy manifests into the app
```

Without `--config` the deploy script uses the demo defaults (fund `MBCF-DEMO-001`, three CLI
identities as signatories, 2-of-3, USDC and EURC). A `fund-setup.json` can be produced by the
`/fund/setup` page in the app. No key, seed or `.env` file belongs in this repository; local keys
live in the Stellar CLI store and in the git ignored `scripts/.state/`.

## Repository structure

```text
apps/web/                 React app: pages, components, services, in-app docs portal
packages/contract-client/ Typed client generated from the compiled contract Wasm
contracts/amana_fund/     Soroban contract (Rust), unit tests, Wasm integration tests
scripts/                  Deploy, setup, scenario, deposit, verify, claim, docs-check scripts
deployments/testnet/      deployment.json, demo-run.json, verification.json
docs/                     Documentation set, diagrams, ADRs, screenshots
.github/workflows/        CI: contract checks, frontend checks, docs check
```

## Testing and quality

**Automated checks** (run locally and in CI):

- `npm run contract:test`: 23 Rust unit tests. They cover initialization and allowlist rules;
  deposit validation; independent per-currency balances and totals; reservations and overcommit
  isolation across currencies; approval rules including non-signatories and duplicates; execution
  (threshold refusal, replay protection, atomic revert when a transfer fails); cancellation; and
  detection of unattributed balances.
- `npm run contract:test:wasm`: 2 integration tests against the compiled Wasm artifact, one for
  the full USDC and EURC lifecycle, one proving an unapproved asset is rejected by deposit,
  request creation and statistics reads.
- `cargo fmt --check` and `cargo clippy -- -D warnings`: clean.
- `npm run typecheck` and `npm run build`: strict TypeScript and the production bundle.
- `npm run docs:check`: links, anchors, images and code fences across 57 Markdown files.
- `npm run e2e:verify`: the read-only on-chain verifier described above.
- `npm run e2e:wallet`: a browser harness (Chrome through `puppeteer-core`, installed locally
  with `npm install --no-save puppeteer-core`) that starts the dev server with a dev-only local
  signer and drives the wallet flows in the real UI: in-app deployment, deposit, request, cancel,
  two signatory approvals and execution. It writes `deployments/testnet/wallet-run.json`.

**Exercised on Testnet during development** (evidence, not part of the automated suite): contract
deployment and initialization; deposits of 600 USDC and 10.4 EURC; three payments across both
currencies; a below-threshold execution refused at simulation; a cross-currency request refused
because USDC cannot cover an EURC liability; cancellation of an unapproved request; and a full
`e2e:verify` pass after each change. A separate browser run recorded in
`deployments/testnet/wallet-run.json` deployed a fresh fund in-app and walked deposit, request,
cancel, two separate signer approvals and execution through the UI.

**Not covered.** A third-party wallet extension was not connected in this environment. The
browser harness signs with a dev-only local signer module that implements the same Stellar Wallets
Kit interface the extensions use. There is no frontend unit test suite.

CI workflows live in `.github/workflows`: `contract-ci.yml` (fmt, clippy, Wasm build, unit and
Wasm tests), `frontend-ci.yml` (install, typecheck, build) and `documentation-check.yml`
(`npm run docs:check`).

## Current status and limitations

**Done and verified on Stellar Testnet**

- Contract deployed and initialized with a fixed USDC and EURC allowlist and a 2-of-3 approval
  rule; wasm rebuilds byte-for-byte to the deployed hash.
- Deposits, approvals, payouts and a cancellation across both currencies, with accounting
  invariants holding afterwards.
- Under-threshold execution refused at simulation; a cross-currency request refused because USDC
  cannot cover an EURC liability; unapproved assets, duplicate approvals and replay rejected by
  the contract tests.
- The app reads live chain state, the public record works without a wallet, and `npm run
  e2e:verify` passes against the 40 recorded transactions.

**Exercised in a real browser, with a dev-only local signer**

- In-page deployment, deposit, request, approve, execute and cancel were run end to end in Chrome
  by `scripts/wallet-e2e.mjs` and signed in the page through the Stellar Wallets Kit interface.
  The evidence is `deployments/testnet/wallet-run.json` and every hash is re-checked by
  `e2e:verify`. A third-party wallet extension was not available in this environment.

**Limits of this prototype**

- Stellar Testnet only. Test assets have no value. There is no mainnet deployment and no public
  hosting yet.
- One active fund per browser. The app reads the bundled deployment in `apps/web/src/config`,
  unless this browser deployed its own fund from `/fund/setup`. Signatories, the threshold and
  the approved currencies are fixed when a fund is created.
- Category budgets exist as display metadata and one planning screen. The contract enforces
  per-currency availability, not category caps.
- No currency conversion, exchange rates or combined totals, by design.
- The resolution reference is stored as text. Nothing on-chain checks that it matches a real
  resolution.
- Request text is public on-chain. There is no document storage, and nothing confidential should
  be written into request fields.
- Both stablecoins are issuer-controlled. Recipients need trustlines. Amana does not guarantee
  redeemability or a peg.
- EURC amounts in the demo are small because Circle's Testnet faucet dispenses 20 EURC per claim.
- No open-source license has been chosen yet. There is no third-party security audit.

**Production considerations.** Running this with real money would need an external audit, a
custody and key management plan for the administrator and signatory wallets, legal review of the
fund governance and data protection, operational monitoring, and a decision about how the
off-chain resolution process binds to on-chain requests. None of that exists here. Amana is not a
regulated financial service, not a compliance or identity product, and not a substitute for a
committee's own record keeping.

## Documentation

The full index is [`docs/README.md`](docs/README.md).

| Topic | Documents |
|---|---|
| Product | [PRODUCT.md](docs/PRODUCT.md), [PRODUCT_UX_AUDIT.md](docs/PRODUCT_UX_AUDIT.md) |
| Architecture | [ARCHITECTURE.md](docs/ARCHITECTURE.md), [SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md), [MULTI_STABLECOIN.md](docs/MULTI_STABLECOIN.md), [PAYMENT_LIFECYCLE.md](docs/PAYMENT_LIFECYCLE.md), [DATA_MODEL.md](docs/DATA_MODEL.md) |
| Contract and API | [CONTRACT_SPECIFICATION.md](docs/CONTRACT_SPECIFICATION.md), [AUTHORIZATION.md](docs/AUTHORIZATION.md), [API_REFERENCE.md](docs/API_REFERENCE.md) |
| Security and custody | [SECURITY.md](docs/SECURITY.md), [CUSTODY_AND_TRUST.md](docs/CUSTODY_AND_TRUST.md), [PRIVACY.md](docs/PRIVACY.md), [SECURITY policy](SECURITY.md) |
| Testnet and demo | [DEMO_GUIDE.md](docs/DEMO_GUIDE.md), [TESTNET_GUIDE.md](docs/TESTNET_GUIDE.md), [DEPLOYMENT.md](docs/DEPLOYMENT.md), [WALLET_SETUP.md](docs/WALLET_SETUP.md), [ASSET_SETUP.md](docs/ASSET_SETUP.md), [ASSET_VERIFICATION.md](docs/ASSET_VERIFICATION.md), [ASSET_REGISTRY.md](docs/ASSET_REGISTRY.md) |
| QA and records | [TESTING.md](docs/TESTING.md), [MULTI_ASSET_TEST_RESULTS.md](docs/MULTI_ASSET_TEST_RESULTS.md), [FINAL_PROJECT_AUDIT.md](docs/FINAL_PROJECT_AUDIT.md), [KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md), [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md), [TECHNICAL_DECISIONS.md](docs/TECHNICAL_DECISIONS.md), [SOURCE_REGISTER.md](docs/SOURCE_REGISTER.md) |
| Diagrams and decisions | [diagrams](docs/diagrams), [ADRs](docs/adr) |
| Contributing | [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) |

The app also serves a documentation portal at `/docs` with 12 pages covering the product,
payment flow, authorization, multi-asset accounting, privacy and the Testnet walkthrough.
