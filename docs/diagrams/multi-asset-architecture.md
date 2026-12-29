# Multi-asset architecture diagram

One fund contract with an immutable allowlist of asset SAC addresses. Balances, reservations and totals are tracked per asset; nothing is summed across currencies.

```mermaid
flowchart TD
    Fund["amana_fund contract"] --> Allow["Immutable allowlist of SAC addresses"]
    Allow --> USDC["USDC lane: balance, reserved, total_deposited, total_paid"]
    Allow --> EURC["EURC lane: balance, reserved, total_deposited, total_paid"]
    USDC --> USDCCard["USDC display card"]
    EURC --> EURCCard["EURC display card"]
```
