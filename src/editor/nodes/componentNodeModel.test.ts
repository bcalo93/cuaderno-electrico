import { Position } from "@xyflow/react"
import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, createCircuit } from "@/domain/model/circuit"
import { resetIds } from "@/domain/model/ids"
import type { CircuitComponent } from "@/domain/model/types"
import { simulate } from "@/domain/simulation/simulate"
import { anchor, batteryLevelOf, captionOf, handlePoint } from "@/editor/nodes/componentNodeModel"
import { litLampCircuit } from "@/test/fixtures"

function component(type: CircuitComponent["type"]): CircuitComponent {
  const added = addComponent(createCircuit(), { type, x: 0, y: 0 })
  const first = added.components[0]
  if (first === undefined) {
    throw new Error("falta el componente")
  }
  return first
}

beforeEach(() => {
  resetIds()
})

describe("etiqueta bajo el símbolo", () => {
  it("muestra magnitud para pila y resistencia, estado para interruptor", () => {
    const result = simulate(createCircuit())
    expect(captionOf(component("battery"), result)).toBe("9 V")
    expect(captionOf(component("resistor"), result)).toBe("100 Ω")
    const addedSwitch = addComponent(createCircuit(), {
      type: "switch",
      x: 0,
      y: 0,
      props: { closed: false },
    })
    const open = addedSwitch.components[0]
    if (open === undefined) {
      throw new Error("falta el interruptor")
    }
    expect(captionOf(open, result)).toBe("abierto")
    const addedClosed = addComponent(createCircuit(), {
      type: "switch",
      x: 0,
      y: 0,
      props: { closed: true },
    })
    const closed = addedClosed.components[0]
    if (closed === undefined) {
      throw new Error("falta el interruptor")
    }
    expect(captionOf(closed, result)).toBe("cerrado")
  })

  it("no muestra etiqueta para lámpara ni unión", () => {
    const result = simulate(createCircuit())
    expect(captionOf(component("lamp"), result)).toBeNull()
    expect(captionOf(component("junction"), result)).toBeNull()
  })

  it("usa la lectura del medidor o un guion si no existe", () => {
    const base = simulate(createCircuit())
    const ammeter = component("ammeter")
    const voltmeter = component("voltmeter")
    const withReadings = {
      ...base,
      meters: {
        [ammeter.id]: { kind: "ammeter" as const, value: 0.45 },
        [voltmeter.id]: { kind: "voltmeter" as const, value: null },
      },
    }
    expect(captionOf(ammeter, withReadings)).toBe("0,45 A")
    expect(captionOf(voltmeter, withReadings)).toBe("—")
    expect(captionOf(ammeter, base)).toBe("—")
  })
})

describe("nivel de pila y geometría del nodo", () => {
  it("calcula la fracción de voltaje y solo aplica a pilas", () => {
    const battery = component("battery")
    if (battery.type !== "battery") {
      throw new Error("se esperaba una pila")
    }
    expect(batteryLevelOf(battery)).toBeCloseTo(9 / 24)
    expect(batteryLevelOf(component("resistor"))).toBeUndefined()
    expect(batteryLevelOf({ ...battery, props: { voltage: 999 } })).toBe(1)
    expect(batteryLevelOf({ ...battery, props: { voltage: Number.POSITIVE_INFINITY } })).toBe(0)
  })

  it("ubica los bornes dentro de la caja del nodo", () => {
    const battery = component("battery")
    const left = handlePoint(battery, "a")
    const right = handlePoint(battery, "b")
    expect(right.x).toBeGreaterThan(left.x)
    expect(right.y).toBe(left.y)

    const vertical = { ...battery, rotation: 90 as const }
    expect(handlePoint(vertical, "a")).toEqual({ x: 60, y: -16 })
    expect(handlePoint(vertical, "b")).toEqual({ x: 60, y: 88 })

    const upsideDown = { ...battery, rotation: 270 as const }
    expect(handlePoint(upsideDown, "a")).toEqual({ x: 60, y: 88 })
    expect(handlePoint(upsideDown, "b")).toEqual({ x: 60, y: -16 })
  })

  it("elige el lado del ancla según el desplazamiento dominante", () => {
    expect(anchor(10, 0)).toBe(Position.Right)
    expect(anchor(-10, 0)).toBe(Position.Left)
    expect(anchor(0, 10)).toBe(Position.Bottom)
    expect(anchor(0, -10)).toBe(Position.Top)
  })
})

describe("integración con el circuito encendido", () => {
  it("una lámpara encendida sigue sin etiqueta y la pila conserva la suya", () => {
    const circuit = litLampCircuit()
    const result = simulate(circuit)
    const battery = circuit.components[0]
    const lamp = circuit.components[1]
    if (battery === undefined || lamp === undefined) {
      throw new Error("circuito incompleto")
    }
    expect(captionOf(battery, result)).toBe("10 V")
    expect(captionOf(lamp, result)).toBeNull()
  })
})
