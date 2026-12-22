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

/** Shared props; metrics are optional for the pictorial set. */
export interface SymbolProps {
  rotation: Rotation
  closed: boolean
  brightness: number
  burned: boolean
  /** Fraction of maximum voltage, only for the battery in the realistic set. */
  batteryLevel?: number
  /** Current reading, only for meters in the realistic set. */
  meterReading?: number | null
}

const VIEWBOX = `0 0 ${NODE_W} ${NODE_H}`
const JUNCTION_VIEWBOX = `0 0 ${JUNCTION_SIZE} ${JUNCTION_SIZE}`

const ink = {
  fill: "none",
  stroke: "var(--ink)",
  strokeWidth: SYMBOL_STROKE,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

const uiText = { fontFamily: "var(--font-ui)" } as const

/** Visual terminal: circle with a panel fill and ink border (design section 6). */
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

function rotate(rotation: Rotation, cx: number, cy: number): string {
  return `rotate(${rotation} ${cx} ${cy})`
}

export function BatterySymbol({ rotation }: SymbolProps): ReactElement {
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} width="100%" height="100%" overflow="visible">
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        <line x1={TERMINAL_INSET} y1={SYMBOL_CY} x2={44} y2={SYMBOL_CY} {...ink} />
        {/* Short, negative plate. */}
        <line x1={48} y1={28} x2={48} y2={44} {...ink} />
        {/* Long, positive plate, with a thicker stroke. */}
        <line
          x1={58}
          y1={22}
          x2={58}
          y2={50}
          stroke="var(--ink)"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <line x1={62} y1={SYMBOL_CY} x2={NODE_W - TERMINAL_INSET} y2={SYMBOL_CY} {...ink} />
        <text
          x={44}
          y={SYMBOL_CY - 12}
          textAnchor="end"
          dominantBaseline="central"
          fontSize={11}
          fontWeight={700}
          style={uiText}
          fill="var(--ink)"
        >
          {"\u2212"}
        </text>
        <text
          x={62}
          y={SYMBOL_CY - 12}
          textAnchor="start"
          dominantBaseline="central"
          fontSize={11}
          fontWeight={700}
          style={uiText}
          fill="var(--ink)"
        >
          +
        </text>
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

export function ResistorSymbol({ rotation }: SymbolProps): ReactElement {
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} width="100%" height="100%" overflow="visible">
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        <line x1={TERMINAL_INSET} y1={SYMBOL_CY} x2={SYMBOL_CX - 18} y2={SYMBOL_CY} {...ink} />
        {/* Centered IEC rectangle. */}
        <rect x={SYMBOL_CX - 18} y={SYMBOL_CY - 9} width={36} height={18} {...ink} />
        <line
          x1={SYMBOL_CX + 18}
          y1={SYMBOL_CY}
          x2={NODE_W - TERMINAL_INSET}
          y2={SYMBOL_CY}
          {...ink}
        />
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

const LAMP_R = 14
const HALO_R = 22
const HALO_BLUR = 4
const FILAMENT = LAMP_R / Math.SQRT2

export function LampSymbol({ rotation, brightness, burned }: SymbolProps): ReactElement {
  const haloId = useId()
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} width="100%" height="100%" overflow="visible">
      {/* Halo behind the symbol; do not draw it when brightness is zero. */}
      {!burned && brightness > 0 && (
        <>
          <defs>
            <filter id={haloId} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={HALO_BLUR} />
            </filter>
          </defs>
          <circle
            cx={SYMBOL_CX}
            cy={SYMBOL_CY}
            r={HALO_R}
            fill="var(--glow)"
            opacity={brightness}
            filter={`url(#${haloId})`}
          />
        </>
      )}
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        <circle
          cx={SYMBOL_CX}
          cy={SYMBOL_CY}
          r={LAMP_R}
          fill={burned ? "var(--danger-bg)" : "none"}
          stroke={burned ? "var(--danger)" : "var(--ink)"}
          strokeWidth={SYMBOL_STROKE}
        />
        {/* Filament cross: diagonals of the inscribed square. */}
        <line
          x1={SYMBOL_CX - FILAMENT}
          y1={SYMBOL_CY - FILAMENT}
          x2={SYMBOL_CX + FILAMENT}
          y2={SYMBOL_CY + FILAMENT}
          {...ink}
        />
        <line
          x1={SYMBOL_CX + FILAMENT}
          y1={SYMBOL_CY - FILAMENT}
          x2={SYMBOL_CX - FILAMENT}
          y2={SYMBOL_CY + FILAMENT}
          {...ink}
        />
        {burned && (
          <>
            <path
              d="M68 20 L62 28 L65 33 L57 39 L60 45 L53 51"
              fill="none"
              stroke="var(--danger)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <title>Lámpara quemada</title>
          </>
        )}
        <line x1={TERMINAL_INSET} y1={SYMBOL_CY} x2={SYMBOL_CX - LAMP_R} y2={SYMBOL_CY} {...ink} />
        <line
          x1={SYMBOL_CX + LAMP_R}
          y1={SYMBOL_CY}
          x2={NODE_W - TERMINAL_INSET}
          y2={SYMBOL_CY}
          {...ink}
        />
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

const PIVOT_R = 2.5

export function SwitchSymbol({ rotation, closed }: SymbolProps): ReactElement {
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} width="100%" height="100%" overflow="visible">
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        <line x1={TERMINAL_INSET} y1={SYMBOL_CY} x2={46} y2={SYMBOL_CY} {...ink} />
        {/* Lever pivot. */}
        <circle cx={46} cy={SYMBOL_CY} r={PIVOT_R} fill="var(--ink)" />
        {closed ? (
          <>
            <line x1={46} y1={SYMBOL_CY} x2={78} y2={SYMBOL_CY} {...ink} />
            <line x1={78} y1={SYMBOL_CY} x2={NODE_W - TERMINAL_INSET} y2={SYMBOL_CY} {...ink} />
          </>
        ) : (
          <>
            <line x1={46} y1={SYMBOL_CY} x2={74} y2={22} {...ink} />
            {/* Stub beside the right terminal makes the gap easier to see. */}
            <line
              x1={NODE_W - TERMINAL_INSET - 10}
              y1={SYMBOL_CY}
              x2={NODE_W - TERMINAL_INSET}
              y2={SYMBOL_CY}
              {...ink}
            />
          </>
        )}
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

const METER_R = 16

function meterSymbol(rotation: Rotation, letter: string): ReactElement {
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} width="100%" height="100%" overflow="visible">
      <g transform={rotate(rotation, SYMBOL_CX, SYMBOL_CY)}>
        <line x1={TERMINAL_INSET} y1={SYMBOL_CY} x2={SYMBOL_CX - METER_R} y2={SYMBOL_CY} {...ink} />
        <circle cx={SYMBOL_CX} cy={SYMBOL_CY} r={METER_R} {...ink} />
        <line
          x1={SYMBOL_CX + METER_R}
          y1={SYMBOL_CY}
          x2={NODE_W - TERMINAL_INSET}
          y2={SYMBOL_CY}
          {...ink}
        />
        <text
          x={SYMBOL_CX}
          y={SYMBOL_CY}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={16}
          fontWeight={700}
          style={uiText}
          fill="var(--ink)"
        >
          {letter}
        </text>
        {terminal(TERMINAL_INSET, SYMBOL_CY)}
        {terminal(NODE_W - TERMINAL_INSET, SYMBOL_CY)}
      </g>
    </svg>
  )
}

