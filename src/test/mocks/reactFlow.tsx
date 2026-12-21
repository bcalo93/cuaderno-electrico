import type { CSSProperties, ReactNode } from "react"
import { vi } from "vitest"
import type { Connection, Edge, OnEdgesChange, OnNodesChange, XYPosition } from "@xyflow/react"

import type { ComponentFlowNode, WireFlowEdge } from "@/editor/toFlow"

export interface CapturedFlowProps {
  children?: ReactNode
  nodes?: ComponentFlowNode[]
  edges?: WireFlowEdge[]
  onNodesChange?: OnNodesChange<ComponentFlowNode>
  onEdgesChange?: OnEdgesChange<WireFlowEdge>
  onConnect?: (connection: Connection) => void
  isValidConnection?: (connection: Connection | Edge) => boolean
  deleteKeyCode?: unknown
}

export const reactFlowMock = {
  props: null as CapturedFlowProps | null,
  zoom: 1,
  screenToFlowPosition: vi.fn<(point: XYPosition) => XYPosition>((point) => point),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  fitView: vi.fn(() => Promise.resolve(true)),
}

export const updateNodeInternalsMock = vi.fn<(id: string | string[]) => void>()

export function resetReactFlowMock(): void {
  reactFlowMock.props = null
  reactFlowMock.zoom = 1
  reactFlowMock.screenToFlowPosition.mockReset()
  reactFlowMock.screenToFlowPosition.mockImplementation((point) => point)
  reactFlowMock.zoomIn.mockReset()
  reactFlowMock.zoomOut.mockReset()
  reactFlowMock.fitView.mockReset()
  reactFlowMock.fitView.mockResolvedValue(true)
  updateNodeInternalsMock.mockReset()
}

export function ReactFlowDouble(props: CapturedFlowProps): ReactNode {
  reactFlowMock.props = props
  return <div data-testid="react-flow">{props.children}</div>
}

export function BackgroundDouble(): ReactNode {
  return null
}

export function ReactFlowProviderDouble({ children }: { children?: ReactNode }): ReactNode {
  return <>{children}</>
}

export function HandleDouble(props: {
  id?: string | null
  position?: string
  style?: CSSProperties
}): ReactNode {
  return (
    <div
      data-testid={`handle-${props.id ?? "none"}`}
      data-position={props.position}
      style={props.style}
    />
  )
}

export function BaseEdgeDouble(props: { path: string; style?: React.CSSProperties }): ReactNode {
  return <path data-testid="base-edge" d={props.path} style={props.style} />
}

export function useReactFlowDouble(): typeof reactFlowMock {
  return reactFlowMock
}

export function useViewportDouble(): { zoom: number } {
  return { zoom: reactFlowMock.zoom }
}

export function useUpdateNodeInternalsDouble(): typeof updateNodeInternalsMock {
  return updateNodeInternalsMock
}

/** Dobles que reemplazan solo las fronteras de React Flow, no el dominio ni el store. */
export const reactFlowDoubles = {
  Background: BackgroundDouble,
  ReactFlow: ReactFlowDouble,
  ReactFlowProvider: ReactFlowProviderDouble,
  Handle: HandleDouble,
  BaseEdge: BaseEdgeDouble,
  useReactFlow: useReactFlowDouble,
  useViewport: useViewportDouble,
  useUpdateNodeInternals: useUpdateNodeInternalsDouble,
}
