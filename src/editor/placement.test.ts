import { describe, expect, it } from "vitest"

import { GRID, JUNCTION_SIZE, NODE_H, NODE_W } from "@/domain/model/constants"
import type { ComponentType } from "@/domain/model/types"

import {
  boxAround,
  boxOfComponent,
  CARD_CLEARANCE_PX,
  contains,
  findClickPlacement,
  growVertical,
  overlaps,
} from "./placement"
import type { Rect } from "./placement"

const preferred = { x: 320, y: 240 }

function isFree(
  point: { x: number; y: number },
  type: ComponentType,
  taken: readonly Rect[]
): boolean {
  const box = boxAround(point, type)
  return !taken.some((other) => overlaps(box, other))
}

describe("findClickPlacement", () => {
  it("usa el centro visible del lienzo cuando está libre", () => {
    const point = findClickPlacement({ type: "battery", preferred, taken: [] })
    expect(point).toEqual(preferred)
  })

  it("devuelve posiciones sobre la cuadrícula", () => {
    const point = findClickPlacement({
      type: "battery",
      preferred: { x: 323, y: 245 },
      taken: [boxAround({ x: 323, y: 245 }, "lamp")],
    })
    expect(point.x % GRID).toBe(0)
    expect(point.y % GRID).toBe(0)
  })

  it("desplaza el segundo clic para que las cajas no se pisen", () => {
    const first = findClickPlacement({ type: "battery", preferred, taken: [] })
    const taken = [boxOfComponent({ type: "battery", x: first.x, y: first.y })]
    const second = findClickPlacement({ type: "battery", preferred, taken })
    expect(isFree(second, "battery", taken)).toBe(true)
  })

  it("los clics consecutivos nunca se tapan entre sí", () => {
    const taken: Rect[] = []
    for (let i = 0; i < 8; i += 1) {
      const point = findClickPlacement({ type: "lamp", preferred, taken })
      expect(isFree(point, "lamp", taken)).toBe(true)
      taken.push(boxOfComponent({ type: "lamp", x: point.x, y: point.y }))
    }
  })

  it("un punto de unión no queda debajo de un nodo de 120x72", () => {
    const node = boxAround(preferred, "battery")
    const point = findClickPlacement({ type: "junction", preferred, taken: [node] })
    expect(overlaps(boxAround(point, "junction"), node)).toBe(false)
  })

  it("evita la zona tapada por la tarjeta del tutorial", () => {
    const card: Rect = { x: preferred.x - 180, y: preferred.y + 60, width: 360, height: 120 }
    const point = findClickPlacement({ type: "battery", preferred, taken: [], blocked: [card] })
    expect(overlaps(boxAround(point, "battery"), card)).toBe(false)
  })

  it("con la holgura, el componente no queda tapado cuando la tarjeta crece y el lienzo baja", () => {
    // The card grows from step 2 to step 4 when help text appears, and the
    // canvas moves down when the status banner appears (design section 11):
    // clearance keeps a click-placed component free when it is time to connect (D1).
    const card: Rect = { x: preferred.x - 180, y: preferred.y + 60, width: 360, height: 120 }
    const point = findClickPlacement({
      type: "battery",
      preferred,
      taken: [],
      blocked: [growVertical(card, CARD_CLEARANCE_PX)],
    })
    const cardLater: Rect = { ...card, y: card.y - 80, height: card.height + 80 }
    const box = boxAround(point, "battery")
    const boxLater: Rect = { ...box, y: box.y + 68 }
    expect(overlaps(boxLater, cardLater)).toBe(false)
  })

  it("no coloca bajo la tarjeta ni cuando el centro está ocupado a la vez", () => {
    const card: Rect = { x: preferred.x - 180, y: preferred.y - 40, width: 360, height: 160 }
    const node = boxAround(preferred, "battery")
    const point = findClickPlacement({ type: "battery", preferred, taken: [node], blocked: [card] })
    expect(overlaps(boxAround(point, "battery"), card)).toBe(false)
    expect(isFree(point, "battery", [node])).toBe(true)
  })

  it("prefiere posiciones dentro del área visible", () => {
    const visible: Rect = { x: 0, y: 0, width: 480, height: 360 }
    const node = boxAround(preferred, "battery")
    const point = findClickPlacement({ type: "battery", preferred, taken: [node], visible })
    expect(contains(visible, boxAround(point, "battery"))).toBe(true)
  })

  it("usa como fallback un punto libre si no hay posiciones visibles", () => {
    const visible: Rect = { x: 0, y: 0, width: 16, height: 16 }
    const point = findClickPlacement({
      type: "battery",
      preferred: { x: 1000, y: 1000 },
      taken: [],
      visible,
    })

    expect(isFree(point, "battery", [])).toBe(true)
    expect(contains(visible, boxAround(point, "battery"))).toBe(false)
  })

  it("aun sin área visible devuelve un punto sin solapes", () => {
    const node = boxAround(preferred, "battery")
    const point = findClickPlacement({ type: "battery", preferred, taken: [node] })
    expect(isFree(point, "battery", [node])).toBe(true)
  })
})

describe("overlaps y contains", () => {
  it("dos cajas que solo se tocan no se pisan", () => {
    const a: Rect = { x: 0, y: 0, width: NODE_W, height: NODE_H }
    const b: Rect = { x: NODE_W, y: 0, width: NODE_W, height: NODE_H }
    expect(overlaps(a, b)).toBe(false)
  })

  it("una unión dentro de un nodo sí se pisa", () => {
    const node: Rect = { x: 0, y: 0, width: NODE_W, height: NODE_H }
    const junction: Rect = {
      x: (NODE_W - JUNCTION_SIZE) / 2,
      y: (NODE_H - JUNCTION_SIZE) / 2,
      width: JUNCTION_SIZE,
      height: JUNCTION_SIZE,
    }
    expect(overlaps(node, junction)).toBe(true)
  })

  it("contains exige que el interior entre entero", () => {
    const outer: Rect = { x: 0, y: 0, width: 200, height: 100 }
    expect(contains(outer, { x: 10, y: 10, width: 50, height: 50 })).toBe(true)
    expect(contains(outer, { x: 10, y: 10, width: 500, height: 50 })).toBe(false)
  })
})

describe("growVertical", () => {
  it("crece solo hacia arriba y hacia abajo", () => {
    const rect: Rect = { x: 100, y: 200, width: 360, height: 120 }
    expect(growVertical(rect, 160)).toEqual({ x: 100, y: 40, width: 360, height: 440 })
  })
})
