import { beforeEach, describe, expect, it } from "vitest"

import { getSpec } from "@/domain/catalog"
import { addComponent, connect, createCircuit } from "@/domain/model/circuit"
import { snap } from "@/domain/model/geometry"
import { resetIds } from "@/domain/model/ids"
import type { Circuit, CircuitComponent } from "@/domain/model/types"
import {
  canConnect,
  connectsSamePair,
  droppedComponentType,
  endpointOf,
  placementAtViewCenter,
  snappedCenter,
  toFlowRect,
} from "@/editor/canvasModel"

function batteryAndResistor(): { circuit: Circuit; battery: CircuitComponent } {
  resetIds()
  const withBattery = addComponent(createCircuit(), {
    type: "battery",
    x: 0,
    y: 0,
    props: { voltage: 10 },
  })
  const battery = withBattery.components[0]
  if (battery === undefined) {
    throw new Error("falta la pila")
  }
  const circuit = addComponent(withBattery, {
    type: "resistor",
    x: 160,
    y: 0,
    props: { resistance: 100 },
  })
  return { circuit, battery }
}

beforeEach(() => {
  resetIds()
})

describe("tipos y geometría del lienzo", () => {
  it("reconoce solo tipos del catálogo", () => {
    expect(droppedComponentType("battery")).toBe("battery")
    expect(droppedComponentType("lamp")).toBe("lamp")
    expect(droppedComponentType("capacitor")).toBeNull()
    expect(droppedComponentType("toString")).toBeNull()
  })

  it("convierte una esquina arrastrada al centro snapeado", () => {
    const { battery } = batteryAndResistor()
    const center = snappedCenter(battery, { x: 5, y: 5 })
    expect(center.x % 16).toBe(0)
    expect(center.y % 16).toBe(0)
    expect(center.x).toBe(snap(5 + getSpec("battery").size.width / 2))
  })

  it("proyecta rectángulos incluso si la proyección invierte el eje", () => {
    const rect = { left: 10, right: 50, top: 20, bottom: 60, width: 40, height: 40 }
    expect(toFlowRect(rect, (point) => ({ x: point.x * 2, y: point.y * 2 }))).toEqual({
      x: 20,
      y: 40,
      width: 80,
      height: 80,
    })
    expect(toFlowRect(rect, (point) => ({ x: -point.x, y: -point.y }))).toEqual({
      x: -50,
      y: -60,
      width: 40,
      height: 40,
    })
  })
})

describe("bornes y cables válidos", () => {
  it("resuelve un borne existente y rechaza nodos o terminales inexistentes", () => {
    const { circuit } = batteryAndResistor()
    expect(endpointOf(circuit, "battery_1", "b")).toEqual({
      componentId: "battery_1",
      terminalId: "b",
    })
    expect(endpointOf(circuit, "battery_1", null)).toBeNull()
    expect(endpointOf(circuit, "battery_1", "z")).toBeNull()
    expect(endpointOf(circuit, "missing", "a")).toBeNull()
  })

  it("reconoce el mismo par de bornes en cualquier dirección", () => {
    const { circuit } = batteryAndResistor()
    const wired = connect(
      circuit,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    const wire = wired.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    const source = { componentId: "battery_1", terminalId: "b" as const }
    const target = { componentId: "resistor_2", terminalId: "a" as const }
    expect(connectsSamePair(wire, source, target)).toBe(true)
    expect(connectsSamePair(wire, target, source)).toBe(true)
    expect(connectsSamePair(wire, source, { componentId: "resistor_2", terminalId: "b" })).toBe(
      false
    )
  })

  it("aplica las reglas de conexión inválida", () => {
    const { circuit } = batteryAndResistor()
    expect(
      canConnect(circuit, {
        source: "battery_1",
        sourceHandle: "b",
        target: "resistor_2",
        targetHandle: "a",
      })
    ).toBe(true)
    expect(
      canConnect(circuit, {
        source: "battery_1",
        sourceHandle: "b",
        target: "battery_1",
        targetHandle: "b",
      })
    ).toBe(false)
    expect(
      canConnect(circuit, {
        source: "battery_1",
        sourceHandle: "b",
        target: "missing",
        targetHandle: "a",
      })
    ).toBe(false)
    expect(
      canConnect(circuit, {
        source: "battery_1",
        sourceHandle: "z",
        target: "resistor_2",
        targetHandle: "a",
      })
    ).toBe(false)

    const wired = connect(
      circuit,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    expect(
      canConnect(wired, {
        source: "resistor_2",
        sourceHandle: "a",
        target: "battery_1",
        targetHandle: "b",
      })
    ).toBe(false)
  })
})

describe("colocación por clic", () => {
  const viewport = { left: 0, right: 800, top: 0, bottom: 600, width: 800, height: 600 }
  const identity = (point: { x: number; y: number }) => point

  it("usa el centro visible cuando está libre", () => {
    const position = placementAtViewCenter("battery", createCircuit(), viewport, null, identity)
    expect(position).toEqual({ x: 400, y: 304 })
  })

  it("evita componentes existentes y la tarjeta del tutorial", () => {
    const occupied = addComponent(createCircuit(), {
      type: "battery",
      x: 400,
      y: 304,
      props: { voltage: 9 },
    })
    const moved = placementAtViewCenter("battery", occupied, viewport, null, identity)
    expect(moved).not.toEqual({ x: 400, y: 304 })

    const card = { left: 200, right: 600, top: 200, bottom: 500, width: 400, height: 300 }
    const blocked = placementAtViewCenter("battery", createCircuit(), viewport, card, identity)
    expect(blocked).not.toEqual({ x: 400, y: 304 })
  })
})
