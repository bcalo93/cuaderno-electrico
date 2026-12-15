import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "@/domain/model/circuit"
import { useCircuitStore } from "@/store/circuitStore"
import { EmptyState } from "@/ui/EmptyState"
import { bodyWithMonoValues, ExplanationPanel } from "@/ui/ExplanationPanel"
import { litLampCircuit } from "@/test/fixtures"
import { installCircuit, resetAppStore } from "@/test/store"

describe("EmptyState", () => {
  it("invita a armar el primer circuito y arranca el tutorial", async () => {
    const user = userEvent.setup()
    resetAppStore()
    render(<EmptyState />)

    expect(screen.getByRole("heading", { name: "Arma tu primer circuito" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Iniciar tutorial" }))
    expect(useCircuitStore.getState().tutorial).toEqual({
      active: true,
      stepIndex: 0,
      completed: false,
      switchToggled: false,
    })
  })

  it("se oculta con componentes o con el tutorial activo", () => {
    resetAppStore({
      tutorial: { active: true, stepIndex: 0, completed: false, switchToggled: false },
    })
    const { container, rerender } = render(<EmptyState />)
    expect(container).toBeEmptyDOMElement()

    installCircuit(litLampCircuit())
    rerender(<EmptyState />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe("ExplanationPanel", () => {
  it("omite fragmentos vacíos antes o después del valor", () => {
    expect(bodyWithMonoValues("9 V de pila")).toHaveLength(2)
    expect(bodyWithMonoValues("La pila entrega 9 V")).toHaveLength(2)
  })

  it("muestra el título y el cuerpo de la explicación resaltando valores", () => {
    installCircuit(litLampCircuit())
    const { container } = render(<ExplanationPanel />)
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Qué está pasando")
    expect(container.querySelector("span.font-mono")).not.toBeNull()
  })

  it("explica también el estado sin circuito", () => {
    resetAppStore()
    const { container } = render(<ExplanationPanel />)
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument()
    expect(container.querySelector("span.font-mono")).toBeNull()
  })

  it("parte el texto en varios valores formateados", () => {
    const base = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const first = addComponent(base, { type: "lamp", x: 160, y: 0 })
    const second = addComponent(first, { type: "lamp", x: 320, y: 0 })
    let circuit = connect(
      second,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "lamp_2", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "lamp_3", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "lamp_3", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )
    installCircuit(circuit)
    const { container } = render(<ExplanationPanel />)
    expect(container.querySelectorAll("span.font-mono").length).toBeGreaterThan(1)
  })
})
