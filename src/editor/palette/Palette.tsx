import type { ReactElement } from "react"
import { getSpec } from "@/domain/catalog"
import type { ComponentType } from "@/domain/model/types"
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

// Orden de la paleta y ganchos del recorrido, tal como salen en el diseño.
// Los nombres visibles salen de getSpec(type).label; no se copian aquí.
const PALETTE_ITEMS: readonly {
  type: ComponentType
  tour: `palette-${ComponentType}`
  glyph: (props: SymbolProps) => ReactElement
}[] = [
  { type: "battery", tour: "palette-battery", glyph: BatterySymbol },
  { type: "resistor", tour: "palette-resistor", glyph: ResistorSymbol },
  { type: "lamp", tour: "palette-lamp", glyph: LampSymbol },
  { type: "switch", tour: "palette-switch", glyph: SwitchSymbol },
  { type: "ammeter", tour: "palette-ammeter", glyph: AmmeterSymbol },
  { type: "voltmeter", tour: "palette-voltmeter", glyph: VoltmeterSymbol },
  { type: "junction", tour: "palette-junction", glyph: JunctionSymbol },
]

// Miniatura de la paleta: sin rotación, apagada y con el interruptor abierto,
// que es el estado en el que el símbolo se distingue de un simple trazo.
const GLYPH_PROPS: SymbolProps = {
  rotation: 0,
  closed: false,
  brightness: 0,
  overdriven: false,
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

export function Palette() {
  return (
    <div className="flex w-full flex-col border-b border-[var(--line-strong)] bg-[var(--panel)] md:max-[1100px]:w-[72px] md:shrink-0 md:border-b-0 md:border-r min-[1100px]:w-[220px]">
      <div className="px-2 pt-2">
        <h2 className="text-base font-bold">Paleta</h2>
        <p className="mt-1 text-[13px] text-[var(--ink-soft)] md:max-[1100px]:hidden">
          Arrastra al cuaderno o haz clic para agregar.
        </p>
      </div>
      <div className="flex gap-2 overflow-x-auto px-2 py-2 md:min-h-0 md:flex-1 md:flex-col md:overflow-x-hidden md:overflow-y-auto">
        {PALETTE_ITEMS.map(({ type, tour, glyph: Glyph }) => {
          const { label } = getSpec(type)
          return (
            <button
              key={type}
              type="button"
              title={label}
              data-tour={tour}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-2 text-left leading-snug hover:bg-[var(--line)] md:w-full ${focusRing}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                <Glyph {...GLYPH_PROPS} />
              </span>
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
