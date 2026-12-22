import type { Circuit, CircuitComponent } from "../model/types"
import type { CurrentConvention } from "../simulation/convention"
import type { SimulationResult } from "../simulation/simulate"
import { formatValue } from "./format"
import type { TopologyAnalysis, TopologyGroup } from "./topology"

export interface Explanation {
  title: string
  body: string
  kind: "empty" | "open" | "short" | "series" | "parallel" | "mixed" | "simple"
}

/** Fixed panel title (design section 13). */
const TITLE = "Qué está pasando"

/** Body copy from design section 13, reproduced verbatim. */
const EMPTY_BODY =
  "Cuando armes un circuito, aquí vas a ver si está en serie, en paralelo o abierto."
const NO_SOURCE_BODY = "Agrega una pila. Sin ella no hay quien empuje la corriente."
// `short` uses the same text as the banner (architecture section 8.3).
const SHORT_BODY =
  "Cortocircuito: la pila está unida por cables sin nada que limite la corriente. Agrega una lámpara o una resistencia en el camino."
const OPEN_BODY =
  "El circuito está abierto: la corriente no tiene un camino de vuelta. Une los bornes que faltan. Un interruptor abierto también corta el camino."

/** Direction sentence of the `simple` body, per current model (design section 13). */
const SIMPLE_DIRECTION: Record<CurrentConvention, string> = {
  conventional: "La corriente sale del borne positivo de la pila y vuelve al negativo.",
  real: "Los electrones salen del borne negativo de la pila y vuelven al positivo.",
}

type Word = "lámparas" | "resistencias" | "componentes"

/**
 * Explanation for the «Qué está pasando» panel, using the priority from
 * architecture section 9 and the body copy from design section 13. Fill the
 * word and number placeholders by splitting the sentence in design order;
 * do not rewrite it. The `convention` chooses the direction sentence of the
 * `simple` body, the only one that names a direction.
 */
export function explain(
  circuit: Circuit,
  result: SimulationResult,
  analysis: TopologyAnalysis,
  convention: CurrentConvention
): Explanation {
  if (result.status === "empty") {
    return { title: TITLE, body: EMPTY_BODY, kind: "empty" }
  }
  if (result.status === "no-source") {
    // The architecture section 9 kind union does not include «no-source»:
    // use the design copy and the closest kind, «empty».
    return { title: TITLE, body: NO_SOURCE_BODY, kind: "empty" }
  }
  if (result.status === "short") {
    return { title: TITLE, body: SHORT_BODY, kind: "short" }
  }
  if (result.status === "open") {
    return { title: TITLE, body: OPEN_BODY, kind: "open" }
  }

  const components = new Map(circuit.components.map((component) => [component.id, component]))
  const current = formatValue(batteryNumber(circuit, result, "current"), "A")
  const voltage = formatValue(batteryNumber(circuit, result, "voltage"), "V")

  // Priorities 3 and 4: a series or parallel group with at least two lamps or
  // resistors. If both exist, use mixed.
  const series = analysis.series.find((group) => group.loadIds.length >= 2)
  const parallel = analysis.parallel.find((group) => group.loadIds.length >= 2)

  if (series !== undefined && parallel !== undefined) {
    return {
      title: TITLE,
      kind: "mixed",
      body:
        `Hay ${wordOf(series, components)} en serie y ${wordOf(parallel, components)} en paralelo.` +
        " En el tramo en serie la corriente es la misma. En el tramo en paralelo el voltaje es el mismo.",
    }
  }
  if (series !== undefined) {
    return {
      title: TITLE,
      kind: "series",
      body:
        `Estas ${wordOf(series, components)} están en serie: es el mismo camino,` +
        ` así que las recorre la misma corriente (${current}).` +
        " El voltaje de la pila se reparte entre ellas, y por eso brillan menos que solas.",
    }
  }
  if (parallel !== undefined) {
    return {
      title: TITLE,
      kind: "parallel",
      body:
        `Estas ${wordOf(parallel, components)} están en paralelo: cada una tiene su propio camino` +
        ` y recibe el mismo voltaje (${voltage}).` +
        ` La pila entrega la suma de las corrientes (${current}).`,
    }
  }
  return {
    title: TITLE,
    kind: "simple",
    body: `Circuito cerrado. ${SIMPLE_DIRECTION[convention]} La pila entrega ${current}.`,
  }
}

/**
 * `{I}` and `{V}` from design section 13: the absolute current and voltage of
 * the first battery. Looking for a battery does check its type: this is the
 * "is there a battery?" check allowed by architecture section 7.6; it does not
 * determine branches or stamp anything.
 */
function batteryNumber(
  circuit: Circuit,
  result: SimulationResult,
  which: "current" | "voltage"
): number | null {
  const battery = circuit.components.find((component) => component.type === "battery")
  if (battery === undefined) {
    return null
  }
  const reading = result.branches.find((branch) => branch.componentId === battery.id)
  if (reading === undefined) {
    return null
  }
  return Math.abs(which === "current" ? reading.current : reading.voltage)
}

/**
 * Body wording from design section 13: «lámparas» if the group contains only
 * lamps, «resistencias» if it contains only resistors, and «componentes» if it
 * mixes the two. Choosing the word does check component types.
 */
function wordOf(group: TopologyGroup, components: Map<string, CircuitComponent>): Word {
  let lamps = 0
  let resistors = 0
  for (const id of group.loadIds) {
    const component = components.get(id)
    if (component === undefined) {
      continue
    }
    if (component.type === "lamp") {
      lamps += 1
    } else if (component.type === "resistor") {
      resistors += 1
    }
  }
  if (lamps > 0 && resistors > 0) {
    return "componentes"
  }
  if (lamps > 0) {
    return "lámparas"
  }
  if (resistors > 0) {
    return "resistencias"
  }
  return "componentes"
}
