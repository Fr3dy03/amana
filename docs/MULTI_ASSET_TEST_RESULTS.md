# AMANA — Multi-Asset Test Results

**Run date:** 2026-12-29 (UTC) · **Contract:** `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3` · **Network:** Stellar Testnet

## Summary

| Check | Result |
|---|---|
| Rust unit tests (`cargo test`) | **23 passed, 0 failed** |
| Wasm integration tests (`cargo test --features wasm-tests`) | **2 passed, 0 failed** |
| TypeScript strict (`npm run typecheck`) | **passed** |
| Production build (`npm run build`) | **passed** (contract-client + tsc + Vite bundle) |
| On-chain verification (`npm run e2e:verify`) | **ALL CHECKS PASSED** (USDC state; EURC entry clean at 0) |
| USDC deposit + payout on Testnet | **completed** (200 USDC paid, recipient +200, contract 400) |
| EURC deposit + payout on Testnet | **BLOCKED** — faucet payment not visible on Testnet |

## Contract tests — what is covered (23)

`init_valid_registers_both_assets`, `init_requires_admin_authorization`, `init_rejects_bad_asset_lists`, `init_rejects_reinitialization_and_bad_config`, `uninitialized_fund_rejects_deposits`, `deposit_usdc_and_eurc_update_independent_balances`, `deposit_rejects_unapproved_asset`, `deposit_rejects_zero_negative_and_insufficient`, `deposit_requires_depositor_authorization`, `deposit_from_any_donor_is_permissionless`, `create_usdc_request_reserves_only_usdc`, `create_eurc_request_reserves_only_eurc`, `create_rejects_unapproved_asset_and_non_admin`, `create_rejects_invalid_inputs`, `duplicate_guard_is_scoped_per_asset`, `usdc_overcommit_is_blocked_while_eurc_stays_available`, `cross_asset_funds_cannot_cover_each_other`, `shared_approval_workflow_applies_to_usdc_and_eurc`, `approve_rejects_non_signatory_duplicate_and_unknown`, `approve_rejects_paid_and_cancelled_requests`, `approve_beyond_threshold_is_allowed`, `approvals_do_not_leak_between_requests_or_assets`, `unattributed_direct_transfer_is_detectable`.

The suite uses two independent test SACs (`register_stellar_asset_contract_v2`). Scenario B/C assertions in it (EURC 150 request, creditor/asset checks, refunds, cross-asset overcommit) run against those test tokens — they prove contract logic, not Testnet funding.

## Wasm tests (2)

- `wasm_artifact_multi_asset_lifecycle` — full USDC + EURC lifecycle against the compiled `amana_fund.wasm` (init allowlist, deposits, threshold refusal, both payouts, per-asset snapshots, replay rejection).
- `wasm_artifact_rejects_unapproved_asset` — deposit, create and stats reads for an unapproved SAC fail with `AssetNotApproved`.

## Testnet scenario A — USDC (completed)

| Step | Result | Hash |
|---|---|---|
| Deposit 600 USDC | SUCCESS | `b13968aa257ebae3acbb18144e412fedb68d6f27db7367dce78f8accfe259a38` |
| Create #1 — 200 USDC "Borehole Pump Repair" | SUCCESS (id 1) | `55d62aa495b4aa276facd71e6f41158c6ff0c08fa67e0fc037dcbbd0ec8f2c25` |
| Approve — Signatory A | SUCCESS (1 of 2) | `8fbcc7f3bd3c4471352812802a3493883feaf57c18352f9ff9f92c0a33b29084` |
| Execute at 1 of 2 approvals | **refused: ThresholdNotMet** (no tx) | — |
| Approve — Signatory B | SUCCESS (2 of 2) | `19fe148ba783bc97dc157c07e3be2274a2aa4119bffae9c1932de11da5a20680` |
| Execute payment | SUCCESS (Paid) | `a39517ad42c1b66e22dad79dbf2ec98b8e7ce82654518524112670afad69dc1f` |

Verified after execution: recipient received **+200 USDC**; contract USDC balance **400** (600 deposited − 200 paid); EURC unchanged at 0; `reserved == Σ pending == 0`; `total_paid == Σ paid == 200`.

## Testnet scenario B — EURC (blocked)

- Status: **not executed**. The Circle faucet payment of 20 EURC to claim address `GBQG7DFX…VIAI2U` was not visible on Horizon at the last check (`0.0000000 EURC`; last tx 2026-12-28 21:40 UTC). No fake EURC was used.
- Ready when funded: `scripts/setup-demo.mjs` sweeps EURC → admin and deposits 20 EURC; `scripts/demo-scenario.mjs` creates the 8 EURC request, collects two approvals, executes and verifies the recipient +8 EURC / contract 12 EURC / USDC unchanged.
- Amount deviation: EURC demo uses 20 EURC deposit and 8 EURC payment (scaled to the Circle faucet amount of 20 EURC/address) instead of the 400/150 example in the brief.

## Testnet scenario C — cross-asset protection

- Covered on-chain by the contract test suite and Wasm tests (`cross_asset_funds_cannot_cover_each_other`, `usdc_overcommit_is_blocked_while_eurc_stays_available`).
- The Testnet run of Scenario C is part of `demo-scenario.mjs` after the EURC deposit; it is **pending** with Scenario B.
- Even without EURC funds, the allowlist logic is live on Testnet: the contract holds USDC and refuses any EURC request above EURC available (0).

## Recipient handling

- Trustlines for USDC and EURC were set on the admin, all three signatories and the recipient on Testnet (hashes in `deployment.json`, re-verified by `e2e:verify`).
- The UI runs a Horizon pre-flight on the new-request form and request detail page: account exists, trustline for the selected asset, `is_authorized` status.
- Missing-trustline and deauthorised-trustline failure paths are covered by the contract's atomic revert (tested with mock SACs); no failed payout was recorded on Testnet.

## Not tested on Testnet

- EURC deposit and EURC payout (blocked on faucet funding).
- Cross-asset refusal with non-zero EURC balance (part of Scenario C, pending).
- Wallet-extension interaction in a desktop browser (wallet signing flow built against Stellar Wallets Kit v2; contract-level signing verified via Node signer scripts).
