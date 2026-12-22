import type { SimulationResult } from "./interpret"

/**
 * Model used to describe the direction of current (architecture section 8.9).
 * `conventional` is the flow of positive charge, from the battery's positive
 * terminal through the circuit back to the negative one. `real` is electron
 * flow: the same situation described in the opposite direction.
 */
export type CurrentConvention = "conventional" | "real"

/**
 * The solver reports readings against the terminals (current from `a` to `b`,
 * voltage at `a` minus voltage at `b`), which is the conventional model. In the
 * `real` model the readings follow electron flow, so every signed quantity
 * flips sign: the wires animate the other way and the meters mark the opposite
 * sign.
 *
 * Node potentials, power, brightness, and the status are independent of the
 * convention: power is the product of the two flipped quantities and
 * brightness depends on I².
 */
export function applyConvention(
  result: SimulationResult,
  convention: CurrentConvention
): SimulationResult {
  if (convention === "conventional") {
    return result
  }
  const meters: SimulationResult["meters"] = {}
  for (const [id, meter] of Object.entries(result.meters)) {
    meters[id] = meter.value === null ? meter : { ...meter, value: -meter.value }
  }
  return {
    ...result,
    branches: result.branches.map((branch) => ({
      ...branch,
      current: -branch.current,
      voltage: -branch.voltage,
    })),
    wireCurrents: flipped(result.wireCurrents),
    meters,
  }
}

function flipped(values: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, -value]))
}
