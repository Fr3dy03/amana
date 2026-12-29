# AMANA — Contract Specification (`amana_fund`, multi-asset)

One contract instance manages exactly one community fund holding **multiple approved stablecoins**. All amounts are integer base units of the asset's SEP-41 token (USDC and EURC both use 7 decimals: `1 USDC = 10_000_000`). Every financial value is keyed by the asset's **Stellar Asset Contract (SAC) address** — codes are display metadata and are never used for authorisation.

## Storage

| Key | Type | Meaning |
|---|---|---|
| `Fund` | `FundConfig` | fund_id, admin, **assets (Vec\<Address\>)**, threshold, signatories, initialized_at |
| `DisbCount` | `u64` | number of requests created (IDs are 1-based) |
| `Disb(u64)` | `Disbursement` | request record — includes immutable `asset: Address` |
| `Approved(u64, Address)` | `bool` | signer approved request |
| `Signatory(Address)` | `bool` | registered signatory registry |
| `AllowedAsset(Address)` | `bool` | approved asset SAC allowlist (set at init, immutable) |
| `Dedupe(Address, Address, i128, String)` | `bool` | pending duplicate guard: (asset, recipient, amount, resolution_ref) |
| `TotalDeposited(Address)` | `i128` | Σ successful deposits of that asset |
| `TotalPaid(Address)` | `i128` | Σ executed disbursements of that asset |
| `Reserved(Address)` | `i128` | Σ amounts of Pending requests of that asset |

Token balances are not stored: `token.balance(contract)` is read live from each asset's SAC.

## Types

```rust
pub enum DisbursementStatus { Pending = 0, Paid = 1, Cancelled = 2 }

pub enum Category { Water = 0, Education = 1, Health = 2, Energy = 3,
                    Infrastructure = 4, Environment = 5, Enterprise = 6, Other = 7 }

pub struct FundConfig { fund_id: String, admin: Address, assets: Vec<Address>,
                        threshold: u32, signatories: Vec<Address>, initialized_at: u64 }

pub struct Disbursement { id: u64, asset: Address, creator: Address, recipient: Address,
                          amount: i128, category: Category, purpose: String,
                          resolution_ref: String, approvals: u32,
                          status: DisbursementStatus, created_at: u64, executed_at: u64 /* 0 until paid */ }

pub struct AssetStats { asset: Address, token_balance: i128, total_deposited: i128,
                        total_paid: i128, reserved: i128, available: i128,
                        pending_count: u32, paid_count: u32 }
```

## Errors (`#[contracterror]`)

| Code | Name | Raised when |
|---|---|---|
| 1 | `AlreadyInitialized` | `initialize` on an initialized contract |
| 2 | `NotInitialized` | any function before `initialize` |
| 3 | `InvalidThreshold` | threshold == 0 or > signatory count |
| 4 | `InvalidSignatories` | empty, > 10 entries, or duplicate address |
| 5 | `InvalidAmount` | amount ≤ 0 (or counter overflow) |
| 6 | `InvalidRecipient` | recipient == contract address |
| 7 | `InvalidInput` | empty or over-length string (fund_id ≤ 64, purpose ≤ 200, resolution_ref ≤ 64) |
| 8 | `InsufficientAvailable` | request amount > (`balance(asset)` − `reserved(asset)`) |
| 9 | `Unauthorized` | caller not admin / not a signatory as required |
| 10 | `RequestNotFound` | unknown disbursement id |
| 11 | `NotPending` | action requires a Pending request (already Paid/Cancelled) |
| 12 | `AlreadyApproved` | signer approves the same request twice |
| 13 | `ThresholdNotMet` | execute before approvals ≥ threshold |
| 14 | `DuplicateRequest` | identical (asset, recipient, amount, resolution_ref) already pending |
| 15 | `InsufficientBalance` | asset balance < amount at execution (defense in depth) |
| 16 | `CancellationNotAllowed` | caller is not the admin |
| 17 | `InvalidToken` | an asset address fails the `decimals()` probe at initialize |
| 18 | `InvalidAssets` | asset list empty, > 4 entries, or duplicate SAC address |
| 19 | `AssetNotApproved` | asset SAC address is not on the fund allowlist |

