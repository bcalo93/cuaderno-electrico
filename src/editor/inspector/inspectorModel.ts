import type { NumberField } from "@/domain/catalog/types"
import type { ComponentPatch } from "@/domain/model/circuit"
import type { CircuitComponent } from "@/domain/model/types"

/** Valor numérico vivo del campo, o nulo si este componente no lo tiene. */
export function numericValueOf(
  component: CircuitComponent,
  key: NumberField["key"]
): number | null {
  switch (component.type) {
    case "battery":
      return key === "voltage" ? component.props.voltage : null
    case "resistor":
      return key === "resistance" ? component.props.resistance : null
    case "lamp":
      if (key === "resistance") {
        return component.props.resistance
      }
      return key === "ratedVoltage" ? component.props.ratedVoltage : null
    default:
      return null
  }
}

/**
 * Patch que cambia el campo numérico, o nulo si el valor no cambia o el
 * componente no admite ese campo. Evita entradas de historial redundantes.
 */
export function numberPatch(
  component: CircuitComponent,
  key: NumberField["key"],
  value: number
): ComponentPatch | null {
  switch (component.type) {
    case "battery":
      return key === "voltage" && component.props.voltage !== value
        ? { props: { voltage: value } }
        : null
    case "resistor":
      return key === "resistance" && component.props.resistance !== value
        ? { props: { resistance: value } }
        : null
    case "lamp":
      if (key === "resistance" && component.props.resistance !== value) {
        return { props: { resistance: value } }
      }
      if (key === "ratedVoltage" && component.props.ratedVoltage !== value) {
        return { props: { ratedVoltage: value } }
      }
      return null
    default:
      return null
  }
}

/** Patch de etiqueta, o nulo si el texto no cambió. */
export function labelPatch(component: CircuitComponent, label: string): ComponentPatch | null {
  return component.label === label ? null : { label }
}
