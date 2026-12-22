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
 * System reduced-motion preference (design sections 5 and 16). Without it,
 * dots travel along the wire; with it, show a static arrow and no animation.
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
 * Orthogonal wire (design section 7). The path comes from getSmoothStepPath
 * with radius 8; when `data.offset` separates two wires for the same pair, move
 * the endpoints by that amount and join the path to the terminals with corners
 * of the same radius. Read current from `useSimulation` (the same data source
 * used by the node) to determine color, width, and dot direction.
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
  // `wireCurrents` is positive from source to target; the sign gives its direction.
  const current = result.wireCurrents[id] ?? 0
  const { live, forward, duration, stroke, strokeWidth } = wireAppearance(
    current,
    selected ?? false
  )
  const reducedMotion = usePrefersReducedMotion()

  // Position the static arrow at the midpoint of the path measured in the DOM.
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
      {/* Invisible path: used only to measure the static arrow's position. */}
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
        // Second, light stroke down the center: distinguishes the selected wire
        // from the nodes' accent (design section 7).
        <path
          d={path}
          style={{ stroke: "var(--accent-ink)", strokeWidth: 1, fill: "none" }}
          pointerEvents="none"
        />
      )}
      {live && !reducedMotion && (
        // Three dots travel along the wire, spaced one-third of the path apart
        // (design section 7). Their direction comes from the current's sign.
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
        // Reduced motion: show a static arrow on the wire (design section 5).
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
