import type { Edge, Node } from "@xyflow/react"

import { getSpec } from "@/domain/catalog"
import type { Point } from "@/domain/model/geometry"
import type { Circuit, CircuitComponent, TerminalId, Wire } from "@/domain/model/types"
import type { Selection } from "@/store/circuitStore"

export interface ComponentNodeData extends Record<string, unknown> {
  component: CircuitComponent
  /** Cables que tocan cada borne (diseño 6: el borne se rellena con dos o más). */
  wiresPerTerminal: Partial<Record<TerminalId, number>>
  /** Cables que tocan el componente; el punto de unión lo usa para su disco. */
  wireCount: number
}

export type ComponentFlowNode = Node<ComponentNodeData, "component">

export interface WireEdgeData extends Record<string, unknown> {
  /** Corriente que recorre el cable. La pone la simulación en T13; hoy es 0. */
  current: number
  /** Desplazamiento del trazo para separar dos cables del mismo par (diseño 7). */
  offset: Point
}

export type WireFlowEdge = Edge<WireEdgeData, "wire">

export interface FlowElements {
  nodes: ComponentFlowNode[]
  edges: WireFlowEdge[]
}

/** Separación entre dos cables que unen el mismo par de componentes (diseño 7). */
const PARALLEL_OFFSET = 36

/**
 * Adaptador dominio → React Flow (arquitectura 11). El dominio guarda el centro
 * del componente; React Flow posiciona por la esquina superior izquierda, así
 * que cada nodo se ubica en el centro menos media caja (arquitectura 7.3).
 */
export function toFlow(circuit: Circuit, selection: Selection | null = null): FlowElements {
  const offsets = wireOffsets(circuit.wires, circuit.components)
  return {
    nodes: circuit.components.map((component) => toNode(component, circuit.wires, selection)),
    // Los edges salen solo de aquí: un cable borrado del circuito desaparece de
    // la vista sin dejar restos en el estado de React Flow.
    edges: circuit.wires.map((wire) => toEdge(wire, offsets.get(wire.id), selection)),
  }
}

function toNode(
  component: CircuitComponent,
  wires: Wire[],
  selection: Selection | null,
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
    // La caja es de tamaño fijo (spec.size): declarar la medida evita que React
    // Flow pierda las dimensiones al reconstruir nodos controlados.
    measured: { width, height },
    selected: selection !== null && selection.kind === "component" && selection.id === component.id,
  }
}

function toEdge(
  wire: Wire,
  offset: Point | undefined,
  selection: Selection | null,
): WireFlowEdge {
  return {
    id: wire.id,
    type: "wire",
    source: wire.source.componentId,
    sourceHandle: wire.source.terminalId,
    target: wire.target.componentId,
    targetHandle: wire.target.terminalId,
    data: { current: 0, offset: offset ?? { x: 0, y: 0 } },
    selected: selection !== null && selection.kind === "wire" && selection.id === wire.id,
  }
}

/**
 * Dos cables que unen el mismo par de componentes se desplazan 36 px con signos
 * opuestos, uno para cada lado del trayecto, para que el lazo se vea (diseño 7).
 * Con más de dos, el paso crece y sigue alternando el signo.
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

/** Eje perpendicular al par de componentes: los cables se separan a ambos lados. */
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
