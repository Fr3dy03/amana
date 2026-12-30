# AMANA — Technical Decisions (ADR log)

Each decision: context → choice → why. Newest last.

## TD-01 — Soroban contract as the enforcement layer (not a backend)
**Context:** The product promise is "a payment cannot become executable because someone marked it approved in a database."
**Choice:** Put fund custody, approval counting and payment release in a Soroban contract; the web app holds no keys and no authority.
**Why:** Only a contract can make the rule itself the gatekeeper. A backend could only promise to obey it.

## TD-02 — One fund per contract instance; policy fixed at `initialize`
**Context:** Mission requires a small, secure, understandable contract; avoids governance-protocol creep.
**Choice:** `initialize` fixes admin, token, signatories (≤10), threshold. No post-init policy mutation.
**Why:** Signer-rotation flows multiply attack surface. Deferred with honest documentation; new policy = new deployment.

## TD-03 — Per-signatory approval transactions (not one multi-signed tx)
**Context:** Coordinating several independent people to sign one atomic envelope is fragile across wallets.
**Choice:** `approve_disbursement(signer, id)` records one signatory's approval per transaction, authorized by `signer.require_auth()`.
**Why:** Matches how committees actually sign (sequentially, independently, asynchronously); trivial wallet UX; on-chain state still guarantees the threshold.

## TD-04 — Permissionless execution once threshold is met
**Context:** Who should be allowed to trigger `execute_disbursement`?
**Choice:** Anyone. The function takes no auth; the rule (threshold + stored recipient/amount) is the only gate.
**Why:** An approved payment should not be blocked because one operator is offline. The executor cannot influence where money goes. Reduces privileged-key surface.

## TD-05 — Reserved-funds accounting on-chain
**Context:** Multiple pending requests could otherwise promise the same balance.
**Choice:** `create_disbursement` reserves the amount (`Reserved += amount`) and requires `amount ≤ token_balance − Reserved`. Execute/cancel release the reservation; total balance is always read live from the SAC.
**Why:** Prevents over-commitment with one O(1) counter; `available = balance − reserved` is checkable by anyone from contract state.

## TD-06 — Cancellation policy
**Context:** Requests may need to be withdrawn; but arbitrary cancellation after sign-offs would let the admin bypass signatories.
**Choice:** Only the fund admin (who is always the request creator, since only the admin can create) may cancel, and only while the request is Pending. Cancelling releases the reservation; Paid is terminal.
**Why:** Clear, testable policy; cancellation can never move money (it only frees reserved funds); no partial-approval limbo that permanently locks reserved funds.

## TD-07 — Duplicate protection fingerprint
**Context:** Accidental double submission of the same request would double-reserve funds.
**Choice:** While a request is Pending, an identical `(recipient, amount, resolution_ref)` tuple is rejected (`DuplicateRequest`); the fingerprint is cleared when the request leaves Pending.
**Why:** O(1) guard against the realistic mistake; still allows legitimate re-issuance after execution/cancel.

## TD-08 — Amounts as `i128` base units; never floats in JS
**Context:** Stellar assets use 7 decimals.
**Choice:** All amounts are integer stroops on-chain; the SPA parses/formats decimal strings with BigInt helpers (no floating-point money math).

## TD-09 — Token: existing Testnet USDC SAC, validated at init
**Context:** Mission forbids issuing an Amana token; requires the canonical Stellar Asset Contract.
**Choice:** Pass the USDC SAC address (`CBIELT...`) to `initialize`, which probes `decimals()` and rejects non-token addresses. Deposits/executions use SEP-41 `transfer` via the SDK token client.
**Why:** Reuses official infrastructure; the contract stays generic over any SEP-41 asset (USDC is configuration, not hard-coded).

## TD-10 — Frontend: Vite SPA, no Next.js
**Context:** No backend exists; deep SSR is unnecessary; judge setup speed matters.
**Choice:** Vite 8 + React 19 + TS strict + Tailwind v4 + React Router 7, static build.
**Why:** Fast install/build/run; everything is client-rendered against public RPC; works as static hosting anywhere.

## TD-11 — Wallet integration: Stellar Wallets Kit v2 (stable), v3 beta not used
**Context:** npm `@creit.tech/stellar-wallets-kit` latest stable is 2.8.0 (v3 is beta under `next`).
**Choice:** v2 stable with its documented API; supported wallets via Stellar Wallets Kit v2: Varial, xBull, Albedo, LOBSTR, Hana, Rabet.
**Why:** Prompt requires a compatible current version; beta dependencies risk demo failure. Exact API confirmed from the installed package's own typings.

