# AMANA — Implementation status

Status of each part of the system as of 2026-12-29. Nothing here exceeds what is actually implemented in the repository.

## 1. Frontend (apps/web)

- React 19 + TypeScript (strict) + Vite + Tailwind CSS v4.
- Routes: `/`, `/dashboard`, `/fund`, `/allocations`, `/disbursements`, `/disbursements/new`, `/disbursements/:id`, `/activity`, `/verify`, `/guide`, `/docs`, `/docs/:slug`.
- Pages: Landing, Dashboard, Fund, Allocations, Disbursements, NewDisbursement, DisbursementDetail, Activity, Verify, Guide.
- Services: `stellar.ts`, `wallet.tsx`, `tx.ts`, `events.ts`, `csv.ts`, `assets.ts`, `config.ts`, `describe.ts`, `format.ts`, plus `categories.ts` and hooks in `useChainData.tsx`.
- Build checks run via `npm run typecheck` (tsc --noEmit) and `npm run build` (tsc --noEmit + vite build).

## 2. Contract client (packages/contract-client)

- Typed Soroban client package built with `npm run build --workspace @amana/contract-client`.
- Used by the web app as `@amana/contract-client`.

## 3. Contract (contracts/amana_fund)

- Rust, soroban-sdk, Wasm target `wasm32v1-none`.
- Deployed to Stellar Testnet: contract `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3`; wasm sha256 `3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205`.
- Unit tests: 23 (`npm run contract:test`).
- Wasm tests: 2 (`npm run contract:test:wasm`; requires `npm run contract:build` first because the Wasm tests link the built Wasm).
- Note: plain `cargo build --target wasm32v1-none --release` fails; use `npm run contract:build`.

## 4. Scripts (scripts/)

- `deploy-testnet.mjs`, `setup-demo.mjs`, `demo-scenario.mjs`, `verify.mjs`, `eurc-claims.mjs`, `sync-deployment.mjs`, `check-docs.mjs`.

## 5. CI (.github/workflows/)

- `frontend-ci.yml`: checkout, Node from `.nvmrc`, `npm ci`, typecheck, build.
- `contract-ci.yml`: Rust stable + clippy/fmt, `wasm32v1-none` target, Stellar CLI install, contract build, unit tests, wasm tests.
- `documentation-check.yml`: checkout, Node from `.nvmrc`, `npm run docs:check`.

## 6. Deployment artifacts

- `deployments/testnet/deployment.json`, `deployments/testnet/verification.json` (40 transaction records, rewritten by `npm run e2e:verify`).
- Demo recorded on Testnet: USDC 600 deposited / 200 paid; EURC 10.4 deposited / 5.2 paid (0.4 / 0.2 pilot + 10 / 5 faucet-funded).

## 7. Documentation

- `docs/` with this index at `docs/README.md`; Mermaid diagrams in `docs/diagrams/`; ADRs in `docs/adr/`.
- Validation: `npm run docs:check`.

## Honest limits

- Stellar Testnet only; no Mainnet deployment.
- EURC amounts in the demo are scaled to Circle's faucet limit of 20 EURC per claim (10.4 deposited / 5.2 paid in total).
- Browser-wallet end-to-end verification is not recorded.
- The under-threshold execute refusal is a simulation (`ThresholdNotMet`), not a failed transaction.
