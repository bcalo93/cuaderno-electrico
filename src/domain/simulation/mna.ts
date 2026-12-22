import { solveLinear } from "./linear"
import type { Netlist, NetlistBranch } from "./types"

/** System solution: voltage per node and stamped current per source branch. */
export interface MnaSolution {
  /** Voltage at each node, indexed by node ID. The reference node is 0. */
  nodeVoltages: number[]
  /** Stamped current for each source branch, keyed by branch ID. */
  sourceCurrents: Record<string, number>
}

type SourceBranch = Extract<NetlistBranch, { kind: "voltage-source" }>

function isSource(branch: NetlistBranch): branch is SourceBranch {
  return branch.kind === "voltage-source"
}

/** Branch endpoints as a pair of nodes. */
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

/** Zero-valued solution for states that do not solve the matrix. */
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
 * Local reference node for each set of nodes isolated from the main reference:
 * use the node with the smallest ID. Fixing its voltage at 0 grounds the set
 * before stamping, so a disconnected component does not make the rest of the
 * circuit's system singular (8.5).
 */
function localGroundsOf(netlist: Netlist): Set<number> {
  const forest = forestOf(netlist)
  const referenceRoot = rootOf(forest, 0)
  const groundOfRoot = new Map<number, number>()
  for (const node of netlist.nodes) {
    const root = rootOf(forest, node)
    if (root === referenceRoot) {
      continue
    }
    const ground = groundOfRoot.get(root)
    if (ground === undefined || node < ground) {
      groundOfRoot.set(root, node)
    }
  }
  return new Set(groundOfRoot.values())
}

/**
 * Builds and solves the MNA matrix from section 8.4. Throws `SingularMatrixError`
 * when the system has no unique solution.
 */
export function solveMna(netlist: Netlist): MnaSolution {
  const sources = netlist.branches.filter(isSource)
  // Unknowns: voltages for nodes that are not references (node 0 and one node
  // per isolated set have voltage 0), followed by one current per source in
  // branch order.
  const localGrounds = localGroundsOf(netlist)
  const columnOfNode = new Map<number, number>()
  for (const node of netlist.nodes) {
    if (node !== 0 && !localGrounds.has(node)) {
      columnOfNode.set(node, columnOfNode.size)
    }
  }
  const nodeUnknowns = columnOfNode.size
  const unknownCount = nodeUnknowns + sources.length
  if (unknownCount <= 0) {
    return zeroSolution(netlist)
  }

  const matrix: number[][] = Array.from({ length: unknownCount }, () =>
    new Array<number>(unknownCount).fill(0)
  )
  const vector = new Array<number>(unknownCount).fill(0)

  /** Stamps the matrix; callers have already omitted reference nodes. */
  const stamp = (row: number, column: number, value: number): void => {
    matrix[row]![column] = matrix[row]![column]! + value
  }

  for (const branch of netlist.branches) {
    if (branch.kind !== "resistance") {
      continue
    }
    const conductance = 1 / branch.ohms
    const p = columnOfNode.get(branch.a)
    const q = columnOfNode.get(branch.b)
    if (p !== undefined) {
      stamp(p, p, conductance)
    }
    if (q !== undefined) {
      stamp(q, q, conductance)
    }
    if (p !== undefined && q !== undefined) {
      stamp(p, q, -conductance)
      stamp(q, p, -conductance)
    }
  }

  sources.forEach((branch, index) => {
    const column = nodeUnknowns + index
    const p = columnOfNode.get(branch.plus)
    const q = columnOfNode.get(branch.minus)
    // Source stamp: its current enters the positive node and leaves the negative one.
    if (p !== undefined) {
      stamp(p, column, -1)
    }
    if (q !== undefined) {
      stamp(q, column, 1)
    }
    // Constraint row: V(plus) - V(minus) = E.
    if (p !== undefined) {
      stamp(column, p, 1)
    }
    if (q !== undefined) {
      stamp(column, q, -1)
    }
    vector[column] = branch.volts
  })

  const solved = solveLinear(matrix, vector)
  const nodeVoltages = netlist.nodes.map((node) => {
    const column = columnOfNode.get(node)
    return column === undefined ? 0 : solved[column]!
  })
  const sourceCurrents: Record<string, number> = {}
  sources.forEach((branch, index) => {
    sourceCurrents[branch.id] = solved[nodeUnknowns + index]!
  })
  return { nodeVoltages, sourceCurrents }
}

/**
 * Is there a conductive path between the terminals of source `branchId`?
 * Build the path from every branch except the source itself (8.5).
 */
export function hasConductivePath(netlist: Netlist, branchId: string): boolean {
  const target = netlist.branches.find(
    (branch): branch is SourceBranch => isSource(branch) && branch.id === branchId
  )
  if (target === undefined) {
    return false
  }
  const forest = forestOf(netlist, branchId)
  return rootOf(forest, target.plus) === rootOf(forest, target.minus)
}

/**
 * Nodes connected to the reference through any branch. A node that cannot
 * reach the reference has no reading (8.6).
 */
export function groundedNodes(netlist: Netlist): Set<number> {
  const forest = forestOf(netlist)
  const reference = rootOf(forest, 0)
  return new Set(netlist.nodes.filter((node) => rootOf(forest, node) === reference))
}
