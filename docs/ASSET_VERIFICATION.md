# AMANA — Asset Verification (USDC and EURC, Stellar Testnet)

**Verification date:** 2026-12-29 (UTC) · **Network:** Stellar Testnet (`Test SDF Network ; September 2015`)

## Method

1. **Derive the SAC address** from code + issuer with the installed Stellar CLI 30.0.1:
   `stellar contract id asset --asset CODE:ISSUER --network testnet`
2. **Read token metadata on-chain** through the SAC with
   `stellar contract invoke --contract-id <SAC> --source-account amana-admin --network testnet -- name | symbol | decimals`.
3. **Check issuer flags and supply** on Horizon Testnet:
   `GET https://horizon-testnet.stellar.org/assets?asset_code=CODE&asset_issuer=ISSUER` (`flags`, `accounts.authorized`).
4. **Cross-check the explorer** asset pages on Stellar Expert (Testnet).
5. **Runtime re-verification:** `npm run e2e:verify` re-reads `symbol()`, `decimals()`, `name()` and `balance(contract)` for each approved asset on every run.

## USDC — United States dollar stablecoin (Circle, official Testnet)

| Field | Value |
|---|---|
| Asset code | `USDC` |
| Issuer | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |
| SAC (derived + verified callable) | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` |
| `symbol()` | `USDC` |
| `name()` | `USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |
| `decimals()` | `7` |
| Network | Testnet |
| Issuer flags | auth_required = false · auth_revocable = **true** · auth_immutable = false · clawback = false |
| Authorised holders | ~272,715 (Horizon, 2026-12-29) |
| Explorer | https://stellar.expert/explorer/testnet/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5 |
| Deposited in demo? | **Yes** — 600 USDC deposited, 200 USDC paid out (`docs/MULTI_ASSET_TEST_RESULTS.md`) |

**Note on the assignment reference:** the issuer string in the assignment text was truncated (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFLA5`, 44 chars — not a valid Stellar address). The official Circle Testnet issuer used here is `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`. The SAC given in the assignment (`CBIELTK6…DAMA`) derives exactly from this official issuer and was confirmed with the CLI. No similarly named token was substituted.

## EURC — Euro stablecoin (Circle, official Testnet)

| Field | Value |
|---|---|
| Asset code | `EURC` |
| Issuer | `GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` |
| SAC (derived + verified callable) | `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` |
| `symbol()` | `EURC` |
| `name()` | `EURC:GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` |
| `decimals()` | `7` |
| Network | Testnet |
| Issuer flags | auth_required = false · auth_revocable = false · auth_immutable = false · clawback = false |
| Authorised holders | ~5,988 (Horizon, 2026-12-29) |
| Explorer | https://stellar.expert/explorer/testnet/asset/EURC-GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO |
| Deposited in demo? | **Blocked** — awaiting the Circle faucet payment (see below) |

## EURC funding status (blocker)

- The Stellar Testnet SDEX has **no sell offers** for EURC (EURC/USDC and EURC/XLM order books: 0 asks; only bids). Strict-send path finding for 3,000 USDC → EURC returns no path.
- Circle's public faucet (https://faucet.circle.com) dispenses 20 EURC per address per 2 hours, captcha-gated (manual).
- 20 disposable claim addresses (XLM-funded, EURC trustlines set, `scripts/eurc-claims.mjs`) were prepared; keys are kept only in the git-ignored `scripts/.state/eurc-claims.json`.
- The operator claimed 20 EURC to claim address #1 `GBQG7DFXRZN3VFQ2BKNZPXUS6O7FZOIIES5NIKJ6WFU4XQBND4VIAI2U`; as of the last check (2026-12-29, ~09:30 UTC) the address still showed `0.0000000 EURC` and no incoming payment on Horizon (last transaction: account creation + trustline, 2026-12-28 21:40 UTC). The faucet payment is delayed/not visible on Testnet.
- When the EURC arrives, `node scripts/setup-demo.mjs` sweeps it to the admin wallet and deposits 20 EURC into the fund; `node scripts/demo-scenario.mjs` then records the EURC payout and the cross-asset protection check.

No fake EURC or EURC-like token was created or used. Authorised-and-verified status: **identity verified, funding not yet confirmed on Testnet**.
