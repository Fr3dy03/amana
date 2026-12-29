# Deposit flow diagram

Deposits are permissionless and pull tokens through the asset SAC into the contract.

```mermaid
flowchart TD
    User["Any address"] --> Auth["from.require_auth()"]
    Auth --> Check{"Asset on allowlist?"}
    Check -->|"no"| Reject["AssetNotApproved"]
    Check -->|"yes"| Transfer["SAC transfer from to contract"]
    Transfer --> Totals["total_deposited += amount"]
    Totals --> Event["Deposit event"]
```
