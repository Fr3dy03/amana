# AMANA — Architecture

## 1. System overview

The AMANA frontend is a React 19 + TypeScript (strict) + Vite + Tailwind v4 SPA. Pages: Landing, Dashboard, Fund, Allocations, Disbursements, NewDisbursement, DisbursementDetail, Activity, Verify, Guide. The docs portal lives at `/docs`.

The SPA has **no backend**. It talks directly to Stellar RPC and to the browser wallet. There is no server-side component that could bypass contract rules, no database and no server-held signing key.

```mermaid
flowchart TD
    Browser["Browser SPA"] -->|"JSON-RPC reads, tx assembly"| RPC["Stellar RPC"]
    Browser -->|"Horizon reads"| Horizon["Horizon"]
    Browser -->|"wallet signing"| Wallets["Stellar Wallets Kit v2 wallets"]
    RPC --> Contract["amana_fund Soroban contract"]
    Contract --> SAC1["USDC SAC"]
    Contract --> SAC2["EURC SAC"]
```

## 2. Components

| Component | Responsibility |
|---|---|
| `apps/web/src/services/stellar.ts` | RPC reads (`fetchFundConfig`, `fetchStats`, `fetchAssetStats`, `fetchDisbursement`, `fetchAllDisbursements`, `fetchApprovals`), error mapping (`describeError`), recipient pre-flight (`checkRecipientAsset` via Horizon). |
| `apps/web/src/services/wallet.tsx` | Stellar Wallets Kit v2 wrapper (`signTransaction`, `signAuthEntry`, network check). Supported wallets: Varial, xBull, Albedo, LOBSTR, Hana, Rabet. |
| `packages/contract-client` | Typed Soroban contract client used for contract calls. |
| `apps/web/src/services/tx.ts` | `runTx`: simulate → wallet sign → submit → poll; a transaction counts as confirmed only on SUCCESS. |
| `apps/web/src/services/events.ts` | `getEvents` pagination + decode to audit events. |
| `apps/web/src/services/csv.ts` | Audit CSV export. |
| `apps/web/src/services/config.ts` | Public deployment constants, demo funding record, fund display metadata. |
| `apps/web/src/hooks/useChainData.tsx` | Refreshes fund, stats, disbursements and events every 15 s. |

## 3. Trust boundaries

| Boundary | What crosses it | Trust assumption |
|---|---|---|
| Fund contract ↔ asset SAC | transfers via SEP-41 `transfer` | The SAC is the canonical Stellar Asset Contract (audited protocol code). |
| Signatory wallet ↔ dApp | signed Soroban transaction (auth entry included) | The wallet signs exactly the invocation shown; the signing key never leaves the wallet. |
| dApp ↔ Stellar RPC | reads, simulations, submissions | RPC is an untrusted transport: financial truth comes from contract state and network-verified transaction results. |
| dApp config ↔ chain | display names, allocation plan | Config is display metadata only; conflicts resolve in favour of chain state. |

## 4. On-chain state (authoritative)

Stored by the `amana_fund` contract: fund config (admin, immutable asset SAC list, signatories, threshold), disbursement records (id, asset, creator, recipient, amount, category, purpose, resolution ref, approvals count, status), approval records (`Approved(request_id, signer)`), and per-asset counters (`TotalDeposited`, `TotalPaid`, `Reserved` per asset).

Invariants: `available = token_balance − reserved`, `reserved = Σ pending amounts`, `token_balance ≥ reserved` for each asset at all times. Assets are never summed.

## 5. Off-chain data (non-authoritative)

| Data | Location | Role |
|---|---|---|
| Fund/project display names, descriptions, allocation plan | `apps/web/src/config/fund.config.json` | Presentation only. |
| Deployment info (contract id, tx hashes, accounts) | `deployments/testnet/deployment.json`, mirrored into web config | Public addresses only. |
| Audit trail | Rebuilt at read time from contract events and disbursement state | Reconstructable by anyone. |
| Local demo state (disposable keys) | git-ignored `scripts/.state/` + Stellar CLI key store | Setup convenience only. |

## 6. Data flow — payment lifecycle

1. **Deposit** — any address signs `deposit(asset, from, amount)`; the contract pulls the asset via SAC `transfer(from → contract)` and emits `Deposit`.
2. **Create** — the admin signs `create_disbursement(...)`; the contract reserves the amount in the request's asset and emits `DisbursementCreated`.
3. **Approve** — each signatory signs `approve_disbursement(signer, id)` in their own transaction; the contract records the signer and emits `DisbursementApproved`.
4. **Execute** — once the threshold is met, `execute_disbursement(id)` (permissionless) pays the stored recipient the stored amount in the stored asset; the contract emits `DisbursementPaid`.
5. **Audit** — the UI rebuilds the activity trail from events and live state; every row links to Stellar Expert.

## 7. Transaction lifecycle in the SPA

States: `Draft → Simulating → Awaiting wallet → Submitted → Pending → Confirmed | Failed | Rejected`. Simulation via `rpc.simulateTransaction`; the assembled transaction is signed by the user's wallet (Stellar Wallets Kit v2 `signTransaction`); submission via `rpc.sendTransaction`; status is polled via `rpc.getTransaction` until SUCCESS/FAILED — a timeout never becomes "confirmed".

## 8. Contract events → audit trail

Events are typed `#[contractevent]` values: topic 0 is the snake_case struct name; `#[topic]` fields follow; the rest form the data map. The frontend decodes them with `scValToNative` and merges them with on-chain disbursement records. Event retention on public Testnet RPC is limited; disbursement state itself is permanent.

## 9. Deployment topology (Testnet)

- Contract: `amana_fund` Wasm deployed to Stellar Testnet, initialized with the demo admin, 3 signatories, threshold 2, and the USDC and EURC SAC addresses.
- Demo accounts: admin, signatories, recipient — disposable testnet keys created by the scripts; keys are never committed.
- Public evidence: `deployments/testnet/deployment.json`, `deployments/testnet/verification.json`, and `npm run e2e:verify`.
