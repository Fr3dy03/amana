# AMANA — Local development

## 1. Prerequisites

- Node 24 (see `.nvmrc`; engine requirement is `>=22.12`).
- npm (workspaces are used).
- Rust toolchain (for contract tests).
- Stellar CLI (for contract Wasm builds).

## 2. Get the code

```bash
git clone https://github.com/Fr3dy03/amana.git
cd amana
```

## 3. Install and run

```bash
npm ci
npm run dev
```

The dev server starts the Vite app for the web workspace.

## 4. Type checks and build

```bash
npm run typecheck
npm run build
```

## 5. Contract build and tests

```bash
npm run contract:build
npm run contract:test
npm run contract:test:wasm
```

The Wasm tests need the contract build first.

## 6. Docs checks

```bash
npm run docs:check
```

## 7. Local state

Local-only state is git-ignored:

- `scripts/.state/` (local demo keys).
- The Stellar CLI identity store (disposable demo keys).

Never commit keys, seeds or `.env` files. `.env.example` shows the only optional endpoint overrides: `STELLAR_RPC_URL` and `STELLAR_HORIZON_URL`. The web app itself needs no environment variables.

## 8. Deployment to Testnet

Use the scripts in the Testnet guide ([TESTNET_GUIDE.md](TESTNET_GUIDE.md)). Never run deployment scripts against Mainnet.

## 9. In-app deployment and browser wallet harness

`npm run wasm:sync` copies the built contract Wasm into `apps/web/public/amana_fund.wasm` so the
Fund setup page can deploy a fund from the browser (the connected wallet signs the upload, the
contract creation and the initialization). Re-run it after every `npm run contract:build`.

`node scripts/wallet-e2e.mjs` (after `npm install --no-save puppeteer-core`) drives the wallet
flows in Chrome against the dev server with the dev-only local signer module. It writes
`deployments/testnet/wallet-run.json`. The local signer requires `VITE_AMANA_LOCAL_SIGNER`, which
the script sets per phase; never set it for a production build.
