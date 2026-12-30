# AMANA — Hackathon Submission Pack

Event: Stellar Hacks: Full Orbit · Deadline: 29 Dec 2026, 20:00 UTC · Network: Stellar Testnet.

## 1. Submission fields (copy-ready)

| Field | Value |
|---|---|
| Project name | **AMANA** |
| Tagline | One fund. Multiple currencies. Accountable disbursements. |
| Category | Community finance / treasury management on Stellar |
| Network | Stellar Testnet |
| Repository | https://github.com/Fr3dy03/amana |
| Live app | Run locally (`npm install && npm run dev` → `http://localhost:5173`), or import https://github.com/Fr3dy03/amana on Vercel (root `vercel.json`, no settings needed); no public URL attached yet |
| Public verification page | `http://localhost:5173/verify` (same app, wallet-free) |
| Contract ID | `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3` |
| Demo video | Optional — script in §8; not recorded |
| Screenshots | `docs/screenshots/` (21 images) |

## 2. Short description

AMANA is a multi-stablecoin community fund platform on Stellar. A Soroban contract holds
approved stablecoins (Testnet USDC and EURC), records deposits and disbursement requests per
asset, and releases a payment only when the committee's signatory threshold is reached — in the
request's own currency, with every step visible as a public Testnet transaction.

## 3. Problem

Community development funds agree budgets, collect sign-offs and record resolutions. Then
whoever holds the account makes the payment. A dashboard can show "approved" while nothing
enforces how many signatories approved, and multi-currency funds can quietly mix balances.

## 4. Solution

- One fund contract holds the allowed stablecoins (official Stellar Asset Contracts; no new token).
- The asset allowlist is fixed at initialization by SAC address, not by asset code.
- The admin creates a request in an approved asset. The amount is reserved in that asset only.
- Designated signatories approve one at a time in their own transactions; the contract records
  each signer, rejects duplicates and non-signatories.
- Execution below the threshold is refused (`ThresholdNotMet`). At the threshold the contract pays
  the stored recipient the stored amount once, in the request's asset (`NotPending` on replay).
- USDC and EURC never mix: separate balances, reservations and totals. No FX, no combined total.
- Every deposit, request, approval, payment and cancellation has a public hash, shown in the app
  and on `/verify`.

## 5. What is new or different

- **Rule, not status.** Approval is enforced by the contract, not by a dashboard badge.
- **True multi-asset accounting.** Per-asset balances and reservations; cross-asset spending is
  refused even when another asset has funds.
- **Evidence-first UI.** `/verify` needs no wallet. It shows balances, invariants, deposits,
  disbursements, each signatory approval with the signer address and approval transaction hash.
- **Typed client from the compiled Wasm**, so the frontend calls the exact deployed interface.

## 6. How Stellar is used

- **USDC and EURC Stellar Asset Contracts** on Testnet for settlement (`transfer`, `balance`, `decimals`).
- **Soroban smart contract** for custody, allowlist, per-asset reservations, threshold approvals,
  replay protection and atomic payout; typed contract events drive the audit trail.
- **Stellar RPC** for simulation, reads, submission, polling and `getEvents`.
- **Horizon** for trustlines, balances, recipient pre-flight checks, the SDEX path payment used for
  the EURC pilot tranche (faucet outage), and the Circle faucet claim that funded the main EURC round.
- **Stellar Expert** links for every contract and transaction.
- **Wallets**: Stellar Wallets Kit v2 — signing stays in the user's wallet; no secret keys in the app.

## 7. On-chain evidence (Testnet, re-checked by `npm run e2e:verify`)

Contract: `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3`
Wasm sha256: `3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205` (19,596 bytes)