## Functions

### `initialize(admin, assets, fund_id, signatories, threshold)`
- **Auth:** `admin.require_auth()`.
- **Validation:** not already initialized; `1 ≤ assets.len() ≤ 4`, no duplicate SAC address; each asset answers SEP-41 `decimals()` (else `InvalidToken`); `1 ≤ threshold ≤ signatories.len()`; `1 ≤ signatories.len() ≤ 10`; no duplicate signatory; `1 ≤ fund_id.len() ≤ 64`.
- **State:** stores `Fund`; zeroes `DisbCount`; registers each signatory and each `AllowedAsset`. **The allowlist is immutable afterwards — no function adds or disables an asset.**
- **Event:** `FundInitialized` — topics `[admin]`; data `threshold, fund_id, assets`.

### `deposit(asset, from, amount) -> i128` (new cumulative deposited total for that asset)
- **Auth:** `from.require_auth()`; asset must be allowlisted (`AssetNotApproved`).
- **Validation:** initialized; allowlisted asset; `amount > 0`.
- **State:** `SAC(asset).transfer(from → contract, amount)`; `TotalDeposited(asset) += amount`.
- **Event:** `Deposit` — topics `[asset, from]`; data `amount, total_deposited`.
- **Notes:** permissionless — any address may fund the fund. A direct SAC transfer outside `deposit()` is not blocked; it is visible as an *unattributed balance* (`balance − (deposited − paid)`) and never credited to any application record.

### `create_disbursement(creator, asset, recipient, amount, category, purpose, resolution_ref) -> u64`
- **Auth:** `creator.require_auth()`; `creator` must be the configured `admin` (else `Unauthorized`).
- **Validation:** initialized; asset allowlisted (`AssetNotApproved`); `amount > 0`; `recipient != contract`; string bounds; no pending duplicate `(asset, recipient, amount, resolution_ref)`; `amount ≤ balance(asset) − reserved(asset)` (`InsufficientAvailable`).
- **State:** new id; stores `Disbursement{asset, status: Pending, approvals: 0, created_at: ledger.timestamp()}`; `Reserved(asset) += amount`; sets dedupe key for the asset.
- **Event:** `DisbursementCreated` — topics `[id, asset, category]`; data `creator, recipient, amount, purpose, resolution_ref`.
- **Immutable after creation:** no function edits asset, amount, recipient, category, purpose or reference; approvals and execution apply only to the stored fields. A USDC request can never be paid in EURC, and vice versa.

### `approve_disbursement(signer, request_id) -> u32` (approval count after)
- **Auth:** `signer.require_auth()` — each signatory signs their own transaction.
- **Validation:** initialized; request exists; `status == Pending`; `Signatory(signer)` registered (`Unauthorized`); not already approved (`AlreadyApproved`).
- **State:** `Approved(request_id, signer) = true`; `approvals += 1`.
- **Event:** `DisbursementApproved` — topics `[id, signer]`; data `approvals, threshold`.
- **Notes:** the same rule applies to every approved asset; approvals beyond the threshold are allowed (up to all signatories).

### `execute_disbursement(request_id) -> Disbursement`
- **Auth:** none — **permissionless crank**. Only the rule releases funds; the executor cannot alter asset, recipient or amount.
- **Validation:** initialized; request exists; `status == Pending`; `approvals ≥ threshold` (`ThresholdNotMet`); `record.asset` allowlisted (defensive); `balance(record.asset) ≥ amount` (`InsufficientBalance`).
- **State (checks-effects-interactions):** status = Paid; `executed_at = ledger.timestamp()`; `Reserved(record.asset) −= amount`; `TotalPaid(record.asset) += amount`; clears the asset-scoped dedupe key; then `SAC(record.asset).transfer(contract → recipient, amount)`.
- **Atomicity:** if the transfer fails (recipient account missing, no trustline for that asset, deauthorised trustline) the whole invocation reverts — no state persisted, no event, request stays Pending, reserved funds stay reserved, the other asset is untouched.
- **Replay:** a second call fails with `NotPending`.
- **Event:** `DisbursementPaid` — topics `[id, recipient]`; data `asset, amount, executed_at`.

