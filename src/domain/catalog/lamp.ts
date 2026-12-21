import { NODE_H, NODE_W } from "../model/constants"
import { resistanceRole } from "./resistance"
import type { ComponentSpec, NumberField } from "./types"

const RESISTANCE: NumberField = {
  kind: "number",
  key: "resistance",
  label: "Resistencia",
  unit: "Ω",
  min: 1,
  max: 1000,
  step: 1,
  scale: "log",
}

const RATED_VOLTAGE: NumberField = {
  kind: "number",
  key: "ratedVoltage",
  label: "Tensión nominal",
  unit: "V",
  min: 1,
  max: 24,
  step: 0.5,
  scale: "linear",
}

export const lampSpec: ComponentSpec<"lamp"> = {
  type: "lamp",
  label: "Lámpara",
  terminals: ["a", "b"],
  size: { width: NODE_W, height: NODE_H },
  canRotate: true,
  defaults: { resistance: 10, ratedVoltage: 9, burned: false },
  clamp: (props) => ({
    resistance: Math.min(Math.max(props.resistance, RESISTANCE.min), RESISTANCE.max),
    ratedVoltage: Math.min(Math.max(props.ratedVoltage, RATED_VOLTAGE.min), RATED_VOLTAGE.max),
    burned: props.burned === true,
  }),
  fields: [RESISTANCE, RATED_VOLTAGE, { kind: "lamp-status" }],
  electrical: (props) =>
    props.burned === true ? { kind: "open" } : resistanceRole(props.resistance),
  brightness: (props, current) => {
    if (props.burned === true) {
      return { brightness: 0, overdriven: false }
    }
    // clamp((I·R / Vnominal)², 0, 1); la razón antes del recorte marca el exceso.
    const ratio = ((current * props.resistance) / props.ratedVoltage) ** 2
    return { brightness: Math.min(Math.max(ratio, 0), 1), overdriven: ratio > 1.05 }
  },
}
