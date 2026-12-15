import { act, render, screen } from "@testing-library/react"
import { Position } from "@xyflow/react"
import type { EdgeProps } from "@xyflow/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { addComponent, connect, createCircuit } from "@/domain/model/circuit"
import { resetIds } from "@/domain/model/ids"
import type { Circuit } from "@/domain/model/types"
import { WireEdge } from "@/editor/edges/WireEdge"
import type { WireFlowEdge } from "@/editor/toFlow"
import { litLampCircuit } from "@/test/fixtures"
import { installCircuit } from "@/test/store"

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@xyflow/react")>()
  const doubles = await import("@/test/mocks/reactFlow")
  return { ...actual, ...doubles.reactFlowDoubles }
})

function edgeProps(
  id: string,
  overrides: Partial<EdgeProps<WireFlowEdge>> = {}
): EdgeProps<WireFlowEdge> {
  return {
    id,
    source: "battery_1",
    target: "lamp_2",
    sourceX: 0,
    sourceY: 0,
    targetX: 100,
    targetY: 0,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    data: { offset: { x: 0, y: 0 } },
    selected: false,
    ...overrides,
  } as EdgeProps<WireFlowEdge>
}

function stubMatchMedia(initial: boolean) {
  let matches = initial
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const media = {
    get matches() {
      return matches
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: vi.fn((_event: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    }),
    removeEventListener: vi.fn((_event: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    }),
  }
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => media)
  )
  return {
    media,
    setMatches(next: boolean) {
      matches = next
      for (const listener of listeners) {
        listener({ matches: next } as MediaQueryListEvent)
      }
    },
  }
}

function reversedWireCircuit(): { circuit: Circuit; wireId: string } {
  resetIds()
  const battery = addComponent(createCircuit(), {
    type: "battery",
    x: 0,
    y: 0,
    props: { voltage: 10 },
  })
  const lamp = addComponent(battery, {
    type: "lamp",
    x: 160,
    y: 0,
    props: { resistance: 10, ratedVoltage: 10 },
  })
  const reversed = connect(
    lamp,
    { componentId: "lamp_2", terminalId: "a" },
    { componentId: "battery_1", terminalId: "b" }
  )
  const circuit = connect(
    reversed,
    { componentId: "battery_1", terminalId: "a" },
    { componentId: "lamp_2", terminalId: "b" }
  )
  const wire = circuit.wires[0]
  if (wire === undefined) {
    throw new Error("falta el cable")
  }
  return { circuit, wireId: wire.id }
}

function stubPathMeasurement() {
  vi.spyOn(SVGPathElement.prototype, "getTotalLength").mockReturnValue(100)
  vi.spyOn(SVGPathElement.prototype, "getPointAtLength").mockImplementation(function (length) {
    return { x: length, y: length / 2 } as DOMPoint
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("WireEdge", () => {
  it("en reposo no anima ni dibuja flecha", () => {
    installCircuit(createCircuit())
    stubMatchMedia(false)
    const { container } = render(
      <svg>
        <WireEdge {...edgeProps("wire_1")} />
      </svg>
    )

    expect(container.querySelectorAll("animateMotion")).toHaveLength(0)
    expect(container.querySelector("path[transform]")).toBeNull()
    expect(screen.getByTestId("base-edge").getAttribute("style")).toContain("--wire")
  })

  it("usa el desplazamiento y la selección por omisión si faltan en las props", () => {
    installCircuit(createCircuit())
    stubMatchMedia(false)
    const { container } = render(
      <svg>
        <WireEdge {...edgeProps("wire_1", { data: undefined, selected: undefined })} />
      </svg>
    )

    expect(screen.getByTestId("base-edge").getAttribute("style")).toContain("--wire")
    expect(container.querySelectorAll('path[style*="accent-ink"]')).toHaveLength(0)
  })

  it("con corriente dibuja tres puntos animados en el sentido correcto", () => {
    const circuit = litLampCircuit()
    const wire = circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    installCircuit(circuit)
    stubMatchMedia(false)
    const { container } = render(
      <svg>
        <WireEdge {...edgeProps(wire.id)} />
      </svg>
    )

    const animations = container.querySelectorAll("animateMotion")
    expect(animations).toHaveLength(3)
    expect(animations[0]).toHaveAttribute("keyPoints", "0;1")
    expect(screen.getByTestId("base-edge").getAttribute("style")).toContain("--current")
  })

  it("invierte el recorrido cuando la corriente es negativa", () => {
    const { circuit, wireId } = reversedWireCircuit()
    installCircuit(circuit)
    stubMatchMedia(false)
    const { container } = render(
      <svg>
        <WireEdge {...edgeProps(wireId)} />
      </svg>
    )
    const animation = container.querySelector("animateMotion")
    expect(animation).not.toBeNull()
    expect(animation).toHaveAttribute("keyPoints", "1;0")
  })

  it("marca el cable seleccionado con un segundo trazo", () => {
    const circuit = litLampCircuit()
    const wire = circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    installCircuit(circuit)
    stubMatchMedia(false)
    const { container } = render(
      <svg>
        <WireEdge {...edgeProps(wire.id, { selected: true })} />
      </svg>
    )

    expect(screen.getByTestId("base-edge").getAttribute("style")).toContain("--accent")
    expect(container.querySelectorAll("path")).toHaveLength(3)
  })

  it("con movimiento reducido reemplaza la animación por una flecha estática", () => {
    const circuit = litLampCircuit()
    const wire = circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    stubPathMeasurement()
    installCircuit(circuit)
    stubMatchMedia(true)
    const { container } = render(
      <svg>
        <WireEdge {...edgeProps(wire.id)} />
      </svg>
    )

    expect(container.querySelectorAll("animateMotion")).toHaveLength(0)
    const arrow = container.querySelector("path[transform]")
    expect(arrow).not.toBeNull()
    expect(arrow?.getAttribute("transform")).toContain("translate(50 25)")
  })

  it("no dibuja flecha si el movimiento reducido no tiene corriente", () => {
    stubPathMeasurement()
    installCircuit(createCircuit())
    stubMatchMedia(true)
    const { container } = render(
      <svg>
        <WireEdge {...edgeProps("wire_1")} />
      </svg>
    )
    expect(container.querySelector("path[transform]")).toBeNull()
  })

  it("reacciona al cambio de preferencia y limpia el listener al desmontar", () => {
    const circuit = litLampCircuit()
    const wire = circuit.wires[0]
    if (wire === undefined) {
      throw new Error("falta el cable")
    }
    stubPathMeasurement()
    installCircuit(circuit)
    const media = stubMatchMedia(false)
    const { container, unmount } = render(
      <svg>
        <WireEdge {...edgeProps(wire.id)} />
      </svg>
    )
    expect(container.querySelectorAll("animateMotion")).toHaveLength(3)

    act(() => {
      media.setMatches(true)
    })
    expect(container.querySelectorAll("animateMotion")).toHaveLength(0)
    expect(container.querySelector("path[transform]")).not.toBeNull()

    unmount()
    expect(media.media.removeEventListener).toHaveBeenCalledOnce()
  })

  it("desplaza el camino cuando hay varios cables entre el mismo par", () => {
    installCircuit(createCircuit())
    stubMatchMedia(false)
    render(
      <svg>
        <WireEdge
          {...edgeProps("wire_1", {
            data: { offset: { x: 0, y: 20 } },
          })}
        />
      </svg>
    )
    const path = screen.getByTestId("base-edge").getAttribute("d")
    expect(path).toContain("M 0 0")
    expect(path).toContain("Q")
  })
})
