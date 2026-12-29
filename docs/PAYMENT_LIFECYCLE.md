# AMANA — Payment lifecycle

This page describes the end-to-end payment lifecycle of a disbursement. Stage names and transitions match the contract's `DisbursementStatus` and the state machine in `docs/diagrams/disbursement-state-machine.md`.

## 1. Status model

| Status | Value | Meaning |
|---|---|---|
| `Pending` | 0 | Request created and awaiting signatory approvals. |
| `Paid` | 1 | Threshold reached; execution transferred the stored amount to the stored recipient in the stored asset. |
| `Cancelled` | 2 | Admin cancelled a `Pending` request. |

Transitions: `Pending -> Paid` via `execute_disbursement`, `Pending -> Cancelled` via `cancel_disbursement`. There is no transition back. Only `Pending -> Paid` and `Pending -> Cancelled` exist.

## 2. Stages

### Stage 1: Deposit

The sender calls `deposit(asset, from, amount)`. The asset must be on the allowlist. The contract pulls `amount` from `from` via the asset SAC's `transfer` and adds it to the asset's `TotalDeposited` and the contract's live SAC balance. The contract emits a `Deposit` event with the asset and sender as topics.

### Stage 2: Create

The admin creates a disbursement: `create_disbursement(creator, asset, recipient, amount, category, purpose, resolution_ref)`. The request stores its asset as a SAC address. The contract checks that `amount` is positive and that the asset's `available` covers the amount: `available = contract_balance − Reserved(asset)`. It then increases `Reserved(asset)` by the amount and stores the request as `Pending`. The contract emits a `DisbursementCreated` event.

### Stage 3: Approvals

Each signatory calls `approve_disbursement(signer, request_id)`. The contract checks that the signer is registered and that the request is `Pending`. A signer approves at most once per request. When the count reaches the configured threshold, the request may be executed; approvals beyond the threshold are allowed.

### Stage 4: Execute

`execute_disbursement(request_id)` is permissionless. It checks that the request is `Pending` and that `approvals >= threshold` (otherwise the invocation fails with `ThresholdNotMet`). It checks that the stored asset's `available` covers the stored amount. It transfers `amount` of the stored asset from the contract to the stored recipient via the SAC. On success it sets the request to `Paid`, decrements `Reserved(asset)`, increments the asset's `TotalPaid`, and emits a `DisbursementPaid` event with the asset, recipient and amount.

### Stage 5: Cancel

The admin cancels a `Pending` request. The contract releases the reservation in the stored asset and sets the request to `Cancelled`. It emits a `DisbursementCancelled` event.

## 3. Per-asset isolation

Every stage uses the request's stored asset address only.

- A USDC request cannot be satisfied by an EURC balance.
- Cross-asset attempts fail with `InsufficientAvailable`, which is the recorded refusal in the demo.
- Duplicate requests are keyed by the asset: `(asset, recipient, amount, resolution_ref)`.

## 4. Recorded demo flow

1. `deposit(USDC, admin, 600)`; EURC is funded in two deposits — 0.4 EURC pilot (after the SDEX swap during the faucet outage) and 10 EURC from the 20 EURC Circle faucet claim swept to the admin.
2. USDC request for 200 USDC (600 deposited, 200 paid; contract holds 400).
3. EURC requests: a 0.2 EURC pilot tranche (request #2) and a 5 EURC main tranche (request #3); USDC unchanged throughout (USDC 400 after scenario A).
4. Cross-asset request is refused with `InsufficientAvailable` (simulation only; no transaction).
5. An under-threshold execute attempt is refused with `ThresholdNotMet` (simulation only; no transaction).

Final on-chain per-asset state: USDC 400.00 available, 600 deposited, 200 paid; EURC 5.20 available, 10.4 deposited, 5.2 paid.
