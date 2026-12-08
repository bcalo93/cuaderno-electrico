import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react"
import type { DragEvent, Ref } from "react"
import {
  Background,
  BackgroundVariant,
  ConnectionLineType,
  ConnectionMode,
  EdgeChangeset,
  NodeChangeset,
  ReactFlow,
  useReactFlow,
} from "@xyflow/react"
import type {
  Connection,
  EdgeChange,
  NodeChange,
  OnEdgesChange,
  OnNodesChange,
  XYPosition,
} from "@xyflow/react"

import { catalog, getSpec } from "@/domain/catalog"
import { snap } from "@/domain/model/geometry"
import type { Circuit, CircuitComponent, ComponentType, Wire } from "@/domain/model/types"
import { GRID } from "@/editor/constants"
import { WireEdge, WIRE_WIDTH } from "@/editor/edges/WireEdge"
import { ComponentNode } from "@/editor/nodes/ComponentNode"
import { PALETTE_DRAG_TYPE } from "@/editor/palette/Palette"
import { toFlow } from "@/editor/toFlow"
import type { ComponentFlowNode, FlowElements, WireFlowEdge } from "@/editor/toFlow"
import { useCircuitStore } from "@/store/circuitStore"

const nodeTypes = { component: ComponentNode }
const edgeTypes = { wire: WireEdge }

export interface CircuitCanvasHandle {
  addAtViewCenter: (type: ComponentType) => void
}

interface CircuitCanvasProps {
  ref?: Ref<CircuitCanvasHandle>
}

// El ReactFlowProvider vive en AppShell, sobre el lienzo y la barra, para que
// los controles de zoom de la barra alcancen la misma instancia (diseño 10).
export function CircuitCanvas({ ref }: CircuitCanvasProps) {
  return <CanvasSurface ref={ref} />
}

function isComponentType(value: string): value is ComponentType {
  return Object.keys(catalog).includes(value)
}

/** Centro del componente a partir de la esquina que mueve React Flow, ya snapeado. */
function snappedCenter(component: CircuitComponent, corner: XYPosition): { x: number; y: number } {
  const { width, height } = getSpec(component.type).size
  return { x: snap(corner.x + width / 2), y: snap(corner.y + height / 2) }
}

/** Lo que React Flow trae de una conexión: los dos extremos como nodo y borne. */
interface ConnectionEndpoints {
  source: string
  sourceHandle?: string | null
  target: string
  targetHandle?: string | null
}

/** Borne del modelo detrás de un handle, o nulo si no existe (arquitectura 7.4). */
function endpointOf(
  circuit: Circuit,
  componentId: string,
  terminalId: string | null | undefined,
): Wire["source"] | null {
  const component = circuit.components.find((candidate) => candidate.id === componentId)
  if (component === undefined || terminalId === undefined) {
    return null
  }
  const match = getSpec(component.type).terminals.find((terminal) => terminal === terminalId)
  return match === undefined ? null : { componentId, terminalId: match }
}

/** El cable ya existe en cualquier dirección (arquitectura 7.4). */
function connectsSamePair(wire: Wire, source: Wire["source"], target: Wire["source"]): boolean {
  const forward =
    wire.source.componentId === source.componentId &&
    wire.source.terminalId === source.terminalId &&
    wire.target.componentId === target.componentId &&
    wire.target.terminalId === target.terminalId
  const backward =
    wire.source.componentId === target.componentId &&
    wire.source.terminalId === target.terminalId &&
    wire.target.componentId === source.componentId &&
    wire.target.terminalId === source.terminalId
  return forward || backward
}

/**
 * Reglas de cable inválido de la arquitectura 7.4, las mismas que valida
 * `connect` del dominio: el mismo borne a los dos extremos, un borne que no
 * existe o un cable que ya une ese par de bornes.
 */
function canConnect(circuit: Circuit, connection: ConnectionEndpoints): boolean {
  const source = endpointOf(circuit, connection.source, connection.sourceHandle)
  const target = endpointOf(circuit, connection.target, connection.targetHandle)
  if (source === null || target === null) {
    return false
  }
  if (source.componentId === target.componentId && source.terminalId === target.terminalId) {
    return false
  }
  return !circuit.wires.some((wire) => connectsSamePair(wire, source, target))
}

