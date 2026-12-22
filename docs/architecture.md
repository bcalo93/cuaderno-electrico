# Architecture

Cuaderno eléctrico is a direct-current circuit simulator for secondary school students and a Mesa de Ciencia tool. It is a single-page app that runs entirely in the browser, with no accounts or server.

This document is normative for the model, layers, simulation, and persistence. For the presentation and visible copy, [the design document](design.md) takes precedence. If a settled decision changes, update this document in the same task and record the new decision as an ADR; do not reopen it based on personal preference.

## 1. Goal

Students build a schematic circuit, close the path with wires, and observe what happens: the lamp lights, the current animates, the meters take readings, and a panel explains in Spanish whether the circuit they built is in series, in parallel, or open.

With the simulator in hand, students should be able to answer questions about three ideas from the secondary school curriculum:

1. Current flows only in a closed path.
2. In series, current is the same and voltage is divided.
3. In parallel, voltage is the same and current is divided.

## 2. Non-goals

The following are outside the scope of this app, including as "while we're at it" additions:

- Alternating current, capacitors, inductors, diodes, transistors, and integrated circuits.
- A SPICE engine, vendor netlists, transient analysis, or frequency-domain analysis.
- A photographic breadboard. The mental model is a schematic, not a physical lab.
- Accounts, classes, a backend, a database, or cloud synchronization.
- Real-time collaboration, PDF export, or a teacher mode for monitoring students.
- A native desktop or mobile app. The deployment target is a static build (`vite build`).

## 3. Stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Language | TypeScript in `strict` mode | The domain is numerical. Types prevent confusing a wire with a branch. |
| UI | React 19 | Ecosystem and compatibility with React Flow. |
| Build | Vite 8 | Static SPA, fast startup, no SSR. |
| Styling | Tailwind CSS 4 with `@tailwindcss/vite` | Tokens live in CSS. Do not use the Tailwind 3 workflow (`tailwindcss init`, `postcss.config.js`). |
| Canvas | `@xyflow/react` 13 | Panning, zooming, dragging, and connections are already implemented. Wires are custom edges. |
| State | Zustand 5 | Required by React Flow 13. The store is thin; simulation results are not stored there. |
| Simulation | Modified nodal analysis, plain TypeScript | Suitable for secondary-school circuits, testable, with no WASM or native dependencies. |
| Tests | Vitest in two projects: `node` for the domain and `jsdom` + Testing Library for the UI | The engine requires numerical precision; the interface can also be tested without relying on a real browser. |
| Coverage | `@vitest/coverage-v8` with 100% thresholds in `vite.config.ts` | Prevents regressions in the domain, store, and UI. |
| Formatting and linting | Prettier integrated with ESLint (`eslint-plugin-prettier`) | `pnpm run lint` checks rules and formatting. |
| Icons | `lucide-react` | A single, tree-shakeable icon family. |
| Fonts | `@fontsource/nunito` and `@fontsource/ibm-plex-mono` | Bundled locally. A classroom can go offline after the app loads. |
| Persistence | `localStorage` | Enough to resume a circuit. No account means no friction or personal data. |
| Package manager | pnpm 12.26.0 | The only permitted package manager. Do not use npm, yarn, or bun to install dependencies or run scripts. |

Rejected alternatives:

- **Next.js.** There is no SEO or server. It adds routing and conventions that do not help.
- **SPICE / ngspice.wasm.** Opaque to students and excessive for series and parallel circuits. The numbers would not be more educational.
- **Hand-written 2D canvas.** Panning, zooming, hit testing, and dragging would all need to be reimplemented.
- **Redux.** More ceremony than state. Zustand is enough.
- **Backend.** A classroom simulator should not ask for an email address.

Node.js 22 or later. Exact versions are pinned in `package.json` and `pnpm-lock.yaml`; the README summarizes the main installed versions. TypeScript remains on the 6.0 line because `typescript-eslint` requires a version below 6.1.

In `src/index.css`, `@import "tailwindcss";` must come before `@import "@xyflow/react/style.css" layer(base);` to preserve the canvas styles.

## 4. System overview

```mermaid
flowchart LR
  subgraph ui [UI]
    Palette[Palette]
    Canvas[React Flow canvas]
    Inspector[Inspector]
    Explain[Explanation panel]
    Tutorial[Tutorial]
  end

  subgraph app [Application]
    Store[Zustand: circuit, UI, and appearance]
    Adapter[toFlow / canvasModel adapter]
  end

  subgraph domain [Pure domain]
    Model[Model and commands]
    Sim[Netlist + MNA]
    Analysis[Series, parallel, copy]
  end

  Palette --> Store
  Canvas --> Adapter
  Adapter --> Store
  Store --> Model
  Store --> Sim
  Sim --> Analysis
  Analysis --> Explain
  Sim --> Canvas
  Store --> Tutorial
```

Dependency rules, in one direction:

```
ui → store → domain
editor → domain
domain does not import React, Zustand, or React Flow
catalog does not import simulation, analysis, store, or editor
simulation and analysis read the catalog; they do not reimplement what a battery is
```

`src/domain/**` must not import from `src/editor`, `src/ui`, `src/store`, or React packages. An architecture test is not required, but any violation is a defect in the task that introduced it.

## 5. Layers

### 5.1 Domain (`src/domain`)

