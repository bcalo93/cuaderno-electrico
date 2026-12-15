import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit } from "../model/types"
import { hasConductivePath, solveMna } from "./mna"
import { buildNetlist, terminalKey } from "./netlist"
import type { Netlist } from "./types"

/** Pila de 10 V, resistencia de 100 Ω y dos cables. */
function batteryAndResistorWithTwoWires(): Circuit {
  const withBattery = addComponent(createCircuit(), {
    type: "battery",
    x: 0,
    y: 0,
    props: { voltage: 10 },
  })
  const withResistor = addComponent(withBattery, {
    type: "resistor",
    x: 160,
    y: 0,
    props: { resistance: 100 },
  })
  const out = connect(
    withResistor,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "resistor_2", terminalId: "a" }
  )
  return connect(
    out,
    { componentId: "resistor_2", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

describe("solveMna", () => {
  beforeEach(() => {
    resetIds()
  })

  it("pila 10 V y resistencia 100 Ω: el sello da ≈ 0.1 A y el nodo positivo ≈ 10 V", () => {
    const circuit = batteryAndResistorWithTwoWires()
    const netlist = buildNetlist(circuit)
    const solution = solveMna(netlist)

    expect(solution.sourceCurrents["battery_1"]).toBeCloseTo(0.1, 2)

    const plusNode = netlist.nodeByTerminal[terminalKey("battery_1", "b")]
    expect(plusNode).toBeDefined()
    expect(solution.nodeVoltages[plusNode!]).toBeCloseTo(10, 2)
  })

  it("sin incógnitas devuelve la solución en cero", () => {
    const circuit = addComponent(createCircuit(), { type: "junction", x: 0, y: 0 })
    const netlist = buildNetlist(circuit)
    const solution = solveMna(netlist)

    expect(netlist.nodes).toEqual([0])
    expect(solution.nodeVoltages).toEqual([0])
    expect(solution.sourceCurrents).toEqual({})
  })

  it("omite los sellos del borne positivo cuando está en la referencia", () => {
    const netlist: Netlist = {
      nodes: [0, 1],
      nodeByTerminal: {},
      branches: [
        { kind: "resistance", id: "resistor", ohms: 100, a: 0, b: 1 },
        { kind: "voltage-source", id: "battery", volts: 10, plus: 0, minus: 1 },
      ],
      shortedSources: [],
    }

    const solution = solveMna(netlist)

    expect(solution.nodeVoltages).toEqual([0, -10])
    expect(solution.sourceCurrents.battery).toBeCloseTo(0.1, 2)
  })

  it("un amperímetro como primera fuente deja su borne positivo en la referencia", () => {
    const withAmmeter = addComponent(createCircuit(), { type: "ammeter", x: 0, y: 0 })
    const withBattery = addComponent(withAmmeter, {
      type: "battery",
      x: 160,
      y: 0,
      props: { voltage: 10 },
    })
    const withResistor = addComponent(withBattery, {
      type: "resistor",
      x: 320,
      y: 0,
      props: { resistance: 100 },
    })
    let circuit = connect(
      withResistor,
      { componentId: "battery_2", terminalId: "b" },
      { componentId: "resistor_3", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "resistor_3", terminalId: "b" },
      { componentId: "ammeter_1", terminalId: "b" }
    )
    circuit = connect(
      circuit,
      { componentId: "ammeter_1", terminalId: "a" },
      { componentId: "battery_2", terminalId: "a" }
    )

    const solution = solveMna(buildNetlist(circuit))

    expect(solution.sourceCurrents["battery_2"]).toBeCloseTo(0.1, 2)
    expect(solution.sourceCurrents["ammeter_1"]).toBeCloseTo(0.1, 2)
  })

  it("una rama inexistente no tiene camino conductivo", () => {
    const netlist = buildNetlist(batteryAndResistorWithTwoWires())
    expect(hasConductivePath(netlist, "missing")).toBe(false)
  })

  it("isla flotante: el conjunto suelto se aterriza y el sistema resuelve sin lanzar", () => {
    const withLoop = batteryAndResistorWithTwoWires()
    const circuit = addComponent(withLoop, {
      type: "resistor",
      x: 320,
      y: 160,
      props: { resistance: 100 },
    })
    const netlist = buildNetlist(circuit)

    const solution = solveMna(netlist)
    expect(solution.sourceCurrents["battery_1"]).toBeCloseTo(0.1, 2)
    for (const terminal of ["a", "b"] as const) {
      const node = netlist.nodeByTerminal[terminalKey("resistor_5", terminal)]
      expect(node).toBeDefined()
      expect(solution.nodeVoltages[node!]).toBeCloseTo(0, 2)
    }
  })
})
