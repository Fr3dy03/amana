# AMANA — Asset Registry

One fund holds multiple approved stablecoins. On-chain authorisation is based on the **asset's Stellar Asset Contract (SAC) address**; codes and names are display metadata bound to that address. The registry lives in two places:

1. **On-chain (authoritative):** the immutable allowlist stored by `initialize(assets: Vec<Address>)`, mirrored in `FundConfig.assets` and `AllowedAsset(Address)` keys. Verified at `initialize` by probing each asset's SEP-41 `decimals()`.
2. **Off-chain (display only):** `deployments/testnet/deployment.json` → `assets[]` (mirrored to `apps/web/src/config/deployment.json`), exposed in the web app as `AssetInfo` in `apps/web/src/services/assets.ts`.

## Registry entry (off-chain metadata)

```ts
interface AssetInfo {
  assetId: string;        // registry key, e.g. "USDC" (display lookup only)
  code: string;           // "USDC" / "EURC"
  name: string;           // "USD Coin" / "Euro Coin"
  issuer: string;         // G… issuer account
  sacAddress: string;     // C… Stellar Asset Contract — the authoritative key
  network: string;        // "testnet"
  decimals: number;       // verified on-chain (7 for both)
  fiatCurrency: string;   // "USD" / "EUR"
  enabled: boolean;       // approved for this deployment
  explorerUrl?: string;   // Stellar Expert asset page
  issuerRiskMetadata: {
    authRequired: boolean;
    authRevocable: boolean;
    authImmutable: boolean;
    clawbackEnabled: boolean;
    issuerControlled: boolean;
    note: string;
  };
}
```

## Registered assets (Testnet demo, enabled at initialization)

| Field | USDC | EURC |
|---|---|---|
| Code | `USDC` | `EURC` |
| Name | USD Coin | Euro Coin |
| Issuer | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` | `GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` |
| SAC address | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` | `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` |
| Network | Testnet | Testnet |
| Decimals | 7 | 7 |
| Fiat denomination | USD | EUR |
| Enabled | yes | yes |
| auth_required | false | false |
| auth_revocable | **true** | false |
| auth_clawback_enabled | false | false |
| Explorer | https://stellar.expert/explorer/testnet/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5 | https://stellar.expert/explorer/testnet/asset/EURC-GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO |

Both are issuer-controlled assets. USDC on Testnet has revocable authorisation: the issuer can deauthorise a holder. Neither has clawback enabled on Testnet. Amana documents these controls but does not guarantee redeemability, a peg, or protection against issuer action.

## Rules

- Deposits, requests, execution, cancellation and asset-scoped reads reject any asset not on the allowlist with `AssetNotApproved`. A token called `USDC` from another issuer fails this check.
- The allowlist is fixed at `initialize` (1–4 distinct SAC addresses). Enabling/disabling an asset requires a new fund deployment; the demo therefore registers exactly USDC and EURC.
- Adding a future stablecoin: verify its issuer/SAC (see `ASSET_VERIFICATION.md`), add an entry to the registry metadata, deploy a new fund initialized with the extended allowlist. No contract rewrite is needed — authorisation, accounting and events are already asset-generic.
- Off-chain metadata never grants permission; a conflict always resolves in favour of on-chain state.
