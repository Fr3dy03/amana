# AMANA — Known Limitations

- **Testnet only.** Demo USDC/EURC are test tokens with no monetary value. All names, organisations and allocations are fictional.
- **EURC demo amounts are very small.** Circle's Testnet faucet is in a major outage (2026-12-29) and SDEX EURC liquidity is thin. The admin bought 0.4634750 EURC with 50 USDC; the demo deposits 0.4 EURC and pays 0.2 EURC (not 400/150). Faucet claims can still be swept later with `scripts/setup-demo.mjs`.
- **Thin EURC market.** The SDEX has no EURC sell offers against USDC/XLM; only a separate token (`EURCAllow`) trades for EURC. Amana does not swap or convert assets at runtime; the demo swap was a one-time manual setup step.
- **Immutable asset allowlist.** USDC and EURC are fixed at `initialize`; enabling or disabling an asset requires a new fund deployment. This prevents silently removing an asset with outstanding balance or reservations, but there is no admin disable switch.
- **Fixed signatory policy.** No signer rotation or threshold change after initialization; changing policy requires a new fund contract.
- **No currency conversion or FX.** No USDC↔EURC conversion, DEX routing, oracle pricing or combined fiat valuation. Each asset is independently denominated.
- **No unattributed-balance recovery.** Tokens sent directly to the contract outside `deposit()` are reported as unattributed balance; they have no deposit record (they do increase available balance through the normal workflow).
- **Category budgets are off-chain metadata.** The contract enforces per-asset availability, not per-category caps.
- **Admin-only request creation and cancellation.** Execution is permissionless once the threshold is met.
- **Recipient trustlines required.** A payout fails atomically if the recipient lacks a trustline for the selected asset (or is deauthorised). The UI warns beforehand, but the transfer remains authoritative.
- **Issuer risk.** Both assets are issuer-controlled; USDC on Testnet has revocable authorisation. Amana does not guarantee redeemability or a peg.
- **No hosted URL.** The app runs locally (`npm run dev` / `npm run preview`).
- **No document uploads**, no backend, no database — contract state is the source of truth.
- **Not audited.** Not production custody, not a regulated financial service, not a legal-compliance tool.
- **Demo signatory keys** are disposable and held by the deployment operator in the local Stellar CLI key store (outside the repo).
- **Event retention.** Public Testnet RPC keeps contract events only for a limited window; older events may not appear in the Activity view. Disbursement records and balances are permanent contract state.
