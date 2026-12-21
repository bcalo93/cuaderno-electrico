import { useId } from "react"
import type { ReactElement } from "react"

import type { ComponentType, Rotation } from "@/domain/model/types"
import {
  JUNCTION_ARM,
  JUNCTION_C,
  JUNCTION_SIZE,
  NODE_H,
  NODE_W,
  SYMBOL_CX,
  SYMBOL_CY,
  SYMBOL_STROKE,
  TERMINAL_INSET,
  TERMINAL_R,
} from "@/editor/constants"
import type { SymbolProps } from "@/editor/nodes/symbols"

/**
 * Set pictórico. Misma caja, bornes y props compartidas que `symbols.tsx`.
 * Las lecturas y el nivel de batería llegan como datos derivados del circuito.
 *
 * Los bornes siguen en `(8, 36)` y `(112, 36)` — o en cruz, en la unión —
 * porque ahí enganchan los cables. El objeto real vive entre ellos.
 *
 * Colores de material, no tokens de la UI. El esquema no los usa. Están
 * elegidos para leerse sobre el papel claro y el oscuro sin un segundo tema.
 */
const COPPER = "#c47a3a"
const COPPER_HI = "#e8c39a"
const BRASS = "#c4a35a"
const CERAMIC = "#d7c4a3"
const CERAMIC_CAP = "#c4b090"
const BAND = ["#3d2914", "#c45c26", "#9d3b3b", "#7a6230"] as const

const VIEWBOX = `0 0 ${NODE_W} ${NODE_H}`
const JUNCTION_VIEWBOX = `0 0 ${JUNCTION_SIZE} ${JUNCTION_SIZE}`

/** El cable del objeto termina en el borde del borne, no en su centro. */
const LEAD_L = TERMINAL_INSET + TERMINAL_R
const LEAD_R = NODE_W - TERMINAL_INSET - TERMINAL_R

const BATTERY_BAR_LEFT = 49
const BATTERY_BAR_TOP = 31
const BATTERY_BAR_WIDTH = 20
const BATTERY_BAR_HEIGHT = 10

const ink = {
  fill: "none",
  stroke: "var(--ink)",
  strokeWidth: SYMBOL_STROKE,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

const uiText = { fontFamily: "var(--font-ui)" } as const

function rotate(rotation: Rotation, cx: number, cy: number): string {
  return `rotate(${rotation} ${cx} ${cy})`
}

function clampUnit(value: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0
}

function terminal(x: number, y: number): ReactElement {
  return (
    <circle
      cx={x}
      cy={y}
      r={TERMINAL_R}
      fill="var(--panel)"
      stroke="var(--ink)"
      strokeWidth={SYMBOL_STROKE}
    />
  )
}

function lead(x1: number, y1: number, x2: number, y2: number): ReactElement {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="var(--wire)"
      strokeWidth={SYMBOL_STROKE}
      strokeLinecap="round"
    />
  )
}

function polarity(
  x: number,
  y: number,
  sign: string,
  anchor: "start" | "middle" | "end"
): ReactElement {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      fontSize={11}
      fontWeight={700}
      style={uiText}
      fill="var(--ink)"
    >
      {sign}
    </text>
  )
}

/**
 * Pila cilíndrica, acostada. El borne `a` (izquierda) es el negativo y el `b`
 * el positivo, igual que en el esquema. La barra se llena horizontalmente
 * según el voltaje relativo al máximo; la etiqueta conserva el valor exacto.
 */