export function AmmeterSymbol({ rotation }: SymbolProps): ReactElement {
  return meterSymbol(rotation, "A")
}

export function VoltmeterSymbol({ rotation }: SymbolProps): ReactElement {
  return meterSymbol(rotation, "V")
}

const JUNCTION_DISK_R = 4

export function JunctionSymbol({ rotation }: SymbolProps): ReactElement {
  // The junction ignores brightness, overdrive, and the switch lever. Its box
  // is symmetrical, so rotation does not change the drawing, but honor the contract.
  return (
    <svg
      aria-hidden="true"
      viewBox={JUNCTION_VIEWBOX}
      width="100%"
      height="100%"
      overflow="visible"
    >
      <g transform={rotate(rotation, JUNCTION_C, JUNCTION_C)}>
        <circle cx={JUNCTION_C} cy={JUNCTION_C} r={JUNCTION_DISK_R} fill="var(--ink-soft)" />
        {terminal(JUNCTION_C, JUNCTION_C - JUNCTION_ARM)}
        {terminal(JUNCTION_C + JUNCTION_ARM, JUNCTION_C)}
        {terminal(JUNCTION_C, JUNCTION_C + JUNCTION_ARM)}
        {terminal(JUNCTION_C - JUNCTION_ARM, JUNCTION_C)}
      </g>
    </svg>
  )
}

export const schematicSymbols: Record<ComponentType, (props: SymbolProps) => ReactElement> = {
  battery: BatterySymbol,
  resistor: ResistorSymbol,
  lamp: LampSymbol,
  switch: SwitchSymbol,
  ammeter: AmmeterSymbol,
  voltmeter: VoltmeterSymbol,
  junction: JunctionSymbol,
}
