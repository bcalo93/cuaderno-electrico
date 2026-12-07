import type { Edge, Node } from "@xyflow/react"

import { getSpec } from "@/domain/catalog"
import type { Circuit, CircuitComponent } from "@/domain/model/types"
import type { Selection } from "@/store/circuitStore"

export interface ComponentNodeData extends Record<string, unknown> {
  component: CircuitComponent
}

export type ComponentFlowNode = Node<ComponentNodeData, "component">

export interface FlowElements {
  nodes: ComponentFlowNode[]
  edges: Edge[]
}

/**
 * Adaptador dominio → React Flow (arquitectura 11). El dominio guarda el centro
 * del componente; React Flow posiciona por la esquina superior izquierda, así
 * que cada nodo se ubica en el centro menos media caja (arquitectura 7.3).
 */
export function toFlow(circuit: Circuit, selection: Selection | null = null): FlowElements {
  return {
    nodes: circuit.components.map((component) => toNode(component, selection)),
    // T11 convierte los cables en edges propios; hasta entonces no se dibuja nada.
    edges: [],
  }
}

function toNode(component: CircuitComponent, selection: Selection | null): ComponentFlowNode {
  const { width, height } = getSpec(component.type).size
  return {
    id: component.id,
    type: "component",
    position: { x: component.x - width / 2, y: component.y - height / 2 },
    data: { component },
    // La caja es de tamaño fijo (spec.size): declarar la medida evita que React
    // Flow pierda las dimensiones al reconstruir nodos controlados.
    measured: { width, height },
    selected: selection !== null && selection.kind === "component" && selection.id === component.id,
  }
}
