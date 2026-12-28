# AMANA

**Community funds. Enforced approvals. Verifiable payments.**

Amana is a community development fund management and disbursement application built on Stellar Soroban. It connects a committee's funding decisions to **contract-enforced payments**: USDC is held by the fund contract itself and only released when the configured signatories approve the exact stored request on-chain (2-of-3 in the live demo fund).

**This is a Stellar Testnet prototype.** Demo USDC has no monetary value; all names and allocations are fictional demonstration data; it is not a regulated financial service.

![Amana landing page](docs/screenshots/landing.png)

## The problem

Community development funds (including CDA community benefit funds) run on three loosely connected steps: a committee records a decision, signatories authorise informally, and a payment is made by whoever holds the account. A dashboard can display "approved" while nothing enforces the required signatures — and stakeholders have no practical way to verify a payment matched a decision.

## The solution

- The **fund contract** holds the USDC (official Testnet USDC SAC — no Amana token).
- The **administrator** creates disbursement requests; amounts are **reserved on-chain** (`available = balance − reserved`).
- **Designated signatories** approve one at a time, each in their own wallet transaction; the contract records who signed, rejects duplicates and non-signatories.
- **Execution refuses below the threshold** (`ThresholdNotMet`). At the threshold, the contract pays the stored recipient the stored amount — once (`NotPending` on replay).
- Every deposit, request, approval, payment and cancellation is a Testnet transaction with a public hash, shown throughout the UI and on Stellar Expert.

Live deployment (Stellar Testnet, public data only — `deployments/testnet/deployment.json`):

| | |
|---|---|
| Fund contract | `CCW3AISYI7ZOXU2V2YNENGOZ3TPHHOCDTQ7RNC24W7LGTP5FAUZPUGED` |
| Token | Testnet USDC — SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (issuer `GBBD47IF…FLA5`) |
| Policy | admin + 3 signatories, threshold **2** (fixed at init) |
| Fund state | **750.00 USDC** balance · 1,000 deposited · 250 disbursed (request #1 Paid, 2/2 approvals) |
| Wasm | sha256 `756ff7a57c7e2154be4397dcd7f5067d5c91500b5418461195594664ff5ab28a` (16,814 bytes) |

Key transactions (all confirmed on Testnet; re-check any hash on Stellar Expert or via `npm run e2e:verify`):

- create #1: `31bcaa9d61d27f3fa66bf92fa92f9624558b2a6524d2d91435bb9421d864f2f8`
- approve A: `737f40ab87e460bfcae1985050e0f0a1a2d9644680c2624750bfeaf4b4f08118`
- approve B: `35efff3d8d40e2579155d4f8963a9c19eb94e9430e0e943fdb71fa228b4095f2`
- **execute (250 USDC):** `784109edeb895f66fc6bbb5609557facebcfd112cdf8393dc01613a1d4768723`
- deposit 1,000 USDC: `43a3fc6940ca10fd80c439fa1445c82f5d8173cd9c1f3f7452621d249b5eb0ad`

(A full table incl. deploy/init/swap is in `docs/DEMO_GUIDE.md`.)

| Dashboard (`/dashboard`) | Public verification (`/verify`, no wallet needed) |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Verify](docs/screenshots/verify.png) |

## Core features

- **Landing** — live lifecycle console stepping through the recorded on-chain run, allocation sculpture, draft planner (clearly simulation-only), manifest, FAQ.
- **Dashboard** — live balance, available/reserved/disbursed metrics, pending requests with approval progress, financial position, recent activity.
- **Fund** — configuration, signatories, threshold, allocation summary, deployment provenance, explorer links.
- **Allocations** — planning budgets reconciled with on-chain spent/reserved per category (plan is display metadata; the contract enforces fund-wide availability only).
- **Requests** — create (admin wallet), list, filter, search; detail page with per-signatory approval state, approval/execute/cancel actions, payment proof with tx links.
- **Activity** — full audit trail rebuilt from contract events with CSV export (confirmed rows carry tx hashes; pending requests are clearly marked "pending — reserved, not yet paid").
- **Public verification** — wallet-free read-only page with invariants, records and Stellar Expert links; printable.
- **Guide** — judge walkthrough, recorded hashes, re-run instructions, honest limitations.

## Target users

Community development committees · project administrators · fund managers · designated signatories · approved service providers · auditors and observers (read-only).

## Tech stack

