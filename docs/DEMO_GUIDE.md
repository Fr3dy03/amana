# AMANA — Judge & Demo Guide (multi-asset)

**One fund. Multiple currencies. Accountable disbursements.**

Live deployment (Stellar Testnet): contract `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3`
Approved settlement assets: USDC (`CBIELTK6…DAMA`) and EURC (`CCUUDM43…4MCGZ`), immutable allowlist fixed at initialization.

## 1. Open the product (no wallet needed)

```bash
npm install && npm run dev     # http://localhost:5173
```

- **Landing** — live lifecycle console, allocation sculpture, draft planner (simulation only), FAQ.
- **Dashboard** — separate USDC and EURC cards: balance, available, reserved, disbursed. No combined total anywhere.
- **Fund** — supported settlement assets table: code, name, issuer, SAC address, network, balance, reserved, available, issuer-control notes.
- **Requests** — list/filter by status and asset; open request detail.
- **Activity** — audit trail with asset column and filter, CSV export with asset columns.
- **Verify** — public, wallet-free verification (printable).
- **Guide** — this walkthrough inside the app.

## 2. Recorded Testnet run (2026-12-29)

### Scenario A — USDC payment (completed)

| Step | Tx |
|---|---|
| Deposit 600 USDC | `b13968aa257ebae3acbb18144e412fedb68d6f27db7367dce78f8accfe259a38` |
| Create request #1 — 200 USDC "Borehole Pump Repair" (`MBCF-RES-001`, Water) | `55d62aa495b4aa276facd71e6f41158c6ff0c08fa67e0fc037dcbbd0ec8f2c25` |
| Signatory A approves | `8fbcc7f3bd3c4471352812802a3493883feaf57c18352f9ff9f92c0a33b29084` |
| Execution attempt at 1 of 2 approvals | refused by contract: `ThresholdNotMet` (no tx submitted) |
| Signatory B approves | `19fe148ba783bc97dc157c07e3be2274a2aa4119bffae9c1932de11da5a20680` |
| Execute payment (200 USDC) | `a39517ad42c1b66e22dad79dbf2ec98b8e7ce82654518524112670afad69dc1f` |

Verified result: recipient received 200 USDC; fund contract holds 400 USDC (600 deposited − 200 paid); EURC unchanged.

### Scenario B — EURC payment (blocked on faucet funding)

- Contract, scripts and UI support EURC (allowlist, per-asset accounting, asset selector, trustline pre-flight, asset-specific events).
- EURC must come from Circle's Testnet faucet (20 EURC per address). The SDEX has no EURC sell offers and path payments return nothing.
- 20 claim addresses were prepared; `GBQG7DFX…VIAI2U` still showed 0 EURC at the last check. **No EURC payout is claimed.**
- Planned amounts (scaled to the faucet amount): deposit 20 EURC, pay 8 EURC "Community Equipment", 12 EURC remain.
- To finish after the faucet payment arrives: `node scripts/setup-demo.mjs && node scripts/demo-scenario.mjs && npm run sync:deployment && npm run e2e:verify`.

### Scenario C — cross-asset protection

Runs with Scenario B (needs an EURC request to be meaningful). It attempts an EURC request 1 EURC above available EURC while USDC is available; the contract refuses with `InsufficientAvailable`, so a USDC balance can never satisfy an EURC liability. The refusal happens at contract simulation: no transaction, no state change.

## 3. Try it with a wallet

1. Connect a Stellar wallet on **Testnet** (Freighter, xBull, Albedo, LOBSTR, Hana, Rabet). You start as an observer.
2. Open a pending request and press "Attempt execution (will be refused)" below threshold → the contract refuses `ThresholdNotMet`.
3. The administrator wallet creates requests with an **asset selector** limited to the contract's approved allowlist. Before submission the form checks the recipient account exists and has a trustline for the selected asset (advisory; the SAC transfer is authoritative).
4. Signatories approve from the request page — the asset identity (`200.00 USDC` / `8.00 EURC`) and its SAC address are shown above the approve button.

## 4. Verify independently

```bash
npm run e2e:verify   # asset metadata (symbol/decimals/name), per-asset invariants, every recorded hash
```

Every hash above is also re-checked from Stellar RPC by that command and linked on Stellar Expert (`https://stellar.expert/explorer/testnet/tx/<hash>`).

## 5. Honest limits

Testnet only; test tokens have no value. Immutable asset allowlist and signer policy (changes need a new deployment). No FX or combined valuation. Issuer-controlled assets (USDC has revocable auth on Testnet); recipients need a trustline. EURC demo payout pending faucet funding. Full list in `docs/KNOWN_LIMITATIONS.md`.