Pure functions. They receive a `Circuit` and return a new `Circuit` or a `SimulationResult`. They do not read `localStorage`, touch the DOM, or generate hidden random IDs: the ID generator is injected or lives in `ids.ts`, and tests reset it.

The catalog (`src/domain/catalog`) is also pure domain logic. It describes each type; it is not a class hierarchy. Section 7.6 is its specification.

### 5.2 Store (`src/store`)

The single runtime source of truth for the editable circuit, selection, history, tutorial progress, and the illustration and current-model preferences. It does not store simulation results. A hook derives those results so they cannot become stale.

### 5.3 Editor (`src/editor`)

An adapter. It translates the `Circuit` into React Flow nodes and edges, and translates canvas events into store commands. React Flow is not the source of truth. If React Flow's internal state and the store disagree, the store wins.

### 5.4 UI (`src/ui`, `src/tutorial`)

Presentation. Visible strings are in Spanish only and come from `src/content` or literals specified in the design document. The UI does not calculate currents.

### 5.5 Content (`src/content`)

Tutorial steps, example circuits, and shared strings. Data, not logic.

## 6. Directory structure

Summary of the implemented structure. Tests are colocated with the modules they test; shared helpers live in `src/test/`.

```
src/
  App.tsx
  main.tsx
  index.css
  content/
    examples.ts
    tutorial.ts
  domain/
    analysis/
      explain.ts
      format.ts
      topology.ts
    catalog/
      ammeter.ts
      battery.ts
      index.ts
      junction.ts
      lamp.ts
      resistance.ts
      resistor.ts
      switch.ts
      types.ts
      voltmeter.ts
    model/
      circuit.ts
      constants.ts
      geometry.ts
      ids.ts
      types.ts
    simulation/
      convention.ts
      interpret.ts
      linear.ts
      mna.ts
      netlist.ts
      simulate.ts
      types.ts
    tutorial/
      conditions.ts
  store/
    appearance.ts
    circuitStore.ts
    convention.ts
    persistence.ts
    useSimulation.ts
  editor/
    CircuitCanvas.tsx
    canvasModel.ts
    constants.ts
    placement.ts
    shortcuts.ts
    toFlow.ts
    edges/
      WireEdge.tsx
      wireEdgeModel.ts
    inspector/
      fields.tsx
      Inspector.tsx
      inspectorModel.ts
      numberField.ts
    nodes/
      ComponentNode.tsx
      componentNodeModel.ts
      realistic.tsx
      symbols.tsx
      symbolSets.ts
    palette/
      Palette.tsx
    toolbar/
      status.ts
      Toolbar.tsx
  tutorial/
    advanceTutorial.ts
    TutorialCard.tsx
  ui/
    AppShell.tsx
    EmptyState.tsx
    ExamplesDialog.tsx
    ExplanationPanel.tsx
    focusTrap.ts
    StatusBanner.tsx
  test/
    fixtures.ts
    store.ts
    setup.ui.ts
    mocks/
      reactFlow.tsx
```

Alias `@/` → `src/`. Tests are colocated with their modules (`linear.test.ts` sits next to `linear.ts`): a sibling `*.test.ts` file for logic and domain code (`environment: "node"`), and `*.test.tsx` for hooks, components, and UI (`environment: "jsdom"` with `src/test/setup.ui.ts`). UI tests use the real domain and store and mock only external boundaries (React Flow, `matchMedia`, `ResizeObserver`, storage, timers); reusable helpers live in `src/test/`.

## 7. Domain model

### 7.1 Types

Identifiers are `string`s with a prefix and counter, not `crypto.randomUUID()`. This keeps tests stable.

```ts
type ComponentType =
  | "battery"
  | "resistor"
  | "lamp"
  | "switch"
  | "ammeter"
  | "voltmeter"
  | "junction"

type Rotation = 0 | 90 | 180 | 270

type TerminalId = "a" | "b" | "n" | "e" | "s" | "w"

type PropsByType = {
  battery: { voltage: number }
  resistor: { resistance: number }
  lamp: { resistance: number; ratedVoltage: number; burned?: boolean }
  switch: { closed: boolean }
  ammeter: Record<never, never>
  voltmeter: Record<never, never>
  junction: Record<never, never>
}

type CircuitComponent = {
  [K in ComponentType]: {
    id: string
    type: K
    /** Component center, in canvas coordinates. */
    x: number
    y: number
    rotation: Rotation
    label: string
    props: PropsByType[K]
  }
}[ComponentType]

interface Wire {
  id: string
  source: { componentId: string; terminalId: TerminalId }
  target: { componentId: string; terminalId: TerminalId }
}

interface Circuit {
  components: CircuitComponent[]
  wires: Wire[]
}
```

There is a single discriminant: `component.type`. `props` does not repeat the type. For ammeters, voltmeters, and junctions, the value is `props: {}`. The type `Record<never, never>` accepts that object and rejects an electrical field. Do not use a class or a parallel `props.type`.

Terminals are fixed and are not stored in the circuit JSON:

| Type | Terminals | Meaning |
| --- | --- | --- |
| `battery` | `a`, `b` | `a` is negative; `b` is positive |
| `resistor`, `lamp`, `switch`, `ammeter`, `voltmeter` | `a`, `b` | `a` is left; `b` is right, before rotation |
| `junction` | `n`, `e`, `s`, `w` | All four are the same electrical point |

### 7.2 Default values

