import type { Circuit, CircuitComponent } from "../model/types"
import type { SimulationResult } from "../simulation/simulate"
import { formatValue } from "./format"
import type { TopologyAnalysis, TopologyGroup } from "./topology"

export interface Explanation {
  title: string
  body: string
  kind: "empty" | "open" | "short" | "series" | "parallel" | "mixed" | "simple"
}

/** Título fijo del panel (diseño 13). */
const TITLE = "Qué está pasando"

/** Cuerpos del diseño 13, copiados al pie de la letra. */
const EMPTY_BODY =
  "Cuando armes un circuito, aquí vas a ver si está en serie, en paralelo o abierto."
const NO_SOURCE_BODY = "Agrega una pila. Sin ella no hay quien empuje la corriente."
// `short` usa el mismo texto del banner (arquitectura 8.3).
const SHORT_BODY =
  "Cortocircuito: la pila está unida por cables sin nada que limite la corriente. Agrega una lámpara o una resistencia en el camino."
const OPEN_BODY =
  "El circuito está abierto: la corriente no tiene un camino de vuelta. Une los bornes que faltan. Un interruptor abierto también corta el camino."

type Word = "lámparas" | "resistencias" | "componentes"

/**
 * Explicación del panel «Qué está pasando» con la prioridad de la arquitectura 9
 * y los cuerpos del diseño 13. Los huecos de palabra y de número se rellenan
 * partiendo la frase en el mismo orden del diseño, sin reescribirla.
 */
export function explain(
  circuit: Circuit,
  result: SimulationResult,
  analysis: TopologyAnalysis,
): Explanation {
  if (result.status === "empty") {
    return { title: TITLE, body: EMPTY_BODY, kind: "empty" }
  }
  if (result.status === "no-source") {
    // La unión de kinds de la arquitectura 9 no incluye «no-source»: el cuerpo
    // es el del diseño y el kind más cercano es «empty».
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

  // Prioridad 3 y 4: grupo en serie o en paralelo con al menos dos lámparas o
  // resistencias. Si se dan los dos, mixed.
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
    body:
      "Circuito cerrado. La corriente sale del borne positivo de la pila y vuelve al negativo." +
      ` La pila entrega ${current}.`,
  }
}

/**
 * `{I}` y `{V}` del diseño 13: la corriente y el voltaje de la primera pila, en
 * valor absoluto. Buscar la pila sí mira el tipo: es el «¿hay una pila?» que la
 * arquitectura 7.6 permite, no decide ramas ni sella nada.
 */
function batteryNumber(
  circuit: Circuit,
  result: SimulationResult,
  which: "current" | "voltage",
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
 * Palabra del cuerpo según el diseño 13: «lámparas» si el grupo solo tiene
 * lámparas, «resistencias» si solo resistencias y «componentes» si mezcla las
 * dos. Elegir la palabra sí mira el tipo.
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
