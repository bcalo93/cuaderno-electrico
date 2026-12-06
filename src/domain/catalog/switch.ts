import { NODE_H, NODE_W } from "../model/constants"
import type { ComponentSpec } from "./types"

export const switchSpec: ComponentSpec<"switch"> = {
  type: "switch",
  label: "Interruptor",
  terminals: ["a", "b"],
  size: { width: NODE_W, height: NODE_H },
  canRotate: true,
  defaults: { closed: true },
  clamp: (props) => ({ closed: props.closed }),
  fields: [{ kind: "switch" }],
  electrical: (props) => (props.closed ? { kind: "conductor" } : { kind: "open" }),
}
