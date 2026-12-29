# Data boundary diagram

On-chain contract state is authoritative; off-chain config and the UI display metadata only.

```mermaid
flowchart LR
    Chain["Soroban contract storage"] --> OnChain["Authoritative: fund config, disbursements, approvals, counters"]
    Off["Off-chain display metadata"] --> UI["UI and docs read both"]
    Chain --> Events["Typed contract events feed the audit trail"]
```
