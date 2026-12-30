# AMANA — Project Completion Checklist

Status keys: `[x]` done and verified · `[~]` done in code, not fully verified · `[ ]` open · `[!]` blocked · `[-]` out of scope.

Deadline: **29 Dec 2026, 20:00 UTC** (DoraHacks). Audit details: `docs/FINAL_PROJECT_AUDIT.md`.

## P0 — Must have (submission-critical)

| # | Item | Status | Evidence | Remaining action |
|---|---|---|---|---|
| 1 | Landing page | `[x]` | 1440/820/390 render checks; screenshots 01, 02, 11 | none |
| 2 | Dashboard with per-asset balances | `[x]` | USDC 400.00, EURC 5.20 live; screenshots 10, 13 | none |
| 3 | Wallet connect button | `[~]` | Stellar Wallets Kit wired in sidebar; not signed in preview browser | try with a Testnet wallet extension |
| 4 | Stellar Testnet only | `[x]` | `npm run e2e:verify` passes against Testnet RPC | none |
| 5 | Deposit 600 USDC | `[x]` | tx `b13968aa…59a38`, balance 600 → 400 after payout | none |
| 6 | Deposit EURC | `[x]` | 10.40 EURC in total: 0.40 pilot (`94cc2dbe…fee25`) + 10.00 faucet-funded (`7dcfd7d7…fb777`) | none |
| 7 | Deposit form in the app | `[~]` | `DepositPanel` on `/fund` (USDC/EURC toggle, validation, wallet signing) | sign with a browser wallet |
| 8 | Separate per-asset accounting | `[x]` | Contract per-asset balance/reserved/available; invariants pass; 1.2 EURC refused with 400 USDC present | none |
| 9 | Request creation (USDC and EURC) | `[x]` on-chain / `[~]` UI | Requests #1 and #2 created by script; `/disbursements/new` implemented | sign with a browser wallet |
| 10 | Signatory approvals (2-of-3) | `[x]` on-chain / `[~]` UI | 2 approvals per request on-chain; detail page shows approver state | sign with a browser wallet |
| 11 | Soroban authorization enforced | `[x]` | `require_auth`, 23 Rust tests, live contract behaviour | none |
| 12 | Real USDC payout 200.00 | `[x]` | tx `a39517ad…dc1f`, recipient +200 USDC | none |
| 13 | Real EURC payout (0.20 pilot + 5.00 faucet-funded) | `[x]` | tx `b2114485…dc85` (pilot) and `32d798ad…b61e2` (main), recipient +0.20 then +5.00 EURC (scaled to the faucet's 20 EURC per claim) | none |
| 14 | Unauthorized execution rejected | `[x]` | Simulation `ThresholdNotMet` at 1 approval; state unchanged; Rust tests; no failed tx exists by design | none |
| 15 | Transaction hash verification | `[x]` | `npm run e2e:verify` — all hashes SUCCESS, ledgers 6502427–6502821 | none |
| 16 | `/verify` public page | `[x]` | Balances, invariants, deposits, disbursements, allocations, signatory approvals with addresses + tx links | none |
| 17 | README current | `[x]` | Updated: deployment, hashes, features, routes, `/app/*` aliases, tests, honest limits | none |
| 18 | Working app (typecheck, build, dev server) | `[x]` | `npm run typecheck` pass, `npm run build` pass, preview browser OK | none |
| 19 | Signatory approvals visible on `/verify` | `[x]` | 2 approval blocks, 4 approval tx links; screenshot 18 | none |
| 20 | `/app/*` routes | `[x]` | Redirects added in `App.tsx`; `/app` and `/app/disbursements/1` tested | none |

## P1 — Should have

| # | Item | Status | Evidence | Remaining action |
|---|---|---|---|---|
| 21 | Allocation overview `/allocations` | `[x]` | Renders at 820; USDC plan labelled display metadata | none |
| 22 | Activity audit trail | `[x]` | 18 events with asset and tx links; screenshot 17 | none |
| 23 | CSV export | `[~]` | Button + `buildAuditCsv` with asset columns present | open a downloaded CSV once to confirm columns |
| 24 | Responsive polish (desktop/tablet/mobile) | `[x]` | No page overflow at 1440/820/390; mobile swipe hint; Fund cards rebuilt | none |
| 25 | Docs portal `/docs` | `[x]` | 12 pages, search, TOC, prev/next, diagrams, deployed-contract bar | none |
| 26 | Diagrams | `[x]` | SVG diagrams in docs; screenshots 04–06 | none |
| 27 | Guide `/guide` + `docs/DEMO_GUIDE.md` | `[x]` | Route works; guide matches live state | none |
| 28 | Developer documentation | `[x]` | `/docs/developers`, `API_REFERENCE.md`, `CONTRACT_SPECIFICATION.md`, `ARCHITECTURE.md` | none |
| 29 | Error states | `[x]` | Tx progress panel errors, RPC failure state, form validation | none |
| 30 | Screenshots (visual QA) | `[x]` | 21 screenshots in `docs/screenshots/` | none |
| 31 | 3-minute demo script | `[x]` | In `docs/HACKATHON_SUBMISSION.md` §8 | none |
| 32 | Demo recording | `[ ]` | Optional per DoraHacks | record with the script if time allows |

## P2 — Nice to have

| # | Item | Status | Note |
|---|---|---|---|
| 33 | Public hosted URL | `[ ]` | App runs locally; no deployment was requested or configured |
| 34 | Public repository remote | `[!]` | No remote configured; user must create a public repo and push |
| 35 | Browser-wallet end-to-end demo | `[!]` | No wallet extension in preview browser |
| 36 | Scenario B at full size (400 EURC / 150 EURC payout) | `[!]` | Circle's faucet caps 20 EURC per claim; 10.4 EURC deposited / 5.2 EURC paid in two rounds |
| 37 | Signer rotation / asset enable-disable | `[-]` | Policy fixed at initialization by design |
| 38 | FX conversion / combined valuation | `[-]` | Out of scope: assets are never mixed |
| 39 | Fiat on/off-ramp | `[-]` | Out of scope |
| 40 | Smart-contract audit | `[-]` | Prototype; not audited |

## External blockers

| Blocker | Impact | Owner action |
|---|---|---|
| No git remote | Cannot submit a public repo link | Create a public repository, add remote, push `feat/amana-testnet-mvp` |
| EURC faucet limit (20 EURC per claim) | EURC scenario scaled to 10.4 deposited / 5.2 paid in two rounds; pilot tranche when the faucet was down | none (documented honestly) |
| No wallet extension in test browser | Wallet-signed UI actions not browser-verified | optional: test with xBull/Albedo on Testnet |
| Demo video optional | No video file | optional: record with the 3-minute script |

## Final gate

- [x] `cargo fmt --check` clean
- [x] `cargo test` 23/23, `cargo test --features wasm-tests` 2/2
- [x] `cargo clippy --all-targets` exit 0 (warnings only)
- [x] `npm run typecheck` pass
- [x] `npm run build` pass
- [x] `npm run e2e:verify` all checks passed
- [x] Visual QA screenshots saved
- [x] README, audit, checklist, submission pack written
- [ ] Public repo pushed with URL added to the submission (user action)
