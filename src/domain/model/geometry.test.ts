import { describe, expect, it } from "vitest"

import { rotatePoint, snap, terminalPosition } from "./geometry"
import type { CircuitComponent } from "./types"

const battery270: CircuitComponent = {
  id: "battery_1",
  type: "battery",
  x: 160,
  y: 200,
  rotation: 270,
  label: "Pila",
  props: { voltage: 9 },
}

describe("rotatePoint", () => {
  it("aplica las rotaciones de la tabla de geometría", () => {
    expect(rotatePoint({ x: 10, y: 0 }, 90)).toEqual({ x: 0, y: 10 })
    expect(rotatePoint({ x: 10, y: 0 }, 180)).toEqual({ x: -10, y: 0 })
    expect(rotatePoint({ x: 10, y: 0 }, 270)).toEqual({ x: 0, y: -10 })
    expect(rotatePoint({ x: 0, y: 10 }, 90)).toEqual({ x: -10, y: 0 })
  })
})

describe("terminalPosition", () => {
  it("pone el borne b de una pila con rotación 270 arriba del centro", () => {
    const position = terminalPosition(battery270, "b")
    expect(position.x).toBe(battery270.x)
    expect(position.y).toBeLessThan(battery270.y)
    expect(position).toEqual({ x: 160, y: 148 })
  })

  it("lanza si el borne no pertenece al componente", () => {
    expect(() => terminalPosition(battery270, "n")).toThrow(
      "Terminal n does not belong to component battery_1"
    )
  })
})

describe("snap", () => {
  it("redondea al múltiplo de la cuadrícula más cercano", () => {
    expect(snap(23)).toBe(16)
    expect(snap(24)).toBe(32)
    expect(snap(-8)).toBe(0)
  })
})
