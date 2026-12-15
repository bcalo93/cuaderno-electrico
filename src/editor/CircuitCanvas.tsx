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

import { snap } from "@/domain/model/geometry"
import type { ComponentType } from "@/domain/model/types"
import {
  canConnect,
  droppedComponentType,
  endpointOf,
  placementAtViewCenter,
  snappedCenter,
} from "@/editor/canvasModel"
import type { ConnectionEndpoints } from "@/editor/canvasModel"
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

/** Marca de la tarjeta del tutorial, que tapa el punto de inserción (D1). */
const TUTORIAL_CARD_SELECTOR = "[data-tutorial-card]"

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
    [moveComponent, select]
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
    [select]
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
    [connect]
  )

  const isValidConnection = useCallback(
    (connection: ConnectionEndpoints) => canConnect(useCircuitStore.getState().circuit, connection),
    []
  )

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
  }, [])

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      const type = droppedComponentType(event.dataTransfer.getData(PALETTE_DRAG_TYPE))
      if (type === null) {
        return
      }
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      addComponent({ type, x: snap(point.x), y: snap(point.y) })
    },
    [addComponent, screenToFlowPosition]
  )

  const addAtViewCenter = useCallback(
    (type: ComponentType) => {
      const container = containerRef.current
      if (container === null) {
        return
      }
      const project = (point: XYPosition) => screenToFlowPosition(point)
      const rect = container.getBoundingClientRect()
      const card = container.parentElement?.querySelector(TUTORIAL_CARD_SELECTOR)
      const cardRect = card instanceof HTMLElement ? card.getBoundingClientRect() : null
      // Arquitectura 11: el clic agrega en el centro visible del lienzo, y si
      // ese punto está ocupado o tapado (la tarjeta del tutorial lo cubre),
      // cae en el lugar libre más cercano, en pasos de 24 px.
      const position = placementAtViewCenter(
        type,
        useCircuitStore.getState().circuit,
        rect,
        cardRect,
        project
      )
      addComponent({ type, x: position.x, y: position.y })
    },
    [addComponent, screenToFlowPosition]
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
        proOptions={{ hideAttribution: import.meta.env.PROD }}
        deleteKeyCode={null}
      >
        <Background
          id="grid-minor"
          variant={BackgroundVariant.Lines}
          gap={GRID}
          color="var(--line)"
        />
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
