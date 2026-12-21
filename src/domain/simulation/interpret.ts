import { electricalOf, specOf } from "../catalog"
import { connect } from "../model/circuit"
import type { Circuit } from "../model/types"
import { groundedNodes, hasConductivePath, type MnaSolution } from "./mna"
import { buildNetlist, isShorted, terminalKey } from "./netlist"
import type { Netlist, NetlistBranch } from "./types"

export type SimulationStatus = "ok" | "open" | "short" | "empty" | "no-source"

export interface BranchReading {
  componentId: string
  /** Corriente de a hacia b. Positiva sale de a. */
  current: number
  /** Voltaje de a menos voltaje de b. */
  voltage: number
  power: number
}

export interface SimulationResult {
  status: SimulationStatus
  nodeVoltages: Record<string, number>
  branches: BranchReading[]
  /** Corriente de source hacia target. Positiva en ese sentido. */
  wireCurrents: Record<string, number>
  lamps: Record<string, { brightness: number; overdriven: boolean; burned: boolean }>
  meters: Record<string, { kind: "ammeter" | "voltmeter"; value: number | null }>
  message: string | null
}

/** Mensajes fijos del banner (arquitectura 8.3, 8.5 y 8.8). */
const SHORT_MESSAGE =
  "Cortocircuito: la pila está unida por cables sin nada que limite la corriente. Agrega una lámpara o una resistencia en el camino."
const OPEN_MESSAGE =
  "El circuito está abierto. La corriente solo circula si hay un camino cerrado entre los dos bornes de la pila."
const AMMETER_WARNING =
  "El amperímetro va en serie. En paralelo se comporta como un cable y puede cortocircuitar."
const VOLTMETER_WARNING = "El voltímetro va en paralelo. En serie no deja pasar la corriente."

/**
 * Traduce la solución del sistema en las lecturas del aula y el mensaje del
 * banner. `openCircuit` indica que el estado pide el mensaje de circuito
 * abierto: el estado `open`, nunca un `ok` en cero (8.5).
 */
export function interpret(
  circuit: Circuit,
  netlist: Netlist,
  status: SimulationStatus,
  solution: MnaSolution,
  openCircuit: boolean
): SimulationResult {
  const branches = netlist.branches.map((branch) => readingOf(netlist, branch, solution))
  const currentByBranch = new Map(branches.map((branch) => [branch.componentId, branch.current]))

  const nodeVoltages: Record<string, number> = {}
  for (const node of netlist.nodes) {
    nodeVoltages[String(node)] = solution.nodeVoltages[node] ?? 0
  }

  const wireCurrents: Record<string, number> = {}
  for (const wire of circuit.wires) {
    wireCurrents[wire.id] = currentByBranch.get(wire.id) ?? 0
  }

  return {
    status,
    nodeVoltages,
    branches,
    wireCurrents,
    lamps: lampsOf(circuit, currentByBranch),
    meters: metersOf(circuit, netlist, solution, currentByBranch),
    message: messageOf(circuit, netlist, status, openCircuit),
  }
}

/** Lectura de una rama, según las reglas de la sección 8.6. */
function readingOf(netlist: Netlist, branch: NetlistBranch, solution: MnaSolution): BranchReading {
  const voltageOf = (node: number): number => solution.nodeVoltages[node] ?? 0
  if (branch.kind === "resistance") {
    const voltage = voltageOf(branch.a) - voltageOf(branch.b)
    const current = voltage / branch.ohms
    // I² · R es la potencia de una lámpara (8.6) y la de cualquier resistencia.
    return { componentId: branch.id, current, voltage, power: current * current * branch.ohms }
  }

  const aNode = netlist.nodeByTerminal[terminalKey(branch.id, "a")] ?? -1
  const bNode = netlist.nodeByTerminal[terminalKey(branch.id, "b")] ?? -1
  // El sello inyecta su corriente en el nodo positivo (8.4). La lectura es la
  // corriente de a hacia b: coincide con el sello cuando el negativo es el borne a.
  const sealCurrent = solution.sourceCurrents[branch.id] ?? 0
  const current = aNode === branch.minus ? sealCurrent : -sealCurrent
  const voltage = voltageOf(aNode) - voltageOf(bNode)
  return { componentId: branch.id, current, voltage, power: voltage * current }
}

/** Brillo de cada lámpara desde `spec.brightness`; si el spec no lo define, no hay. */
function lampsOf(
  circuit: Circuit,
  currentByBranch: Map<string, number>
): SimulationResult["lamps"] {
  const lamps: SimulationResult["lamps"] = {}
  for (const component of circuit.components) {
    const spec = specOf(component)
    if (spec.brightness === undefined) {
      continue
    }
    lamps[component.id] = {
      ...spec.brightness(component.props, currentByBranch.get(component.id) ?? 0),
      burned: component.type === "lamp" && component.props.burned === true,
    }
  }
  return lamps
}

