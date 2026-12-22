import { describe, expect, it } from "vitest"

import { formatValue } from "./format"

describe("formatValue", () => {
  it('formatValue(4.5, "V") es «4,5 V»', () => {
    expect(formatValue(4.5, "V")).toBe("4,5 V")
  })

  it('formatValue(100, "Ω") es «100 Ω»', () => {
    expect(formatValue(100, "Ω")).toBe("100 Ω")
  })

  it("no muestra más de tres cifras significativas ni decimales de más", () => {
    expect(formatValue(0.45, "A")).toBe("0,45 A")
    expect(formatValue(4.5, "V")).toBe("4,5 V")
  })

  it("muestra como cero el ruido numérico alrededor de cero", () => {
    expect(formatValue(2.99e-13, "V")).toBe("0 V")
    expect(formatValue(-2.99e-13, "V")).toBe("0 V")
    expect(formatValue(-0, "A")).toBe("0 A")
  })

  it("lectura nula es «—»", () => {
    expect(formatValue(null, "A")).toBe("—")
  })

  it("una lectura negativa usa el mismo signo menos que la pila", () => {
    expect(formatValue(-0.45, "A")).toBe("\u22120,45 A")
    expect(formatValue(-12, "V")).toBe("\u221212 V")
  })
})
