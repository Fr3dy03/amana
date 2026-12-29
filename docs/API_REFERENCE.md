# AMANA — API reference

How the web app, scripts and any future integrator talk to the multi-asset `amana_fund` contract.

## 1. Contract interface

The typed client lives in `packages/contract-client` (built from the contract Wasm with `stellar contract bindings typescript`; a `parseEvent` helper is added for event decoding).

Key calls (`asset` = SAC contract address):

```ts
initialize({ admin, assets, fund_id, signatories, threshold })
deposit({ asset, from, amount })                       // -> cumulative deposited for that asset
create_disbursement({ creator, asset, recipient, amount, category, purpose, resolution_ref }) // -> id
approve_disbursement({ signer, request_id })           // -> approvals after
execute_disbursement({ request_id })                   // -> Disbursement (permissionless)
cancel_disbursement({ caller, request_id })            // admin only
get_fund()                                             // FundConfig incl. assets
get_assets()                                           // approved SAC addresses
get_signatories()                                      // signatory addresses
get_stats()                                            // AssetStats[] — one per asset, never summed
get_asset_stats({ asset })                             // AssetStats for one asset
get_balance({ asset })                                 // live SAC balance for one asset
list_disbursements({ start_id, limit })                // pages of <= 50
get_disbursement({ id }), get_approvals({ request_id }), has_approved({ request_id, signer })
```

Rust results are `Result<T, Error>`; the generated JS client returns the unwrapped value on success and throws on simulation error (`unwrapContractResult` in `apps/web/src/services/stellar.ts` handles the simulated `Result` objects).

Errors (numeric code from the contract):

| Code | Name |
|---|---|
| 1 | `AlreadyInitialized` |
| 2 | `NotInitialized` |
| 3 | `InvalidThreshold` |
| 4 | `InvalidSignatories` |
| 5 | `InvalidAmount` |
| 6 | `InvalidRecipient` |
| 7 | `InvalidInput` |
| 8 | `InsufficientAvailable` |
| 9 | `Unauthorized` |
| 10 | `RequestNotFound` |
| 11 | `NotPending` |
| 12 | `AlreadyApproved` |
| 13 | `ThresholdNotMet` |
| 14 | `DuplicateRequest` |
| 15 | `InsufficientBalance` |
| 16 | `CancellationNotAllowed` |
| 17 | `InvalidToken` |
| 18 | `InvalidAssets` |
| 19 | `AssetNotApproved` |

## 2. Frontend data model

`apps/web/src/services/assets.ts`:

```ts
interface AssetInfo { assetId; code; name; issuer; sacAddress; network; decimals; fiatCurrency; enabled; explorerUrl?; issuerRiskMetadata }
formatAssetAmount(asset, base: bigint): string        // "200.00" using asset.decimals
formatAssetWithCode(asset, base: bigint): string      // "200.00 USDC"
parseAssetAmount(asset, text): { ok: true, value: bigint } | { ok: false, error }
assetForSac(sac): AssetInfo                            // fallback labelled, never throws
```

A disbursement view model derived from the contract record:

```ts
{
  assetId, assetCode, assetContractAddress,   // from record.asset via the registry
  amountBaseUnits, formattedAmount,            // bigint + "200.00 USDC"
  recipient, approvals, status, amounts,       // contract fields
  transactionReference                         // tx hash from the matching event (when retained)
}
```

All arithmetic is `bigint` in base units. No floating point is used for money.

## 3. Service layer (`apps/web/src/services/`)

| File | Responsibility |
|---|---|
| `stellar.ts` | RPC read helpers (`fetchFundConfig`, `fetchStats(): AssetStats[]`, `fetchAssetStats`, `fetchAllDisbursements`, `fetchApprovals`), error mapping (`describeError`), recipient pre-flight (`checkRecipientAsset` via Horizon) |
| `events.ts` | `getEvents` pagination + `parseEvent` → `AuditEvent` (carries `asset` for every financial event) |
| `describe.ts` | plain-language event descriptions with formatted asset amounts |
| `csv.ts` | audit CSV with columns `timestamp_utc, record_type, disbursement_id, asset_code, asset_contract, amount, amount_base_units, status, actor, recipient, category, purpose, resolution_ref, tx_hash, explorer_url` |
| `config.ts` | public deployment constants, demo funding record, fund display metadata |
| `tx.ts` | `runTx` lifecycle: simulate → wallet sign → submit → poll (`confirmed` only on SUCCESS) |
| `wallet.tsx` | Stellar Wallets Kit v2 wrapper (`signTransaction`, `signAuthEntry`, network check) |
| `assets.ts` | asset registry + bigint formatting/parsing per asset decimals |

`apps/web/src/hooks/useChainData.tsx` refreshes every 15 s: `fund`, `stats: AssetStats[] | null`, `disbursements`, `events`, and exposes `statsForAsset(stats, sac)`.

## 4. Events

Decoded by `Client.parseEvent(topics, value)` → `{ name, data }` with `name` one of
`FundInitialized`, `Deposit`, `DisbursementCreated`, `DisbursementApproved`, `DisbursementPaid`, `DisbursementCancelled`.
`Deposit`, `DisbursementCreated`, `DisbursementPaid` and `DisbursementCancelled` carry the SAC address (`asset`). Topic fields are merged into `data` (e.g. `data.asset`, `data.from`, `data.id`). Amounts are `bigint` base units.

## 5. Scripts (Node ESM, `scripts/`)

- `lib/common.mjs` — registry (`ASSETS`), `formatUnits/parseUnits` with decimals, `makeClient`, `unwrapResult`, `sentHash`.
- `deploy-testnet.mjs` — upload Wasm, deploy, `initialize` with `[USDC_SAC, EURC_SAC]`, write deployment manifest.
- `setup-demo.mjs` — trustlines for all accounts, EURC sweep from faucet claims, SDEX swap to USDC, per-asset deposits, writes `demo.deposits`.
- `demo-scenario.mjs` — Scenario A (USDC), Scenario B (EURC, auto-blocked when unfunded), Scenario C (cross-asset refusal); writes `demo-run.json`.
- `verify.mjs` — read-only checks: allowlist, SAC metadata (`symbol/decimals/name`), per-asset invariants, every recorded tx hash.
- `eurc-claims.mjs` — prepare/list/sweep disposable EURC faucet claim addresses.
- `sync-deployment.mjs` — copy `deployment.json` + `demo-run.json` into the web app config.

## 6. Adding a new stablecoin (future)

1. Verify the asset's issuer, SAC address, decimals and issuer flags (see [ASSET_VERIFICATION.md](ASSET_VERIFICATION.md)).
2. Add the metadata entry to `ASSETS` in `scripts/lib/common.mjs`.
3. Deploy a new fund contract initialized with the extended allowlist (immutable; no contract code change).
4. Regenerate/sync nothing else: the web app reads the allowlist from the contract (`fund.assets`) and the metadata from the registry. Requests, approvals, accounting and events are already asset-generic.
