# AMANA — Security Notes

**Scope:** the deployed Testnet prototype (contract `amana_fund`, web app, scripts). This is a prototype security review, not an audit; passing tests does not make the system production-secure.

## Authorization model

- **Deposits** — `from.require_auth()`: tokens can only be pulled from the address that signed the transaction.
- **Create request** — `creator.require_auth()` plus `creator == admin`: only the configured administrator can create requests. Arguments are bound to the signature (Soroban auth entries cover the exact invocation), so a signature for one request cannot authorise another.
- **Approve** — `signer.require_auth()` plus signatory registry membership. Each signatory approves in their own transaction; duplicates are rejected (`AlreadyApproved`); non-signatories are rejected (`Unauthorized`).
- **Execute** — permissionless by design (docs: "permissionless crank"). It takes no auth; the only gates are on-chain state: status Pending, approvals ≥ threshold, balance ≥ amount. The executor cannot choose the recipient or amount — both come from the stored request.
- **Cancel** — `caller.require_auth()` and `caller == admin`; only while Pending. Cancelling only releases a reservation; it never moves tokens.
- **Token transfers out** use the contract's own address (`current_contract_address()`), authorised implicitly by the contract calling the SAC; no user key or server key can move contract funds outside the execute path.

## Contract controls (threat → defense)

| Threat | Defense |
|---|---|
| Unauthorized approval | `require_auth` + signatory registry; exact-argument auth tests included |
| Duplicate approval | `Approved(id, signer)` record; second attempt → `AlreadyApproved` |
| Request tampering | No setter functions exist; recipient/amount/reference immutable after creation |
| Insufficient balance | `amount ≤ balance − reserved` at creation; balance re-checked at execution |
| Reserved overcommitment | `Reserved` counter + invariant `available = balance − reserved`, checked in tests across mixed flows |
| Double execution / replay | Terminal statuses (`Paid`, `Cancelled`) + `NotPending` on any second call |
| Failed transfer recorded as paid | Checks-effects-interactions: a reverting token transfer reverts the whole invocation (covered by the FlakyToken atomicity test) |
| Reinitialization | `initialize` rejects if `Fund` exists |
| Invalid configuration | threshold/signatory/empty-string validations; token probed via `decimals()` |
| Self-payment loops | recipient may not be the fund contract itself |

## Wallet & frontend key handling

- The web app never requests or stores secret keys. Signing is delegated to the browser wallet via Stellar Wallets Kit v2 (`signTransaction` + `signAuthEntry`); keys never leave the wallet extension.
- No private key material exists in browser code, logs, or `localStorage`.
- The wallet network is checked against the Testnet passphrase before signing; a mismatched network aborts with a clear message.
- A timeout after submission is surfaced as **pending** with the transaction hash — never as confirmed.

## Keys, secrets & custody boundaries

- Demo keys (admin, 3 signatories, recipient) are **disposable Testnet-only** keys generated with the Stellar CLI identity store (outside the repository) — documented in DEMO_GUIDE.
- Nothing secret is committed: `.env*`, `scripts/.state/`, CLI identities are git-ignored; `deployments/testnet/deployment.json` contains public addresses and hashes only.
- **Custody model:** the *contract* holds the USDC (no individual or server key can move it). Local custody of the demo signatory keys is held by whoever ran the setup scripts; that is a demo convenience, not production key management (a production system needs HSM/MPC or smart-account policies).
- **Scripts check:** `scripts/` resolves secrets by calling `stellar keys secret <name>` at runtime; no key is written into the repo or logs.

## Known risks & limits (prototype)

- Contract was written for the hackathon; no third-party audit. Soroban contract bugs can be irreversible.
- Policy (threshold, signatories, admin, token) is immutable after initialization.
- Only Stellar Testnet is supported; the app exposes no mainnet switch.
- A blockchain signature proves wallet authorisation of a transaction — it does not establish the legal validity of the underlying community resolution.
- RPC is a trust-minimised transport: all figures are re-derivable from contract state/events and tx hashes on Stellar Expert.
