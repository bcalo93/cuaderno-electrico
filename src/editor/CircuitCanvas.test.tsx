import { createRef } from "react"
import { act, createEvent, fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { EdgeChangeset, NodeChangeset } from "@xyflow/react"
import type { EdgeChange, NodeChange } from "@xyflow/react"

import { CircuitCanvas } from "@/editor/CircuitCanvas"
import type { CircuitCanvasHandle } from "@/editor/CircuitCanvas"
import { PALETTE_DRAG_TYPE } from "@/editor/palette/Palette"
import { toFlow } from "@/editor/toFlow"
import type { ComponentFlowNode, WireFlowEdge } from "@/editor/toFlow"
import { useCircuitStore } from "@/store/circuitStore"
import { litLampCircuit, singleBatteryCircuit } from "@/test/fixtures"
import { reactFlowMock, resetReactFlowMock } from "@/test/mocks/reactFlow"
import { installCircuit, resetAppStore } from "@/test/store"

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@xyflow/react")>()
  const doubles = await import("@/test/mocks/reactFlow")
  return { ...actual, ...doubles.reactFlowDoubles }
})

function flowProps() {
  const props = reactFlowMock.props
  if (props === null) {
    throw new Error("React Flow no se renderizó")
  }
  return props
}

function nodeChanges(changes: NodeChange<ComponentFlowNode>[]): NodeChangeset<ComponentFlowNode> {
  return new NodeChangeset(changes)
}

function edgeChanges(changes: EdgeChange<WireFlowEdge>[]): EdgeChangeset<WireFlowEdge> {
  return new EdgeChangeset(changes)
}

function containerRect(): DOMRect {
  return {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 800,
    bottom: 600,
    width: 800,
    height: 600,
    toJSON: () => ({}),
  }
}

beforeEach(() => {
  resetReactFlowMock()
})

