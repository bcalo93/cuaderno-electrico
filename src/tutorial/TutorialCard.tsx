import { useEffect, useMemo, useState } from "react"
import type { ReactElement } from "react"

import { TUTORIAL_CLOSING, TUTORIAL_STEPS } from "@/content/tutorial"
import { isConditionMet } from "@/domain/tutorial/conditions"
import type { ConditionFacts } from "@/domain/tutorial/conditions"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"
import { advanceTutorial } from "@/tutorial/advanceTutorial"

/** Time in seconds without meeting the condition before showing step help. */
const HELP_DELAY_MS = 40_000

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const primaryButton = `min-h-11 rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] hover:opacity-90 ${focusRing}`

const quietButton = `min-h-11 rounded-lg px-2 font-semibold text-[var(--ink-soft)] hover:bg-[var(--line)] ${focusRing}`

/**
 * Ring for the element targeted by a step (design section 14): pulses every
 * 1.5 s and stays static with `prefers-reduced-motion`. It lives here because
 * a class is applied to the targeted `data-tour`, outside the card's tree.
 */
const RING_CSS = `
.tour-ring {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  animation: tour-ring-pulse 1.5s ease-in-out infinite;
}
@keyframes tour-ring-pulse {
  from,
  to {
    outline-offset: 2px;
  }
  50% {
    outline-offset: 6px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tour-ring {
    animation: none;
  }
}
`

interface TutorialCardProps {
  /** Open the examples dialog from the closing step (design section 14). */
  onShowExamples?: () => void
}

export function TutorialCard({ onShowExamples }: TutorialCardProps): ReactElement | null {
  const tutorial = useCircuitStore((state) => state.tutorial)
  const circuit = useCircuitStore((state) => state.circuit)
  const convention = useCircuitStore((state) => state.currentConvention)
  const setTutorial = useCircuitStore((state) => state.setTutorial)
  const { result } = useSimulation()
  const [helpVisible, setHelpVisible] = useState(false)

  const facts: ConditionFacts = useMemo(
    () => ({
      circuit,
      lampBrightness: Object.values(result.lamps).map((lamp) => lamp.brightness),
      switchToggled: tutorial.switchToggled,
    }),
    [circuit, result.lamps, tutorial.switchToggled]
  )

  const step = tutorial.completed ? undefined : TUTORIAL_STEPS[tutorial.stepIndex]
  const target = step?.target ?? null

  // Start the 40 s timer for each step (design section 14).
  useEffect(() => {
    setHelpVisible(false)
    const timer = window.setTimeout(() => setHelpVisible(true), HELP_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [tutorial.stepIndex, tutorial.active])

  useEffect(() => {
    if (!tutorial.active || target === null) {
      return
    }
    const element = document.querySelector(`[data-tour="${target}"]`)
    if (element === null) {
      return
    }
    element.classList.add("tour-ring")
    return () => element.classList.remove("tour-ring")
  }, [target, tutorial.active])

  function handleNext(): void {
    // If the student gets ahead, skip steps whose conditions are already met
    // (architecture section 13). Always show `ack` steps.
    setTutorial(advanceTutorial(tutorial.stepIndex, TUTORIAL_STEPS, facts))
  }

  function handleDismiss(): void {
    setTutorial({ active: false })
  }

  function handleShowExamples(): void {
    onShowExamples?.()
    setTutorial({ active: false })
  }

  if (!tutorial.active) {
    return null
  }

  const counter =
    step === undefined ? null : (
      <p className="text-sm font-semibold text-[var(--ink-soft)]">
        {tutorial.stepIndex + 1} de {TUTORIAL_STEPS.length}
      </p>
    )
  const title = step === undefined ? TUTORIAL_CLOSING.title : step.title
  // A step that names a direction shows its copy in the active current model.
  const body =
    step === undefined ? TUTORIAL_CLOSING.body : (step.bodyByModel?.[convention] ?? step.body)

  return (
    <>
      <style>{RING_CSS}</style>
      <section
        aria-label="Tutorial"
        data-tutorial-card
        className="pointer-events-auto absolute bottom-4 left-1/2 z-10 w-[calc(100%-2rem)] max-w-[360px] -translate-x-1/2 rounded-lg border border-[var(--line-strong)] bg-[var(--panel)] p-4 shadow-[var(--shadow)] max-md:top-2 max-md:bottom-auto"
      >
        <div
          className={`flex items-start gap-2 ${counter === null ? "justify-end" : "justify-between"}`}
        >
          {counter}
          <button type="button" onClick={handleDismiss} className={quietButton}>
            Ahora no
          </button>
        </div>
        <h2 className="mt-1 text-lg font-bold">{title}</h2>
        <p className="mt-2">{body}</p>
        {step === undefined ? (
          <div className="mt-4">
            <button type="button" onClick={handleShowExamples} className={primaryButton}>
              {TUTORIAL_CLOSING.button}
            </button>
          </div>
        ) : step.condition.type === "ack" || isConditionMet(step.condition, facts) ? (
          <div className="mt-4">
            <button type="button" onClick={handleNext} className={primaryButton}>
              {step.button}
            </button>
          </div>
        ) : (
          <p
            className={`mt-4 ${helpVisible && step.help !== null ? "" : "text-[var(--ink-soft)]"}`}
          >
            {helpVisible && step.help !== null ? step.help : "Te espero"}
          </p>
        )}
      </section>
    </>
  )
}
