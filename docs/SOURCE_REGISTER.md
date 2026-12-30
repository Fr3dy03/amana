# AMANA — Source Register

Official and primary sources used during design and implementation. All accessed 2026-12-28.

## Stellar smart contracts & tooling

| Source | Purpose |
|---|---|
| https://developers.stellar.org/docs/build/smart-contracts/overview | Soroban contract model, SDK/CLI versions (Rust ≥ 1.91, `wasm32v1-none`) |
| https://developers.stellar.org/docs/build/smart-contracts/getting-started/setup | Environment setup, CLI workflow |
| https://developers.stellar.org/docs/build/smart-contracts/getting-started/deploy-to-testnet | Testnet deploy/invoke commands |
| https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization | `require_auth`, auth entries |
| https://developers.stellar.org/docs/build/guides/testing/test-contract-auth | Authorization testing patterns |
| https://developers.stellar.org/docs/learn/fundamentals/stellar-data-structures/events | Contract events (and `#[contractevent]` macro) |
| https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/persisting-data | Instance/persistent storage + TTL |
| https://developers.stellar.org/docs/tokens | SEP-41 token interface; SAC usage |
| https://developers.stellar.org/docs/tools/cli/stellar-cli | Stellar CLI 30 reference |
| https://docs.rs/soroban-sdk/30.1.0/soroban_sdk/ | `TokenClient`, `try_invoke_contract`, `Env` APIs |
| https://github.com/stellar/js-stellar-sdk (README + `lib/esm/contract/*.d.ts`) | JS SDK 17.5: `AssembledTransaction`, `basicNodeSigner`, `Client.deploy`, `rpc.Server` |
| https://github.com/Creit-Tech/Stellar-Wallets-Kit (v2 typings) | Stellar Wallets Kit 2.8 API (`init`, `authModal`, `signTransaction`, `signAuthEntry`, `getNetwork`) |
| https://github.com/stellar/stellar-dev-skill / https://skills.stellar.org | Referenced for current SDK-era practices |
| https://github.com/soroswap/core | Context for Testnet DEX/AMM landscape (not used in final build) |

## Testnet assets & endpoints

| Item | Value | Verification |
|---|---|---|
| Testnet USDC issuer | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` | Stellar docs (x402 quickstart, "Setting up a testnet wallet") + live trustline/issuance checks on Testnet |
| Testnet USDC SAC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` | Stellar docs; `decimals()` probe passes at `initialize` |
| Stellar RPC (Testnet) | https://soroban-testnet.stellar.org | Used by app + scripts |
| Horizon (Testnet) | https://horizon-testnet.stellar.org | Trustlines, SDEX path payments, balances |
| Stellar Expert | https://stellar.expert/explorer/testnet | Public tx/contract links throughout the UI |
| Circle faucet | https://faucet.circle.com (Stellar Testnet, 20 USDC / address / 2 h, captcha) | Documented route for testnet USDC; our 1,000 USDC float came from the Testnet SDEX instead (see KNOWN_LIMITATIONS) |
| Stellar Lab fund page | https://lab.stellar.org/account/fund | Friendbot + USDC trustline instructions |

## Multi-asset upgrade sources (accessed 2026-12-29)

| Source | Purpose |
|---|---|
| https://developers.stellar.org/docs/tokens/anatomy-of-an-asset | Asset identity: code + issuer; SAC wraps a classic asset |
| https://developers.stellar.org/docs/tokens | Token standards, SEP-41 |
| https://developers.stellar.org/docs/build/guides/tokens | Token integration from contracts (`token::TokenClient`) |
| https://developers.stellar.org/docs/build/guides/tokens/pay-out-from-a-contract | Contract-originated SAC transfers |
| https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization | `require_auth` semantics |
| https://developers.stellar.org/docs/tools/cli/stellar-cli | CLI 30: `contract id asset`, `contract bindings typescript`, `contract invoke` |
| https://www.circle.com/multi-chain-usdc/stellar | Circle USDC on Stellar |
| https://www.circle.com/eurc | Circle EURC |
| https://stellar.expert/explorer/testnet/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5 | USDC Testnet asset page |
| https://stellar.expert/explorer/testnet/asset/EURC-GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO | EURC Testnet asset page |
| Horizon `/assets`, `/order_book`, `/paths/strict-send` (Testnet) | Issuer flags (2026-12-29), EURC SDEX liquidity check |
| `stellar contract id asset --asset CODE:ISSUER --network testnet` | SAC derivation: USDC → `CBIELTK6…DAMA`, EURC → `CCUUDM43…4MCGZ` |
| `stellar contract invoke <SAC> -- name/symbol/decimals` | On-chain metadata probes (both 7 decimals) |
| https://faucet.circle.com | Manual EURC/USDC Testnet faucet (20 per address / 2 h, captcha) |

## Product research context (local, not shipped in repo)

The `stellar-hacks-customer-product-discovery/` folder (kept on disk, git-ignored) supplied competition context: DoraHacks Stellar Hacks: Full Orbit rules and timeline (deadline 2026-12-29 20:00 UTC, `isExtended:false`), rubric (Working product 30 · Innovation 25 · Market fit 25 · Code quality 20), and custody/red-team lessons.

## Supplied design

`C:\Users\HP\Documents\amana` — AMANA design system ("Swiss-Industrial" palette, typography, landing compositions, workspace shell) ported into `apps/web` with live data wiring and original wording (see TD-18).

## Libraries (resolved versions)

- Rust: `soroban-sdk 30.1.0`; Stellar CLI `30.0.1`
- Web: `@stellar/stellar-sdk 17.5.0`, `@creit.tech/stellar-wallets-kit 2.8.0`, `react 19.3.1`, `vite 8.4.6`, `tailwindcss 4.3.5`, `react-router-dom 7.18.8`, `lucide-react 1.96.0`, `typescript 7.1.2`, `@fontsource-variable/archivo`, `@fontsource-variable/manrope`, `@fontsource/ibm-plex-mono`
