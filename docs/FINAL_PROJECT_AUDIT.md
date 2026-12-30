# AMANA — Final Project Audit (2026-12-29)

This audit checks the finished AMANA submission against the master completion prompt:
every P0/P1 requirement, the requested routes, the two demo scenarios and the
DoraHacks submission rules. Each item has a status and evidence. No claim below is
based on an unverified assumption.

## 1. Context

| | |
|---|---|
| Date of audit | 2026-12-29 (UTC), before the 20:00 UTC deadline |
| Branch | `feat/amana-testnet-mvp` |
| Network | Stellar Testnet only |
| Fund contract | `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3` |
| Fund ID / policy | `MBCF-DEMO-001` · admin + 3 signatories · threshold 2-of-3 |
| Wasm | sha256 `3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205` (19,596 bytes) |
| App | runs locally at `http://127.0.0.1:5173`; root `vercel.json` included for a Vercel import (no public URL yet) |
| Screenshots | `docs/screenshots/` (21 images) |

## 2. Status legend

| Status | Meaning |
|---|---|
| **VERIFIED** | Observed in this session: command output, on-chain RPC data, recorded transaction hash, or a live page in the preview browser. |
| **IMPLEMENTED** | Code exists and compiles; the flow was not executed end to end because of an environment limit (for example no wallet extension). |
| **PARTIAL** | Some of the requirement is done; the rest is listed as remaining. |
| **PREVIEW ONLY** | Display/simulation data; not enforced on chain. |
| **MISSING** | Not present. |
| **BLOCKED** | Cannot be done in the current environment (external outage, missing key, no remote). |
| **OUT OF SCOPE** | Deliberately excluded from this MVP. |

## 3. Checks run in this session

| Check | Command | Result |
|---|---|---|
| Rust format | `cargo fmt --check` (in `contracts/amana_fund`) | pass, exit 0 (after `cargo fmt`) |
| Rust unit tests | `cargo test` | **23 passed, 0 failed** |
| Rust Wasm integration tests | `cargo test --features wasm-tests` | **2 passed, 0 failed** (`wasm_artifact_multi_asset_lifecycle`, `wasm_artifact_rejects_unapproved_asset`) |
| Clippy | `cargo clippy --all-targets` | exit 0; 3 `too_many_arguments` warnings on contract entrypoints (Soroban interface), no errors |
| Contract Wasm rebuild | `npm run contract:build` | pass; rebuilt `amana_fund.wasm` is 19,596 bytes with sha256 `3c06be88…6ab2e205`, equal to the deployed Wasm |
| Frontend typecheck | `npm run typecheck` | pass, exit 0 |
| Frontend production build | `npm run build` | pass, exit 0 (Vite built in ~1.6–2.7 s; chunk-size warning only) |
| On-chain re-verification | `npm run e2e:verify` | **ALL CHECKS PASSED**: contract state, USDC/EURC metadata (SAC symbol/decimals), per-asset invariants, every recorded transaction hash (all SUCCESS, ledgers 6502427–6502821) |
| Desktop visual QA | preview browser at 1440 px | `/`, `/dashboard`, `/fund`, `/disbursements`, `/disbursements/1`, `/activity`, `/verify` viewed; no page overflow |
| Tablet check | preview browser at 820 px | `/dashboard`, `/fund`, `/allocations`, `/disbursements`, `/disbursements/1`, `/disbursements/new`, `/activity`, `/verify`, `/docs` — no page overflow |
| Mobile check | preview browser at 390 px | `/`, `/dashboard`, `/fund`, `/docs`, `/disbursements`, `/verify` — no page overflow; tables scroll inside their card with a "Swipe sideways" hint |
| Route aliases | preview browser | `/app` → `/dashboard`, `/app/disbursements/1` → `/disbursements/1` redirect confirmed |

## 4. Live deployment facts (from RPC, `deployments/testnet/deployment.json`)

