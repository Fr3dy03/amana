# ADR 0001: npm workspaces monorepo

## Status

Accepted.

## Context

The project contains a React frontend, a typed Soroban contract client, Node scripts and a Rust contract. They are versioned and released together, so a single root package with workspaces is the simplest layout.

## Decision

Use an npm workspaces monorepo with `apps/web`, `packages/contract-client` and `scripts/`, plus the Rust contract in `contracts/amana_fund`.

## Consequences

- One `package.json` drives install, typecheck and build for all JS workspaces.
- Node >= 22.12 is required; `.nvmrc` pins Node 24 locally.
- The Rust contract is built and tested separately with Cargo/Stellar CLI.
