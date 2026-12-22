# AGENTS.md

## Normative documents

- Before changing the implementation, consult [docs/architecture.md](docs/architecture.md).
- If a change affects the interface, visual behavior, or copy, also consult [docs/design.md](docs/design.md).
- If a contract described in those documents changes, update them along with the implementation.

The architecture, scope, stack, and design rules live in those documents; they are not duplicated here.

## Completion criteria

- `pnpm test` passes.
- `pnpm run lint` passes.
- Start the development server and use `playwright-cli` to verify that the feature works as expected.
