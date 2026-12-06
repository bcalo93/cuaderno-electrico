import type { ComponentType, PropsByType, TerminalId } from "../model/types"

export type ElectricalRole =
  | { kind: "voltage-source"; voltage: number }
  | { kind: "resistance"; ohms: number }
  | { kind: "conductor" }
  | { kind: "open" }
  | { kind: "ammeter" }
  | { kind: "voltmeter" }
  | { kind: "junction" }

export type EditorField =
  | {
      kind: "number"
      key: "voltage" | "resistance" | "ratedVoltage"
      label: string
      unit: "V" | "Ω"
      min: number
      max: number
      step: number
      scale: "linear" | "log"
    }
  | { kind: "switch" }
  | { kind: "note"; text: string }
  | { kind: "lamp-status" }

export type NumberField = Extract<EditorField, { kind: "number" }>

export type ComponentSpec<K extends ComponentType> = {
  type: K
  label: string
  terminals: readonly TerminalId[]
  size: { width: number; height: number }
  canRotate: boolean
  defaults: PropsByType[K]
  clamp: (props: PropsByType[K]) => PropsByType[K]
  fields: readonly EditorField[]
  electrical: (props: PropsByType[K]) => ElectricalRole
  brightness?: (
    props: PropsByType[K],
    current: number,
  ) => { brightness: number; overdriven: boolean }
}
