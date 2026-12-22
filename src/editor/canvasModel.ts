import type { XYPosition } from "@xyflow/react"

import { catalog, getSpec } from "@/domain/catalog"
import { snap } from "@/domain/model/geometry"
import type { Circuit, CircuitComponent, ComponentType, Wire } from "@/domain/model/types"
import {
  boxOfComponent,
  CARD_CLEARANCE_PX,
  findClickPlacement,
  growVertical,
} from "@/editor/placement"
import type { Rect } from "@/editor/placement"

export interface ConnectionEndpoints {
  source: string
  sourceHandle?: string | null
  target: string
  targetHandle?: string | null
}

export interface ScreenRect {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

function isComponentType(value: string): value is ComponentType {
  return Object.hasOwn(catalog, value)
}

/** Component type carried by a drop, or null if the text is invalid. */
export function droppedComponentType(value: string): ComponentType | null {
  return isComponentType(value) ? value : null
}

/** Snapped component center from the corner position moved by React Flow. */
export function snappedCenter(
  component: CircuitComponent,
  corner: XYPosition
): { x: number; y: number } {
  const { width, height } = getSpec(component.type).size
  return { x: snap(corner.x + width / 2), y: snap(corner.y + height / 2) }
}

/** Screen rectangle projected into flow coordinates. */
export function toFlowRect(rect: ScreenRect, project: (point: XYPosition) => XYPosition): Rect {
  const topLeft = project({ x: rect.left, y: rect.top })
  const bottomRight = project({ x: rect.right, y: rect.bottom })
  return {
    x: Math.min(topLeft.x, bottomRight.x),
    y: Math.min(topLeft.y, bottomRight.y),
    width: Math.abs(bottomRight.x - topLeft.x),
    height: Math.abs(bottomRight.y - topLeft.y),
  }
}

/** Model terminal behind a handle, or null if it does not exist (architecture section 7.4). */
export function endpointOf(
  circuit: Circuit,
  componentId: string,
  terminalId: string | null | undefined
): Wire["source"] | null {
  const component = circuit.components.find((candidate) => candidate.id === componentId)
  if (component === undefined || terminalId === undefined) {
    return null
  }
  const match = getSpec(component.type).terminals.find((terminal) => terminal === terminalId)
  return match === undefined ? null : { componentId, terminalId: match }
}

/** Whether a wire already exists in either direction (architecture section 7.4). */
export function connectsSamePair(
  wire: Wire,
  source: Wire["source"],
  target: Wire["source"]
): boolean {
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
 * Invalid-wire rules from architecture section 7.4, matching the domain's
 * `connect` validation: the same terminal at both ends, a missing terminal,
 * or a wire that already connects the same pair of terminals.
 */
export function canConnect(circuit: Circuit, connection: ConnectionEndpoints): boolean {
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

/**
 * Flow position for adding a component when the palette is clicked: the
 * visible center, or the nearest free location if it is occupied or covered
 * by the tutorial card.
 */
export function placementAtViewCenter(
  type: ComponentType,
  circuit: Circuit,
  viewportRect: ScreenRect,
  cardRect: ScreenRect | null,
  project: (point: XYPosition) => XYPosition
): XYPosition {
  const preferred = project({
    x: viewportRect.left + viewportRect.width / 2,
    y: viewportRect.top + viewportRect.height / 2,
  })
  const flowPerScreen = project({ x: 1, y: 0 }).x - project({ x: 0, y: 0 }).x
  const blocked =
    cardRect === null
      ? []
      : [growVertical(toFlowRect(cardRect, project), CARD_CLEARANCE_PX * flowPerScreen)]
  return findClickPlacement({
    type,
    preferred,
    taken: circuit.components.map(boxOfComponent),
    blocked,
    visible: toFlowRect(viewportRect, project),
  })
}
