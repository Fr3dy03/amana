# AMANA — Product-First UX Audit

**Date:** 2026-12-29 · **Branch:** `feat/amana-testnet-mvp` · **Scope:** the whole product — contract, scripts, web app, docs.

This audit was produced before changing the interface. It records what exists, what is real,
what is display-only, where the product leaks implementation detail, and what is missing from a
complete fund-management journey.

---

## 1. Architecture as it exists

| Layer | What it is | Authority |
|---|---|---|
| `contracts/amana_fund` | One Soroban contract per fund: immutable asset allowlist, per-asset balances/reservations/totals, designated signatories, fixed threshold, `deposit`, `create/approve/execute/cancel_disbursement`, views, typed events | **Authoritative** for every financial rule |
| `apps/web` | React 19 + Vite + Tailwind SPA. Reads the chain via Stellar RPC (simulation) and contract events; wallet signing via Stellar Wallets Kit v2 | Thin client; displays chain state, never decides it |
| `scripts/` | `deploy-testnet`, `setup-demo`, `demo-scenario`, `deposit-asset`, `verify`, `sync-deployment`, `eurc-claims`, `check-docs` | Operational tooling; evidence generator |
| `deployments/testnet/` | Public manifest (`deployment.json`), recorded run (`demo-run.json`), verified hashes (`verification.json`) | Public evidence |
| No backend | There is no server, database, indexer or API. Off-chain data is limited to display metadata in `apps/web/src/config/fund.config.json` | Nothing to bypass the contract |

Routes: `/` landing · `/dashboard` · `/fund` · `/allocations` · `/disbursements` · `/disbursements/new` ·
`/disbursements/:id` · `/activity` · `/verify` (public, wallet-free) · `/guide` · `/docs` (+ 12 portal pages).

Live deployment: contract `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3`,
USDC + EURC (immutable allowlist), 2-of-3 signatories. State after the recorded run:
**400.00 USDC** and **5.20 EURC** in the fund, 3 paid requests and 1 cancelled, 18 events, 28 verified transactions at that point (40 after the follow-up run in section 6).

---

## 2. Feature-by-feature status

### 2.1 Works end to end (contract + chain + UI reads)

- **Fund configuration reads** — admin, signatories, threshold, allowlist, balances.
- **Per-asset accounting** — balance, reserved, available, deposited, paid per asset; invariant
  `available = balance − reserved` verified live by `npm run e2e:verify`.
- **Disbursement records** — creation data, per-signer approvals, status, timestamps.
- **Audit trail** — rebuilt from contract events (asset, amount, actor, tx hash, explorer link),
  CSV export.
- **Public verification** (`/verify`) — wallet-free: balances, invariants, approvals with signer
  addresses and tx hashes, issuer notes.
- **Role derivation** — administrator / signatory / observer from the connected address.
- **Transaction lifecycle** — `runTx`: simulate → wallet sign → submit → poll; confirmed only on
  `SUCCESS`; timeouts stay `pending` with the hash (never faked as confirmed).
- **Contract refusal UX** — below-threshold execution is refused at simulation (`ThresholdNotMet`)
  with a plain-language message; no failed transaction is posted.

### 2.2 Implemented in the frontend, verified only through scripted keys

- **Wallet-signed deposit, create, approve, execute, cancel** — the exact contract calls are proven
  on Testnet by the recorded run (Node signer using the same generated client). The in-browser
  wallet extension path (Stellar Wallets Kit v2 `authModal` → `signTransaction` / `signAuthEntry`)
  is implemented but has **not been exercised with a real extension in this environment**.

### 2.3 Display-only (clearly labelled with the data, not presented as chain state)

- `fund.config.json` — fund name, description, allocation **plan** (USDC planning numbers), signatory
  labels. The Allocations page states the plan is display metadata.

### 2.4 Gaps and weaknesses found (addressed in this pass)

1. **No first-time experience.** A visitor without a wallet sees the dashboard but no guidance on
   what to do first — which wallet to install, that test XLM comes from Friendbot, that holding
   USDC/EURC needs a trustline, or who can do what. Guidance existed only in `/guide` and `/docs`.
2. **Wrong-network wallet state is computed but never shown.** `wallet.networkOk` is tracked in
   `WalletProvider` and used to block signing inside `runTx`, but nothing in the UI warns the user;
   `wallet.error` from a failed connect is never rendered either.
3. **No fund-setup experience.** Fund configuration is fixed at `initialize`; creating a fund means
   running `scripts/deploy-testnet.mjs` with hardcoded identity names and a hardcoded `fundId` /
   threshold / signatory set. There is no guided way to choose a name, signatories, threshold or
   assets, no validation, and no explanation of what deployment does.
