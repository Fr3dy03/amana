# ADR 0005: scripted Testnet verification

## Status

Accepted.

## Context

The demo must be reproducible and independently verifiable without manual steps.

## Decision

Node scripts (deploy, setup, demo scenario, verify) use disposable Stellar CLI keys, record transaction hashes in `deployments/testnet/deployment.json` and `deployments/testnet/verification.json`, and re-check every recorded hash against RPC.

## Consequences

- Verification is read-only: `npm run e2e:verify` re-fetches recorded hashes and checks contract state.
- Keys stay in the local Stellar CLI identity store; nothing secret is committed.
- The demo run depends on Testnet only; it is not a production deployment.
