# Arquitectura

Cuaderno eléctrico es un simulador de circuitos de corriente continua para secundaria y una herramienta de Mesa de Ciencia. Una sola página, todo en el navegador, sin cuentas y sin servidor.

Este documento es normativo para el modelo, las capas, la simulación y la persistencia. Para la presentación y los textos visibles, rige [el documento de diseño](diseno.md). Si se cambia una decisión cerrada, se actualiza este documento en la misma tarea y se registra la nueva decisión como ADR; no se reabre por preferencia personal.

## 1. Objetivo

El estudiante arma un circuito esquemático, cierra el camino con cables y observa qué ocurre: la lámpara enciende, la corriente se anima, los medidores leen, y un panel explica en español si lo que armó está en serie, en paralelo o abierto.

Debe poder responder, con el simulador en la mano, a tres ideas del programa de secundaria:

1. La corriente solo circula en un camino cerrado.
2. En serie, la corriente es la misma y el voltaje se reparte.
3. En paralelo, el voltaje es el mismo y la corriente se reparte.

## 2. No objetivos

No entran en esta aplicación, ni como «mientras estamos»:

- Corriente alterna, capacitores, bobinas, diodos, transistores, circuitos integrados.
- Motor SPICE, netlists de fabricante, análisis transitorio o frecuencial.
- Protoboard fotográfica. El modelo mental es el esquema, no el laboratorio físico.
- Cuentas, clases, backend, base de datos, sincronización en la nube.
- Colaboración en tiempo real, exportación a PDF, modo docente con monitoreo de alumnos.
- Aplicación de escritorio o móvil nativa. El objetivo de despliegue es un build estático (`vite build`).

## 3. Stack

| Capa | Elección | Por qué |
| --- | --- | --- |
| Lenguaje | TypeScript en modo `strict` | El dominio es numérico. Los tipos evitan confundir un cable con una rama. |
| UI | React 19 | Ecosistema y encaje con React Flow. |
| Build | Vite 8 | SPA estática, arranque rápido, sin SSR. |
| Estilos | Tailwind CSS 4 con `@tailwindcss/vite` | Tokens en CSS. No usar el flujo de Tailwind 3 (`tailwindcss init`, `postcss.config.js`). |
| Lienzo | `@xyflow/react` 13 | Pan, zoom, drag y conexiones ya resueltos. Los cables son edges propios. |
| Estado | Zustand 5 | Lo exige React Flow 13. El store es fino; la simulación no se guarda ahí. |
| Simulación | Análisis nodal modificado, TypeScript puro | Circuitos de secundaria, testeable, sin WASM ni dependencias nativas. |
| Tests | Vitest en dos proyectos: `node` para dominio y `jsdom` + Testing Library para UI | El motor exige precisión numérica; la interfaz también se prueba sin depender de un navegador real. |
| Cobertura | `@vitest/coverage-v8` con umbrales de 100 % en `vite.config.ts` | Evita regresiones en dominio, store y UI. |
| Formato y lint | Prettier integrado en ESLint (`eslint-plugin-prettier`) | `pnpm run lint` verifica reglas y formato. |
| Íconos | `lucide-react` | Una sola familia, tree-shakeable. |
| Fuentes | `@fontsource/nunito` y `@fontsource/ibm-plex-mono` | Empaquetadas. El aula puede quedar sin red después de cargar la app. |
| Persistencia | `localStorage` | Alcanza para retomar un circuito. Sin cuenta no hay fricción ni datos personales. |
| Gestor de paquetes | pnpm 12.26.0 | Único permitido. No usar npm, yarn ni bun para instalar ni ejecutar scripts. |

Descartado, y por qué:

- **Next.js.** No hay SEO ni servidor. Suma enrutado y convenciones que no aportan.
- **SPICE / ngspice.wasm.** Opaco para el alumno y excesivo para serie y paralelo. Los números no serían más didácticos.
- **Canvas 2D a mano.** Habría que reimplementar pan, zoom, hit testing y drag.
- **Redux.** Más ceremonia que estado. Zustand alcanza.
- **Backend.** Un simulador de aula no debe pedir email.

Node.js 22 o superior. Las versiones exactas están fijadas en `package.json` y `pnpm-lock.yaml`; el README resume las principales versiones instaladas. TypeScript permanece en la línea 6.0 porque `typescript-eslint` requiere una versión menor que 6.1.

En `src/index.css`, `@import "tailwindcss";` va antes de `@import "@xyflow/react/style.css" layer(base);` para conservar los estilos del lienzo.

## 4. Vista del sistema

