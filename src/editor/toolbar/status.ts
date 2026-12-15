import type { SimulationStatus } from "@/domain/simulation/simulate"

// Estado de la derecha de la barra (diseño 10). No es un spinner y no parpadea.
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
