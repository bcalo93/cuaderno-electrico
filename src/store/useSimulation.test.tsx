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
})
