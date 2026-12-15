import { Position } from "@xyflow/react"

import { formatValue } from "@/domain/analysis/format"
import { specOf } from "@/domain/catalog"
import type { NumberField } from "@/domain/catalog/types"
import { terminalPosition } from "@/domain/model/geometry"
import type { CircuitComponent, TerminalId } from "@/domain/model/types"
import type { SimulationResult } from "@/domain/simulation/simulate"

/** Etiqueta bajo el símbolo (diseño 6). La unión y la lámpara no llevan. */
export function captionOf(component: CircuitComponent, result: SimulationResult): string | null {
  switch (component.type) {
    case "battery":
      return formatValue(component.props.voltage, "V")
    case "resistor":
      return formatValue(component.props.resistance, "Ω")
    case "switch":
      return component.props.closed ? "cerrado" : "abierto"
    case "ammeter":
    case "voltmeter": {
      // La lectura de la simulación, o «—» si no la hay (diseño 6). El solver
      // devuelve -0 cuando no circula corriente; en la pantalla es un 0 común,
      // igual que en el inspector.
      const reading = result.meters[component.id]?.value ?? null
      const value = reading === 0 ? 0 : reading
      return formatValue(value, component.type === "ammeter" ? "A" : "V")
    }
    case "lamp":
    case "junction":
      return null
  }
}

/** Nivel visual de carga de la pila, entre 0 y 1, o indefinido si no aplica. */
export function batteryLevelOf(component: CircuitComponent): number | undefined {
  if (component.type !== "battery") {
    return undefined
  }
  // El spec de la pila siempre declara el campo numérico del voltaje.
  const voltageField = specOf(component).fields.find(
    (field): field is NumberField => field.kind === "number" && field.key === "voltage"
  )!
  const level = component.props.voltage / voltageField.max
  return Number.isFinite(level) ? Math.min(Math.max(level, 0), 1) : 0
}

/** Punto del borne dentro de la caja del nodo: la geometría del dominio, sin duplicarla. */
export function handlePoint(
  component: CircuitComponent,
  terminalId: TerminalId
): { x: number; y: number } {
  const { width, height } = specOf(component).size
  const absolute = terminalPosition(component, terminalId)
  return { x: absolute.x - component.x + width / 2, y: absolute.y - component.y + height / 2 }
}

/** Lado del borne respecto del centro, para el ancla de conexión. */
export function anchor(dx: number, dy: number): Position {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? Position.Right : Position.Left
  }
  return dy >= 0 ? Position.Bottom : Position.Top
}
