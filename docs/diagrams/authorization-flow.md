# Authorization flow diagram

Only the admin creates requests and cancels. Only designated signatories approve, each in their own wallet transaction. Execution is permissionless once the threshold is met.

```mermaid
flowchart TD
    Admin["Fund admin"] --> Create["create_disbursement requires admin auth"]
    Sign["Designated signatory"] --> Approve["approve_disbursement requires signer auth, one approval per request"]
    Approve --> Thresh{"approvals >= threshold?"}
    Thresh -->|"no"| NoExec["ThresholdNotMet; execution refused"]
    Thresh -->|"yes"| Exec["execute_disbursement permissionless"]
    Create --> Pending["Request Pending in its own asset"]
```
