# AMANA — Authorization

This page records who may call what, and what the contract enforces. The contract is the only authority; the UI is advisory.

## 1. Model

One fund has one **admin**, a set of **designated signatories**, and a **threshold** (demo: 2 of 3). The asset allowlist is an immutable set of SAC addresses.

## 2. Action matrix

| Action | Who can call | Enforcement |
|---|---|---|
| `initialize` | anyone once, with the future admin's signature | `admin.require_auth()`; rejects re-initialization; probes each asset's `decimals()`. |
| `deposit(asset, from, amount)` | any address (permissionless) | `from.require_auth()`; asset must be allowlisted; amount must be positive; SAC transfer pulls from `from`. |
| `create_disbursement(creator, asset, ...)` | the configured admin only | `creator.require_auth()` + `creator == fund.admin`; asset allowlisted; amount reserved from that asset's available balance. |
| `approve_disbursement(signer, request_id)` | registered signatories only | `signer.require_auth()`; registry check; one approval per (request, signer); each signer signs their own transaction. |
| `execute_disbursement(request_id)` | anyone (permissionless crank) | request must be `Pending` and `approvals >= threshold`; pays the stored recipient the stored amount in the stored asset. |
| `cancel_disbursement(caller, request_id)` | admin only | `caller.require_auth()` + `caller == fund.admin`; request must be `Pending`; releases the reservation in the stored asset. |

Views (`get_fund`, `get_assets`, `get_signatories`, `get_balance`, `get_asset_stats`, `get_stats`, `get_disbursement`, `list_disbursements`, `has_approved`, `get_approvals`) are read-only and require no authorization.

## 3. Signatory rules (identical for every approved asset)

- A signatory must be in the signatory registry.
- One approval per (request, signer); duplicates are rejected (`AlreadyApproved`).
- Approvals only apply to `Pending` requests; approving a `Paid` or `Cancelled` request fails (`NotPending`).
- Approvals beyond the threshold are allowed.
- Approval records are keyed by (request_id, signer) and are permanent.

## 4. What the contract prevents

- A rogue asset presented as USDC/EURC: rejected by the SAC-address allowlist (`AssetNotApproved`).
- A non-signatory approving: `Unauthorized`.
- An executor changing recipient, amount or asset: no mutating function exists; execution pays the stored fields.
- Double payment / double approval: `NotPending` / `AlreadyApproved`.
- Under-threshold execution: `ThresholdNotMet`; in the recorded demo this refusal happens during simulation, so there is no failed on-chain transaction.

## 5. What a contract cannot prove

- That a signatory is a real person or that a signature reflects genuine intent.
- That an off-chain decision (minutes, resolution) matches the on-chain request.
- That an asset has redeemability or a peg; issuer risk is documented separately in [CUSTODY_AND_TRUST.md](CUSTODY_AND_TRUST.md).

## 6. Wallet support

Wallet signing uses the Stellar Wallets Kit v2; supported wallets are Varial, xBull, Albedo, LOBSTR, Hana, Rabet.
