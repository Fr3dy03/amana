# AMANA — Asset setup

The demo uses two assets, both identified by their SAC contract address.

| Asset | Code | Issuer | SAC address | Decimals | auth revocable | clawback |
|---|---|---|---|---|---|---|
| USDC | `USDC` | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3CIHMXQDAMA` | 7 | true | false |
| EURC | `EURC` | `GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` | `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` | 7 | false | false |

## 1. On-chain setup

1. The fund contract is initialized with the two SAC addresses; the asset allowlist is immutable.
2. Demo accounts (admin, signatories, recipient) get trustlines for both assets (created by the setup script).
3. The USDC needed for deposits is obtained via a Testnet SDEX path from XLM.
4. EURC on Testnet comes from Circle's faucet (20 EURC per claim) via disposable claim addresses (`scripts/eurc-claims.mjs`); the admin sweeps the claim and deposits 10 EURC. If the faucet is unavailable, a small EURC amount can be bought with USDC on the SDEX (about 0.46 EURC per 50 USDC).

## 2. Verify setup

Use the verify script (`npm run e2e:verify`) and the docs:

- [ASSET_REGISTRY.md](ASSET_REGISTRY.md)
- [ASSET_VERIFICATION.md](ASSET_VERIFICATION.md)
- [MULTI_STABLECOIN.md](MULTI_STABLECOIN.md)
