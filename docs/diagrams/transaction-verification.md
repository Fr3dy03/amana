# Transaction verification diagram

Every wallet action simulates, signs in the wallet, submits and polls; recorded hashes are re-checked against RPC and shown with explorer links.

```mermaid
flowchart TD
    Sim["Simulate"] --> Sign["Wallet signs"]
    Sign --> Submit["Submit"]
    Submit --> Poll["Poll until SUCCESS or FAILED"]
    Poll --> Success["Confirmed tx"]
    Success --> Record["Record hash, ledger, explorer link"]
```
