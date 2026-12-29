# Contributing to AMANA

AMANA is a Stellar Testnet prototype. Contributions that improve correctness, clarity,
tests or documentation are welcome.

## Getting started

```bash
git clone <your-fork-url> amana
cd amana
npm install
npm run dev            # http://localhost:5173
npm run e2e:verify     # read-only check against the live Testnet deployment
```

Toolchain: Node.js >= 22.12, Rust >= 1.91 with `wasm32v1-none`, Stellar CLI 30.x.
Details are in [`docs/DEVELOPER_GUIDE.md`](docs/DEVELOPER_GUIDE.md).

## Branches and commits

- Work on a branch: `feat/...`, `fix/...`, `docs/...`, `chore/...`, `ci/...`.
- Keep commits small and focused. Use an imperative summary
  (`feat: add EURC balance check to the request detail page`).
- Never commit secrets, `.env` files, `scripts/.state/`, build output or local scratch files.
- Never force-push a shared branch.

## Code standards

- **TypeScript**: strict mode; `npm run typecheck` must pass. Money values are integer
  `bigint` base units — no floating-point money maths.
- **Rust**: `cargo fmt` and `cargo clippy --all-targets` before committing; see
  `docs/CONTRACT_SPECIFICATION.md` before changing contract behaviour.
- **Contract changes** must keep the invariants in `docs/CONTRACT_SPECIFICATION.md` and
  add or update tests in `contracts/amana_fund/src/test.rs` (and, for lifecycle changes,
  `contracts/amana_fund/tests/wasm_integration.rs`).
- **Docs**: Markdown links are checked by `npm run docs:check`. Update the
  [documentation index](docs/README.md) when you add a page.

## Tests before a pull request

```bash
npm run contract:test        # 23 Rust unit tests
npm run contract:build       # required before the Wasm tests
npm run contract:test:wasm   # 2 Wasm integration tests
npm run typecheck
npm run build
npm run docs:check
npm run e2e:verify           # read-only; needs network access to Testnet RPC
```

Do not weaken or skip a test to make a change pass. If a behaviour change requires an
assertion change, explain why in the pull request.

## Testnet changes

The live deployment in `deployments/testnet/deployment.json` is submission evidence. Do
not overwrite it with experimental runs. To try your own deployment, follow
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) with your own disposable keys and keep the
resulting manifest in a separate file until it is verified.

## Pull requests

Describe what changed, why, and which command output proves it. Screenshots help for UI
changes. Keep unrelated refactoring out of the same pull request.

## Documentation expectations

- State what is verified, what is implemented but not verified, and what is blocked.
- Use the actual names and numbers from the contract and deployment manifest.
- Do not claim features that do not exist; put planned work in
  [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md).

By contributing you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
