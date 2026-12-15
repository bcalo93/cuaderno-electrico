import { beforeEach, describe, expect, it } from "vitest"

import { nextId, resetIds, seedIds } from "./ids"
import type { Circuit, CircuitComponent, Wire } from "./types"

const battery: CircuitComponent = {
  id: "battery_3",
  type: "battery",
  x: 0,
  y: 0,
  rotation: 0,
  label: "Pila",
  props: { voltage: 9 },
}

const wire: Wire = {
  id: "ex1_bat",
  source: { componentId: "battery_3", terminalId: "a" },
  target: { componentId: "battery_3", terminalId: "b" },
}

describe("seedIds", () => {
  beforeEach(() => {
    resetIds()
  })

  it("no reutiliza un id existente", () => {
    const circuit: Circuit = { components: [battery], wires: [wire] }
    seedIds(circuit)
    expect(nextId("battery")).toBe("battery_4")
    expect(nextId("wire")).toBe("wire_5")
  })

  it("un id sin sufijo numérico no aporta al contador", () => {
    const circuit: Circuit = { components: [], wires: [wire] }
    seedIds(circuit)
    expect(nextId("battery")).toBe("battery_1")
  })

  it("un sufijo menor que el máximo ya visto no retrocede el contador", () => {
    const newer: CircuitComponent = { ...battery, id: "battery_5" }
    const older: CircuitComponent = { ...battery, id: "battery_2" }
    seedIds({ components: [newer, older], wires: [] })

    expect(nextId("battery")).toBe("battery_6")
  })
})
