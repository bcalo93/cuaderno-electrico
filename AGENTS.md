# AGENTS.md

Web simulator of DC circuits for students (React 19 + Vite + TS + Tailwind 4 + React Flow + Zustand). Single static SPA, no backend. Everything is documented — read before writing code.

## Read the docs first (they are normative)

- `docs/arquitectura.md` — the source of truth. Layer rules, domain model, the MNA solver, and "closed decisions" (ADRs) in §15. If a task conflicts with it, the architecture wins; don't reopen a decision by personal preference.
- `docs/diseno.md` — UI layout, symbols, and the exact Spanish copy. Never invent new user-facing text.
- `docs/plan-implementacion.md` — atomic task plan for subagents. Note: this file is gitignored (present locally, not committed).

## Hard rules (violating these is a defect)

- **pnpm only.** Never `npm`, `yarn`, or `bun` — for installs, scripts, or lockfiles. Lockfile is `pnpm-lock.yaml`; `packageManager` pins `pnpm@12.26.0`. Don't use `--force`.
- **Domain purity.** `src/domain/**` must not import React, Zustand, `@xyflow/react`, `src/store`, `src/editor`, or `src/ui`. `src/domain/catalog` must not import `src/domain/simulation`.
- **Components are data, not classes.** A component is a plain `CircuitComponent` + a stateless spec in the catalog. No `class Component`, no `extends` between types.
- **One type-discriminating switch.** `electricalOf()` in `src/domain/catalog/index.ts` is the only `switch` over `component.type` that decides electrical behavior. Netlist/MNA/topology discriminate by `ElectricalRole["kind"]`, never re-switch on `component.type`.
- **Language:** identifiers/files/commits in English; visible strings in neutral Latin-American Spanish (tuteo, no voseo).
- **No `any`, no `console.log`, no `window.alert`/`window.confirm`** left in `src/`. Don't use `as` to silence a domain type error (type guards are OK at the JSON boundary).

## Commands

```sh
pnpm install        # Node >= 22
pnpm run dev        # dev server (Vite prints the URL)
pnpm test           # vitest run (unit + UI)
pnpm test:ui        # solo los tests de interfaz (jsdom)
pnpm run test:coverage
pnpm run lint       # eslint .
pnpm run format     # prettier --write .
pnpm run format:check
pnpm run build      # tsc -b && vite build  → dist/
```

- Run one test file: `pnpm test <substring>` (e.g. `pnpm test linear`). Vitest treats positional args as filename filters.
- A task touching code should close with `format:check`, `lint`, `test`, `test:coverage`, and `build` all green.

## Architecture gotchas

- **Store is the single source of truth** (`src/store/circuitStore.ts`). React Flow is only a view: never read positions/connections from `useNodes`/`useEdges` to simulate. Nodes/edges are controlled and derived via `src/editor/toFlow.ts`.
- **Simulation is derived, never stored.** `src/store/useSimulation.ts` runs `simulate`/`analyze`/`explain` in `useMemo` off `circuit`. Don't put the result in the store.
- **`simulate()` never throws** — it returns a `SimulationResult` with status `ok|open|short|empty|no-source`; a `SingularMatrixError` is caught and mapped to `open`.
- Cables are 1 mΩ branches (`R_WIRE`); short-circuits are detected topologically before solving, not via huge currents.
- `ConnectionMode.Loose` is required on the React Flow canvas or wires can't be created.

## Toolchain quirks

- **TypeScript 6.0.3 is pinned** (`typescript: ~6.0.3`). Don't bump to 7.x — `typescript-eslint` peers require `<6.1.0`.
- `verbatimModuleSyntax` + `erasableSyntaxOnly` are on: use `import type` for type-only imports, and avoid TS-only runtime syntax (enums, namespaces, parameter properties).
- `strict` and `noUncheckedIndexedAccess` are on (index into arrays yields `T | undefined`).
- **Tailwind 4 via `@tailwindcss/vite`** — there is no `tailwind.config.js` / `postcss.config.js`. In `src/index.css`, `@import "tailwindcss";` then `@import "@xyflow/react/style.css";` inside `@layer base` (React Flow styles after Tailwind, or the canvas styles break).
- **Prettier is the formatter and runs through ESLint** (`eslint-plugin-prettier/recommended` is last in `eslint.config.js`). Don't hand-format around it; run `pnpm run format`.
- Path alias `@/` → `src/` (set in both `vite.config.ts` and `tsconfig.app.json`).

## Testing

- Vitest has two projects: `unit` (`src/**/*.test.ts`, `environment: "node"`) and `ui` (`src/**/*.test.tsx`, `environment: "jsdom"`, setup `src/test/setup.ui.ts`). Tests are colocated as sibling files.
- UI tests use `@testing-library/react`, `@testing-library/user-event`, and `jest-dom`. Mock only external boundaries (React Flow, `matchMedia`, `ResizeObserver`, storage, timers); use the real domain and store, reset with `resetAppStore()`.
- Reusable test helpers live in `src/test/`: `fixtures.ts` (circuits), `store.ts` (store reset/install), and `mocks/reactFlow.tsx` (React Flow doubles).
- Coverage runs with `@vitest/coverage-v8`; thresholds are 95 % statements/lines/functions and 85 % branches.
- Numeric assertions use `toBeCloseTo(..., 2)` — wires add 1 mΩ, so exact equality fails.
- IDs are deterministic (`{prefix}_{n}` via `nextId`), not `crypto.randomUUID()`. Call `seedIds(circuit)` after loading/hydrating a saved circuit; `resetIds()` only in tests.

## Persistence / runtime

- `localStorage` key: `circuito-electrico:v1` (`SaveFile` version 1). Autosave debounced 300 ms and only when the store is `dirty` — a freshly loaded example is not saved until edited. Invalid JSON is ignored, never thrown. Hydrate once at store creation.
- Number formatting uses `Intl.NumberFormat("es-419", { maximumSignificantDigits: 3 })` — decimal comma (`0,45 A`, `9 V`), `—` for null readings. Use `formatValue` from `src/domain/analysis/format.ts`.

## Out of scope (do not add, even "while we're at it")

AC, capacitors, coils, diodes, transistors, ICs; SPICE/transient analysis; accounts/backend/DB/cloud; PDF export; native apps. See README and arquitectura §2.
