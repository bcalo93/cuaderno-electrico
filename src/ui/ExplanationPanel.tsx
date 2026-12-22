import type { ReactElement, ReactNode } from "react"

import { useSimulation } from "@/store/useSimulation"
import { StatusBanner } from "@/ui/StatusBanner"

/**
 * Body segments with values in monospaced text within the sentence (design
 * section 13). The body arrives as plain text from `explain`; split it only
 * where a formatted value (`0,45 A`, `4,5 V`) begins and render that part in mono.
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
 * «Qué está pasando» panel (design section 13). `useSimulation` gets the title
 * and body for each `kind` from `explain`; the panel does not call it again or
 * write its own copy.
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