| Step | Transaction hash |
|---|---|
| Upload Wasm | `d22f7cadcdf7b76c8483621655ff3dcf43ed778263058611abcc31304a4ff715` |
| Deploy contract | `2dbbfc03a9bcb050d5dec03d8e54393bf728f3ad0388db2dd82cb0b499de2274` |
| Initialize (USDC + EURC allowlist, 2-of-3) | `58d5f9ff1d327845a96abc3471685508a5d0e7ad1bcf65c4365af1f736eea87a` |
| Deposit 600 USDC | `b13968aa257ebae3acbb18144e412fedb68d6f27db7367dce78f8accfe259a38` |
| SDEX swap 50 USDC → 0.4634750 EURC | `dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557` |
| Deposit 0.40 EURC (pilot) | `94cc2dbeae9daf9d78310a5eaccd65b345705f1ed62bf6f1f61ed14dd3afee25` |
| Request #1 create (200 USDC, Borehole Pump Repair) | `55d62aa495b4aa276facd71e6f41158c6ff0c08fa67e0fc037dcbbd0ec8f2c25` |
| Request #1 approve — Signatory A | `8fbcc7f3bd3c4471352812802a3493883feaf57c18352f9ff9f92c0a33b29084` |
| Request #1 approve — Signatory B | `19fe148ba783bc97dc157c07e3be2274a2aa4119bffae9c1932de11da5a20680` |
| Request #1 execute (200 USDC paid) | `a39517ad42c1b66e22dad79dbf2ec98b8e7ce82654518524112670afad69dc1f` |
| Request #2 create (0.20 EURC pilot, Community Equipment) | `f4762bf69c7559d40fc5b270a2bf45197e569eb552a7132484ee8c92c01bef7b` |
| Request #2 approve — Signatory A | `186ef8df33f84c0a7a15923ea5676bcc59a57ec114055b84f55c3e11ccf120f1` |
| Request #2 approve — Signatory B | `779324173a47ebf622791f5cd5ad7b255c8b22dafdf4d2b60f2ae4f7d44c9d65` |
| Request #2 execute (0.20 EURC paid) | `b21144857176b39d34a630d3db986c89251da1555e04facbd7f239cee105dc85` |
| Circle faucet claim sweep (20 EURC → admin) | `c133441faf021139d45e772fb9854e948fd1e34a15c052b43d8c8eb718b9a8d2` |
| Deposit 10 EURC | `7dcfd7d73ab6f1355bb872dda8d2a9594501b7bfd9034f5a542455e25f1fb777` |
| Request #3 create (5 EURC, Community Equipment) | `4bdf0cc9697a95a9d495fb946512e7e5f0ec93bd07be321688a6350de7012935` |
| Request #3 approve — Signatory A | `d4dd6018dad58cc4958fbe7ef138bb885820991e3f28f268ef2d367b13069e92` |
| Request #3 approve — Signatory B | `d119426f11c1ed835f019386c05b2c2db532b1ba5e387d7e2e5a6134076be82a` |
| Request #3 execute (5 EURC paid) | `32d798ad68630678977d22955b0d31ea2b5c08b18e63a6a922f80d08f64b61e2` |

Final on-chain state: **USDC 400.00** (600 deposited, 200 paid) · **EURC 5.20** (10.40 deposited, 5.20 paid) · reserved 0 · 18 audit events.

Rejected attempts (refused by the contract, state unchanged):

- Execute request #1 with one approval → refused **`ThresholdNotMet`** (simulation; no failed transaction is posted).
- Request 6.2 EURC while 5.2 EURC and 400 USDC are in the contract → refused **`InsufficientAvailable`** (the pilot round recorded the same refusal at 1.2 EURC vs 0.2 available).

## 8. Three-minute demo script

Target length 3:00. Record at 1440 px desktop, Testnet loaded before recording. No wallet signing
is shown; the recorded run is the evidence. Optional subtitles from the narration column.

