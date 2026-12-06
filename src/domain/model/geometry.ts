import { getSpec } from "../catalog"
import { GRID } from "./constants"
import type { CircuitComponent, Rotation, TerminalId } from "./types"

export interface Point {
  x: number
  y: number
}

/** Posiciones locales de terminales, relativas al centro y antes de rotar. */
const LOCAL_TERMINALS: Record<TerminalId, Point> = {
  a: { x: -52, y: 0 },
  b: { x: 52, y: 0 },
  n: { x: 0, y: -16 },
  e: { x: 16, y: 0 },
  s: { x: 0, y: 16 },
  w: { x: -16, y: 0 },
}

/** El -0 de IEEE 754 rompe las comparaciones exactas de geometría. */
function zero(value: number): number {
  return value === 0 ? 0 : value
}

export function rotatePoint(point: Point, rotation: Rotation): Point {
  switch (rotation) {
    case 0:
      return { x: point.x, y: point.y }
    case 90:
      return { x: zero(-point.y), y: point.x }
    case 180:
      return { x: zero(-point.x), y: zero(-point.y) }
    case 270:
      return { x: point.y, y: zero(-point.x) }
  }
}

export function snap(value: number): number {
  return zero(Math.round(value / GRID) * GRID)
}

export function terminalPosition(component: CircuitComponent, terminalId: TerminalId): Point {
  const spec = getSpec(component.type)
  if (!spec.terminals.includes(terminalId)) {
    throw new Error(`Terminal ${terminalId} does not belong to component ${component.id}`)
  }
  const local = rotatePoint(LOCAL_TERMINALS[terminalId], component.rotation)
  return { x: component.x + local.x, y: component.y + local.y }
}
