# AMANA — Multi-Asset Upgrade Audit (Phase 1)

> **Status (2026-12-29):** Phases 1–8 executed. Contract upgraded (immutable allowlist, per-asset accounting), 25 tests pass, USDC and EURC deposit/payout recorded on Testnet, frontend and docs updated. EURC is scaled to Circle's Testnet faucet (20 EURC per claim): a 0.4 EURC pilot tranche bought on the SDEX during the faucet outage, then 10 EURC from a 20 EURC faucet claim swept to the admin — 5.2 EURC paid in total (0.2 pilot + 5). See `docs/MULTI_ASSET_TEST_RESULTS.md` and `docs/MULTI_STABLECOIN.md` for the final state.

**Date:** 2026-12-28 21:20–21:45 UTC · **Deadline:** 2026-12-29 20:00 UTC (**~22 h remaining** at audit)
**Branch:** `feat/amana-testnet-mvp` · working tree clean at audit start.

## 1. What exists today (audit of the current implementation)

| Area | State |
|---|---|
| Frontend | `apps/web` — Vite 8 · React 19 · TS strict · Tailwind v4 · React Router 7 · Lucide; Swiss-Industrial design system (chalk/obsidian/vermilion/teal, Archivo/Manrope/IBM Plex Mono). Pages: Landing, Dashboard, Fund, Allocations, Requests list, Request detail (approve/execute/cancel), New request, Activity (+CSV), Verify (standalone), Guide. **Working, live-wired.** |
| Wallet | Stellar Wallets Kit 2.8 (`authModal`, `signTransaction`, `signAuthEntry`); network check before signing. **Working.** |
| Contract | `contracts/amana_fund` (soroban-sdk 30.1.0): `initialize`, `deposit`, `create_disbursement`, `approve_disbursement`, `execute_disbursement`, `cancel_disbursement`, views (`get_fund`, `get_signatories`, `get_balance`, `get_stats`, `get_disbursement`, `list_disbursements`, `has_approved`, `get_approvals`). Per-tx approvals, reserved-funds accounting, dedupe fingerprint, `NotPending` replay protection, `#[contractevent]` events. 34 unit + 2 Wasm tests. **Working; deployed on Testnet.** |
| Client | `packages/contract-client` generated via `stellar-js generate` from the compiled Wasm. Regenerable. |
| Scripts | `deploy-testnet.mjs`, `setup-demo.mjs` (SDEX swap + deposit), `demo-scenario.mjs`, `verify.mjs`, `sync-deployment.mjs`, `lib/common.mjs`. **Working against Testnet.** |
| Data | No backend/database. `apps/web/src/config/{deployment,fund.config,demo-run}.json`; on-chain state authoritative; `useChainData` (15 s refresh) + `fetchApprovals`; audit trail from `getEvents`. |
| Money maths | `bigint` base units (`formatUsdc`/`parseUsdcInput` hardcode 10^7) — **OK for USDC, must generalise per-asset decimals.** |
| Docs | README + the docs set in `docs/` (see `docs/README.md`). |

### Live Testnet deployment (v1, single-asset)
Contract `CCW3AISYI7ZOXU2V2YNENGOZ3TPHHOCDTQ7RNC24W7LGTP5FAUZPUGED` · USDC SAC `CBIELTK6…DAMA` · 3 signatories, threshold 2 · balance 750 USDC · request #1 Paid (2/2).

## 2. Single-asset assumptions found (the upgrade surface)

**Contract (`contracts/amana_fund/src/lib.rs`)**
1. `FundConfig.token: Address` — one token fixed at `initialize`; single-token `decimals()` probe.
2. `deposit(from, amount)` — no asset parameter; always moves `fund.token`.
3. `DataKey::{Reserved, TotalDeposited, TotalPaid}` — single global counters.
4. `Disbursement` has no asset field; execution always transfers `fund.token`.
5. `DataKey::Dedupe(recipient, amount, resolution_ref)` — no asset component.
6. Events do not carry an asset address.
7. `get_balance` / `get_stats` report one asset only.

**Frontend / services**
8. `format.ts` — `ONE_USDC` + 7-decimal assumptions (also used by CSV and every page).
9. `config.ts` — single `TOKEN` object; `deployment.json` has one `token`.
10. `stellar.ts` — single-asset views; no per-asset balance helpers.
11. `events.ts` / `describe.ts` / `csv.ts` — no asset field/column.
12. Pages: Dashboard (4 single-asset metrics), Fund (one token row), Allocations (plan only), Requests list (no asset col/filter), New request (no asset selector), Detail (no asset identity), Activity (no asset filter/col), Verify (single asset), Landing console (single asset).
13. `runTx` actions take only amount/id — signatures change with `deposit(asset, from, amount)` and `create_disbursement(..., asset, ...)`.
14. Deployment/demo scripts assume USDC-only paths.

## 3. Components that can remain unchanged

