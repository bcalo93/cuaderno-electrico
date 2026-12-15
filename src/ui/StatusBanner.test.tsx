import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "@/domain/model/circuit"
import { StatusBanner } from "@/ui/StatusBanner"
import { litLampCircuit, shortCircuit } from "@/test/fixtures"
import { installCircuit, resetAppStore } from "@/test/store"

describe("StatusBanner", () => {
  it("no muestra nada cuando no hay mensaje o el circuito está vacío", () => {
    resetAppStore()
    const { container } = render(<StatusBanner placement="panel" />)
    expect(container).toBeEmptyDOMElement()
  })

  it("oculta el aviso genérico de circuito abierto", () => {
    installCircuit(addComponent(createCircuit(), { type: "battery", x: 0, y: 0 }))
    const { container } = render(<StatusBanner placement="canvas" />)
    expect(container).toBeEmptyDOMElement()
  })

  it("destaca el cortocircuito y elige el margen según la ubicación", () => {
    installCircuit(shortCircuit())
    const { rerender } = render(<StatusBanner placement="canvas" />)
    const canvasStatus = screen.getByRole("status")
    expect(canvasStatus).toHaveTextContent("Cortocircuito")
    expect(canvasStatus.className).toContain("mx-4")

    rerender(<StatusBanner placement="panel" />)
    const panelStatus = screen.getByRole("status")
    expect(panelStatus.className).toContain("mt-3")
  })

  it("muestra una advertencia de medidor que no es de circuito abierto", () => {
    const base = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
    const withResistor = addComponent(base, { type: "resistor", x: 160, y: 0 })
    const withMeter = addComponent(withResistor, { type: "ammeter", x: 320, y: 0 })
    let circuit = connect(
      withMeter,
      { componentId: "battery_1", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "resistor_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "ammeter_3", terminalId: "a" },
      { componentId: "resistor_2", terminalId: "a" }
    )
    circuit = connect(
      circuit,
      { componentId: "ammeter_3", terminalId: "b" },
      { componentId: "resistor_2", terminalId: "b" }
    )
    installCircuit(circuit)
    render(<StatusBanner placement="panel" />)
    expect(screen.getByRole("status")).toHaveTextContent("El amperímetro va en serie")
  })

  it("no muestra aviso con un circuito funcionando", () => {
    installCircuit(litLampCircuit())
    const { container } = render(<StatusBanner placement="panel" />)
    expect(container).toBeEmptyDOMElement()
  })
})
