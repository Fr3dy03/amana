# AMANA — Developer guide

This page describes the repository layout and the day-to-day commands.

## 1. Layout

| Path | What it is |
|---|---|
| `package.json` (root) | npm workspaces: `apps/web`, `scripts`, `packages/contract-client`. Script definitions for dev, build, typecheck, contract build/test, e2e, and docs checks. |
| `apps/web` | React 19 + TypeScript (strict) + Vite + Tailwind v4 SPA; pages and services in `src/`. |
| `packages/contract-client` | Typed Soroban contract client package. |
| `scripts` | Node ESM scripts: deployment, demo setup/scenario, verification, deployment sync, docs check. |
| `contracts/amana_fund` | Rust Soroban contract (soroban-sdk). |
| `deployments/testnet` | Deployment manifest and transaction verification records. |
| `docs` | Documentation set; index at `docs/README.md`; diagrams in `docs/diagrams/`, ADRs in `docs/adr/`. |
| `.github/workflows` | CI: frontend, contract, documentation. |
| `.editorconfig`, `.nvmrc`, `.env.example` | Code style, Node version (24), example env overrides. |

## 2. Commands

| Command | What it does |
|---|---|
| `npm ci` | Install dependencies from the lockfile. |
| `npm run dev` | Build the contract client, then start the Vite dev server. |
| `npm run typecheck` | TypeScript check for the web app. |
| `npm run build` | TypeScript check + production Vite build. |
| `npm run sync:deployment` | Copy the deployment manifest into the web app config. |
| `npm run contract:build` | Build the contract Wasm via the Stellar CLI. |
| `npm run contract:test` | Run the Rust unit tests. |
| `npm run contract:test:wasm` | Run the Wasm tests (requires `npm run contract:build` first). |
| `npm run e2e:verify` | Read-only verification of chain state and recorded tx hashes. |
| `npm run e2e:demo` | Run the scripted demo scenarios (needs prior demo setup). |
| `npm run docs:check` | Validate Markdown links, anchors, images and code fences. |

## 3. Toolchain requirements

- Node 24 (`.nvmrc`); engine requirement is `>=22.12`.
- Rust toolchain for contract tests.
- Stellar CLI for contract Wasm builds and deployment.
- Plain `cargo build --target wasm32v1-none --release` fails; use `npm run contract:build`.

## 4. Code style and docs

- Editor settings: `.editorconfig`.
- Markdown is validated by `npm run docs:check` (link targets, anchor slugs, image targets, code fence balance, mermaid block content).
- Design decisions are recorded as ADRs in `docs/adr/`.

## 5. Further docs

- [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [TESTING.md](TESTING.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [DEPLOYMENT.md](DEPLOYMENT.md)
