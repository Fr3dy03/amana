# AMANA — Testnet Deployment Guide

Exact, repeatable steps to build, deploy and seed a fresh instance on Stellar Testnet.

## Prerequisites

- Rust ≥ 1.91 with the `wasm32v1-none` target (`rustup target add wasm32v1-none`)
- Stellar CLI 30.x
- Node.js ≥ 22.12

## 1. Build the contract

```bash
npm run contract:build
# → contracts/amana_fund/target/wasm32v1-none/release/amana_fund.wasm
```

## 2. Create disposable Testnet identities (one-time, stored outside the repo)

```bash
stellar keys generate amana-admin     --network testnet --fund
stellar keys generate amana-s1        --network testnet --fund
stellar keys generate amana-s2        --network testnet --fund
stellar keys generate amana-s3        --network testnet --fund
stellar keys generate amana-recipient --network testnet --fund
```

Keys live in the Stellar CLI identity store (`~/.config/stellar/identity/`); only public addresses and tx hashes are written into `deployments/testnet/deployment.json`.

## 3. Deploy and initialize

```bash
node scripts/deploy-testnet.mjs
```

This uploads the Wasm, deploys the `amana_fund` contract, initializes it with:
admin `amana-admin`, token = official Testnet USDC SAC (`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`), fund id `MBCF-DEMO-001`, signatories `amana-s1..s3`, threshold **2** — and writes `deployments/testnet/deployment.json` (public data only).

## 4. Seed the demo fund (1,000 USDC)

```bash
node scripts/setup-demo.mjs
```

Steps it performs on-chain: USDC trustlines for admin + recipient → classic DEX path payment (strict send, ~700 XLM → ~1,100+ USDC; 3 % slippage guard) → `deposit(admin, 1,000 USDC)` into the fund.

## 5. Run the recorded demonstration scenario

```bash
node scripts/demo-scenario.mjs
```

Creates the 250 USDC "Borehole Pump Repair" request, approves as Signatory A, attempts execution (contract refuses with `ThresholdNotMet`), approves as Signatory B, executes the payment and verifies balances (750 USDC remain). Appends hashes to `deployments/testnet/demo-run.json`.

## 6. Verify and wire the app

```bash
node scripts/sync-deployment.mjs   # copy deployment.json + demo-run.json into apps/web/src/config
npm run e2e:verify                 # read-only on-chain verification (9+ hashes, invariants)
npm run build                      # typecheck + production bundle
```

## Red flags on a Testnet reset

If Stellar Testnet resets: old contract IDs and tx hashes stop resolving. Re-run steps 2–6 (fresh keys are safest) and confirm `npm run e2e:verify` prints **ALL CHECKS PASSED** before submitting.
