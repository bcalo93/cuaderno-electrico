import { getSpec } from "@/domain/catalog"
import { snap } from "@/domain/model/geometry"
import type { Point } from "@/domain/model/geometry"
import type { ComponentType } from "@/domain/model/types"

/** Rectangle in flow coordinates, positioned by its top-left corner. */
export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** Component box derived from its center and catalog size. */
export function boxOfComponent(component: { type: ComponentType; x: number; y: number }): Rect {
  return boxAround({ x: component.x, y: component.y }, component.type)
}

/** Box occupied by a component of this type at this center. */
export function boxAround(center: Point, type: ComponentType): Rect {
  const { width, height } = getSpec(type).size
  return { x: center.x - width / 2, y: center.y - height / 2, width, height }
}

/** Strict intersection: boxes that only touch do not overlap. */
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

/** Whether `inner` fits entirely inside `outer`. */
export function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  )
}

/** Rectangle expanded vertically only (upward and downward). */
export function growVertical(rect: Rect, amount: number): Rect {
  return { x: rect.x, y: rect.y - amount, width: rect.width, height: rect.height + 2 * amount }
}

/** Distance for each placement step (architecture section 11). */
export const CLICK_SHIFT = 24

/**
 * Vertical clearance, in screen pixels, around the tutorial card when placing
 * a component by clicking. The card height varies: it grows when the step
 * changes and when «Te espero» is replaced by help text (design section 14),
 * and the canvas moves down when the status banner appears (design section 11).
 * Without this clearance, a component safely placed during step 2 ends up
 * covered by the card in step 4, blocking «Cierra el circuito» (defect D1).
 */
export const CARD_CLEARANCE_PX = 160

/** Number of 24 px rings to search around the center before giving up. */
const MAX_RINGS = 8

export interface ClickPlacement {
  type: ComponentType
  /** Visible canvas center: the preferred point (architecture section 11). */
  preferred: Point
  /** Boxes already occupied by circuit components. */
  taken: readonly Rect[]
  /** Areas covered by overlays, such as the tutorial card (design section 14). */
  blocked?: readonly Rect[]
  /** Visible canvas area, in flow coordinates. */
  visible?: Rect
}

/** Candidates in 24 px rings around the center, in deterministic order. */
function* candidates(preferred: Point): Generator<Point> {
  for (let ring = 0; ring <= MAX_RINGS; ring += 1) {
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) {
          continue
        }
        yield {
          x: snap(preferred.x + dx * CLICK_SHIFT),
          y: snap(preferred.y + dy * CLICK_SHIFT),
        }
      }
    }
  }
}

/**
 * Placement for a component added by clicking (architecture section 11): use
 * the visible canvas center if it is free; otherwise, use the nearest free
 * location in 24 px increments. A point is occupied if its box overlaps
 * another component's box (covering its terminals) or falls under the tutorial
 * card (design section 14).
 */
export function findClickPlacement(input: ClickPlacement): Point {
  const blocked = input.blocked ?? []
  const isFree = (center: Point): boolean => {
    const box = boxAround(center, input.type)
    return (
      !input.taken.some((taken) => overlaps(box, taken)) &&
      !blocked.some((zone) => overlaps(box, zone))
    )
  }
  const isReachable = (center: Point): boolean => {
    const box = boxAround(center, input.type)
    return input.visible === undefined || contains(input.visible, box)
  }

  let fallback: Point | null = null
  for (const center of candidates(input.preferred)) {
    if (!isFree(center)) {
      continue
    }
    if (isReachable(center)) {
      return center
    }
    // Free but outside the visible area: keep it as a fallback if nothing inside is free.
    fallback ??= center
  }
  return (
    fallback ?? {
      x: snap(input.preferred.x + CLICK_SHIFT),
      y: snap(input.preferred.y + CLICK_SHIFT),
    }
  )
}
