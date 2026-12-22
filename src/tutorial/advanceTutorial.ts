import type { TutorialStep } from "@/content/tutorial"
import { isConditionMet } from "@/domain/tutorial/conditions"
import type { ConditionFacts } from "@/domain/tutorial/conditions"

export interface TutorialAdvance {
  stepIndex: number
  completed: boolean
}

/**
 * Advances from the current step, skipping steps whose conditions are already
 * met. Always show `ack` steps. Reaching the end completes the tutorial.
 */
export function advanceTutorial(
  currentIndex: number,
  steps: readonly TutorialStep[],
  facts: ConditionFacts
): TutorialAdvance {
  let next = currentIndex + 1
  while (next < steps.length) {
    const candidate = steps[next]
    if (candidate === undefined || candidate.condition.type === "ack") {
      break
    }
    if (!isConditionMet(candidate.condition, facts)) {
      break
    }
    next += 1
  }
  if (next >= steps.length) {
    return { stepIndex: steps.length, completed: true }
  }
  return { stepIndex: next, completed: false }
}
