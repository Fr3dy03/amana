# Disbursement state machine diagram

A request is Pending until executed or cancelled. Approvals only apply to Pending requests.

```mermaid
flowchart TD
    Pending["Pending"] --> Approve["approve_disbursement by a signatory, once"]
    Pending --> Exec["execute_disbursement when approvals >= threshold"]
    Exec --> Paid["Paid"]
    Pending --> Cancel["cancel_disbursement by admin"]
    Cancel --> Cancelled["Cancelled"]
    Paid --> Terminal["Paid and Cancelled are terminal"]
```
