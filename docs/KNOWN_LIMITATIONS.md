# AMANA — Known Limitations

- **Testnet only.** Demo USDC/EURC are test tokens with no monetary value. All names, organisations and allocations are fictional.
- **EURC demo amounts are scaled to the faucet.** Circle's Testnet faucet dispenses 20 EURC per claim (and was briefly in an outage when the first pass ran, so a 0.4 EURC pilot tranche was bought on the SDEX with 50 USDC). The demo deposits 10.4 EURC in total (0.4 pilot + 10 from the 20 EURC claim) and pays 5.2 EURC (0.2 pilot + 5), not the brief's 400/150. More claimed EURC can be swept and deposited later with `scripts/eurc-claims.mjs sweep` and `scripts/deposit-asset.mjs`.
- **Thin EURC market.** The SDEX has no EURC sell offers against USDC/XLM; only a separate token (`EURCAllow`) trades for EURC. Amana does not swap or convert assets at runtime; the demo swap was a one-time manual setup step.
- **Immutable asset allowlist.** USDC and EURC are fixed at `initialize`; enabling or disabling an asset requires a new fund deployment. This prevents silently removing an asset with outstanding balance or reservations, but there is no admin disable switch.
- **Fixed signatory policy.** No signer rotation or threshold change after initialization; changing policy requires a new fund contract.
- **New funds deploy via the CLI.** `/fund/setup` validates a setup file and prints the exact deploy commands (`node scripts/deploy-testnet.mjs --check-config|--config <file>`); the prototype does not deploy a contract from the browser, because the administrator's signing key lives in the Stellar CLI identity store, not in the app.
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
