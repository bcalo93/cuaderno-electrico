import type { TutorialStep } from "@/content/tutorial"
import { isConditionMet } from "@/domain/tutorial/conditions"
import type { ConditionFacts } from "@/domain/tutorial/conditions"

export interface TutorialAdvance {
  stepIndex: number
  completed: boolean
}

/**
 * Avanza desde el paso actual saltando los pasos cuya condición ya se cumple.
 * Los pasos `ack` siempre se muestran. Llegar al final cierra el tutorial.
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