```mermaid
flowchart LR
  subgraph ui [Interfaz]
    Palette[Paleta]
    Canvas[Lienzo React Flow]
    Inspector[Inspector]
    Explain[Panel de explicación]
    Tutorial[Tutorial]
  end

  subgraph app [Aplicación]
    Store[Zustand: circuito, UI y apariencia]
    Adapter[Adaptador toFlow / canvasModel]
  end

  subgraph domain [Dominio puro]
    Model[Modelo y comandos]
    Sim[Netlist + MNA]
    Analysis[Serie, paralelo, textos]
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

Regla de dependencia, en una dirección:

```
ui → store → domain
editor → domain
domain no importa React, Zustand ni React Flow
catalog no importa simulation, analysis, store ni editor
simulation y analysis leen el catálogo; no reimplementan qué es una pila
```

`src/domain/**` no puede importar de `src/editor`, `src/ui`, `src/store` ni de paquetes de React. Un test de arquitectura no es obligatorio, pero una violación se considera defecto de la tarea que la introdujo.

## 5. Capas

### 5.1 Dominio (`src/domain`)

Funciones puras. Reciben un `Circuit` y devuelven un `Circuit` nuevo o un `SimulationResult`. No leen `localStorage`, no tocan el DOM, no generan ids aleatorios ocultos: el generador de ids se inyecta o vive en `ids.ts` y los tests lo reinician.

El catálogo (`src/domain/catalog`) también es dominio puro. Describe cada tipo. No es una jerarquía de clases. La sección 7.6 es la especificación.

### 5.2 Store (`src/store`)

Única fuente de verdad en runtime del circuito editable, la selección, el historial, el progreso del tutorial y la preferencia de ilustración. No guarda el resultado de la simulación. Ese resultado se deriva con un hook para que no pueda quedar viejo.

### 5.3 Editor (`src/editor`)

Adaptador. Traduce el `Circuit` a nodos y edges de React Flow, y traduce eventos del lienzo a comandos del store. React Flow no es fuente de verdad. Si el estado interno de React Flow y el store discrepan, manda el store.

### 5.4 UI (`src/ui`, `src/tutorial`)

Presentación. Strings visibles solo en español, salidos de `src/content` o de literales acordados en el documento de diseño. No calcula corrientes.

### 5.5 Contenido (`src/content`)

Pasos del tutorial, circuitos de ejemplo y strings compartidos. Datos, no lógica.

## 6. Estructura de carpetas

Resumen de la estructura implementada. Los tests se colocan junto al módulo que prueban; los helpers compartidos están en `src/test/`.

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

Alias `@/` → `src/`. Tests colocados junto al módulo (`linear.test.ts` al lado de `linear.ts`): archivo hermano `*.test.ts` para lógica y dominio (`environment: "node"`), y `*.test.tsx` para hooks, componentes y UI (`environment: "jsdom"` con `src/test/setup.ui.ts`). Los tests de UI usan dominio y store reales y simulan solo fronteras externas (React Flow, `matchMedia`, `ResizeObserver`, storage, timers); los ayudantes reutilizables viven en `src/test/`.

## 7. Modelo de dominio

### 7.1 Tipos

Identificadores: `string` con prefijo y contador, no `crypto.randomUUID()`. Así los tests son estables.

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
    /** Centro del componente, en coordenadas del lienzo. */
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

Un solo discriminante: `component.type`. `props` no repite el tipo. Para amperímetro, voltímetro y unión, el valor es `props: {}`. El tipo `Record<never, never>` acepta ese objeto y no acepta un campo eléctrico. No usar una clase ni un `props.type` paralelo.

Terminales fijos, no se guardan en el JSON del circuito:

| Tipo | Terminales | Significado |
| --- | --- | --- |
| `battery` | `a`, `b` | `a` negativo, `b` positivo |
| `resistor`, `lamp`, `switch`, `ammeter`, `voltmeter` | `a`, `b` | `a` izquierdo, `b` derecho, antes de rotar |
| `junction` | `n`, `e`, `s`, `w` | Los cuatro son el mismo punto eléctrico |

### 7.2 Valores por defecto

No cambiar estos números: la lección visual de serie y paralelo depende de ellos. Viven en el spec de cada tipo, no en un `defaults.ts`. El nombre visible del punto de unión es «Punto de unión», en la paleta y como etiqueta inicial.

| Tipo | Defaults | Límites de edición |
| --- | --- | --- |
| Pila | 9 V | 1 a 24 V, pasos de 0.5. Siempre positivo. La polaridad se cambia rotando, no con voltaje negativo. |
| Resistencia | 100 Ω | 1 a 100 000 Ω |
| Lámpara | 10 Ω, tensión nominal 9 V, intacta | Resistencia 1 a 1 000 Ω. Tensión nominal 1 a 24 V. |
| Interruptor | cerrado | booleano |
| Medidores y punto de unión | sin parámetros | — |

Etiqueta inicial, que es `spec.label`: «Pila», «Resistencia», «Lámpara», «Interruptor», «Amperímetro», «Voltímetro», «Punto de unión». Si ya hay otra del mismo tipo, sufijo « 2», « 3», etc.

`burned` es un estado interno de la lámpara, no editable. Una lámpara quemada permanece abierta aunque luego baje el voltaje; para restaurar el circuito hay que quitarla y agregar otra. En circuitos guardados que no tengan ese campo se considera intacta.

### 7.3 Geometría

Constantes únicas, usadas por el dominio y por los símbolos:

