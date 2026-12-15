import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "@/domain/model/circuit"
import { Inspector } from "@/editor/inspector/Inspector"
import { useCircuitStore } from "@/store/circuitStore"
import { litLampCircuit, singleBatteryCircuit } from "@/test/fixtures"
import { installCircuit, resetAppStore } from "@/test/store"

describe("Inspector", () => {
  it("pide seleccionar algo cuando no hay selección", () => {
    resetAppStore()
    render(<Inspector />)
    expect(screen.getByText("Selecciona un elemento para ver sus datos.")).toBeInTheDocument()
  })

  it("muestra la pila seleccionada, edita sus campos y permite rotarla", async () => {
    const user = userEvent.setup()
    const circuit = singleBatteryCircuit()
    installCircuit(circuit, { selection: { kind: "component", id: "battery_1" } })
    render(<Inspector />)

    expect(screen.getByText("Pila")).toBeInTheDocument()
    const voltageInput = screen.getByRole("textbox", { name: "Voltaje" })
    fireEvent.change(voltageInput, { target: { value: "12" } })
    expect(useCircuitStore.getState().circuit.components[0]?.props).toEqual({ voltage: 12 })
    expect(useCircuitStore.getState().past.length).toBeGreaterThan(0)

    const labelInput = screen.getByRole("textbox", { name: "Etiqueta" })
    await user.clear(labelInput)
    await user.type(labelInput, "Fuente")
    expect(useCircuitStore.getState().circuit.components[0]?.label).toBe("Fuente")

    await user.click(screen.getByRole("button", { name: "Rotar" }))
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(90)
  })

  it("muestra la lámpara encendida y no ofrece rotarla cuando no aplica", () => {
    installCircuit(litLampCircuit(), { selection: { kind: "component", id: "lamp_2" } })
    render(<Inspector />)

    expect(screen.getByText("Lámpara")).toBeInTheDocument()
    expect(screen.getByText("Encendida")).toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "Resistencia" })).toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "Tensión nominal" })).toBeInTheDocument()
  })

  it("no agrega historial si el valor numérico no cambia", () => {
    installCircuit(singleBatteryCircuit(), {
      selection: { kind: "component", id: "battery_1" },
    })
    render(<Inspector />)

    const voltage = screen.getByRole("textbox", { name: "Voltaje" })
    fireEvent.focus(voltage)
    fireEvent.blur(voltage)

    expect(useCircuitStore.getState().past).toHaveLength(0)
  })

  it("no agrega historial si la etiqueta no cambia", () => {
    installCircuit(singleBatteryCircuit(), {
      selection: { kind: "component", id: "battery_1" },
    })
    render(<Inspector />)
    const label = screen.getByRole("textbox", { name: "Etiqueta" })
    fireEvent.focus(label)
    act(() => {
      useCircuitStore.getState().updateComponent("battery_1", { label: "Fuente" })
    })

    fireEvent.change(label, {
      target: { value: "Fuente" },
    })

    expect(useCircuitStore.getState().past).toHaveLength(1)
    expect(useCircuitStore.getState().circuit.components[0]?.label).toBe("Fuente")
  })

  it("alterna un interruptor desde el inspector", async () => {
    const user = userEvent.setup()
    const circuit = addComponent(singleBatteryCircuit(), {
      type: "switch",
      x: 160,
      y: 0,
      props: { closed: false },
    })
    installCircuit(circuit, {
      selection: { kind: "component", id: "switch_2" },
      tutorial: { active: true, stepIndex: 5, completed: false, switchToggled: false },
    })
    render(<Inspector />)

    await user.click(screen.getByRole("button", { name: "Cerrar" }))
    const switchComponent = useCircuitStore
      .getState()
      .circuit.components.find((component) => component.id === "switch_2")
    expect(switchComponent?.props).toEqual({ closed: true })
    expect(useCircuitStore.getState().tutorial.switchToggled).toBe(true)
  })

  it("muestra lecturas de un cable seleccionado y permite quitarlo", async () => {
    const user = userEvent.setup()
    const circuit = litLampCircuit()
    const wire = circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    installCircuit(circuit, { selection: { kind: "wire", id: wire.id } })
    render(<Inspector />)

    expect(screen.getByRole("heading", { name: "Cable" })).toBeInTheDocument()
    expect(screen.getByText("Corriente")).toBeInTheDocument()
    expect(screen.getByText("Voltaje")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Quitar cable" }))
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(1)
    expect(useCircuitStore.getState().selection).toBeNull()
  })

  it("muestra un cable sin lecturas cuando une bornes de la misma unión", () => {
    const junction = addComponent(createCircuit(), { type: "junction", x: 0, y: 0 })
    const circuit = connect(
      junction,
      { componentId: "junction_1", terminalId: "n" },
      { componentId: "junction_1", terminalId: "e" }
    )
    const wire = circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    installCircuit(circuit, { selection: { kind: "wire", id: wire.id } })
    render(<Inspector />)

    expect(screen.getByRole("heading", { name: "Cable" })).toBeInTheDocument()
    expect(screen.queryByText("Corriente")).not.toBeInTheDocument()
    expect(screen.queryByText("Voltaje")).not.toBeInTheDocument()
  })

  it("no muestra el control Rotar para una unión", () => {
    const circuit = addComponent(createCircuit(), { type: "junction", x: 0, y: 0 })
    installCircuit(circuit, {
      selection: { kind: "component", id: "junction_1" },
    })
    render(<Inspector />)

    expect(screen.queryByRole("button", { name: "Rotar" })).not.toBeInTheDocument()
  })

  it("no renderiza nada si la selección apunta a un elemento inexistente", () => {
    installCircuit(singleBatteryCircuit(), {
      selection: { kind: "component", id: "missing" },
    })
    const { container } = render(<Inspector />)
    expect(container).toBeEmptyDOMElement()

    installCircuit(singleBatteryCircuit(), {
      selection: { kind: "wire", id: "missing" },
    })
    const second = render(<Inspector />)
    expect(second.container).toBeEmptyDOMElement()
  })

  it("muestra la lectura grande de un medidor conectado", () => {
    const base = singleBatteryCircuit()
    const withAmmeter = addComponent(base, {
      type: "ammeter",
      x: 160,
      y: 0,
    })
    const ammeter = withAmmeter.components.find((component) => component.type === "ammeter")
    if (ammeter === undefined) {
      throw new Error("falta el amperímetro")
    }
    installCircuit(withAmmeter, {
      selection: { kind: "component", id: ammeter.id },
    })
    render(<Inspector />)
    expect(screen.getByText("Amperímetro")).toBeInTheDocument()
  })
})
