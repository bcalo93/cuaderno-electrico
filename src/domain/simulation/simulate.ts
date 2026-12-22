import { electricalOf } from "../catalog"
import type { Circuit } from "../model/types"
import { interpret } from "./interpret"
import type { BranchReading, SimulationResult, SimulationStatus } from "./interpret"
import { SingularMatrixError } from "./linear"
import { hasConductivePath, solveMna, zeroSolution } from "./mna"
import { buildNetlist, isShorted } from "./netlist"

export type { BranchReading, SimulationResult, SimulationStatus }

/**
 * Simulates the circuit and returns classroom readings. A lamp that exceeds
 * its rated voltage burns out, opens, and requires the circuit to be simulated again.
 * Never throws: unsolvable states are reported through `status` and `message`.
 */
export function simulate(circuit: Circuit): SimulationResult {
  const result = simulateCircuit(circuit)
  const newlyBurned = new Set(
    circuit.components
      .filter(
        (component) =>
          component.type === "lamp" &&
          component.props.burned !== true &&
          result.lamps[component.id]?.overdriven === true
      )
      .map((component) => component.id)
  )
  if (newlyBurned.size === 0) {
    return result
  }
  const burnedCircuit: Circuit = {
    ...circuit,
    components: circuit.components.map((component) =>
      component.type === "lamp" && newlyBurned.has(component.id)
        ? { ...component, props: { ...component.props, burned: true } }
        : component
    ),
  }
  return simulateCircuit(burnedCircuit)
}

/**
 * Persists damage detected by `simulate` in the editable circuit. The change
 * is saved alongside the edit that caused the overvoltage.
 */
export function persistBurnedLamps(circuit: Circuit): Circuit {
  const result = simulate(circuit)
  let changed = false
  const components = circuit.components.map((component) => {
    if (
      component.type !== "lamp" ||
      component.props.burned === true ||
      result.lamps[component.id]?.burned !== true
    ) {
      return component
    }
    changed = true
    return { ...component, props: { ...component.props, burned: true } }
  })
  return changed ? { ...circuit, components } : circuit
}

function simulateCircuit(circuit: Circuit): SimulationResult {
  const netlist = buildNetlist(circuit)

  // 1. Empty: there are no components.
  if (circuit.components.length === 0) {
    return interpret(circuit, netlist, "empty", zeroSolution(netlist), false)
  }

  // 2. No battery: there are components, but no voltage-source role.
  const batteries = circuit.components.filter(
    (component) => electricalOf(component).kind === "voltage-source"
  )
  if (batteries.length === 0) {
    return interpret(circuit, netlist, "no-source", zeroSolution(netlist), false)
  }

  // 3. Short circuit, before building the matrix.
  if (isShorted(circuit) || netlist.shortedSources.length > 0) {
    return interpret(circuit, netlist, "short", zeroSolution(netlist), false)
  }

  // 4. Open: if a battery has no closed path, no matrix is needed (8.5).
  if (batteries.some((battery) => !hasConductivePath(netlist, battery.id))) {
    return interpret(circuit, netlist, "open", zeroSolution(netlist), true)
  }

  // 5. Solve. Catch a singular matrix; it must never reach React (8.5).
  try {
    return interpret(circuit, netlist, "ok", solveMna(netlist), false)
  } catch (error) {
    if (!(error instanceof SingularMatrixError)) {
      throw error
    }
    // If floating nodes or a missing loop prevent a unique solution, treat the
    // result as an open circuit, never as `ok` with zero current (8.5).
    return interpret(circuit, netlist, "open", zeroSolution(netlist), true)
  }
}
