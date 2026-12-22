# Cuaderno eléctrico

An educational **Mesa de Ciencia** tool: a web-based direct-current circuit simulator for secondary school students. Build circuits with batteries, resistors, lamps, switches, and meters; observe current and brightness; and explore series and parallel circuits with a tutorial and five examples. The app includes schematic and realistic illustrations, describes current in the conventional model or as electron flow, and saves circuits locally in the browser.

The recommended umbrella domain for the collection is `mesadeciencia.org`; registration and availability must be confirmed before publication.

## Quick start

Requires Node.js 22 or later. The package manager is **pnpm 12.26.0**, pinned in `package.json`.

```sh
pnpm install
pnpm run dev
```

Open the URL printed by Vite. Available commands:

| Command                  | Description                                            |
| ------------------------ | ------------------------------------------------------ |
| `pnpm test`              | Domain and interface tests                             |
| `pnpm test:ui`           | Interface tests only (`jsdom`)                         |
| `pnpm run test:coverage` | Tests with coverage report and thresholds              |
| `pnpm run lint`          | ESLint, including Prettier formatting                  |
| `pnpm run format`        | Apply formatting                                       |
| `pnpm run format:check`  | Check formatting                                       |
| `pnpm run build`         | Compile TypeScript and build the static SPA in `dist/` |

## Documentation

| Document                                     | Purpose                                                              |
| -------------------------------------------- | -------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                       | Reference documents and completion criteria                          |
| [docs/architecture.md](docs/architecture.md) | Scope, layers, model, simulation, persistence, and settled decisions |
| [docs/design.md](docs/design.md)             | Interface, symbols, Spanish UI copy, tutorial, and examples          |

The architecture defines the scope and technical rules; the design defines the presentation and visible copy. Out-of-scope items for v1 are listed in section 2 of the architecture document.

## License and assets

The original code and assets for Cuaderno eléctrico are offered under the
[PolyForm Noncommercial License 1.0.0](LICENSE), with an additional educational permission defined by the
rights holder. It covers teaching and learning activities by institutions, teachers, tutors, and formal
or informal groups, including independent paid courses and regardless of funding source. It does not
authorize selling the software separately or using it commercially outside education. The full text is
also served with the application at
[`public/LICENSE.txt`](public/LICENSE.txt).

Original visual assets include [`public/favicon.svg`](public/favicon.svg) and the SVG symbols
drawn in `src/editor/nodes/symbols.tsx` and `src/editor/nodes/realistic.tsx`. No external images or
fonts were found: the typefaces and icons that are distributed come from npm dependencies.

Production dependencies retain their original licenses. Their notices and full license texts are in
[`public/THIRD_PARTY_NOTICES.txt`](public/THIRD_PARTY_NOTICES.txt), also available from the app's
[licenses page](public/licenses.html). After updating dependencies, regenerate the inventory with
`pnpm run licenses:generate`.

## Stack and installed versions

React 19, TypeScript, Vite, Tailwind CSS 4, `@xyflow/react` 13, Zustand 5, Vitest, Testing Library, and Prettier integrated with ESLint. The in-house simulator uses modified nodal analysis. Components are plain data described by a catalog; there is no backend.

| Package                            | Version |
| ---------------------------------- | ------- |
| `react`                            | 19      |
| `typescript`                       | 6       |
| `vite`                             | 8       |
| `tailwindcss`                      | 4       |
| `@xyflow/react`                    | 13      |
| `zustand`                          | 5       |
| `vitest` and `@vitest/coverage-v8` | 5       |
| `@testing-library/react`           | 16      |
| `@testing-library/user-event`      | 14      |
| `jsdom`                            | 31      |
| `prettier`                         | 3       |
