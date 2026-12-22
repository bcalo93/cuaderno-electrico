import { describe, expect, it } from "vitest"

import type { SimulationResult } from "./interpret"
import { applyConvention } from "./convention"

function result(): SimulationResult {
  return {
    status: "ok",
    nodeVoltages: { "0": 0, "1": 9 },
    branches: [{ componentId: "lamp_1", current: 0.45, voltage: 4.5, power: 2.025 }],
    wireCurrents: { wire_1: 0.45, wire_2: -0.2 },
    lamps: { lamp_1: { brightness: 0.25, overdriven: false, burned: false } },
    meters: {
      ammeter_1: { kind: "ammeter", value: 0.45 },
      voltmeter_1: { kind: "voltmeter", value: null },
    },
    message: null,
  }
}

describe("applyConvention", () => {
  it("el modelo convencional devuelve el resultado del solver sin cambios", () => {
    const original = result()

    expect(applyConvention(original, "conventional")).toBe(original)
  })

  it("el modelo real invierte el signo de las lecturas, no el de la potencia", () => {
    const real = applyConvention(result(), "real")

    expect(real.branches).toEqual([
      { componentId: "lamp_1", current: -0.45, voltage: -4.5, power: 2.025 },
    ])
    expect(real.wireCurrents).toEqual({ wire_1: -0.45, wire_2: 0.2 })
    expect(real.meters).toEqual({
      ammeter_1: { kind: "ammeter", value: -0.45 },
      voltmeter_1: { kind: "voltmeter", value: null },
    })
  })

  it("el modelo real conserva potencias nodales, lámparas, estado y mensaje", () => {
    const original = result()

    const real = applyConvention(original, "real")

    expect(real.nodeVoltages).toBe(original.nodeVoltages)
    expect(real.lamps).toBe(original.lamps)
    expect(real.status).toBe(original.status)
    expect(real.message).toBe(original.message)
    expect(real.nodeVoltages).toEqual({ "0": 0, "1": 9 })
    expect(real.lamps["lamp_1"]?.brightness).toBe(0.25)
  })
})
