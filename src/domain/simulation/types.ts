export type NetlistBranch =
  | {
      /** Rama de resistencia: cable, interruptor cerrado, resistencia o lámpara. */
      kind: "resistance"
      /** Id del componente, o del cable cuando la rama es un cable. */
      id: string
      ohms: number
      /** Nodo del borne `a` (el origen, en un cable). */
      a: number
      /** Nodo del borne `b` (el destino, en un cable). */
      b: number
    }
  | {
      /** Rama fuente: pila, o amperímetro como fuente de 0 V. */
      kind: "voltage-source"
      /** Id del componente. */
      id: string
      volts: number
      /** Nodo del borne positivo del sello. */
      plus: number
      /** Nodo del borne negativo del sello. */
      minus: number
    }

export interface Netlist {
  /** Ids de nodo `0..N-1`. El nodo 0 es la referencia. */
  nodes: number[]
  /** Nodo de cada borne, con clave `${componentId}:${terminalId}`. */
  nodeByTerminal: Record<string, number>
  /** Ramas en orden de aparición; las fuentes siguen este orden en la matriz. */
  branches: NetlistBranch[]
  /** Pilas cuyos bornes cayeron en el mismo nodo: cortocircuito, no omitidas en silencio. */
  shortedSources: string[]
}
