import { Fragment } from "react"
import type { ReactElement } from "react"
import { Handle, Position } from "@xyflow/react"
import type { NodeProps } from "@xyflow/react"

import { formatValue } from "@/domain/analysis/format"
import { specOf } from "@/domain/catalog"
import { terminalPosition } from "@/domain/model/geometry"
import type { CircuitComponent, ComponentType, TerminalId } from "@/domain/model/types"
import { SYMBOL_STROKE, TERMINAL_R } from "@/editor/constants"
import type { ComponentFlowNode } from "@/editor/toFlow"
import {
  AmmeterSymbol,
  BatterySymbol,
  JunctionSymbol,
  LampSymbol,
  ResistorSymbol,
  SwitchSymbol,
  VoltmeterSymbol,
} from "@/editor/nodes/symbols"
import type { SymbolProps } from "@/editor/nodes/symbols"

const SYMBOLS: Record<ComponentType, (props: SymbolProps) => ReactElement> = {
  battery: BatterySymbol,
  resistor: ResistorSymbol,
  lamp: LampSymbol,
  switch: SwitchSymbol,
  ammeter: AmmeterSymbol,
  voltmeter: VoltmeterSymbol,
  junction: JunctionSymbol,
}

/** Área de clic del borne (diseño 16): se ve de 14 px, se elige con 32. */
const TERMINAL_HIT = 32

/** En la unión los bornes quedan a 16 px del centro: un área de 32 px se solaparía. */
const JUNCTION_HIT = 20

/** Disco del borne relleno: tapa el círculo de 7 px con su trazo (diseño 6). */
const TERMINAL_DISK = TERMINAL_R * 2 + SYMBOL_STROKE

/** Cables que rellenan un borne (diseño 6). */
const TERMINAL_DISK_WIRES = 2

/** Disco del punto de unión con tres o más cables (diseño 6). */
const JUNCTION_DISK = 10

/** Cables que agrandan el disco del punto de unión (diseño 6). */
const JUNCTION_DISK_WIRES = 3

/** Etiqueta bajo el símbolo (diseño 6). La unión y la lámpara no llevan. */
function captionOf(component: CircuitComponent): string | null {
  switch (component.type) {
    case "battery":
      return formatValue(component.props.voltage, "V")
    case "resistor":
      return formatValue(component.props.resistance, "Ω")
    case "switch":
      return component.props.closed ? "cerrado" : "abierto"
    case "ammeter":
    case "voltmeter":
      // La lectura la pone la simulación en T13; por ahora no lee nada.
      return formatValue(null, "")
    case "lamp":
    case "junction":
      return null
  }
}

/** Punto del borne dentro de la caja del nodo: la geometría del dominio, sin duplicarla. */
function handlePoint(component: CircuitComponent, terminalId: TerminalId): { x: number; y: number } {
  const { width, height } = specOf(component).size
  const absolute = terminalPosition(component, terminalId)
  return { x: absolute.x - component.x + width / 2, y: absolute.y - component.y + height / 2 }
}

/** Lado del borne respecto del centro, para el ancla de conexión. */
function anchor(dx: number, dy: number): Position {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? Position.Right : Position.Left
  }
  return dy >= 0 ? Position.Bottom : Position.Top
}

export function ComponentNode({ data, selected }: NodeProps<ComponentFlowNode>): ReactElement {
  const component = data.component
  const spec = specOf(component)
  const { width, height } = spec.size
  const Glyph = SYMBOLS[component.type]
  // El brillo, la sobretensión y las lecturas los aporta la simulación (T13).
  const symbolProps: SymbolProps = {
    rotation: component.rotation,
    closed: component.type === "switch" ? component.props.closed : false,
    brightness: 0,
    overdriven: false,
  }
  const caption = captionOf(component)
  return (
    <div
      className={`relative ${
        selected ? "rounded-[10px] outline-2 outline-offset-4 outline-[var(--accent)]" : ""
      }`}
      style={{ width, height }}
    >
      <Glyph {...symbolProps} />
      {caption !== null && (
        <span className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-xs font-semibold text-[var(--ink-soft)]">
          {caption}
        </span>
      )}
      {component.type === "junction" && data.wireCount >= JUNCTION_DISK_WIRES && (
        // Con tres o más cables el disco del punto de unión se rellena y crece (diseño 6).
        <span
          className="pointer-events-none absolute rounded-full bg-[var(--ink)]"
          style={{
            left: width / 2,
            top: height / 2,
            width: JUNCTION_DISK,
            height: JUNCTION_DISK,
            transform: "translate(-50%, -50%)",
          }}
        />
      )}
      {spec.terminals.map((terminalId) => {
        const point = handlePoint(component, terminalId)
        const size = component.type === "junction" ? JUNCTION_HIT : TERMINAL_HIT
        const filled = (data.wiresPerTerminal[terminalId] ?? 0) >= TERMINAL_DISK_WIRES
        return (
          <Fragment key={terminalId}>
            {filled && (
              // Con dos o más cables el borne se rellena de tinta (diseño 6).
              <span
                className="pointer-events-none absolute rounded-full bg-[var(--ink)]"
                style={{
                  left: point.x,
                  top: point.y,
                  width: TERMINAL_DISK,
                  height: TERMINAL_DISK,
                  transform: "translate(-50%, -50%)",
                }}
              />
            )}
            <Handle
              type="source"
              position={anchor(point.x - width / 2, point.y - height / 2)}
              id={terminalId}
              style={{
                left: point.x,
                top: point.y,
                width: size,
                height: size,
                minWidth: size,
                minHeight: size,
                transform: "translate(-50%, -50%)",
                background: "transparent",
                border: "none",
              }}
            />
          </Fragment>
        )
      })}
    </div>
  )
}