export function RealisticBatterySymbol({ rotation, batteryLevel }: SymbolProps): ReactElement {
  const barWidth = BATTERY_BAR_WIDTH * clampUnit(batteryLevel ?? 0)
  return (
    <svg
      aria-hidden="true"
      data-symbol-set="realistic"
      data-symbol="battery"
      viewBox={VIEWBOX}
      width="100%"
      height="100%"
      overflow="visible"
    >
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        {lead(LEAD_L, SYMBOL_CY, 30, SYMBOL_CY)}
        <rect
          x={30}
          y={22}
          width={54}
          height={28}
          rx={4}
          fill="var(--panel)"
          stroke="var(--ink)"
          strokeWidth={SYMBOL_STROKE}
        />
        {/* Tapa plana, el extremo negativo. */}
        <path d="M34 22 H40 V50 H34 A4 4 0 0 1 30 46 V26 A4 4 0 0 1 34 22 Z" fill="var(--ink)" />
        <rect x={46} y={26} width={26} height={20} fill="var(--line)" />
        <rect
          x={BATTERY_BAR_LEFT}
          y={BATTERY_BAR_TOP}
          width={barWidth}
          height={BATTERY_BAR_HEIGHT}
          fill="var(--ink)"
        />
        {/* Botón positivo. */}
        <rect x={84} y={30} width={7} height={12} rx={2} fill="var(--ink)" />
        {lead(91, SYMBOL_CY, LEAD_R, SYMBOL_CY)}
        {polarity(36, 14, "\u2212", "middle")}
        {polarity(86, 14, "+", "middle")}
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

/** Resistencia axial. Las bandas son decorativas: no codifican el valor. */
export function RealisticResistorSymbol({ rotation }: SymbolProps): ReactElement {
  const clipId = useId()
  return (
    <svg
      aria-hidden="true"
      data-symbol-set="realistic"
      data-symbol="resistor"
      viewBox={VIEWBOX}
      width="100%"
      height="100%"
      overflow="visible"
    >
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        {lead(LEAD_L, SYMBOL_CY, 36, SYMBOL_CY)}
        <clipPath id={clipId}>
          <rect x={36} y={27} width={48} height={18} rx={3} />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <rect x={36} y={27} width={48} height={18} fill={CERAMIC} />
          <rect x={36} y={27} width={5} height={18} fill={CERAMIC_CAP} />
          <rect x={79} y={27} width={5} height={18} fill={CERAMIC_CAP} />
          <rect x={44} y={27} width={3.5} height={18} fill={BAND[0]} />
          <rect x={50} y={27} width={3.5} height={18} fill={BAND[1]} />
          <rect x={56} y={27} width={3.5} height={18} fill={BAND[2]} />
          <rect x={74} y={27} width={3.5} height={18} fill={BAND[3]} />
        </g>
        <rect x={36} y={27} width={48} height={18} rx={3} {...ink} />
        {lead(84, SYMBOL_CY, LEAD_R, SYMBOL_CY)}
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

const BULB =
  "M60 12 C72 12 75 20 73 28 C71 36 66 40 63 42 L57 42 C54 40 49 36 47 28 C45 20 48 12 60 12 Z"
const BULB_CX = 60
const BULB_CY = 27

/**
 * Bombilla incandescente. El halo y el filamento siguen el brillo; una grieta
 * roja muestra que la bombilla se quemó.
 */
export function RealisticLampSymbol({ rotation, brightness, burned }: SymbolProps): ReactElement {
  const haloId = useId()
  const filament = burned ? "var(--danger)" : brightness > 0 ? "var(--glow)" : "var(--ink)"
  return (
    <svg
      aria-hidden="true"
      data-symbol-set="realistic"
      data-symbol="lamp"
      viewBox={VIEWBOX}
      width="100%"
      height="100%"
      overflow="visible"
    >
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        {!burned && brightness > 0 && (
          <>
            <defs>
              <filter id={haloId} x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation={4} />
              </filter>
            </defs>
            <circle
              cx={BULB_CX}
              cy={BULB_CY}
              r={20}
              fill="var(--glow)"
              opacity={brightness}
              filter={`url(#${haloId})`}
            />
          </>
        )}
        {lead(LEAD_L, SYMBOL_CY, 26, SYMBOL_CY)}
        <path
          d={`M26 ${SYMBOL_CY} V49 H55`}
          fill="none"
          stroke="var(--wire)"
          strokeWidth={SYMBOL_STROKE}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M94 ${SYMBOL_CY} V49 H65`}
          fill="none"
          stroke="var(--wire)"
          strokeWidth={SYMBOL_STROKE}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {lead(94, SYMBOL_CY, LEAD_R, SYMBOL_CY)}
        <path d={BULB} fill={burned ? "var(--danger-bg)" : "var(--panel)"} />
        {!burned && brightness > 0 && (
          <path d={BULB} fill="var(--glow)" opacity={brightness * 0.45} />
        )}
        {!burned && <ellipse cx={54} cy={22} rx={3.5} ry={5} fill="#ffffff" opacity={0.5} />}
        <line x1={57} y1={40} x2={58} y2={24} stroke="var(--ink-soft)" strokeWidth={1} />
        <line x1={63} y1={40} x2={62} y2={24} stroke="var(--ink-soft)" strokeWidth={1} />
        <path
          d="M58 24 Q60 20 62 24 Q60 28 58 32 Q60 36 62 34"
          fill="none"
          stroke={filament}
          strokeWidth={brightness > 0 ? 2 : 1.5}
          strokeLinecap="round"
        />
        <path d={BULB} {...ink} stroke={burned ? "var(--danger)" : "var(--ink)"} />
        {burned && (
          <>
            <path
              d="M70 18 L62 25 L66 31 L57 38 L61 45"
              fill="none"
              stroke="var(--danger)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <title>Lámpara quemada</title>
          </>
        )}
        <rect
          x={55}
          y={42}
          width={10}
          height={11}
          rx={1}
          fill={BRASS}
          stroke="var(--ink)"
          strokeWidth={1.5}
        />
        <line x1={55} y1={45.5} x2={65} y2={45.5} stroke="var(--ink)" strokeWidth={1} />
        <line x1={55} y1={49} x2={65} y2={49} stroke="var(--ink)" strokeWidth={1} />
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

const PIVOT = { x: 44, y: SYMBOL_CY }
const CONTACT = { x: 80, y: SYMBOL_CY }

/**
 * Interruptor de cuchilla. Abierto, la cuchilla sube y deja un hueco hasta el
 * contacto derecho. El mango cae dentro del botón de palanca ya existente
 * (centro 62, 30, 44 px): no hace falta mover ese botón.
 */
export function RealisticSwitchSymbol({ rotation, closed }: SymbolProps): ReactElement {
  return (
    <svg
      aria-hidden="true"
      data-symbol-set="realistic"
      data-symbol="switch"
      viewBox={VIEWBOX}
      width="100%"
      height="100%"
      overflow="visible"
    >
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        <rect
          x={32}
          y={42}
          width={56}
          height={12}
          rx={3}
          fill="var(--panel)"
          stroke="var(--ink)"
          strokeWidth={SYMBOL_STROKE}
        />
        <circle cx={40} cy={48} r={1.4} fill="var(--ink-soft)" />
        <circle cx={80} cy={48} r={1.4} fill="var(--ink-soft)" />
        {lead(LEAD_L, SYMBOL_CY, PIVOT.x - 4, SYMBOL_CY)}
        {lead(CONTACT.x + 4, SYMBOL_CY, LEAD_R, SYMBOL_CY)}
        <line
          x1={PIVOT.x}
          y1={SYMBOL_CY}
          x2={PIVOT.x}
          y2={42}
          stroke={BRASS}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <line
          x1={CONTACT.x}
          y1={SYMBOL_CY}
          x2={CONTACT.x}
          y2={42}
          stroke={BRASS}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle
          cx={PIVOT.x}
          cy={PIVOT.y}
          r={3.5}
          fill={BRASS}
          stroke="var(--ink)"
          strokeWidth={1}
        />
        <circle
          cx={CONTACT.x}
          cy={CONTACT.y}
          r={3.5}
          fill={BRASS}
          stroke="var(--ink)"
          strokeWidth={1}
        />
        {closed ? (
          <>
            <line
              x1={PIVOT.x}
              y1={SYMBOL_CY}
              x2={CONTACT.x}
              y2={SYMBOL_CY}
              stroke="var(--ink)"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle
              cx={70}
              cy={SYMBOL_CY}
              r={5.5}
              fill="var(--panel)"
              stroke="var(--ink)"
              strokeWidth={1.5}
            />
          </>
        ) : (
          <>
            <line
              x1={PIVOT.x}
              y1={SYMBOL_CY}
              x2={68}
              y2={18}
              stroke="var(--ink)"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle
              cx={66}
              cy={20}
              r={5.5}
              fill="var(--panel)"
              stroke="var(--ink)"
              strokeWidth={1.5}
            />
          </>
        )}
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

/** Marcas de la escala, de izquierda (reposo) a derecha. Coordenadas ya resueltas. */
const METER_TICKS: readonly [number, number, number, number][] = [
  [52.2, 28.5, 49.6, 27],
  [55.5, 25.2, 54, 22.6],
  [60, 24, 60, 21],
  [64.5, 25.2, 66, 22.6],
  [67.8, 28.5, 70.4, 27],
]

const METER_CY = 33
const METER_R = 19
const METER_FULL_SCALE = { A: 2, V: 24 } as const
const NEEDLE_PIVOT_Y = 36
const NEEDLE_LENGTH = Math.hypot(8, 7)
const NEEDLE_START_ANGLE = Math.atan2(-7, -8)
const NEEDLE_END_ANGLE = Math.atan2(-7, 8)

function needleTip(
  reading: number | null | undefined,
  fullScale: number
): { x: number; y: number } {
  const fraction =
    reading === null || reading === undefined ? 0 : clampUnit(Math.abs(reading) / fullScale)
  const angle = NEEDLE_START_ANGLE + (NEEDLE_END_ANGLE - NEEDLE_START_ANGLE) * fraction
  return {
    x: SYMBOL_CX + NEEDLE_LENGTH * Math.cos(angle),
    y: NEEDLE_PIVOT_Y + NEEDLE_LENGTH * Math.sin(angle),
  }
}

/**
 * La aguja indica la lectura en la escala; la etiqueta conserva el valor exacto.
 */
function panelMeter(
  rotation: Rotation,
  letter: keyof typeof METER_FULL_SCALE,
  scale: string,
  reading: number | null | undefined
): ReactElement {
  const tip = needleTip(reading, METER_FULL_SCALE[letter])
  return (
    <svg
      aria-hidden="true"
      data-symbol-set="realistic"
      data-symbol={letter === "A" ? "ammeter" : "voltmeter"}
      viewBox={VIEWBOX}
      width="100%"
      height="100%"
      overflow="visible"
    >
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        {lead(LEAD_L, SYMBOL_CY, SYMBOL_CX - METER_R, SYMBOL_CY)}
        {lead(SYMBOL_CX + METER_R, SYMBOL_CY, LEAD_R, SYMBOL_CY)}
        <circle cx={SYMBOL_CX} cy={METER_CY} r={METER_R} fill="var(--ink)" />
        <circle cx={SYMBOL_CX} cy={METER_CY} r={15} fill="var(--panel)" />
        <path
          d="M49.6 27 C52 19 68 19 70.4 27"
          fill="none"
          stroke={scale}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        {METER_TICKS.map(([x1, y1, x2, y2]) => (
          <line
            key={`${x1}-${y1}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="var(--ink)"
            strokeWidth={1.25}
            strokeLinecap="round"
          />
        ))}
        <line
          x1={SYMBOL_CX}
          y1={NEEDLE_PIVOT_Y}
          x2={tip.x}
          y2={tip.y}
          stroke="var(--ink)"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <circle cx={SYMBOL_CX} cy={36} r={2} fill="var(--ink)" />
        <text
          x={SYMBOL_CX}
          y={44}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={13}
          fontWeight={700}
          style={uiText}
          fill="var(--ink)"
        >
          {letter}
        </text>
        <circle
          cx={SYMBOL_CX - METER_R}
          cy={SYMBOL_CY}
          r={2.5}
          fill={BRASS}
          stroke="var(--ink)"
          strokeWidth={1}
        />
        <circle
          cx={SYMBOL_CX + METER_R}
          cy={SYMBOL_CY}
          r={2.5}
          fill={BRASS}
          stroke="var(--ink)"
          strokeWidth={1}
        />
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

export function RealisticAmmeterSymbol({ rotation, meterReading }: SymbolProps): ReactElement {
  return panelMeter(rotation, "A", "var(--current)", meterReading)
}

export function RealisticVoltmeterSymbol({ rotation, meterReading }: SymbolProps): ReactElement {
  return panelMeter(rotation, "V", "var(--accent)", meterReading)
}

/**
 * Empalme soldado. No es una protoboard: los cuatro bornes siguen siendo el
 * mismo punto, en las mismas coordenadas. Con tres o más cables, el disco de
 * tinta que pinta el nodo tapa este botón; eso se conserva.
 */
export function RealisticJunctionSymbol({ rotation }: SymbolProps): ReactElement {
  const edge = JUNCTION_ARM - TERMINAL_R
  return (
    <svg
      aria-hidden="true"
      data-symbol-set="realistic"
      data-symbol="junction"
      viewBox={JUNCTION_VIEWBOX}
      width="100%"
      height="100%"
      overflow="visible"
    >
      <g transform={rotate(rotation, JUNCTION_C, JUNCTION_C)}>
        <line
          x1={JUNCTION_C}
          y1={JUNCTION_C - edge}
          x2={JUNCTION_C}
          y2={JUNCTION_C}
          stroke={COPPER}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <line
          x1={JUNCTION_C + edge}
          y1={JUNCTION_C}
          x2={JUNCTION_C}
          y2={JUNCTION_C}
          stroke={COPPER}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <line
          x1={JUNCTION_C}
          y1={JUNCTION_C + edge}
          x2={JUNCTION_C}
          y2={JUNCTION_C}
          stroke={COPPER}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <line
          x1={JUNCTION_C - edge}
          y1={JUNCTION_C}
          x2={JUNCTION_C}
          y2={JUNCTION_C}
          stroke={COPPER}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <circle
          cx={JUNCTION_C}
          cy={JUNCTION_C}
          r={5}
          fill={COPPER}
          stroke="var(--ink)"
          strokeWidth={1.5}
        />
        <circle cx={JUNCTION_C - 1.4} cy={JUNCTION_C - 1.4} r={1.5} fill={COPPER_HI} />
        {terminal(JUNCTION_C, JUNCTION_C - JUNCTION_ARM)}
        {terminal(JUNCTION_C + JUNCTION_ARM, JUNCTION_C)}
        {terminal(JUNCTION_C, JUNCTION_C + JUNCTION_ARM)}
        {terminal(JUNCTION_C - JUNCTION_ARM, JUNCTION_C)}
      </g>
    </svg>
  )
}

/** Los siete, en el mismo orden de claves que el catálogo. El esquema no se toca. */
export const realisticSymbols: Record<ComponentType, (props: SymbolProps) => ReactElement> = {
  battery: RealisticBatterySymbol,
  resistor: RealisticResistorSymbol,
  lamp: RealisticLampSymbol,
  switch: RealisticSwitchSymbol,
  ammeter: RealisticAmmeterSymbol,
  voltmeter: RealisticVoltmeterSymbol,
  junction: RealisticJunctionSymbol,
}
