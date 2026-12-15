import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, createCircuit } from "@/domain/model/circuit"
import { resetIds } from "@/domain/model/ids"
import type { CircuitComponent } from "@/domain/model/types"
import { labelPatch, numberPatch, numericValueOf } from "@/editor/inspector/inspectorModel"

function onlyComponent(circuit: ReturnType<typeof createCircuit>): CircuitComponent {
  const component = circuit.components[0]
  if (component === undefined) {
    throw new Error("no se agregó el componente")
  }
  return component
}

function battery(props: { voltage: number } = { voltage: 9 }): CircuitComponent {
  return onlyComponent(addComponent(createCircuit(), { type: "battery", x: 0, y: 0, props }))
}

function resistor(resistance = 100): CircuitComponent {
  return onlyComponent(
    addComponent(createCircuit(), { type: "resistor", x: 0, y: 0, props: { resistance } })
  )
}

function lamp(resistance = 10, ratedVoltage = 9): CircuitComponent {
  return onlyComponent(
    addComponent(createCircuit(), {
      type: "lamp",
      x: 0,
      y: 0,
      props: { resistance, ratedVoltage },
    })
  )
}

function ammeter(): CircuitComponent {
  return onlyComponent(addComponent(createCircuit(), { type: "ammeter", x: 0, y: 0 }))
}

beforeEach(() => {
  resetIds()
})

describe("valor numérico visible", () => {
  it("lee solo los campos que existen para cada tipo", () => {
    expect(numericValueOf(battery({ voltage: 9 }), "voltage")).toBe(9)
    expect(numericValueOf(battery(), "resistance")).toBeNull()
    expect(numericValueOf(resistor(100), "resistance")).toBe(100)
    expect(numericValueOf(resistor(), "voltage")).toBeNull()
    expect(numericValueOf(lamp(10, 9), "resistance")).toBe(10)
    expect(numericValueOf(lamp(10, 9), "ratedVoltage")).toBe(9)
    expect(numericValueOf(lamp(), "voltage")).toBeNull()
    expect(numericValueOf(ammeter(), "voltage")).toBeNull()
  })
})

describe("patch de campos numéricos", () => {
  it("devuelve el patch solo cuando el valor cambia", () => {
    const component = battery({ voltage: 9 })
    expect(numberPatch(component, "voltage", 9)).toBeNull()
    expect(numberPatch(component, "voltage", 12)).toEqual({ props: { voltage: 12 } })
    expect(numberPatch(component, "resistance", 12)).toBeNull()
    expect(numberPatch(resistor(100), "resistance", 200)).toEqual({
      props: { resistance: 200 },
    })
  })

  it("cubre resistencia y tensión nominal de la lámpara", () => {
    const component = lamp(10, 9)
    expect(numberPatch(component, "resistance", 20)).toEqual({ props: { resistance: 20 } })
    expect(numberPatch(component, "ratedVoltage", 12)).toEqual({
      props: { ratedVoltage: 12 },
    })
    expect(numberPatch(component, "resistance", 10)).toBeNull()
    expect(numberPatch(component, "ratedVoltage", 9)).toBeNull()
    expect(numberPatch(component, "voltage", 9)).toBeNull()
  })

  it("ignora componentes sin campos numéricos y claves ajenas", () => {
    expect(numberPatch(resistor(100), "voltage", 9)).toBeNull()
    expect(numberPatch(resistor(100), "resistance", 100)).toBeNull()
    expect(numberPatch(ammeter(), "voltage", 9)).toBeNull()
  })
})

describe("patch de etiqueta", () => {
  it("solo devuelve patch cuando el texto cambia", () => {
    const component = battery()
    expect(labelPatch(component, component.label)).toBeNull()
    expect(labelPatch(component, "Fuente")).toEqual({ label: "Fuente" })
  })
})
