import { NODE_H, NODE_W } from "../model/constants"
import { resistanceRole } from "./resistance"
import type { ComponentSpec, NumberField } from "./types"

const RESISTANCE: NumberField = {
  kind: "number",
  key: "resistance",
  label: "Resistencia",
  unit: "Ω",
  min: 1,
  max: 100000,
  step: 1,
  scale: "log",
}

export const resistorSpec: ComponentSpec<"resistor"> = {
  type: "resistor",
  label: "Resistencia",
  terminals: ["a", "b"],
  size: { width: NODE_W, height: NODE_H },
  canRotate: true,
  defaults: { resistance: 100 },
  clamp: (props) => ({
    resistance: Math.min(Math.max(props.resistance, RESISTANCE.min), RESISTANCE.max),
  }),
  fields: [RESISTANCE],
  electrical: (props) => resistanceRole(props.resistance),
}