```ts
export const GRID = 16
export const NODE_W = 120
export const NODE_H = 72
export const JUNCTION_SIZE = 40
```

Posiciones locales de terminales, relativas al centro, antes de rotar:

- Dos bornes: `a = (-52, 0)`, `b = (52, 0)`.
- Unión: `n = (0, -16)`, `e = (16, 0)`, `s = (0, 16)`, `w = (-16, 0)`.

Rotación en sentido horario, en coordenadas de pantalla (y crece hacia abajo):

```
x' =  x cos θ - y sin θ
y' =  x sin θ + y cos θ
```

Casos que `geometry.test.ts` debe fijar:

| Punto | Grados | Resultado |
| --- | --- | --- |
| (10, 0) | 90 | (0, 10) |
| (10, 0) | 180 | (-10, 0) |
| (10, 0) | 270 | (0, -10) |
| (0, 10) | 90 | (-10, 0) |

Consecuencia: una pila con rotación 270 tiene el positivo (`b`) arriba.

`snap(value)` redondea al múltiplo de `GRID` más cercano.

El dominio guarda el centro. React Flow posiciona por esquina superior izquierda. La conversión vive solo en el adaptador:

```
flowPosition = (x - width / 2, y - height / 2)
center = (flowPosition.x + width / 2, flowPosition.y + height / 2)
```

`width` y `height` salen de `spec.size`. Esos tamaños usan `NODE_W`/`NODE_H` o `JUNCTION_SIZE`, definidos una sola vez en `model/constants.ts`. Ni el catálogo ni la geometría inventan otro número.

### 7.4 Comandos

Todos devuelven un `Circuit` nuevo. No mutan el argumento. Rechazan la operación devolviendo el circuito intacto si la validación falla; no lanzan por un cable inválido.

| Comando | Efecto |
| --- | --- |
| `addComponent(circuit, input)` | Agrega en el centro pedido, ya snapeado. |
| `moveComponent(circuit, id, x, y)` | Mueve el centro y snapea. |
| `rotateComponent(circuit, id)` | Suma 90° en sentido horario. Si `spec.canRotate` es falso, devuelve el circuito intacto. |
| `updateComponent(circuit, id, patch)` | Cambia `label` y props. El recorte lo hace `spec.clamp`, usando los mismos límites que `spec.fields`. |
| `removeComponent(circuit, id)` | Quita el componente y todo cable que lo toque. |
| `connect(circuit, source, target)` | Alta de cable, si es válido. |
| `disconnect(circuit, wireId)` | Baja de cable. |
| `toggleSwitch(circuit, id)` | Invierte `closed` si es un interruptor. |

Cable inválido cuando:

- los dos extremos son el mismo borne del mismo componente;
- ya existe un cable entre ese par, en cualquier dirección;
- alguno de los dos extremos no existe.

Un borne acepta varios cables. Eso es lo que permite un paralelo sin punto de unión. El punto de unión existe para que el esquema se pueda dibujar prolijo, no porque sea eléctricamente obligatorio.

### 7.5 Ids

```ts
let seq = 0
export function nextId(prefix: string): string
export function resetIds(): void
export function seedIds(circuit: Circuit): void
```

Formato de cada id: `{prefix}_{n}`, con `n` entero creciente (`battery_1`, `wire_4`). `seedIds` lee el sufijo numérico final de cada id y deja el contador por encima del máximo, para que cargar un circuito guardado no reutilice ids. Un id sin ese sufijo, como `ex1_bat`, no aporta al contador. `resetIds` solo se usa en tests.

### 7.6 Catálogo de especificaciones

Los siete tipos no se modelan con clases ni con `extends`. Una instancia es el dato de la sección 7.1, serializable y clonable. Lo que cambia entre tipos es una especificación sin estado, una por tipo, registrada en un catálogo cerrado.

La herencia se descartó para la v1. Una lámpara no es una subclase de resistencia: solo comparte el rol eléctrico `resistance`. Un interruptor cerrado y uno abierto no son dos clases. Y una instancia con métodos no sobrevive a `structuredClone` ni a `localStorage`.

Archivos: los de `src/domain/catalog/` listados en la sección 6. `resistance.ts` no es un tipo de componente. Exporta el helper que comparten resistencia y lámpara:

```ts
export function resistanceRole(ohms: number): ElectricalRole {
  return { kind: "resistance", ohms }
}
```

`lamp.ts` y `resistor.ts` llaman a ese helper. No se copia la fórmula en los dos archivos. No se hereda nada más: límites, campos e inspector siguen siendo propios de cada spec.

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

`index.ts` exporta `catalog`, `getSpec(type)`, `specOf(component)` y `electricalOf(component)`. El único `switch` exhaustivo sobre `ComponentType` que decide comportamiento eléctrico vive ahí, para devolver el spec estrecho. Netlist, MNA, cortocircuito y topología no vuelven a discriminar por `component.type`: llaman a `electricalOf` y discriminan por `ElectricalRole["kind"]`.