describe("CircuitCanvas", () => {
  it("pasa el espejo visual del store a React Flow y lo mantiene sincronizado", () => {
    const circuit = singleBatteryCircuit()
    installCircuit(circuit)
    render(<CircuitCanvas />)

    const initial = flowProps()
    expect(initial.nodes).toEqual(toFlow(circuit).nodes)
    expect(initial.edges).toEqual(toFlow(circuit).edges)
    expect(initial.deleteKeyCode).toBeNull()

    act(() => {
      useCircuitStore.getState().addComponent({ type: "resistor", x: 160, y: 0 })
    })
    expect(flowProps().nodes).toHaveLength(2)
  })

  it("agrega en el centro visible mediante la ref y evita la tarjeta del tutorial", () => {
    resetAppStore()
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (this.dataset.tutorialCard !== undefined) {
          return {
            ...containerRect(),
            left: 200,
            right: 600,
            top: 180,
            bottom: 480,
            width: 400,
            height: 300,
            x: 200,
            y: 180,
          }
        }
        return containerRect()
      })
    const ref = createRef<CircuitCanvasHandle>()
    const { rerender } = render(
      <div>
        <CircuitCanvas ref={ref} />
      </div>
    )

    act(() => {
      ref.current?.addAtViewCenter("battery")
    })
    expect(useCircuitStore.getState().circuit.components[0]).toMatchObject({ x: 400, y: 304 })

    const wrapper = screen.getByTestId("react-flow").parentElement?.parentElement
    const card = document.createElement("div")
    card.dataset.tutorialCard = ""
    wrapper?.appendChild(card)
    rerender(
      <div>
        <CircuitCanvas ref={ref} />
      </div>
    )
    act(() => {
      ref.current?.addAtViewCenter("lamp")
    })
    expect(useCircuitStore.getState().circuit.components).toHaveLength(2)
    expect(rectSpy).toHaveBeenCalled()
  })

  it("no agrega por ref si el contenedor no está montado", () => {
    resetAppStore()
    const ref = createRef<CircuitCanvasHandle>()
    const { unmount } = render(<CircuitCanvas ref={ref} />)
    const addAtViewCenter = ref.current?.addAtViewCenter
    unmount()
    act(() => {
      addAtViewCenter?.("battery")
    })
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0)
  })

  it("traduce el fin del arrastre a una sola mudanza en el store", () => {
    installCircuit(singleBatteryCircuit())
    render(<CircuitCanvas />)
    const props = flowProps()

    act(() => {
      props.onNodesChange?.(
        nodeChanges([
          { type: "position", id: "battery_1", position: { x: 100, y: 100 }, dragging: true },
        ])
      )
    })
    expect(useCircuitStore.getState().circuit.components[0]).toMatchObject({ x: 0, y: 0 })

    act(() => {
      props.onNodesChange?.(
        nodeChanges([
          { type: "position", id: "battery_1", position: { x: 100, y: 100 }, dragging: false },
        ])
      )
    })
    const moved = useCircuitStore.getState().circuit.components[0]
    expect(moved).not.toMatchObject({ x: 0, y: 0 })
    expect(useCircuitStore.getState().past).toHaveLength(1)

    act(() => {
      props.onNodesChange?.(
        nodeChanges([
          { type: "position", id: "battery_1", position: { x: 100, y: 100 }, dragging: false },
        ])
      )
    })
    expect(useCircuitStore.getState().past).toHaveLength(1)
  })

  it("ignora arrastres de componentes inexistentes y cambios de borrado", () => {
    installCircuit(singleBatteryCircuit())
    render(<CircuitCanvas />)
    const props = flowProps()

    act(() => {
      props.onNodesChange?.(
        nodeChanges([
          { type: "position", id: "missing", position: { x: 0, y: 0 }, dragging: false },
          { type: "remove", id: "battery_1" },
          { type: "dimensions", id: "battery_1", dimensions: { width: 128, height: 80 } },
        ])
      )
    })
    expect(useCircuitStore.getState().circuit.components).toHaveLength(1)
  })

  it("sincroniza selección de nodos y aristas sin permitir borrados de React Flow", () => {
    const circuit = litLampCircuit()
    installCircuit(circuit)
    render(<CircuitCanvas />)
    const props = flowProps()

    act(() => {
      props.onNodesChange?.(nodeChanges([{ type: "select", id: "lamp_2", selected: false }]))
    })
    expect(useCircuitStore.getState().selection).toBeNull()

    act(() => {
      props.onNodesChange?.(nodeChanges([{ type: "select", id: "battery_1", selected: true }]))
    })
    expect(useCircuitStore.getState().selection).toEqual({
      kind: "component",
      id: "battery_1",
    })

    act(() => {
      props.onNodesChange?.(nodeChanges([{ type: "select", id: "battery_1", selected: true }]))
    })
    const pastLength = useCircuitStore.getState().past.length
    act(() => {
      props.onNodesChange?.(
        nodeChanges([
          { type: "select", id: "battery_1", selected: false },
          { type: "remove", id: "battery_1" },
        ])
      )
    })
    expect(useCircuitStore.getState().selection).toBeNull()
    expect(useCircuitStore.getState().past).toHaveLength(pastLength)
    expect(useCircuitStore.getState().circuit.components).toHaveLength(2)

    const wireId = circuit.wires[0]?.id
    if (wireId === undefined) {
      throw new Error("falta el cable")
    }
    act(() => {
      props.onEdgesChange?.(edgeChanges([{ type: "select", id: "missing", selected: false }]))
    })
    expect(useCircuitStore.getState().selection).toBeNull()

    act(() => {
      props.onEdgesChange?.(edgeChanges([{ type: "select", id: wireId, selected: true }]))
    })
    expect(useCircuitStore.getState().selection).toEqual({ kind: "wire", id: wireId })

    act(() => {
      props.onEdgesChange?.(edgeChanges([{ type: "select", id: wireId, selected: true }]))
    })
    act(() => {
      props.onEdgesChange?.(
        edgeChanges([
          { type: "select", id: wireId, selected: false },
          { type: "remove", id: wireId },
        ])
      )
    })
    expect(useCircuitStore.getState().selection).toBeNull()
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(2)
  })

  it("valida y crea conexiones entre bornes existentes", () => {
    const circuit = litLampCircuit()
    installCircuit(circuit)
    render(<CircuitCanvas />)
    const props = flowProps()

    expect(
      props.isValidConnection?.({
        source: "battery_1",
        sourceHandle: "b",
        target: "lamp_2",
        targetHandle: "a",
      })
    ).toBe(false)
    expect(
      props.isValidConnection?.({
        source: "battery_1",
        sourceHandle: "a",
        target: "lamp_2",
        targetHandle: "b",
      })
    ).toBe(false)

    act(() => {
      props.onConnect?.({
        source: "missing",
        sourceHandle: "a",
        target: "lamp_2",
        targetHandle: "a",
      })
    })
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(2)

    const openCircuit = singleBatteryCircuit()
    installCircuit(openCircuit)
    render(<CircuitCanvas />)
    const nextProps = flowProps()
    expect(
      nextProps.isValidConnection?.({
        source: "battery_1",
        sourceHandle: "b",
        target: "battery_1",
        targetHandle: "a",
      })
    ).toBe(true)
    act(() => {
      nextProps.onConnect?.({
        source: "battery_1",
        sourceHandle: "b",
        target: "battery_1",
        targetHandle: "a",
      })
    })
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(1)
  })

  it("acepta drops de tipos válidos y descarta los inválidos", () => {
    resetAppStore()
    render(<CircuitCanvas />)
    const dropTarget = screen.getByTestId("react-flow").parentElement
    if (dropTarget === null) {
      throw new Error("falta el contenedor")
    }

    const dragOver = createEvent.dragOver(dropTarget)
    Object.defineProperty(dragOver, "dataTransfer", { value: { dropEffect: "" } })
    fireEvent(dropTarget, dragOver)
    expect(dragOver.defaultPrevented).toBe(true)

    fireEvent.drop(dropTarget, {
      clientX: 100,
      clientY: 100,
      dataTransfer: { getData: () => "capacitor" },
    })
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0)

    fireEvent.drop(dropTarget, {
      clientX: 101,
      clientY: 102,
      dataTransfer: { getData: (type: string) => (type === PALETTE_DRAG_TYPE ? "resistor" : "") },
    })
    expect(useCircuitStore.getState().circuit.components).toHaveLength(1)
    expect(useCircuitStore.getState().circuit.components[0]?.type).toBe("resistor")
  })
})
