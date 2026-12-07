import type { ReactElement } from "react"
import { BaseEdge, Position, getSmoothStepPath } from "@xyflow/react"
import type { EdgeProps } from "@xyflow/react"

import type { Point } from "@/domain/model/geometry"
import type { WireFlowEdge } from "@/editor/toFlow"

/** Esquinas ortogonales con este radio (diseño 7). */
const CORNER_RADIUS = 8

/** Trazo del cable, en px de vista (diseño 7). */
export const WIRE_WIDTH = 2.5

/** Salida de cada borne según el lado que ocupa en el nodo. */
function handleDirection(position: Position): Point {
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

function shift(point: Point, delta: Point): Point {
  return { x: point.x + delta.x, y: point.y + delta.y }
}

/** Punto a `radius` px de `corner` en dirección a `toward`: corta la punta de la esquina. */
function towards(corner: Point, toward: Point, radius: number): Point {
  const dx = toward.x - corner.x
  const dy = toward.y - corner.y
  const length = Math.hypot(dx, dy)
  if (length === 0) {
    return corner
  }
  return { x: corner.x + (dx / length) * radius, y: corner.y + (dy / length) * radius }
}

/** Esquina de radio fijo: recta hasta la curva y curva hasta la salida. */
function roundedJoin(from: Point, corner: Point, to: Point): string {
  const approach = towards(corner, from, CORNER_RADIUS)
  const leave = towards(corner, to, CORNER_RADIUS)
  return `L ${approach.x} ${approach.y} Q ${corner.x} ${corner.y} ${leave.x} ${leave.y}`
}

/**
 * El camino de getSmoothStepPath sin el `M` inicial ni el último tramo: los dos
 * extremos van cosidos a los desplazamientos y se redondean aparte.
 */
function middleOf(core: string): string {
  const start = core.indexOf("L")
  const end = core.lastIndexOf("L")
  return start < 0 || end <= start ? "" : core.slice(start, end)
}

/**
 * Cable ortogonal (diseño 7). El trazo sale de getSmoothStepPath con radio 8;
 * cuando `data.offset` separa dos cables del mismo par, los extremos se
 * desplazan ese tanto y el camino se cose a los bornes con esquinas del mismo
 * radio. `data.current` queda reservado para la animación de T13.
 */
export function WireEdge({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  selected,
  data,
}: EdgeProps<WireFlowEdge>): ReactElement {
  const offset = data?.offset ?? { x: 0, y: 0 }
  const source: Point = { x: sourceX, y: sourceY }
  const target: Point = { x: targetX, y: targetY }
  const shiftedSource = shift(source, offset)
  const shiftedTarget = shift(target, offset)
  const [core] = getSmoothStepPath({
    sourceX: shiftedSource.x,
    sourceY: shiftedSource.y,
    sourcePosition,
    targetX: shiftedTarget.x,
    targetY: shiftedTarget.y,
    targetPosition,
    borderRadius: CORNER_RADIUS,
  })
  const path =
    offset.x === 0 && offset.y === 0
      ? core
      : [
          `M ${source.x} ${source.y}`,
          roundedJoin(source, shiftedSource, shift(shiftedSource, handleDirection(sourcePosition))),
          middleOf(core),
          roundedJoin(shift(shiftedTarget, handleDirection(targetPosition)), shiftedTarget, target),
          `L ${target.x} ${target.y}`,
        ]
          .filter((piece) => piece !== "")
          .join(" ")
  return (
    <>
      <BaseEdge
        path={path}
        style={{
          stroke: selected ? "var(--accent)" : "var(--wire)",
          strokeWidth: WIRE_WIDTH,
          fill: "none",
        }}
      />
      {selected && (
        // Segundo trazo claro por el centro: el seleccionado se distingue del
        // acento de los nodos (diseño 7).
        <path
          d={path}
          style={{ stroke: "var(--accent-ink)", strokeWidth: 1, fill: "none" }}
          pointerEvents="none"
        />
      )}
    </>
  )
}
