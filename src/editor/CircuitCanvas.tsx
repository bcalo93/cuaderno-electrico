import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react"
import type { DragEvent, Ref } from "react"
import {
  Background,
  BackgroundVariant,
  ConnectionLineType,
  ConnectionMode,
  NodeChangeset,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react"
import type { NodeChange, OnNodesChange, XYPosition } from "@xyflow/react"

import { catalog, getSpec } from "@/domain/catalog"
import { snap } from "@/domain/model/geometry"
import type { CircuitComponent, ComponentType } from "@/domain/model/types"
import { GRID } from "@/editor/constants"
import { ComponentNode } from "@/editor/nodes/ComponentNode"
import { PALETTE_DRAG_TYPE } from "@/editor/palette/Palette"
import { toFlow } from "@/editor/toFlow"
import type { ComponentFlowNode, FlowElements } from "@/editor/toFlow"
import { useCircuitStore } from "@/store/circuitStore"

const nodeTypes = { component: ComponentNode }

export interface CircuitCanvasHandle {
  addAtViewCenter: (type: ComponentType) => void
}

interface CircuitCanvasProps {
  ref?: Ref<CircuitCanvasHandle>
}

export function CircuitCanvas({ ref }: CircuitCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasSurface ref={ref} />
    </ReactFlowProvider>
  )
}

function isComponentType(value: string): value is ComponentType {
  return Object.keys(catalog).includes(value)
}

/** Centro del componente a partir de la esquina que mueve React Flow, ya snapeado. */
function snappedCenter(component: CircuitComponent, corner: XYPosition): { x: number; y: number } {
  const { width, height } = getSpec(component.type).size
  return { x: snap(corner.x + width / 2), y: snap(corner.y + height / 2) }
}

function CanvasSurface({ ref }: CircuitCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { screenToFlowPosition } = useReactFlow()
  const circuit = useCircuitStore((state) => state.circuit)
  const selection = useCircuitStore((state) => state.selection)
  const addComponent = useCircuitStore((state) => state.addComponent)
  const moveComponent = useCircuitStore((state) => state.moveComponent)
  const select = useCircuitStore((state) => state.select)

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
      <ReactFlow<ComponentFlowNode>
        nodes={flow.nodes}
        edges={flow.edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        connectionMode={ConnectionMode.Loose}
        connectionLineType={ConnectionLineType.SmoothStep}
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
