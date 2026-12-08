import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, createCircuit } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit, ComponentType } from "../model/types"
import type { ConditionFacts } from "./conditions"
import { isConditionMet } from "./conditions"

function factsWith(overrides: Partial<ConditionFacts> = {}): ConditionFacts {
  return { circuit: createCircuit(), lampBrightness: [], switchToggled: false, ...overrides }
}

function circuitWith(...types: ComponentType[]): Circuit {
  return types.reduce<Circuit>(
    (circuit, type, index) => addComponent(circuit, { type, x: index * 160, y: 0 }),
    createCircuit(),
  )
}

describe("lampLit", () => {
  it("una lámpara con brillo 0.2 lo cumple", () => {
    expect(isConditionMet({ type: "lampLit" }, factsWith({ lampBrightness: [0.2] }))).toBe(true)
  })

  it("con brillo 0 no lo cumple", () => {
    expect(isConditionMet({ type: "lampLit" }, factsWith({ lampBrightness: [0] }))).toBe(false)
  })

  it("sin lámparas no lo cumple", () => {
    expect(isConditionMet({ type: "lampLit" }, factsWith())).toBe(false)
  })
})

describe("count", () => {
  beforeEach(() => {
    resetIds()
  })

  it("respeta el mínimo de pilas", () => {
    const facts = factsWith({ circuit: circuitWith("battery") })
    expect(isConditionMet({ type: "count", component: "battery", min: 1 }, facts)).toBe(true)
    expect(isConditionMet({ type: "count", component: "battery", min: 2 }, facts)).toBe(false)
  })

  it("dos pilas cumplen el mínimo 2", () => {
    const facts = factsWith({ circuit: circuitWith("battery", "battery") })
    expect(isConditionMet({ type: "count", component: "battery", min: 2 }, facts)).toBe(true)
    expect(isConditionMet({ type: "count", component: "battery", min: 3 }, facts)).toBe(false)
  })

  it("cuenta solo el tipo pedido", () => {
    const facts = factsWith({ circuit: circuitWith("lamp", "resistor") })
    expect(isConditionMet({ type: "count", component: "battery", min: 1 }, facts)).toBe(false)
    expect(isConditionMet({ type: "count", component: "lamp", min: 1 }, facts)).toBe(true)
  })
})

describe("ack y switchToggled", () => {
  it("ack se cumple siempre", () => {
    expect(isConditionMet({ type: "ack" }, factsWith())).toBe(true)
    expect(isConditionMet({ type: "ack" }, factsWith({ switchToggled: true }))).toBe(true)
  })

  it("switchToggled sigue el registro del store", () => {
    expect(isConditionMet({ type: "switchToggled" }, factsWith())).toBe(false)
    expect(isConditionMet({ type: "switchToggled" }, factsWith({ switchToggled: true }))).toBe(true)
  })
})
