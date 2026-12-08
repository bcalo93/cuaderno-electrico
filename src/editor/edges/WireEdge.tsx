import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { ReactElement } from "react"
import { BaseEdge, Position, getSmoothStepPath } from "@xyflow/react"
import type { EdgeProps } from "@xyflow/react"

import type { Point } from "@/domain/model/geometry"
import type { WireFlowEdge } from "@/editor/toFlow"
import { useSimulation } from "@/store/useSimulation"

/** Esquinas ortogonales con este radio (diseño 7). */
const CORNER_RADIUS = 8

/** Trazo del cable, en px de vista (diseño 7). */
export const WIRE_WIDTH = 2.5

/** Debajo de esta corriente el cable está en su color de reposo (diseño 7). */
const CURRENT_EPSILON = 0.01

/** Ancho que la corriente suma al trazo, como máximo (diseño 7). */
const WIDTH_FROM_CURRENT = 1.5

/** Tres puntos de flujo por cable (diseño 7). */
const FLOW_DOTS = 3

/** Radio de cada punto de flujo, en px de vista. */
const FLOW_DOT_R = 3

/** Una vuelta de los puntos: clamp(0.8 / max(|I|, 0.05), 0.45, 3.5) s (diseño 7). */
function loopDuration(magnitude: number): number {
  return Math.min(Math.max(0.8 / Math.max(magnitude, 0.05), 0.45), 3.5)
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

/**
 * Preferencia de movimiento reducido del sistema (diseño 5 y 16). Sin ella los
 * puntos recorren el cable; con ella hay una flecha estática y nada de animación.
 */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED_MOTION_QUERY).matches)
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY)
    const onChange = (): void => setReduced(query.matches)
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])
  return reduced
}

/** Posición y ángulo de la flecha estática sobre el cable. */
interface ArrowPose {
  x: number
  y: number
  /** Ángulo del sentido de la corriente, en grados. */
  angle: number
}

/** Separación en px entre las dos muestras de la tangente del camino. */
const TANGENT_SPAN = 1

/**
 * Punto medio del camino y su tangente, medidos sobre el propio `path` (que
 * incluye las curvas de las esquinas). El ángulo apunta en el sentido de la
 * corriente: si va de target a source, se da media vuelta.
 */
function arrowPoseOf(path: SVGPathElement, forward: boolean): ArrowPose {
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
 * radio. La corriente se lee de `useSimulation` (una sola estrategia de datos,
 * la misma que el nodo): da el color, el ancho y el sentido de los puntos.
 */
export function WireEdge({
  id,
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

  const { result } = useSimulation()
  // `wireCurrents` es positiva de source a target; el signo da el sentido.
  const current = result.wireCurrents[id] ?? 0
  const magnitude = Math.abs(current)
  const live = magnitude >= CURRENT_EPSILON
  const forward = current >= 0
  const reducedMotion = usePrefersReducedMotion()
  const duration = loopDuration(magnitude)
  const stroke = selected ? "var(--accent)" : live ? "var(--current)" : "var(--wire)"
  const strokeWidth = live ? WIRE_WIDTH + Math.min(magnitude, WIDTH_FROM_CURRENT) : WIRE_WIDTH

  // La flecha estática se sitúa en el punto medio del camino medido en el DOM.
  const measureRef = useRef<SVGPathElement | null>(null)
  const [arrow, setArrow] = useState<ArrowPose | null>(null)
  useLayoutEffect(() => {
    const measure = measureRef.current
    if (!live || !reducedMotion || measure === null) {
      setArrow(null)
      return
    }
    setArrow(arrowPoseOf(measure, forward))
  }, [path, live, reducedMotion, forward])

  return (
    <>
      {/* Camino invisible: solo mide el punto de la flecha estática. */}
      <path ref={measureRef} d={path} fill="none" stroke="none" pointerEvents="none" />
      <BaseEdge
        path={path}
        style={{
          stroke,
          strokeWidth,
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
      {live && !reducedMotion && (
        // Tres puntos que recorren el cable, separados un tercio del camino
        // (diseño 7). El sentido sale del signo de la corriente.
        <g pointerEvents="none">
          {Array.from({ length: FLOW_DOTS }, (_, index) => {
            const begin = -(duration * index) / FLOW_DOTS
            return (
              <circle key={index} r={FLOW_DOT_R} fill="var(--current)">
                <animateMotion
                  path={path}
                  dur={`${duration}s`}
                  begin={`${begin}s`}
                  repeatCount="indefinite"
                  calcMode="linear"
                  keyPoints={forward ? "0;1" : "1;0"}
                  keyTimes="0;1"
                />
              </circle>
            )
          })}
        </g>
      )}
      {live && reducedMotion && arrow !== null && (
        // Movimiento reducido: una flecha estática sobre el cable (diseño 5).
        <path
          d="M -6 -4 L 6 0 L -6 4 Z"
          fill="var(--current)"
          transform={`translate(${arrow.x} ${arrow.y}) rotate(${arrow.angle})`}
          pointerEvents="none"
        />
      )}
    </>
  )
}
