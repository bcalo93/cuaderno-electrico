import { NODE_H, NODE_W } from "../model/constants"
import type { ComponentSpec, NumberField } from "./types"

const VOLTAGE: NumberField = {
  kind: "number",
  key: "voltage",
  label: "Voltaje",
  unit: "V",
  min: 1,
  max: 24,
  step: 0.5,
  scale: "linear",
}

export const batterySpec: ComponentSpec<"battery"> = {
  type: "battery",
  label: "Pila",
  terminals: ["a", "b"],
  size: { width: NODE_W, height: NODE_H },
  canRotate: true,
  defaults: { voltage: 9 },
  clamp: (props) => ({
    voltage: Math.min(Math.max(props.voltage, VOLTAGE.min), VOLTAGE.max),
  }),
  fields: [VOLTAGE],
  electrical: (props) => ({ kind: "voltage-source", voltage: props.voltage }),
}
