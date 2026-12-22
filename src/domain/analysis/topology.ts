import { electricalOf, specOf } from "../catalog"
import type { Circuit, TerminalId } from "../model/types"

/**
 * Group of pedagogical branches in the ideal graph (architecture section 9,
 * Analysis column in 7.6). Wires are not branches: they only join the terminals
 * they connect.
 */
export interface TopologyGroup {
  /** Branch IDs in the group, in circuit appearance order. */
  branchIds: string[]
  /** IDs of its resistance-role branches: the group's lamps and resistors. */
  loadIds: string[]
}

export interface TopologyAnalysis {
  /** Branch chains joined by degree-2 supernodes. */
  series: TopologyGroup[]
  /** Branches that connect the same pair of supernodes. */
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
  // Junctions always declare terminals: `keys` is never empty.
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
  /** Supernodes at endpoints `a` and `b`, after applying junctions. */
  ends: [string, string]
}

/**
 * Pedagogical analysis using the ideal graph from section 9: join the endpoints
 * of each wire and apply the Analysis column from 7.6. Do not reuse the 1 mΩ
 * netlist branches; a wire is not a pedagogical branch. Do not discriminate by
 * `component.type` to join terminals or create branches.
 */
export function analyze(circuit: Circuit): TopologyAnalysis {
  // 1. Each terminal is an element. Join terminals that the Analysis column
  //    joins: wires, conductor roles, and junction roles.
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

  // 2. Pedagogical branches: voltage-source, resistance, and ammeter roles.
  //    The open and voltmeter roles are not branches (7.6).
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
      // Both endpoints landed in the same supernode: omit this branch from groups.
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

  // 3. Series: two branches share a degree-2 supernode. A group is a chain of
  //    these relationships.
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
    // `at.size === 2` guarantees both elements exist.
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
      // The loop condition guarantees that `pop()` returns an ID.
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

  // 4. Parallel: two or more branches connect the same pair of supernodes.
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
