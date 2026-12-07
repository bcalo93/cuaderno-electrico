import { describe, expect, it } from "vitest"

import { createCircuit } from "@/domain/model/circuit"
import { JUNCTION_SIZE } from "@/domain/model/constants"
import type { CircuitComponent } from "@/domain/model/types"

import { toFlow } from "./toFlow"

const battery: CircuitComponent = {
  id: "battery_1",
  type: "battery",
  x: 160,
  y: 200,
  rotation: 0,
  label: "Pila",
  props: { voltage: 9 },
}

const junction: CircuitComponent = {
  id: "junction_1",
  type: "junction",
  x: 160,
  y: 200,
  rotation: 0,
  label: "Punto de unión",
  props: {},
}

function circuitWith(...components: CircuitComponent[]) {
  return { ...createCircuit(), components }
}

describe("toFlow", () => {
  it("ubica un nodo normal en el centro menos media caja", () => {
    const { nodes, edges } = toFlow(circuitWith(battery))

    expect(nodes).toHaveLength(1)
    expect(nodes[0]?.position).toEqual({ x: 160 - 60, y: 200 - 36 })
    expect(edges).toEqual([])
  })

  it("usa JUNCTION_SIZE para la unión", () => {
    const { nodes } = toFlow(circuitWith(junction))

    expect(nodes[0]?.position).toEqual({
      x: 160 - JUNCTION_SIZE / 2,
      y: 200 - JUNCTION_SIZE / 2,
    })
  })

  it("marca la selección solo en el componente elegido", () => {
    const { nodes } = toFlow(circuitWith(battery, junction), {
      kind: "component",
      id: "junction_1",
    })

    expect(nodes.find((node) => node.id === "battery_1")?.selected).toBe(false)
    expect(nodes.find((node) => node.id === "junction_1")?.selected).toBe(true)
  })
})
