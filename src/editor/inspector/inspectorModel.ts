import type { NumberField } from "@/domain/catalog/types"
import type { ComponentPatch } from "@/domain/model/circuit"
import type { CircuitComponent } from "@/domain/model/types"

/** Current numeric value for the field, or null if this component does not have it. */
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
 * Patch that changes the numeric field, or null if the value is unchanged or
 * the component does not support that field. Avoids redundant history entries.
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

/** Label patch, or null if the text did not change. */
export function labelPatch(component: CircuitComponent, label: string): ComponentPatch | null {
  return component.label === label ? null : { label }
}
