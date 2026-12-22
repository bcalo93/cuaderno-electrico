import { Position } from "@xyflow/react"

import { formatValue } from "@/domain/analysis/format"
import { specOf } from "@/domain/catalog"
import type { NumberField } from "@/domain/catalog/types"
import { terminalPosition } from "@/domain/model/geometry"
import type { CircuitComponent, TerminalId } from "@/domain/model/types"
import type { SimulationResult } from "@/domain/simulation/simulate"

/** Label below the symbol (design section 6). Junctions and lamps have none. */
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
      // Simulation reading, or «—» if there is none (design section 6). The
      // solver returns -0 when no current flows; display it as ordinary 0,
      // just as in the inspector.
      const reading = result.meters[component.id]?.value ?? null
      const value = reading === 0 ? 0 : reading
      return formatValue(value, component.type === "ammeter" ? "A" : "V")
    }
    case "lamp":
    case "junction":
      return null
  }
}

/** Battery charge shown visually, between 0 and 1, or undefined if not applicable. */
export function batteryLevelOf(component: CircuitComponent): number | undefined {
  if (component.type !== "battery") {
    return undefined
  }
  // The battery spec always declares the numeric voltage field.
  const voltageField = specOf(component).fields.find(
    (field): field is NumberField => field.kind === "number" && field.key === "voltage"
  )!
  const level = component.props.voltage / voltageField.max
  return Number.isFinite(level) ? Math.min(Math.max(level, 0), 1) : 0
}

/** Terminal point in local node coordinates, using the domain geometry. */
export function handlePoint(
  component: CircuitComponent,
  terminalId: TerminalId
): { x: number; y: number } {
  const { width, height } = specOf(component).size
  const absolute = terminalPosition(component, terminalId)
  return { x: absolute.x - component.x + width / 2, y: absolute.y - component.y + height / 2 }
}

/** Terminal side relative to the center, used for the connection anchor. */
export function anchor(dx: number, dy: number): Position {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? Position.Right : Position.Left
  }
  return dy >= 0 ? Position.Bottom : Position.Top
}
