# AMANA — Known Limitations

Transparent list of what this Testnet prototype does **not** do, and why.

## Scope limits

- **Testnet prototype only.** No mainnet support, no real funds. Demo USDC has no monetary value.
- **Single fund per contract deployment.** One `amana_fund` instance manages one community fund (the Maji Bora demo fund). Multi-fund management is out of MVP scope.
- **Policy fixed at initialization.** Signatories, threshold (2-of-3 in the demo), administrator and token cannot be changed afterwards; a new policy requires a new fund contract. No signer rotation in this MVP.
- **Allocation budgets are off-chain display metadata.** The contract enforces fund-wide availability and reservations, not per-category caps. The UI states this explicitly.
- **No document uploads or legal-resolution verification.** Only a short resolution reference string is stored on-chain; documents and their legal validity remain human processes.
- **Requester is always the administrator.** Only the configured admin can create requests; there is no multi-author workflow.
- **Cancellation is admin-only** and only while Pending (it releases the reservation; it never moves funds).

## Operational limits

- **Testnet USDC float.** The 1,000 USDC demo balance was converted from friendbot XLM via the Testnet SDEX (`700 XLM → 1,117.73 USDC`). Circle's public faucet is manual (20 USDC per address per 2 h, captcha); the DEX route made the amount repeatable and scriptable. Re-seeding on a fresh Testnet follows the same path.
- **RPC event retention.** The public Testnet RPC retains contract events for a limited window; the Activity page notes when older events may be missing. Disbursement records and balances are permanent contract state and are always complete on the Verify page.
- **No backend / no database.** All reads are contract-state simulations; the audit trail merges contract events with on-chain records. Nothing is cached server-side.
- **Browser wallets only.** In-page signing relies on Stellar Wallets Kit v2 extensions (Freighter, xBull, Albedo, LOBSTR, Hana, Rabet). WalletConnect mobile flows and hardware-wallet flows are not wired.
- **The demo signatory keys are held by the deployment scripts' operator** (Stellar CLI identity store, outside the repo). Judges cannot approve *as* a signatory unless they hold those disposable keys or redeploy with their own; anyone can still execute a fully-approved payment (permissionless by design) and verify everything read-only.
- **No hosted deployment URL.** The environment had no hosting credentials; the app runs locally with `npm run dev` / `npm run preview` and talks directly to public Testnet RPC.

## Not claimed

- Not audited; not production-secure; not a regulated financial service or compliance certification.
- A wallet signature proves authorisation of a transaction — not the legal validity of a community resolution.
- Allocation plans and all names/locations are fictional demonstration data.
