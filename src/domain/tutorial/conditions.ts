import type { Circuit, ComponentType } from "../model/types"

/**
 * Condition for advancing a tutorial step (architecture section 13). `ack`
 * requires nothing: the student advances with the button. Other conditions
 * wait for an action without requiring a specific topology.
 */
export type StepCondition =
  | { type: "ack" }
  | { type: "count"; component: ComponentType; min: number }
  | { type: "lampLit" }
  | { type: "switchToggled" }

/** Brightness above this value counts as a lit lamp (architecture section 13). */
const LIT_THRESHOLD = 0.05

/** Pure facts that the runner gathers from the circuit and simulation. */
export interface ConditionFacts {
  circuit: Circuit
  /** Brightness reported by the simulation, one value per lamp. */
  lampBrightness: readonly number[]
  switchToggled: boolean
}

/**
 * Does this step's condition hold for these facts? Keep this pure, without
 * React or the store, so it can be tested without mounting the UI (13).
 */
export function isConditionMet(condition: StepCondition, facts: ConditionFacts): boolean {
  switch (condition.type) {
    case "ack":
      return true
    case "count": {
      const count = facts.circuit.components.filter(
        (component) => component.type === condition.component
      ).length
      return count >= condition.min
    }
    case "lampLit":
      return facts.lampBrightness.some((brightness) => brightness > LIT_THRESHOLD)
    case "switchToggled":
      return facts.switchToggled
  }
}
