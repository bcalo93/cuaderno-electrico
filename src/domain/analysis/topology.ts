import { electricalOf, specOf } from "../catalog"
import type { Circuit, TerminalId } from "../model/types"

/**
 * Grupo de ramas didácticas del grafo ideal (arquitectura 9, columna Análisis
 * de 7.6). Los cables no son ramas: solo unen los bornes que tocan.
 */
export interface TopologyGroup {
  /** Ids de las ramas del grupo, en orden de aparición en el circuito. */
  branchIds: string[]
  /** Ids de sus ramas de rol resistance: las lámparas y resistencias del grupo. */
  loadIds: string[]
}

export interface TopologyAnalysis {
  /** Cadenas de ramas unidas por supernodos de grado 2. */
  series: TopologyGroup[]
  /** Ramas que unen el mismo par de supernodos. */
  parallel: TopologyGroup[]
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

function terminalKey(componentId: string, terminalId: TerminalId): string {
  return `${componentId}:${terminalId}`
}

function addTo(groups: Map<string, Set<string>>, key: string, id: string): void {
  const members = groups.get(key)
  if (members === undefined) {
    groups.set(key, new Set([id]))
  } else {
    members.add(id)
  }
}

interface Branch {
  id: string
  /** Supernodos de los extremos `a` y `b`, ya con las uniones aplicadas. */
  ends: [string, string]
}

/**
 * Análisis didáctico con el grafo ideal de la sección 9: une los extremos de
 * cada cable y aplica la columna Análisis de 7.6. No reutiliza las ramas de
 * 1 mΩ del netlist: un cable no es una rama didáctica. No discrimina por
 * `component.type` para unir bornes ni para crear ramas.
 */
export function analyze(circuit: Circuit): TopologyAnalysis {
  // 1. Cada borne es un elemento. Se unen los bornes que la columna Análisis
  //    une: cables, roles conductor y roles junction.
  const forest: Forest = new Map()
  for (const component of circuit.components) {
    for (const terminalId of specOf(component).terminals) {
      const key = terminalKey(component.id, terminalId)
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
      joinAll(
        forest,
        specOf(component).terminals.map((terminalId) => terminalKey(component.id, terminalId))
      )
    }
  }

  // 2. Ramas didácticas: roles voltage-source, resistance y ammeter. Los roles
  //    open y voltmeter no son ramas (7.6).
  const branches: Branch[] = []
  const loads = new Set<string>()
  for (const component of circuit.components) {
    const role = electricalOf(component)
    if (role.kind !== "voltage-source" && role.kind !== "resistance" && role.kind !== "ammeter") {
      continue
    }
    const from = rootOf(forest, terminalKey(component.id, "a"))
    const to = rootOf(forest, terminalKey(component.id, "b"))
    if (from === to) {
      // Sus extremos cayeron en el mismo supernodo: no entra a los grupos.
      continue
    }
    branches.push({ id: component.id, ends: [from, to] })
    if (role.kind === "resistance") {
      loads.add(component.id)
    }
  }

  const groupOf = (members: Set<string>): TopologyGroup => {
    const branchIds = branches.filter((branch) => members.has(branch.id)).map((branch) => branch.id)
    return { branchIds, loadIds: branchIds.filter((id) => loads.has(id)) }
  }

  // 3. Serie: dos ramas que comparten un supernodo de grado 2. Un grupo es una
  //    cadena de esas relaciones.
  const incident = new Map<string, Set<string>>()
  for (const branch of branches) {
    for (const end of branch.ends) {
      addTo(incident, end, branch.id)
    }
  }
  const linked = new Map<string, Set<string>>()
  const link = (left: string, right: string): void => {
    addTo(linked, left, right)
    addTo(linked, right, left)
  }
  for (const at of incident.values()) {
    if (at.size !== 2) {
      continue
    }
    const [first, second] = [...at]
    // `at.size === 2` garantiza ambos elementos.
    link(first!, second!)
  }

  const series: TopologyGroup[] = []
  const seen = new Set<string>()
  for (const branch of branches) {
    if (seen.has(branch.id)) {
      continue
    }
    const members = new Set<string>()
    const pending = [branch.id]
    seen.add(branch.id)
    while (pending.length > 0) {
      // La condición del bucle garantiza que `pop()` devuelve un id.
      const current = pending.pop()!
      members.add(current)
      for (const neighbor of linked.get(current) ?? []) {
        if (!seen.has(neighbor)) {
          seen.add(neighbor)
          pending.push(neighbor)
        }
      }
    }
    if (members.size >= 2) {
      series.push(groupOf(members))
    }
  }

  // 4. Paralelo: dos o más ramas que unen el mismo par de supernodos.
  const byPair = new Map<string, Set<string>>()
  for (const branch of branches) {
    const [first, second] = branch.ends
    const key = first <= second ? `${first}|${second}` : `${second}|${first}`
    addTo(byPair, key, branch.id)
  }

  const parallel: TopologyGroup[] = []
  for (const members of byPair.values()) {
    if (members.size >= 2) {
      parallel.push(groupOf(members))
    }
  }

  return { series, parallel }
}