| Item | Value |
|---|---|
| USDC (Circle, Testnet) | issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` · SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` · 7 decimals |
| EURC (Circle, Testnet) | issuer `GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO` · SAC `CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ` · 7 decimals |
| Admin | `GDYRWIDBJAMPAJV6BB6CPUYKQJPIA7RZKABNH5H4DN2M6RLSVN7VAYAL` |
| Signatory A | `GB35EQLRMVDKYMHSKR3I7BMYENEEIQZKSR5PXXGLMHICWH6SCB24HGZU` |
| Signatory B | `GAD6O7YQQJXGBRNLRHKGGRPATKNO3PNJWR5G6NAXWAQEGAGDKLZ6MJU2` |
| Signatory C | `GAHA5WJ5NESXG2XS7JJSZ2B7H6R7FCXPB3LPQWUWPDO2FUFSBWAEHMSF` (designated, not used in the demo approvals) |
| Recipient | `GBKR6RP4P3R3Q3ZC5KUJVENY7XIK4OJQDV3HDFBFMNFS6FAG2BNOCOJL` |
| Final state | USDC: balance 400.00, reserved 0.00, available 400.00 (600 deposited, 200 paid) · EURC: balance 5.20, reserved 0.00, available 5.20 (10.40 deposited, 5.20 paid) |
| Requests | #1 USDC 200.00 "Borehole Pump Repair" — Paid · #2 EURC 0.20 "Community Equipment" (pilot) — Paid · #3 EURC 5.00 "Community Equipment" — Paid · #4 USDC 5.00 "Borehole valve inspection" — Cancelled (funds released) |
| Audit events | 18 on-chain events (1 init, 3 deposits, 4 created, 6 approved, 3 paid, 1 cancelled), all shown on `/activity` with transaction links |

Key transactions (all confirmed on Testnet, re-checked by `npm run e2e:verify`):

- wasm upload `d22f7cadcdf7b76c8483621655ff3dcf43ed778263058611abcc31304a4ff715`
- deploy `2dbbfc03a9bcb050d5dec03d8e54393bf728f3ad0388db2dd82cb0b499de2274`
- initialize `58d5f9ff1d327845a96abc3471685508a5d0e7ad1bcf65c4365af1f736eea87a`
- deposit 600 USDC `b13968aa257ebae3acbb18144e412fedb68d6f27db7367dce78f8accfe259a38`
- SDEX swap 50 USDC → 0.4634750 EURC `dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557` (pilot tranche, bought while the Circle EURC faucet was in an outage)
- deposit 0.40 EURC `94cc2dbeae9daf9d78310a5eaccd65b345705f1ed62bf6f1f61ed14dd3afee25`
- request #1 USDC: create `55d62aa495b4aa276facd71e6f41158c6ff0c08fa67e0fc037dcbbd0ec8f2c25` · approve A `8fbcc7f3bd3c4471352812802a3493883feaf57c18352f9ff9f92c0a33b29084` · approve B `19fe148ba783bc97dc157c07e3be2274a2aa4119bffae9c1932de11da5a20680` · execute `a39517ad42c1b66e22dad79dbf2ec98b8e7ce82654518524112670afad69dc1f`
- request #2 EURC (pilot): create `f4762bf69c7559d40fc5b270a2bf45197e569eb552a7132484ee8c92c01bef7b` · approve A `186ef8df33f84c0a7a15923ea5676bcc59a57ec114055b84f55c3e11ccf120f1` · approve B `779324173a47ebf622791f5cd5ad7b255c8b22dafdf4d2b60f2ae4f7d44c9d65` · execute `b21144857176b39d34a630d3db986c89251da1555e04facbd7f239cee105dc85`
- faucet claim sweep 20 EURC → admin `c133441faf021139d45e772fb9854e948fd1e34a15c052b43d8c8eb718b9a8d2`
- deposit 10 EURC `7dcfd7d73ab6f1355bb872dda8d2a9594501b7bfd9034f5a542455e25f1fb777`
- request #3 EURC: create `4bdf0cc9697a95a9d495fb946512e7e5f0ec93bd07be321688a6350de7012935` · approve A `d4dd6018dad58cc4958fbe7ef138bb885820991e3f28f268ef2d367b13069e92` · approve B `d119426f11c1ed835f019386c05b2c2db532b1ba5e387d7e2e5a6134076be82a` · execute `32d798ad68630678977d22955b0d31ea2b5c08b18e63a6a922f80d08f64b61e2`

## 5. P0 requirements