Do not change these numbers: the visual lesson about series and parallel depends on them. They live in each type's spec, not in a `defaults.ts`. The visible name of the junction is «Punto de unión», both in the palette and as its initial label.

| Type | Defaults | Editing limits |
| --- | --- | --- |
| Battery | 9 V | 1 to 24 V, in 0.5 increments. Always positive. Change polarity by rotating, not by using a negative voltage. |
| Resistor | 100 Ω | 1 to 100,000 Ω |
| Lamp | 10 Ω, 9 V rated voltage, intact | Resistance: 1 to 1,000 Ω. Rated voltage: 1 to 24 V. |
| Switch | closed | Boolean |
| Meters and junction | no parameters | — |

The initial label is `spec.label`: «Pila», «Resistencia», «Lámpara», «Interruptor», «Amperímetro», «Voltímetro», «Punto de unión». If another component of the same type already exists, append « 2», « 3», and so on.

`burned` is an internal, non-editable lamp state. A burned lamp remains open even if the voltage is later reduced; to restore the circuit, remove it and add another one. A saved circuit without this field is treated as intact.

### 7.3 Geometry

Single-source constants used by both the domain and the symbols:

```ts
export const GRID = 16
export const NODE_W = 120
export const NODE_H = 72
export const JUNCTION_SIZE = 40
```

Local terminal positions relative to the center, before rotation:

- Two-terminal components: `a = (-52, 0)`, `b = (52, 0)`.
- Junction: `n = (0, -16)`, `e = (16, 0)`, `s = (0, 16)`, `w = (-16, 0)`.

Clockwise rotation in screen coordinates (y increases downward):

```
x' =  x cos θ - y sin θ
y' =  x sin θ + y cos θ
```

Cases that `geometry.test.ts` must lock down:

| Point | Degrees | Result |
| --- | --- | --- |
| (10, 0) | 90 | (0, 10) |
| (10, 0) | 180 | (-10, 0) |
| (10, 0) | 270 | (0, -10) |
| (0, 10) | 90 | (-10, 0) |

Consequence: a battery rotated by 270° has its positive terminal (`b`) at the top.

`snap(value)` rounds to the nearest multiple of `GRID`.

The domain stores the center. React Flow positions nodes by their top-left corner. The conversion lives only in the adapter:

```
flowPosition = (x - width / 2, y - height / 2)
center = (flowPosition.x + width / 2, flowPosition.y + height / 2)
```

`width` and `height` come from `spec.size`. Those sizes use `NODE_W`/`NODE_H` or `JUNCTION_SIZE`, each defined once in `model/constants.ts`. Neither the catalog nor the geometry module may introduce another value.

### 7.4 Commands

All commands return a new `Circuit`. They do not mutate the argument. If validation fails, they reject the operation by returning the unchanged circuit; they do not throw for an invalid wire.

| Command | Effect |
| --- | --- |
| `addComponent(circuit, input)` | Adds a component at the requested, already-snapped center. |
| `moveComponent(circuit, id, x, y)` | Moves the center and snaps it to the grid. |
| `rotateComponent(circuit, id)` | Adds 90° clockwise. If `spec.canRotate` is false, returns the unchanged circuit. |
| `updateComponent(circuit, id, patch)` | Changes `label` and props. `spec.clamp` clamps values using the same limits as `spec.fields`. |
| `removeComponent(circuit, id)` | Removes the component and every wire connected to it. |
| `connect(circuit, source, target)` | Adds a wire if it is valid. |
| `disconnect(circuit, wireId)` | Removes a wire. |
| `toggleSwitch(circuit, id)` | Toggles `closed` if the component is a switch. |

A wire is invalid if:

- both endpoints are the same terminal on the same component;
- a wire already exists between that pair, in either direction;
- either endpoint does not exist.

A terminal accepts multiple wires. This is what allows a parallel circuit without a junction. The junction exists to make the schematic easier to draw, not because it is electrically required.

### 7.5 IDs

```ts
let seq = 0
export function nextId(prefix: string): string
export function resetIds(): void
export function seedIds(circuit: Circuit): void
```

Each ID has the format `{prefix}_{n}`, where `n` is an increasing integer (`battery_1`, `wire_4`). `seedIds` reads the final numeric suffix of every ID and sets the counter above the maximum, so loading a saved circuit does not reuse IDs. An ID without that suffix, such as `ex1_bat`, does not affect the counter. `resetIds` is only used in tests.

### 7.6 Specification catalog

The seven types are not modeled with classes or `extends`. An instance is the serializable, cloneable data described in section 7.1. Differences between types are represented by a stateless specification for each type, registered in a closed catalog.

Inheritance was rejected for v1. A lamp is not a subclass of resistor: it only shares the `resistance` electrical role. An open switch and a closed switch are not separate classes. And an instance with methods does not survive `structuredClone` or `localStorage`.

Files: those in `src/domain/catalog/` listed in section 6. `resistance.ts` is not a component type. It exports the helper shared by resistors and lamps:

```ts
export function resistanceRole(ohms: number): ElectricalRole {
  return { kind: "resistance", ohms }
}
```

`lamp.ts` and `resistor.ts` call that helper. Do not copy the formula into both files. Nothing else is inherited: each spec owns its limits, fields, and inspector configuration.

