# AMANA — System design

This page describes the design of the AMANA system from the repository's actual structure.

## Design goals

1. Financial rules live on-chain, in the `amana_fund` Soroban contract.
2. The frontend is a thin client: it reads chain state, assembles transactions and signs them in the user's wallet.
3. Each approved asset is an independent lane: no conversion, no netting, no combined totals.
4. The demo is reproducible on Testnet with disposable keys and recorded transaction hashes.

## Frontend design (apps/web)

Pages (React Router): `/` Landing, `/dashboard`, `/fund`, `/allocations`, `/disbursements`, `/disbursements/new`, `/disbursements/:id`, `/activity`, `/verify`, `/guide`, `/docs`, `/docs/:slug`.

Services (apps/web/src/services):

| Module | Design role |
|---|---|
| `stellar.ts` | Read helpers over the Soroban client (`fetchFundConfig`, `fetchStats`, `fetchAssetStats`, `fetchDisbursement`, `fetchAllDisbursements`, `fetchApprovals`), `describeError`, `checkRecipientAsset` (Horizon pre-flight). |
| `wallet.tsx` | Wallet connection via Stellar Wallets Kit v2 (`signTransaction`, `signAuthEntry`); the app never sees a secret key. |
| `tx.ts` | `runTx` lifecycle: simulate → sign → submit → poll; a tx is confirmed only on SUCCESS. |
| `events.ts` | Fetch and decode contract events into audit events. |
| `csv.ts` | Build the audit CSV (columns: `timestamp_utc`, `record_type`, `disbursement_id`, `asset_code`, `asset_contract`, `amount`, `amount_base_units`, `status`, `actor`, `recipient`, `category`, `purpose`, `resolution_ref`, `tx_hash`, `explorer_url`). |
| `assets.ts` | Asset registry from the deployment manifest; amount formatting/parsing per asset decimals. |
| `config.ts` | Public deployment constants and fund display metadata. |
| `describe.ts`, `format.ts` | Plain-language event descriptions and address/hash/date formatting plus explorer link helpers. |

Hooks: `useChainData` (apps/web/src/hooks/useChainData.tsx) refreshes fund, stats, disbursements and events every 15 s.

## Contract design (contracts/amana_fund)

Single contract `AmanaFund` with:

- `initialize` — fixed admin, immutable asset allowlist (SAC addresses), signatories and threshold. Each asset is probed via `decimals()`.
- State — fund config, disbursement records, per-request approval records, per-asset deposit/paid/reserved counters, dedupe fingerprints.
- Guards — authorization via `require_auth` and explicit registry checks; per-asset availability `available = balance − reserved`; duplicate request guard (asset-scoped); replay protection via status transitions.
- Effects-before-interactions for execution: the request is marked Paid and its reservation released before the token transfer; a reverting transfer reverts the whole invocation, so the new state is only persisted when the tokens actually moved.
- Typed `#[contractevent]` events for every state change.

Full reference: `docs/CONTRACT_SPECIFICATION.md`.

## Scripts design (scripts)

- `deploy-testnet.mjs` — upload Wasm, deploy, initialize, write the deployment manifest.
- `setup-demo.mjs` — trustlines, EURC faucet sweep, SDEX swap, per-asset deposits.
- `demo-scenario.mjs` — scenario A (USDC), scenario B (EURC), scenario C (cross-asset refusal).
- `verify.mjs` — read-only verification of allowlist, SAC metadata, per-asset invariants and every recorded tx hash; rewrites `deployments/testnet/verification.json` when every check passes.
- `deposit-asset.mjs` — deposit an approved asset (USDC or EURC) from the admin wallet into the fund and record it in the manifest.
- `eurc-claims.mjs` — prepare disposable EURC faucet claim addresses (`generate`, `list`) and sweep claimed EURC to the admin (`sweep`).
- `sync-deployment.mjs` — copy the deployment manifest into the web app config.
- `check-docs.mjs` — Markdown link/anchor/image/fence validation.

## Docs design

`docs/` is the canonical documentation set (index at `docs/README.md`), with `diagrams/` (Mermaid) and `adr/` (architecture decision records). The in-app docs portal at `/docs` is separate and served from `apps/web/src/docs`.

## Design decisions

See [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) and the ADRs in `docs/adr/`.