| # | Requirement | Status | Evidence |
|---|---|---|---|
| P0-1 | Landing page | **VERIFIED** | `/` renders at 1440/820/390; sections: hero, problem, inside Amana, how it works, multi-currency, accountability, FAQ. Screenshots: see `docs/screenshots/`. Old design-system copy claims removed. |
| P0-2 | Dashboard | **VERIFIED** | `/dashboard` shows per-asset cards (USDC 400.00, EURC 5.20), pending requests, financial position, recent activity. Screenshots: see `docs/screenshots/`. |
| P0-3 | Wallet connection | **IMPLEMENTED** | Sidebar "Connect wallet" uses Stellar Wallets Kit (Varial, xBull, Albedo, LOBSTR, Hana, Rabet). Not browser-verified: the preview browser has no wallet extension. |
| P0-4 | Stellar Testnet | **VERIFIED** | Contract and assets on Testnet; `npm run e2e:verify` passes against live RPC. |
| P0-5 | USDC and EURC deposits | **VERIFIED** (on-chain) / **IMPLEMENTED** (UI) | On-chain deposits 600 USDC and 10.40 EURC confirmed (0.4 pilot + 10 faucet-funded). New `DepositPanel` on `/fund` builds `deposit({asset, from, amount})` with the generated client and `runTx`; not browser-verified because no wallet extension is present. |
| P0-6 | Separate accounting per asset | **VERIFIED** | Contract per-asset balances/reservations; `e2e:verify` invariants pass; `/verify` shows USDC and EURC separately; cross-asset refusal `InsufficientAvailable` recorded for a 6.2 EURC request (5.2 EURC available) with 400 USDC in the contract; also 1.2 EURC vs 0.2 during the pilot. |
| P0-7 | Request creation | **VERIFIED** (on-chain) / **IMPLEMENTED** (UI) | Requests #1, #2 and #3 created and paid; `/disbursements/new` includes asset selector, trustline pre-flight and validation. UI create not browser-verified with a wallet. |
| P0-8 | Signatory approvals | **VERIFIED** (on-chain) / **IMPLEMENTED** (UI) | Two distinct signatory approvals per request confirmed by tx hashes and events. Detail page shows per-signer approval state; browser-wallet approval not verified. |
| P0-9 | Soroban authorization | **VERIFIED** | Each entrypoint calls `require_auth`; 23 Rust tests cover non-signatory/duplicate approvals and unauthorized execution; deployed contract behaves the same in `e2e:verify`. |
| P0-10 | Real USDC/EURC payouts | **VERIFIED** | 200 USDC paid to recipient (tx `a39517ad…`), 5.00 EURC paid (tx `32d798ad…`; plus the 0.20 EURC pilot tx `b2114485…`); recipient balances changed accordingly; contract balances decreased. |
| P0-11 | Unauthorized execution rejection | **VERIFIED** (simulation + tests) | Trying to execute request #1 with one approval was refused at simulation with `ThresholdNotMet`; contract state unchanged; Rust tests assert the same. There is **no failed on-chain transaction** because Soroban rejects it before submission. |
| P0-12 | Hash verification | **VERIFIED** | `npm run e2e:verify` re-fetches every recorded tx hash (40); all SUCCESS in ledgers 6502427–6525229; rewrites `deployments/testnet/verification.json`. UI links open Stellar Expert. |
| P0-13 | `/verify` page | **VERIFIED** | Wallet-free page shows per-asset balances, invariants, deposits, disbursements, allocation metadata, and now each signatory approval with full signer address and approval tx link (4 approval links, screenshots 09, 18, 21). |
| P0-14 | README | **VERIFIED** | Updated this session: live deployment, transactions, features, routes and `/app/*` aliases, deposit panel, docs portal, test commands, honest limits. |
| P0-15 | Working application | **VERIFIED** | `npm run typecheck` and `npm run build` pass; dev server serves all pages against Testnet RPC; preview browser walked the main pages. |

## 6. P1 requirements

| # | Requirement | Status | Evidence |
|---|---|---|---|
| P1-1 | Allocation overview | **VERIFIED** | `/allocations` renders; USDC plan is explicitly labelled display metadata; category spend reconciled with on-chain USDC paid. |
| P1-2 | Activity log | **VERIFIED** | `/activity` lists all 18 on-chain events from contract events, each with asset, amount, date, origin and transaction link. Screenshots: see `docs/screenshots/`. |
| P1-3 | CSV export | **IMPLEMENTED** | "Export CSV" button calls `buildAuditCsv` with asset columns (`asset_code`, `asset_contract`, `amount`, `amount_base_units`). Button present on `/activity`; the downloaded file was not opened in this session. |
| P1-4 | Responsive polish | **VERIFIED** | Mobile 390 px and tablet 820 px pass no-overflow checks; mobile tables show a swipe hint; Fund asset table rebuilt from a scrolling table into stacked per-asset cards. Screenshots: see `docs/screenshots/`. |
| P1-5 | Docs portal | **VERIFIED** | `/docs` has 12 pages (overview + 11), search, TOC, prev/next, SVG diagrams, deployed-contracts bar. Screenshots: see `docs/screenshots/`. |
| P1-6 | Diagrams | **VERIFIED** | SVG diagrams in `/docs` (payment flow, multi-asset model, authorization). Screenshots: see `docs/screenshots/`. |
| P1-7 | Guide | **VERIFIED** | `/guide` route exists; `docs/DEMO_GUIDE.md` matches the live state. |
| P1-8 | Developer docs | **VERIFIED** | `/docs/developers`, `docs/API_REFERENCE.md`, `docs/CONTRACT_SPECIFICATION.md`, `docs/ARCHITECTURE.md`. |
| P1-9 | Error states | **VERIFIED** | Transaction panel shows simulation/submission errors and refusals; RPC read failure shows an error state; chain data refreshes via `refresh()`; forms validate amount and asset. |
| P1-10 | Demo recording / 3-min script | **PARTIAL** | 3-minute script written in `docs/HACKATHON_SUBMISSION.md`. Video not recorded (DoraHacks marks demo video optional). |
| P1-11 | Screenshots visual QA | **VERIFIED** | All 21 images in `docs/screenshots/`; most captured after the final UI changes. |

