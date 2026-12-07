import { electricalOf } from "../catalog"
import type { Circuit } from "../model/types"
import { interpret } from "./interpret"
import type { BranchReading, SimulationResult, SimulationStatus } from "./interpret"
import { SingularMatrixError } from "./linear"
import { hasConductivePath, solveMna, zeroSolution } from "./mna"
import { buildNetlist, isShorted } from "./netlist"

export type { BranchReading, SimulationResult, SimulationStatus }

/**
 * Simula el circuito y devuelve las lecturas del aula. Nunca lanza: los estados
 * sin solución se reportan con `status` y `message` (sección 8).
 */
export function simulate(circuit: Circuit): SimulationResult {
  const netlist = buildNetlist(circuit)

  // 1. Vacío: no hay componentes.
  if (circuit.components.length === 0) {
    return interpret(circuit, netlist, "empty", zeroSolution(netlist), false)
  }

  // 2. Sin pila: hay componentes, pero ningún rol voltage-source.
  const batteries = circuit.components.filter(
    (component) => electricalOf(component).kind === "voltage-source",
  )
  if (batteries.length === 0) {
    return interpret(circuit, netlist, "no-source", zeroSolution(netlist), false)
  }

  // 3. Cortocircuito, antes de armar la matriz.
  if (isShorted(circuit) || netlist.shortedSources.length > 0) {
    return interpret(circuit, netlist, "short", zeroSolution(netlist), false)
  }

  // 4. Abierto: si una pila no tiene camino cerrado, no hace falta matriz (8.5).
  if (batteries.some((battery) => !hasConductivePath(netlist, battery.id))) {
    return interpret(circuit, netlist, "open", zeroSolution(netlist), true)
  }

  // 5. Resolver. La matriz singular se captura; nunca llega a React (8.5).
  try {
    return interpret(circuit, netlist, "ok", solveMna(netlist), false)
  } catch (error) {
    if (!(error instanceof SingularMatrixError)) {
      throw error
    }
    // Sin solución única: circuito abierto si ninguna pila tiene camino, o ok
    // con corrientes en cero si el único problema son nodos flotantes.
    const anyLoopClosed = batteries.some((battery) => hasConductivePath(netlist, battery.id))
    return interpret(circuit, netlist, anyLoopClosed ? "ok" : "open", zeroSolution(netlist), true)
  }
}
