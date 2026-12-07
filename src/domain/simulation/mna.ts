import { solveLinear } from "./linear"
import type { Netlist, NetlistBranch } from "./types"

/** Solución del sistema: voltajes por nodo y corriente del sello por rama fuente. */
export interface MnaSolution {
  /** Voltaje de cada nodo, indexado por el id del nodo. El nodo de referencia vale 0. */
  nodeVoltages: number[]
  /** Corriente del sello de cada rama fuente, por id de rama. */
  sourceCurrents: Record<string, number>
}

type SourceBranch = Extract<NetlistBranch, { kind: "voltage-source" }>

function isSource(branch: NetlistBranch): branch is SourceBranch {
  return branch.kind === "voltage-source"
}

/** Extremos de una rama como par de nodos. */
function endsOf(branch: NetlistBranch): [number, number] {
  return branch.kind === "resistance" ? [branch.a, branch.b] : [branch.plus, branch.minus]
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

function forestOf(netlist: Netlist, skipBranchId?: string): Forest {
  const forest: Forest = new Map()
  for (const branch of netlist.branches) {
    if (branch.id === skipBranchId) {
      continue
    }
    const [left, right] = endsOf(branch)
    join(forest, left, right)
  }
  return forest
}

/** Solución en cero, para los estados que no resuelven la matriz. */
export function zeroSolution(netlist: Netlist): MnaSolution {
  const sourceCurrents: Record<string, number> = {}
  for (const branch of netlist.branches) {
    if (isSource(branch)) {
      sourceCurrents[branch.id] = 0
    }
  }
  return { nodeVoltages: netlist.nodes.map(() => 0), sourceCurrents }
}

/**
 * Arma y resuelve la matriz MNA de la sección 8.4. Lanza `SingularMatrixError`
 * cuando el sistema no tiene solución única.
 */
export function solveMna(netlist: Netlist): MnaSolution {
  const nodeCount = netlist.nodes.length
  const sources = netlist.branches.filter(isSource)
  const unknownCount = nodeCount - 1 + sources.length
  if (unknownCount <= 0) {
    return zeroSolution(netlist)
  }

  // Incógnitas: V1..V(N-1), con el nodo 0 como referencia, y una corriente por
  // cada fuente en el orden de las ramas.
  const matrix: number[][] = Array.from({ length: unknownCount }, () =>
    new Array<number>(unknownCount).fill(0),
  )
  const vector = new Array<number>(unknownCount).fill(0)

  /** Estampa en la matriz; se omiten la fila y la columna del nodo 0. */
  const stamp = (row: number, column: number, value: number): void => {
    if (row < 0 || column < 0) {
      return
    }
    matrix[row]![column] = matrix[row]![column]! + value
  }

  for (const branch of netlist.branches) {
    if (branch.kind !== "resistance") {
      continue
    }
    const conductance = 1 / branch.ohms
    const p = branch.a - 1
    const q = branch.b - 1
    stamp(p, p, conductance)
    stamp(q, q, conductance)
    stamp(p, q, -conductance)
    stamp(q, p, -conductance)
  }

  sources.forEach((branch, index) => {
    const column = nodeCount - 1 + index
    const p = branch.plus - 1
    const q = branch.minus - 1
    // Sello de la fuente: su corriente entra al nodo positivo y sale del negativo.
    stamp(p, column, -1)
    stamp(q, column, 1)
    // Fila de restricción: V(plus) - V(minus) = E.
    stamp(column, p, 1)
    stamp(column, q, -1)
    vector[column] = branch.volts
  })

  const solved = solveLinear(matrix, vector)
  const nodeVoltages = netlist.nodes.map((node) => (node === 0 ? 0 : solved[node - 1]!))
  const sourceCurrents: Record<string, number> = {}
  sources.forEach((branch, index) => {
    sourceCurrents[branch.id] = solved[nodeCount - 1 + index]!
  })
  return { nodeVoltages, sourceCurrents }
}

/**
 * ¿Hay camino conductivo entre los bornes de la fuente `branchId`? El camino se
 * arma con todas las ramas menos la de la propia fuente (8.5).
 */
export function hasConductivePath(netlist: Netlist, branchId: string): boolean {
  const target = netlist.branches.find(
    (branch): branch is SourceBranch => isSource(branch) && branch.id === branchId,
  )
  if (target === undefined) {
    return false
  }
  const forest = forestOf(netlist, branchId)
  return rootOf(forest, target.plus) === rootOf(forest, target.minus)
}

/**
 * Nodos conectados a la referencia por cualquier rama. Un nodo que no llega a
 * la referencia no tiene lectura (8.6).
 */
export function groundedNodes(netlist: Netlist): Set<number> {
  const forest = forestOf(netlist)
  const reference = rootOf(forest, 0)
  return new Set(netlist.nodes.filter((node) => rootOf(forest, node) === reference))
}
