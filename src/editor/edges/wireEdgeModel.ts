import { Position } from "@xyflow/react"

import type { Point } from "@/domain/model/geometry"

/** Radius of orthogonal corners (design section 7). */
export const CORNER_RADIUS = 8

/** Wire stroke width, in view pixels (design section 7). */
export const WIRE_WIDTH = 2.5

/** Below this current, the wire uses its idle color (design section 7). */
export const CURRENT_EPSILON = 0.01

/** Maximum width added to the stroke based on current (design section 7). */
export const WIDTH_FROM_CURRENT = 1.5

/** Number of current-flow dots per wire (design section 7). */
export const FLOW_DOTS = 3

/** Radius of each current-flow dot, in view pixels. */
export const FLOW_DOT_R = 3

/** Pixel distance between the two samples used to calculate the path tangent. */
export const TANGENT_SPAN = 1

/** One dot loop: clamp(0.8 / max(|I|, 0.05), 0.45, 3.5) s (design section 7). */
export function loopDuration(magnitude: number): number {
  return Math.min(Math.max(0.8 / Math.max(magnitude, 0.05), 0.45), 3.5)
}

/** Position and angle of the static arrow on a wire. */
export interface ArrowPose {
  x: number
  y: number
  /** Current direction angle, in degrees. */
  angle: number
}

/**
 * Midpoint of the path and its tangent, measured on `path` itself (including
 * the corner curves). The angle points in the direction of current; if current
 * flows from target to source, rotate it by 180 degrees.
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

/** Direction outward from each terminal, based on its side of the node. */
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

/** Point `radius` px from `corner` toward `toward`, trimming the corner tip. */
export function towards(corner: Point, toward: Point, radius: number): Point {
  const dx = toward.x - corner.x
  const dy = toward.y - corner.y
  const length = Math.hypot(dx, dy)
  if (length === 0) {
    return corner
  }
  return { x: corner.x + (dx / length) * radius, y: corner.y + (dy / length) * radius }
}

/** Fixed-radius corner: line to the curve, then curve to the exit. */
export function roundedJoin(from: Point, corner: Point, to: Point): string {
  const approach = towards(corner, from, CORNER_RADIUS)
  const leave = towards(corner, to, CORNER_RADIUS)
  return `L ${approach.x} ${approach.y} Q ${corner.x} ${corner.y} ${leave.x} ${leave.y}`
}

/**
 * The getSmoothStepPath route without its initial `M` or final segment: both
 * ends are joined to the offsets and rounded separately.
 */
export function middleOf(core: string): string {
  const start = core.indexOf("L")
  const end = core.lastIndexOf("L")
  return start < 0 || end <= start ? "" : core.slice(start, end)
}

/** Final path: use the smooth-step path if there is no offset, or join it to the terminals. */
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

/** Wire color and width, plus dot direction and speed, based on branch current. */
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