4. **Technical identifiers in everyday screens.** The dashboard asset cards print the raw SAC
   address; the Fund page shows issuer and SAC addresses, wasm SHA-256, contract address and on-chain
   fund id at the top level; the request form and request detail print SAC + issuer inline. These
   belong behind an explicit "technical details" disclosure or on `/verify`.
5. **Contract vocabulary in the main flow.** Labels such as "Settlement asset (from the contract
   allowlist)", "A closed on-chain enum — the contract validates it itself", "Submit to contract —
   wallet will sign", "Authorisation actions", "Attempt execution (will be refused)" read like a
   developer console rather than a fund tool.
6. **The primary payment action invites a failure.** When approvals are below the threshold the
   Execute button is enabled and labelled "Attempt execution (will be refused)". As a product, the
   action should be unavailable with the reason stated; the contract-level refusal should stay
   demonstrable but opt-in (reviewer action), not the default behaviour.
7. **No signatory affordance on lists.** A signatory has to open each pending request to learn
   whether they already approved it; the dashboard does not say which requests await *their* approval.
8. **Fund setup is invisible.** No page explains, in one place, the fund's current configuration in
   plain language (name, purpose, who administers it, who must approve, which currencies).

### 2.5 Unnecessary complexity / carry-over items reviewed and kept deliberately

- `/app/*` alias routes — kept (documented; harmless redirects).
- `Guide` and `/docs` portal — kept as the deep-documentation surface judges and developers use;
  they are linked from onboarding rather than required to start.
- Allocation plan — kept as display metadata (labelled), since on-chain category caps are out of
  scope for the contract.

---

## 3. Changes made in this pass

| # | Change | Where |
|---|---|---|
| 1 | **First-time onboarding**: a compact "Start here" card on the dashboard for visitors without a role — connect a Testnet wallet (with wallet list), get free Test XLM (Friendbot link), who can do what, and links to the public record; dismissible, and never shown once dismissed or when a role is connected | `components/onboarding/StartHere.tsx`, `Dashboard.tsx` |
| 2 | **Wallet status surfaced**: a warning banner when the connected wallet is on another network, the connect error message, and a short "Need a testnet wallet?" help block beside the connect button | `AppShell.tsx` |
| 3 | **Plain-language labels**: currency, spending category, "Submit for approval — sign in your wallet", "Approvals & payment" | `NewDisbursement.tsx`, `DisbursementDetail.tsx` |
| 4 | **Technical details behind disclosures**: SAC addresses, issuers, contract id, wasm hash and on-chain fund id move into a collapsed "Technical details" element on the Fund page; SAC/issuer lines on the dashboard card and request form/detail move into small disclosures | `Dashboard.tsx`, `Fund.tsx`, `NewDisbursement.tsx`, `DisbursementDetail.tsx` |
| 5 | **Product-correct execution**: "Execute payment" is disabled below the threshold with the reason shown; a labelled reviewer-only action still allows sending a below-threshold attempt to watch the contract refuse it | `DisbursementDetail.tsx` |
| 6 | **Signatory affordance**: the dashboard marks pending requests the connected signatory has not yet approved ("Awaiting your approval") | `Dashboard.tsx` |
| 7 | **Fund setup**: new `/fund/setup` page — a plain-language review of the live fund configuration plus a guided "set up a new fund" workflow (name, admin, signatories, threshold, assets → validation → downloadable `fund-setup.json` + exact deploy commands). `scripts/deploy-testnet.mjs` gains `--config <file>` (validated) and `--check-config <file>` so the generated file is checked before anything touches the chain | `pages/FundSetup.tsx`, `App.tsx`, `AppShell.tsx`, `scripts/deploy-testnet.mjs` |

---

## 4. Deliberately not changed

- Contract source behaviour, ABI, storage layout, production deployment (unchanged; wasm remains
  byte-identical to the deployed artifact).
- Recorded Testnet state and evidence files.
- The public verification page (it is the correct home for full technical identifiers).
- No currency conversion, no exchange-rate assumptions, no combined totals — unchanged by design.

---

## 5. Simplification pass (content and interface refinement)

A second pass removed explanatory and marketing-style copy from application screens while keeping
all financial information, warnings and actions. Reference points stay separate: marketing on the
landing page, deep documentation in `/docs` and `/guide`, technical identifiers in disclosures and
`/verify`.

