# AMANA

**One fund. Multiple currencies. Accountable disbursements.**

Amana is a multi-stablecoin community fund management and settlement platform built on Stellar. Community fund administrators receive, allocate and disburse **approved stablecoins (USDC and EURC)** while a Soroban contract enforces the committee's signatory approval rules (2-of-3 in the live demo fund).

**This is a Stellar Testnet prototype.** Demo USDC/EURC have no monetary value; all names and allocations are fictional demonstration data; it is not a regulated financial service.

## The problem

Community development funds run on three loosely connected steps: a committee records a decision, signatories authorise informally, and a payment is made by whoever holds the account. A dashboard can show "approved" while nothing enforces the required signatures — and when a fund receives more than one currency, loose bookkeeping can quietly mix them.

## The solution

- One **fund contract** holds the approved stablecoins (official Testnet USDC and EURC SACs — no Amana token).
- The **asset allowlist is immutable** and identified by **SAC contract address** (not by asset code). An asset named "USDC" from another issuer is not accepted.
- The **administrator** creates disbursement requests in an approved asset; amounts are **reserved per asset** (`available = balance − reserved`).
- **Designated signatories** approve one at a time, each in their own wallet transaction; the contract records who signed, rejects duplicates and non-signatories. The same rule applies to every approved asset.
- **Execution refuses below the threshold** (`ThresholdNotMet`). At the threshold, the contract pays the stored recipient the stored amount **in the request's own asset** — once (`NotPending` on replay).
- **No conversion, no netting**: USDC and EURC have independent balances, reservations and totals. Nothing is summed across currencies.
- Every deposit, request, approval, payment and cancellation is a Testnet transaction with a public hash, shown throughout the UI and on Stellar Expert.

## Live deployment (Stellar Testnet, public data only — `deployments/testnet/deployment.json`)

