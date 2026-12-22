import { electricalOf, specOf } from "../catalog"
import type { Circuit, CircuitComponent, TerminalId } from "../model/types"
import type { Netlist, NetlistBranch } from "./types"

/** Resistance of a wire or closed switch, in ohms. */
export const R_WIRE = 0.0001

/** Key for the terminal → node map. */
export function terminalKey(componentId: string, terminalId: TerminalId): string {
  return `${componentId}:${terminalId}`
}

/** Component terminals, represented as keys in the terminal → node map. */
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
  // Junctions always declare terminals: `keys` is never empty.
  const first = keys[0]!
  for (let index = 1; index < keys.length; index += 1) {
    join(forest, first, keys[index]!)
  }
}

/** Reference: terminal `a` of the first component whose role is `voltage-source`. */
function referenceKeyOf(circuit: Circuit): string | undefined {
  for (const component of circuit.components) {
    if (electricalOf(component).kind === "voltage-source") {
      return terminalKey(component.id, "a")
    }
  }
  return undefined
}

export function buildNetlist(circuit: Circuit): Netlist {
  // 1. One union-find element per terminal.
  const forest: Forest = new Map()
  const order: string[] = []
  for (const component of circuit.components) {
    for (const key of terminalsOf(component)) {
      forest.set(key, key)
      order.push(key)
    }
  }

  // 2. Netlist column from 7.6: only a junction joins its terminals. Wires do
  //    not join nodes; they are R_WIRE branches.
  for (const component of circuit.components) {
    if (electricalOf(component).kind === "junction") {
      joinAll(forest, terminalsOf(component))
    }
  }

  // 3. Number nodes 0..N-1, with the reference at node 0.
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

  // 4. Branches, applying the Netlist column from 7.6 according to each role.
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
        // v8 ignore next 3 -- terminals on a non-junction component never share a node
        if (a !== b) {
          branches.push({ kind: "resistance", id: component.id, ohms: role.ohms, a, b })
        }
        break
      case "conductor":
        // v8 ignore next 3 -- terminals on a non-junction component never share a node
        if (a !== b) {
          branches.push({ kind: "resistance", id: component.id, ohms: R_WIRE, a, b })
        }
        break
      case "voltage-source":
        // v8 ignore next 11 -- battery terminals never share a node with the current construction
        if (a === b) {
          // A source whose terminals share a node is a short circuit:
          // do not silently omit it.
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
        // v8 ignore next 5 -- terminals on a non-junction component never share a node
        if (a !== b) {
          // 0 V source. The stamp treats `a` as positive so i flows from a to b.
          branches.push({ kind: "voltage-source", id: component.id, volts: 0, plus: a, minus: b })
        }
        break
      case "open":
      case "voltmeter":
        break
    }
  }

  // Each wire is an R_WIRE branch between its terminals, directed source → target.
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
  // Unweighted graph from 8.3: every wire, conductor, and junction.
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

  // A source connected to itself in this graph is a short circuit. A resistor
  // or an `open` role is not an edge and therefore breaks the path.
  return circuit.components.some((component) => {
    const role = electricalOf(component)
    return (
      role.kind === "voltage-source" &&
      rootOf(forest, terminalKey(component.id, "a")) ===
        rootOf(forest, terminalKey(component.id, "b"))
    )
  })
}
