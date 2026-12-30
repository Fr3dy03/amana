# Changelog

All notable changes to AMANA are recorded here. The project has not cut tagged releases;
the entries describe the Testnet prototype history.

## Unreleased — Vercel deployment configuration (2026-12-30)

- Added a root `vercel.json` (install, build, output `apps/web/dist`, SPA rewrite) so importing
  the repository on Vercel needs no settings; documented in the README and the deployment guide.
- `apps/web` compiles the TypeScript contract client in its own `prebuild`/`predev` hooks and ships
  `apps/web/vercel.json` with the SPA rewrite, because Vercel selects `apps/web` as the project
  root for this monorepo; a clean checkout now builds with no extra Vercel settings.
- Deployed the web app on Vercel: https://amana-weld.vercel.app/ (main branch). Live check: all 13 routes rendered chain
  data, deep links and `amana_fund.wasm` served, zero console errors.

## Unreleased — in-app deployment and browser wallet QA (2026-12-30)

- Fund setup can now deploy and initialize a fund from the browser: the connected wallet signs
  the Wasm upload, contract creation and initialization and becomes the administrator. The app
  remembers a locally deployed fund per browser and can switch back to the bundled demo fund.
- Added a dev-only local signer module and `scripts/wallet-e2e.mjs`: a Chrome harness that runs
  the wallet flows through the real UI (deploy, deposit, request, cancel, two approvals, execute)
  and writes `deployments/testnet/wallet-run.json`.
- `scripts/verify.mjs` now also re-checks request #4 (the cancelled UI-exercise request) and the
  wallet-run hashes: 40 verified transactions in `verification.json`.
- `scripts/sync-wasm.mjs` (`npm run wasm:sync`) copies the compiled Wasm into
  `apps/web/public` for in-app deployment.
- Fixed the Wasm upload in `deploy-testnet.mjs` and the browser deploy: Soroban simulation of an
  upload reports no write footprint, so the SDK needs `signAndSend({ force: true })`.

## Unreleased — repository documentation and quality pass (2026-12-29)

- Rewrote the root README for product reviewers, technical judges and developers.
- Reorganised `docs/` into one canonical document per topic and added the missing
  product, system design, authorization, lifecycle, data model, custody, privacy,
  testing, deployment, API and implementation-status documents.
- Added Mermaid diagrams in `docs/diagrams/` and architecture decision records in
  `docs/adr/`.
- Added `deployments/testnet/verification.json` with the verified transaction evidence.
- Added repository quality files (`.editorconfig`, `.env.example`, `.nvmrc`,
  `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, this changelog) and lightweight
  GitHub Actions workflows.
- Added `npm run docs:check` to validate Markdown links, images and Mermaid blocks.
- Removed tracked scratch logs (`preview3.err`, `preview3.out`) and ignored local scratch
  files.

## 0.1.0 — Testnet prototype (2026-12-29)

### Added

- `amana_fund` Soroban contract: one community fund, immutable allowlist of approved
  Stellar Asset Contracts (USDC + EURC), per-asset balances, reservations and totals,
  designated signatory approvals (2-of-3 in the demo), threshold-enforced permissionless
  execution, admin-only cancellation, typed events and views.
- 23 Rust unit tests and 2 Wasm integration tests.
- Generated TypeScript contract client (`packages/contract-client`).
- React web app: landing, dashboard, fund overview with wallet-signed deposit panel,
  allocations, disbursement requests, request detail with signatory approvals, activity
  audit trail with CSV export, wallet-free public verification page, guide and a
  12-page documentation portal.
- Public Testnet deployment: contract
  `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3` with recorded USDC and EURC
  deposits, approvals and payouts.
- Deployment, demo and verification scripts (`scripts/`) plus read-only
  `npm run e2e:verify`.