```ts
type ElectricalRole =
  | { kind: "voltage-source"; voltage: number }
  | { kind: "resistance"; ohms: number }
  | { kind: "conductor" }
  | { kind: "open" }
  | { kind: "ammeter" }
  | { kind: "voltmeter" }
  | { kind: "junction" }

type EditorField =
  | {
      kind: "number"
      key: "voltage" | "resistance" | "ratedVoltage"
      label: string
      unit: "V" | "Ω"
      min: number
      max: number
      step: number
      scale: "linear" | "log"
    }
  | { kind: "switch" }
  | { kind: "note"; text: string }
  | { kind: "lamp-status" }

type ComponentSpec<K extends ComponentType> = {
  type: K
  label: string
  terminals: readonly TerminalId[]
  size: { width: number; height: number }
  canRotate: boolean
  defaults: PropsByType[K]
  clamp: (props: PropsByType[K]) => PropsByType[K]
  fields: readonly EditorField[]
  electrical: (props: PropsByType[K]) => ElectricalRole
  brightness?: (
    props: PropsByType[K],
    current: number,
  ) => { brightness: number; overdriven: boolean }
}
```

`index.ts` exports `catalog`, `getSpec(type)`, `specOf(component)`, and `electricalOf(component)`. The only exhaustive `switch` over `ComponentType` that determines electrical behavior lives there, where it returns a narrowed spec. Netlist construction, MNA, short-circuit detection, and topology must not discriminate by `component.type` again: they call `electricalOf` and discriminate by `ElectricalRole["kind"]`.

Polarity is fixed for all two-terminal roles: `a` is the negative or left terminal; `b` is the positive or right terminal. The role does not repeat terminal IDs. A junction uses `spec.terminals`, which are `n`, `e`, `s`, and `w`.

| Type | Role | Notes beyond the role |
| --- | --- | --- |
| `battery` | `voltage-source` with `props.voltage` | Positive terminal is `b`. |
| `resistor` | `resistanceRole(props.resistance)` | Logarithmic field, 1 to 100,000 Ω. |
| `lamp` | Intact: `resistanceRole(props.resistance)`. Burned: `open`. | Also defines `brightness` using the formula in section 8.6. Rated voltage: 1 to 24 V. Resistance: 1 to 1,000 Ω. |
| Closed `switch` | `conductor` | In the matrix it is `R_WIRE`, not an ideal connection. |
| Open `switch` | `open` | Absent from all three graphs. |
| `ammeter` | `ammeter` | 0 V source. The stamp treats `a` as positive so that `i` flows from `a` to `b`. |
| `voltmeter` | `voltmeter` | Probe. It does not load the circuit. |
| `junction` | `junction` | `canRotate: false`. All four terminals are the same node. |

Inspector fields, in this order, are supplied by the spec. The text shown to students is in section 9 of the design document; the spec does not rewrite it.

| Type | `fields` |
| --- | --- |
| Battery | number `voltage`, label «Voltaje», V, 1 to 24, step 0.5, linear scale |
| Resistor | number `resistance`, «Resistencia», Ω, 1 to 100,000, step 1, log scale |
| Lamp | `resistance`, 1 to 1,000, log scale; `ratedVoltage`, «Tensión nominal», V, 1 to 24, step 0.5, linear scale; then `lamp-status` |
| Switch | `switch` |
| Ammeter | note «Se conecta en serie.» |
| Voltmeter | note «Se conecta en paralelo.» |
| Junction | note «Los cables que llegan aquí quedan unidos.» |

`clamp` applies the `min` and `max` from its own `fields`. There is no second limits table in the code.

How each algorithm interprets a role. Wires are not in the catalog: in the matrix they are always a resistance of `R_WIRE`; they are edges for short-circuit detection and join terminals in the analysis graph. They are not pedagogical branches.

| `kind` | Netlist | Short circuit | Analysis |
| --- | --- | --- | --- |
| `voltage-source` | Source branch, `E = voltage`, positive terminal `b`, negative terminal `a` | Not an edge. Its terminals are the ones checked | Pedagogical branch |
| `resistance` | Branch of `ohms` between `a` and `b` | Not an edge | Pedagogical branch |
| `conductor` | `R_WIRE` branch between `a` and `b` | Edge `a–b` | Joins `a` and `b`. Not a branch |
| `open` | Nothing | Nothing | Nothing |
| `ammeter` | 0 V source, stamp positive at `a`, negative at `b` | Not an edge | Pedagogical branch |
| `voltmeter` | Probe, no branch | Nothing | Nothing |
| `junction` | Join all terminals before numbering nodes | Edges between all its terminals | Joins all terminals. Not a branch |

Only the lamp defines `brightness`. `interpret` calls it; it does not reimplement the formula. If the spec does not define it, there is no brightness value.

The catalog must not import React, Zustand, React Flow, or `src/domain/simulation`. The rest of the domain must not use a `Component` class, `extends` between types, or a second `switch` on `component.type` to decide branches, stamps, or series relationships. Discriminating by type is still allowed for counting (for example, "is there a battery?") and for choosing words such as «lámparas» or «resistencias» in copy.

## 8. Simulation engine

Input: `Circuit`. Output: `SimulationResult`. Public function: `simulate(circuit)`.

