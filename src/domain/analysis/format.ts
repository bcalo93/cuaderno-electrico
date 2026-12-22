const numberFormat = new Intl.NumberFormat("es-419", { maximumSignificantDigits: 3 })
const DISPLAY_ZERO_THRESHOLD = 1e-9

/**
 * Number format from architecture section 12: three significant digits, a
 * decimal comma, and a space before the unit (`9 V`, `0,45 A`, `100 Ω`).
 * Null reading: `—`. Magnitudes below the numerical-noise threshold display as zero.
 * Negative readings use the same minus glyph as the battery's negative plate.
 *
 * Recent ICU versions format `es-419` with a decimal point and thousands comma;
 * replace the separators to match the design's Spanish format («4,5», «100.000»).
 */
export function formatValue(value: number | null, unit: string): string {
  if (value === null) {
    return "—"
  }
  const displayedValue = Math.abs(value) < DISPLAY_ZERO_THRESHOLD ? 0 : value
  const text = numberFormat
    .formatToParts(displayedValue)
    .map((part) => {
      if (part.type === "decimal") {
        return ","
      }
      if (part.type === "group") {
        return "."
      }
      if (part.type === "minusSign") {
        return "\u2212"
      }
      return part.value
    })
    .join("")
  return `${text} ${unit}`
}
