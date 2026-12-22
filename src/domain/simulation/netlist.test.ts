import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit } from "../model/types"
import { buildNetlist, isShorted, R_WIRE } from "./netlist"
import type { Netlist, NetlistBranch } from "./types"

function branchOf(netlist: Netlist, id: string): NetlistBranch {
  const branch = netlist.branches.find((candidate) => candidate.id === id)
  if (branch === undefined) {
    throw new Error(`falta la rama ${id}`)
  }
  return branch
}

function ohmsOf(netlist: Netlist, id: string): number {
  const branch = branchOf(netlist, id)
  if (branch.kind !== "resistance") {
    throw new Error(`la rama ${id} no es de resistencia`)
  }
  return branch.ohms
}

function sourceOf(
  netlist: Netlist,
  id: string
): Extract<NetlistBranch, { kind: "voltage-source" }> {
  const branch = branchOf(netlist, id)
  if (branch.kind !== "voltage-source") {
    throw new Error(`la rama ${id} no es fuente`)
  }
  return branch
}

function batteryAndResistorWithTwoWires(): Circuit {
  const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
  const withResistor = addComponent(withBattery, {
    type: "resistor",
    x: 160,
    y: 0,
    props: { resistance: 10 },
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

function batterySwitchedLoop(closed: boolean): Circuit {
  const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
  const withSwitch = addComponent(withBattery, {
    type: "switch",
    x: 160,
    y: 0,
    props: { closed },
  })
  const out = connect(
    withSwitch,
    { componentId: "battery_1", terminalId: "a" },
    { componentId: "switch_2", terminalId: "a" }
  )
  return connect(
    out,
    { componentId: "switch_2", terminalId: "b" },
    { componentId: "battery_1", terminalId: "b" }
  )
}

describe("buildNetlist", () => {
  beforeEach(() => {
    resetIds()
  })

  it("pila y resistencia con dos cables: nodos y ramas de resistencia R_WIRE", () => {
    const circuit = batteryAndResistorWithTwoWires()
    const netlist = buildNetlist(circuit)

    expect(netlist.nodes.length).toBeGreaterThanOrEqual(2)

    const resistorBranches = netlist.branches.filter(
      (branch) => branch.kind === "resistance" && branch.ohms === 10
    )
    expect(resistorBranches).toHaveLength(1)
    expect(ohmsOf(netlist, "resistor_2")).toBe(10)

    expect(ohmsOf(netlist, "wire_3")).toBe(R_WIRE)
    expect(ohmsOf(netlist, "wire_4")).toBe(R_WIRE)

    expect(isShorted(circuit)).toBe(false)
    expect(netlist.shortedSources).toEqual([])
  })

  it("punto de unión: sus cuatro bornes comparten nodo", () => {
    const circuit = addComponent(createCircuit(), { type: "junction", x: 0, y: 0 })
    const netlist = buildNetlist(circuit)

    const shared = netlist.nodeByTerminal["junction_1:n"]
    expect(shared).toBeDefined()
    expect(netlist.nodeByTerminal["junction_1:e"]).toBe(shared)
    expect(netlist.nodeByTerminal["junction_1:s"]).toBe(shared)
    expect(netlist.nodeByTerminal["junction_1:w"]).toBe(shared)
  })

  it("interruptor abierto no genera rama", () => {
    const circuit = addComponent(createCircuit(), {
      type: "switch",
      x: 0,
      y: 0,
      props: { closed: false },
    })
    expect(buildNetlist(circuit).branches).toEqual([])
  })

  it("interruptor cerrado genera una rama de resistencia R_WIRE", () => {
    const circuit = addComponent(createCircuit(), {
      type: "switch",
      x: 0,
      y: 0,
      props: { closed: true },
    })
    const netlist = buildNetlist(circuit)
    expect(netlist.branches).toHaveLength(1)
    expect(ohmsOf(netlist, "switch_1")).toBe(R_WIRE)
  })

  it("voltímetro: no genera rama", () => {
    const circuit = addComponent(createCircuit(), { type: "voltmeter", x: 0, y: 0 })
    const netlist = buildNetlist(circuit)

    expect(netlist.branches).toEqual([])
    expect(netlist.nodeByTerminal["voltmeter_1:a"]).toBeDefined()
    expect(netlist.nodeByTerminal["voltmeter_1:b"]).toBeDefined()
  })

  it("la referencia es el borne a del primer rol voltage-source", () => {
    // The ammeter comes first, but its role is not voltage-source.
    const withAmmeter = addComponent(createCircuit(), { type: "ammeter", x: 0, y: 0 })
    const circuit = addComponent(withAmmeter, { type: "battery", x: 160, y: 0 })
    const netlist = buildNetlist(circuit)

    expect(netlist.nodeByTerminal["battery_2:a"]).toBe(0)
    expect(netlist.nodeByTerminal["ammeter_1:a"]).toBeGreaterThan(0)
  })

  it("el sello del netlist sigue la polaridad de la columna Netlist", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const circuit = addComponent(withBattery, { type: "ammeter", x: 160, y: 0 })
    const netlist = buildNetlist(circuit)

    // Battery: positive terminal b, negative terminal a.
    const battery = sourceOf(netlist, "battery_1")
    expect(battery.volts).toBe(9)
    expect(battery.plus).toBe(netlist.nodeByTerminal["battery_1:b"])
    expect(battery.minus).toBe(netlist.nodeByTerminal["battery_1:a"])

    // Ammeter: 0 V source with the stamp polarity reversed.
    const ammeter = sourceOf(netlist, "ammeter_2")
    expect(ammeter.volts).toBe(0)
    expect(ammeter.plus).toBe(netlist.nodeByTerminal["ammeter_2:a"])
    expect(ammeter.minus).toBe(netlist.nodeByTerminal["ammeter_2:b"])
  })
})

describe("cables entre bornes de la misma unión", () => {
  beforeEach(() => {
    resetIds()
  })

  it("un cable entre dos bornes de la misma unión no genera rama", () => {
    const withJunction = addComponent(createCircuit(), { type: "junction", x: 0, y: 0 })
    const circuit = connect(
      withJunction,
      { componentId: "junction_1", terminalId: "n" },
      { componentId: "junction_1", terminalId: "e" }
    )

    const netlist = buildNetlist(circuit)
    expect(netlist.nodeByTerminal["junction_1:n"]).toBe(netlist.nodeByTerminal["junction_1:e"])
    expect(netlist.branches).toEqual([])
    expect(isShorted(circuit)).toBe(false)
  })

  it("un cable con un extremo inexistente no tiene nodo", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const circuit: Circuit = {
      ...withBattery,
      wires: [
        {
          id: "wire_2",
          source: { componentId: "battery_1", terminalId: "b" },
          target: { componentId: "missing_9", terminalId: "a" },
        },
      ],
    }

    expect(() => buildNetlist(circuit)).toThrow("borne sin nodo: missing_9:a")
  })
})

describe("isShorted", () => {
  beforeEach(() => {
    resetIds()
  })

  it("pila con los bornes unidos por un solo cable", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const circuit = connect(
      withBattery,
      { componentId: "battery_1", terminalId: "a" },
      { componentId: "battery_1", terminalId: "b" }
    )
    expect(isShorted(circuit)).toBe(true)
  })

  it("una fuente unida solo por cables y conductores es cortocircuito", () => {
    expect(isShorted(batterySwitchedLoop(true))).toBe(true)
  })

  it("una resistencia o un rol open en el camino lo evitan", () => {
    // The open switch breaks the path of conductors and wires.
    expect(isShorted(batterySwitchedLoop(false))).toBe(false)

    // A resistor is not an edge in the short-circuit graph.
    expect(isShorted(batteryAndResistorWithTwoWires())).toBe(false)
  })
})
