# AMANA — Architecture

## 1. System overview

```text
┌───────────────────────────── Browser (SPA) ─────────────────────────────┐
│  React 19 + TypeScript (strict) + Vite + Tailwind v4                    │
│  pages/         landing, dashboard, fund, allocations, disbursements,   │
│                 new request, request detail, activity, verify, guide    │
│  services/      stellar.ts  — RPC reads, tx assembly, simulation,       │
│                               submission, polling, event queries        │
│                 wallet.ts   — Stellar Wallets Kit v2 wrapper            │
│                 contracts.ts— typed calls into packages/contract-client │
│                 events.ts   — decode contract events → audit trail      │
│  config/        fund.config.json — off-chain display metadata only      │
│                 deployment.json  — public addresses                     │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ JSON-RPC (soroban-testnet.stellar.org)
                                │ + wallet signing (browser extension)
                    ┌───────────▼───────────┐
                    │   Stellar Testnet      │
                    │  ┌─────────────────┐   │
                    │  │ amana_fund      │   │  holds USDC balance,
                    │  │ Soroban contract│   │  enforces approvals
                    │  └───────┬─────────┘   │
                    │          │ transfer    │
                    │  ┌───────▼─────────┐   │
                    │  │ USDC SAC        │   │  Stellar Asset Contract for
                    │  │ (SEP-41 token)  │   │  testnet USDC (Circle issuer)
                    │  └─────────────────┘   │
                    └────────────────────────┘
```

**No backend.** The SPA talks directly to Stellar RPC and the browser wallet. No server-side component that could bypass contract rules; no database; no server-held signing key.

## 2. Trust boundaries

| Boundary | What crosses it | Trust assumption |
|---|---|---|
| Fund contract ↔ USDC SAC | transfers via SEP-41 `transfer` | SAC is the canonical Stellar Asset Contract (audited protocol code) |
| Signatory wallet ↔ dApp | signed Soroban transaction (auth entry included) | Wallet signs exactly the invocation shown; signing key never leaves the wallet |
| dApp ↔ Stellar RPC | reads, simulations, submissions | RPC is untrusted transport: financial truth comes from contract state/events and network-verified tx results |
| dApp config ↔ chain | display names, allocation plan | Config is **display metadata only**; conflicts resolve in favour of chain state |

## 3. On-chain state (authoritative)

Stored by the `amana_fund` contract:

- `Fund` config: fund id, admin, token (SAC) address, signatories (3), threshold (2), init timestamp.
- `Disbursement` records: id, creator, recipient, amount, category, purpose, resolution ref, approvals count, status (Pending/Paid/Cancelled), created_at, executed_at.
- Approval records: `Approved(request_id, signer) -> bool`.
- Totals: `TotalDeposited`, `TotalPaid`, `Reserved`.
- Token balance: read live from the USDC SAC `balance(contract)`.

**Invariants**: `available = token_balance − reserved`, `reserved = Σ pending amounts`, `token_balance ≥ reserved` at all times.

## 4. Off-chain data (non-authoritative)

| Data | Location | Role |
|---|---|---|
| Fund/project display names, descriptions, allocation plan (categories + assigned budgets), signatory labels | `apps/web/src/config/fund.config.json` | Presentation only; never decides whether a payment is allowed |
| Deployment info (contract id, token id, tx hashes, addresses) | `deployments/testnet/deployment.json`, mirrored into web config | Public addresses only — no secrets |
| Audit trail | Derived at read time from contract events (RPC `getEvents`) + disbursement state | Reconstructable by anyone; CSV export built from it |
| Local demo script state (disposable keys) | git-ignored `scripts/.state/` + Stellar CLI global key store | Setup convenience; excluded from repo |

## 5. Data flow — payment approval lifecycle

1. **Deposit** — payer signs `deposit(from, amount)`; contract pulls USDC via SAC `transfer(from → contract)`; event `deposit`.
2. **Create** — admin wallet signs `create_disbursement(...)`; contract validates amount/available funds, reserves the amount (reserved += amount), stores request, event `disb_create`.
3. **Approve** — each signatory signs `approve_disbursement(signer, id)` in their own transaction; contract checks signatory registry + no duplicate; event `disb_approve`.
4. **Execute** — anyone may submit `execute_disbursement(id)` (permissionless crank); contract requires status Pending **and approvals ≥ threshold**; updates state, then `SAC.transfer(contract → recipient)`; event `disb_paid`. A failed transfer reverts atomically (nothing marked paid).
5. **Audit** — UI rebuilds the activity trail from events and live state; every row links to Stellar Expert.

## 6. Transaction lifecycle in the SPA

States: `Draft → Simulating → Awaiting wallet → Submitted → Pending → Confirmed | Failed | Rejected`.
- Simulation via `rpc.simulateTransaction`; assembled tx signed by the user's wallet (Stellar Wallets Kit v2 `signTransaction`).
- Submission via `rpc.sendTransaction`; status polled via `rpc.getTransaction` until SUCCESS/FAILED — a timeout never becomes "confirmed".
- Duplicate submits prevented by locking the action while a transaction is in flight; a submitted tx hash remains visible and re-checkable.

## 7. Contract events → audit trail

Topics are short symbols + ids/addresses; data carries amounts and references. The frontend decodes events with `scValToNative` and merges them with on-chain disbursement records. Event retention on public Testnet RPC is limited; disbursement state itself is permanent — the verification page never depends on event retention.

## 8. Deployment topology (Testnet)

- Contract: `amana_fund` Wasm deployed to Stellar Testnet; initialized with demo admin, 3 signatories, threshold 2, USDC SAC `CBIELT...`.
- Demo accounts: admin, signatory ×3, recipient — all disposable testnet keys created by `scripts/setup-demo` (keys never committed; public addresses recorded in `deployment.json`).
- Web app: static build run locally (`npm run dev` / `npm run preview`); judges can clone and run without any credentials.

## 9. Technology choices

| Layer | Choice |
|---|---|
| Contract | Rust, soroban-sdk 30.x, wasm32v1-none, Stellar CLI 30 |
| Token | Testnet USDC Stellar Asset Contract (no new token) |
| Frontend | Vite 8 + React 19 + TypeScript strict + Tailwind v4 + React Router 7 + lucide-react |
| Stellar SDK | @stellar/stellar-sdk 17.x; typed client generated via `stellar contract bindings typescript` |
| Wallet | @creit.tech/stellar-wallets-kit 2.x (Freighter, xBull, Albedo, LOBSTR, Hana, Rabet) |
| Tests | Rust unit/integration tests (mock + exact auth), scripted Testnet E2E, TS build/typecheck |

## 10. Error handling model

| Layer | Strategy |
|---|---|
| Contract | Explicit `#[contracterror]` enum; every failure aborts the invocation and reverts state atomically |
| SPA services | Typed result objects; simulation failures parsed from RPC error diagnostics and mapped to human messages (e.g. `ThresholdNotMet` → "Execution requires 2 approvals — only 1 collected") |
| UI | Per-action transaction state machine with visible errors, retry for polling, no fake success states |
| Scripts | Fail loudly with the underlying RPC/CLI error; verification scripts exit non-zero on mismatch |

