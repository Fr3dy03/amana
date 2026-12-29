# Fund lifecycle diagram

One fund contract, one fund id, an admin, designated signatories, a threshold and an immutable asset allowlist.

```mermaid
flowchart TD
    Init["initialize: admin, assets, fund_id, signatories, threshold"] --> Admin["Admin"]
    Init --> Sign["Designated signatories"]
    Init --> Assets["Approved asset SAC addresses"]
    Admin --> Create["create_disbursement (admin only)"]
    Sign --> Approve["approve_disbursement (each signer, own tx)"]
    Create --> Pending["Pending request, amount reserved per asset"]
    Approve --> Threshold{"approvals >= threshold?"}
    Threshold -->|"no"| ExecRefused["ThresholdNotMet: no execution"]
    Threshold -->|"yes"| Exec["execute_disbursement (permissionless once threshold met)"]
    Exec --> Paid["Paid, recipient paid in the request asset"]
    Pending --> Cancel["cancel_disbursement (admin only, while Pending)"]
```
