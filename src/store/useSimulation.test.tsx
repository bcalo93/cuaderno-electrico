import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"
import { litLampCircuit } from "@/test/fixtures"
import { installCircuit } from "@/test/store"

describe("useSimulation", () => {
  it("deriva resultado y explicación del circuito del store", () => {
    const circuit = litLampCircuit()
    installCircuit(circuit)

    const { result } = renderHook(() => useSimulation())

    expect(result.current.result.status).toBe("ok")
    expect(result.current.result.lamps.lamp_2?.brightness).toBeGreaterThan(0.05)
    expect(result.current.explanation.title).not.toBe("")
  })

  it("reacciona a los cambios del circuito sin guardar el resultado", () => {
    installCircuit(litLampCircuit())
    const { result } = renderHook(() => useSimulation())
    const initialResult = result.current.result

    act(() => {
      useCircuitStore.getState().clear()
    })

    expect(result.current.result).not.toBe(initialResult)
    expect(result.current.result.status).toBe("empty")
    expect(useCircuitStore.getState()).not.toHaveProperty("simulation")
  })

  it("presenta las lecturas y el cuerpo en el modelo de corriente elegido", () => {
    installCircuit(litLampCircuit())
    const { result } = renderHook(() => useSimulation())
    const conventional = result.current.result
    const conventionalLamp = conventional.branches.find((branch) => branch.componentId === "lamp_2")
    expect(conventionalLamp?.current).toBeGreaterThan(0)
    expect(result.current.explanation.body).toContain(
      "La corriente sale del borne positivo de la pila"
    )

    act(() => {
      useCircuitStore.getState().setCurrentConvention("real")
    })

    const real = result.current.result
    const realLamp = real.branches.find((branch) => branch.componentId === "lamp_2")
    expect(realLamp?.current).toBeCloseTo(-(conventionalLamp?.current ?? 0), 10)
    expect(realLamp?.voltage).toBeCloseTo(-(conventionalLamp?.voltage ?? 0), 10)
    for (const [id, current] of Object.entries(conventional.wireCurrents)) {
      expect(real.wireCurrents[id] ?? 0).toBeCloseTo(-current, 10)
    }
    expect(real.lamps).toEqual(conventional.lamps)
    expect(result.current.explanation.body).toContain(
      "Los electrones salen del borne negativo de la pila"
    )
  })
})
