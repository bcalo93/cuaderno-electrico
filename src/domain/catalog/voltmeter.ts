import { NODE_H, NODE_W } from "../model/constants"
import type { ComponentSpec } from "./types"

export const voltmeterSpec: ComponentSpec<"voltmeter"> = {
  type: "voltmeter",
  label: "Voltímetro",
  terminals: ["a", "b"],
  size: { width: NODE_W, height: NODE_H },
  canRotate: true,
  defaults: {},
  clamp: () => ({}),
  fields: [{ kind: "note", text: "Se conecta en paralelo." }],
  electrical: () => ({ kind: "voltmeter" }),
}
