# AMANA — Troubleshooting

| Symptom | Likely cause | Resolution |
|---|---|---|
| `npm run dev` starts but pages stay in "Reading on-chain state…" | Public Testnet RPC unreachable or slow | Check network access to `https://soroban-testnet.stellar.org`; click Refresh; confirm with `curl https://soroban-testnet.stellar.org -X POST -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'` |
| `npm run e2e:verify` fails a tx check with `NOT_FOUND` | Testnet was reset, or the recorded hash aged out of RPC | Re-run the Testnet guide steps 2–6; the verify script re-fetches hashes from RPC, so a reset requires redeploy |
| `npm run build` fails at `tsc` with missing `@amana/contract-client` | Package not built | `npm run build --workspace @amana/contract-client` (the root prebuild does this automatically) |
| Wallet modal lists wallets but nothing connects | Wallet extension missing or not on Testnet | Install one of the supported wallets (Varial, xBull, Albedo, LOBSTR, Hana, Rabet)., switch the wallet to **Testnet**, unlock and retry |
| "Your wallet is not on Testnet" banner | Wallet network ≠ Testnet passphrase | Switch the wallet's network to Testnet; the app re-checks on window focus |
| Approval button disabled with "not a designated signatory" | Connected address is not one of the 3 signatory addresses | Approvals are restricted by the contract; connect a signatory wallet or redeploy with your own keys (( `TESTNET_GUIDE.md` )) |
| "Attempt execution" shows `ThresholdNotMet` | Expected: fewer approvals than the threshold | Collect the required approvals first; the refusal is the contract enforcing the rule |
| Execution says `InsufficientBalance` | Contract balance below request amount | Check `/verify`; the request can only be created against available funds, so this indicates an unexpected state — re-run `npm run e2e:verify` |
| `setup-demo.mjs` stops at "No XLM->USDC path" | SDEX liquidity changed after a reset | Wait for liquidity or retry; the script reports the quote before swapping (3 % guard) |
| `stellar contract build` fails with missing target | Rust toolchain missing `wasm32v1-none` | `rustup target add wasm32v1-none` (Rust ≥ 1.91) |
| `cargo test --features wasm-tests` fails to find the Wasm | Wasm not built yet | `npm run contract:build` first |
| Fonts look like system fonts (no Archivo/Manrope) | Offline install missing font packages | `npm install` re-installs `@fontsource-variable/archivo`, `@fontsource-variable/manrope`, `@fontsource/ibm-plex-mono` |