## TD-12 — Typed contract client via `stellar contract bindings typescript`
**Context:** Mission asks for generated typed clients where practical; deprecated binding commands must be avoided.
**Choice:** Generate `packages/contract-client` from the deployed contract spec with the Stellar CLI (current recommended workflow), wrap it in thin app-level services.
**Why:** Type-safe invocations, correct XDR conversion, and it proves the app talks to the exact deployed Wasm interface.

## TD-13 — Audit trail from contract events + on-chain state; CSV client-side
**Context:** Deposits/approvals/executions must be listable with tx hashes; no backend.
**Choice:** Query RPC `getEvents` for the contract, decode with `scValToNative`, merge with disbursement records; CSV export generated in-browser from the same data.
**Why:** Everything shown is reconstructable by a third party; nothing invented client-side. RPC event retention limits are documented.

## TD-14 — Disposable demo keys outside the repo
**Context:** Scripted Testnet demo needs signing keys for admin/signers/recipient.
**Choice:** Keys are generated by setup scripts into the Stellar CLI's global identity store and/or gitignored `scripts/.state/`; only public addresses and tx hashes are committed (`deployments/testnet/deployment.json`).
**Why:** No secrets in git; judges can create their own wallets to act as signatories; disclosed as disposable Testnet-only credentials.

## TD-15 — Testnet USDC acquisition for the demo fund
**Context:** Circle's public faucet dispenses 20 USDC per address per 2h behind a captcha; the 1,000 USDC demo target exceeds it.
**Choice:** Obtain testnet USDC programmatically where possible (e.g. Testnet DEX swap of friendbot XLM, or documented faucet steps) and record exactly how the demo float was sourced in KNOWN_LIMITATIONS / DEMO_GUIDE. If programmatic acquisition is unavailable at build time, scale demo amounts to the available float and disclose it — never fake USDC or issue a substitute token.
**Why:** Mission forbids issuing an Amana token and forbids presenting mock payments as real. Honest scaling beats fake scale.

## TD-16 — Static build: local run first, then hosted on Vercel
**Context:** No hosting credentials/CLIs in the environment (no gh/vercel/netlify).
**Choice:** Provide `npm run dev`/`npm run preview` with zero configuration; contract + token addresses are public constants in config.
**Why:** Rules allow run instructions; local SPA hits public Testnet RPC directly; nothing extra for a judge to provision.
**Update (2026-12-30):** a root `vercel.json` configures a Vercel import (install, build, output `apps/web/dist`, SPA rewrite) so the same static build can be hosted without code changes. The import has been done: the app is live at https://amana-weld.vercel.app/. Vercel selects `apps/web` as the project root; `apps/web/vercel.json` carries the SPA rewrite and the `apps/web` `prebuild` compiles the contract client. The local run path remains supported.

## TD-17 — Closed expenditure-category vocabulary (on-chain enum)
**Context:** The first draft stored `category` as free text; meaningless or inconsistent category strings would make allocation reporting (the per-category breakdown in the UI) unreliable.
**Choice:** `create_disbursement` takes a `Category` enum (`Water, Education, Health, Energy, Infrastructure, Environment, Enterprise, Other`). The enum is stored in the request and emitted as a topic on `disbursement_created`.
**Why:** Invalid categories become un-constructible at the interface (stronger input validation with less code), and the UI's allocation buckets always reconcile with on-chain data. Still not a budget enforcement — allocation *limits* remain display metadata (documented).

## TD-18 — Frontend design system ported from the supplied AMANA design
**Context:** The supplied `C:\Users\HP\Documents\amana` project contains a complete, higher-craft design system ("Swiss-Industrial": chalk/obsidian/vermilion/mineral-teal palette, Archivo + Manrope + IBM Plex Mono, hairline hierarchy, restrained radii). Its code runs on a preview state adapter with simulated data.
**Choice:** Port that design system (tokens, primitives, landing compositions, sidebar shell) into `apps/web`, wiring every component to the live on-chain data layer, and rewrite all copy in our own words. Preview-mode wording was replaced with accurate Testnet-live wording; simulated hero interactions became a stepper over the *recorded* on-chain lifecycle, 
**Why:** It matches the quality bar of competing hackathon submissions while keeping AMANA's own identity (no competitor design was copied) and keeps every claim accurate to what the contract actually does.