```ts
type SimulationStatus = "ok" | "open" | "short" | "empty" | "no-source"

interface BranchReading {
  componentId: string
  /** Current from a to b. Positive means it leaves a. */
  current: number
  /** Voltage at a minus voltage at b. */
  voltage: number
  power: number
}

interface SimulationResult {
  status: SimulationStatus
  nodeVoltages: Record<string, number>
  branches: BranchReading[]
  /** Current from source to target. Positive in that direction. */
  wireCurrents: Record<string, number>
  lamps: Record<string, { brightness: number; overdriven: boolean; burned: boolean }>
  meters: Record<string, { kind: "ammeter" | "voltmeter"; value: number | null }>
  message: string | null
}
```

`message` is a short Spanish phrase for the banner, or `null`. Long explanations of series and parallel circuits do not come from here; they come from `explain`.

The signs in `branches`, `wireCurrents`, and `meters` use the conventional reference (current from `a` to `b`, voltage at `a` minus voltage at `b`). Section 8.9 converts them to the current model the student chose.

### 8.1 What is modeled

| Element | Model |
| --- | --- |
| Wire | Resistance `R_WIRE = 0.0001` Ω (0.1 mΩ). This gives each wire a current to animate, with an almost invisible drop in the readings. |
| Closed switch | Same as a wire. |
| Open switch | Missing branch. |
| Resistor | Ideal resistor. |
| Lamp | Intact: ideal resistor. If the overdrive ratio exceeds 1.05, the lamp burns out and becomes an open branch. Transient heating is not modeled. |
| Battery | Ideal voltage source. The positive terminal is `b`. |
| Ammeter | 0 V source. Its unknown current is the reading. |
| Voltmeter | Not included in the matrix. Reads `V(a) - V(b)`. Does not load the circuit. |
| Junction | All four terminals are the same node. An ideal connection, not a resistor. |

The voltage drop across a 0.1 mΩ wire is invisible next to a 10 Ω lamp. It is not mentioned in the UI. This table defines the physical meaning. The catalog role in section 7.6 determines which row applies; the solver must not repeat that logic in another `switch`.

### 8.2 Netlist

1. Create one union-find element per terminal.
2. For each component, call `electricalOf(component)` and apply the Netlist column from section 7.6. This joins the terminals of each junction and classifies branches. Do not discriminate by `component.type`.
3. Each wire is a branch with resistance `R_WIRE`. Wires do not go through the catalog.
4. Each union-find set is an electrical node. Assign IDs `0..N-1`.
5. Reference node: terminal `a` of the first component whose role is `voltage-source`. If none exists, use node 0. The reference voltage is 0 and is not an unknown.
6. `no-source` means "there is no `voltage-source` role." An ammeter does not count as a source.

If both ends of a branch land on the same node, omit the branch (it contributes nothing). A source whose terminals land on the same node is a short circuit; do not silently omit it.

### 8.3 Short-circuit detection before solving

Build an unweighted graph from the edges in the Short circuit column of section 7.6, plus every wire. If terminals `a` and `b` of a `voltage-source` role are connected in this graph, the status is `short`. Do not build the matrix. Do not return `NaN`.

Exact message:

> Cortocircuito: la pila está unida por cables sin nada que limite la corriente. Agrega una lámpara o una resistencia en el camino.

### 8.4 MNA matrix

Unknowns, in this order:

1. Node voltages `1..N-1` (node 0 is the reference).
2. One current for each voltage source, in branch order. For a battery, this current flows from the positive terminal into the circuit. For an ammeter, it is the current from `a` to `b`.

Size `n = (N - 1) + S`, where `S` is the number of sources.

Stamp a resistance with conductance `G = 1 / R` between nodes `p` and `q` (omit the row and column for node 0):

```
A[p, p] += G
A[q, q] += G
A[p, q] -= G
A[q, p] -= G
```

Stamp a voltage source `E` with unknown current `i` in column `c`. For a battery, `E = voltage` and the positive node is `b`. For an ammeter, `E = 0`, the stamp's "positive" node is `a` and its "negative" node is `b`, so `i` matches the current from `a` to `b`.

Node equation (currents leaving through resistors):

```
A[p, c] -= 1    // the source current enters the positive node
A[q, c] += 1    // and leaves the negative node
```

Constraint row `r = (N - 1) + source index`:

```
A[r, p] += 1
A[r, q] -= 1
A[r, c] = 0
z[r] = E
```

If `p` or `q` is node 0, omit its term. If both are node 0, this is a short circuit that should already have been detected; if it still occurs, return `short` without solving.

### 8.5 Linear system

`solveLinear(A, z)` lives in `linear.ts`. It uses Gaussian elimination with partial pivoting on dense copies. No `mathjs` or other numerical library.

If a pivot's absolute value is less than `1e-10`, throw `SingularMatrixError`. Before stamping, anchor each set of nodes isolated from the reference to a local node (its voltage is 0), so a disconnected component does not make the rest of the circuit's system singular. `simulate` catches the error and, if the matrix is still singular—because there is no closed loop or there are floating nodes—returns `status: "open"` with zero currents and the open-circuit `message`: a circuit without a closed loop counts as open, never as `ok` with zero current. Never let the exception reach React.

Before solving, if there is no path of resistors, wires, or closed switches between a battery's terminals, no matrix is needed: return `status: "open"`, currents 0, and brightness 0.

Open-circuit message:

> El circuito está abierto. La corriente solo circula si hay un camino cerrado entre los dos bornes de la pila.

`empty`: no components. `no-source`: components are present, but there is no battery. Messages are defined in the design document.

### 8.6 Readings

After solving for `x`:

