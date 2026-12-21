export type ComponentType =
  "battery" | "resistor" | "lamp" | "switch" | "ammeter" | "voltmeter" | "junction"

export type Rotation = 0 | 90 | 180 | 270

export type TerminalId = "a" | "b" | "n" | "e" | "s" | "w"

export type PropsByType = {
  battery: { voltage: number }
  resistor: { resistance: number }
  lamp: { resistance: number; ratedVoltage: number; burned?: boolean }
  switch: { closed: boolean }
  ammeter: Record<never, never>
  voltmeter: Record<never, never>
  junction: Record<never, never>
}

export type CircuitComponent = {
  [K in ComponentType]: {
    id: string
    type: K
    /** Centro del componente, en coordenadas del lienzo. */
    x: number
    y: number
    rotation: Rotation
    label: string
    props: PropsByType[K]
  }
}[ComponentType]

export interface Wire {
  id: string
  source: { componentId: string; terminalId: TerminalId }
  target: { componentId: string; terminalId: TerminalId }
}

export interface Circuit {
  components: CircuitComponent[]
  wires: Wire[]
}
