import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "../domain/model/circuit"
import { resetIds } from "../domain/model/ids"
import type { Circuit } from "../domain/model/types"
import { simulate } from "../domain/simulation/simulate"
import { useCircuitStore } from "./circuitStore"

const emptyTutorial = { active: false, stepIndex: 0, completed: false, switchToggled: false }
const initialSymbolSet = useCircuitStore.getState().symbolSet
const initialConvention = useCircuitStore.getState().currentConvention

function store() {
  return useCircuitStore.getState()
}

beforeEach(() => {
  resetIds()
  useCircuitStore.setState({
    circuit: createCircuit(),
    selection: null,
    past: [],
    future: [],
    tutorial: { ...emptyTutorial },
    symbolSet: "schematic",
    currentConvention: "conventional",
    dirty: false,
  })
})

describe("preferencia de ilustración", () => {
  it("inicia en esquema cuando no hay una preferencia guardada", () => {
    expect(initialSymbolSet).toBe("schematic")
  })

  it("cambiar el set no agrega historial ni marca el circuito como dirty", () => {
    const before = store()

    store().setSymbolSet("realistic")

    expect(store().symbolSet).toBe("realistic")
    expect(store().past).toBe(before.past)
    expect(store().dirty).toBe(false)
    expect(store().circuit).toBe(before.circuit)
    expect(store().future).toBe(before.future)
    expect(store().tutorial).toBe(before.tutorial)
  })

  it("no hace nada si ya está activo el set de ilustración", () => {
    const before = store()

    store().setSymbolSet("schematic")

    expect(store()).toBe(before)
  })

  it("deshacer una edición del circuito no revierte el set", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    store().setSymbolSet("realistic")

    store().undo()

    expect(store().circuit.components).toHaveLength(0)
    expect(store().symbolSet).toBe("realistic")
  })
})

describe("preferencia de sentido de la corriente", () => {
  it("inicia en el modelo convencional cuando no hay una preferencia guardada", () => {
    expect(initialConvention).toBe("conventional")
  })

  it("cambiar el modelo no agrega historial ni marca el circuito como dirty", () => {
    const before = store()

    store().setCurrentConvention("real")

    expect(store().currentConvention).toBe("real")
    expect(store().past).toBe(before.past)
    expect(store().dirty).toBe(false)
    expect(store().circuit).toBe(before.circuit)
    expect(store().future).toBe(before.future)
    expect(store().tutorial).toBe(before.tutorial)
  })

  it("no hace nada si ya está activo el modelo de corriente", () => {
    const before = store()

    store().setCurrentConvention("conventional")

    expect(store()).toBe(before)
  })

  it("deshacer una edición del circuito no revierte el modelo", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    store().setCurrentConvention("real")

    store().undo()

    expect(store().circuit.components).toHaveLength(0)
    expect(store().currentConvention).toBe("real")
  })
})

describe("historial", () => {
  it("agregar y deshacer vuelve al circuito vacío; rehacer lo recupera", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    expect(store().circuit.components).toHaveLength(1)

    store().undo()
    expect(store().circuit.components).toHaveLength(0)
    expect(store().future).toHaveLength(1)

    store().redo()
    expect(store().circuit.components).toHaveLength(1)
  })

  it("una conexión inválida no empuja historial", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    expect(store().past).toHaveLength(1)

    store().connect(
      { componentId: "battery_1", terminalId: "a" },
      { componentId: "battery_1", terminalId: "a" }
    )
    expect(store().circuit.wires).toHaveLength(0)
    expect(store().past).toHaveLength(1)
    expect(store().future).toHaveLength(0)
  })

  it("loadCircuit deja el historial vacío y limpia la selección", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    store().addComponent({ type: "resistor", x: 160, y: 0 })
    store().undo()
    store().select({ kind: "component", id: "battery_1" })
    expect(store().past).toHaveLength(1)
    expect(store().future).toHaveLength(1)

    const loaded = addComponent(createCircuit(), { type: "lamp", x: 32, y: 32 })
    store().loadCircuit(loaded)

    expect(store().circuit.components).toHaveLength(1)
    expect(store().past).toHaveLength(0)
    expect(store().future).toHaveLength(0)
    expect(store().selection).toBeNull()
  })

  it("el tope del historial es 50 entradas", () => {
    for (let i = 0; i < 51; i++) {
      store().addComponent({ type: "resistor", x: i * 16, y: 0 })
    }
    expect(store().past).toHaveLength(50)
  })

  it("moveComponent es una sola entrada por llamada", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    store().moveComponent("battery_1", 176, 32)

    expect(store().past).toHaveLength(2)
    expect(store().circuit.components[0]?.x).toBe(176)

    store().undo()
    expect(store().circuit.components[0]?.x).toBe(0)
  })

  it("las copias del historial son independientes del circuito actual", () => {
    const before = store().circuit
    store().addComponent({ type: "battery", x: 0, y: 0 })

    const snapshot = store().past[0]
    expect(snapshot).toEqual(before)
    expect(snapshot).not.toBe(before)
    expect(snapshot).not.toBe(store().circuit)
  })
})

