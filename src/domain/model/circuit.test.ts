import { beforeEach, describe, expect, it } from "vitest"

import { getSpec } from "../catalog"
import type { NumberField } from "../catalog/types"
import {
  addComponent,
  connect,
  createCircuit,
  moveComponent,
  removeComponent,
  rotateComponent,
  toggleSwitch,
  updateComponent,
} from "./circuit"
import { resetIds } from "./ids"
import type { Circuit, Wire } from "./types"

function batteryAndResistor(): Circuit {
  const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
  return addComponent(withBattery, { type: "resistor", x: 160, y: 0 })
}

function resistanceField(): NumberField {
  const field = getSpec("resistor").fields.find(
    (candidate) => candidate.kind === "number" && candidate.key === "resistance"
  )
  if (field === undefined || field.kind !== "number") {
    throw new Error("el spec de la resistencia debe declarar el campo resistance")
  }
  return field
}

describe("addComponent", () => {
  beforeEach(() => {
    resetIds()
  })

  it("copia spec.defaults y spec.label", () => {
    const circuit = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const component = circuit.components[0]
    expect(component?.props).toEqual(getSpec("battery").defaults)
    expect(component?.label).toBe(getSpec("battery").label)
  })

  it("sufija « 2» cuando ya hay otra del mismo tipo", () => {
    const first = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const second = addComponent(first, { type: "battery", x: 160, y: 0 })
    expect(second.components[1]?.label).toBe("Pila 2")
  })
})

describe("connect", () => {
  beforeEach(() => {
    resetIds()
  })

  const source: Wire["source"] = { componentId: "battery_1", terminalId: "a" }
  const target: Wire["source"] = { componentId: "resistor_2", terminalId: "a" }

  it("rechaza un bucle al mismo borne", () => {
    const circuit = batteryAndResistor()
    const result = connect(circuit, source, source)
    expect(result.wires).toHaveLength(0)
    expect(result).toEqual(circuit)
  })

  it("rechaza un duplicado en dirección inversa", () => {
    const connected = connect(batteryAndResistor(), source, target)
    expect(connected.wires).toHaveLength(1)
    const duplicate = connect(connected, target, source)
    expect(duplicate.wires).toHaveLength(1)
    expect(duplicate).toEqual(connected)
  })

  it("rechaza un extremo que no existe", () => {
    const circuit = batteryAndResistor()
    const missing: Wire["source"] = { componentId: "resistor_9", terminalId: "a" }
    const result = connect(circuit, source, missing)
    expect(result.wires).toHaveLength(0)
    expect(result).toEqual(circuit)
  })
})

describe("removeComponent", () => {
  beforeEach(() => {
    resetIds()
  })

  it("elimina los cables incidentes", () => {
    const circuit = batteryAndResistor()
    const connected = connect(
      circuit,
      { componentId: "battery_1", terminalId: "a" },
      {
        componentId: "resistor_2",
        terminalId: "a",
      }
    )
    const result = removeComponent(connected, "resistor_2")
    expect(result.components.map((component) => component.id)).toEqual(["battery_1"])
    expect(result.wires).toHaveLength(0)
  })
})

describe("updateComponent", () => {
  beforeEach(() => {
    resetIds()
  })

  it("recorta con los min y max del field del spec", () => {
    const field = resistanceField()
    expect(field.min).toBe(1)
    expect(field.max).toBe(100000)
    const circuit = addComponent(createCircuit(), { type: "resistor", x: 0, y: 0 })
    const low = updateComponent(circuit, "resistor_1", { props: { resistance: 0 } })
    expect(low.components[0]?.props).toEqual({ resistance: field.min })
    const high = updateComponent(circuit, "resistor_1", { props: { resistance: 9e9 } })
    expect(high.components[0]?.props).toEqual({ resistance: field.max })
  })
})

describe("rotateComponent", () => {
  beforeEach(() => {
    resetIds()
  })

  it("no cambia la rotación de una unión", () => {
    const circuit = addComponent(createCircuit(), { type: "junction", x: 0, y: 0 })
    const rotated = rotateComponent(circuit, "junction_1")
    expect(rotated.components[0]?.rotation).toBe(0)
    expect(rotated).toEqual(circuit)
  })

  it("suma 90 grados en sentido horario", () => {
    const circuit = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    expect(rotateComponent(circuit, "battery_1").components[0]?.rotation).toBe(90)
  })
})

describe("moveComponent", () => {
  beforeEach(() => {
    resetIds()
  })

  it("mueve el centro y snapea a la cuadrícula", () => {
    const circuit = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const moved = moveComponent(circuit, "battery_1", 170, 35)
    expect(moved.components[0]?.x).toBe(176)
    expect(moved.components[0]?.y).toBe(32)
  })
})

describe("toggleSwitch", () => {
  beforeEach(() => {
    resetIds()
  })

  it("invierte closed y no toca otros tipos", () => {
    const circuit = addComponent(createCircuit(), { type: "switch", x: 0, y: 0 })
    const opened = toggleSwitch(circuit, "switch_1")
    expect(opened.components[0]?.props).toEqual({ closed: false })
    expect(toggleSwitch(opened, "switch_1").components[0]?.props).toEqual({ closed: true })

    const other = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    expect(toggleSwitch(other, "battery_1")).toEqual(other)
  })
})
