import { act, fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NodeProps } from "@xyflow/react"

import { formatValue } from "@/domain/analysis/format"
import { addComponent, connect, createCircuit } from "@/domain/model/circuit"
import { resetIds } from "@/domain/model/ids"
import { ComponentNode } from "@/editor/nodes/ComponentNode"
import type { ComponentFlowNode } from "@/editor/toFlow"
import { useCircuitStore } from "@/store/circuitStore"
import { litLampCircuit, singleBatteryCircuit } from "@/test/fixtures"
import { updateNodeInternalsMock } from "@/test/mocks/reactFlow"
import { installCircuit } from "@/test/store"

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@xyflow/react")>()
  const doubles = await import("@/test/mocks/reactFlow")
  return { ...actual, ...doubles.reactFlowDoubles }
})

beforeEach(() => {
  vi.clearAllMocks()
})

function propsOf(
  id: string,
  options: {
    selected?: boolean
    wiresPerTerminal?: Partial<Record<"a" | "b" | "n" | "e" | "s" | "w", number>>
    wireCount?: number
  } = {}
): NodeProps<ComponentFlowNode> {
  const circuit = useCircuitStore.getState().circuit
  const component = circuit.components.find((candidate) => candidate.id === id)
  if (component === undefined) {
    throw new Error(`falta el componente ${id}`)
  }
  return {
    id,
    data: {
      component,
      wiresPerTerminal: options.wiresPerTerminal ?? {},
      wireCount: options.wireCount ?? 0,
    },
    selected: options.selected ?? false,
  } as unknown as NodeProps<ComponentFlowNode>
}

