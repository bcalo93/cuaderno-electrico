import { Position } from "@xyflow/react"
import { describe, expect, it } from "vitest"

import {
  arrowPoseOf,
  assembleWirePath,
  handleDirection,
  loopDuration,
  middleOf,
  roundedJoin,
  shift,
  towards,
  wireAppearance,
  WIRE_WIDTH,
} from "@/editor/edges/wireEdgeModel"

describe("duración y apariencia del cable", () => {
  it("limita la vuelta de los puntos entre 0,45 y 3,5 s", () => {
    expect(loopDuration(0)).toBe(3.5)
    expect(loopDuration(0.1)).toBe(3.5)
    expect(loopDuration(0.5)).toBe(1.6)
    expect(loopDuration(1)).toBe(0.8)
    expect(loopDuration(2)).toBe(0.45)
    expect(loopDuration(100)).toBe(0.45)
  })

  it("deja el cable en reposo si la corriente es despreciable", () => {
    expect(wireAppearance(0, false)).toMatchObject({
      live: false,
      forward: true,
      stroke: "var(--wire)",
      strokeWidth: WIRE_WIDTH,
    })
    expect(wireAppearance(-0.005, false).live).toBe(false)
  })

  it("colorea y engrosa el cable con corriente, respetando el sentido y la selección", () => {
    expect(wireAppearance(-0.8, false)).toMatchObject({
      live: true,
      forward: false,
      stroke: "var(--current)",
    })
    expect(wireAppearance(0.8, false).strokeWidth).toBeCloseTo(WIRE_WIDTH + 0.8)
    expect(wireAppearance(10, false).strokeWidth).toBe(WIRE_WIDTH + 1.5)
    expect(wireAppearance(0.8, true).stroke).toBe("var(--accent)")
  })
})

describe("geometría del cable", () => {
  const path = {
    getTotalLength: () => 100,
    getPointAtLength: (length: number) => ({ x: length, y: length / 2 }),
  } as unknown as SVGPathElement

  it("calcula la flecha en el punto medio y la gira según el sentido", () => {
    const forward = arrowPoseOf(path, true)
    expect(forward.x).toBe(50)
    expect(forward.y).toBe(25)
    expect(forward.angle).toBeCloseTo((Math.atan2(1, 2) * 180) / Math.PI)
    expect(arrowPoseOf(path, false).angle).toBeCloseTo(forward.angle + 180)
  })

  it("mapea los cuatro lados del borne a una dirección", () => {
    expect(handleDirection(Position.Left)).toEqual({ x: -1, y: 0 })
    expect(handleDirection(Position.Right)).toEqual({ x: 1, y: 0 })
    expect(handleDirection(Position.Top)).toEqual({ x: 0, y: -1 })
    expect(handleDirection(Position.Bottom)).toEqual({ x: 0, y: 1 })
  })

  it("desplaza puntos y calcula aproximaciones a una esquina", () => {
    expect(shift({ x: 1, y: 2 }, { x: 3, y: -1 })).toEqual({ x: 4, y: 1 })
    expect(towards({ x: 0, y: 0 }, { x: 10, y: 0 }, 4)).toEqual({ x: 4, y: 0 })
    expect(towards({ x: 0, y: 0 }, { x: 0, y: 0 }, 4)).toEqual({ x: 0, y: 0 })
  })

  it("redondea la esquina y extrae el tramo central del camino", () => {
    expect(roundedJoin({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 })).toContain("Q 10 0")
    expect(middleOf("M 0 0 L 10 0 L 10 10 L 20 10")).toBe("L 10 0 L 10 10 ")
    expect(middleOf("M 0 0 L 10 0")).toBe("")
    expect(middleOf("sin tramos")).toBe("")
  })

  it("deja el camino base cuando no hay desplazamiento", () => {
    expect(
      assembleWirePath(
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 0, y: 0 },
        Position.Right,
        Position.Left,
        "M 0 0 L 100 0"
      )
    ).toBe("M 0 0 L 100 0")
  })

  it("cose los extremos desplazados a los bornes originales", () => {
    const pathWithOffset = assembleWirePath(
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 0, y: 20 },
      Position.Right,
      Position.Left,
      "M 0 20 L 50 20 L 100 20"
    )
    expect(pathWithOffset.startsWith("M 0 0")).toBe(true)
    expect(pathWithOffset.endsWith("L 100 0")).toBe(true)
    expect(pathWithOffset).toContain("L 50 20")
    expect(pathWithOffset).toContain("Q")
  })
})
