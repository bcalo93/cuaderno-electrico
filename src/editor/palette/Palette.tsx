import type { DragEvent } from "react"
import { FlaskConical, Pencil } from "lucide-react"

import { getSpec } from "@/domain/catalog"
import type { ComponentType } from "@/domain/model/types"
import { symbolsOf } from "@/editor/nodes/symbolSets"
import type { SymbolProps } from "@/editor/nodes/symbols"
import { useCircuitStore } from "@/store/circuitStore"

// Orden de la paleta y ganchos del recorrido, tal como salen en el diseño.
// Los nombres visibles salen de getSpec(type).label; no se copian aquí.
const PALETTE_ITEMS: readonly {
  type: ComponentType
  tour: `palette-${ComponentType}`
}[] = [
  { type: "battery", tour: "palette-battery" },
  { type: "resistor", tour: "palette-resistor" },
  { type: "lamp", tour: "palette-lamp" },
  { type: "switch", tour: "palette-switch" },
  { type: "ammeter", tour: "palette-ammeter" },
  { type: "voltmeter", tour: "palette-voltmeter" },
  { type: "junction", tour: "palette-junction" },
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

function symbolSetButtonClass(active: boolean): string {
  const stateClass = active ? "bg-[var(--line)] font-semibold" : "hover:bg-[var(--line)]"
  return `inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-2 text-sm whitespace-nowrap ${stateClass} ${focusRing}`
}

/** Tipo de dato del arrastre de la paleta; el lienzo lo lee en el drop. */
export const PALETTE_DRAG_TYPE = "application/x-circuito-component"

function startPaletteDrag(event: DragEvent<HTMLButtonElement>, type: ComponentType): void {
  event.dataTransfer.setData(PALETTE_DRAG_TYPE, type)
  event.dataTransfer.effectAllowed = "copy"
  const glyph = event.currentTarget.querySelector("[data-drag-ghost]")
  if (glyph instanceof HTMLElement) {
    // Diseño 8: el arrastre muestra el símbolo al 80 %, anclado al puntero.
    const ghost = glyph.cloneNode(true)
    if (ghost instanceof HTMLElement) {
      ghost.style.opacity = "0.8"
      ghost.style.position = "fixed"
      ghost.style.left = "-9999px"
      document.body.appendChild(ghost)
      event.dataTransfer.setDragImage(ghost, glyph.offsetWidth / 2, glyph.offsetHeight / 2)
      window.setTimeout(() => ghost.remove(), 0)
    }
  }
}

interface PaletteProps {
  onAdd: (type: ComponentType) => void
}

export function Palette({ onAdd }: PaletteProps) {
  const symbolSet = useCircuitStore((state) => state.symbolSet)
  const setSymbolSet = useCircuitStore((state) => state.setSymbolSet)
  const symbols = symbolsOf(symbolSet)

  return (
    <div className="flex w-full flex-col border-b border-[var(--line-strong)] bg-[var(--panel)] md:max-[1100px]:w-[72px] md:shrink-0 md:border-b-0 md:border-r min-[1100px]:w-[220px]">
      <div className="px-2 pt-2">
        <h2 className="text-base font-bold">Paleta</h2>
        <p className="mt-1 text-[13px] text-[var(--ink-soft)] md:max-[1100px]:hidden">
          Arrastra al cuaderno o haz clic para agregar.
        </p>
        <div
          role="group"
          aria-label="Ilustración"
          className="mt-2 grid grid-cols-2 gap-1 md:max-[1100px]:grid-cols-1"
        >
          <button
            type="button"
            aria-label="Esquema"
            title="Esquema"
            aria-pressed={symbolSet === "schematic"}
            onClick={() => setSymbolSet("schematic")}
            className={symbolSetButtonClass(symbolSet === "schematic")}
          >
            <Pencil className="size-5 shrink-0" aria-hidden="true" />
            <span className="md:max-[1100px]:hidden">Esquema</span>
          </button>
          <button
            type="button"
            aria-label="Real"
            title="Real"
            aria-pressed={symbolSet === "realistic"}
            onClick={() => setSymbolSet("realistic")}
            className={symbolSetButtonClass(symbolSet === "realistic")}
          >
            <FlaskConical className="size-5 shrink-0" aria-hidden="true" />
            <span className="md:max-[1100px]:hidden">Real</span>
          </button>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto px-2 py-2 md:min-h-0 md:flex-1 md:flex-col md:overflow-x-hidden md:overflow-y-auto">
        {PALETTE_ITEMS.map(({ type, tour }) => {
          const { label } = getSpec(type)
          const Glyph = symbols[type]
          return (
            <button
              key={type}
              type="button"
              title={label}
              aria-label={label}
              data-tour={tour}
              draggable
              onClick={() => onAdd(type)}
              onDragStart={(event) => startPaletteDrag(event, type)}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-2 text-left leading-snug hover:bg-[var(--line)] md:w-full ${focusRing}`}
            >
              {/* Diseño 4: la paleta horizontal de menos de 768 px usa
                  símbolos de 44 px; en escritorio el símbolo es el de 36 px
                  del diseño 8. */}
              <span
                data-drag-ghost
                className="flex h-9 w-9 shrink-0 items-center justify-center max-md:h-11 max-md:w-11"
              >
                <Glyph {...GLYPH_PROPS} />
              </span>
              {/* Diseño 4: en el riel de 72 px se ve solo el símbolo; el nombre
                  queda en `title` y como nombre accesible del botón. */}
              <span className="md:max-[1100px]:hidden">{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
