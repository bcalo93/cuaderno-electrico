import { describe, expect, it } from "vitest"

import type { NumberField } from "@/domain/catalog/types"
import {
  clampToField,
  displayValue,
  formatNumberText,
  LOG_SLIDER_STEPS,
  parseNumberText,
  sliderPositionOf,
  sliderValue,
  snapToStep,
} from "@/editor/inspector/numberField"

const voltage: NumberField = {
  kind: "number",
  key: "voltage",
  label: "Voltaje",
  unit: "V",
  min: 1,
  max: 24,
  step: 0.5,
  scale: "linear",
}

const resistance: NumberField = {
  kind: "number",
  key: "resistance",
  label: "Resistencia",
  unit: "Ω",
  min: 1,
  max: 1000,
  step: 1,
  scale: "log",
}

describe("formato y parseo del campo numérico", () => {
  it("muestra coma decimal y conserva enteros", () => {
    expect(formatNumberText(0.5)).toBe("0,5")
    expect(formatNumberText(10)).toBe("10")
  })

  it("acepta coma o punto, con espacios alrededor", () => {
    expect(parseNumberText(" 2,5 ")).toBe(2.5)
    expect(parseNumberText("2.5")).toBe(2.5)
    expect(parseNumberText("-3")).toBe(-3)
  })

  it("rechaza vacío, texto no numérico e infinitos", () => {
    expect(parseNumberText("")).toBeNull()
    expect(parseNumberText("   ")).toBeNull()
    expect(parseNumberText("abc")).toBeNull()
    expect(parseNumberText("Infinity")).toBeNull()
  })
})

describe("límites y pasos", () => {
  it("recorta al rango del campo", () => {
    expect(clampToField(voltage, 0)).toBe(1)
    expect(clampToField(voltage, 100)).toBe(24)
    expect(clampToField(voltage, 9)).toBe(9)
  })

  it("ancla el valor al paso tomando el mínimo como origen", () => {
    expect(snapToStep(voltage, 1)).toBe(1)
    expect(snapToStep(voltage, 10.3)).toBe(10.5)
    expect(snapToStep(resistance, 17)).toBe(17)
  })

  it("convierte -0 en 0 para mostrar", () => {
    expect(Object.is(displayValue(-0), 0)).toBe(true)
    expect(displayValue(-3)).toBe(-3)
  })
})

describe("slider", () => {
  it("mapea el mínimo y el máximo a los extremos", () => {
    expect(sliderPositionOf(resistance, 1)).toBe(0)
    expect(sliderPositionOf(resistance, 1000)).toBe(LOG_SLIDER_STEPS)
  })

  it("recorta el valor antes de calcular la posición", () => {
    expect(sliderPositionOf(resistance, 0)).toBe(0)
    expect(sliderPositionOf(resistance, 5000)).toBe(LOG_SLIDER_STEPS)
  })

  it("devuelve el valor logarítmico anclado al paso y dentro del rango", () => {
    expect(sliderValue(resistance, 0)).toBe(1)
    expect(sliderValue(resistance, LOG_SLIDER_STEPS)).toBe(1000)
    expect(sliderValue(resistance, 500)).toBeGreaterThan(1)
    expect(sliderValue(resistance, 500)).toBeLessThan(1000)
  })

  it("devuelve el valor lineal anclado al paso", () => {
    expect(sliderValue(voltage, 10.3)).toBe(10.5)
  })
})