Polaridad, fija para todo rol de dos bornes: `a` es el negativo o el izquierdo, `b` es el positivo o el derecho. El rol no repite los ids de borne. La unión usa `spec.terminals`, que son `n`, `e`, `s`, `w`.

| Tipo | Rol | Notas que no son el rol |
| --- | --- | --- |
| `battery` | `voltage-source` con `props.voltage` | Positivo en `b`. |
| `resistor` | `resistanceRole(props.resistance)` | Campo logarítmico, 1 a 100 000 Ω. |
| `lamp` | Intacta: `resistanceRole(props.resistance)`. Quemada: `open`. | Además `brightness`, con la fórmula de la sección 8.6. Tensión nominal 1 a 24 V. Resistencia 1 a 1 000 Ω. |
| `switch` cerrado | `conductor` | En la matriz es `R_WIRE`, no una unión ideal. |
| `switch` abierto | `open` | Ausente en los tres grafos. |
| `ammeter` | `ammeter` | Fuente de 0 V. El sello trata `a` como positivo para que `i` vaya de `a` hacia `b`. |
| `voltmeter` | `voltmeter` | Sonda. No carga el circuito. |
| `junction` | `junction` | `canRotate: false`. Los cuatro bornes son el mismo nodo. |

Campos de inspector, en este orden, copiados por el spec. El texto que ve el alumno está en el documento de diseño, sección 9; el spec no lo reescribe.

| Tipo | `fields` |
| --- | --- |
| Pila | número `voltage`, etiqueta «Voltaje», V, 1 a 24, paso 0.5, escala lineal |
| Resistencia | número `resistance`, «Resistencia», Ω, 1 a 100 000, paso 1, escala log |
| Lámpara | `resistance` 1 a 1 000, log; `ratedVoltage`, «Tensión nominal», V, 1 a 24, paso 0.5, lineal; luego `lamp-status` |
| Interruptor | `switch` |
| Amperímetro | nota «Se conecta en serie.» |
| Voltímetro | nota «Se conecta en paralelo.» |
| Unión | nota «Los cables que llegan aquí quedan unidos.» |

`clamp` aplica los `min` y `max` de sus propios `fields`. No hay una segunda tabla de límites en el código.

Cómo lee cada algoritmo el rol. Los cables no están en el catálogo: son siempre resistencia `R_WIRE` en la matriz, arista en el cortocircuito y unión de bornes en el análisis. No son rama didáctica.

| `kind` | Netlist | Cortocircuito | Análisis |
| --- | --- | --- | --- |
| `voltage-source` | Rama fuente, `E = voltage`, positivo `b`, negativo `a` | No es arista. Sus bornes son los que se testean | Rama didáctica |
| `resistance` | Rama `ohms` entre `a` y `b` | No es arista | Rama didáctica |
| `conductor` | Rama `R_WIRE` entre `a` y `b` | Arista `a–b` | Une `a` y `b`. No es rama |
| `open` | Nada | Nada | Nada |
| `ammeter` | Fuente de 0 V, positivo de sello en `a`, negativo en `b` | No es arista | Rama didáctica |
| `voltmeter` | Sonda, sin rama | Nada | Nada |
| `junction` | Unir todos los bornes antes de numerar nodos | Aristas entre todos sus bornes | Une todos los bornes. No es rama |

`brightness` solo lo define la lámpara. `interpret` lo llama; no reimplementa la fórmula. Si el spec no lo define, no hay brillo.

Prohibido en el catálogo: importar React, Zustand, React Flow o `src/domain/simulation`. Prohibido en el resto del dominio: una clase `Component`, `extends` entre tipos, o un segundo `switch` de `component.type` para decidir rama, sello o serie. Discriminar por tipo sigue permitido para contar («¿hay una pila?») y para elegir la palabra «lámparas» o «resistencias» en un texto.

## 8. Motor de simulación

Entrada: `Circuit`. Salida: `SimulationResult`. Función pública: `simulate(circuit)`.

```ts
type SimulationStatus = "ok" | "open" | "short" | "empty" | "no-source"

interface BranchReading {
  componentId: string
  /** Corriente de a hacia b. Positiva sale de a. */
  current: number
  /** Voltaje de a menos voltaje de b. */
  voltage: number
  power: number
}

interface SimulationResult {
  status: SimulationStatus
  nodeVoltages: Record<string, number>
  branches: BranchReading[]
  /** Corriente de source hacia target. Positiva en ese sentido. */
  wireCurrents: Record<string, number>
  lamps: Record<string, { brightness: number; overdriven: boolean; burned: boolean }>
  meters: Record<string, { kind: "ammeter" | "voltmeter"; value: number | null }>
  message: string | null
}
```

`message` es una frase corta en español para el banner, o `null`. Los textos largos de serie y paralelo no salen de aquí: salen de `explain`.

### 8.1 Qué se modela

