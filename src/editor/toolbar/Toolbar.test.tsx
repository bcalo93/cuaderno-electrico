import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { formatValue } from "@/domain/analysis/format"
import { addComponent } from "@/domain/model/circuit"
import { Toolbar } from "@/editor/toolbar/Toolbar"
import { useCircuitStore } from "@/store/circuitStore"
import { litLampCircuit, shortCircuit, singleBatteryCircuit } from "@/test/fixtures"
import { resetReactFlowMock, reactFlowMock } from "@/test/mocks/reactFlow"
import { installCircuit, resetAppStore } from "@/test/store"

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@xyflow/react")>()
  const doubles = await import("@/test/mocks/reactFlow")
  return { ...actual, ...doubles.reactFlowDoubles }
})

beforeEach(() => {
  resetReactFlowMock()
})

describe("Toolbar", () => {
  it("sin circuito deshabilita las acciones de edición y muestra el estado vacío", () => {
    resetAppStore()
    render(<Toolbar />)

    expect(screen.getByRole("button", { name: "Deshacer" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Rehacer" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Rotar" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Borrar selección" })).toBeDisabled()
    expect(screen.getByText("Sin circuito")).toBeInTheDocument()
    expect(screen.getByText(formatValue(100, "%"))).toBeInTheDocument()
  })

  it("no pide confirmación para limpiar un cuaderno vacío", async () => {
    const user = userEvent.setup()
    resetAppStore()
    render(<Toolbar />)
    await user.click(screen.getByRole("button", { name: "Limpiar el cuaderno" }))
    expect(screen.queryByText("¿Limpiar?")).not.toBeInTheDocument()
  })

  it("controla zoom y ajuste mediante React Flow", async () => {
    const user = userEvent.setup()
    resetAppStore()
    render(<Toolbar />)

    await user.click(screen.getByRole("button", { name: "Alejar" }))
    await user.click(screen.getByRole("button", { name: "Acercar" }))
    await user.click(screen.getByRole("button", { name: "Ajustar" }))

    expect(reactFlowMock.zoomOut).toHaveBeenCalledOnce()
    expect(reactFlowMock.zoomIn).toHaveBeenCalledOnce()
    expect(reactFlowMock.fitView).toHaveBeenCalledWith({ padding: 0.2 })
  })

  it("deshace, rehace y rota el componente seleccionado", async () => {
    const user = userEvent.setup()
    const circuit = addComponent(singleBatteryCircuit(), {
      type: "resistor",
      x: 160,
      y: 0,
    })
    installCircuit(circuit, { selection: { kind: "component", id: "battery_1" }, past: [circuit] })
    render(<Toolbar />)

    await user.click(screen.getByRole("button", { name: "Rotar" }))
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(90)

    await user.click(screen.getByRole("button", { name: "Deshacer" }))
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(0)
    expect(screen.getByRole("button", { name: "Rehacer" })).toBeEnabled()

    await user.click(screen.getByRole("button", { name: "Rehacer" }))
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(90)
  })

  it("deshabilita rotar para selecciones que no rotan", () => {
    const circuit = addComponent(singleBatteryCircuit(), {
      type: "junction",
      x: 160,
      y: 0,
    })
    const junction = circuit.components.find((component) => component.type === "junction")
    if (junction === undefined) {
      throw new Error("falta la unión")
    }
    installCircuit(circuit, { selection: { kind: "component", id: junction.id } })
    render(<Toolbar />)
    expect(screen.getByRole("button", { name: "Rotar" })).toBeDisabled()
  })

  it("borra la selección con el botón", async () => {
    const user = userEvent.setup()
    const circuit = litLampCircuit()
    const wire = circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    installCircuit(circuit, { selection: { kind: "wire", id: wire.id } })
    render(<Toolbar />)

    await user.click(screen.getByRole("button", { name: "Borrar selección" }))
    expect(useCircuitStore.getState().selection).toBeNull()
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(1)
  })

  it("limpiar exige confirmación y cancelar conserva el circuito", async () => {
    const user = userEvent.setup()
    installCircuit(litLampCircuit())
    render(<Toolbar />)

    await user.click(screen.getByRole("button", { name: "Limpiar el cuaderno" }))
    expect(screen.getByText("¿Limpiar?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "No" }))
    expect(screen.queryByText("¿Limpiar?")).not.toBeInTheDocument()
    expect(useCircuitStore.getState().circuit.components).toHaveLength(2)

    await user.click(screen.getByRole("button", { name: "Limpiar el cuaderno" }))
    await user.click(screen.getByRole("button", { name: "Sí" }))
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0)
    expect(screen.queryByText("¿Limpiar?")).not.toBeInTheDocument()
  })

  it("muestra los estados de circuito abierto, cortocircuito y funcionamiento", async () => {
    installCircuit(litLampCircuit())
    const { rerender } = render(<Toolbar />)
    expect(screen.getByText("Corriente circulando")).toBeInTheDocument()

    installCircuit(shortCircuit())
    rerender(<Toolbar />)
    expect(screen.getByText("Cortocircuito")).toBeInTheDocument()

    installCircuit(addComponent(singleBatteryCircuit(), { type: "junction", x: 160, y: 0 }))
    rerender(<Toolbar />)
    expect(screen.getByText("Circuito abierto")).toBeInTheDocument()
  })
})