describe("ComponentNode", () => {
  it("dibuja una pila con su etiqueta, sus bornes y el contorno de selección", () => {
    installCircuit(singleBatteryCircuit())
    const { container } = render(<ComponentNode {...propsOf("battery_1", { selected: true })} />)

    expect(screen.getByText(formatValue(9, "V"))).toBeInTheDocument()
    expect(screen.getByTestId("handle-a")).toHaveAttribute("data-position", "left")
    expect(screen.getByTestId("handle-b")).toHaveAttribute("data-position", "right")
    expect(container.firstElementChild?.className).toContain("outline-[var(--accent)]")
  })

  it("mueve bornes y etiqueta con la rotación y actualiza las conexiones de React Flow", () => {
    installCircuit(singleBatteryCircuit())
    const { rerender } = render(<ComponentNode {...propsOf("battery_1")} />)
    const caption = screen.getByText(formatValue(9, "V"))

    expect(caption).toHaveClass("bottom-1")
    expect(screen.getByTestId("handle-a")).toHaveAttribute("data-position", "left")
    expect(screen.getByTestId("handle-a")).toHaveStyle({ left: "8px", top: "36px" })
    expect(updateNodeInternalsMock).toHaveBeenLastCalledWith("battery_1")

    updateNodeInternalsMock.mockClear()
    act(() => useCircuitStore.getState().rotateComponent("battery_1"))
    rerender(<ComponentNode {...propsOf("battery_1")} />)

    expect(caption).toHaveClass("left-0", "w-[42px]")
    expect(screen.getByTestId("handle-a")).toHaveAttribute("data-position", "top")
    expect(screen.getByTestId("handle-a")).toHaveStyle({ left: "60px", top: "-16px" })
    expect(updateNodeInternalsMock).toHaveBeenLastCalledWith("battery_1")

    act(() => useCircuitStore.getState().rotateComponent("battery_1"))
    rerender(<ComponentNode {...propsOf("battery_1")} />)
    expect(caption).toHaveClass("top-1")
    expect(screen.getByTestId("handle-a")).toHaveAttribute("data-position", "right")
    expect(updateNodeInternalsMock).toHaveBeenCalledTimes(2)
    expect(updateNodeInternalsMock).toHaveBeenLastCalledWith("battery_1")

    act(() => useCircuitStore.getState().rotateComponent("battery_1"))
    rerender(<ComponentNode {...propsOf("battery_1")} />)
    expect(caption).toHaveClass("right-0", "w-[42px]")
    expect(screen.getByTestId("handle-a")).toHaveAttribute("data-position", "bottom")
    expect(updateNodeInternalsMock).toHaveBeenCalledTimes(3)
    expect(updateNodeInternalsMock).toHaveBeenLastCalledWith("battery_1")
  })

  it("dibuja resistencia y lámpara con sus particularidades", () => {
    installCircuit(litLampCircuit())
    const { container, rerender } = render(<ComponentNode {...propsOf("battery_1")} />)
    expect(container.firstElementChild?.className).not.toContain("outline-2")

    act(() => {
      useCircuitStore.setState({
        circuit: addComponent(useCircuitStore.getState().circuit, {
          type: "resistor",
          x: 320,
          y: 0,
          props: { resistance: 100 },
        }),
      })
    })
    const resistor = useCircuitStore
      .getState()
      .circuit.components.find((component) => component.type === "resistor")
    if (resistor === undefined) {
      throw new Error("falta la resistencia")
    }
    rerender(<ComponentNode {...propsOf(resistor.id)} />)
    expect(screen.getByText(formatValue(100, "Ω"))).toBeInTheDocument()

    rerender(<ComponentNode {...propsOf("lamp_2")} />)
    expect(screen.queryByText(formatValue(100, "Ω"))).not.toBeInTheDocument()
  })

  it("rellena bornes con dos cables o más", () => {
    installCircuit(singleBatteryCircuit())
    const { container } = render(
      <ComponentNode {...propsOf("battery_1", { wiresPerTerminal: { a: 2, b: 1 } })} />
    )
    const filled = container.querySelectorAll('span[style*="translate(-50%, -50%)"]')
    expect(filled).toHaveLength(1)
  })

  it("el interruptor alterna con la palanca sin seleccionar", () => {
    const circuit = addComponent(singleBatteryCircuit(), {
      type: "switch",
      x: 160,
      y: 0,
      props: { closed: false },
    })
    installCircuit(circuit, { selection: { kind: "component", id: "switch_2" } })
    const { rerender } = render(<ComponentNode {...propsOf("switch_2")} />)
    const lever = screen.getByRole("button", { name: "Interruptor" })
    expect(lever).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByText("abierto")).toBeInTheDocument()

    fireEvent.click(lever)

    expect(useCircuitStore.getState().circuit.components[1]?.props).toEqual({ closed: true })
    expect(useCircuitStore.getState().selection).toEqual({ kind: "component", id: "switch_2" })
    rerender(<ComponentNode {...propsOf("switch_2")} />)
    expect(screen.getByRole("button", { name: "Interruptor" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByText("cerrado")).toBeInTheDocument()
  })

  it("la unión crece cuando recibe tres o más cables", () => {
    const circuit = addComponent(singleBatteryCircuit(), { type: "junction", x: 160, y: 0 })
    installCircuit(circuit)
    const { container, rerender } = render(
      <ComponentNode
        {...propsOf("junction_2", {
          wireCount: 2,
          wiresPerTerminal: { n: 1, e: 1 },
        })}
      />
    )
    expect(container.querySelectorAll('span[style*="translate(-50%, -50%)"]')).toHaveLength(0)
    expect(screen.getByTestId("handle-n")).toBeInTheDocument()
    expect(screen.getByTestId("handle-e")).toBeInTheDocument()
    expect(screen.getByTestId("handle-s")).toBeInTheDocument()
    expect(screen.getByTestId("handle-w")).toBeInTheDocument()

    rerender(
      <ComponentNode
        {...propsOf("junction_2", {
          wireCount: 3,
          wiresPerTerminal: { n: 2, e: 1 },
        })}
      />
    )
    expect(container.querySelectorAll('span[style*="translate(-50%, -50%)"]')).toHaveLength(2)
  })

  it("usa el set de símbolos realista cuando está activo", () => {
    const circuit = addComponent(singleBatteryCircuit(), {
      type: "switch",
      x: 160,
      y: 0,
      props: { closed: true },
    })
    installCircuit(circuit, { symbolSet: "realistic" })
    render(<ComponentNode {...propsOf("battery_1")} />)
    expect(screen.getByText(formatValue(9, "V"))).toBeInTheDocument()
  })

  it("muestra el guion de un medidor sin lectura", () => {
    const circuit = addComponent(singleBatteryCircuit(), { type: "voltmeter", x: 160, y: 0 })
    installCircuit(circuit)
    const { rerender } = render(<ComponentNode {...propsOf("voltmeter_2")} />)
    expect(screen.getByText("—")).toBeInTheDocument()

    rerender(<ComponentNode {...propsOf("battery_1")} />)
    expect(screen.getByText(formatValue(9, "V"))).toBeInTheDocument()
  })

  it("muestra la lámpara quemada que devuelve la simulación", () => {
    resetIds()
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
    const circuit = connect(
      firstWire,
      { componentId: "lamp_2", terminalId: "b" },
      { componentId: "battery_1", terminalId: "a" }
    )
    installCircuit(circuit)

    const { container } = render(<ComponentNode {...propsOf("lamp_2")} />)

    expect(container.querySelector("title")?.textContent).toBe("Lámpara quemada")
  })

  it("un amperímetro sin corriente muestra cero amperios", () => {
    const circuit = addComponent(singleBatteryCircuit(), { type: "ammeter", x: 160, y: 0 })
    installCircuit(circuit)
    render(<ComponentNode {...propsOf("ammeter_2")} />)
    expect(screen.getByText(formatValue(0, "A"))).toBeInTheDocument()
  })
})
