const numberFormat = new Intl.NumberFormat("es-419", { maximumSignificantDigits: 3 })

/**
 * Formato de números de la arquitectura 12: tres cifras significativas, coma
 * decimal y unidad con espacio (`9 V`, `0,45 A`, `100 Ω`). Lectura nula: `—`.
 *
 * El ICU reciente formatea `es-419` con punto decimal y coma de miles; se
 * vuelven los separadores a los del español del diseño («4,5», «100.000»).
 */
export function formatValue(value: number | null, unit: string): string {
  if (value === null) {
    return "—"
  }
  const text = numberFormat
    .formatToParts(value)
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
