# AMANA — Initial Workspace Audit (Phase 0)

**Audit timestamp:** 2026-12-28, 11:02–11:15 UTC (14:02–14:15 local, UTC+3)
**Deadline (authoritative, DoraHacks):** 2026-12-29 20:00 UTC — re-verified same-day by discovery research (`isExtended:false`).
**Time remaining at audit:** ≈ **32.9 hours**.
**Competition:** Stellar Hacks: Full Orbit — rubric: Working product 30 · Innovation 25 · Market fit 25 · Code quality 20. Judges clone, build, run and check on-chain references. Submission needs a public repo with README, something running on Stellar (contract IDs or tx hashes), and run instructions.

---

## 1. Workspace contents (pre-build)

`C:\Users\HP\Documents\stellarbest\`

| Entry | Kind | Notes |
|---|---|---|
| `stellar-hacks-customer-product-discovery/` | Research docs (23 files) | Prior product-discovery research (CirclePot, custody red-team, competition context). Read in Phase 0; **not part of the AMANA product**. |
| `stellar-hacks-product-discovery/` | Research docs (13 files) | Earlier discovery pass (AgentLedger etc.). Same status. |

- **No application repository existed.** No source code, no package.json, no git repository (`git status` → `fatal: not a git repository`).
- No `.env` / secrets files present in the workspace.
- No environment variables matching `STELLAR|SOROBAN|DEPLOY|VERCEL|NETLIFY|GITHUB|CIRCLE|USDC|TOKEN` were set.

## 2. Toolchain

| Tool | Version | Status |
|---|---|---|
| Node.js | v24.20.0 | OK (satisfies JS SDK 17.x requirement of Node ≥ 22.12) |
| npm | 11.19.0 | OK |
| rustc / cargo | 1.98.1 | OK (≥ 1.91 required by current Soroban docs) |
| Stellar CLI | 30.0.1 (stellar-xdr 30.0.0) | OK |
| Rust targets | `wasm32v1-none`, `wasm32-unknown-unknown`, `x86_64-pc-windows-msvc` | `wasm32v1-none` installed — correct target for current SDK generation |
| git | 2.55.0.windows.5 | OK; identity configured (`ColdRoute Bot <coldroute@domain.example>`) |
| gh / vercel / netlify / docker | — | **Not found** — no hosted-deploy path available; judges run locally per README |

## 3. Package-registry checks (2026-12-28)

| Package | Latest at audit | Decision |
|---|---|---|
| `@stellar/stellar-sdk` | 17.5.0 | Use (official JS SDK) |
| `@creit.tech/stellar-wallets-kit` | 2.8.0 (v2; v3 beta under `next` 3.0.0-beta.2) | Use stable v2 per prompt guidance; verify exact API from installed types |
| `soroban-sdk` (crates.io) | 30.1.0 | Use |
| `vite` | 8.4.6 | Use (React SPA) |
| `react` | 19.3.1 | Use |
| `tailwindcss` | 4.3.5 | Use (v4, CSS-first config) |
| `react-router-dom` | 7.18.8 | Use |
| `lucide-react` | 1.96.0 | Use (icon system) |
| `typescript` | 7.1.2 | Use strict mode |

## 4. Research context consumed

Read for context (mission §3): `01_competition_and_judging_context.md`, `03_stellar_existing_capabilities.md`, `09_judge_simulation_and_hackathon_assessment.md`, `11_final_product_recommendation.md`, `12_selected_product_and_demo_brief.md`, `16_custody_security_and_regulatory_assessment.md` (CirclePot red-team: custody honesty, testnet-only disclosure, never claim regulatory compliance, judges reward verifiable evidence).

Key carry-over lessons applied to AMANA:
1. Testnet-only prototype with loud, honest disclaimers (no real funds, not a financial service).
2. Judges must verify everything independently (tx hashes, contract ID, verify scripts).
3. No secrets in the repo; disposable testnet keys only; `.env.example` provided.
4. Working product is the heaviest rubric item — one workflow built end-to-end on Testnet.
5. "Claims judges can't confirm count as not done" — every README claim links to on-chain evidence.

Prior research recommended CirclePot/AgentLedger; the mission prompt supersedes those with **AMANA** (community fund governance + Soroban-enforced disbursement authorisation). Research is context only; no old code exists to reuse.

## 5. Decisions taken at audit (non-blocking defaults)

| # | Decision | Rationale |
|---|---|---|
| D1 | `git init` at workspace root; project files at top level (apps/, contracts/, packages/, scripts/, docs/, deployments/) | No existing repo; workspace root becomes the AMANA repo |
| D2 | Feature branch `feat/amana-testnet-mvp` | Git safety per mission §5 (done) |
| D3 | Prior research directories preserved on disk but **excluded from the product repo via `.gitignore`** | They cover rejected products; the submitted repo presents AMANA cleanly. Files untouched. |
| D4 | Frontend = Vite + React 19 + TypeScript (strict) + Tailwind v4 + React Router 7 | Lightweight SPA; no backend needed; static build; fast judge setup |
| D5 | No backend/database; on-chain state authoritative; small config for off-chain fund display metadata | Mission §7 "backend only if genuine value" |
| D6 | No hosted deployment (no credentials/CLIs in environment); judges run locally via documented commands | Hosting accounts unavailable; mission allows run instructions |
| D7 | Demo/testnet keys are disposable and live outside the repo (Stellar CLI global identity store / gitignored state) | Never commit secrets |
| D8 | Testnet USDC SAC + issuer per official docs, re-verified live before deployment | Mission §6.D |

## 6. Blockers identified

None blocking. Watch-items:
- **Testnet USDC acquisition** for demo accounts (Circle testnet faucet path being researched; documented manual fallback).
- npm registry latency in this environment (individual queries ~2–8 s; installs may be slow — budget time).

## 7. Phase acceptance

- [x] Workspace inspected; no existing app overwritten.
- [x] Tool versions recorded (Node, Rust, Cargo, Stellar CLI, targets).
- [x] Git state recorded (no repo → initialized fresh, branch `feat/amana-testnet-mvp`).
- [x] Environment variables checked without printing values (none present).
- [x] Deadline recalculated: ≈32.9 h remaining at 11:02 UTC on 2026-12-28.
- [x] Next: Phase 1 specification documents → Phase 2 contract.

