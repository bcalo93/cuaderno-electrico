import { describe, expect, it } from "vitest"

import { realisticSymbols } from "./realistic"

const COMPONENT_TYPES = [
  "ammeter",
  "battery",
  "junction",
  "lamp",
  "resistor",
  "switch",
  "voltmeter",
]

describe("realisticSymbols", () => {
  it("cubre los siete componentes, sin agregar tipos", () => {
    expect(Object.keys(realisticSymbols).sort()).toEqual(COMPONENT_TYPES)
  })
})