| Layer | Choice |
|---|---|
| Contract | Rust, `soroban-sdk` 30.1, `wasm32v1-none`, Stellar CLI 30 |
| Token | Official Testnet USDC Stellar Asset Contract (no new token) |
| Frontend | Vite 8 · React 19 · TypeScript (strict) · Tailwind v4 · React Router 7 · lucide-react |
| Stellar SDK | `@stellar/stellar-sdk` 17.5 (RPC simulate/assemble/send/poll; `getEvents`) |
| Wallet | Stellar Wallets Kit v2.8 (Freighter/Varial, xBull, Albedo, LOBSTR, Hana, Rabet) |
| Typed client | generated via `stellar-js generate` from the compiled Wasm → `packages/contract-client` |
| Scripts | Node ESM + `@stellar/stellar-sdk` (`scripts/`) |


## Run it

```bash
npm install          # installs workspaces + builds @amana/contract-client (predev/prebuild hook)
npm run dev          # http://localhost:5173 — live against Stellar Testnet RPC
# or production preview:
npm run build && npm run preview   # http://localhost:4173
```

No configuration required — contract + token addresses are public constants in `apps/web/src/config/deployment.json`. No wallet needed to explore; connect any Stellar Testnet wallet to try the approval/execution flows.

## Test & verify

```bash
npm run contract:test        # 34 Rust unit tests (auth, accounting, atomicity)
npm run contract:build       # builds the Wasm artifact (wasm32v1-none)
npm run contract:test:wasm   # 2 tests against the compiled Wasm
npm run typecheck            # strict tsc across the web app
npm run build                # contract-client + typecheck + production bundle
npm run e2e:verify           # re-checks contract state, invariants and every recorded Testnet tx hash
```

`npm run e2e:verify` is the independent judge check described in `docs/DEMO_GUIDE.md`; it exits non-zero on any mismatch.

## Redeploy from scratch

See `docs/TESTNET_DEPLOYMENT.md` — build → disposable CLI keys → `scripts/deploy-testnet.mjs` → `scripts/setup-demo.mjs` (SDEX swap + 1,000 USDC deposit) → `scripts/demo-scenario.mjs` (7-step recorded run) → `scripts/verify.mjs`.

## Repository layout

```text
contracts/amana_fund/    # Soroban contract (Rust) + unit tests + Wasm integration tests
packages/contract-client # generated typed TS client for the deployed interface
apps/web/                # the SPA (landing + workspace + public verification)
scripts/                 # deploy / seed / demo scenario / verify / sync (Node ESM)
deployments/testnet/     # deployment.json + demo-run.json (public data only)
docs/                    # product, architecture, contract spec, security, QA, guides
```

## Documentation

- `docs/PRODUCT_BRIEF.md` — product, customers, value proposition
- `docs/ARCHITECTURE.md` — system design, data flow, trust boundaries
- `docs/CONTRACT_SPECIFICATION.md` — every function, error, event, invariant
- `docs/SECURITY.md` — authorization, custody, threat model, risks
- `docs/QA_PLAN.md` — test strategy + executed results
- `docs/DEMO_GUIDE.md` — judge walkthrough, recorded hashes, wallet setup
- `docs/TESTNET_DEPLOYMENT.md` — exact repeatable deployment commands
- `docs/TROUBLESHOOTING.md` · `docs/KNOWN_LIMITATIONS.md`
- `docs/TECHNICAL_DECISIONS.md` (TD-01…TD-18) · `docs/SOURCE_REGISTER.md`
- `docs/INITIAL_WORKSPACE_AUDIT.md` — Phase-0 environment audit

## How Stellar is used

- **USDC on Testnet** as the settlement asset, via the official Stellar Asset Contract (`transfer`, `balance`).
- **Soroban contract** holding the fund, enforcing threshold approvals, reservations, replay protection and atomic execution; typed events power the audit trail.
- **Stellar RPC** for simulation/reads/submission/polling and `getEvents`; **Horizon** for classic steps (trustlines, SDEX path payment used to fund the demo); **Stellar Expert** for public verification links.
- **Wallets**: signing happens in the user's own wallet (Stellar Wallets Kit v2 `signTransaction` + `signAuthEntry`); the app never sees a secret key.

## Honest limits (summary)

- Testnet only · policy fixed at deployment (no signer rotation) · allocation caps are display metadata, not on-chain enforcement · no document uploads · admin-only request creation and cancellation · no hosted URL (run locally) · not audited, not production custody, not a legal-compliance tool.
- Demo signatory keys are disposable and held by the deployment operator (CLI identity store, outside the repo); anyone can still execute a fully-approved payment (permissionless by design) and verify everything read-only.
- Full list: `docs/KNOWN_LIMITATIONS.md`.

## License

Source provided for the Stellar Hacks: Full Orbit submission. No warranty; Testnet demonstration only.

