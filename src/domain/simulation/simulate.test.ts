import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { addComponent, connect, createCircuit, updateComponent } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit } from "../model/types"
import * as mna from "./mna"
import { SingularMatrixError } from "./linear"
import type { BranchReading, SimulationResult } from "./interpret"
import { persistBurnedLamps, simulate } from "./simulate"

const SHORT_MESSAGE =
  "Cortocircuito: la pila está unida por cables sin nada que limite la corriente. Agrega una lámpara o una resistencia en el camino."
const OPEN_MESSAGE =
  "El circuito está abierto. La corriente solo circula si hay un camino cerrado entre los dos bornes de la pila."

function readingOf(result: SimulationResult, componentId: string): BranchReading {
  const reading = result.branches.find((branch) => branch.componentId === componentId)
  if (reading === undefined) {
    throw new Error(`falta la lectura de ${componentId}`)
  }
  return reading
}

function lampOf(
  result: SimulationResult,
  componentId: string
): { brightness: number; overdriven: boolean; burned: boolean } {
  const lamp = result.lamps[componentId]
  if (lamp === undefined) {
    throw new Error(`falta el brillo de ${componentId}`)
  }
  return lamp
}

function meterOf(
  result: SimulationResult,
  componentId: string
): { kind: "ammeter" | "voltmeter"; value: number | null } {
  const meter = result.meters[componentId]
  if (meter === undefined) {
    throw new Error(`falta el medidor ${componentId}`)
  }
  return meter
}

function collectNumbers(value: unknown, out: number[]): void {
  if (typeof value === "number") {
    out.push(value)
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectNumbers(item, out)
    }
  } else if (typeof value === "object" && value !== null) {
    for (const item of Object.values(value)) {
      collectNumbers(item, out)
    }
  }
}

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