| | |
|---|---|
| Fund contract | `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3` |
| USDC (Circle, official Testnet) | issuer `GBBD47IF…RFLA5` · SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` · 7 decimals |
| EURC (Circle, official Testnet) | issuer `GB3Q6QDZ…O7VTC3NM2ZTVO` · SAC `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` · 7 decimals |
| Policy | admin + 3 signatories, threshold **2** (fixed at init) |
| Wasm | sha256 `3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205` (19,596 bytes) |
| Fund state | USDC: **400.00** balance (600 deposited, 200 disbursed) · EURC: **0.20** balance (0.40 deposited, 0.20 disbursed) |

Key transactions (confirmed on Testnet; re-check with `npm run e2e:verify`):

- deploy: `2dbbfc03a9bcb050d5dec03d8e54393bf728f3ad0388db2dd82cb0b499de2274`
- initialize (USDC + EURC allowlist): `58d5f9ff1d327845a96abc3471685508a5d0e7ad1bcf65c4365af1f736eea87a`
- **deposit 600 USDC:** `b13968aa257ebae3acbb18144e412fedb68d6f27db7367dce78f8accfe259a38`
- **USDC request #1** (200 USDC, Borehole Pump Repair): create `55d62aa495b4aa276facd71e6f41158c6ff0c08fa67e0fc037dcbbd0ec8f2c25` · approve A `8fbcc7f3…29084` · approve B `19fe148b…20680` · **execute `a39517ad42c1b66e22dad79dbf2ec98b8e7ce82654518524112670afad69dc1f`**
- **EURC funding:** the Circle faucet is in a major outage (no EURC moved since 2026-12-08), so the admin bought a small EURC amount on the SDEX with USDC: 50 USDC → 0.46 EURC, tx `dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557`.
- **EURC deposit 0.4:** `94cc2dbeae9daf9d78310a5eaccd65b345705f1ed62bf6f1f61ed14dd3afee25`
- **EURC request #2** (0.2 EURC, Community Equipment): create `f4762bf69c7559d40fc5b270a2bf45197e569eb552a7132484ee8c92c01bef7b` · approve A `186ef8df…f120f1` · approve B `77932417…4c9d65` · **execute `b21144857176b39d34a630d3db986c89251da1555e04facbd7f239cee105dc85`**
- **Cross-asset protection:** a 1.2 EURC request was refused (`InsufficientAvailable`) while 400 USDC sat in the contract.

## Core features

- **Landing** — live lifecycle console stepping through the recorded on-chain run, problem statement, four-step explainer, multi-currency section, accountability section, FAQ, and links to the workspace, public verification and docs.
- **Dashboard** — per-asset balance cards (USDC, EURC): balance, available, reserved, disbursed; pending requests; financial position per asset; recent activity.
- **Fund** — per-asset settlement cards (code, name, issuer, SAC address, network, decimals, balance, reserved, available, issuer-control notes), a **wallet-signed deposit panel** (pick USDC or EURC, enter an amount, sign in your wallet — the deposit is recorded in that asset's lane only), configuration, signatories, deployment provenance.
- **Allocations** — USDC planning budgets reconciled with on-chain USDC spent/reserved per category (plan is display metadata).
- **Requests** — create with asset selector (contract allowlist only), recipient trustline pre-flight, list/filter by status and asset; detail page shows the asset prominently, per-signatory approval state, approve/execute/cancel actions, payment proof.
- **Activity** — audit trail rebuilt from contract events with asset column and filter, CSV export with asset columns (`asset_code`, `asset_contract`, `amount`, `amount_base_units`).
- **Routes** — workspace: `/dashboard`, `/fund`, `/allocations`, `/disbursements`, `/disbursements/new`, `/disbursements/:id`, `/activity`. Public: `/`, `/verify`, `/docs`, `/docs/:slug`, `/guide`. The `/app`, `/app/funds`, `/app/funds/:id`, `/app/disbursements`, `/app/disbursements/new`, `/app/disbursements/:id` and `/app/activity` paths redirect to the matching workspace pages.
- **Public verification** — wallet-free page with per-asset balances, invariants, deposits by asset, disbursements by currency, each signatory approval shown with the signer address and approval transaction hash, issuer-control notes, Stellar Expert links.
- **Docs portal (`/docs`)** — 12 documentation pages with search, table of contents, previous/next navigation, SVG diagrams, and the deployed-contract bar.
- **Guide** — judge walkthrough, recorded hashes, re-run instructions, honest limitations.

## Tech stack

| Layer | Choice |
|---|---|
| Contract | Rust, `soroban-sdk` 30.1, `wasm32v1-none`, Stellar CLI 30.0.1 |
| Assets | Official Testnet USDC + EURC Stellar Asset Contracts (no new token) |
| Frontend | Vite 8 · React 19 · TypeScript (strict) · Tailwind v4 · React Router 7 · lucide-react |
| Stellar SDK | `@stellar/stellar-sdk` 17.5 (RPC simulate/assemble/send/poll; `getEvents`) |
| Wallet | Stellar Wallets Kit v2.8 (Varial, xBull, Albedo, LOBSTR, Hana, Rabet) |
| Typed client | generated via `stellar contract bindings typescript` from the compiled Wasm → `packages/contract-client` |
| Scripts | Node ESM + `@stellar/stellar-sdk` (`scripts/`) |

## Run it

```bash
npm install          # installs workspaces + builds @amana/contract-client (predev/prebuild hook)
npm run dev          # http://localhost:5173 — live against Stellar Testnet RPC
# or production preview:
npm run build && npm run preview   # http://localhost:4173
```

No configuration required — contract + asset addresses are public constants in `apps/web/src/config/deployment.json`.

## Test & verify

```bash
npm run contract:test        # 23 Rust unit tests (allowlist, per-asset accounting, cross-asset protection, auth)
npm run contract:build       # builds the Wasm artifact (wasm32v1-none)
npm run contract:test:wasm   # 2 tests against the compiled Wasm
npm run typecheck            # strict tsc across the web app
npm run build                # contract-client + typecheck + production bundle
npm run e2e:verify           # re-checks contract state, asset metadata, invariants and every recorded tx hash
```

## Redeploy from scratch

See `docs/TESTNET_DEPLOYMENT.md` — build → disposable CLI keys → `scripts/deploy-testnet.mjs` → `scripts/setup-demo.mjs` (trustlines, EURC sweep, SDEX swap, per-asset deposits) → `scripts/demo-scenario.mjs` (USDC/EURC/cross-asset run) → `scripts/verify.mjs`.

## Repository layout

```text
contracts/amana_fund/    # Soroban contract (Rust) + unit tests + Wasm integration tests
packages/contract-client # generated typed TS client for the deployed interface
apps/web/                # the SPA (landing + workspace + public verification)
scripts/                 # deploy / setup / demo scenario / verify / sync / eurc-claims (Node ESM)
deployments/testnet/     # deployment.json + demo-run.json (public data only)
docs/                    # product, architecture, asset registry, security, QA, guides
```

## Documentation

- `docs/PRODUCT_BRIEF.md` — product, customers, value proposition
- `docs/ARCHITECTURE.md` — system design, data flow, trust boundaries
- `docs/MULTI_ASSET_ARCHITECTURE.md` — multi-stablecoin architecture (registry, per-asset accounting, no-FX scope)
- `docs/MULTI_ASSET_UPGRADE_AUDIT.md` — audit of single-asset assumptions and upgrade plan
- `docs/ASSET_REGISTRY.md` · `docs/ASSET_VERIFICATION.md` — verified USDC/EURC identities and how they were checked
- `docs/CONTRACT_SPECIFICATION.md` — every function, error, event, invariant
- `docs/SECURITY.md` — authorization, custody, issuer risk, threat model
- `docs/QA_PLAN.md` · `docs/MULTI_ASSET_TEST_RESULTS.md` — test strategy and executed results
- `docs/DEMO_GUIDE.md` — judge walkthrough, recorded hashes, wallet setup
- `docs/TESTNET_DEPLOYMENT.md` — exact repeatable deployment commands
- `docs/INTEGRATION_GUIDE.md` — data model, services, event schema for integrators
- `docs/KNOWN_LIMITATIONS.md` · `docs/TROUBLESHOOTING.md`
- `docs/FINAL_PROJECT_AUDIT.md` — final audit with status and evidence for every requirement
- `docs/PROJECT_COMPLETION_CHECKLIST.md` — P0/P1/P2 checklist with evidence and remaining actions
- `docs/HACKATHON_SUBMISSION.md` — submission pack: description, links, contract and transaction evidence, 3-minute demo script

## How Stellar is used

- **USDC + EURC on Testnet** as settlement assets, via their official Stellar Asset Contracts (`transfer`, `balance`, `decimals`).
- **Soroban contract** holding the fund, enforcing the asset allowlist, threshold approvals, per-asset reservations, replay protection and atomic execution; typed events power the audit trail.
- **Stellar RPC** for simulation/reads/submission/polling and `getEvents`; **Horizon** for classic steps (trustlines, balances, SDEX path payment used to fund the demo, recipient pre-flight checks); **Stellar Expert** for public verification links.
- **Wallets**: signing happens in the user's own wallet (Stellar Wallets Kit v2 `signTransaction` + `signAuthEntry`); the app never sees a secret key.

## Honest limits (summary)

- Testnet only · policy fixed at deployment (no signer rotation) · asset allowlist immutable (new asset needs a new deployment) · no FX or combined valuation · allocation caps are display metadata · admin-only request creation and cancellation · no hosted URL (run locally) · not audited, not production custody.
- Issuer-controlled assets: USDC on Testnet has revocable authorisation; recipients need a trustline for the selected asset; Amana does not guarantee redeemability or a peg.
- **EURC demo amounts are small** (0.40 deposited, 0.20 paid) because Circle's Testnet faucet is down and SDEX liquidity for EURC is thin. Full list: `docs/KNOWN_LIMITATIONS.md`.
- **Browser-wallet signing is implemented but not browser-verified end to end**: deposit, approve, execute and create actions use the existing Stellar Wallets Kit flow and the generated typed client, and the contracts reject unauthorized calls, but the recorded Testnet run was executed with CLI keys via `scripts/`. No wallet extension was available in the test browser.
- **Unauthorized execution evidence**: an under-threshold execution is refused at Soroban simulation (`ThresholdNotMet`) before submission, so there is no failed on-chain transaction; evidence is the simulation error, the unchanged contract state, and Rust unit tests.

## License

Source provided for the Stellar Hacks: Full Orbit submission. No warranty; Testnet demonstration only.
