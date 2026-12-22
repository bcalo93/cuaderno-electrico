import type { NumberField } from "@/domain/catalog/types"

// Logarithmic slider: integer positions distributed across log(min..max).
export const LOG_SLIDER_STEPS = 1000

/**
 * Numeric input text uses a decimal comma. Values in the field's range never
 * need scientific notation.
 */
export function formatNumberText(value: number): string {
  return String(value).replace(".", ",")
}

/** Accepts a decimal comma or point; returns null if the value is not finite. */
export function parseNumberText(text: string): number | null {
  const normalized = text.trim().replace(",", ".")
  if (normalized === "") {
    return null
  }
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

/** Clamp to the field range, in addition to the domain clamp when saving. */
export function clampToField(field: NumberField, value: number): number {
  return Math.min(Math.max(value, field.min), field.max)
}

/** Anchor steps at the minimum, like the native slider. */
export function snapToStep(field: NumberField, value: number): number {
  return field.min + Math.round((value - field.min) / field.step) * field.step
}

/**
 * The solver returns -0 when no current flows; display it as ordinary 0
 * (the number formatter does not rewrite it by itself).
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

/** Next slider value: map the logarithmic or linear position and snap to the step. */
export function sliderValue(field: NumberField, position: number): number {
  const next =
    field.scale === "log"
      ? snapToStep(field, fromSliderPosition(field, position))
      : snapToStep(field, position)
  return clampToField(field, next)
}
