import type { ReactElement, ReactNode } from "react"

import { useSimulation } from "@/store/useSimulation"
import { StatusBanner } from "@/ui/StatusBanner"

/**
 * Partes del cuerpo con los valores en mono, dentro de la frase (diseño 13).
 * El cuerpo llega como texto plano desde `explain`; aquí solo se parte donde
 * empieza un valor formateado (`0,45 A`, `4,5 V`) y esa parte se pinta en mono.
 */
export function bodyWithMonoValues(body: string): ReactNode[] {
  const measurement = /\d[\d.,]*(?:\s?(?:[a-zA-Z]*Ω|[a-zA-Z]+))?/g
  const parts: ReactNode[] = []
  let cursor = 0
  let match = measurement.exec(body)
  while (match !== null) {
    if (match.index > cursor) {
      parts.push(body.slice(cursor, match.index))
    }
    parts.push(
      <span key={match.index} className="font-mono">
        {match[0]}
      </span>
    )
    cursor = match.index + match[0].length
    match = measurement.exec(body)
  }
  if (cursor < body.length) {
    parts.push(body.slice(cursor))
  }
  return parts
}

/**
 * Panel «Qué está pasando» (diseño 13). El título y el cuerpo según `kind` ya
 * salen armados de `explain` por `useSimulation`: el panel no vuelve a llamarlo
 * ni redacta texto propio.
 */
export function ExplanationPanel(): ReactElement {
  const { explanation } = useSimulation()
  return (
    <section>
      <h2 className="text-lg font-bold">{explanation.title}</h2>
      <StatusBanner placement="panel" />
      <p className="mt-3">{bodyWithMonoValues(explanation.body)}</p>
    </section>
  )
}
