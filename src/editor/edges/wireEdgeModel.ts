import { Position } from "@xyflow/react"

import type { Point } from "@/domain/model/geometry"

/** Esquinas ortogonales con este radio (diseño 7). */
export const CORNER_RADIUS = 8

/** Trazo del cable, en px de vista (diseño 7). */
export const WIRE_WIDTH = 2.5

/** Debajo de esta corriente el cable está en su color de reposo (diseño 7). */
export const CURRENT_EPSILON = 0.01

/** Ancho que la corriente suma al trazo, como máximo (diseño 7). */
export const WIDTH_FROM_CURRENT = 1.5

/** Tres puntos de flujo por cable (diseño 7). */
export const FLOW_DOTS = 3

/** Radio de cada punto de flujo, en px de vista. */
export const FLOW_DOT_R = 3

/** Separación en px entre las dos muestras de la tangente del camino. */
export const TANGENT_SPAN = 1

/** Una vuelta de los puntos: clamp(0.8 / max(|I|, 0.05), 0.45, 3.5) s (diseño 7). */
export function loopDuration(magnitude: number): number {
  return Math.min(Math.max(0.8 / Math.max(magnitude, 0.05), 0.45), 3.5)
}

/** Posición y ángulo de la flecha estática sobre el cable. */
export interface ArrowPose {
  x: number
  y: number
  /** Ángulo del sentido de la corriente, en grados. */
  angle: number
}

/**
 * Punto medio del camino y su tangente, medidos sobre el propio `path` (que
 * incluye las curvas de las esquinas). El ángulo apunta en el sentido de la
 * corriente: si va de target a source, se da media vuelta.
 */
export function arrowPoseOf(path: SVGPathElement, forward: boolean): ArrowPose {
  const total = path.getTotalLength()
  const half = total / 2
  const before = path.getPointAtLength(Math.max(half - TANGENT_SPAN, 0))
  const after = path.getPointAtLength(Math.min(half + TANGENT_SPAN, total))
  const angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI
  return {
    x: (before.x + after.x) / 2,
    y: (before.y + after.y) / 2,
    angle: forward ? angle : angle + 180,
  }
}

/** Salida de cada borne según el lado que ocupa en el nodo. */
export function handleDirection(position: Position): Point {
  switch (position) {
    case Position.Left:
      return { x: -1, y: 0 }
    case Position.Right:
      return { x: 1, y: 0 }
    case Position.Top:
      return { x: 0, y: -1 }
    case Position.Bottom:
      return { x: 0, y: 1 }
  }
}

export function shift(point: Point, delta: Point): Point {
  return { x: point.x + delta.x, y: point.y + delta.y }
}

/** Punto a `radius` px de `corner` en dirección a `toward`: corta la punta de la esquina. */
export function towards(corner: Point, toward: Point, radius: number): Point {
  const dx = toward.x - corner.x
  const dy = toward.y - corner.y
  const length = Math.hypot(dx, dy)
  if (length === 0) {
    return corner
  }
  return { x: corner.x + (dx / length) * radius, y: corner.y + (dy / length) * radius }
}

/** Esquina de radio fijo: recta hasta la curva y curva hasta la salida. */
export function roundedJoin(from: Point, corner: Point, to: Point): string {
  const approach = towards(corner, from, CORNER_RADIUS)
  const leave = towards(corner, to, CORNER_RADIUS)
  return `L ${approach.x} ${approach.y} Q ${corner.x} ${corner.y} ${leave.x} ${leave.y}`
}

/**
 * El camino de getSmoothStepPath sin el `M` inicial ni el último tramo: los dos
 * extremos van cosidos a los desplazamientos y se redondean aparte.
 */
export function middleOf(core: string): string {
  const start = core.indexOf("L")
  const end = core.lastIndexOf("L")
  return start < 0 || end <= start ? "" : core.slice(start, end)
}

/** Camino final: el del solenoide si no hay desplazamiento, o cosido a los bornes. */
export function assembleWirePath(
  source: Point,
  target: Point,
  offset: Point,
  sourcePosition: Position,
  targetPosition: Position,
  core: string
): string {
  const shiftedSource = shift(source, offset)
  const shiftedTarget = shift(target, offset)
  if (offset.x === 0 && offset.y === 0) {
    return core
  }
  return [
    `M ${source.x} ${source.y}`,
    roundedJoin(source, shiftedSource, shift(shiftedSource, handleDirection(sourcePosition))),
    middleOf(core),
    roundedJoin(shift(shiftedTarget, handleDirection(targetPosition)), shiftedTarget, target),
    `L ${target.x} ${target.y}`,
  ]
    .filter((piece) => piece !== "")
    .join(" ")
}

export interface WireAppearance {
  magnitude: number
  live: boolean
  forward: boolean
  duration: number
  stroke: string
  strokeWidth: number
}

/** Color, grosor, sentido y velocidad de los puntos según la corriente de la rama. */
export function wireAppearance(current: number, selected: boolean): WireAppearance {
  const magnitude = Math.abs(current)
  const live = magnitude >= CURRENT_EPSILON
  const forward = current >= 0
  return {
    magnitude,
    live,
    forward,
    duration: loopDuration(magnitude),
    stroke: selected ? "var(--accent)" : live ? "var(--current)" : "var(--wire)",
    strokeWidth: live ? WIRE_WIDTH + Math.min(magnitude, WIDTH_FROM_CURRENT) : WIRE_WIDTH,
  }
}
