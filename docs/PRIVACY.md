# AMANA — Privacy

This page lists what data the system processes and where it lives.

## 1. On-chain data (public by nature)

Stellar transactions, contract calls, contract data and events are public. The system stores, and any observer can read:

- all wallet addresses (admin, signatories, recipients, senders, creators),
- all transaction hashes,
- all amounts in base units,
- request ids, categories, purposes and resolution references.

The app does not collect, store or process any personal data beyond these chain-visible values. There is no account registration, no email address, no profile and no analytics in the app.

## 2. Off-chain data

| Data | Storage | Notes |
|---|---|---|
| Display config (fund names, descriptions, allocation plan) | `apps/web/src/config/fund.config.json` in the repository | Public repository content. |
| Deployment manifest | `deployments/testnet/deployment.json` | Public addresses only. |
| Audit export CSV | generated on demand | Contains the same chain-visible fields. |
| Demo keys | git-ignored local state (`scripts/.state/`, Stellar CLI key store) | Disposable Testnet keys for the demo only; never committed. |

## 3. Wallet extension data

The Stellar Wallets Kit v2 stores its own wallet connection state in the browser. The app does not read or persist wallet keys. Supported wallets: Varial, xBull, Albedo, LOBSTR, Hana and Rabet. 

## 4. Event retention

Contract events are read from public Testnet RPC. Public Testnet RPC does not guarantee event retention; the authoritative state is the on-chain data (disbursement records and per-asset counters), which is permanent. The audit trail rebuilt from events and state may be incomplete for very old events.

## 5. Third parties

The frontend calls public endpoints: Stellar Testnet RPC and Horizon. No data is sent to any other service.
