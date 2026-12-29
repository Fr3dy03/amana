# AMANA — Custody and trust

This page documents who holds the funds and what trust assumptions exist. It does not add guarantees that are not in the repository.

## 1. Custody

The contract address holds the deposited tokens. The contract is a Soroban contract, so it holds custody of the SAC tokens in its own account. There is no admin function to withdraw or move the contract's tokens out of custody.

- Deposits are pulled via the SAC `transfer` from the sender to the contract.
- Payouts go from the contract to the stored recipient via the SAC.
- The contract cannot be reconfigured to add or remove assets; the asset allowlist is immutable after `initialize`.
- Signers are fixed after initialization; signer rotation is not supported.

## 2. Per-asset accounting (custody of reserved funds)

For each asset, the contract tracks:

- `Reserved(asset)` = Σ amounts of `Pending` requests in that asset.
- `available(asset) = token_balance(asset) − Reserved(asset)`.

A request can only be created and executed in its stored asset. A reservation in one asset can never satisfy a request in another asset.

## 3. Asset issuer trust

Two assets are used in the demo:

| Asset | SAC | auth required | auth revocable | clawback |
|---|---|---|---|---|
| USDC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3CIHMXQDAMA` | false | **true** | false |
| EURC | `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` | false | false | false |

- USDC is revocable by its issuer on Testnet; an issuer can revoke a trustline or claw back after the fact.
- EURC is not revocable on Testnet.
- The contract itself performs no issuer-risk checks; the registry records issuer metadata only.
- The frontend flags issuer risk metadata as advisory; the on-chain contract remains the authority.

Details: [ASSET_REGISTRY.md](ASSET_REGISTRY.md), [ASSET_VERIFICATION.md](ASSET_VERIFICATION.md), [MULTI_STABLECOIN.md](MULTI_STABLECOIN.md).

## 4. Recipient trustlines

The recipient must have a trustline for the asset being paid, or the SAC transfer at execution fails and the whole invocation reverts. The app's verify page checks recipient existence and trustlines via Horizon and warns before a request is created, but the contract remains the authority.

## 5. Unattributed tokens

Tokens sent to the contract outside `deposit()` are not covered by application records. The verify page computes `unattributed = balance − (deposited − paid)` for that asset rather than pretending every token has an application record.

## 6. What the contract cannot guarantee

- That an issuer will not revoke or claw back.
- That a signatory is honest or colluding.
- That off-chain intentions (purpose, resolution) match on-chain actions.
