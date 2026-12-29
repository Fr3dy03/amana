# System architecture diagram

The AMANA web app talks directly to Stellar Testnet. The fund contract holds approved assets and the browser never holds signing keys.

```mermaid
flowchart TD
    Browser["Browser SPA"] -->|"JSON-RPC reads, tx assembly"| RPC["Stellar RPC"]
    Browser -->|"Horizon reads"| Horizon["Horizon"]
    Browser -->|"wallet signing"| Wallets["Stellar Wallets Kit v2 wallets"]
    RPC --> Contract["amana_fund Soroban contract"]
    Contract --> SAC1["USDC SAC"]
    Contract --> SAC2["EURC SAC"]
    Horizon --> SAC1
    Horizon --> SAC2
```
