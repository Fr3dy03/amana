# ADR 0004: wallet-signed authorization

## Status

Accepted.

## Context

Signatories must authorize approvals themselves; the app must never see secret keys.

## Decision

Signing uses the Stellar Wallets Kit v2 `signTransaction` and `signAuthEntry` flows. The contract requires `require_auth` on the relevant addresses.

## Consequences

- Only the listed wallets (Varial, xBull, Albedo, LOBSTR, Hana, Rabet) can sign in the UI.
- Each signatory approves in their own transaction.
- The recorded demo was executed with CLI keys, not browser wallets.
