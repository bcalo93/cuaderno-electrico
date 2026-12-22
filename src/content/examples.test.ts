import { describe, expect, it } from "vitest"

import { explain } from "@/domain/analysis/explain"
import { analyze } from "@/domain/analysis/topology"
import { getSpec } from "@/domain/catalog"
import { simulate } from "@/domain/simulation/simulate"
import type { Example } from "./examples"
import { EXAMPLES } from "./examples"

function exampleOf(id: string): Example {
  const example = EXAMPLES.find((candidate) => candidate.id === id)
  if (example === undefined) {
    throw new Error(`Falta el ejemplo ${id}`)
  }
  return example
}

describe("ejemplos del diseño 15", () => {
  // Verify that the design's wires were copied correctly: «Medir», built from
  // examples.ts, must produce the expected readings.
  it("«Medir» da amperímetro ≈ 0,90 A y voltímetro ≈ 9 V", () => {
    const result = simulate(exampleOf("ex5").circuit)

    expect(result.status).toBe("ok")
    const amperage = result.meters["ex5_amm"]?.value ?? null
    const voltage = result.meters["ex5_volt"]?.value ?? null
    expect(amperage).not.toBeNull()
    expect(voltage).not.toBeNull()
    expect(amperage).toBeCloseTo(0.9, 2)
    expect(voltage).toBeCloseTo(9, 2)
  })

  it("«Dos lámparas en serie» produce kind «series»", () => {
    const circuit = exampleOf("ex3").circuit
    const explanation = explain(circuit, simulate(circuit), analyze(circuit), "conventional")
    expect(explanation.kind).toBe("series")
  })

  it("«Dos lámparas en paralelo» produce kind «parallel»", () => {
    const circuit = exampleOf("ex4").circuit
    const explanation = explain(circuit, simulate(circuit), analyze(circuit), "conventional")
    expect(explanation.kind).toBe("parallel")
  })

  it("los cables de cada ejemplo nacen y terminan en bornes existentes", () => {
    for (const example of EXAMPLES) {
      const components = new Map(
        example.circuit.components.map((component) => [component.id, component])
      )
      for (const wire of example.circuit.wires) {
        for (const endpoint of [wire.source, wire.target]) {
          const component = components.get(endpoint.componentId)
          expect(component, `${example.id}: falta ${endpoint.componentId}`).toBeDefined()
          if (component !== undefined) {
            expect(getSpec(component.type).terminals).toContain(endpoint.terminalId)
          }
        }
      }
    }
  })
})
