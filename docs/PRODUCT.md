# AMANA — Product

**Tagline:** Community funds. Accountable decisions. Verifiable payments.

## Problem

Community development funds depend on three loosely connected steps: a committee records a decision, signatories authorise informally, and a payment is made by whoever holds the account. A dashboard can display "Payment approved" while nothing on-chain enforces that the required signatories actually authorised it. When a fund receives more than one currency, loose bookkeeping can quietly mix currencies.

## Solution

AMANA is a fund management application backed by a Stellar Soroban smart contract that enforces the configured financial authorisation rules before funds can move:

- The fund's approved assets (official Testnet USDC and EURC Stellar Asset Contracts) are held by the **fund contract itself** — no individual or server holds the money.
- The fund is configured at deployment with an **administrator** (who creates disbursement requests), **designated signatories** and an approval **threshold** (demo: 2 of 3), and an immutable **asset allowlist** of SAC addresses.
- Every approval is an on-chain transaction signed by that signatory's own wallet.
- **Execution refuses** unless the on-chain approval threshold is met. The contract then transfers the exact approved amount to the exact approved recipient **in the request's own asset**.
- Every deposit, request, approval, execution and cancellation emits a contract event, so the audit trail is reconstructable from the chain.

A payment cannot become executable merely because an administrator marks it approved in a database — the rule is enforced by the contract itself.

## Target users

1. Community development committees (decision makers).
2. Community project administrators (request creators).
3. Designated financial signatories (wallet signers).
4. Approved project service providers (recipients).
5. Auditors and observers (read-only verification).

## What Amana is NOT

Not a carbon marketplace, registry, exchange, wallet, explorer, DAO platform, grant portal, developer tool, or legal compliance system. It manages the lifecycle of community fund expenditure and authorised disbursements.

## Demonstration scenario (fictional Testnet data)

- **Fund:** MBCF-DEMO-001 (admin + 3 signatories, threshold 2, USDC and EURC allowlisted).
- **Requests:** "Borehole Pump Repair" (200 USDC) and "Community Equipment" (EURC: a 0.2 EURC pilot tranche and the 5 EURC main tranche), each created by the admin, approved by two distinct signatories and executed.
- **Flow:** create → approve (signatory A) → attempt execute (refused: 1 of 2 approvals) → approve (signatory B) → execute succeeds → 400 USDC and 5.2 EURC remain in the contract; audit trail + CSV export.

All names/allocations are fictional. Funds are Testnet tokens with no monetary value. A wallet signature proves wallet authorisation, not the legal validity of a community resolution.

## Honest representation

- Testnet prototype; demo USDC/EURC have no real value.
- Not a regulated financial service; production custody/legal arrangements need professional review.
- Demo policy "2-of-3" is a demonstration setting, not a claim about any jurisdiction's signatory rules.
- EURC demo amounts are scaled to Circle's Testnet faucet (20 EURC per claim): 10.4 EURC deposited and 5.2 EURC paid in total (including a 0.4 / 0.2 pilot tranche bought on the SDEX during a faucet outage).

## Success criteria (hackathon)

A judge can open the app without a wallet (verification page), inspect the live Testnet contract, connect their own wallet to act as a signatory, attempt an under-threshold execution and see the contract reject it, collect approvals from two distinct wallets, execute a real Testnet USDC payment, and independently verify the resulting transaction on Stellar Expert.
