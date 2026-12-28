# AMANA — Contract Specification (`amana_fund`)

One contract instance manages exactly one community fund. All amounts are integer base units of the configured SEP-41 token (USDC: 7 decimals, `1 USDC = 10_000_000`).

## Storage

| Key | Type | Meaning |
|---|---|---|
| `Fund` | `FundConfig` | fund_id, admin, token, threshold, signatories, initialized_at |
| `DisbCount` | `u64` | number of requests created (IDs are 1-based) |
| `Disb(u64)` | `Disbursement` | request record |
| `Approved(u64, Address)` | `bool` | signer approved request |
| `Signatory(Address)` | `bool` | registered signatory registry |
| `Dedupe(Address, i128, String)` | `bool` | pending duplicate-protection fingerprint (recipient, amount, resolution_ref) |
| `TotalDeposited` | `i128` | Σ successful deposits |
| `TotalPaid` | `i128` | Σ executed disbursements |
| `Reserved` | `i128` | Σ amounts of Pending requests |

`token_balance` is not stored: it is read live from `SAC.balance(contract)`.

## Types

```rust
pub enum DisbursementStatus { Pending = 0, Paid = 1, Cancelled = 2 }

/// Closed expenditure-category vocabulary (allocation buckets).
pub enum Category { Water = 0, Education = 1, Health = 2, Energy = 3,
                    Infrastructure = 4, Environment = 5, Enterprise = 6, Other = 7 }

pub struct FundConfig { fund_id: String, admin: Address, token: Address,
                        threshold: u32, signatories: Vec<Address>, initialized_at: u64 }

pub struct Disbursement { id: u64, creator: Address, recipient: Address, amount: i128,
                          category: Category, purpose: String, resolution_ref: String,
                          approvals: u32, status: DisbursementStatus,
                          created_at: u64, executed_at: u64 /* 0 until paid */ }

pub struct FundStats { token_balance: i128, total_deposited: i128, total_paid: i128,
                       reserved: i128, available: i128, disbursement_count: u64,
                       pending_count: u32, paid_count: u32 }
```

## Errors (`#[contracterror]`)

| Code | Name | Raised when |
|---|---|---|
| 1 | `AlreadyInitialized` | `initialize` on an initialized contract |
| 2 | `NotInitialized` | any function before `initialize` |
| 3 | `InvalidThreshold` | threshold == 0 or > signatory count |
| 4 | `InvalidSignatories` | empty, > 10 entries, or duplicate address |
| 5 | `InvalidAmount` | amount ≤ 0 |
| 6 | `InvalidRecipient` | recipient == contract address |
| 7 | `InvalidInput` | empty or over-length string (fund_id ≤ 64, purpose ≤ 200, resolution_ref ≤ 64 chars) |
| 8 | `InsufficientAvailable` | request amount > (token_balance − reserved) |
| 9 | `Unauthorized` | caller not admin / not a signatory as required |
| 10 | `RequestNotFound` | unknown disbursement id |
| 11 | `NotPending` | action requires a Pending request (already Paid/Cancelled) |
| 12 | `AlreadyApproved` | signer approves the same request twice |
| 13 | `ThresholdNotMet` | execute before approvals ≥ threshold |
| 14 | `DuplicateRequest` | identical (recipient, amount, resolution_ref) already pending |
| 15 | `InsufficientBalance` | token balance < amount at execution (defense in depth) |
| 16 | `CancellationNotAllowed` | caller is neither admin nor (creator with 0 approvals) |
| 17 | `InvalidToken` | token address fails the `decimals()` probe at initialize |

## Functions

### `initialize(admin, token, fund_id, signatories, threshold)`
- **Auth:** `admin.require_auth()`.
- **Validation:** not already initialized; `1 ≤ threshold ≤ signatories.len()`; `1 ≤ signatories.len() ≤ 10`; no duplicate signatory; `1 ≤ fund_id.len() ≤ 64`; `token.decimals()` must succeed (probe via try-invoke, else `InvalidToken`).
- **State:** stores `Fund`; zeroes counters; registers each signatory.
- **Event:** `FundInitialized` — topics `[fund_initialized, admin, token]`; data `{threshold, fund_id}`.

### `deposit(from, amount) -> i128` (new total deposited)
- **Auth:** `from.require_auth()` — the depositor authorises pulling their own tokens.
- **Validation:** initialized; `amount > 0`.
- **State:** `SAC.transfer(from → contract, amount)`; `TotalDeposited += amount`.
- **Event:** `Deposit` — topics `[deposit, from]`; data `{amount, total_deposited}`.
- **Notes:** permissionless — any address may fund the community fund. A failed transfer reverts the whole invocation (nothing recorded).

### `create_disbursement(creator, recipient, amount, category, purpose, resolution_ref) -> u64`
- **Auth:** `creator.require_auth()`; `creator` must be the configured `admin` (else `Unauthorized`).
- **Validation:** initialized; `amount > 0`; `recipient != contract`; `category` is a `Category` enum value (closed vocabulary — invalid values cannot be constructed); string bounds on `purpose`/`resolution_ref` (see `InvalidInput`); duplicate guard: no Pending request with same `(recipient, amount, resolution_ref)`; `amount ≤ token_balance − reserved`.
- **State:** new id (`DisbCount + 1`); stores `Disbursement{status: Pending, approvals: 0, created_at: ledger.timestamp()}`; `Reserved += amount`; sets dedupe fingerprint.
- **Event:** `DisbursementCreated` — topics `[disbursement_created, id, category]`; data `{creator, recipient, amount, purpose, resolution_ref}`.
- **Immutable after creation:** no function edits amount, recipient, category, purpose or reference after creation; approvals and execution apply only to the stored fields.

