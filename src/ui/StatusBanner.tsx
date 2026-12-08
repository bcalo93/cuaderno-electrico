import type { ReactElement } from "react"
import { Info, Unplug } from "lucide-react"

import type { SimulationStatus } from "@/domain/simulation/simulate"
import type { TutorialState } from "@/store/circuitStore"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"

/**
 * Primer paso del tutorial en que el banner de circuito abierto se permite: en
 * los pasos 1 a 3 (índices 0, 1 y 2) no se regaña a quien todavía está
 * conectando (diseño 11).
 */
const OPEN_BANNER_FIRST_STEP = 3

/**
 * El mensaje exacto de circuito abierto (arquitectura 8.5). Con él se separa el
 * banner abierto del de advertencia de medidor: los dos comparten franja, pero
 * la advertencia tiene prioridad y nunca se suprime (diseño 11).
 */
const OPEN_MESSAGE =
  "El circuito está abierto. La corriente solo circula si hay un camino cerrado entre los dos bornes de la pila."

/**
 * ¿Se muestra el banner de circuito abierto con este tutorial y este estado de
 * simulación? (diseño 11). Aplica solo cuando el mensaje del resultado es el de
 * circuito abierto: si el mensaje es una advertencia de medidor, esa manda y se
 * muestra siempre. T15 reutiliza esta función tal cual.
 */
export function shouldShowOpenBanner(
  tutorial: TutorialState | null,
  status: SimulationStatus,
): boolean {
  if (status !== "open" && status !== "ok") {
    return false
  }
  return !(tutorial !== null && tutorial.active && tutorial.stepIndex < OPEN_BANNER_FIRST_STEP)
}

/**
 * Banner de estado sobre el lienzo (diseño 11): una sola franja, no un modal.
 * Prioridad cortocircuito > advertencia de medidor > circuito abierto, ya
 * resuelta por `message` de la simulación; aquí solo se pinta y se suprime el
 * abierto durante los tres primeros pasos del tutorial.
 */
export function StatusBanner(): ReactElement | null {
  const tutorial = useCircuitStore((state) => state.tutorial)
  const { result } = useSimulation()
  const { status, message } = result
  if (message === null) {
    return null
  }
  const short = status === "short"
  if (message === OPEN_MESSAGE && !shouldShowOpenBanner(tutorial, status)) {
    return null
  }
  const Icon = short ? Unplug : Info
  return (
    <div
      role="status"
      className={`mx-4 my-3 flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold ${
        short
          ? "bg-[var(--danger-bg)] text-[var(--danger)]"
          : "bg-[var(--info-bg)] text-[var(--info)]"
      }`}
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}
