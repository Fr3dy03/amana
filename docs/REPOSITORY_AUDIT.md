# AMANA repository audit

This page records what the repository actually contains. Every claim is backed by the files in the repository.

## Repository layout

- `apps/web` — React 19 + TypeScript (strict) + Vite + Tailwind v4 frontend: pages for Landing, Dashboard, Fund, Allocations, Disbursements, NewDisbursement, DisbursementDetail, Activity, Verify and Guide; services for chain reads, transactions, wallets, events, CSV and formatting; a docs portal at `/docs`.
- `packages/contract-client` — typed Soroban contract client generated from the contract spec.
- `scripts` — Node ESM scripts: `deploy-testnet.mjs`, `setup-demo.mjs`, `demo-scenario.mjs`, `verify.mjs`, `eurc-claims.mjs`, `sync-deployment.mjs`, `check-docs.mjs` and shared helpers in `scripts/lib/common.mjs`.
- `contracts/amana_fund` — Rust Soroban contract (source in `src/lib.rs`, tests in `src/test.rs`).
- `deployments/testnet` — deployment manifest (`deployment.json`) and transaction evidence (`verification.json`).
- `docs` — the documentation set, with `diagrams/` and `adr/`.
- Root quality files: `package.json`, `.nvmrc`, `.editorconfig`, `.env.example`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`.

## Tooling (verified locally)

- Node v24.20.0, npm 11.19.0 (engines: node >= 22.12; `.nvmrc` pins 24).
- rustc/cargo 1.98.1; Stellar CLI 30.0.1.
- Wasm target `wasm32v1-none` is installed locally; note that a plain `cargo build --target wasm32v1-none --release` does not work for this contract, the Stellar CLI command `stellar contract build` is required.

## Commands

| Command | What it runs |
|---|---|
| `npm run dev` | Start the frontend dev server (builds the contract client first). |
| `npm run build` | Typecheck and build the frontend (builds the contract client first). |
| `npm run typecheck` | TypeScript check for the web workspace. |
| `npm run contract:build` | Build the contract Wasm with the Stellar CLI. |
| `npm run contract:test` | Rust unit tests (23 tests). |
| `npm run contract:test:wasm` | Wasm integration tests (2 tests; requires the Wasm build first). |
| `npm run e2e:verify` | Read-only on-chain verification of the recorded demo. |
| `npm run e2e:demo` | Re-run the demo scenario script. |
| `npm run docs:check` | Validate all Markdown links, anchors, images and code fences. |

## Tests

- Contract unit tests: 23 (`cargo test` in `contracts/amana_fund`).
- Wasm integration tests: 2 (`cargo test --features wasm-tests` in `contracts/amana_fund`).
- Frontend: `npm run typecheck` and `npm run build`.
- Docs: `npm run docs:check`.

## Deployment and verification

- `deployments/testnet/deployment.json` records the contract id, asset SACs, accounts and policy.
- `deployments/testnet/verification.json` records all 40 verified transactions with hash, ledger and explorer URL (rewritten by `npm run e2e:verify`).
- `npm run e2e:verify` re-checks the recorded hashes against RPC and re-reads contract state.

## Honest limits

- Testnet only; no production custody.
- Browser-wallet signing is implemented but not browser-verified end to end.
- EURC demo amounts are scaled to Circle's faucet (20 EURC per claim): 10.4 deposited / 5.2 paid in total.
