import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit } from "../model/types"
import { simulate } from "./simulate"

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
            { componentId: "resistor_2", terminalId: "a" },
          ),
          { componentId: "resistor_2", terminalId: "b" },
          { componentId: "battery_1", terminalId: "a" },
        ),
        { componentId: "ammeter_3", terminalId: "a" },
        { componentId: "resistor_2", terminalId: "a" },
      ),
      { componentId: "ammeter_3", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "b" },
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
      { componentId: "voltmeter_3", terminalId: "a" },
    )
    const secondWire = connect(
      firstWire,
      { componentId: "voltmeter_3", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" },
    )
    const circuit = connect(
      secondWire,
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" },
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
      { componentId: "battery_1", terminalId: "b" },
    )
    const firstWire = connect(
      shortWire,
      { componentId: "ammeter_2", terminalId: "a" },
      { componentId: "battery_1", terminalId: "b" },
    )
    const circuit: Circuit = connect(
      firstWire,
      { componentId: "ammeter_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" },
    )

    const result = simulate(circuit)
    expect(result.status).toBe("short")
    expect(result.message).toBe(SHORT_MESSAGE)
  })
})
