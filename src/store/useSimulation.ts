import { useMemo } from "react"

import { explain } from "../domain/analysis/explain"
import type { Explanation } from "../domain/analysis/explain"
import { analyze } from "../domain/analysis/topology"
import { simulate } from "../domain/simulation/simulate"
import type { SimulationResult } from "../domain/simulation/simulate"
import { useCircuitStore } from "./circuitStore"

export interface DerivedSimulation {
  result: SimulationResult
  explanation: Explanation
}

/**
 * Simulation derived from the circuit with `useMemo`. The result is not stored
 * in the store, so it cannot become stale (architecture section 10).
 */
export function useSimulation(): DerivedSimulation {
  const circuit = useCircuitStore((state) => state.circuit)
  const result = useMemo(() => simulate(circuit), [circuit])
  const explanation = useMemo(() => explain(circuit, result, analyze(circuit)), [circuit, result])
  return useMemo(() => ({ result, explanation }), [result, explanation])
}
