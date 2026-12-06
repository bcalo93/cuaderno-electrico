import { JUNCTION_SIZE } from "../model/constants"
import type { ComponentSpec } from "./types"

export const junctionSpec: ComponentSpec<"junction"> = {
  type: "junction",
  label: "Punto de unión",
  terminals: ["n", "e", "s", "w"],
  size: { width: JUNCTION_SIZE, height: JUNCTION_SIZE },
  canRotate: false,
  defaults: {},
  clamp: () => ({}),
  fields: [{ kind: "note", text: "Los cables que llegan aquí quedan unidos." }],
  electrical: () => ({ kind: "junction" }),
}
