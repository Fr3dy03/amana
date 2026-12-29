# AMANA — Presentation Audit (2026-12-29)

Audit of the existing product presentation before the Veto-inspired presentation polish. It covers the landing page, workspace, `/verify`, `/guide`, the documentation folder, the live Testnet state and the rendered app (desktop 1440px, inspected in the local browser).

## 1. What exists today

| Area | State found |
|---|---|
| Landing page (`/`) | Long single page in the "Chalk / Vermilion" palette: hero + live lifecycle console, governance rail, budget sculpture, reconciliation sandbox, manifesto, FAQ. Headline: "Approved by committee. Enforced by contract." |
| Workspace | `/dashboard`, `/fund`, `/allocations`, `/disbursements`, `/disbursements/new`, `/disbursements/:id`, `/activity` — working, live read of the Testnet contract. |
| Public record | `/verify` — read-only page: balances per asset, invariants, allocation plan, disbursements, approvals, hash links, print button. |
| Guide | `/guide` — recorded run + hashes + "try it" steps. It uses workspace chrome, not a documentation layout. |
| Documentation | Markdown files in `docs/` only (repository reading). **There is no `/docs` interface in the app.** |
| Design system | Tailwind v4 theme: Archivo display + Manrope body + IBM Plex Mono; chalk `#F7F7F5`, obsidian `#0E0E10`, vermilion `#D93B1E`, teal `#0B6E75`. No serif, no green identity. |
| Contract / Testnet | Multi-asset contract `CB34AHUQ…YW3` live; USDC 400 balance (600 deposited / 200 paid), EURC 5.20 balance (10.40 deposited / 5.20 paid). |
| Supported assets | Circle Testnet USDC and EURC SACs, immutable allowlist. |
| Wallet | Stellar Wallets Kit v2; connect/approve/execute UI wired; browser-wallet signing not exercised in this audit. |
| Screenshots | Six older PNGs in `docs/screenshots/` (landing, dashboard, requests, request detail, activity, verify) from the previous palette. |

## 2. What looks unfinished or generic

1. **No documentation portal.** A judge cannot read architecture, payment flow, authorisation, verification, privacy, Testnet steps or developer details inside the product. Markdown files are invisible to a visitor.
2. **Landing narrative is weak for a non-technical reader.** It opens with a contract-centric slogan ("Approved by committee. Enforced by contract.") and three decorative widgets. The problem (a decision recorded is not a decision enforced) is never explained. There is no multi-stablecoin explanation, no "why Stellar" section, and no documentation CTA.
3. **Visual identity reads as generic tech/SaaS.** Red-on-grey with Archivo is sharp but has no institutional finance character. There is no serif editorial voice and no indication of a community-fund product.
4. **No visual diagrams.** Architecture, payment flow, authorisation, multi-asset accounting and data boundaries exist only as prose in Markdown. Nothing explains the mechanism visually.
5. **Verification page lacks the evidentiary frame.** It shows data well but does not separate "on-chain verified" from "descriptive metadata", and has no link to technical documentation.
6. **Testnet instructions live on a workspace-styled page** with amounts from the earlier EURC plan in places; the new docs need one clean step-by-step guide tied to the live deployment.
7. **Inconsistent colour usage.** Teal is used for data accents, red for brand, amber for issuer risk, grey borders everywhere — pleasant but not a coherent brand system.

## 3. Improvements required (and implemented in this pass)

| # | Improvement | Where |
|---|---|---|
| 1 | New institutional palette (forest `#153D32`, emerald `#27664F`, ink `#202923`, ivory `#F7F6F0`, paper `#FDFCFA`, sage `#DDE8DF`, brass `#B58C50`), editorial serif for display headings, sans for UI, mono for technical text. | `apps/web/src/index.css`, all pages via token mapping |
| 2 | `/docs` three-column documentation portal: sticky sidebar, article column, "On this page" TOC, top bar with wordmark / docs label / search / app + verification links, mobile drawer, breadcrumbs, prev/next, code copy controls, callouts, tables, diagrams. | `apps/web/src/docs/**` |
| 3 | Narrative documentation A–K: Understand, Why, Payment flow, Authorization, Multi-stablecoin, Stellar, Verify a payment, Privacy, Testnet guide, Developers, What works today. | `apps/web/src/docs/pages/*.tsx` |
| 4 | Original SVG diagrams: fund→authorisation→execution→verified payment hero illustration; system architecture; multi-asset accounting; 2-of-3 authorisation with refusal path; disbursement lifecycle; data boundaries. | `apps/web/src/components/docs/diagrams.tsx` |
| 5 | Landing rewrite: problem-first story, "Community funding deserves accountable execution.", product preview, how it works, multi-asset section, authorisation section, why Stellar, Testnet + docs CTAs. | `apps/web/src/pages/Landing.tsx`, header/footer |
| 6 | `/verify` polish: evidence-layer header, verified-vs-descriptive badges, link to the verification docs page. | `apps/web/src/pages/Verify.tsx` |
| 7 | Fresh screenshots of the redesigned pages (desktop + mobile check), reviewed for hierarchy, spacing and defects. | `docs/screenshots/**` |
| 8 | Documentation synced with the real deployment (contract id, SACs, hashes, balances, tools, tests, honest status). | this file + `apps/web/src/docs/**` |

## 4. What is preserved

- Contract, client, scripts, deployment, wallet integration and all financial workflows are untouched.
- Existing routes and their behaviour (`/dashboard`, `/fund`, `/disbursements`, `/activity`, `/verify`, `/guide`, ...) work as before.
- Existing documentation in `docs/*.md` is kept; it remains the engineering reference.

## 5. Honest constraints recorded

- EURC demo amounts are scaled to Circle's Testnet faucet (20 EURC per claim): 10.4 deposited / 5.2 paid in total (0.4 / 0.2 pilot + 10 / 5 main); this is stated on the pages that show the demo.
- Browser-wallet signing was not exercised; the UI states this boundary honestly.
- No automatic currency conversion exists anywhere.
- No legal/regulatory compliance claim is made.
