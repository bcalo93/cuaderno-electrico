import { getSpec } from "@/domain/catalog"
import type { ComponentType } from "@/domain/model/types"

// Orden de la paleta y ganchos del recorrido, tal como salen en el diseño.
// Los nombres visibles salen de getSpec(type).label; no se copian aquí.
const PALETTE_ITEMS: readonly { type: ComponentType; tour: `palette-${ComponentType}` }[] = [
  { type: "battery", tour: "palette-battery" },
  { type: "resistor", tour: "palette-resistor" },
  { type: "lamp", tour: "palette-lamp" },
  { type: "switch", tour: "palette-switch" },
  { type: "ammeter", tour: "palette-ammeter" },
  { type: "voltmeter", tour: "palette-voltmeter" },
  { type: "junction", tour: "palette-junction" },
]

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
        {PALETTE_ITEMS.map(({ type, tour }) => {
          const { label } = getSpec(type)
          return (
            <button
              key={type}
              type="button"
              title={label}
              data-tour={tour}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-2 text-left leading-snug hover:bg-[var(--line)] md:w-full ${focusRing}`}
            >
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