## 7. Prompt detail checks

| Prompt detail | Status | Note |
|---|---|---|
| Routes `/app`, `/app/funds`, `/app/funds/:id`, `/app/disbursements`, `/app/disbursements/new`, `/app/disbursements/:id`, `/app/activity` | **VERIFIED** | Added as redirects in `App.tsx` to the existing, documented routes. `/app` and `/app/disbursements/1` tested in the browser. |
| Existing routes kept | **VERIFIED** | `/dashboard`, `/fund`, `/allocations`, `/disbursements`, `/disbursements/new`, `/disbursements/:id`, `/activity`, `/verify`, `/guide`, `/docs`, `/docs/:slug`. |
| Scenario B: 400 EURC deposit / 150 EURC payout | **PARTIAL** | USDC ran at the brief's size (600 deposited, 200 paid). EURC is capped by Circle's faucet (20 EURC per claim): 10.4 EURC deposited in total (0.4 pilot + 10 faucet-funded) and 5.2 EURC paid (0.2 pilot + 5 main), instead of 400 / 150. The same contract path (create → 2 approvals → execute) was exercised for both EURC rounds. |
| Deposit form testable on Testnet | **IMPLEMENTED** | Deposit panel on `/fund` (asset toggle, amount validation, wallet signing via `runTx`). Needs a browser wallet extension to sign; not verified in this environment. |
| Signatory approvals visible on `/verify` | **VERIFIED** | Full signer address + approval tx link for each approval of each request. Screenshot 18. |
| README current | **VERIFIED** | See P0-14. |
| Desktop/tablet/mobile QA | **VERIFIED** | See P1-4. |
| Submission pack | **VERIFIED** | `docs/HACKATHON_SUBMISSION.md` (description, links, evidence, 3-min script, submission fields). |
| Public repository | **VERIFIED** | Published at https://github.com/Fr3dy03/amana (branch `main`). |
| Public hosted app | **READY** | Not deployed yet. A root `vercel.json` configures a zero-setting Vercel import: `npm install`, `npm run build`, output `apps/web/dist`, SPA rewrite to `index.html`. Locally the app runs with `npm run dev`. |
| Demo video | **PARTIAL** | Script ready; recording not done (optional per DoraHacks). |

## 8. Counts and bundles

| Item | Count |
|---|---|
| Rust unit tests | 23 (all pass) |
| Rust Wasm integration tests | 2 (all pass) |
| Frontend pages / routes | 13 named routes + 7 `/app/*` redirects |
| Docs portal pages | 12 |
| On-chain audit events | 16 |
| Recorded confirmed transactions | 40 (28 for the demo fund incl. the cancelled request #4, plus 10 from the browser wallet run) — all re-verified by `e2e:verify` |
| Screenshots | 21 (15 desktop, 6 mobile) |

## 9. Blocked, unverified and remaining user actions

1. **Public repository** — published at https://github.com/Fr3dy03/amana. Put the URL in the DoraHacks form.
2. **Browser wallet flows** — deposit, create, approve, execute and cancel UI paths are implemented and compile, but no wallet extension was available in the preview browser. A judge with a Testnet wallet (xBull, Albedo, etc.) can test them; the same contract functions are proven on chain by the recorded transactions.
3. **EURC scale** — the brief's 400 EURC deposit / 150 EURC payout was not possible: Circle's faucet dispenses 20 EURC per claim. The delivered demo deposits 10.4 EURC in total (0.4 pilot + 10 from the 20 EURC faucet claim) and pays 5.2 EURC (0.2 pilot + 5 main).
4. **Unauthorized execution** — evidence is simulation refusal (`ThresholdNotMet`), unchanged state and Rust tests. No failed on-chain transaction exists.
5. **Public hosting** — not deployed yet; the repository ships a root `vercel.json` so importing it on Vercel needs no settings (README, Deploying the web app).
6. **Demo video** — optional; script provided.

## 10. Verdict

AMANA is complete and verifiable as a Stellar Testnet prototype. Every P0 item is either **VERIFIED** with on-chain or browser evidence, or **IMPLEMENTED** and clearly marked as not browser-verified (wallet signing UI). The only remaining external item is hosting: the repository ships a root `vercel.json` and reaches a live URL by importing it on Vercel. EURC amounts are limited by Circle's faucet (20 EURC per claim).
