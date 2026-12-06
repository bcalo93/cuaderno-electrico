import { NODE_H, NODE_W } from "../model/constants"
import type { ComponentSpec } from "./types"

export const ammeterSpec: ComponentSpec<"ammeter"> = {
  type: "ammeter",
  label: "Amperímetro",
  terminals: ["a", "b"],
  size: { width: NODE_W, height: NODE_H },
  canRotate: true,
  defaults: {},
  clamp: () => ({}),
  fields: [{ kind: "note", text: "Se conecta en serie." }],
  electrical: () => ({ kind: "ammeter" }),
}