function metersOf(
  circuit: Circuit,
  netlist: Netlist,
  solution: MnaSolution,
  currentByBranch: Map<string, number>
): SimulationResult["meters"] {
  const meters: SimulationResult["meters"] = {}
  const grounded = groundedNodes(netlist)
  for (const component of circuit.components) {
    const role = electricalOf(component)
    if (role.kind !== "ammeter" && role.kind !== "voltmeter") {
      continue
    }
    if (role.kind === "ammeter") {
      // Su incógnita del sello es la lectura (8.6).
      meters[component.id] = { kind: "ammeter", value: currentByBranch.get(component.id) ?? null }
      continue
    }
    const aNode = netlist.nodeByTerminal[terminalKey(component.id, "a")]
    const bNode = netlist.nodeByTerminal[terminalKey(component.id, "b")]
    // Sin camino a la referencia no hay lectura: la UI muestra «—» (8.6).
    let value: number | null = null
    if (aNode !== undefined && bNode !== undefined && grounded.has(aNode) && grounded.has(bNode)) {
      value = (solution.nodeVoltages[aNode] ?? 0) - (solution.nodeVoltages[bNode] ?? 0)
    }
    meters[component.id] = { kind: "voltmeter", value }
  }
  return meters
}

/**
 * Mensaje del banner con la prioridad del diseño 11: cortocircuito, advertencia
 * de medidor y recién después circuito abierto.
 */
function messageOf(
  circuit: Circuit,
  netlist: Netlist,
  status: SimulationStatus,
  openCircuit: boolean
): string | null {
  if (status === "short") {
    return SHORT_MESSAGE
  }
  const warning = meterWarningOf(circuit, netlist, status)
  if (warning !== null) {
    return warning
  }
  return openCircuit ? OPEN_MESSAGE : null
}

/** Advertencia de medidor de la sección 8.8, si alguna aplica. */
function meterWarningOf(
  circuit: Circuit,
  netlist: Netlist,
  status: SimulationStatus
): string | null {
  for (const component of circuit.components) {
    if (
      electricalOf(component).kind === "ammeter" &&
      shuntsAnotherBranch(circuit, netlist, component.id)
    ) {
      return AMMETER_WARNING
    }
  }
  if (status === "open") {
    for (const component of circuit.components) {
      if (
        electricalOf(component).kind === "voltmeter" &&
        wouldCloseCircuit(circuit, component.id)
      ) {
        return VOLTMETER_WARNING
      }
    }
  }
  return null
}

type Forest = Map<number, number>

function rootOf(forest: Forest, node: number): number {
  const parent = forest.get(node)
  if (parent === undefined || parent === node) {
    return node
  }
  const top = rootOf(forest, parent)
  forest.set(node, top)
  return top
}

function join(forest: Forest, left: number, right: number): void {
  const leftRoot = rootOf(forest, left)
  const rightRoot = rootOf(forest, right)
  if (leftRoot !== rightRoot) {
    forest.set(rightRoot, leftRoot)
  }
}

/** Par de raíces de dos nodos, en orden estable para comparar pares. */
function pairOf(forest: Forest, left: number, right: number): [number, number] {
  const first = rootOf(forest, left)
  const second = rootOf(forest, right)
  return first <= second ? [first, second] : [second, first]
}

/**
 * Un amperímetro queda en paralelo con otra rama cuando sus nodos coinciden con
 * los de esa rama. Cables e interruptores cerrados unen nodos: son la misma
 * conexión ideal (8.8).
 */
function shuntsAnotherBranch(circuit: Circuit, netlist: Netlist, componentId: string): boolean {
  const aNode = netlist.nodeByTerminal[terminalKey(componentId, "a")]
  const bNode = netlist.nodeByTerminal[terminalKey(componentId, "b")]
  if (aNode === undefined || bNode === undefined) {
    return false
  }

  const wireIds = new Set(circuit.wires.map((wire) => wire.id))
  const conductorIds = new Set(
    circuit.components
      .filter((component) => electricalOf(component).kind === "conductor")
      .map((component) => component.id)
  )
  const forest: Forest = new Map()
  for (const branch of netlist.branches) {
    if (!wireIds.has(branch.id) && !conductorIds.has(branch.id)) {
      continue
    }
    // v8 ignore next 2 -- el filtro solo deja cables y conductores, que siempre son ramas de resistencia
    const left = branch.kind === "resistance" ? branch.a : branch.plus
    const right = branch.kind === "resistance" ? branch.b : branch.minus
    join(forest, left, right)
  }

  const pair: [number, number] = pairOf(forest, aNode, bNode)
  return netlist.branches.some((branch) => {
    if (branch.id === componentId) {
      return false
    }
    const left = branch.kind === "resistance" ? branch.a : branch.plus
    const right = branch.kind === "resistance" ? branch.b : branch.minus
    const other = pairOf(forest, left, right)
    return other[0] === pair[0] && other[1] === pair[1]
  })
}

/**
 * Voltímetro en el único camino de la fuente: si se lo tratara como un cable,
 * el estado pasaría a `ok` (8.8).
 */
function wouldCloseCircuit(circuit: Circuit, componentId: string): boolean {
  const closed = connect(
    circuit,
    { componentId, terminalId: "a" },
    { componentId, terminalId: "b" }
  )
  // Con la sonda como cable el estado no sería ok si quedara en corto.
  if (isShorted(closed)) {
    return false
  }
  const netlist = buildNetlist(closed)
  const batteries = circuit.components.filter(
    (component) => electricalOf(component).kind === "voltage-source"
  )
  return (
    batteries.length > 0 &&
    netlist.shortedSources.length === 0 &&
    batteries.every((battery) => hasConductivePath(netlist, battery.id))
  )
}
