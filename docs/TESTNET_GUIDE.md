# AMANA — Testnet guide

The demo runs on Stellar Testnet only. All commands need a Testnet RPC and Horizon endpoint (defaults shown; override with `STELLAR_RPC_URL` and `STELLAR_HORIZON_URL`, see `.env.example`).

## 1. Prerequisites

- Node 24 (see `.nvmrc`; engine requirement is `>=22.12`).
- npm (workspaces are used).
- Rust toolchain (for contract tests) and the Stellar CLI 30.x (for contract Wasm builds and deployment; `npm run contract:build` invokes the CLI).
- A Testnet account for the admin; disposable demo accounts are created by the scripts.

## 2. Install and run the app

```bash
npm ci
npm run dev
```

`npm run dev` builds the typed contract client first (`@amana/contract-client`), then starts the Vite dev server.

## 3. Contract build and tests

```bash
npm run contract:build   # stellar contract build (needs Stellar CLI)
npm run contract:test   # 23 Rust unit tests
npm run contract:test:wasm  # 2 Wasm tests (needs contract:build first)
```

## 4. Demo setup

```bash
node scripts/setup-demo.mjs   # demo accounts, trustlines, EURC, SDEX swap and deposits
npm run e2e:demo   # scripted scenarios (writes deployments/testnet/demo-run.json)
```

Then inspect the app at `/fund`, `/allocations` and `/activity`.

## 5. Verification

```bash
npm run e2e:verify
```

This runs the read-only verification script: contract id, wasm hash, allowlist, SAC metadata, per-asset invariants and every recorded transaction hash from `deployments/testnet/verification.json`.

## 6. Deployment records

- Deployment info: `deployments/testnet/deployment.json`.
- Transaction evidence: `deployments/testnet/verification.json` (40 verified transactions: the demo fund, the cancelled request #4 and the browser wallet run).
- Browser wallet run evidence: `deployments/testnet/wallet-run.json`.
- Explorer links are built from the tx hashes.

## 7. Honest limits

- Stellar Testnet only.
- EURC amounts are scaled to Circle's Testnet faucet (20 EURC per claim): 10.4 EURC deposited and 5.2 EURC paid in total (a 0.4 / 0.2 pilot tranche ran while the faucet was in an outage).
- The under-threshold execute refusal is a simulation, not a failed transaction.
