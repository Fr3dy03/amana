# AMANA — Data model

This page lists the data structures of the `amana_fund` contract and the off-chain models used by the app and the docs. On-chain data is authoritative.

## 1. Contract types (contract/src/lib.rs)

`DisbursementStatus`: `Pending = 0`, `Paid = 1`, `Cancelled = 2`.

`Category`: Water=0, Education=1, Health=2, Energy=3, Infrastructure=4, Environment=5, Enterprise=6, Other=7. The vocabulary is closed.

`FundConfig`:

| Field | Type | Meaning |
|---|---|---|
| `fund_id` | String | Display fund id. |
| `admin` | Address | Admin address. |
| `assets` | Vec\<Address\> | Immutable allowlist of asset SAC addresses. |
| `threshold` | u32 | Number of signatory approvals required to execute. |
| `signatories` | Vec\<Address\> | Designated signatories. |
| `initialized_at` | u64 | Initialization timestamp. |

`Disbursement`:

| Field | Type | Meaning |
|---|---|---|
| `id` | u64 | Sequential request id. |
| `asset` | Address | SAC address of the request's asset. Immutable. |
| `creator` | Address | Admin that created the request. |
| `recipient` | Address | Payout address. |
| `amount` | i128 | Payout amount in base units of `asset`. |
| `category` | Category | Closed category code. |
| `purpose` | String | Free text, max 200 chars. |
| `resolution_ref` | String | Free text, max 64 chars. |
| `approvals` | u32 | Number of recorded approvals. |
| `status` | DisbursementStatus | Lifecycle status. |
| `created_at` | u64 | Creation timestamp. |
| `executed_at` | u64 | Set on execution. |

`AssetStats` (per asset):

| Field | Type | Meaning |
|---|---|---|
| `asset` | Address | SAC address. |
| `token_balance` | i128 | Live SAC balance of the contract. |
| `total_deposited` | i128 | Σ deposits. |
| `total_paid` | i128 | Σ executed payouts. |
| `reserved` | i128 | Σ amounts of `Pending` requests in this asset. |
| `available` | i128 | `token_balance − reserved`. |
| `pending_count` | u32 | Number of `Pending` requests in this asset. |
| `paid_count` | u32 | Number of `Paid` requests in this asset. |

## 2. Storage keys (DataKey)

Instance storage: `Fund`, `DisbCount`. Persistent storage:

- `Disb(u64)` — disbursement records.
- `Approved(u64, Address)` — approval markers (one per (request, signer)).
- `Signatory(Address)` — signatory registry.
- `AllowedAsset(Address)` — asset allowlist registry.
- `Dedupe(Address, Address, i128, String)` — duplicate guard keyed by (asset, recipient, amount, resolution_ref).
- `TotalDeposited(Address)`, `TotalPaid(Address)`, `Reserved(Address)` — per-asset counters.

## 3. Contract events

| Event | Topics | Data |
|---|---|---|
| `fund_initialized` | admin | threshold, fund_id, assets |
| `deposit` | asset, from | amount, total_deposited |
| `disbursement_created` | id, asset, category | creator, recipient, amount, purpose, resolution_ref |
| `disbursement_approved` | id, signer | approvals, threshold |
| `disbursement_paid` | id, recipient | asset, amount, executed_at |
| `disbursement_cancelled` | id, caller | asset, amount |

Topic 0 is the snake_case event name; `#[topic]` fields follow; remaining fields form the data map. See [MULTI_STABLECOIN.md](MULTI_STABLECOIN.md) for the full mapping.

## 4. Off-chain models

| Model | Location | Content |
|---|---|---|
| Deployment manifest | `deployments/testnet/deployment.json` | contract id, wasm hash, fund id, accounts, policy, asset SAC list, tx hashes. |
| Web config | `apps/web/src/config/fund.config.json` | display fund metadata, categories, funding plan. |
| Verification record | `deployments/testnet/verification.json` | 28 transaction records (label, hash, ledger, explorer url), rewritten by `npm run e2e:verify`. |
| Audit export | generated CSV | One row per audit event (columns: `timestamp_utc`, `record_type`, `disbursement_id`, `asset_code`, `asset_contract`, `amount`, `amount_base_units`, `status`, `actor`, `recipient`, `category`, `purpose`, `resolution_ref`, `tx_hash`, `explorer_url`). |
| In-app docs | `apps/web/src/docs` | Markdown pages served by the docs portal. |

## 5. Off-chain rules

- Asset identity is the SAC address everywhere; display codes are metadata only.
- Balances are never summed across assets.
- All off-chain mirrors are rebuilt from chain state and events at read time.
