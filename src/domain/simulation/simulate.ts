import { electricalOf } from "../catalog"
import type { Circuit } from "../model/types"
import { interpret } from "./interpret"
import type { BranchReading, SimulationResult, SimulationStatus } from "./interpret"
import { SingularMatrixError } from "./linear"
import { hasConductivePath, solveMna, zeroSolution } from "./mna"
import { buildNetlist, isShorted } from "./netlist"

export type { BranchReading, SimulationResult, SimulationStatus }

/**
 * Simula el circuito y devuelve las lecturas del aula. Una lámpara que excede
 * su tensión nominal se quema, se abre y obliga a simular de nuevo el circuito.
 * Nunca lanza: los estados sin solución se reportan con `status` y `message`.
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
 * Conserva el daño detectado por `simulate` en el circuito editable. El cambio
 * se guarda junto con la edición que causó la sobretensión.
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

  // 1. Vacío: no hay componentes.
  if (circuit.components.length === 0) {
    return interpret(circuit, netlist, "empty", zeroSolution(netlist), false)
  }

  // 2. Sin pila: hay componentes, pero ningún rol voltage-source.
  const batteries = circuit.components.filter(
    (component) => electricalOf(component).kind === "voltage-source"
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
    // Sin solución única por nodos flotantes o falta de lazo cerrado, el
    // resultado cuenta como circuito abierto, nunca como ok en cero (8.5).
    return interpret(circuit, netlist, "open", zeroSolution(netlist), true)
  }
}