### `cancel_disbursement(caller, request_id)`
- **Auth:** `caller.require_auth()`; only the fund admin (`CancellationNotAllowed`).
- **Validation:** initialized; request exists; `status == Pending`.
- **State:** status = Cancelled; `Reserved(record.asset) -= amount`; clears dedupe key.
- **Event:** `DisbursementCancelled` — topics `[id, caller]`; data `asset, amount`.
- **Policy:** cancellation only returns a request to the pool of unspent funds; it never moves money.

### Views (no auth, no state change)

| Function | Returns |
|---|---|
| `get_fund()` | `FundConfig` (includes `assets`) |
| `get_assets()` | `Vec<Address>` — approved SAC addresses |
| `get_signatories()` | `Vec<Address>` |
| `get_balance(asset)` | live SAC balance of the contract for an approved asset (`AssetNotApproved` otherwise) |
| `get_asset_stats(asset)` | `AssetStats` for one approved asset |
| `get_stats()` | `Vec<AssetStats>` — one entry per approved asset, never summed |
| `get_disbursement(id)` | `Disbursement` (or `RequestNotFound`) |
| `list_disbursements(start_id, limit)` | `Vec<Disbursement>`; limit clamped to 1..=50 |
| `has_approved(request_id, signer)` | `bool` |
| `get_approvals(request_id)` | `Vec<Address>` of signatories that approved (bounded by signatory count ≤ 10) |

## Invariants (per asset)

1. `Reserved(asset) == Σ amount of all Pending disbursements in that asset`.
2. `balance(asset) ≥ Reserved(asset)` at all times; `available(asset) = balance(asset) − reserved(asset)`.
3. `TotalPaid(asset) == Σ amount of all Paid disbursements in that asset`; incremented exactly once per request, in the same invocation as the token transfer.
4. Status transitions: `Pending → Paid` (execute only), `Pending → Cancelled` (cancel only). `Paid` and `Cancelled` are terminal.
5. An approval record is written at most once per `(request, signer)`.
6. Financial fields of a request (including `asset`) never change after creation.
7. Cross-asset netting is impossible: a balance in one asset can never satisfy a reservation in another.

## Events summary

All events are declared with `#[contractevent]`: topic 0 is the snake_case struct name, followed by `#[topic]` fields; the remaining fields form the data map.

| Event (topic 0) | Topics | Data map | When |
|---|---|---|---|
| `fund_initialized` | admin | threshold, fund_id, assets | initialize |
| `deposit` | asset, from | amount, total_deposited | deposit |
| `disbursement_created` | id, asset, category | creator, recipient, amount, purpose, resolution_ref | request created |
| `disbursement_approved` | id, signer | approvals, threshold | signatory approval |
| `disbursement_paid` | id, recipient | asset, amount, executed_at | payment executed |
| `disbursement_cancelled` | id, caller | asset, amount | request cancelled |

## Out of scope (documented limitations)

- No signer rotation / threshold change after initialization.
- No asset addition/disabling after initialization (immutable allowlist; a new asset requires a new fund deployment). Because the list is immutable, an asset with outstanding balance or reservations can never be silently removed.
- No currency conversion, FX routing, DEX usage, oracle valuation or combined fiat totals.
- No category-level budget enforcement on-chain (allocation view is off-chain metadata).
- No pause/kill switch; no admin withdrawal path other than the normal disbursement workflow.
