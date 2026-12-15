import type { ReactElement } from "react"
import { Info, Unplug } from "lucide-react"

import { useSimulation } from "@/store/useSimulation"

const OPEN_CIRCUIT_MESSAGE =
  "El circuito está abierto. La corriente solo circula si hay un camino cerrado entre los dos bornes de la pila."

interface StatusBannerProps {
  placement: "canvas" | "panel"
}

/**
 * Franja de estado informativo, no un modal. La prioridad cortocircuito >
 * advertencia de medidor ya viene resuelta por `message` de la simulación. El
 * mensaje general de circuito abierto se omite porque el panel explicativo ya
 * cumple esa función.
 */
export function StatusBanner({ placement }: StatusBannerProps): ReactElement | null {
  const { result } = useSimulation()
  const { status, message } = result
  if (message === null || message === OPEN_CIRCUIT_MESSAGE) return null

  const short = status === "short"
  const Icon = short ? Unplug : Info
  return (
    <div
      role="status"
      className={`${placement === "canvas" ? "mx-4 my-3" : "mt-3"} flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold ${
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
