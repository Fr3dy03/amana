# AMANA — Testing

Test strategy for the multi-stablecoin upgrade. Executed results are in `docs/MULTI_ASSET_TEST_RESULTS.md`.

## 1. Contract tests (Rust, `cargo test` in `contracts/amana_fund`)

- **Asset registry / initialization:** valid 2-asset init registers both assets and signatories; rejects empty/duplicate/over-limit asset lists (`InvalidAssets`); rejects non-token addresses (`InvalidToken`); rejects re-init, bad threshold, bad signatories, bad strings; requires admin auth.
- **Deposits:** USDC and EURC deposits update independent balances and totals; unapproved asset rejected (`AssetNotApproved`); zero/negative/insufficient rejected; depositor auth required; uninitialized contract rejects deposits; permissionless from any donor.
- **Requests:** create in USDC reserves only USDC; create in EURC reserves only EURC; overcommit in one asset blocked while the other stays available; unapproved asset or non-admin rejected; invalid recipient/amount/strings rejected; duplicate guard is asset-scoped.
- **Approvals:** shared workflow applies to both assets; non-signatory, duplicate, unknown request rejected; approvals do not leak between requests or assets; approving after Paid/Cancelled rejected; approvals beyond threshold allowed.
- **Execution:** threshold refusal (`ThresholdNotMet`); pays in the request's own asset only; the other asset is unchanged; replay rejected (`NotPending`); failed transfer reverts state atomically; insufficient balance refused; unattributed direct transfers detectable.
- **Cross-asset protection:** USDC balance cannot satisfy an EURC liability (and vice versa).

## 2. Wasm integration tests (`cargo test --features wasm-tests`)

- Full lifecycle against the compiled `.wasm`: init([USDC, EURC]) → deposit both → USDC request 200 → 1 approval → refused → 2 approvals → paid → EURC request 150 → paid → per-asset snapshots verified → replay rejected.
- Compiled Wasm rejects deposits, requests and stats reads for an unapproved asset.

## 3. Static frontend checks

- `npm run typecheck` — strict TypeScript, no errors.
- `npm run build` — production bundle builds.

## 4. Testnet verification (`npm run e2e:verify`)

- Fund configuration: admin, signatories, threshold, asset allowlist exactly [USDC SAC, EURC SAC].
- Asset metadata read from the SACs: `symbol`, `decimals`, `name`; registry matches deployment.
- Per-asset accounting: live SAC balance == `get_asset_stats(asset).token_balance`; `available == balance − reserved`; `balance ≥ reserved`; `reserved == Σ pending`; `total_paid == Σ paid`; counters match; no disbursement uses an unapproved asset.
- Every recorded deployment/demo/scenario transaction hash re-fetched from Stellar RPC and required to be `SUCCESS`.
- Demo scenario expectations (USDC and EURC where completed).

## 5. Testnet manual scenarios (recorded in `deployments/testnet/demo-run.json`)

- Scenario A: 600 USDC deposit, 200 USDC request, threshold refusal, second approval, execute, recipient/contract balances verified, EURC unchanged.
- Scenario B: EURC in two rounds — pilot 0.4 EURC deposit / 0.2 EURC request, then faucet-funded 10 EURC deposit / 5 EURC request; two approvals each, execute, recipient/contract balances verified, USDC unchanged (EURC scaled to Circle's faucet limit of 20 EURC per claim).
- Scenario C: EURC request above available EURC refused (`InsufficientAvailable`) while USDC is available; balances unchanged.
- Recipient trustline handling: recipient accounts without the selected asset trustline receive a clear pre-flight warning; a failed SAC transfer reverts and is not recorded as paid.

## 6. Exit criteria

All contract and Wasm tests pass; typecheck and build pass; `e2e:verify` exits 0; recorded hashes confirmed on Testnet; limitations and any blocked items documented honestly.
