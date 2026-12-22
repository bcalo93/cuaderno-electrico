import type { SimulationStatus } from "@/domain/simulation/simulate"

// Status displayed at the right side of the bar (design section 10). No spinner or blinking.
export const STATUS_TEXT: Record<SimulationStatus, string> = {
  empty: "Sin circuito",
  "no-source": "Falta una pila",
  open: "Circuito abierto",
  short: "Cortocircuito",
  ok: "Corriente circulando",
}

export function statusClass(status: SimulationStatus): string {
  if (status === "ok") {
    return "text-[var(--accent)]"
  }
  if (status === "short") {
    return "text-[var(--danger)]"
  }
  return "text-[var(--ink-soft)]"
}
