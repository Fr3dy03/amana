# AMANA — Wallet setup

Wallet signing in the app uses the Stellar Wallets Kit v2. The app never sees a secret key.

## 1. Supported wallets

Varial, xBull, Albedo, LOBSTR, Hana and Rabet.



## 2. General steps

1. Install one of the supported wallets and create or import a Testnet account.
2. Fund the account via Friendbot if needed.
3. Open the AMANA web app.
4. Connect the wallet through the app's wallet UI.
5. Check the network: the wallet must be on Testnet (`https://soroban-testnet.stellar.org`).

## 3. What the app does with the wallet

- `signTransaction` signs an assembled Soroban transaction in the wallet.
- `signAuthEntry` signs a Soroban authorization entry (used for contract auth entries).
- Wallet state is kept in the wallet extension; the app does not persist keys.

## 4. Verification status

End-to-end wallet signing per wallet on Testnet is not recorded in this repository.
