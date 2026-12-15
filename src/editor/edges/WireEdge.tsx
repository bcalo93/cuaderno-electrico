import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { ReactElement } from "react"
import { BaseEdge, getSmoothStepPath } from "@xyflow/react"
import type { EdgeProps } from "@xyflow/react"

import type { Point } from "@/domain/model/geometry"
import {
  arrowPoseOf,
  assembleWirePath,
  CORNER_RADIUS,
  FLOW_DOTS,
  FLOW_DOT_R,
  WIRE_WIDTH,
  wireAppearance,
} from "@/editor/edges/wireEdgeModel"
import type { ArrowPose } from "@/editor/edges/wireEdgeModel"
import type { WireFlowEdge } from "@/editor/toFlow"
import { useSimulation } from "@/store/useSimulation"

export { WIRE_WIDTH }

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
  const [core] = getSmoothStepPath({
    sourceX: source.x + offset.x,
    sourceY: source.y + offset.y,
    sourcePosition,
    targetX: target.x + offset.x,
    targetY: target.y + offset.y,
    targetPosition,
    borderRadius: CORNER_RADIUS,
  })
  const path = assembleWirePath(source, target, offset, sourcePosition, targetPosition, core)

  const { result } = useSimulation()
  // `wireCurrents` es positiva de source a target; el signo da el sentido.
  const current = result.wireCurrents[id] ?? 0
  const { live, forward, duration, stroke, strokeWidth } = wireAppearance(
    current,
    selected ?? false
  )
  const reducedMotion = usePrefersReducedMotion()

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
