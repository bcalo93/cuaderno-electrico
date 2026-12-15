import type { NumberField } from "@/domain/catalog/types"

// Slider logarítmico: posiciones enteras repartidas en log(min..max).
export const LOG_SLIDER_STEPS = 1000

/**
 * Texto del input numérico: coma decimal. Los valores del rango del campo nunca
 * necesitan notación científica.
 */
export function formatNumberText(value: number): string {
  return String(value).replace(".", ",")
}

/** Acepta coma o punto decimal; nulo si no es un número finito. */
export function parseNumberText(text: string): number | null {
  const normalized = text.trim().replace(",", ".")
  if (normalized === "") {
    return null
  }
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

/** Recorte al rango del campo, además del recorte que hace el dominio al guardar. */
export function clampToField(field: NumberField, value: number): number {
  return Math.min(Math.max(value, field.min), field.max)
}

/** Ancla los pasos en el mínimo, como hace el slider nativo. */
export function snapToStep(field: NumberField, value: number): number {
  return field.min + Math.round((value - field.min) / field.step) * field.step
}

/**
 * El solver devuelve -0 cuando no circula corriente; en la pantalla es un 0
 * común (el formateador de números no lo reescribe solo).
 */
export function displayValue(value: number): number {
  return value === 0 ? 0 : value
}

export function sliderPositionOf(field: NumberField, value: number): number {
  const span = Math.log(field.max / field.min)
  return Math.round((Math.log(clampToField(field, value) / field.min) / span) * LOG_SLIDER_STEPS)
}

function fromSliderPosition(field: NumberField, position: number): number {
  const span = Math.log(field.max / field.min)
  return field.min * Math.exp((position / LOG_SLIDER_STEPS) * span)
}

/** Próximo valor del slider: traslada la posición logarítmica o lineal y ancla al paso. */
export function sliderValue(field: NumberField, position: number): number {
  const next =
    field.scale === "log"
      ? snapToStep(field, fromSliderPosition(field, position))
      : snapToStep(field, position)
  return clampToField(field, next)
}
