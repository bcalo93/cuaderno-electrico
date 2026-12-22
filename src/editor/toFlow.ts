import type { Edge, Node } from "@xyflow/react"

import { getSpec } from "@/domain/catalog"
import type { Point } from "@/domain/model/geometry"
import type { Circuit, CircuitComponent, TerminalId, Wire } from "@/domain/model/types"
import type { Selection } from "@/store/circuitStore"

export interface ComponentNodeData extends Record<string, unknown> {
  component: CircuitComponent
  /** Wires touching each terminal (design section 6: fill the terminal at two or more). */
  wiresPerTerminal: Partial<Record<TerminalId, number>>
  /** Wires touching the component; the junction uses this for its disk. */
  wireCount: number
}

export type ComponentFlowNode = Node<ComponentNodeData, "component">

export interface WireEdgeData extends Record<string, unknown> {
  /** Stroke offset to separate two wires for the same pair (design section 7). */
  offset: Point
}

export type WireFlowEdge = Edge<WireEdgeData, "wire">

export interface FlowElements {
  nodes: ComponentFlowNode[]
  edges: WireFlowEdge[]
}

/** Offset between two wires connecting the same pair of components (design section 7). */
const PARALLEL_OFFSET = 36

/**
 * Domain → React Flow adapter (architecture section 11). The domain stores the
 * component center; React Flow positions nodes by their top-left corner, so
 * each node is placed at the center minus half its box (architecture section 7.3).
 */
export function toFlow(circuit: Circuit, selection: Selection | null = null): FlowElements {
  const offsets = wireOffsets(circuit.wires, circuit.components)
  return {
    nodes: circuit.components.map((component) => toNode(component, circuit.wires, selection)),
    // Edges are produced only here: a wire removed from the circuit disappears
    // from the view without leaving stale React Flow state.
    edges: circuit.wires.map((wire) => toEdge(wire, offsets.get(wire.id), selection)),
  }
}

function toNode(
  component: CircuitComponent,
  wires: Wire[],
  selection: Selection | null
): ComponentFlowNode {
  const { width, height } = getSpec(component.type).size
  const wiresPerTerminal: Partial<Record<TerminalId, number>> = {}
  let wireCount = 0
  for (const wire of wires) {
    for (const end of [wire.source, wire.target]) {
      if (end.componentId !== component.id) {
        continue
      }
      wireCount += 1
      wiresPerTerminal[end.terminalId] = (wiresPerTerminal[end.terminalId] ?? 0) + 1
    }
  }
  return {
    id: component.id,
    type: "component",
    position: { x: component.x - width / 2, y: component.y - height / 2 },
    data: { component, wiresPerTerminal, wireCount },
    // The box has a fixed size (`spec.size`): declaring its dimensions prevents
    // React Flow from losing them when rebuilding controlled nodes.
    measured: { width, height },
    selected: selection !== null && selection.kind === "component" && selection.id === component.id,
  }
}

function toEdge(wire: Wire, offset: Point | undefined, selection: Selection | null): WireFlowEdge {
  return {
    id: wire.id,
    type: "wire",
    source: wire.source.componentId,
    sourceHandle: wire.source.terminalId,
    target: wire.target.componentId,
    targetHandle: wire.target.terminalId,
    data: { offset: offset ?? { x: 0, y: 0 } },
    selected: selection !== null && selection.kind === "wire" && selection.id === wire.id,
  }
}

/**
 * Offset two wires connecting the same component pair by 36 px in opposite
 * directions, one on each side of the route, to make the loop visible (design
 * section 7). With more than two wires, increase the step and keep alternating signs.
 */
function wireOffsets(wires: Wire[], components: CircuitComponent[]): Map<string, Point> {
  const offsets = new Map<string, Point>()
  const groups = new Map<string, Wire[]>()
  for (const wire of wires) {
    const pair = [wire.source.componentId, wire.target.componentId].sort().join("|")
    const group = groups.get(pair)
    if (group === undefined) {
      groups.set(pair, [wire])
    } else {
      group.push(wire)
    }
  }
  for (const group of groups.values()) {
    if (group.length < 2) {
      continue
    }
    group.forEach((wire, index) => {
      const axis = offsetAxis(wire, components)
      const sign = index % 2 === 0 ? 1 : -1
      const distance = PARALLEL_OFFSET * sign * (Math.floor(index / 2) + 1)
      offsets.set(wire.id, { x: axis.x * distance, y: axis.y * distance })
    })
  }
  return offsets
}

/** Axis perpendicular to the component pair, used to offset wires on either side. */
function offsetAxis(wire: Wire, components: CircuitComponent[]): Point {
  const source = components.find((component) => component.id === wire.source.componentId)
  const target = components.find((component) => component.id === wire.target.componentId)
  if (source === undefined || target === undefined) {
    return { x: 0, y: 1 }
  }
  return Math.abs(target.x - source.x) >= Math.abs(target.y - source.y)
    ? { x: 0, y: 1 }
    : { x: 1, y: 0 }
}