### `approve_disbursement(signer, request_id) -> u32` (approval count after)
- **Auth:** `signer.require_auth()` — each signatory signs their own transaction. Multiple signers never need to sign one transaction.
- **Validation:** initialized; request exists; status == Pending; `Signatory(signer)` registered (else `Unauthorized`); not already approved (else `AlreadyApproved`).
- **State:** `Approved(request_id, signer) = true`; `approvals += 1`.
- **Event:** `DisbursementApproved` — topics `[disbursement_approved, id, signer]`; data `{approvals, threshold}`.
- **Notes:** approvals beyond threshold are allowed (up to all signatories); execution does not require re-approval afterwards.

### `execute_disbursement(request_id) -> Disbursement`
- **Auth:** none required — **permissionless crank**. Only the rule releases funds; the executor cannot alter recipient or amount.
- **Validation:** initialized; request exists; status == Pending; `approvals ≥ threshold` (else `ThresholdNotMet`); `token_balance ≥ amount` (else `InsufficientBalance`).
- **State (checks-effects-interactions):** status = Paid; `executed_at = ledger.timestamp()`; `Reserved −= amount`; `TotalPaid += amount`; clears dedupe fingerprint; then `SAC.transfer(contract → recipient, amount)`.
- **Atomicity:** if the transfer fails (e.g. recipient account missing or without a USDC trustline) the whole transaction reverts — no state persisted, no event, request stays Pending, reserved funds stay reserved.
- **Replay:** second call fails with `NotPending` — a paid request can never be paid twice.
- **Event:** `DisbursementPaid` — topics `[disbursement_paid, id, recipient]`; data `{amount, executed_at}`.

### `cancel_disbursement(caller, request_id)`
- **Auth:** `caller.require_auth()`; only the fund admin (also always the creator) may cancel — otherwise `CancellationNotAllowed`.
- **Validation:** initialized; request exists; status == Pending (`NotPending` after Paid/Cancelled).
- **State:** status = Cancelled; `Reserved −= amount`; clears dedupe fingerprint.
- **Event:** `DisbursementCancelled` — topics `[disbursement_cancelled, id, caller]`; data `{amount}`.
- **Policy rationale:** cancellation only returns a request to the pool of unspent funds; it can never move money. Executed payments are irreversible.

### Views (no auth, no state change)

| Function | Returns |
|---|---|
| `get_fund()` | `FundConfig` |
| `get_signatories()` | `Vec<Address>` |
| `get_balance()` | token balance of the contract (SAC `balance`) |
| `get_stats()` | `FundStats` (live balance + counters + pending/paid counts) |
| `get_disbursement(id)` | `Disbursement` (or `RequestNotFound`) |
| `list_disbursements(start_id, limit)` | `Vec<Disbursement>`; limit clamped to 1..=50 |
| `has_approved(request_id, signer)` | `bool` |
| `get_approvals(request_id)` | `Vec<Address>` of signatories that approved (bounded by signatory count ≤ 10) |

## Invariants

1. `Reserved == Σ amount of all Pending disbursements` — maintained by create (+), execute (−), cancel (−).
2. `token_balance ≥ Reserved` — created only when `amount ≤ balance − reserved`; deposits only increase balance; execute and cancel move/release reserved by the same amount as the transfer/none.
3. `TotalPaid == Σ amount of all Paid disbursements`; incremented exactly once per request, in the same invocation as the token transfer (atomic).
4. Status transitions: `Pending → Paid` (execute only), `Pending → Cancelled` (cancel only). `Paid` and `Cancelled` are terminal.
5. An approval record is written at most once per `(request, signer)`.
6. Financial fields of a request never change after creation.

## Events summary

All events are declared with `#[contractevent]`: topic 0 is the snake_case struct name, followed by `#[topic]` fields; the remaining fields form the data map.

| Event (topic 0) | Topics | Data map | When |
|---|---|---|---|
| `fund_initialized` | admin, token | threshold, fund_id | initialize |
| `deposit` | from | amount, total_deposited | deposit |
| `disbursement_created` | id, category | creator, recipient, amount, purpose, resolution_ref | request created |
| `disbursement_approved` | id, signer | approvals, threshold | signatory approval |
| `disbursement_paid` | id, recipient | amount, executed_at | payment executed |
| `disbursement_cancelled` | id, caller | amount | request cancelled |

## Out of scope (documented limitations)

- No signer rotation / threshold change after initialization (fixed policy; changing policy requires a new fund contract).
- No category-level budget enforcement on-chain (allocation view is off-chain metadata; contract enforces fund-wide availability).
- No arbitrary metadata updates; nothing mutable besides counters/status/approvals.
- No pause/kill switch; no admin withdrawal path other than the normal disbursement workflow.