| Elemento | Modelo |
| --- | --- |
| Cable | Resistencia de `R_WIRE = 0.0001` Ω (0.1 mΩ). Así cada cable tiene una corriente para animar, con una caída casi invisible en las lecturas. |
| Interruptor cerrado | Igual que un cable. |
| Interruptor abierto | Rama ausente. |
| Resistencia | Resistencia ideal. |
| Lámpara | Intacta: resistencia ideal. Si el indicador de sobretensión supera 1.05, se quema y queda como rama abierta. No se modela el calentamiento transitorio. |
| Pila | Fuente de tensión ideal. El positivo es el borne `b`. |
| Amperímetro | Fuente de 0 V. Su incógnita de corriente es la lectura. |
| Voltímetro | No entra a la matriz. Lee `V(a) - V(b)`. No carga el circuito. |
| Punto de unión | Los cuatro bornes son el mismo nodo. Unión ideal, no una resistencia. |

La caída en un cable de 0.1 mΩ es invisible al lado de una lámpara de 10 Ω. No se menciona en la interfaz. Esta tabla es el significado físico. Quién produce cada fila es el rol del catálogo, sección 7.6, no un `switch` repetido en el solver.

### 8.2 Netlist

1. Crear un elemento de union-find por borne.
2. Para cada componente, `electricalOf(component)` y aplicar la columna Netlist de la sección 7.6. Eso une los bornes de cada unión y clasifica las ramas. No discriminar por `component.type`.
3. Cada cable es una rama de `R_WIRE`. No pasa por el catálogo.
4. Cada conjunto del union-find es un nodo eléctrico. Asignar ids `0..N-1`.
5. Nodo de referencia: el borne `a` del primer componente cuyo rol es `voltage-source`. Si no hay ninguno, el nodo 0. El voltaje de referencia es 0 y no aparece como incógnita.
6. `no-source` es «ningún rol `voltage-source`». Un amperímetro no cuenta como fuente.

Si los dos extremos de una rama caen en el mismo nodo, esa rama se omite (no aporta). Una fuente cuyos bornes caen en el mismo nodo es un cortocircuito: no se omite en silencio.

### 8.3 Cortocircuito, antes de resolver

Grafo no ponderado con las aristas de la columna Cortocircuito de la sección 7.6, más cada cable. Si los bornes `a` y `b` de un rol `voltage-source` están conectados en ese grafo, el estado es `short`. No se arma la matriz. No se devuelven `NaN`.

Mensaje exacto:

> Cortocircuito: la pila está unida por cables sin nada que limite la corriente. Agrega una lámpara o una resistencia en el camino.

### 8.4 Matriz MNA

Incógnitas, en este orden:

1. Voltajes de los nodos `1..N-1` (el nodo 0 es la referencia).
2. Una corriente por cada fuente de tensión, en el orden en que aparecen las ramas. Para una pila, esa corriente sale del borne positivo hacia el circuito. Para un amperímetro, es la corriente de `a` hacia `b`.

Tamaño `n = (N - 1) + S`, con `S` fuentes.

Sello de una resistencia de conductancia `G = 1 / R` entre nodos `p` y `q` (se omite la fila y la columna del nodo 0):

```
A[p, p] += G
A[q, q] += G
A[p, q] -= G
A[q, p] -= G
```

Sello de una fuente de tensión `E` con corriente incógnita `i` en la columna `c`. Para una pila, `E = voltage` y el nodo positivo es `b`. Para un amperímetro, `E = 0`, el nodo «positivo» del sello es `a` y el «negativo» es `b`, de modo que `i` coincida con la corriente de `a` hacia `b`.

Ecuación de nodo (corrientes que salen por las resistencias):

```
A[p, c] -= 1    // la corriente de la fuente entra al nodo positivo
A[q, c] += 1    // y sale del nodo negativo
```

Fila de restricción `r = (N - 1) + índice de la fuente`:

```
A[r, p] += 1
A[r, q] -= 1
A[r, c] = 0
z[r] = E
```

Si `p` o `q` es el nodo 0, se omite su término. Si ambos son el nodo 0, es el cortocircuito que ya debió detectarse; si igual ocurre, devolver `short` sin resolver.

### 8.5 Sistema lineal

`solveLinear(A, z)` en `linear.ts`. Eliminación de Gauss con pivoteo parcial sobre copias densas. Sin `mathjs` ni ninguna librería numérica.

Si un pivote tiene valor absoluto menor que `1e-10`, lanzar `SingularMatrixError`. Antes de sellar, cada conjunto de nodos aislados de la referencia se aterriza en un nodo local (su voltaje vale 0), para que una pieza suelta sin cables no vuelva singular el sistema del resto del circuito. `simulate` la captura y, si la matriz aún es singular —ausencia de lazo cerrado o nodos flotantes—, devuelve `status: "open"` con corrientes en cero y `message` de circuito abierto: un circuito sin lazo cerrado cuenta como abierto, nunca como `ok` en cero. Nunca propagar la excepción a React.

Antes de resolver, si una pila no tiene camino de resistencias, cables o interruptores cerrados entre sus bornes, no hace falta matriz: `status: "open"`, corrientes 0, brillo 0.

Mensaje de circuito abierto:

> El circuito está abierto. La corriente solo circula si hay un camino cerrado entre los dos bornes de la pila.

