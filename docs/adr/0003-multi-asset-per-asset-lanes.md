# ADR 0003: multi-asset with per-asset lanes

## Status

Accepted.

## Context

The demo uses USDC and EURC on Testnet. A fund must not mix currencies, and an asset from another issuer must not be accepted.

## Decision

The `initialize` allowlist contains asset SAC addresses (not codes). Balances, reservations and totals are tracked per asset, request assets are immutable, and no conversion or netting exists.

## Consequences

- A rogue token presented as USDC is rejected (`AssetNotApproved`).
- USDC cannot cover an EURC request and vice versa.
- Adding or removing an asset requires a new deployment.
