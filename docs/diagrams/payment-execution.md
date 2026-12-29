# Payment execution diagram

Execution checks the threshold and the asset balance, updates accounting, then transfers the tokens and emits the paid event.

```mermaid
flowchart TD
    Exec["execute_disbursement request_id"] --> Check1{"Status Pending?"}
    Check1 -->|"no"| No1["NotPending"]
    Check1 -->|"yes"| Check2{"approvals >= threshold?"}
    Check2 -->|"no"| No2["ThresholdNotMet, simulation only, no tx"]
    Check2 -->|"yes"| Check3{"balance >= amount in request asset?"}
    Check3 -->|"no"| No3["InsufficientBalance"]
    Check3 -->|"yes"| Effects["Release reservation, mark Paid, update totals"]
    Effects --> Transfer["SAC transfer contract to recipient in request asset"]
    Transfer --> Event["DisbursementPaid event"]
```