`empty`: no hay componentes. `no-source`: hay componentes pero ninguna pila. Mensajes en el documento de diseño.

### 8.6 Lecturas

Después de resolver `x`:

- Voltaje de nodo 0 = 0. El resto sale de `x`.
- Corriente de una resistencia o lámpara entre `p` y `q`: `(V_p - V_q) / R`, sentido `p → q`. El orden `p, q` es el de los bornes `a`, `b`.
- Corriente de un cable: igual, usando `R_WIRE`, sentido `source → target`.
- Corriente de una pila: la incógnita `i` del sello (positiva cuando la pila entrega corriente por el borne `b`).
- Corriente de un amperímetro: su incógnita `i`.
- Voltaje de un voltímetro: `V(a) - V(b)`. Si alguno de los dos nodos no está conectado a la referencia por un camino conductivo, la lectura es `null` y la UI muestra «—».
- Potencia de una lámpara: `I² · R`.
- Brillo y `overdriven` salen de `spec.brightness(props, current)`. La fórmula que ese método debe implementar es `clamp(I² · R / (ratedVoltage² / R), 0, 1)`, equivalente a `clamp((I · R / ratedVoltage)², 0, 1)`. `overdriven` es esa razón, antes de recortar, mayor que 1.05. Si ocurre, `simulate` quema la lámpara, la reemplaza por una rama abierta y vuelve a resolver; `lamps[id].burned` identifica el daño. El brillo visual igual se recorta a 1. `interpret` no copia la fórmula.

Tolerancia de los tests: `toBeCloseTo(esperado, 2)` alcanza, porque las caídas de cable son menores que dos decimales en los circuitos de ejemplo.

### 8.7 Ejemplo trabajado

Pila de 10 V y resistencia de 100 Ω, un cable de ida y uno de vuelta.

Resistencia total ≈ 100.0002 Ω. Corriente ≈ 0.100 A. Voltaje en la resistencia ≈ 10 V. El test espera `0.1` y `10` a 2 decimales.

Dos lámparas de 10 Ω en serie sobre 9 V: corriente ≈ 0.45 A, voltaje de cada una ≈ 4.5 V, brillo ≈ 0.25.

Dos lámparas de 10 Ω en paralelo sobre 9 V: cada una lleva ≈ 0.9 A, la pila entrega ≈ 1.8 A, brillo ≈ 1.

### 8.8 Advertencias de medidores

Las calcula `interpret`, no el lienzo.

- Rol `ammeter` cuyos nodos coinciden con los de otra rama entre el mismo par: «El amperímetro va en serie. En paralelo se comporta como un cable y puede cortocircuitar.» Si además la detección topológica de cortocircuito dispara, gana el mensaje de cortocircuito.
- Voltímetro en un camino que, si se quitara, abriría la única vuelta de la pila: «El voltímetro va en paralelo. En serie no deja pasar la corriente.»

Como el rol `voltmeter` no se sella, «en serie» se detecta así: esa sonda es la única pieza entre dos nodos que, de estar unidos, cerrarían la fuente, y hoy la fuente está abierta. Implementación aceptable: si el estado es `open` y existe un rol `voltmeter`, y al tratar esa sonda como cable el estado pasaría a `ok`, mostrar esa advertencia.

## 9. Análisis didáctico

`analyze(circuit)` usa un grafo ideal, distinto del sellado con resistencias de 0.1 mΩ. Aplica la columna Análisis de la sección 7.6 y une los extremos de cada cable. No vuelve a listar tipos.

Un interruptor cerrado no es rama didáctica: su rol `conductor` ya unió los bornes. Dos lámparas con solo un interruptor cerrado entre ellas comparten un supernodo de grado 2 y están en serie. Un interruptor abierto tiene rol `open` y corta la cadena.

- Dos ramas están en serie si comparten un supernodo de grado 2.
- Un grupo en serie es una cadena de esas relaciones.
- Dos o más ramas están en paralelo si unen el mismo par de supernodos.

`explain(circuit, result, analysis)` devuelve:

```ts
interface Explanation {
  title: string
  body: string
  kind: "empty" | "open" | "short" | "series" | "parallel" | "mixed" | "simple"
}
```

Prioridad:

1. `short` o `empty` → el mensaje de estado. `no-source` usa el texto de diseño y el kind `empty`.
2. `open` → texto de circuito abierto.
3. Si hay un grupo en serie y otro en paralelo, ambos con al menos dos cargas → `mixed`.
4. Si solo hay un grupo en serie con al menos dos cargas → `series`.
5. Si solo hay un grupo en paralelo con al menos dos cargas → `parallel`.
6. Si no, `simple`.

