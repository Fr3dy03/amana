# AMANA — Judge & Demo Guide

Everything a reviewer needs to test the live Testnet prototype without developer help.

## What you are looking at

**Amana** connects community development decisions to enforced, verifiable payments. The fund's USDC is held by a Soroban contract that only releases money when the configured signatories (2-of-3 in this demo) approve the exact stored request on-chain.

- **Network:** Stellar Testnet
- **Fund contract:** `CCW3AISYI7ZOXU2V2YNENGOZ3TPHHOCDTQ7RNC24W7LGTP5FAUZPUGED`
- **Token:** official Testnet USDC (Circle issuer) — SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- **Explorer:** https://stellar.expert/explorer/testnet/contract/CCW3AISYI7ZOXU2V2YNENGOZ3TPHHOCDTQ7RNC24W7LGTP5FAUZPUGED

## Run the app (no configuration needed)

```bash
npm install
npm run dev        # http://localhost:5173  (or: npm run build && npm run preview → :4173)
```

The app reads live contract state from public Testnet RPC. No wallet is needed to look around.

## 60-second tour (read-only)

1. **Landing** — the obsidian console steps through the recorded lifecycle of request #1; the allocation band and draft planner are interactive.
2. **Dashboard** — live balance **750.00 USDC** (1,000 deposited, 250 disbursed through approvals), financial position, recent activity with tx links.
3. **Requests → "Borehole Pump Repair" (#1)** — 250 USDC, 2 of 2 approvals recorded, **Paid**, with approval and payment transactions.
4. **Public verification** (`/verify`) — wallet-free page: contract + token references, `available = balance − reserved: holds`, per-category spend, records and Stellar Expert links. Printable.
5. **Activity** — the audit trail rebuilt from contract events with a CSV export.

## Try the rule yourself (any Testnet wallet)

1. Connect any Stellar Testnet wallet (Freighter, xBull, Albedo, LOBSTR, Hana, Rabet). You join as an observer.
2. Open a **Pending** request and press **"Attempt execution (will be refused)"** while approvals are below the threshold. The contract simulation returns `ThresholdNotMet` — nothing is submitted, no fees are burned, no state changes.
3. When the threshold is met, the same button pays the stored recipient the stored amount — execution is permissionless; the rule releases funds, not the caller.

## The complete recorded scenario (this deployment)

All transactions are real Stellar Testnet transactions (all confirmed — re-check any hash with `npm run e2e:verify`):

| Step | Tx hash |
|---|---|
| Upload Wasm (sha256 `756ff7a5…ab28a`) | `2eb47b0dbc1dfbb253c545af383acbee8224aeab6c0c3d4d381a85802d5678c5` |
| Deploy contract | `1ce7596cd15fa692b0cfd3d8f48f4d86f31b1414af01b43451103cb9e854a1ad` |
| Initialize fund (admin, USDC SAC, 3 signatories, threshold 2) | `dcd9d312c21517fa5eead81b83935902d75b4ea90c3dc95103689ee35eb9868a` |
| Swap 700 test XLM → 1,117.73 USDC (SDEX) | `0507da90049f7033630035470739003f162be4275dc4604ea57519ba735000e5` |
| Deposit 1,000 USDC into the fund | `43a3fc6940ca10fd80c439fa1445c82f5d8173cd9c1f3f7452621d249b5eb0ad` |
| Create request #1 (250 USDC, `MBCF-RES-001`) | `31bcaa9d61d27f3fa66bf92fa92f9624558b2a6524d2d91435bb9421d864f2f8` |
| Signatory A approves | `737f40ab87e460bfcae1985050e0f0a1a2d9644680c2624750bfeaf4b4f08118` |
| Signatory B approves | `35efff3d8d40e2579155d4f8963a9c19eb94e9430e0e943fdb71fa228b4095f2` |
| Execute payment (250 USDC paid, 750 remain) | `784109edeb895f66fc6bbb5609557facebcfd112cdf8393dc01613a1d4768723` |

Between the first and second approvals, an execution attempt was refused by the contract (`ThresholdNotMet` at simulation — nothing submitted).

## Independently verify

```bash
npm run e2e:verify          # re-reads contract state + re-fetches every recorded tx hash from RPC
npm run contract:test       # 34 Rust unit tests (authorization, accounting, atomicity)
npm run contract:test:wasm  # 2 compiled-Wasm integration tests (after `npm run contract:build`)
```

## Acting as a signatory / re-running from scratch

The three signatory addresses are disposable Testnet keys created by the setup scripts; their secrets live only in the operator's Stellar CLI identity store (never in the repo):

- Signatory A `GB35EQLRMVDKYMHSKR3I7BMYENEEIQZKSR5PXXGLMHICWH6SCB24HGZU`
- Signatory B `GAD6O7YQQJXGBRNLRHKGGRPATKNO3PNJWR5G6NAXWAQEGAGDKLZ6MJU2`
- Signatory C `GAHA5WJ5NESXG2XS7JJSZ2B7H6R7FCXPB3LPQWUWPDO2FUFSBWAEHMSF`
- Admin `GDYRWIDBJAMPAJV6BB6CPUYKQJPIA7RZKABNH5H4DN2M6RLSVN7VAYAL` · Recipient `GBKR6RP4P3R3Q3ZC5KUJVENY7XIK4OJQDV3HDFBFMNFS6FAG2BNOCOJL` (see `deployments/testnet/deployment.json`)

To run your own instance: follow `docs/TESTNET_DEPLOYMENT.md` — generate your own disposable keys, deploy, seed and run `scripts/demo-scenario.mjs`.

## Honest disclosure

Testnet prototype; demo USDC has no monetary value; all names/allocations are fictional; not a regulated financial service; a wallet signature proves authorisation, not legal validity. See `docs/KNOWN_LIMITATIONS.md`.