| Time | Screen / action | Narration |
|---|---|---|
| 0:00–0:20 | Landing `/` — hero and lifecycle console | "Community funds agree budgets and collect signatures, then someone with account access makes the payment. AMANA puts that rule on chain. One fund, USDC and EURC, on Stellar Testnet." |
| 0:20–0:40 | Scroll to "A financial decision should not end at a meeting." and "Four steps from decision to settlement." | "A request is created, reserved in its own asset, approved one signatory at a time, and paid once the threshold is reached. The contract refuses anything else." |
| 0:40–1:05 | Dashboard `/dashboard` | "This is live Testnet state. 400 USDC and 5.20 EURC in the contract, nothing reserved. Each asset keeps its own balance, reservations and totals. Nothing is converted or combined." |
| 1:05–1:30 | Fund `/fund` — asset cards, then deposit panel | "The allowlist is fixed at deployment by Stellar Asset Contract address, not by the code 'USDC'. Anyone can deposit an approved asset here; the deposit lands in that asset's lane only. The live fund holds 600 USDC and 10.4 EURC — a small pilot tranche bought on the SDEX during the faucet outage, then 10 EURC from a 20 EURC Circle faucet claim." |
| 1:30–2:00 | Requests `/disbursements` → open request #1 | "Request one: 200 USDC for a borehole pump repair. Two approvals from two different signatory wallets. Then execution pays the stored recipient, in the stored asset. Here are the creation, approval and payment transactions." |
| 2:00–2:20 | Scroll to Approval progress; then `/disbursements/3` | "Each approval is tied to a signer address and a transaction. The same flow paid request three in EURC — 5 EURC, after a 0.20 EURC pilot tranche; amounts are scaled to the faucet's 20 EURC per claim." |
| 2:20–2:40 | `/activity` | "Every event is rebuilt from contract events: deposits, requests, approvals, payments. Each row keeps its asset and links to its transaction. The full history exports as CSV." |
| 2:40–3:00 | `/verify` (top, then approvals block) → close | "The verification page needs no wallet. Anyone can check balances, invariants, deposits, payouts, and each signatory approval with its transaction hash — or run the verify script, which re-reads every recorded hash. One fund, multiple currencies, accountable execution." |

If a wallet extension is available, add an optional 20-second insert after 1:30: connect wallet,
switch to EURC in the deposit panel, and show the signature prompt without submitting.

## 9. How a judge can check the result

```bash
npm install
npm run dev            # open http://localhost:5173 (workspace), /verify, /docs
npm run e2e:verify     # re-checks state, asset metadata, invariants and every tx hash
npm run contract:test        # 23 Rust unit tests
npm run contract:test:wasm   # 2 Wasm integration tests
npm run typecheck && npm run build
# or directly in contracts/amana_fund: cargo test / cargo test --features wasm-tests
```

## 10. Screenshots

All 21 images live in `docs/screenshots/`; see the screenshot table in the root `README.md`.

## 11. Honest notes (include in the submission)

- Testnet prototype only. Demo stablecoins have no monetary value. Not audited.
- The recorded run used CLI keys via scripts. The browser wallet actions (deposit, create,
  approve, execute, cancel) are implemented with Stellar Wallets Kit and the generated client,
  but were not exercised in a browser with a wallet extension.
- EURC amounts are scaled to Circle's faucet (20 EURC per claim): 10.4 EURC deposited (0.4 pilot + 10 faucet-funded) and 5.2 EURC paid (0.2 pilot + 5); the brief's 400 EURC / 150 EURC could not be funded.
- Unauthorized execution is refused by Soroban simulation (`ThresholdNotMet`), so no failed
  on-chain transaction exists; evidence is the refusal, unchanged state and unit tests.
- No public URL yet. The repository is published at https://github.com/Fr3dy03/amana and ships a root `vercel.json` for a zero-setting Vercel import.
- Policy is fixed at initialization (no signer rotation, no asset changes without redeploy).
- Allocation caps are display metadata; the contract enforces per-asset availability only.

## 12. Before you submit

1. Repository: https://github.com/Fr3dy03/amana (branch `main`).
2. The repo URL is already in this file (section 1); paste it in the DoraHacks form.
3. Optional: record the demo video with the §8 script and upload it.
4. Paste the description from §2–§5 and the contract ID from §7.
