# AMANA — Testnet Deployment Guide (multi-asset)

Exact, repeatable steps to build, deploy and seed a fresh multi-stablecoin instance on Stellar Testnet.

## Prerequisites

- Rust ≥ 1.91 with the `wasm32v1-none` target (`rustup target add wasm32v1-none`)
- Stellar CLI 30.x (verified with 30.0.1)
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

Keys live in the Stellar CLI identity store; only public addresses and tx hashes are written into `deployments/testnet/deployment.json`.

## 3. Deploy and initialize

```bash
node scripts/deploy-testnet.mjs
```

Uploads the Wasm, deploys `amana_fund`, initializes with:
admin `amana-admin`, **assets = [USDC SAC `CBIELTK6…DAMA`, EURC SAC `CCUUDM43…4MCGZ`]**, fund id `MBCF-DEMO-001`, signatories `amana-s1..s3`, threshold **2** — and writes the deployment manifest (public data only, including the verified `assets[]` registry).

The current live deployment: contract `CB34AHUQ47U5Y66YL6XBQZXGMOG5X5MCHSSMFMY7BDBUUDFXMM6YLVW3`, wasm sha256 `3c06be88f4915dff3ea77f95baf718128812ccf5577a7ef01c8205866ab2e205` (19,596 bytes).

### Deploying from the app (no CLI keys)

`/fund/setup` deploys the same contract without Stellar CLI keys. Connect a Testnet wallet that
holds XLM for fees, fill in the fund name, signatories, threshold and currencies, and press
**Deploy with the connected wallet**. The wallet signs three transactions (upload Wasm, create
contract, initialize) and becomes the administrator; the app then switches to the new fund for
this browser and offers a download of a matching `deployment.json`. In-app deployment needs the
built Wasm in `apps/web/public`: run `npm run wasm:sync` after `npm run contract:build`.

## 4. Seed the demo fund (600 USDC + 10 EURC)

```bash
node scripts/setup-demo.mjs
```

Steps on-chain:
1. USDC + EURC trustlines for admin, signatory 1–3 and recipient (only created when missing).
2. EURC: sweeps any EURC held by the faucet claim addresses (`scripts/.state/eurc-claims.json`) to the admin wallet.
3. EURC fallback: if no faucet sweep has produced enough EURC, a SDEX path payment (strict send, 3 % slippage guard) buys EURC with 50 USDC when the admin is short (`demo.eurcSwap`).
4. USDC: if the admin lacks 600 USDC, a classic SDEX path payment (strict send, 3 % slippage guard) converts friendbot XLM → USDC, then `deposit(USDC_SAC, admin, 600 USDC)`.
5. EURC: `deposit(EURC_SAC, admin, 10 EURC)` when the admin holds ≥ 10 EURC.
6. Writes `demo.trustlines`, `demo.deposits.{USDC,EURC}` and any swap/sweep tx hashes into `deployment.json`.

To add more of an approved asset to an already seeded fund (from the admin wallet):

```bash
node scripts/deposit-asset.mjs EURC 10   # deposit(asset, admin, amount); updates demo.deposits + demo.depositHistory
```

### EURC funding (Circle faucet claim, SDEX pilot fallback)

EURC on Testnet comes from Circle's faucet: 20 EURC per claim. Prepare disposable claim addresses, paste them into the faucet, then sweep the claimed balance to the admin:

```bash
node scripts/eurc-claims.mjs generate 20   # XLM-funded claim addresses with EURC trustlines
node scripts/eurc-claims.mjs list          # paste into the Circle faucet
node scripts/eurc-claims.mjs sweep         # move claimed EURC from the claim addresses to admin
```

Claim-address keys are stored only in the git-ignored `scripts/.state/eurc-claims.json`.

Run history (2026-12-29): during the first pass the Circle Testnet faucet was in `major_outage`, so the admin bought a 0.4 EURC pilot tranche on the SDEX (`demo.eurcSwap`, 50 USDC → 0.4634750 EURC) — that path remains as a fallback. The 20 EURC faucet claim then arrived at claim address #1, was swept to the admin (`c133441f…`) and 10 EURC was deposited into the fund (`7dcfd7d7…`), funding the 5 EURC payout in request #3. About 10.06 EURC remains in the admin wallet for re-runs.

## 5. Run the recorded demonstration scenario

```bash
node scripts/demo-scenario.mjs
```

