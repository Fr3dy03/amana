# AMANA — Product Brief

**Name:** AMANA
**Tagline:** Community funds. Accountable decisions. Verifiable payments.
**Core value proposition:** Amana turns approved community funding decisions into controlled, verifiable payments.

## Problem

Community development funds — including Community Development Agreement (CDA) community benefit funds from carbon and infrastructure projects — must be spent according to agreed allocations, recorded committee decisions and financial authorisation rules.

In practice, three activities are loosely connected or disconnected:

1. **Recording** the committee decision (minutes, resolutions, spreadsheet entries).
2. **Authorising** the payment (signatures collected informally).
3. **Executing** the payment (bank transfer, mobile money, cash).

A dashboard can display "Payment approved" while nothing on-chain enforces that the required signatories actually authorised it. Disbursements depend on trusting whoever operates the spreadsheet and holds the account. Stakeholders have no practical way to independently verify that a payment matched an approved decision.

## Solution

Amana is a fund management application backed by a Stellar Soroban smart contract that **enforces the configured financial authorisation rules before funds can move**:

- The fund's token balance (Testnet USDC Stellar Asset Contract) is held by the **fund contract itself** — no individual or server holds the money.
- The fund is configured at deployment with an **administrator** (who creates disbursement requests) and **designated signatories + an approval threshold** (demo: 2 of 3).
- Every approval is an **on-chain transaction signed by that signatory's own wallet**.
- **Execution refuses** unless the on-chain approval threshold is met. The contract then transfers the exact approved amount to the exact approved recipient.
- Every deposit, request, approval, execution and cancellation emits a contract event, so the audit trail is reconstructable from the chain.

A payment cannot become executable merely because an administrator marks it approved in a database — the rule is enforced by the contract itself.

## Target users

1. Community development committees (decision makers).
2. Community project administrators (request creators).
3. Community fund managers.
4. Designated financial signatories (wallet signers).
5. Approved project service providers (recipients).
6. Auditors and observers (read-only verification).

## What Amana is NOT

Not a carbon marketplace, registry, exchange, wallet, explorer, DAO platform, grant portal, developer tool, or legal compliance system. It manages the lifecycle of community fund expenditure and authorised disbursements.

## Demonstration scenario (fictional Testnet data)

- **Fund:** Maji Bora Community Development Fund — 1,000 USDC deposit, 2-of-3 signatory policy.
- **Request:** "Borehole Pump Repair" — 250 USDC to the approved maintenance provider, resolution ref `MBCF-RES-001`.
- **Flow:** create → approve (signatory A) → execute attempt **fails** (1 of 2 approvals) → approve (signatory B) → execute succeeds → 750 USDC remains → audit trail + CSV export.

All names/allocations are fictional. Funds are Testnet tokens with no monetary value. A wallet signature proves wallet authorisation, not the legal validity of a community resolution.

## Honest representation (shown in-app)

- Testnet prototype; demo USDC has no real value.
- Not a regulated financial service; production custody/legal arrangements need professional review.
- Demo policy "2-of-3" is a demonstration setting, not a claim about any jurisdiction's signatory rules.

## Success criteria (hackathon)

A judge can open the app without a wallet (verification page), inspect the live Testnet contract, connect their own wallet to act as a signatory, attempt an under-threshold execution and see the contract reject it, collect approvals from two distinct wallets, execute a real Testnet USDC payment, and independently verify the resulting transaction on Stellar Expert.
