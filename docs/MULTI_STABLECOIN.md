# AMANA — Multi-stablecoin design

**One fund. Multiple currencies. Accountable disbursements.**

## Implementation status (2026-12-29)

- **Implemented and deployed:** contract `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3` on Stellar Testnet, initialized with the immutable allowlist `[USDC SAC CBIELTK6…DAMA, EURC SAC CCUUDM43…4MCGZ]`, 3 signatories, threshold 2. Typed client, scripts, frontend and docs updated.
- **Tested:** 23 Rust unit tests, 2 Wasm tests, strict typecheck, production build, on-chain `e2e:verify`.
- **On Testnet:** USDC deposit 600 and payout 200 completed (contract holds 400 USDC). EURC: 10.4 EURC deposited in total (a 0.4 EURC pilot tranche bought on the SDEX during the faucet outage, then 10 EURC from a 20 EURC Circle faucet claim swept to the admin) and 5.2 EURC paid (0.2 pilot + 5); the contract holds 5.2 EURC. Cross-asset refusal (`InsufficientAvailable`) recorded.
- **Issuer flags observed (Testnet, 2026-12-29):** USDC auth_required=false, auth_revocable=true, clawback=false; EURC false/false/false.
- Details: `ASSET_REGISTRY.md`, `ASSET_VERIFICATION.md`, `MULTI_ASSET_TEST_RESULTS.md`.

## 1. Core model

One `amana_fund` contract holds an **immutable allowlist of approved Stellar Asset Contract (SAC) addresses** (USDC + EURC for the demo). Everything financial is keyed by that SAC address — codes like `USDC`/`EURC` are display metadata only and never used for authorisation.

- Asset identity = **SAC contract address** (via `stellar contract id asset --asset CODE:ISSUER --network testnet`).
- Display metadata (name, issuer, decimals, fiat denomination) lives in the off-chain registry, bound to the verified SAC address.
- **No FX, no conversion, no combined totals.** Reserves and balances are per-asset keys, so cross-asset netting is impossible by construction.

## 2. Verified asset references (Testnet)

| Field | USDC | EURC |
|---|---|---|
| Code / Name | `USDC` / USD Coin | `EURC` / Euro Coin |
| Issuer | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` | `GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` |
| SAC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` | `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` |
| Decimals | 7 (probed on-chain at `initialize`) | 7 (probed on-chain at `initialize`) |
| Issuer flags | auth_required=false, revocable=true, clawback=false | auth_required=false, revocable=false, clawback=false |

Verification method: `docs/ASSET_VERIFICATION.md`. Registry: `docs/ASSET_REGISTRY.md`.

## 3. Asset registry (on-chain)

- `initialize(admin, assets, fund_id, signatories, threshold)` stores an **immutable allowlist** (1–4 SAC addresses, no duplicates). Each asset is probed via `decimals()`; non-token addresses fail `InvalidAssets`.
- Per-asset registry keys (`Signatory`-style `AllowedAsset(Address) -> bool`) make validation O(1) everywhere.
- **MVP limitation (documented):** assets cannot be added/disabled after init — enabling or disabling requires a new deployment. This guarantees an asset with outstanding balances/reservations can never be silently removed.
- Unregistered assets are rejected (`AssetNotApproved`) at deposit, create, execute, cancel and on asset-scoped reads.

## 4. Per-asset accounting (contract)

State, all keyed by asset SAC address:

| Key | Meaning |
|---|---|
| `Reserved(asset)` | Σ amounts of Pending requests in that asset |
| `TotalDeposited(asset)` | Σ deposits through `deposit()` |
| `TotalPaid(asset)` | Σ executed payouts in that asset |
| `Dedupe(asset, recipient, amount, resolution_ref)` | pending duplicate guard (asset-scoped) |
| `Balance(asset)` | read live from SAC `balance(contract)` — not stored |

**Invariant per asset:** `available(asset) = contract_balance(asset) − reserved(asset)`, and `contract_balance(asset) ≥ reserved(asset)` at all times. A USDC request checks USDC availability only; a EURC balance can never satisfy a USDC reservation (or vice versa).

Unattributed direct transfers: tokens sent to the contract outside `deposit()` raise `contract_balance` above recorded deposits; the verify page documents `unattributed = balance − (deposited − paid)` rather than pretending every token has an application record.

## 5. Disbursements

`Disbursement` gains an immutable **`asset: Address`** field set at creation; no function mutates it. Approve/execute/cancel all operate on `record.asset`:

- create: reserves `Reserved(asset)`, checks `amount ≤ balance(asset) − reserved(asset)`, dedupe scoped by asset.
- approve: unchanged shared signatory rules (any signatory, once per request, one signature per tx).
- execute: threshold + `balance(asset) ≥ amount`, then `SAC(asset).transfer(contract → recipient, amount)`, releases `Reserved(asset)`, increments `TotalPaid(asset)`. Checks-effects-interactions; a reverting SAC transfer (e.g. recipient missing trustline) reverts the whole invocation.
- cancel: admin-only while Pending; releases `Reserved(asset)`.

Asset substitution is impossible: the request stores the SAC address at creation and execution reads that same field.

## 6. Shared authorisation system

Unchanged and asset-agnostic: 3 designated signatories, threshold 2 (demo policy), `require_auth` per signer per transaction, duplicate approval rejected, non-signatory rejected, execution permissionless once the threshold is met — identically for every allowlisted asset.

## 7. Events (typed `#[contractevent]`)

| Event | Topics | Data |
|---|---|---|
| `fund_initialized` | admin | threshold, fund_id, assets |
| `deposit` | **asset**, from | amount, total_deposited |
| `disbursement_created` | id, **asset**, category | creator, recipient, amount, purpose, resolution_ref |
| `disbursement_approved` | id, signer | approvals, threshold |
| `disbursement_paid` | id, recipient | **asset**, amount, executed_at |
| `disbursement_cancelled` | id, caller | **asset**, amount |

## 8. Frontend service interfaces

- `AssetInfo { assetId (SAC), code, name, issuer, sacAddress, network, decimals, fiatCurrency, enabled, issuerRiskMetadata }` — TS registry from `deployment.json` `assets[]`; SAC address is the only lookup key.
- Amount maths generalised: `formatAssetAmount(asset, base: bigint)` / `parseAssetAmount(asset, text)` using `asset.decimals`.
- Contract calls: `deposit(asset, from, amount)`; `create_disbursement({asset, ...})`; views `get_assets`, `get_balance(asset)`, `get_asset_stats(asset)`.
- `250.00 EURC` — never a bare number — shown at every approval decision point.
- Recipient pre-flight (Horizon): account exists? trustline for selected asset? authorized? — advisory warnings; the contract transfer remains authoritative.
- Activity/CSV: `asset` column + filter; balances always per asset (no combined totals anywhere).

## 9. Out of scope (explicit)

No USDC↔EURC conversion, no FX routing, no DEX usage in the app, no oracle price conversion, no combined fiat valuation. Any future conversion needs verified liquidity, an execution route, slippage protection, min-received bounds and explicit user authorisation.
