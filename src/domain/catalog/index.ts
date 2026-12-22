import type { CircuitComponent, ComponentType } from "../model/types"
import { ammeterSpec } from "./ammeter"
import { batterySpec } from "./battery"
import { junctionSpec } from "./junction"
import { lampSpec } from "./lamp"
import { resistorSpec } from "./resistor"
import { switchSpec } from "./switch"
import type { ComponentSpec, ElectricalRole } from "./types"
import { voltmeterSpec } from "./voltmeter"

export type Catalog = { [K in ComponentType]: ComponentSpec<K> }

export const catalog: Catalog = {
  battery: batterySpec,
  resistor: resistorSpec,
  lamp: lampSpec,
  switch: switchSpec,
  ammeter: ammeterSpec,
  voltmeter: voltmeterSpec,
  junction: junctionSpec,
}

export function getSpec<K extends ComponentType>(type: K): ComponentSpec<K> {
  return catalog[type]
}

export function specOf<K extends ComponentType>(component: { type: K }): ComponentSpec<K> {
  return catalog[component.type]
}

// The domain's only ComponentType switch: each branch returns the narrowed
// spec's role so no algorithm has to discriminate by type again.
export function electricalOf(component: CircuitComponent): ElectricalRole {
  switch (component.type) {
    case "battery":
      return catalog.battery.electrical(component.props)
    case "resistor":
      return catalog.resistor.electrical(component.props)
    case "lamp":
      return catalog.lamp.electrical(component.props)
    case "switch":
      return catalog.switch.electrical(component.props)
    case "ammeter":
      return catalog.ammeter.electrical(component.props)
    case "voltmeter":
      return catalog.voltmeter.electrical(component.props)
    case "junction":
      return catalog.junction.electrical(component.props)
  }
}
