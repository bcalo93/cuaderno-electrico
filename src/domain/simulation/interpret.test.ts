import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit } from "../model/types"
import { interpret } from "./interpret"
import { buildNetlist, R_WIRE } from "./netlist"
import { simulate } from "./simulate"
import type { Netlist } from "./types"

const SHORT_MESSAGE =
  "Cortocircuito: la pila está unida por cables sin nada que limite la corriente. Agrega una lámpara o una resistencia en el camino."
const AMMETER_WARNING =
  "El amperímetro va en serie. En paralelo se comporta como un cable y puede cortocircuitar."
const VOLTMETER_WARNING = "El voltímetro va en paralelo. En serie no deja pasar la corriente."

describe("interpret", () => {
  beforeEach(() => {
    resetIds()
  })

  it("amperímetro en paralelo con otra rama: advertencia en el mensaje", () => {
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
    const withAmmeter = addComponent(withResistor, { type: "ammeter", x: 160, y: -120 })
    const wires = connect(
      connect(
        connect(
          connect(
            withAmmeter,
            { componentId: "battery_1", terminalId: "b" },
            { componentId: "resistor_2", terminalId: "a" }
          ),
          { componentId: "resistor_2", terminalId: "b" },
          { componentId: "battery_1", terminalId: "a" }
        ),
        { componentId: "ammeter_3", terminalId: "a" },
        { componentId: "resistor_2", terminalId: "a" }
      ),
      { componentId: "ammeter_3", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "b" }
    )

    const result = simulate(wires)
    expect(result.status).toBe("ok")
    expect(result.message).toBe(AMMETER_WARNING)
  })

  it("voltímetro en el único camino: advertencia de voltímetro en serie con status open", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const withLamp = addComponent(withBattery, { type: "lamp", x: 320, y: 0 })
    const withVoltmeter = addComponent(withLamp, { type: "voltmeter", x: 160, y: 0 })
    const firstWire = connect(
      withVoltmeter,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "voltmeter_3", terminalId: "a" }
    )
    const secondWire = connect(
      firstWire,
      { componentId: "voltmeter_3", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" }
    )
    const circuit = connect(
      secondWire,
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(circuit)
    expect(result.status).toBe("open")
    expect(result.message).toBe(VOLTMETER_WARNING)
  })

  it("el cortocircuito gana sobre la advertencia de medidor", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const withAmmeter = addComponent(withBattery, { type: "ammeter", x: 160, y: 0 })
    const shortWire = connect(
      withAmmeter,
      { componentId: "battery_1", terminalId: "a" },
      { componentId: "battery_1", terminalId: "b" }
    )
    const firstWire = connect(
      shortWire,
      { componentId: "ammeter_2", terminalId: "a" },
      { componentId: "battery_1", terminalId: "b" }
    )
    const circuit: Circuit = connect(
      firstWire,
      { componentId: "ammeter_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(circuit)
    expect(result.status).toBe("short")
    expect(result.message).toBe(SHORT_MESSAGE)
  })

  it("usa ceros cuando faltan lecturas en un netlist o solución parcial", () => {
    const circuit: Circuit = {
      components: [
        {
          id: "resistor_1",
          type: "resistor",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Resistencia",
          props: { resistance: 100 },
        },
        {
          id: "lamp_2",
          type: "lamp",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Lámpara",
          props: { resistance: 10, ratedVoltage: 9 },
        },
        {
          id: "ammeter_3",
          type: "ammeter",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Amperímetro",
          props: {},
        },
        {
          id: "voltmeter_4",
          type: "voltmeter",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Voltímetro",
          props: {},
        },
      ],
      wires: [
        {
          id: "wire_5",
          source: { componentId: "resistor_1", terminalId: "a" },
          target: { componentId: "resistor_1", terminalId: "b" },
        },
      ],
    }
    const netlist: Netlist = {
      nodes: [0, 1],
      nodeByTerminal: { "voltmeter_4:a": 0, "voltmeter_4:b": 0 },
      branches: [
        { kind: "resistance", id: "resistor_1", ohms: 100, a: 5, b: 6 },
        { kind: "voltage-source", id: "missing-source", volts: 0, plus: 7, minus: 8 },
      ],
      shortedSources: [],
    }

    const result = interpret(
      circuit,
      netlist,
      "ok",
      { nodeVoltages: [], sourceCurrents: {} },
      false
    )

    expect(result.nodeVoltages).toEqual({ "0": 0, "1": 0 })
    expect(result.wireCurrents).toEqual({ wire_5: 0 })
    expect(result.branches[0]?.current).toBeCloseTo(0, 2)
    expect(result.branches[0]?.voltage).toBeCloseTo(0, 2)
    expect(result.branches[1]?.current).toBeCloseTo(0, 2)
    expect(result.lamps.lamp_2).toEqual({ brightness: 0, overdriven: false, burned: false })
    expect(result.meters.ammeter_3).toEqual({ kind: "ammeter", value: null })
    expect(result.meters.voltmeter_4).toEqual({ kind: "voltmeter", value: 0 })
  })

  it("detecta una unión repetida al revisar un amperímetro junto a un interruptor", () => {
    const circuit: Circuit = {
      components: [
        {
          id: "ammeter_1",
          type: "ammeter",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Amperímetro",
          props: {},
        },
        {
          id: "switch_2",
          type: "switch",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Interruptor",
          props: { closed: true },
        },
      ],
      wires: [
        {
          id: "wire_3",
          source: { componentId: "ammeter_1", terminalId: "a" },
          target: { componentId: "switch_2", terminalId: "a" },
        },
      ],
    }
    const netlist: Netlist = {
      nodes: [0, 1],
      nodeByTerminal: { "ammeter_1:a": 0, "ammeter_1:b": 1 },
      branches: [
        { kind: "resistance", id: "wire_3", ohms: R_WIRE, a: 0, b: 1 },
        { kind: "resistance", id: "switch_2", ohms: R_WIRE, a: 0, b: 1 },
        { kind: "voltage-source", id: "ammeter_1", volts: 0, plus: 0, minus: 1 },
      ],
      shortedSources: [],
    }

    const result = interpret(
      circuit,
      netlist,
      "ok",
      { nodeVoltages: [0, 0], sourceCurrents: { ammeter_1: 0 } },
      false
    )

    expect(result.message).toBe(AMMETER_WARNING)
  })

  it("no advierte por un voltímetro que al puentearlo cortocircuita la pila", () => {
    const circuit: Circuit = {
      components: [
        {
          id: "battery_1",
          type: "battery",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Pila",
          props: { voltage: 9 },
        },
        {
          id: "voltmeter_2",
          type: "voltmeter",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Voltímetro",
          props: {},
        },
      ],
      wires: [
        {
          id: "wire_3",
          source: { componentId: "battery_1", terminalId: "b" },
          target: { componentId: "voltmeter_2", terminalId: "a" },
        },
        {
          id: "wire_4",
          source: { componentId: "voltmeter_2", terminalId: "b" },
          target: { componentId: "battery_1", terminalId: "a" },
        },
      ],
    }

    const result = simulate(circuit)

    expect(result.status).toBe("open")
    expect(result.message).toBe(
      "El circuito está abierto. La corriente solo circula si hay un camino cerrado entre los dos bornes de la pila."
    )
  })

  it("devuelve false si falta un borne del amperímetro en el mapa del netlist", () => {
    const circuit = addComponent(createCircuit(), { type: "ammeter", x: 0, y: 0 })
    const completeNetlist = buildNetlist(circuit)
    const netlist: Netlist = {
      ...completeNetlist,
      nodeByTerminal: { "ammeter_1:a": 0 },
    }

    const result = interpret(
      circuit,
      netlist,
      "ok",
      {
        nodeVoltages: [0],
        sourceCurrents: { ammeter_1: 0 },
      },
      false
    )

    expect(result.message).toBeNull()
  })
})