Los textos exactos están en el documento de diseño. `explain` rellena los números con el formateador de la sección 12. No inventa otras lecciones (Kirchhoff por nombre, mallas, potencias) en la v1.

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
}
```

No hay herramienta «cable» ni herramienta «borrar». El cable se crea arrastrando desde un borne. Borrar es selección + tecla o botón.

Historial:

- Tope de 50 entradas.
- Cada comando que cambia el circuito empuja el estado previo a `past` y vacía `future`.
- Si una edición quema una lámpara, el daño se guarda en la misma entrada de historial que la causó.
- `moveComponent` no se llama por píxel. El lienzo llama una vez al soltar, con la posición final. Un arrastre = una entrada de deshacer.
- `loadCircuit` y `clear` vacían el historial.
- Las copias son `structuredClone`.
- Las acciones que cambian el circuito y `setTutorial` marcan `dirty`; cargar un circuito lo deja en `false`. Cambiar `symbolSet` no altera el circuito, el historial ni `dirty`.

La simulación no viaja en el store:

```ts
function useSimulation(): { result: SimulationResult; explanation: Explanation }
```

Deriva de `circuit` con `useMemo`. Circuitos de aula tienen menos de 30 componentes; resolver en el hilo principal es intencional. No introducir un worker.

## 11. Adaptador de React Flow

`toFlow(circuit, selection)` produce nodos y edges controlados. La simulación se lee por separado desde los nodos y los edges.

- `nodes` y `edges` son controlled. `onNodesChange` solo aplica cambios de posición y selección, traducidos al store. Ignorar borrados que vengan de React Flow si no pasaron por `removeSelected`, o traducirlos al comando de dominio. Una sola puerta de borrado.
- Handles de tipo `source` en todos los bornes, con `connectionMode={ConnectionMode.Loose}` para que cualquier borne conecte con cualquier otro. Sin este prop los cables no se pueden crear.
- Los handles usan la geometría rotada del dominio. Al cambiar la rotación, el nodo llama `useUpdateNodeInternals(id)` para que React Flow vuelva a medir sus posiciones.
- `isValidConnection` aplica las reglas de la sección 7.4.
- Edges de tipo propio `wire`, nunca `default` ni `bezier`.
- `ConnectionLineType.SmoothStep`.
- Snap del lienzo a `GRID`.
- Sin minimapa. `CircuitCanvas` omite `proOptions`: en la versión instalada de React Flow, la atribución integrada se muestra por defecto y solo se oculta cuando `hideAttribution` es `true`. Se mantiene visible en todos los entornos para apoyar el proyecto upstream. La licencia MIT no exige ese distintivo, pero la política de React Flow recomienda conservarlo si no se contrata su plan. No ocultarlo por CSS.

Arrastre desde la paleta: el patrón oficial de React Flow (`onDragOver` + `onDrop` + `screenToFlowPosition`). Al soltar, el centro se snapea. Un clic en la paleta también agrega el componente cerca del centro visible del lienzo, en el lugar libre más cercano en pasos de 24 px. La búsqueda evita las cajas de componentes existentes y las zonas cubiertas por la tarjeta del tutorial, y prefiere un lugar dentro del área visible. El clic existe para teclado y para cuando el drag falla en un trackpad.

## 12. Formato de números

Una función `formatValue(value, unit)` en `src/domain/analysis/format.ts` (o `src/content` si no quiere vivir en dominio; preferido dominio porque `explain` la usa).

- `Intl.NumberFormat("es-419", { maximumSignificantDigits: 3 })`.
- Unidad con espacio: `9 V`, `0,45 A`, `100 Ω`.
- Magnitudes con valor absoluto menor que `1e-9` se muestran como `0`, para no exponer residuos numéricos del solver.
- Lectura nula: `—`.
- No mostrar más de 3 cifras significativas. 4.5 se ve como `4,5`, no como `4,500`.

## 13. Tutorial

El runner vive en la UI. Las condiciones son puras, en `src/domain/tutorial/conditions.ts`, para testearlas sin montar React.

```ts
type StepCondition =
  | { type: "ack" }
  | { type: "count"; component: ComponentType; min: number }
  | { type: "lampLit" }
  | { type: "switchToggled" }
