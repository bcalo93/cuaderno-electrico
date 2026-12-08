import type { Circuit, ComponentType } from "../model/types"

/**
 * Condición de avance de un paso del tutorial (arquitectura 13). `ack` no pide
 * nada: el paso se supera con el botón. Las demás esperan una acción del
 * alumno, sin exigir una topología concreta.
 */
export type StepCondition =
  | { type: "ack" }
  | { type: "count"; component: ComponentType; min: number }
  | { type: "lampLit" }
  | { type: "switchToggled" }

/** Brillo mayor que este valor cuenta como lámpara encendida (arquitectura 13). */
const LIT_THRESHOLD = 0.05

/** Hechos puros que el runner reúne del circuito y de la simulación. */
export interface ConditionFacts {
  circuit: Circuit
  /** Brillo que reporta la simulación, uno por lámpara. */
  lampBrightness: readonly number[]
  switchToggled: boolean
}

/**
 * ¿Cumple el paso su condición con estos hechos? Pura, sin React ni store, para
 * testearla sin montar la interfaz (arquitectura 13).
 */
export function isConditionMet(condition: StepCondition, facts: ConditionFacts): boolean {
  switch (condition.type) {
    case "ack":
      return true
    case "count": {
      const count = facts.circuit.components.filter(
        (component) => component.type === condition.component,
      ).length
      return count >= condition.min
    }
    case "lampLit":
      return facts.lampBrightness.some((brightness) => brightness > LIT_THRESHOLD)
    case "switchToggled":
      return facts.switchToggled
  }
}