| Area | Before | After |
|---|---|---|
| Dashboard | role greeting, long Testnet banner, "Asset-specific fund balance" heading, per-card SAC line, helper text under every figure, a helper paragraph, and a duplicated "Financial position" card | `Overview` + fund name, compact Testnet strip, `Balances` cards showing figures and counts only, duplicated card removed |
| Fund | eyebrow line, fund-context paragraph, long allowlist paragraph, full issuer-flag boxes, "Governance note" card repeating the approval rule, policy-note box | `Currencies` with one-line fixed-creation note and compact issuer-control lines; `Fund configuration` card; repeating governance card and policy box removed |
| New request | multi-sentence subtitle and five helper paragraphs; "Submit to contract — wallet will sign" | `New request`; labels `Currency`, `Summary`; helper lines removed; caption `Reserves 5.00 USDC · needs 2 of 3 approvals.`; button `Submit for approval — sign in your wallet` |
| Request detail | page-level Testnet banner, paragraphs under executed / cancelled / immutability blocks, verbose approval and execution captions | one-line statements (`Payment executed`, `Cancelled. Reserved funds released.`, `Recipient, amount and reference are fixed at creation.`), captions `Connect a signatory wallet to approve.` / `Needs 2 approvals (0 of 2).` |
| Requests / Activity | subtitle paragraphs, long search placeholders, verbose empty states | plain titles, `Search requests` / `Search activity`, `No pending requests` / `No activity yet` |
| Allocations | four-sentence intro | `USDC plan against on-chain spending. Display only — the contract enforces per-asset availability, not category budgets.` |
| Verification | "The evidence layer" hero paragraph | `Public record · no wallet required`; one-line provenance note |
| Shared | Testnet banner: "Live on-chain state. Amounts are test stablecoins … fictional demonstration data."; approval progress "1 of 2 required approvals · 3 designated signatories" | `Stellar Testnet · Test assets only. Demo data, no monetary value.`; `1 of 2 approvals · 3 signatories` |

Kept deliberately: `Getting started` onboarding (short, dismissible), disclosures for SAC / issuer /
contract IDs, threshold captions, the reviewer-only below-threshold attempt, errors, empty states,
input validation and accessibility labels. No functionality or financial disclosure was removed.

### Verified in the browser after the pass

- Pending and cancelled states were exercised on Testnet: request #4 (`Borehole valve inspection`,
  5 USDC) was created (`7d454ad9…cfe1680`), rendered as *Pending approval — 0 of 2 approvals* with
  disabled actions and reasons, then cancelled by the administrator (`8ad57e59…0938615`) and
  rendered as *Cancelled. Reserved funds released.*
- `npm run e2e:verify` re-passed after the cancellation: invariants hold, all recorded hashes
  SUCCESS (the cancelled request's reservation returned to available USDC).
- Desktop screenshots recaptured for dashboard, fund, fund setup, requests, request detail,
  activity and verification.

## 6. Follow-up on the three remaining limitations (2026-12-30)

1. **In-browser wallet signing.** Added a dev-only local signer module (`apps/web/src/services/devSigner.ts`, enabled only on the Vite dev server with `VITE_AMANA_LOCAL_SIGNER`) and a Chrome harness (`scripts/wallet-e2e.mjs`, `npm run e2e:wallet`). It drove the real UI end to end and signed every transaction inside the browser page through the Stellar Wallets Kit interface: deployed a fund in-app, deposited 1 USDC, created a request, cancelled another, approved from two separate signer sessions and executed the payment. Evidence: `deployments/testnet/wallet-run.json`, fund `CCMSREMV7KETSROMUGAHDWME7CAIPUQZV5RPXZEUE5SQ5RGVYT56MWQ7`. A third-party wallet extension was still not available in this environment.
2. **Fund deployment from the app.** `/fund/setup` now deploys the fund contract from the connected wallet: Wasm upload, contract creation and initialization are signed in the browser, the wallet becomes the administrator, and the app switches to the new fund for this browser (with a switch back to the bundled demo fund). The Wasm is served from `apps/web/public/amana_fund.wasm` (copied by `npm run wasm:sync`). The CLI route and `fund-setup.json` export remain. The Wasm upload needed `signAndSend({ force: true })` in both the app and `deploy-testnet.mjs`, because Soroban simulation of an upload reports no write footprint and the SDK would otherwise treat it as a read call.
3. **Request #4 recorded.** The cancelled UI-exercise request is now part of the manifests: `deployment.json` has a `demo.uiExercise` record (create and cancel hashes) and `e2e:verify` re-checks it together with the 10 wallet-run hashes, so `verification.json` holds 40 verified transactions.
