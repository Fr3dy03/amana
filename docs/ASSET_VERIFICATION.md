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
| Deposited in demo? | **Yes** — 0.4 EURC (funded with a 50 USDC → 0.4634750 EURC SDEX swap; faucet is down) |

## EURC funding status (small, DEX-sourced)

- Circle's Testnet faucet is in `major_outage` (status page, 2026-12-29): the issuer account `GB3Q6QDZ…` has not changed since 2026-10-21, and no faucet payment reached any of the 20 claim addresses (claim #1 `GBQG7DFX…VIAI2U` shows two transactions only: account creation + trustline).
- SDEX liquidity for EURC is very thin: 0 EURC sell offers against USDC/XLM; strict-send paths saturate at about 1.3 EURC total. Some accounts trade a separate token, `EURCAllow` (issuer `GA6HVG…`), for EURC; we did not use it.
- To unblock the demo, the admin bought the official EURC with 50 USDC on the SDEX: 50 USDC → 0.4634750 EURC, tx `dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557`. Then deposited 0.4 EURC into the fund.
- No fake EURC or EURC-like token was created or used. Identity verified on-chain; real EURC deposit, payout (0.2 EURC) and cross-asset refusal are recorded on Testnet.