describe("clear", () => {
  it("vacía el historial y limpia la selección", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    store().select({ kind: "component", id: "battery_1" })

    store().clear()

    expect(store().circuit).toEqual(createCircuit())
    expect(store().past).toHaveLength(0)
    expect(store().future).toHaveLength(0)
    expect(store().selection).toBeNull()
  })
})

describe("toggleSwitch", () => {
  it("marca switchToggled si el tutorial está activo", () => {
    store().setTutorial({ active: true })
    store().addComponent({ type: "switch", x: 0, y: 0 })

    store().toggleSwitch("switch_1")

    expect(store().circuit.components[0]?.props).toEqual({ closed: false })
    expect(store().tutorial.switchToggled).toBe(true)
  })

  it("no marca switchToggled con el tutorial inactivo", () => {
    store().addComponent({ type: "switch", x: 0, y: 0 })

    store().toggleSwitch("switch_1")

    expect(store().tutorial.switchToggled).toBe(false)
  })
})

describe("flujo de comandos", () => {
  it("removeSelected sin selección no modifica el estado", () => {
    const before = store()

    store().removeSelected()

    expect(store()).toBe(before)
  })

  it("undo y redo vacíos conservan el estado", () => {
    const before = store()

    store().undo()
    store().redo()

    expect(store()).toBe(before)
  })

  it("una conexión válida queda en el circuito y se puede deshacer", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    store().addComponent({ type: "resistor", x: 160, y: 0 })
    store().connect(
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )

    expect(store().circuit.wires).toHaveLength(1)

    store().undo()
    expect(store().circuit.wires).toHaveLength(0)
  })

  it("disconnect quita un cable existente", () => {
    store().addComponent({ type: "battery", x: 0, y: 0 })
    store().addComponent({ type: "resistor", x: 160, y: 0 })
    store().connect(
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    const wire = store().circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }

    store().disconnect(wire.id)

    expect(store().circuit.wires).toHaveLength(0)
  })

  it("removeSelected borra el cable seleccionado", () => {
    let circuit: Circuit = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    circuit = addComponent(circuit, { type: "resistor", x: 160, y: 0 })
    circuit = connect(
      circuit,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    store().loadCircuit(circuit)

    store().select({ kind: "wire", id: "wire_3" })
    store().removeSelected()

    expect(store().circuit.wires).toHaveLength(0)
    expect(store().selection).toBeNull()
  })
})

describe("lámparas quemadas", () => {
  it("guarda el daño al cerrar el circuito y no repara la lámpara al bajar el voltaje", () => {
    store().addComponent({ type: "battery", x: 0, y: 0, props: { voltage: 12 } })
    store().addComponent({
      type: "lamp",
      x: 160,
      y: 0,
      props: { resistance: 10, ratedVoltage: 9 },
    })
    store().connect(
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" }
    )
    store().connect(
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )

    expect(store().circuit.components.find((component) => component.id === "lamp_2")).toMatchObject(
      { props: { burned: true } }
    )
    expect(simulate(store().circuit).status).toBe("open")

    store().updateComponent("battery_1", { props: { voltage: 9 } })

    expect(store().circuit.components.find((component) => component.id === "lamp_2")).toMatchObject(
      { props: { burned: true } }
    )
    expect(simulate(store().circuit).status).toBe("open")
  })
})