- Node 0 voltage = 0. The remaining voltages come from `x`.
- Current through a resistor or lamp between `p` and `q`: `(V_p - V_q) / R`, from `p` to `q`. The order of `p`, `q` follows terminals `a`, `b`.
- Wire current: the same calculation using `R_WIRE`, from `source` to `target`.
- Battery current: the stamp's unknown `i` (positive when current leaves the battery at terminal `b`).
- Ammeter current: its unknown `i`.
- Voltmeter voltage: `V(a) - V(b)`. If either node is not connected to the reference by a conductive path, the reading is `null` and the UI displays «—».
- Lamp power: `I² · R`.
- Brightness and `overdriven` come from `spec.brightness(props, current)`. That method must implement `clamp(I² · R / (ratedVoltage² / R), 0, 1)`, equivalent to `clamp((I · R / ratedVoltage)², 0, 1)`. `overdriven` is true if the unclamped ratio is greater than 1.05. If so, `simulate` burns the lamp, replaces it with an open branch, and solves again; `lamps[id].burned` identifies the damage. Visual brightness is still clamped to 1. `interpret` does not duplicate the formula.

Test tolerance: `toBeCloseTo(expected, 2)` is sufficient because wire drops are smaller than two decimal places in the example circuits.

### 8.7 Worked example

10 V battery and 100 Ω resistor, with one wire in each direction.

Total resistance ≈ 100.0002 Ω. Current ≈ 0.100 A. Voltage across the resistor ≈ 10 V. The test expects `0.1` and `10` to 2 decimal places.

Two 10 Ω lamps in series across 9 V: current ≈ 0.45 A, voltage across each lamp ≈ 4.5 V, brightness ≈ 0.25.

Two 10 Ω lamps in parallel across 9 V: each carries ≈ 0.9 A, the battery supplies ≈ 1.8 A, and brightness ≈ 1.

### 8.8 Meter warnings

These are calculated by `interpret`, not by the canvas.

- An `ammeter` role whose nodes match another branch's nodes for the same pair: «El amperímetro va en serie. En paralelo se comporta como un cable y puede cortocircuitar.» If topological short-circuit detection also fires, the short-circuit message takes precedence.
- A voltmeter in a path that would break the battery's only loop if removed: «El voltímetro va en paralelo. En serie no deja pasar la corriente.»

Since the `voltmeter` role is not stamped, detect "in series" as follows: the probe is the only element between two nodes that would close the source if connected, and the source is currently open. An acceptable implementation: if the status is `open`, a `voltmeter` role exists, and treating that probe as a wire would change the status to `ok`, show the warning.

### 8.9 Current model

The student chooses how current direction is described, so that the two models of the curriculum can be compared on the same circuit:

| `CurrentConvention` | Meaning |
| --- | --- |
| `conventional` (default) | Flow of positive charge: it leaves the battery's positive terminal and returns to the negative one. This is the reference the solver uses. |
| `real` | Electron flow: the same situation described in the opposite direction. |

```ts
type CurrentConvention = "conventional" | "real"

function applyConvention(
  result: SimulationResult,
  convention: CurrentConvention,
): SimulationResult
```

`simulate` always solves in the geometric reference of section 8.6, which is the conventional model. `applyConvention` is a pure mapping that flips the sign of every signed reading in the `real` model: `branches[].current`, `branches[].voltage`, `wireCurrents`, and `meters[].value`. That flip is what reverses the dots on the wires and the sign the ammeter and voltmeter mark; it also keeps Ohm's law and power consistent, since a resistance branch multiplies two flipped quantities.

These do not change with the model: `nodeVoltages`, `power`, lamp brightness and damage, `status`, and `message`. A `null` reading stays `null`, and a zero reading keeps displaying as `0`.

`useSimulation` applies the mapping before the UI reads the result, so the canvas, the inspector, and the panel always describe direction in the same model. The UI does not compute currents.

The chosen model is a presentation preference like the illustration set: it is not part of the circuit, the history, or `SaveFile` (ADR-014).

## 9. Pedagogical analysis

`analyze(circuit)` uses an ideal graph, distinct from the graph stamped with 0.1 mΩ resistances. It applies the Analysis column from section 7.6 and joins the endpoints of every wire. It does not enumerate component types again.

A closed switch is not a pedagogical branch: its `conductor` role has already joined the terminals. Two lamps with only a closed switch between them share a degree-2 supernode and are in series. An open switch has the `open` role and breaks the chain.

- Two branches are in series if they share a degree-2 supernode.
- A series group is a chain of these relationships.
- Two or more branches are in parallel if they connect the same pair of supernodes.

`explain(circuit, result, analysis, convention)` returns:

```ts
interface Explanation {
  title: string
  body: string
  kind: "empty" | "open" | "short" | "series" | "parallel" | "mixed" | "simple"
}
```

Priority:

1. `short` or `empty` → the status message. `no-source` uses the design copy and the `empty` kind.
2. `open` → open-circuit copy.
3. If there is a series group and a parallel group, each with at least two loads → `mixed`.
4. If there is only one series group with at least two loads → `series`.
5. If there is only one parallel group with at least two loads → `parallel`.
6. Otherwise, `simple`.

