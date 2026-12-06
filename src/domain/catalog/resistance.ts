import type { ElectricalRole } from "./types"

export function resistanceRole(ohms: number): ElectricalRole {
  return { kind: "resistance", ohms }
}
