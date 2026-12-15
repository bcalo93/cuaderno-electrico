import { getSpec } from "@/domain/catalog"
import { snap } from "@/domain/model/geometry"
import type { Point } from "@/domain/model/geometry"
import type { ComponentType } from "@/domain/model/types"

/** Rectángulo en coordenadas del flujo, por la esquina superior izquierda. */
export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** Caja de un componente, a partir de su centro y su tamaño de catálogo. */
export function boxOfComponent(component: { type: ComponentType; x: number; y: number }): Rect {
  return boxAround({ x: component.x, y: component.y }, component.type)
}

/** Caja que ocuparía un componente de ese tipo con ese centro. */
export function boxAround(center: Point, type: ComponentType): Rect {
  const { width, height } = getSpec(type).size
  return { x: center.x - width / 2, y: center.y - height / 2, width, height }
}

/** Intersección estricta: dos cajas que solo se tocan no se pisan. */
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

/** `inner` entra entero en `outer`. */
export function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  )
}

/** Rectángulo crecido solo en vertical (hacia arriba y hacia abajo). */
export function growVertical(rect: Rect, amount: number): Rect {
  return { x: rect.x, y: rect.y - amount, width: rect.width, height: rect.height + 2 * amount }
}

/** Distancia de cada paso de desplazamiento (arquitectura 11). */
export const CLICK_SHIFT = 24

/**
 * Holgura vertical, en px de pantalla, alrededor de la tarjeta del tutorial
 * al colocar con clic. La tarjeta es de alto variable: crece cuando cambia de
 * paso y cuando su línea «Te espero» se reemplaza por el texto de ayuda
 * (diseño 14), y el lienzo baja cuando aparece la franja de estado (diseño 11).
 * Sin esta holgura, un componente colocado a salvo en el paso 2 termina tapado
 * por la tarjeta en el paso 4 y bloquea «Cierra el circuito» (defecto D1).
 */
export const CARD_CLEARANCE_PX = 160

/** Pasos de 24 px que se prueban alrededor del centro antes de rendirse. */
const MAX_RINGS = 8

export interface ClickPlacement {
  type: ComponentType
  /** Centro visible del lienzo: el punto preferido (arquitectura 11). */
  preferred: Point
  /** Cajas ya ocupadas por los componentes del circuito. */
  taken: readonly Rect[]
  /** Zonas tapadas al clic, como la tarjeta del tutorial (diseño 14). */
  blocked?: readonly Rect[]
  /** Área visible del lienzo, en coordenadas del flujo. */
  visible?: Rect
}

/** Candidatos en anillos de 24 px alrededor del centro, en orden determinista. */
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
 * Dónde cae un componente agregado con clic (arquitectura 11): en el centro
 * visible del lienzo si está libre, y si no, en el lugar libre más cercano,
 * desplazado en pasos de 24 px. Un punto está ocupado si su caja se pisa con
 * la de otro componente (taparía sus bornes) o si queda bajo la tarjeta del
 * tutorial (diseño 14).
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
    // Libre pero fuera del área visible: se guarda y solo gana si dentro no hay.
    fallback ??= center
  }
  return (
    fallback ?? {
      x: snap(input.preferred.x + CLICK_SHIFT),
      y: snap(input.preferred.y + CLICK_SHIFT),
    }
  )
}
