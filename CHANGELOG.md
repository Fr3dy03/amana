# Changelog

All notable changes to AMANA are recorded here. The project has not cut tagged releases;
the entries describe the Testnet prototype history.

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
