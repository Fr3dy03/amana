# AMANA

**One fund. Multiple currencies. Accountable decisions. Verifiable payments.**

AMANA is a community fund management and settlement platform built on Stellar. A Soroban contract enforces the fund's rules: an immutable asset allowlist, per-asset balances and reservations, designated signatories with a fixed approval threshold, and execution only in the request's own asset.

This is a Stellar Testnet prototype. Demo USDC/EURC have no monetary value; all names and allocations are fictional demonstration data; it is not a regulated financial service.

## The problem

Community development funds run on three loosely connected steps: a committee records a decision, signatories authorise informally, and a payment is made by whoever holds the account. A dashboard can show "approved" while nothing enforces the required signatures — and when a fund receives more than one currency, loose bookkeeping can quietly mix them.

## The solution

- One **fund contract** holds the approved stablecoins (official Testnet USDC and EURC Stellar Asset Contracts — no Amana token).
- The **asset allowlist is immutable** and identified by **SAC contract address** (not by asset code). An asset named "USDC" from another issuer is not accepted.
- The **administrator** creates disbursement requests in an approved asset; amounts are **reserved per asset** (`available = balance − reserved`).
- **Designated signatories** approve one at a time, each in their own wallet transaction; the contract records who signed, rejects duplicates and non-signatories. The same rule applies to every approved asset.
- **Execution refuses below the threshold** (`ThresholdNotMet`). At the threshold, the contract pays the stored recipient the stored amount **in the request's own asset** — once (`NotPending` on replay).
- **No conversion, no netting**: USDC and EURC have independent balances, reservations and totals. Nothing is summed across currencies.
- Every deposit, request, approval, payment and cancellation is a Testnet transaction with a public hash, shown throughout the UI and on Stellar Expert.

## Core features

