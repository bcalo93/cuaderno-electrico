import { electricalOf, specOf } from "../catalog"
import type { Circuit, CircuitComponent, TerminalId } from "../model/types"
import type { Netlist, NetlistBranch } from "./types"

/** Resistencia de un cable o de un interruptor cerrado, en ohmios. */
export const R_WIRE = 0.0001

/** Clave del mapa borne → nodo. */
export function terminalKey(componentId: string, terminalId: TerminalId): string {
  return `${componentId}:${terminalId}`
}

/** Bornes de un componente, como claves del mapa borne → nodo. */
function terminalsOf(component: CircuitComponent): string[] {
  return specOf(component).terminals.map((terminalId) => terminalKey(component.id, terminalId))
}

type Forest = Map<string, string>

function rootOf(forest: Forest, key: string): string {
  const parent = forest.get(key)
  if (parent === undefined || parent === key) {
    return key
  }
  const top = rootOf(forest, parent)
  forest.set(key, top)
  return top
}

function join(forest: Forest, left: string, right: string): void {
  const leftRoot = rootOf(forest, left)
  const rightRoot = rootOf(forest, right)
  if (leftRoot !== rightRoot) {
    forest.set(rightRoot, leftRoot)
  }
}

function joinAll(forest: Forest, keys: string[]): void {
  // Las uniones siempre declaran bornes: `keys` no llega vacío.
  const first = keys[0]!
  for (let index = 1; index < keys.length; index += 1) {
    join(forest, first, keys[index]!)
  }
}

/** Referencia: borne `a` del primer componente cuyo rol es `voltage-source`. */
function referenceKeyOf(circuit: Circuit): string | undefined {
  for (const component of circuit.components) {
    if (electricalOf(component).kind === "voltage-source") {
      return terminalKey(component.id, "a")
    }
  }
  return undefined
}

export function buildNetlist(circuit: Circuit): Netlist {
  // 1. Un elemento de union-find por borne.
  const forest: Forest = new Map()
  const order: string[] = []
  for (const component of circuit.components) {
    for (const key of terminalsOf(component)) {
      forest.set(key, key)
      order.push(key)
    }
  }

  // 2. Columna Netlist de 7.6: solo la unión une sus bornes. Los cables no
  //    unen nodos: son ramas de R_WIRE.
  for (const component of circuit.components) {
    if (electricalOf(component).kind === "junction") {
      joinAll(forest, terminalsOf(component))
    }
  }

  // 3. Numerar nodos 0..N-1 con la referencia en el nodo 0.
  const reference = referenceKeyOf(circuit) ?? order[0]
  const nodeOfRoot = new Map<string, number>()
  let nextNode = 0
  if (reference !== undefined) {
    nodeOfRoot.set(rootOf(forest, reference), nextNode)
    nextNode += 1
  }
  for (const key of order) {
    const root = rootOf(forest, key)
    if (!nodeOfRoot.has(root)) {
      nodeOfRoot.set(root, nextNode)
      nextNode += 1
    }
  }

  const nodeOf = (key: string): number => {
    const node = nodeOfRoot.get(rootOf(forest, key))
    if (node === undefined) {
      throw new Error(`borne sin nodo: ${key}`)
    }
    return node
  }

  const nodeByTerminal: Record<string, number> = {}
  for (const key of order) {
    nodeByTerminal[key] = nodeOf(key)
  }

  // 4. Ramas, aplicando la columna Netlist de 7.6 según el rol.
  const branches: NetlistBranch[] = []
  const shortedSources: string[] = []
  for (const component of circuit.components) {
    const role = electricalOf(component)
    if (role.kind === "junction") {
      continue
    }
    const a = nodeOf(terminalKey(component.id, "a"))
    const b = nodeOf(terminalKey(component.id, "b"))
    switch (role.kind) {
      case "resistance":
        // v8 ignore next 3 -- los bornes de un componente no unión nunca comparten nodo
        if (a !== b) {
          branches.push({ kind: "resistance", id: component.id, ohms: role.ohms, a, b })
        }
        break
      case "conductor":
        // v8 ignore next 3 -- los bornes de un componente no unión nunca comparten nodo
        if (a !== b) {
          branches.push({ kind: "resistance", id: component.id, ohms: R_WIRE, a, b })
        }
        break
      case "voltage-source":
        // v8 ignore next 11 -- los bornes de una pila nunca comparten nodo con la construcción actual
        if (a === b) {
          // Una fuente con sus bornes en el mismo nodo es cortocircuito:
          // no se omite en silencio.
          shortedSources.push(component.id)
        } else {
          branches.push({
            kind: "voltage-source",
            id: component.id,
            volts: role.voltage,
            plus: b,
            minus: a,
          })
        }
        break
      case "ammeter":
        // v8 ignore next 5 -- los bornes de un componente no unión nunca comparten nodo
        if (a !== b) {
          // Fuente de 0 V. El sello trata `a` como positivo para que i vaya de a hacia b.
          branches.push({ kind: "voltage-source", id: component.id, volts: 0, plus: a, minus: b })
        }
        break
      case "open":
      case "voltmeter":
        break
    }
  }

  // Cada cable es una rama de R_WIRE entre sus bornes, en sentido source → target.
  for (const wire of circuit.wires) {
    const a = nodeOf(terminalKey(wire.source.componentId, wire.source.terminalId))
    const b = nodeOf(terminalKey(wire.target.componentId, wire.target.terminalId))
    if (a !== b) {
      branches.push({ kind: "resistance", id: wire.id, ohms: R_WIRE, a, b })
    }
  }

  return {
    nodes: Array.from({ length: nextNode }, (_value, index) => index),
    nodeByTerminal,
    branches,
    shortedSources,
  }
}

export function isShorted(circuit: Circuit): boolean {
  // Grafo no ponderado de 8.3: cada cable, cada conductor y cada unión.
  const forest: Forest = new Map()
  for (const component of circuit.components) {
    for (const key of terminalsOf(component)) {
      forest.set(key, key)
    }
  }
  for (const wire of circuit.wires) {
    join(
      forest,
      terminalKey(wire.source.componentId, wire.source.terminalId),
      terminalKey(wire.target.componentId, wire.target.terminalId)
    )
  }
  for (const component of circuit.components) {
    const role = electricalOf(component)
    if (role.kind === "conductor") {
      join(forest, terminalKey(component.id, "a"), terminalKey(component.id, "b"))
    } else if (role.kind === "junction") {
      joinAll(forest, terminalsOf(component))
    }
  }

  // Una fuente unida a sí misma en ese grafo es cortocircuito. Una resistencia
  // o un rol `open` en el camino no son arista y lo evitan.
  return circuit.components.some((component) => {
    const role = electricalOf(component)
    return (
      role.kind === "voltage-source" &&
      rootOf(forest, terminalKey(component.id, "a")) ===
        rootOf(forest, terminalKey(component.id, "b"))
    )
  })
}
