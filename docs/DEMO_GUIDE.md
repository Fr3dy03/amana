# AMANA — Judge & Demo Guide (multi-asset)

**One fund. Multiple currencies. Accountable disbursements.**

Live deployment (Stellar Testnet): contract `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3`
Approved settlement assets: USDC (`CBIELTK6…DAMA`) and EURC (`CCUUDM43…4MCGZ`), immutable allowlist fixed at initialization.

## 1. Open the product (no wallet needed)

```bash
npm install && npm run dev     # http://localhost:5173
```

- **Landing** — live lifecycle console, reconciliation sandbox (simulation only), FAQ.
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

### Scenario B — EURC payments (completed, two rounds)

EURC on Testnet comes from Circle's faucet (20 EURC per claim). The first pass ran while the faucet was in a major outage, so a 0.4 EURC pilot tranche was bought on the SDEX. The faucet claim later arrived — 20 EURC claimed to a disposable address and swept to the admin — and 10 EURC was deposited and disbursed at 5 EURC.

**Pilot round — 0.4 EURC deposited, 0.2 EURC paid**

| Step | Tx |
|---|---|
| SDEX swap 50 USDC → 0.4634750 EURC | `dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557` |
| Deposit 0.4 EURC | `94cc2dbeae9daf9d78310a5eaccd65b345705f1ed62bf6f1f61ed14dd3afee25` |
| Create request #2 — 0.2 EURC "Community Equipment" (`MBCF-RES-002`, Enterprise) | `f4762bf69c7559d40fc5b270a2bf45197e569eb552a7132484ee8c92c01bef7b` |
| Signatory A approves | `186ef8df33f84c0a7a15923ea5676bcc59a57ec114055b84f55c3e11ccf120f1` |
| Signatory B approves | `779324173a47ebf622791f5cd5ad7b255c8b22dafdf4d2b60f2ae4f7d44c9d65` |
| Execute payment (0.2 EURC) | `b21144857176b39d34a630d3db986c89251da1555e04facbd7f239cee105dc85` |

Verified result: recipient received 0.2 EURC; fund contract held 0.2 EURC (0.4 deposited − 0.2 paid); USDC unchanged at 400.

**Faucet-funded round — 10 EURC deposited, 5 EURC paid**

| Step | Tx |
|---|---|
| Sweep 20 EURC faucet claim (#1) to admin | `c133441faf021139d45e772fb9854e948fd1e34a15c052b43d8c8eb718b9a8d2` |
| Deposit 10 EURC (cumulative 10.4) | `7dcfd7d73ab6f1355bb872dda8d2a9594501b7bfd9034f5a542455e25f1fb777` |
| Create request #3 — 5 EURC "Community Equipment" (`MBCF-RES-004`, Enterprise) | `4bdf0cc9697a95a9d495fb946512e7e5f0ec93bd07be321688a6350de7012935` |
| Signatory A approves | `d4dd6018dad58cc4958fbe7ef138bb885820991e3f28f268ef2d367b13069e92` |
| Signatory B approves | `d119426f11c1ed835f019386c05b2c2db532b1ba5e387d7e2e5a6134076be82a` |
| Execute payment (5 EURC) | `32d798ad68630678977d22955b0d31ea2b5c08b18e63a6a922f80d08f64b61e2` |

Verified result: recipient received 5 EURC (balance 0.2 → 5.2); fund contract holds 5.2 EURC (10.4 deposited − 5.2 paid); USDC unchanged at 400.

Amount deviation: the brief's 400 EURC deposit / 150 EURC payout is scaled to Circle's faucet limit of 20 EURC per claim (10 deposited / 5 paid; 0.4 / 0.2 in the pilot round while the faucet was down).

### Scenario C — cross-asset protection

Re-run after the faucet-funded round. It attempted a 6.2 EURC request (1 EURC above the 5.2 EURC available) while 400 USDC was available; the contract refused with `InsufficientAvailable`, so a USDC balance can never satisfy an EURC liability. The refusal happened at contract simulation: no transaction, no state change. (Same refusal with 1.2 EURC vs 0.2 available during the pilot round.)

## 3. Try it with a wallet

1. Connect a Stellar wallet on **Testnet** (Varial, xBull, Albedo, LOBSTR, Hana, Rabet). You start as an observer.
2. Below the threshold, "Execute payment" stays disabled and says how many approvals are still needed. A reviewer-only disclosure on the request page can still send an attempt, and the contract refuses it with `ThresholdNotMet`.
3. The administrator wallet creates requests with an **asset selector** limited to the contract's approved allowlist. Before submission the form checks the recipient account exists and has a trustline for the selected asset (advisory; the SAC transfer is authoritative).
4. Signatories approve from the request page — the asset identity (`200.00 USDC` / `5.00 EURC`) and its SAC address are shown above the approve button.

## 4. Verify independently

```bash
npm run e2e:verify   # asset metadata (symbol/decimals/name), per-asset invariants, every recorded hash
```

Every hash above is also re-checked from Stellar RPC by that command and linked on Stellar Expert (`https://stellar.expert/explorer/testnet/tx/<hash>`).

## 5. Honest limits

Testnet only; test tokens have no value. Immutable asset allowlist and signer policy (changes need a new deployment). No FX or combined valuation. Issuer-controlled assets (USDC has revocable auth on Testnet); recipients need a trustline. EURC demo amounts are scaled to Circle's faucet limit (20 EURC per claim). Full list in `docs/KNOWN_LIMITATIONS.md`.