```

`lampLit` es verdadero si alguna lámpara tiene brillo mayor que 0.05. `switchToggled` lo registra el store cuando `toggleSwitch` ocurre con el tutorial activo; no es derivable del circuito. Se conserva como `boolean` dentro de `tutorial`.

El contenido de los pasos está en el documento de diseño. El runner no bloquea el lienzo: si el alumno se adelanta, los pasos cuya condición ya se cumple se saltan al pulsar «Seguir» o al evaluar.

## 14. Persistencia

El archivo del circuito se guarda en `localStorage` con la clave `circuito-electrico:v1`.

```ts
interface SaveFile {
  version: 1
  circuit: Circuit
  tutorialCompleted: boolean
  tutorialStep: number
}
```

El guardado automático espera 300 ms después del último cambio en el circuito o el tutorial y escribe solo si `dirty` es verdadero. Si `version` no es 1 o el JSON no tiene la forma esperada, se ignora y se empieza vacío; los errores de almacenamiento no detienen la aplicación. `seedIds` se llama al hidratar un archivo y al cargar un ejemplo.

Al cargar un ejemplo, `dirty` queda en `false`, así que no se escribe inmediatamente. El primer cambio posterior en el circuito o el tutorial lo habilita para guardarse. Cargar un ejemplo pide confirmación si el circuito actual tiene componentes.

La preferencia de ilustración se guarda aparte, en `circuito-electrico:symbol-set`, como `schematic` o `realistic` (sin JSON). Si falta, es inválida o el almacenamiento no está disponible, se usa `schematic`. No forma parte de `SaveFile`, del historial ni de `dirty`; se escribe al cambiar la preferencia.

El estado `burned` forma parte de `props` de la lámpara y del circuito guardado en la versión 1. Si falta en un circuito ya guardado, se interpreta como `false`.

## 15. Decisiones cerradas

**ADR-001. SPA estática.** No hay servidor. Cualquier tarea que agregue un fetch a una API propia está fuera de alcance.

**ADR-002. El dominio manda.** React Flow es una vista. Prohibido leer posiciones o conexiones desde `useNodes`/`useEdges` para simular.

**ADR-003. MNA resistivo, no SPICE.** No agregar dependencias de simulación.

**ADR-004. Cables resistivos.** Se usa una resistencia finita para que cada cable tenga corriente para animar. El valor inicial de 1 mΩ se ajustó en ADR-012. El cortocircuito se detecta por topología, antes de resolver, no por una corriente enorme.

**ADR-005. Español en la interfaz, inglés en el código.** Identificadores, archivos y commits en inglés. Strings visibles en español neutro de Latinoamérica, tuteo, sin voseo y sin «vosotros».

**ADR-006. Esquema, no protoboard.** Símbolos IEC simplificados, descritos en el documento de diseño. Resistencia como rectángulo, no como zigzag. Hay un set pictórico opcional, `realistic`, descrito en el diseño, sección 6. Dibuja el mismo componente como objeto de laboratorio. No cambia bornes, tamaños, rotación ni el modelo. El esquema sigue siendo el valor por defecto. No es una vista de protoboard.

**ADR-007. Sin modos de herramienta.** No hay estado `tool: "wire" | "delete" | "select"`. Esos modos confunden en secundaria y no están en el diseño.

**ADR-008. pnpm.** Toda instalación y todo script pasan por pnpm. No se usan npm, yarn ni bun.

**ADR-009. Catálogo, no clases.** Cada tipo de componente es un dato plano más una especificación sin estado. No se usan clases de componentes ni métodos de instancia que sellen la matriz. El rol eléctrico es el contrato entre el catálogo y el solver; `electricalOf()` es el único lugar que decide el comportamiento eléctrico por `component.type`.

**ADR-010. Preferencia de ilustración separada.** `schematic` o `realistic` se guarda fuera del circuito y del archivo `SaveFile`. No cambia el modelo eléctrico ni forma parte del historial.

**ADR-011. Atribución de React Flow visible.** El distintivo integrado permanece visible también en producción como apoyo al proyecto upstream. La licencia MIT no lo exige; el aviso legal de la dependencia se conserva además en `public/THIRD_PARTY_NOTICES.txt`.

**ADR-012. Resistencia de cables de 0.1 mΩ.** Reemplaza el valor de 1 mΩ de ADR-004. Mantiene una corriente medible en cada cable para animarla y reduce la caída artificial que hacía que los medidores mostraran valores alejados de los esperados en un circuito escolar.

**ADR-013. Una sobretensión quema la lámpara.** Si `spec.brightness` marca `overdriven`, la instancia pasa a estado `burned`, se comporta como una rama abierta y conserva ese estado en el historial y el guardado. No se modela el tiempo ni la temperatura.

## 16. Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Cables bezier o superpuestos que no parecen un circuito | Edge propio ortogonal, con offset si dos cables comparten zona. |
| Handles que no conectan entre sí | `ConnectionMode.Loose` fijado en este documento. |
| Centro vs esquina superior izquierda | Conversión única en el adaptador, con test. |
| Matriz singular mostrada como `NaN` | Cortocircuito topológico y captura de `SingularMatrixError`. |
| El tutorial se traba exigiendo un cableado exacto | Las condiciones piden «lámpara encendida» o «interruptor accionado», no una topología concreta. Serie y paralelo se enseñan con ejemplos cargados. |
| Se agregan funciones fuera del alcance | No objetivos de la sección 2. |
| El modelo de componentes se acopla a la presentación | ADR-009 y las reglas de capas. |

## 17. Calidad

- `vite.config.ts` exige 100 % de cobertura en statements, branches, functions y lines.
- `eslint-plugin-prettier/recommended` integra Prettier al lint.
- TypeScript usa `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` y `erasableSyntaxOnly`. Usar `import type` para imports de tipos y evitar enums, namespaces y parameter properties.
- No usar `any` ni `as` para silenciar errores de tipos del dominio; los type guards son válidos en el límite del JSON guardado.
- No dejar `console.log` en `src/`. Un error de persistencia puede usar `console.warn` una sola vez.
- Sin comentarios que narren el código. Sí comentarios donde el sello MNA o la conversión de coordenadas no se entienden solos.