- **Landing** — live lifecycle console stepping through the recorded on-chain run, problem statement, four-step explainer, multi-currency section, accountability section, FAQ, and links to the workspace, public verification and docs.
- **Dashboard** — per-asset balance cards (USDC, EURC): balance, available, reserved, disbursed; pending requests; financial position per asset; recent activity.
- **Fund** — per-asset settlement cards (code, name, issuer, SAC address, network, decimals, balance, reserved, available, issuer-control notes), a **wallet-signed deposit panel** (pick USDC or EURC, enter an amount, sign in your wallet — the deposit is recorded in that asset's lane only), configuration, signatories, deployment provenance.
- **Fund setup** — the fund's configuration in plain language plus a guided new-fund workflow: name, administrator, signatories, threshold and currencies are validated, then exported as `fund-setup.json` together with the deploy commands (`node scripts/deploy-testnet.mjs --check-config|--config <file>`).
- **Getting started** — a dismissible onboarding card for visitors without a wallet: which wallets are supported, Friendbot for test XLM, roles, and links; observers get a one-line note about what their wallet can do.
- **Allocations** — USDC planning budgets reconciled with on-chain USDC spent/reserved per category (plan is display metadata).
- **Requests** — create with asset selector (contract allowlist only), recipient trustline pre-flight, list/filter by status and asset; detail page shows the asset prominently, per-signatory approval state, approve/execute/cancel actions, payment proof.
- **Activity** — audit trail rebuilt from contract events with asset column and filter, CSV export with asset columns (`asset_code`, `asset_contract`, `amount`, `amount_base_units`).
- **Routes** — workspace: `/dashboard`, `/fund`, `/fund/setup`, `/allocations`, `/disbursements`, `/disbursements/new`, `/disbursements/:id`, `/activity`. Public: `/`, `/verify`, `/docs`, `/docs/:slug`, `/guide`. The `/app`, `/app/funds`, `/app/funds/:id`, `/app/disbursements`, `/app/disbursements/new`, `/app/disbursements/:id` and `/app/activity` paths redirect to the matching workspace pages.
- **Public verification** — wallet-free page with per-asset balances, invariants, deposits by asset, disbursements by currency, each signatory approval shown with the signer address and approval transaction hash, issuer-control notes, Stellar Expert links.
- **Docs portal (`/docs`)** — 12 documentation pages with search, table of contents, previous/next navigation, SVG diagrams, and the deployed-contract bar.
- **Guide** — judge walkthrough, recorded hashes, re-run instructions.

## How it works

```mermaid
flowchart TD
    Browser["Browser SPA"] --> RPC["Stellar RPC"]
    Browser --> Wallets["Stellar Wallets Kit v2 wallets"]
    RPC --> Contract["amana_fund contract"]
    Contract --> Assets["Approved asset SAC lanes"]
    Browser --> UI["Dashboard, Fund, Requests, Activity, Verify"]
```

1. **Deposit** — a donor signs a `deposit(asset, from, amount)` transaction; the contract pulls the tokens via the asset SAC and records the asset's deposited total.
2. **Create** — the admin signs `create_disbursement(...)`; the contract validates the amount against that asset's available balance and reserves it in that asset's lane.
3. **Approve** — each designated signatory signs `approve_disbursement(signer, id)` in their own transaction; duplicates and non-signatories are rejected.
4. **Execute** — once the threshold is met, `execute_disbursement(id)` is permissionless; the contract pays the stored recipient the stored amount in the request's own asset.
5. **Audit** — the UI rebuilds the trail from contract events; every row links to Stellar Expert.

## Why Stellar is used

- **USDC + EURC on Testnet** as settlement assets, via their official Stellar Asset Contracts (`transfer`, `balance`, `decimals`).
- **Soroban contract** holding the fund, enforcing the asset allowlist, threshold approvals, per-asset reservations, replay protection and atomic execution; typed events power the audit trail.
- **Stellar RPC** for simulation/reads/submission/polling and `getEvents`; **Horizon** for classic steps (trustlines, balances, the SDEX swap used to fund the demo, recipient pre-flight checks); **Stellar Expert** for public verification links.
- **Wallets**: signing happens in the user's own wallet (Stellar Wallets Kit v2 `signTransaction` + `signAuthEntry`); the app never sees a secret key. Supported wallets: Varial, xBull, Albedo, LOBSTR, Hana, Rabet.

## Multi-stablecoin

| Asset | Issuer | SAC contract | Decimals | Issuer auth revocable | Notes |
|---|---|---|---|---|---|
| USDC | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` | 7 | yes | Issuer-controlled on Testnet. |
| EURC | `GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` | `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` | 7 | no | Issuer-controlled on Testnet. |

Amana does not guarantee redeemability or a peg for either asset.

## Try it on Testnet

- The app runs locally: `npm install`, then `npm run dev`.
- Live Testnet deployment (public data only): `deployments/testnet/deployment.json`.
- Re-check the recorded run: `npm run e2e:verify`.

## Screenshots

| Page | File |
|---|---|
| Landing | [docs/screenshots/amana-landing.png](docs/screenshots/amana-landing.png) |
| Landing (full) | [docs/screenshots/amana-landing-full.png](docs/screenshots/amana-landing-full.png) |
| Dashboard | [docs/screenshots/amana-dashboard.png](docs/screenshots/amana-dashboard.png) |
| Fund deposit | [docs/screenshots/amana-fund-deposit.png](docs/screenshots/amana-fund-deposit.png) |
| Fund setup | [docs/screenshots/amana-fund-setup.png](docs/screenshots/amana-fund-setup.png) |
| Requests | [docs/screenshots/amana-requests.png](docs/screenshots/amana-requests.png) |
| Request detail | [docs/screenshots/amana-request-detail.png](docs/screenshots/amana-request-detail.png) |
| Request pending | [docs/screenshots/amana-request-pending.png](docs/screenshots/amana-request-pending.png) |
| Allocations | [docs/screenshots/amana-allocations.png](docs/screenshots/amana-allocations.png) |
| Activity | [docs/screenshots/amana-activity.png](docs/screenshots/amana-activity.png) |
| Verify | [docs/screenshots/amana-verify.png](docs/screenshots/amana-verify.png) |
| Verify approvals | [docs/screenshots/amana-verify-approvals.png](docs/screenshots/amana-verify-approvals.png) |
| New request | [docs/screenshots/amana-new-request.png](docs/screenshots/amana-new-request.png) |
| Mobile landing | [docs/screenshots/mobile-landing.png](docs/screenshots/mobile-landing.png) |
| Mobile dashboard | [docs/screenshots/mobile-dashboard.png](docs/screenshots/mobile-dashboard.png) |
| Mobile requests | [docs/screenshots/mobile-requests.png](docs/screenshots/mobile-requests.png) |
| Mobile verify | [docs/screenshots/mobile-verify.png](docs/screenshots/mobile-verify.png) |
| Docs overview | [docs/screenshots/docs-overview.png](docs/screenshots/docs-overview.png) |
| Docs payment flow | [docs/screenshots/docs-payment-flow.png](docs/screenshots/docs-payment-flow.png) |
| Docs authorization | [docs/screenshots/docs-authorization.png](docs/screenshots/docs-authorization.png) |
| Docs multi-asset | [docs/screenshots/docs-multi-asset.png](docs/screenshots/docs-multi-asset.png) |
| Docs testnet | [docs/screenshots/docs-testnet.png](docs/screenshots/docs-testnet.png) |
| Docs developers | [docs/screenshots/docs-developers.png](docs/screenshots/docs-developers.png) |

## Technology stack

- Node >= 22.12 (see `.nvmrc`), npm workspaces.
- Frontend: React 19, TypeScript (strict), Vite, Tailwind v4, React Router 7.
- Stellar: JavaScript SDK (@stellar/stellar-sdk ^17.5.0), Stellar Wallets Kit v2.
- Contract: Rust, Soroban SDK, built with the Stellar CLI.
- Tests: Rust `cargo test` (23 unit + 2 wasm tests), Node scripts, `npm run docs:check`.

## Repository structure

```text
apps/web            React frontend (pages, services, docs portal)
packages/contract-client
scripts             Node ESM scripts (deploy, setup, demo, verify, docs check)
contracts/amana_fund  Soroban contract (Rust)
deployments/testnet  deployment.json, verification.json
docs                documentation set, diagrams, ADRs
.github/workflows   CI workflows
```

## Install and quick start

Requirements: Node >= 22.12, npm, Rust toolchain, Stellar CLI 30 (only for contract builds/tests).

```bash
npm install
npm run dev
```

Other entry points: `npm run build`, `npm run typecheck`, `npm run contract:build`, `npm run contract:test`, `npm run contract:test:wasm`, `npm run e2e:verify`, `npm run docs:check`.

## Testing

- `npm run typecheck`
- `npm run build`
- `npm run contract:test` (23 unit tests)
- `npm run contract:test:wasm` (2 wasm tests; needs `npm run contract:build` first)
- `npm run e2e:verify` (read-only on-chain verification)
- `npm run docs:check`

## Deployment and verification

- Deployment manifest: [deployments/testnet/deployment.json](deployments/testnet/deployment.json)
- Transaction evidence: [deployments/testnet/verification.json](deployments/testnet/verification.json)
- Deployment guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

## Documentation

Full index: [docs/README.md](docs/README.md). Key docs: [docs/PRODUCT.md](docs/PRODUCT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/MULTI_STABLECOIN.md](docs/MULTI_STABLECOIN.md), [docs/AUTHORIZATION.md](docs/AUTHORIZATION.md), [docs/PAYMENT_LIFECYCLE.md](docs/PAYMENT_LIFECYCLE.md), [docs/DATA_MODEL.md](docs/DATA_MODEL.md), [docs/CUSTODY_AND_TRUST.md](docs/CUSTODY_AND_TRUST.md), [docs/PRIVACY.md](docs/PRIVACY.md), [docs/TESTING.md](docs/TESTING.md), [docs/API_REFERENCE.md](docs/API_REFERENCE.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md), [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md), [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

## Known limitations

- Testnet only; no production custody. Full list: [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).
- EURC demo amounts are scaled to Circle's Testnet faucet (20 EURC per claim): 10.4 EURC deposited / 5.2 EURC paid in total (0.4 / 0.2 pilot + 10 / 5 faucet-funded).
- No currency conversion or FX; each asset is independently denominated.
- Policy is fixed at deployment (no signer rotation); the asset allowlist is immutable.
- New funds deploy through the CLI (`/fund/setup` validates the setup file and prints the commands; it does not deploy from the browser).
- No hosted URL; run locally.
- Browser-wallet signing is implemented but not browser-verified end to end.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Pending items

- Public repository URL: not set (no remote configured).
- Hosted URL: not available; run locally.
- License: not chosen (licensing terms are unknown).
- Demo video: not recorded.
