import { Fragment } from "react"
import type { ReactElement } from "react"
import { Handle, Position } from "@xyflow/react"
import type { NodeProps } from "@xyflow/react"

import { formatValue } from "@/domain/analysis/format"
import { specOf } from "@/domain/catalog"
import { terminalPosition } from "@/domain/model/geometry"
import type { CircuitComponent, TerminalId } from "@/domain/model/types"
import type { SimulationResult } from "@/domain/simulation/simulate"
import { SYMBOL_STROKE, TERMINAL_R } from "@/editor/constants"
import { symbolsOf } from "@/editor/nodes/symbolSets"
import type { ComponentFlowNode } from "@/editor/toFlow"
import type { SymbolProps } from "@/editor/nodes/symbols"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"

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

/** Área de la palanca del interruptor: botón de 44 px (diseño 6 y 16). */
const LEVER_SIZE = 44

/** Centro del área de la palanca sobre el símbolo: cubre apoyo y brazo. */
const LEVER_CENTER = { x: 62, y: 30 }

/** Etiqueta bajo el símbolo (diseño 6). La unión y la lámpara no llevan. */
function captionOf(component: CircuitComponent, result: SimulationResult): string | null {
  switch (component.type) {
    case "battery":
      return formatValue(component.props.voltage, "V")
    case "resistor":
      return formatValue(component.props.resistance, "Ω")
    case "switch":
      return component.props.closed ? "cerrado" : "abierto"
    case "ammeter":
    case "voltmeter": {
      // La lectura de la simulación, o «—» si no la hay (diseño 6). El solver
      // devuelve -0 cuando no circula corriente; en la pantalla es un 0 común,
      // igual que en el inspector.
      const reading = result.meters[component.id]?.value ?? null
      const value = reading === 0 ? 0 : reading
      return formatValue(value, component.type === "ammeter" ? "A" : "V")
    }
    case "lamp":
    case "junction":
      return null
  }
}

function batteryLevelOf(component: CircuitComponent): number | undefined {
  if (component.type !== "battery") {
    return undefined
  }
  const voltageField = specOf(component).fields.find(
    (field) => field.kind === "number" && field.key === "voltage",
  )
  if (voltageField === undefined || voltageField.kind !== "number") {
    return undefined
  }
  const level = component.props.voltage / voltageField.max
  return Number.isFinite(level) ? Math.min(Math.max(level, 0), 1) : 0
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
  const symbolSet = useCircuitStore((state) => state.symbolSet)
  const Glyph = symbolsOf(symbolSet)[component.type]
  const toggleSwitch = useCircuitStore((state) => state.toggleSwitch)
  // Una sola estrategia de datos: el nodo lee la simulación. De ahí salen el
  // brillo y la sobretensión de la lámpara y las lecturas de los medidores.
  const { result } = useSimulation()
  const lamp = result.lamps[component.id] ?? { brightness: 0, overdriven: false }
  const batteryLevel = batteryLevelOf(component)
  const meterReading = result.meters[component.id]?.value ?? null
  const symbolProps: SymbolProps = {
    rotation: component.rotation,
    closed: component.type === "switch" ? component.props.closed : false,
    brightness: lamp.brightness,
    overdriven: lamp.overdriven,
    batteryLevel,
    meterReading,
  }
  const caption = captionOf(component, result)
  return (
    <div
      className={`relative ${
        selected ? "rounded-[10px] outline-2 outline-offset-4 outline-[var(--accent)]" : ""
      }`}
      style={{ width, height }}
    >
      <Glyph {...symbolProps} />
      {component.type === "switch" && (
        // Clic en la palanca: alterna el interruptor sin arrastrar ni
        // seleccionar (diseño 6). `nodrag` es el mecanismo de React Flow.
        <div
          className="pointer-events-none absolute inset-0"
          style={{ transform: `rotate(${symbolProps.rotation}deg)` }}
        >
          <button
            type="button"
            aria-label="Interruptor"
            aria-pressed={symbolProps.closed}
            className="nodrag pointer-events-auto absolute cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{
              left: LEVER_CENTER.x - LEVER_SIZE / 2,
              top: LEVER_CENTER.y - LEVER_SIZE / 2,
              width: LEVER_SIZE,
              height: LEVER_SIZE,
            }}
            onClick={(event) => {
              event.stopPropagation()
              toggleSwitch(component.id)
            }}
          />
        </div>
      )}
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
