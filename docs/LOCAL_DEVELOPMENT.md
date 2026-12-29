# AMANA — Local development

## 1. Prerequisites

- Node 24 (see `.nvmrc`; engine requirement is `>=22.12`).
- npm (workspaces are used).
- Rust toolchain (for contract tests).
- Stellar CLI (for contract Wasm builds).

## 2. Get the code

```bash
git clone <repository-url>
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