- **Scenario A (USDC):** create 200 USDC "Borehole Pump Repair" → approve S1 → execution attempt refused (`ThresholdNotMet`) → approve S2 → execute → verify recipient +200 USDC, contract −200 USDC, EURC unchanged.
- **Scenario B (EURC):** create 5 EURC "Community Equipment" (scaled to the faucet's 20 EURC per claim) → approve S1 → approve S2 → execute → verify recipient +5 EURC, contract −5 EURC, USDC unchanged. With `--eurc-only`, the previously recorded USDC scenario is kept in the run file; `--cross-only` re-runs just Scenario C.
- **Scenario C (cross-asset protection):** an EURC request above available EURC is refused (`InsufficientAvailable`) even while USDC is available; balances stay unchanged.

Writes `deployments/testnet/demo-run.json`. If EURC is not funded, Scenario B/C are marked `blocked` and the script exits 0 with USDC results only.

## 6. Verify and wire the app

```bash
node scripts/sync-deployment.mjs   # copy deployment.json + demo-run.json into apps/web/src/config
npm run e2e:verify                 # read-only: asset metadata, per-asset invariants, every recorded hash
npm run build                      # typecheck + production bundle
```

## Live hashes (2026-12-29 run)

| Step | Hash |
|---|---|
| upload wasm | `d22f7cadcdf7b76c8483621655ff3dcf43ed778263058611abcc31304a4ff715` |
| deploy contract | `2dbbfc03a9bcb050d5dec03d8e54393bf728f3ad0388db2dd82cb0b499de2274` |
| initialize | `58d5f9ff1d327845a96abc3471685508a5d0e7ad1bcf65c4365af1f736eea87a` |
| SDEX swap XLM→USDC | `f7d41ab9bd1833940cc8dd870a2ba0f9a6ec72333fb8fd023546f5d8214d1257` |
| deposit 600 USDC | `b13968aa257ebae3acbb18144e412fedb68d6f27db7367dce78f8accfe259a38` |
| USDC create #1 | `55d62aa495b4aa276facd71e6f41158c6ff0c08fa67e0fc037dcbbd0ec8f2c25` |
| USDC approve A | `8fbcc7f3bd3c4471352812802a3493883feaf57c18352f9ff9f92c0a33b29084` |
| USDC approve B | `19fe148ba783bc97dc157c07e3be2274a2aa4119bffae9c1932de11da5a20680` |
| USDC execute (200 USDC) | `a39517ad42c1b66e22dad79dbf2ec98b8e7ce82654518524112670afad69dc1f` |
| SDEX swap 50 USDC → EURC (pilot) | `dca5410dde8bb25dfb4a556022605044dd9da775c267591df8d8dee5568e6557` |
| deposit 0.4 EURC (pilot) | `94cc2dbeae9daf9d78310a5eaccd65b345705f1ed62bf6f1f61ed14dd3afee25` |
| EURC create #2 (pilot, 0.2 EURC) | `f4762bf69c7559d40fc5b270a2bf45197e569eb552a7132484ee8c92c01bef7b` |
| EURC approve A (#2) | `186ef8df33f84c0a7a15923ea5676bcc59a57ec114055b84f55c3e11ccf120f1` |
| EURC approve B (#2) | `779324173a47ebf622791f5cd5ad7b255c8b22dafdf4d2b60f2ae4f7d44c9d65` |
| EURC execute (pilot, 0.2 EURC) | `b21144857176b39d34a630d3db986c89251da1555e04facbd7f239cee105dc85` |
| EURC faucet claim sweep (20 EURC → admin) | `c133441faf021139d45e772fb9854e948fd1e34a15c052b43d8c8eb718b9a8d2` |
| deposit 10 EURC | `7dcfd7d73ab6f1355bb872dda8d2a9594501b7bfd9034f5a542455e25f1fb777` |
| EURC create #3 (5 EURC) | `4bdf0cc9697a95a9d495fb946512e7e5f0ec93bd07be321688a6350de7012935` |
| EURC approve A (#3) | `d4dd6018dad58cc4958fbe7ef138bb885820991e3f28f268ef2d367b13069e92` |
| EURC approve B (#3) | `d119426f11c1ed835f019386c05b2c2db532b1ba5e387d7e2e5a6134076be82a` |
| EURC execute (5 EURC) | `32d798ad68630678977d22955b0d31ea2b5c08b18e63a6a922f80d08f64b61e2` |

All trustline setup transactions are recorded in `deployments/testnet/deployment.json` and re-checked by `npm run e2e:verify`.

## Hosting the web app (Vercel)

Live deployment: https://amana-weld.vercel.app/ (built from `main`; every push redeploys).

Importing https://github.com/Fr3dy03/amana on Vercel and pressing Deploy is enough. No environment
variables are needed.

- Vercel selects `apps/web` as the project root for this monorepo (the root `vercel.json` covers
  importing with the root directory set to the repository root).
- Install: `npm install` at the repository root (npm workspaces).
- Build: `apps/web`'s `prebuild` compiles `packages/contract-client`; the build then runs
  `tsc --noEmit && vite build`.
- Output: `apps/web/dist` (includes `public/amana_fund.wasm`).
- Rewrite: `apps/web/vercel.json` sends every path to `/index.html` for the client-side router.

Any static host works with the same build output. Node 22.12 or newer is required (`.nvmrc` pins 24).
