# AMANA — QA Plan & Report

## Strategy

1. **Contract-level (Rust)** — unit tests against the native contract with mock + exact authorization entries; a dedicated integration test against the **compiled Wasm**; accounting-invariant tests across mixed flows; an atomicity test with a failing token stub.
2. **Scripted Testnet E2E** — real deploy → seed → 7-step scenario → independent verify (`scripts/*.mjs`), all against Stellar Testnet.
3. **Frontend** — strict TypeScript (`tsc --noEmit`), production build (`vite build`), live-data rendering checks via headless Chrome screenshots.

## Commands

```bash
npm run contract:test        # cargo test (native contract)
npm run contract:build       # stellar contract build → wasm32v1-none artifact
npm run contract:test:wasm   # cargo test --features wasm-tests (compiled Wasm)
npm run e2e:verify           # re-check every recorded tx hash + invariants on Testnet
npm run typecheck            # tsc --noEmit (strict, noUncheckedIndexedAccess)
npm run build                # contract-client build + typecheck + vite production bundle
```

## Contract test coverage (34 unit + 2 Wasm tests)

- **Initialization:** valid init persists config; admin auth required; reinitialization rejected; threshold 0 / > signatories rejected; empty & duplicate signatories rejected; non-token address rejected (`InvalidToken`).
- **Deposits:** success moves SAC tokens and tracks totals; depositor auth required; zero/negative rejected; insufficient balance fails; pre-init deposit rejected; donor ≠ admin allowed (permissionless funding).
- **Creation:** admin-only (non-admin + missing auth cases); amount ≤ available enforced; recipient ≠ contract; string bounds; duplicate pending fingerprint rejected, identical after cancel allowed; reservations increment; requests immutable.
- **Approvals:** threshold reached over separate transactions; non-signatory rejected; duplicate rejected; per-request records isolated; approvals beyond threshold recorded; unknown id rejected; approved/cancelled request rejected for further approval.
- **Execution:** below threshold → `ThresholdNotMet` with no state change; at threshold → exact amount to stored recipient, balance decreases, reservation released, status Paid, `executed_at` set; second execution (replay) → `NotPending`; unknown/cancelled → fail; **permissionless** (succeeds with zero mocked auths).
- **Cancellation:** admin-only; releases reservation; blocks approve/execute; paid requests can never be cancelled.
- **Accounting:** overcommitment prevention (`amount ≤ balance − reserved`); invariant `available = balance − reserved` and `total_paid == Σ paid` hold across deposit/request/pay/cancel mixes.
- **Authorization quality:** exact `MockAuth` entries bind signer+request id; wrong-request-id entries fail; mismatched amounts fail; deposit verified with exact sub-invocation tree (`deposit → token.transfer`).
- **Atomicity:** a stub token whose transfer reverts leaves the request Pending with reservation intact (real host rollback), then succeeds after the fault is cleared.
- **Compiled Wasm:** full lifecycle (`init → deposit 1000 → create 250 → approve → refuse → approve → pay → 750 remain → replay rejected`) and non-signatory rejection run against the actual Wasm artifact.

## Testnet E2E result (this deployment)

- Deployment (upload/deploy/initialize): 3/3 tx SUCCESS.
- Funding (trustlines, 700-XLM→USDC SDEX path payment, 1,000 USDC deposit): all SUCCESS.
- Scenario: create → approve A → **execution refused (`ThresholdNotMet`)** → approve B → execute → recipient +250, contract 750, `total_paid 250`, `reserved 0`.
- `npm run e2e:verify`: **ALL CHECKS PASSED** — 9 recorded hashes re-fetched SUCCESS; invariants hold; per-category & reserved sums reconcile.
- Frontend: `tsc --noEmit` clean; `vite build` succeeds; headless-Chrome screenshots confirm landing, dashboard, requests, request detail, verify and activity pages render live on-chain data (see `docs/screenshots/`).

## Known gaps

- Browser-wallet approval flows were exercised through scripted signing (same SDK path) rather than a physical wallet extension inside an automated browser; manual verification with a real wallet is documented in the Demo Guide.
- No cross-browser/mobile-device matrix beyond responsive layout checks; no automated Lighthouse run.
