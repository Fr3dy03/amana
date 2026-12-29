# AMANA — Security Notes (multi-asset)

## 1. Authorization model

| Action | Who can call | Enforcement |
|---|---|---|
| `initialize` | anyone once, with the future admin's signature | `admin.require_auth()`; rejects re-initialization; probes each asset's `decimals()` |
| `deposit(asset, from, amount)` | any address (permissionless) | `from.require_auth()`; asset must be allowlisted; positive amount; SAC transfer pulls from `from` |
| `create_disbursement(creator, asset, …)` | the configured admin only | `creator.require_auth()` + `creator == fund.admin`; asset allowlisted; amount reserved from that asset's available balance |
| `approve_disbursement(signer, id)` | registered signatories only | `signer.require_auth()`; registry check; one approval per (request, signer); each signer signs their own transaction |
| `execute_disbursement(id)` | anyone (permissionless crank) | requires `Pending` + `approvals ≥ threshold`; pays the stored recipient the stored amount in the stored asset |
| `cancel_disbursement(caller, id)` | admin only | `caller.require_auth()` + `caller == fund.admin`; `Pending` only; releases the reservation in the stored asset |

No backend can bypass these rules: the SPA talks directly to Stellar RPC and the user's wallet; there is no server-held key and no database.

## 2. Multi-asset protections (new in this upgrade)

1. **Explicit allowlist:** every deposit, request, execution, cancellation and asset-scoped read checks `AllowedAsset(sac)` → `AssetNotApproved` otherwise.
2. **Identity by contract address:** authorisation uses the SAC address, never the asset code. A token called "USDC" from another issuer is rejected.
3. **Immutable request asset:** `Disbursement.asset` is set at creation and no function mutates it; execution reads the same field. EURC cannot be substituted for USDC after approvals.
4. **Independent balances and reservations:** `Reserved(asset)`, `TotalDeposited(asset)`, `TotalPaid(asset)` and dedupe keys are per asset. A USDC balance can never satisfy an EURC reservation (`tests: cross_asset_funds_cannot_cover_each_other`, `usdc_overcommit_is_blocked_while_eurc_stays_available`).
5. **No cross-asset netting or FX:** no conversion, oracle or combined totals exist on-chain or in the UI.
6. **Integer maths only:** `i128` on-chain, `bigint` in TypeScript/scripts; decimals are verified on-chain and read from the registry.
7. **Immutable allowlist:** assets cannot be added or silently removed after initialization; an asset with outstanding balance/reservations can never be dropped. A new asset needs a new fund deployment.
8. **Dedupe scoped per asset:** the same (recipient, amount, reference) can exist once per asset, never twice in the same asset while pending.

## 3. Existing financial security preserved

- Unauthorized operations fail (`Unauthorized`, `CancellationNotAllowed`).
- Duplicate approvals fail (`AlreadyApproved`); non-signatories fail (`Unauthorized`).
- Execution below threshold fails (`ThresholdNotMet`); duplicate execution fails (`NotPending`).
- Request fields (asset, recipient, amount, category, purpose, reference) are immutable after creation.
- Amount changes after approval and asset substitution are impossible (no mutating function exists).
- Insufficient asset balance at creation (`InsufficientAvailable`) and at execution (`InsufficientBalance`).
- **Atomic revert:** checks-effects-interactions; if the SAC transfer fails (recipient account missing, no trustline for that asset, deauthorised trustline) the whole invocation reverts — no Paid state, no counters changed, reservation stays.
- Replay protection on payment and approval records.

## 4. Custody and issuer risk

- The contract holds the tokens; no admin withdrawal path exists outside the disbursement workflow.
- Custody is only as safe as the asset issuers: both USDC and EURC are issuer-controlled. On Testnet, USDC has `auth_revocable = true` (the issuer can deauthorise a holder); neither asset has clawback enabled on Testnet. Amana does not guarantee redeemability or a peg and documents these controls in the asset registry and UI.
- Disabling an asset with an outstanding balance or reservations is not supported in this MVP (immutable allowlist) — this avoids silently stranding funds; a future admin-gated disable must keep existing balance/liability handling explicit.

## 5. Recipient trustline handling

A recipient needs a trustline for the selected asset (and the issuer must authorise it where required). The UI performs an advisory Horizon pre-flight on the new-request form and on the request detail page (account exists? trustline present? `is_authorized`?). The contract's SAC transfer remains authoritative: an unsuccessful payout reverts and is never recorded as a completed disbursement.

## 6. Direct transfers (unattributed balance)

Tokens sent to the contract outside `deposit()` raise `balance(asset)` without an application record. The verification page and `verify.mjs` report `unattributed = balance − (deposited − paid)` per asset instead of pretending every token has a deposit record. Such excess increases available balance (it is spendable only through the normal approval workflow).

## 7. Wallet and key handling

- Signing happens in the user's own wallet (Stellar Wallets Kit v2: `signTransaction`, `signAuthEntry`); the app never sees a secret key.
- Disposable Testnet keys live in the Stellar CLI identity store; faucet claim secrets live only in git-ignored `scripts/.state/`. No key or secret is committed. `deployment.json` contains public addresses and tx hashes only.

## 8. Threat model highlights

| Threat | Mitigation |
|---|---|
| Rogue token presented as USDC/EURC | SAC allowlist at `initialize`; `AssetNotApproved` |
| Fake deposit record | `deposit` pulls tokens via the SAC; direct transfers are reported as unattributed |
| Signer approves a different asset than shown | asset code + SAC address shown on every approval; asset fixed in the request |
| Executor changes recipient/amount/asset | no mutating function; execution pays stored fields |
| Double payment / double approval | `NotPending` / `AlreadyApproved` |
| Payout to account that cannot receive the asset | atomic revert + Horizon pre-flight warning |
| RPC lies about results | financial truth read from contract state/events; tx hashes re-verified via RPC/explorer |
| Issuer freezes funds | documented issuer controls; not preventable by Amana |

## 9. Not audited

This is a Testnet prototype for a hackathon; it has not been audited and is not production custody or a legal-compliance tool.
