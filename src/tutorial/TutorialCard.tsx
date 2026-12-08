import { useEffect, useMemo, useState } from "react"
import type { ReactElement } from "react"

import { TUTORIAL_CLOSING, TUTORIAL_STEPS } from "@/content/tutorial"
import { isConditionMet } from "@/domain/tutorial/conditions"
import type { ConditionFacts } from "@/domain/tutorial/conditions"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"

/** Segundos sin cumplir la condición antes de mostrar la ayuda del paso. */
const HELP_DELAY_MS = 40_000

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const primaryButton = `min-h-11 rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] hover:opacity-90 ${focusRing}`

const quietButton = `min-h-11 rounded-lg px-2 font-semibold text-[var(--ink-soft)] hover:bg-[var(--line)] ${focusRing}`

/**
 * Anillo del elemento que toca el paso (diseño 14): pulsa cada 1.5 s y queda
 * fijo con `prefers-reduced-motion`. Vive aquí porque se aplica por clase sobre
 * el `data-tour` señalado, fuera del árbol de la tarjeta.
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
  /**
   * Abrir el diálogo de ejemplos desde el paso de cierre. T16 conecta este
   * callback con el diálogo; hasta entonces el botón solo cierra la tarjeta.
   */
  onShowExamples?: () => void
}

export function TutorialCard({ onShowExamples }: TutorialCardProps): ReactElement | null {
  const tutorial = useCircuitStore((state) => state.tutorial)
  const circuit = useCircuitStore((state) => state.circuit)
  const setTutorial = useCircuitStore((state) => state.setTutorial)
  const { result } = useSimulation()
  const [helpVisible, setHelpVisible] = useState(false)

  const facts: ConditionFacts = useMemo(
    () => ({
      circuit,
      lampBrightness: Object.values(result.lamps).map((lamp) => lamp.brightness),
      switchToggled: tutorial.switchToggled,
    }),
    [circuit, result.lamps, tutorial.switchToggled],
  )

  const step = tutorial.completed ? undefined : TUTORIAL_STEPS[tutorial.stepIndex]
  const target = step?.target ?? null

  // El contador de los 40 s arranca con cada paso (diseño 14).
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
    // Si el alumno se adelantó, los pasos cuya condición ya se cumple se saltan
    // (arquitectura 13). Los pasos `ack` siempre se muestran.
    let next = tutorial.stepIndex + 1
    while (next < TUTORIAL_STEPS.length) {
      const candidate = TUTORIAL_STEPS[next]
      if (candidate === undefined || candidate.condition.type === "ack") {
        break
      }
      if (!isConditionMet(candidate.condition, facts)) {
        break
      }
      next += 1
    }
    if (next >= TUTORIAL_STEPS.length) {
      setTutorial({ stepIndex: TUTORIAL_STEPS.length, completed: true })
      return
    }
    setTutorial({ stepIndex: next })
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
  const body = step === undefined ? TUTORIAL_CLOSING.body : step.body

  return (
    <>
      <style>{RING_CSS}</style>
      <section
        aria-label="Tutorial"
        className="pointer-events-auto absolute bottom-4 left-1/2 z-10 w-[calc(100%-2rem)] max-w-[360px] -translate-x-1/2 rounded-lg border border-[var(--line-strong)] bg-[var(--panel)] p-4 shadow-[0_1px_0_rgba(28,36,48,0.06)] max-md:top-2 max-md:bottom-auto"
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
          <p className={`mt-4 ${helpVisible && step.help !== null ? "" : "text-[var(--ink-soft)]"}`}>
            {helpVisible && step.help !== null ? step.help : "Te espero"}
          </p>
        )}
      </section>
    </>
  )
}
