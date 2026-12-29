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
| Deposited in demo? | **Yes** — 10.4 EURC total: a 0.4 EURC pilot tranche from a 50 USDC SDEX swap, then 10 EURC from a 20 EURC Circle faucet claim swept to the admin |

## EURC funding rounds

- First pass (2026-12-29): Circle's Testnet faucet was reporting `major_outage` and no claim address had received anything, so a 0.4 EURC pilot tranche was bought with 50 USDC on the SDEX (`dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557`) and deposited. The pilot payout (0.2 EURC) and the first cross-asset refusal ran against real Circle EURC.
- Faucet claim: the Circle faucet later dispensed **20 EURC** to claim address #1 (`GBQG7DFX…VIAI2U`), one of the disposable addresses prepared by `scripts/eurc-claims.mjs` (its key lives only in git-ignored `scripts/.state/eurc-claims.json`). The claim was swept to the fund admin (`c133441faf021139d45e772fb9854e948fd1e34a15c052b43d8c8eb718b9a8d2`) and **10 EURC** deposited into the fund (`7dcfd7d73ab6f1355bb872dda8d2a9594501b7bfd9034f5a542455e25f1fb777`). Request #3 then paid **5 EURC** and the recipient balance rose 0.2 → 5.2 EURC.
- SDEX liquidity for EURC is very thin (strict-send paths saturate at about 1.3 EURC). A separate token `EURCAllow` (issuer `GA6HVG…`) exists on Testnet and was not used. No fake EURC or EURC-like token was created or used; only the Circle Testnet EURC issuer `GB3Q6QDZ…` was accepted.
