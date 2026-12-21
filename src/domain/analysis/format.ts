const numberFormat = new Intl.NumberFormat("es-419", { maximumSignificantDigits: 3 })
const DISPLAY_ZERO_THRESHOLD = 1e-9

/**
 * Formato de números de la arquitectura 12: tres cifras significativas, coma
 * decimal y unidad con espacio (`9 V`, `0,45 A`, `100 Ω`). Lectura nula: `—`.
 * Las magnitudes menores que el umbral de ruido numérico se muestran como cero.
 *
 * El ICU reciente formatea `es-419` con punto decimal y coma de miles; se
 * vuelven los separadores a los del español del diseño («4,5», «100.000»).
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
      return part.value
    })
    .join("")
  return `${text} ${unit}`
}