Wallet layer (`wallet.tsx`), `tx.ts` lifecycle, `useChainData` refresh pattern, `Reveal`, `AppShell`, design tokens/CSS, most landing marketing sections (copy tweaks only), routing, CSV download mechanics, build tooling. Contract patterns kept: per-signatory approvals, `require_auth` layout, reservation model (generalised per asset), statuses, `#[contractevent]`, TTL bumps.

## 4. Planned breaking changes (v2 contract = fresh deployment)

- `initialize(admin, assets: Vec<Address>, fund_id, signatories, threshold)` — **immutable approved-asset allowlist** (MVP security choice; documented limitation: no post-init asset additions/disabling). Probe `decimals()` per asset; reject empty list, duplicates (>4 rejected), non-token addresses.
- `deposit(asset, from, amount)` — asset must be allowlisted; per-asset `TotalDeposited`; event carries asset.
- `create_disbursement(..., asset: Address, ...)` — asset allowlisted + immutable in the record; reserves `Reserved(asset)`; dedupe includes asset.
- `execute_disbursement(id)` / `cancel_disbursement` — operate in the request's asset; per-asset reserved updates; events carry the asset.
- Views: `get_assets()`, `get_balance(asset)`, `get_asset_stats(asset) -> AssetStats`, `get_fund()` (assets in config), `get_disbursement` gains `asset`.
- Errors: `InvalidAssets`, `InvalidToken`, `AssetNotApproved` (+ existing set).
- Fresh deployment (new contract id); old v1 untouched as history.

## 5. Frontend changes (same design system)

- **Asset registry (TS):** from `deployment.json` `assets[]` — `{ assetId, code, name, issuer, sacAddress, network, decimals, fiatCurrency, enabled }`; `AssetInfo` keyed by SAC address; `formatAssetAmount(asset, base)` / `parseAssetAmount(asset, text)` using per-asset decimals.
- Dashboard: per-asset balance group (USDC balance/reserved/available + EURC balance/reserved/available).
- Fund: supported-assets table (code/name/issuer/SAC/network/balance/reserved/available + explorer links).
- New request: asset selector (registry only); per-asset available; decimal validation from the asset.
- Detail: asset identity prominent (`250.00 EURC`), asset-aware proof.
- List/Activity: asset column + filter (All/USDC/EURC); CSV gains `asset` column.
- Verify: per-asset balances + asset references.
- Recipient trustline pre-flight: Horizon check (account exists, trustline exists, authorized) with clear non-blocking warnings; contract transfer remains authoritative.
- No FX/conversion UI; no combined totals.

## 6. Asset reference verification (details in ASSET_VERIFICATION.md)

- **USDC** — issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; SAC via `stellar contract id asset` = `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (matches docs). ✅ verified & fundable (SDEX). Note: the prompt's USDC issuer string was truncated; the official Circle issuer above derives the exact SAC the prompt references — used instead (documented).
- **EURC** — issuer `GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` (account exists); SAC derived = `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` (matches prompt). Issuer flags: auth_required=false, revocable=false, clawback=false. Supply ~101M / 5,853 accounts. ✅ identity verified.
- ⛔ **EURC funding is BLOCKED programmatically:** SDEX asks empty on EURC/XLM and EURC/USDC books; path payments saturate ≈1.7 EURC (quotes for 500–5,000 XLM/USDC); SDF test anchor lists only SRT/USDC; Circle faucet is captcha-gated (20 per address/2h, manual). Requires a user decision (stopping condition #1).

## 7. Testing requirements (extended matrix)

- Contract: two independent test SACs (via `register_stellar_asset_contract_v2`); 2-asset init; unlisted-token rejection; per-asset deposits; per-asset reserves; cross-asset overcommit rejected; EURC request can't draw USDC balance; asset immutability; shared approvals; execution only in the request asset; other asset unchanged; replay protection; cancel releases the right asset; invariants per asset; atomic rollback; Wasm lifecycle for both assets.
- Frontend: tsc strict, build, headless render checks.
- Testnet: USDC deposit + USDC payout; EURC deposit + payout (pending funding); cross-asset protection; verify per asset.

## 8. Remaining risks

1. **EURC acquisition** (main blocker) — needs user-performed faucet claims (≈20 claims for 400 EURC) or an approved scale-down. No fake-token substitution.
2. Recipient EURC trustline required before payout — contract transfer is atomic; UI adds pre-flight checks.
3. Immutable allowlist: enabling/disabling an asset requires a new deployment (documented; never silently removes assets with balances).
4. Fresh deployment → new contract id + docs/deployment.json updates; v1 hashes remain historical.
5. Time: ~22 h left; risk concentrated in EURC funding.

## 9. Defaults taken (non-blocking, documented in MULTI_STABLECOIN.md)

- Immutable asset allowlist at `initialize` (no admin asset mutation in MVP).
- Asset identity = SAC address everywhere; codes for display only.
- `get_asset_stats(asset)` replaces single-asset `get_stats` usage.
- Testnet only; decimals validated on-chain at init and mirrored in the verified registry.