function CanvasSurface({ ref }: CircuitCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { screenToFlowPosition } = useReactFlow()
  const circuit = useCircuitStore((state) => state.circuit)
  const selection = useCircuitStore((state) => state.selection)
  const addComponent = useCircuitStore((state) => state.addComponent)
  const moveComponent = useCircuitStore((state) => state.moveComponent)
  const select = useCircuitStore((state) => state.select)
  const connect = useCircuitStore((state) => state.connect)

  // El store es la fuente de verdad; esta copia solo hace de espejo visual de
  // React Flow mientras dura un arrastre (arquitectura 5.3 y 11).
  const [flow, setFlow] = useState<FlowElements>(() => toFlow(circuit, selection))
  useEffect(() => {
    setFlow(toFlow(circuit, selection))
  }, [circuit, selection])

  const handleNodesChange = useCallback<OnNodesChange<ComponentFlowNode>>(
    (changes) => {
      const visual: NodeChange<ComponentFlowNode>[] = []
      for (const change of changes) {
        if (change.type === "position") {
          visual.push(change)
          // El cambio final del arrastre viene con dragging en falso: recién ahí
          // se traduce al store, una sola llamada por arrastre (arquitectura 10).
          if (change.dragging === false && change.position !== undefined) {
            const component = useCircuitStore
              .getState()
              .circuit.components.find((candidate) => candidate.id === change.id)
            if (component !== undefined) {
              const { x, y } = snappedCenter(component, change.position)
              if (x !== component.x || y !== component.y) {
                moveComponent(component.id, x, y)
              }
            }
          }
        } else if (change.type === "select") {
          visual.push(change)
          const current = useCircuitStore.getState().selection
          if (change.selected) {
            if (current?.id !== change.id) {
              select({ kind: "component", id: change.id })
            }
          } else if (current?.id === change.id) {
            select(null)
          }
        } else if (change.type === "dimensions") {
          // Solo espejo visual: el tamaño no vive en el store.
          visual.push(change)
        }
        // Los demás cambios, incluidos los borrados que vengan de React Flow, se
        // ignoran: el borrado pasa solo por removeSelected (arquitectura 11).
      }
      setFlow((current) => ({
        ...current,
        nodes: new NodeChangeset(visual).applyTo(current.nodes),
      }))
    },
    [moveComponent, select],
  )

  // Misma lógica de selección que los nodos: el clic en un cable deja
  // `{ kind: "wire", id }` en el store (diseño 7).
  const handleEdgesChange = useCallback<OnEdgesChange<WireFlowEdge>>(
    (changes) => {
      const visual: EdgeChange<WireFlowEdge>[] = []
      for (const change of changes) {
        if (change.type === "select") {
          visual.push(change)
          const current = useCircuitStore.getState().selection
          if (change.selected) {
            if (current?.id !== change.id) {
              select({ kind: "wire", id: change.id })
            }
          } else if (current?.id === change.id) {
            select(null)
          }
        }
        // Los borrados que vengan de React Flow se ignoran: un cable se baja
        // solo por removeSelected (arquitectura 11).
      }
      setFlow((current) => ({
        ...current,
        edges: new EdgeChangeset(visual).applyTo(current.edges),
      }))
    },
    [select],
  )

  const handleConnect = useCallback(
    (connection: Connection) => {
      const { circuit } = useCircuitStore.getState()
      const source = endpointOf(circuit, connection.source, connection.sourceHandle)
      const target = endpointOf(circuit, connection.target, connection.targetHandle)
      if (source === null || target === null) {
        return
      }
      connect(source, target)
    },
    [connect],
  )

  const isValidConnection = useCallback(
    (connection: ConnectionEndpoints) =>
      canConnect(useCircuitStore.getState().circuit, connection),
    [],
  )

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
  }, [])

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      const type = event.dataTransfer.getData(PALETTE_DRAG_TYPE)
      if (!isComponentType(type)) {
        return
      }
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      addComponent({ type, x: snap(point.x), y: snap(point.y) })
    },
    [addComponent, screenToFlowPosition],
  )

  const addAtViewCenter = useCallback(
    (type: ComponentType) => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (rect === undefined) {
        return
      }
      const point = screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      })
      const { circuit: current } = useCircuitStore.getState()
      let x = snap(point.x)
      let y = snap(point.y)
      // Arquitectura 11: si el centro visible ya está ocupado, se corre 24 px.
      while (current.components.some((candidate) => candidate.x === x && candidate.y === y)) {
        x = snap(x + 24)
        y = snap(y + 24)
      }
      addComponent({ type, x, y })
    },
    [addComponent, screenToFlowPosition],
  )

  useImperativeHandle(ref, () => ({ addAtViewCenter }), [addAtViewCenter])

  return (
    <div
      ref={containerRef}
      className="h-full w-full bg-[var(--sheet)]"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <ReactFlow<ComponentFlowNode, WireFlowEdge>
        nodes={flow.nodes}
        edges={flow.edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        isValidConnection={isValidConnection}
        connectionMode={ConnectionMode.Loose}
        connectionLineType={ConnectionLineType.SmoothStep}
        // Cable a medio arrastrar: trazo de acento punteado (diseño 7).
        connectionLineStyle={{
          stroke: "var(--accent)",
          strokeWidth: WIRE_WIDTH,
          strokeDasharray: "4 4",
        }}
        deleteKeyCode={null}
        // La licencia instalada de @xyflow/react es MIT: ocultar la atribución está permitido.
        proOptions={{ hideAttribution: true }}
      >
        <Background id="grid-minor" variant={BackgroundVariant.Lines} gap={GRID} color="var(--line)" />
        <Background
          id="grid-major"
          variant={BackgroundVariant.Lines}
          gap={GRID * 5}
          color="var(--line-strong)"
        />
      </ReactFlow>
    </div>
  )
}