function overdrivenLampCircuit(): Circuit {
  const withBattery = addComponent(createCircuit(), {
    type: "battery",
    x: 0,
    y: 0,
    props: { voltage: 12 },
  })
  const withLamp = addComponent(withBattery, {
    type: "lamp",
    x: 160,
    y: 0,
    props: { resistance: 10, ratedVoltage: 9 },
  })
  const firstWire = connect(
    withLamp,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_2", terminalId: "a" }
  )
  return connect(
    firstWire,
    { componentId: "lamp_2", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

describe("simulate", () => {
  beforeEach(() => {
    resetIds()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("1. pila 10 V, resistencia 100 Ω, dos cables: corriente ≈ 0.1 A y voltaje ≈ 10 V", () => {
    const result = simulate(batteryAndResistorWithTwoWires())

    expect(result.status).toBe("ok")
    const resistor = readingOf(result, "resistor_2")
    expect(resistor.current).toBeCloseTo(0.1, 2)
    expect(resistor.voltage).toBeCloseTo(10, 2)
    expect(readingOf(result, "battery_1").current).toBeCloseTo(0.1, 2)
  })

  it("mantiene lecturas nominales con un recorrido de cables y switches largo", () => {
    let circuit = addComponent(createCircuit(), {
      type: "battery",
      x: 0,
      y: 0,
      props: { voltage: 9 },
    })
    circuit = addComponent(circuit, { type: "ammeter", x: 160, y: 0 })
    circuit = addComponent(circuit, {
      type: "lamp",
      x: 320,
      y: 0,
      props: { resistance: 10, ratedVoltage: 9 },
    })
    for (let index = 0; index < 5; index += 1) {
      circuit = addComponent(circuit, {
        type: "switch",
        x: 480 + index * 160,
        y: 0,
        props: { closed: true },
      })
    }
    circuit = addComponent(circuit, { type: "voltmeter", x: 320, y: -160 })

    circuit = connect(
      circuit,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "ammeter_2", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "ammeter_2", terminalId: "b" },
      { componentId: "lamp_3", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "lamp_3", terminalId: "b" },
      { componentId: "switch_4", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "switch_4", terminalId: "b" },
      { componentId: "switch_5", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "switch_5", terminalId: "b" },
      { componentId: "switch_6", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "switch_6", terminalId: "b" },
      { componentId: "switch_7", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "switch_7", terminalId: "b" },
      { componentId: "switch_8", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "switch_8", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )
    circuit = connect(
      connect(
        circuit,
        { componentId: "voltmeter_9", terminalId: "a" },
        { componentId: "lamp_3", terminalId: "a" }
      ),
      { componentId: "voltmeter_9", terminalId: "b" },
      { componentId: "lamp_3", terminalId: "b" }
    )

    const result = simulate(circuit)

    expect(result.status).toBe("ok")
    expect(meterOf(result, "ammeter_2").value).toBeCloseTo(0.9, 3)
    expect(meterOf(result, "voltmeter_9").value).toBeCloseTo(9, 2)
  })

  it("2. dos resistencias de 100 Ω en serie sobre 10 V: corriente ≈ 0.05 A y cada voltaje ≈ 5 V", () => {
    const withBattery = addComponent(createCircuit(), {
      type: "battery",
      x: 0,
      y: 0,
      props: { voltage: 10 },
    })
    const withFirst = addComponent(withBattery, {
      type: "resistor",
      x: 160,
      y: 0,
      props: { resistance: 100 },
    })
    const withSecond = addComponent(withFirst, {
      type: "resistor",
      x: 320,
      y: 0,
      props: { resistance: 100 },
    })
    const firstWire = connect(
      withSecond,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    const secondWire = connect(
      firstWire,
      { componentId: "resistor_2", terminalId: "b" },
      { componentId: "resistor_3", terminalId: "a" }
    )
    const circuit = connect(
      secondWire,
      { componentId: "resistor_3", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(circuit)
    expect(result.status).toBe("ok")
    for (const id of ["resistor_2", "resistor_3"]) {
      const resistor = readingOf(result, id)
      expect(resistor.current).toBeCloseTo(0.05, 2)
      expect(resistor.voltage).toBeCloseTo(5, 2)
    }
    expect(readingOf(result, "battery_1").current).toBeCloseTo(0.05, 2)
  })

  it("3. dos resistencias de 100 Ω en paralelo sobre 10 V: cada una ≈ 0.1 A y la pila ≈ 0.2 A", () => {
    const withBattery = addComponent(createCircuit(), {
      type: "battery",
      x: 0,
      y: 0,
      props: { voltage: 10 },
    })
    const withFirst = addComponent(withBattery, {
      type: "resistor",
      x: 160,
      y: -80,
      props: { resistance: 100 },
    })
    const withSecond = addComponent(withFirst, {
      type: "resistor",
      x: 160,
      y: 80,
      props: { resistance: 100 },
    })
    const wires: Circuit = connect(
      connect(
        connect(
          connect(
            withSecond,
            { componentId: "battery_1", terminalId: "b" },
            { componentId: "resistor_2", terminalId: "a" }
          ),
          { componentId: "battery_1", terminalId: "b" },
          { componentId: "resistor_3", terminalId: "a" }
        ),
        { componentId: "resistor_2", terminalId: "b" },
        { componentId: "battery_1", terminalId: "a" }
      ),
      { componentId: "resistor_3", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(wires)
    expect(result.status).toBe("ok")
    expect(readingOf(result, "resistor_2").current).toBeCloseTo(0.1, 2)
    expect(readingOf(result, "resistor_3").current).toBeCloseTo(0.1, 2)
    expect(readingOf(result, "battery_1").current).toBeCloseTo(0.2, 2)
  })

  it("4. interruptor abierto en el único camino: status open, corriente 0 y brillo 0", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const withLamp = addComponent(withBattery, { type: "lamp", x: 160, y: 0 })
    const withSwitch = addComponent(withLamp, {
      type: "switch",
      x: 320,
      y: 0,
      props: { closed: false },
    })
    const firstWire = connect(
      withSwitch,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" }
    )
    const secondWire = connect(
      firstWire,
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "switch_3", terminalId: "a" }
    )
    const circuit = connect(
      secondWire,
      { componentId: "switch_3", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(circuit)
    expect(result.status).toBe("open")
    expect(result.message).toBe(OPEN_MESSAGE)
    for (const branch of result.branches) {
      expect(branch.current).toBeCloseTo(0, 2)
    }
    expect(lampOf(result, "lamp_2").brightness).toBeCloseTo(0, 2)
  })

  it("5. pila puenteada por un cable: status short y ningún NaN en el resultado", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const circuit = connect(
      withBattery,
      { componentId: "battery_1", terminalId: "a" },
      { componentId: "battery_1", terminalId: "b" }
    )

    const result = simulate(circuit)
    expect(result.status).toBe("short")
    expect(result.message).toBe(SHORT_MESSAGE)

    const numbers: number[] = []
    collectNumbers(result, numbers)
    expect(numbers.length).toBeGreaterThan(0)
    expect(numbers.every((value) => !Number.isNaN(value))).toBe(true)
  })

  it("6. voltímetro en paralelo con la resistencia del caso 1: lee ≈ 10 V y la corriente sigue ≈ 0.1 A", () => {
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
    const withVoltmeter = addComponent(withResistor, { type: "voltmeter", x: 160, y: -120 })
    const wires = connect(
      connect(
        connect(
          connect(
            withVoltmeter,
            { componentId: "battery_1", terminalId: "b" },
            { componentId: "resistor_2", terminalId: "a" }
          ),
          { componentId: "resistor_2", terminalId: "b" },
          { componentId: "battery_1", terminalId: "a" }
        ),
        { componentId: "voltmeter_3", terminalId: "a" },
        { componentId: "resistor_2", terminalId: "a" }
      ),
      { componentId: "voltmeter_3", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "b" }
    )

    const result = simulate(wires)
    expect(result.status).toBe("ok")
    expect(meterOf(result, "voltmeter_3").value).toBeCloseTo(10, 2)
    expect(readingOf(result, "resistor_2").current).toBeCloseTo(0.1, 2)
  })

  it("7. amperímetro en serie en el caso 1: lee ≈ 0.1 A", () => {
    const withBattery = addComponent(createCircuit(), {
      type: "battery",
      x: 0,
      y: 0,
      props: { voltage: 10 },
    })
    const withResistor = addComponent(withBattery, {
      type: "resistor",
      x: 320,
      y: 0,
      props: { resistance: 100 },
    })
    const withAmmeter = addComponent(withResistor, { type: "ammeter", x: 160, y: 0 })
    const firstWire = connect(
      withAmmeter,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "ammeter_3", terminalId: "a" }
    )
    const secondWire = connect(
      firstWire,
      { componentId: "ammeter_3", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    const circuit = connect(
      secondWire,
      { componentId: "resistor_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(circuit)
    expect(result.status).toBe("ok")
    expect(meterOf(result, "ammeter_3").value).toBeCloseTo(0.1, 2)
    expect(result.message).toBeNull()
  })

  it("8. lámpara de 10 Ω y 9 V nominal sobre pila de 9 V: brillo ≈ 1", () => {
    const withBattery = addComponent(createCircuit(), {
      type: "battery",
      x: 0,
      y: 0,
      props: { voltage: 9 },
    })
    const withLamp = addComponent(withBattery, {
      type: "lamp",
      x: 160,
      y: 0,
      props: { resistance: 10, ratedVoltage: 9 },
    })
    const firstWire = connect(
      withLamp,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" }
    )
    const circuit = connect(
      firstWire,
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(circuit)
    const lamp = lampOf(result, "lamp_2")
    expect(lamp.brightness).toBeCloseTo(1, 2)
    expect(lamp.overdriven).toBe(false)
  })

  it("una lámpara sobrecargada se quema y abre el circuito", () => {
    const circuit = overdrivenLampCircuit()
    const result = simulate(circuit)

    expect(result.status).toBe("open")
    expect(result.message).toBe(OPEN_MESSAGE)
    expect(result.lamps.lamp_2).toEqual({ brightness: 0, overdriven: false, burned: true })
    expect(result.branches.some((branch) => branch.componentId === "lamp_2")).toBe(false)
    expect(Object.values(result.wireCurrents)).toEqual([0, 0])
    expect(circuit.components.find((component) => component.id === "lamp_2")).toMatchObject({
      props: { burned: false },
    })
  })

  it("persiste la lámpara quemada y no la repara al bajar el voltaje", () => {
    const circuit = overdrivenLampCircuit()
    const burned = persistBurnedLamps(circuit)

    expect(burned).not.toBe(circuit)
    expect(burned.components.find((component) => component.id === "lamp_2")).toMatchObject({
      props: { burned: true },
    })
    expect(persistBurnedLamps(burned)).toBe(burned)

    const lowered = updateComponent(burned, "battery_1", { props: { voltage: 9 } })
    expect(simulate(lowered).status).toBe("open")
    expect(simulate(lowered).lamps.lamp_2?.burned).toBe(true)

    const normal = batteryAndResistorWithTwoWires()
    expect(persistBurnedLamps(normal)).toBe(normal)
  })

  it("9. dos lámparas de 10 Ω en serie sobre 9 V: brillo ≈ 0.25 cada una", () => {
    const withBattery = addComponent(createCircuit(), {
      type: "battery",
      x: 0,
      y: 0,
      props: { voltage: 9 },
    })
    const withFirst = addComponent(withBattery, {
      type: "lamp",
      x: 160,
      y: 0,
      props: { resistance: 10, ratedVoltage: 9 },
    })
    const withSecond = addComponent(withFirst, {
      type: "lamp",
      x: 320,
      y: 0,
      props: { resistance: 10, ratedVoltage: 9 },
    })
    const firstWire = connect(
      withSecond,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" }
    )
    const secondWire = connect(
      firstWire,
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "lamp_3", terminalId: "a" }
    )
    const circuit = connect(
      secondWire,
      { componentId: "lamp_3", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    const result = simulate(circuit)
    expect(lampOf(result, "lamp_2").brightness).toBeCloseTo(0.25, 2)
    expect(lampOf(result, "lamp_3").brightness).toBeCloseTo(0.25, 2)
  })

  it("10. circuito vacío: status empty. Componentes sin pila: status no-source", () => {
    expect(simulate(createCircuit()).status).toBe("empty")

    const withResistor = addComponent(createCircuit(), {
      type: "resistor",
      x: 0,
      y: 0,
      props: { resistance: 100 },
    })
    const withLamp = addComponent(withResistor, { type: "lamp", x: 160, y: 0 })
    const noSource = connect(
      withLamp,
      { componentId: "resistor_1", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" }
    )
    expect(simulate(noSource).status).toBe("no-source")
  })

  it("11. lámpara suelta, sin cables: no lanza y brillo 0", () => {
    const circuit = addComponent(createCircuit(), {
      type: "lamp",
      x: 0,
      y: 0,
      props: { resistance: 10, ratedVoltage: 9 },
    })

    expect(() => simulate(circuit)).not.toThrow()
    const result = simulate(circuit)
    expect(result.status).toBe("no-source")
    expect(lampOf(result, "lamp_1").brightness).toBeCloseTo(0, 2)
  })

  it("12. pila + unión sin cables: status open, corrientes 0 y mensaje de abierto", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const circuit = addComponent(withBattery, { type: "junction", x: 160, y: 0 })

    const result = simulate(circuit)
    expect(result.status).toBe("open")
    expect(result.message).toBe(OPEN_MESSAGE)
    for (const branch of result.branches) {
      expect(branch.current).toBeCloseTo(0, 2)
    }
    const numbers: number[] = []
    collectNumbers(result, numbers)
    expect(numbers.length).toBeGreaterThan(0)
    expect(numbers.every((value) => !Number.isNaN(value))).toBe(true)
  })

  it("13. pila + interruptor cerrado sin cables: status open, corrientes 0 y mensaje de abierto", () => {
    const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const circuit = addComponent(withBattery, {
      type: "switch",
      x: 160,
      y: 0,
      props: { closed: true },
    })

    const result = simulate(circuit)
    expect(result.status).toBe("open")
    expect(result.message).toBe(OPEN_MESSAGE)
    for (const branch of result.branches) {
      expect(branch.current).toBeCloseTo(0, 2)
    }
    const numbers: number[] = []
    collectNumbers(result, numbers)
    expect(numbers.length).toBeGreaterThan(0)
    expect(numbers.every((value) => !Number.isNaN(value))).toBe(true)
  })

  it("14. caso mixto, lazo sano y pieza suelta: el lazo simula y la pieza suelta lee 0", () => {
    const circuit = addComponent(batteryAndResistorWithTwoWires(), {
      type: "lamp",
      x: 320,
      y: 160,
      props: { resistance: 10, ratedVoltage: 9 },
    })

    const result = simulate(circuit)
    expect(result.status).toBe("ok")
    expect(result.message).toBeNull()
    const resistor = readingOf(result, "resistor_2")
    expect(resistor.current).toBeCloseTo(0.1, 2)
    expect(resistor.voltage).toBeCloseTo(10, 2)
    expect(readingOf(result, "battery_1").current).toBeCloseTo(0.1, 2)
    const looseLamp = readingOf(result, "lamp_5")
    expect(looseLamp.current).toBeCloseTo(0, 2)
    expect(looseLamp.voltage).toBeCloseTo(0, 2)
    expect(lampOf(result, "lamp_5").brightness).toBeCloseTo(0, 2)
    const numbers: number[] = []
    collectNumbers(result, numbers)
    expect(numbers.every((value) => !Number.isNaN(value))).toBe(true)
  })

  it("convierte una matriz singular en circuito abierto", () => {
    vi.spyOn(mna, "solveMna").mockImplementation(() => {
      throw new SingularMatrixError()
    })

    const result = simulate(batteryAndResistorWithTwoWires())

    expect(result.status).toBe("open")
    expect(result.message).toBe(OPEN_MESSAGE)
    expect(result.branches.every((branch) => branch.current === 0)).toBe(true)
  })

  it("propaga los errores que no son de matriz singular", () => {
    vi.spyOn(mna, "solveMna").mockImplementation(() => {
      throw new Error("fallo inesperado")
    })

    expect(() => simulate(batteryAndResistorWithTwoWires())).toThrow("fallo inesperado")
  })
})
