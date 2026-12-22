import { useMemo } from "react"

import { explain } from "../domain/analysis/explain"
import type { Explanation } from "../domain/analysis/explain"
import { analyze } from "../domain/analysis/topology"
import { applyConvention } from "../domain/simulation/convention"
import { simulate } from "../domain/simulation/simulate"
import type { SimulationResult } from "../domain/simulation/simulate"
import { useCircuitStore } from "./circuitStore"

export interface DerivedSimulation {
  result: SimulationResult
  explanation: Explanation
}

/**
 * Simulation derived from the circuit with `useMemo`. The result is not stored
 * in the store, so it cannot become stale (architecture section 10). Readings
 * are converted to the active current model before the UI sees them, so every
 * screen describes direction the same way.
 */
export function useSimulation(): DerivedSimulation {
  const circuit = useCircuitStore((state) => state.circuit)
  const convention = useCircuitStore((state) => state.currentConvention)
  const result = useMemo(
    () => applyConvention(simulate(circuit), convention),
    [circuit, convention]
  )
  const explanation = useMemo(
    () => explain(circuit, result, analyze(circuit), convention),
    [circuit, result, convention]
  )
  return useMemo(() => ({ result, explanation }), [result, explanation])
}
