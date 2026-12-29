# Security Policy

AMANA is a Stellar Testnet prototype. It is not audited and is not production custody.
The technical security model is in [`docs/SECURITY.md`](docs/SECURITY.md); custody and trust
boundaries are in [`docs/CUSTODY_AND_TRUST.md`](docs/CUSTODY_AND_TRUST.md).

## Reporting a vulnerability

Do not open a public GitHub issue for an unpatched vulnerability.

Report it privately to the repository owner, for example through GitHub's private
vulnerability reporting on the repository's **Security** tab. Include:

- the affected component (contract, web app, scripts, documentation);
- the steps to reproduce;
- the expected and actual behaviour;
- any suggested fix or mitigating step.

Please give the maintainer a reasonable time to respond before public disclosure.

## Scope

In scope:

- `contracts/amana_fund` — authorization, asset allowlist, per-asset accounting, replay
  protection, payment execution;
- `apps/web` — wallet request construction, amount parsing, data displayed to users;
- `scripts/` — deployment and verification logic.

Out of scope for this prototype:

- Stellar Testnet infrastructure, RPC and Horizon availability;
- issuer controls of the Testnet USDC and EURC assets;
- the known limitations listed in [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md).

## Secrets

No secret keys, seeds or API tokens belong in this repository. Testnet keys used for the
demo are disposable and live only in the local Stellar CLI identity store or in the
git-ignored `scripts/.state/` directory. If you find a committed secret, report it
privately; do not copy it into a public issue.

There is no bug bounty programme.
