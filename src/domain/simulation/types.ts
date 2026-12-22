export type NetlistBranch =
  | {
      /** Resistance branch: wire, closed switch, resistor, or lamp. */
      kind: "resistance"
      /** Component ID, or wire ID when this is a wire branch. */
      id: string
      ohms: number
      /** Node for terminal `a` (the source, for a wire). */
      a: number
      /** Node for terminal `b` (the target, for a wire). */
      b: number
    }
  | {
      /** Source branch: a battery or an ammeter acting as a 0 V source. */
      kind: "voltage-source"
      /** Component ID. */
      id: string
      volts: number
      /** Node at the stamp's positive terminal. */
      plus: number
      /** Node at the stamp's negative terminal. */
      minus: number
    }

export interface Netlist {
  /** Node IDs `0..N-1`. Node 0 is the reference. */
  nodes: number[]
  /** Node for each terminal, keyed by `${componentId}:${terminalId}`. */
  nodeByTerminal: Record<string, number>
  /** Branches in appearance order; sources follow this order in the matrix. */
  branches: NetlistBranch[]
  /** Batteries whose terminals landed on the same node: short circuits, not silently omitted. */
  shortedSources: string[]
}