The exact copy is in the design document. `explain` fills in the numbers using the formatter in section 12. Only the `simple` body names a direction, so it has one copy per current model (section 8.9). `explain` does not introduce other lessons (naming Kirchhoff's laws, loops, or power) in v1.

## 10. Store

```ts
interface CircuitStore {
  circuit: Circuit
  selection: { kind: "component" | "wire"; id: string } | null
  past: Circuit[]
  future: Circuit[]
  tutorial: {
    active: boolean
    stepIndex: number
    completed: boolean
    switchToggled: boolean
  }
  symbolSet: "schematic" | "realistic"
  currentConvention: CurrentConvention
  dirty: boolean
  addComponent: (...) => void
  moveComponent: (id: string, x: number, y: number) => void
  rotateComponent: (id: string) => void
  updateComponent: (...) => void
  removeSelected: () => void
  connect: (...) => void
  disconnect: (wireId: string) => void
  toggleSwitch: (id: string) => void
  undo: () => void
  redo: () => void
  clear: () => void
  loadCircuit: (circuit: Circuit) => void
  select: (selection: CircuitStore["selection"]) => void
  setTutorial: (patch: Partial<CircuitStore["tutorial"]>) => void
  setSymbolSet: (next: CircuitStore["symbolSet"]) => void
  setCurrentConvention: (next: CurrentConvention) => void
}
```

There is no "wire" tool or "delete" tool. Create a wire by dragging from a terminal. Delete by selecting an item and using a key or button.

History:

- Maximum of 50 entries.
- Each command that changes the circuit pushes the previous state to `past` and clears `future`.
- If an edit burns a lamp, the damage is saved in the same history entry as the edit that caused it.
- Do not call `moveComponent` for every pixel. The canvas calls it once on drop, with the final position. One drag = one undo entry.
- `loadCircuit` and `clear` empty the history.
- Copies use `structuredClone`.
- Actions that change the circuit and `setTutorial` mark it `dirty`; loading a circuit sets it to `false`. Changing `symbolSet` or `currentConvention` does not affect the circuit, history, or `dirty`.

Simulation results are not stored in the store:

```ts
function useSimulation(): { result: SimulationResult; explanation: Explanation }
```

Derive results from `circuit` with `useMemo`. Classroom circuits have fewer than 30 components, so solving on the main thread is intentional. Do not introduce a worker.

## 11. React Flow adapter

`toFlow(circuit, selection)` produces controlled nodes and edges. The simulation reads the circuit separately from the nodes and edges.

- `nodes` and `edges` are controlled. `onNodesChange` applies only position and selection changes, translated into store updates. Ignore deletions from React Flow unless they pass through `removeSelected`, or translate them into a domain command. There must be a single deletion path.
- Use `source`-type handles on all terminals, with `connectionMode={ConnectionMode.Loose}` so any terminal can connect to any other. Wires cannot be created without this prop.
- Handles use the domain's rotated geometry. When rotation changes, the node calls `useUpdateNodeInternals(id)` so React Flow recalculates their positions.
- `isValidConnection` applies the rules from section 7.4.
- Use the custom `wire` edge type, never `default` or `bezier`.
- `ConnectionLineType.SmoothStep`.
- Snap the canvas to `GRID`.
- No minimap. `CircuitCanvas` omits `proOptions`: in the installed React Flow version, built-in attribution is shown by default and is hidden only when `hideAttribution` is `true`. Keep it visible in all environments to support the upstream project. The MIT license does not require the attribution badge, but React Flow's policy recommends keeping it unless a plan is purchased. Do not hide it with CSS.

Palette dragging uses the official React Flow pattern (`onDragOver` + `onDrop` + `screenToFlowPosition`). On drop, snap the center to the grid. Clicking a palette item also adds the component near the visible center of the canvas, at the nearest free position in 24 px increments. The search avoids existing component boxes and areas covered by the tutorial card, and prefers a location inside the visible area. Clicking supports keyboard use and trackpads where dragging fails.

## 12. Number formatting

A `formatValue(value, unit)` function in `src/domain/analysis/format.ts` (or `src/content` if it does not belong in the domain; the domain is preferred because `explain` uses it).

- `Intl.NumberFormat("es-419", { maximumSignificantDigits: 3 })`.
- Separate the value and unit with a space: `9 V`, `0,45 A`, `100 Ω`.
- Show magnitudes with an absolute value below `1e-9` as `0`, to avoid exposing numerical residue from the solver.
- Null reading: `—`.
- A negative reading uses the same minus glyph as the battery's negative terminal (`U+2212`): `−0,45 A`.
- Show no more than 3 significant digits. Display 4.5 as `4,5`, not `4,500`.

## 13. Tutorial

The runner lives in the UI. Conditions are pure functions in `src/domain/tutorial/conditions.ts`, so they can be tested without mounting React.

```ts
type StepCondition =
  | { type: "ack" }
  | { type: "count"; component: ComponentType; min: number }
  | { type: "lampLit" }
  | { type: "switchToggled" }
```

`lampLit` is true if any lamp has brightness greater than 0.05. The store records `switchToggled` when `toggleSwitch` runs while the tutorial is active; it cannot be derived from the circuit. Store it as a `boolean` inside `tutorial`.

A step that names a direction carries its copy per current model in `bodyByModel`, and the card shows `bodyByModel[convention] ?? body` (section 8.9). The copy itself is in the design document.

Step content is in the design document. The runner does not block the canvas: if a student gets ahead, steps whose conditions are already met are skipped when they press «Seguir» or when the condition is evaluated.

## 14. Persistence

The circuit file is saved in `localStorage` under the key `circuito-electrico:v1`.

```ts
interface SaveFile {
  version: 1
  circuit: Circuit
  tutorialCompleted: boolean
  tutorialStep: number
}
```

Autosaving waits 300 ms after the last circuit or tutorial change and writes only when `dirty` is true. If `version` is not 1 or the JSON does not have the expected shape, ignore it and start with an empty circuit; storage errors must not stop the app. Call `seedIds` when hydrating a file and when loading an example.

When loading an example, set `dirty` to `false`, so it is not saved immediately. The first subsequent circuit or tutorial change enables saving. Ask for confirmation before loading an example if the current circuit has components.

The illustration preference is saved separately under `circuito-electrico:symbol-set` as `schematic` or `realistic` (without JSON). If it is missing, invalid, or storage is unavailable, use `schematic`. It is not part of `SaveFile`, history, or `dirty`; write it when the preference changes.

The current model is saved the same way under `circuito-electrico:current-convention` as `conventional` or `real`, with `conventional` as the fallback. It is also outside `SaveFile`, history, and `dirty`, and it is written when the preference changes.

The `burned` state is part of the lamp's `props` and the circuit saved in version 1. If it is missing from an already-saved circuit, interpret it as `false`.

## 15. Settled decisions

**ADR-001. Static SPA.** There is no server. Any task that adds a fetch to a project-owned API is out of scope.

**ADR-002. The domain is authoritative.** React Flow is a view. Do not read positions or connections from `useNodes`/`useEdges` to run a simulation.

**ADR-003. Resistive MNA, not SPICE.** Do not add simulation dependencies.

**ADR-004. Resistive wires.** A finite resistance gives every wire a current that can be animated. The initial value of 1 mΩ was adjusted in ADR-012. Detect short circuits topologically before solving, not by checking for an enormous current.

**ADR-005. Spanish UI, English code.** Identifiers, filenames, and commits are in English. Visible strings use neutral Latin American Spanish, address users as «tú», and avoid «vos» and «vosotros».

**ADR-006. Schematic, not a breadboard.** Simplified IEC symbols, described in the design document. Draw a resistor as a rectangle, not a zigzag. An optional pictorial set, `realistic`, is described in section 6 of the design document. It depicts the same component as a laboratory object. It does not change terminals, sizes, rotation, or the model. The schematic remains the default. This is not a breadboard view.

**ADR-007. No tool modes.** There is no `tool: "wire" | "delete" | "select"` state. These modes are confusing at the secondary-school level and are not part of the design.

**ADR-008. pnpm.** All installs and scripts go through pnpm. Do not use npm, yarn, or bun.

**ADR-009. Catalog, not classes.** Each component type is plain data plus a stateless specification. Do not use component classes or instance methods that stamp the matrix. The electrical role is the contract between the catalog and solver; `electricalOf()` is the only place that determines electrical behavior from `component.type`.

**ADR-010. Separate illustration preference.** Save `schematic` or `realistic` outside the circuit and `SaveFile`. It does not change the electrical model or belong in history.

**ADR-011. Keep React Flow attribution visible.** Keep the built-in badge visible in production to support the upstream project. The MIT license does not require it; the dependency's legal notice is also retained in `public/THIRD_PARTY_NOTICES.txt`.

**ADR-012. Wire resistance of 0.1 mΩ.** Replaces the 1 mΩ value in ADR-004. It preserves a measurable current in each wire for animation and reduces the artificial voltage drop that made meters show values far from those expected in a school circuit.

**ADR-013. Overvoltage burns out a lamp.** If `spec.brightness` marks a lamp as `overdriven`, the instance enters the `burned` state, behaves as an open branch, and retains that state in history and saved data. Time and temperature are not modeled.

**ADR-014. Two current models, one solver.** The student can describe current as conventional or as electron flow (`real`). The solver always uses the conventional reference of section 8.6, and `applyConvention` (section 8.9) flips the signs of the readings for the `real` model, which reverses the flow animation and the sign the meters mark. The preference is stored outside the circuit and the `SaveFile`, like the illustration set.

## 16. Risks

| Risk | Mitigation |
| --- | --- |
| Bezier or overlapping wires do not look like a circuit | Use a custom orthogonal edge, offsetting wires that share a route. |
| Handles do not connect to one another | `ConnectionMode.Loose` is mandated by this document. |
| Center versus top-left corner | One conversion in the adapter, covered by a test. |
| Singular matrix displayed as `NaN` | Topological short-circuit detection and catch `SingularMatrixError`. |
| Tutorial gets stuck requiring exact wiring | Conditions ask for "lamp lit" or "switch toggled", not a specific topology. Teach series and parallel with loaded examples. |
| Features are added outside scope | Non-goals in section 2. |
| Component model becomes coupled to presentation | ADR-009 and the layer rules. |

## 17. Quality

- `vite.config.ts` requires 100% coverage for statements, branches, functions, and lines.
- `eslint-plugin-prettier/recommended` integrates Prettier into linting.
- TypeScript uses `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, and `erasableSyntaxOnly`. Use `import type` for type imports and avoid enums, namespaces, and parameter properties.
- Do not use `any` or `as` to silence domain type errors; type guards are valid at the saved-JSON boundary.
- Do not leave `console.log` in `src/`. A persistence error may use `console.warn` once.
- Avoid comments that narrate the code. Add comments where the MNA stamp or coordinate conversion is not self-explanatory.
