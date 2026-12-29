# ADR 0002: one fund contract

## Status

Accepted.

## Context

The demo is one community fund with one admin, a fixed signatory set and a fixed approval threshold. A single Soroban contract keeps all rules in one place.

## Decision

Deploy one `amana_fund` contract per fund. It stores the fund config, disbursements, approvals and per-asset accounting.

## Consequences

- Admin, signatories and threshold are fixed at `initialize` and cannot be rotated.
- A new fund, signatory set or threshold requires a new deployment.
- All rules (allowlist, reservations, threshold) are enforced on-chain, not in the UI.
