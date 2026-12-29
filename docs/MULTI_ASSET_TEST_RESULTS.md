# AMANA — Multi-Asset Test Results

**Run date:** 2026-12-29 (UTC) · **Contract:** `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3` · **Network:** Stellar Testnet

## Summary

| Check | Result |
|---|---|
| Rust unit tests (`cargo test`) | **23 passed, 0 failed** |
| Wasm integration tests (`cargo test --features wasm-tests`) | **2 passed, 0 failed** |
| TypeScript strict (`npm run typecheck`) | **passed** |
| Production build (`npm run build`) | **passed** (contract-client + tsc + Vite bundle) |
| On-chain verification (`npm run e2e:verify`) | **ALL CHECKS PASSED** (USDC and EURC state, swap + deposit + payout hashes, invariants) |
| USDC deposit + payout on Testnet | **completed** (200 USDC paid, recipient +200, contract 400) |
| EURC deposit + payout on Testnet | **completed** (0.4 EURC deposited, 0.2 EURC paid, recipient +0.2, contract 0.2; USDC unchanged) |
| Cross-asset protection on Testnet | **completed** (1.2 EURC request refused `InsufficientAvailable` with 400 USDC available) |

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

## Testnet scenario B — EURC (completed, scaled small)

Funding: the Circle Testnet faucet is in a major outage (status 2026-12-29) and the claim payment never arrived. The admin bought a small EURC amount on the SDEX with USDC (real Circle EURC from the verified issuer).

| Step | Result | Hash |
|---|---|---|
| Swap 50 USDC → 0.4634750 EURC on the SDEX (admin) | SUCCESS | `dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557` |
| Deposit 0.4 EURC | SUCCESS | `94cc2dbeae9daf9d78310a5eaccd65b345705f1ed62bf6f1f61ed14dd3afee25` |
| Create #2 — 0.2 EURC "Community Equipment" | SUCCESS (id 2) | `f4762bf69c7559d40fc5b270a2bf45197e569eb552a7132484ee8c92c01bef7b` |
| Approve — Signatory A | SUCCESS (1 of 2) | `186ef8df33f84c0a7a15923ea5676bcc59a57ec114055b84f55c3e11ccf120f1` |
| Approve — Signatory B | SUCCESS (2 of 2) | `779324173a47ebf622791f5cd5ad7b255c8b22dafdf4d2b60f2ae4f7d44c9d65` |
| Execute payment | SUCCESS (Paid) | `b21144857176b39d34a630d3db986c89251da1555e04facbd7f239cee105dc85` |

Verified after execution: recipient received **+0.2 EURC**; contract EURC balance **0.2** (0.4 deposited − 0.2 paid); USDC unchanged at 400; `reserved == Σ pending == 0`; `total_paid == Σ paid == 0.2`.

## Testnet scenario C — cross-asset protection (completed)

- With EURC available **0.2** and USDC available **400**, the admin attempted to create a **1.2 EURC** request. The contract refused with **`InsufficientAvailable`** at simulation (no tx, no state change). Balances stayed 0.2 EURC / 400 USDC.
- Also covered by unit tests: `cross_asset_funds_cannot_cover_each_other`, `usdc_overcommit_is_blocked_while_eurc_stays_available`.

## Recipient handling

- Trustlines for USDC and EURC were set on the admin, all three signatories and the recipient on Testnet (hashes in `deployment.json`, re-verified by `e2e:verify`).
- The UI runs a Horizon pre-flight on the new-request form and request detail page: account exists, trustline for the selected asset, `is_authorized` status.
- Missing-trustline and deauthorised-trustline failure paths are covered by the contract's atomic revert (tested with mock SACs); no failed payout was recorded on Testnet.

## Not tested on Testnet

- Wallet-extension interaction in a desktop browser (wallet signing flow built against Stellar Wallets Kit v2; contract-level signing verified via Node signer scripts).
- The brief's example EURC amounts (400 deposit / 150 pay): EURC was scaled to 0.4 / 0.2 because Circle's faucet is down and DEX liquidity is thin.
