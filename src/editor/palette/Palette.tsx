import type { DragEvent } from "react"
import { CircleMinus, CirclePlus, FlaskConical, Pencil } from "lucide-react"

import { getSpec } from "@/domain/catalog"
import type { ComponentType } from "@/domain/model/types"
import { symbolsOf } from "@/editor/nodes/symbolSets"
import type { SymbolProps } from "@/editor/nodes/symbols"
import { useCircuitStore } from "@/store/circuitStore"
import type { CurrentConvention } from "@/domain/simulation/convention"

// Palette order and tutorial targets, as specified by the design.
// Visible names come from getSpec(type).label; do not duplicate them here.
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

// Palette thumbnail: no rotation, lamp off, and switch open, which makes the
// symbol easier to distinguish from a simple line.
const GLYPH_PROPS: SymbolProps = {
  rotation: 0,
  closed: false,
  brightness: 0,
  burned: false,
}

/** 36 px symbol slot shared by the items and the option buttons (design section 8). */
const THUMBNAIL_CLASS = "flex h-9 w-9 shrink-0 items-center justify-center max-md:h-11 max-md:w-11"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

/** The 72 px rail shows only icons (design section 4). */
const HIDE_IN_RAIL = "md:max-[1100px]:hidden"

function optionButtonClass(active: boolean): string {
  const stateClass = active ? "bg-[var(--line)] font-semibold" : "hover:bg-[var(--line)]"
  // Same left-aligned rhythm as the component buttons: a 36 px thumbnail and
  // the name after it (design section 8).
  return `flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm whitespace-nowrap ${stateClass} ${focusRing}`
}

/** One sentence defining the active current model (design section 6). */
const CONVENTION_HINT: Record<CurrentConvention, string> = {
  conventional: "La corriente sale del borne positivo de la pila.",
  real: "Los electrones salen del borne negativo de la pila.",
}

/** Palette drag data type; the canvas reads it on drop. */
export const PALETTE_DRAG_TYPE = "application/x-circuito-component"

function startPaletteDrag(event: DragEvent<HTMLButtonElement>, type: ComponentType): void {
  event.dataTransfer.setData(PALETTE_DRAG_TYPE, type)
  event.dataTransfer.effectAllowed = "copy"
  const glyph = event.currentTarget.querySelector("[data-drag-ghost]")
  if (glyph instanceof HTMLElement) {
    // Design section 8: dragging shows the symbol at 80% opacity, anchored to the pointer.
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
  const convention = useCircuitStore((state) => state.currentConvention)
  const setCurrentConvention = useCircuitStore((state) => state.setCurrentConvention)
  const symbols = symbolsOf(symbolSet)

  return (
    <div className="flex w-full flex-col border-b border-[var(--line-strong)] bg-[var(--panel)] md:max-[1100px]:w-[72px] md:shrink-0 md:border-b-0 md:border-r min-[1100px]:w-[220px]">
      <div className="px-2 pt-2">
        <h2 className="text-base font-bold">Paleta</h2>
        <p className="mt-1 text-[13px] text-[var(--ink-soft)] md:max-[1100px]:hidden">
          Arrastra al cuaderno o haz clic para agregar.
        </p>
        {/* The group names come from `aria-label`, so the visible label is hidden
            from assistive technology to avoid saying it twice. */}
        <p
          aria-hidden="true"
          className={`mt-2 text-xs font-semibold text-[var(--ink-soft)] ${HIDE_IN_RAIL}`}
        >
          Ilustración
        </p>
        <div
          role="group"
          aria-label="Ilustración"
          // Two options side by side on phones; stacked from 768 px, where the
          // 220 px column is too narrow for two labels (design section 8).
          className="mt-1 grid grid-cols-2 gap-1 md:grid-cols-1"
        >
          <button
            type="button"
            aria-label="Esquema"
            title="Esquema"
            aria-pressed={symbolSet === "schematic"}
            onClick={() => setSymbolSet("schematic")}
            className={optionButtonClass(symbolSet === "schematic")}
          >
            <span className={THUMBNAIL_CLASS}>
              <Pencil className="size-5 shrink-0" aria-hidden="true" />
            </span>
            <span className={HIDE_IN_RAIL}>Esquema</span>
          </button>
          <button
            type="button"
            aria-label="Real"
            title="Real"
            aria-pressed={symbolSet === "realistic"}
            onClick={() => setSymbolSet("realistic")}
            className={optionButtonClass(symbolSet === "realistic")}
          >
            <span className={THUMBNAIL_CLASS}>
              <FlaskConical className="size-5 shrink-0" aria-hidden="true" />
            </span>
            <span className={HIDE_IN_RAIL}>Real</span>
          </button>
        </div>
        <p
          aria-hidden="true"
          className={`mt-2 text-xs font-semibold text-[var(--ink-soft)] ${HIDE_IN_RAIL}`}
        >
          Sentido de la corriente
        </p>
        <div
          role="group"
          aria-label="Sentido de la corriente"
          // Two options side by side on phones, where the palette is full width;
          // stacked in the 220 px column and the 72 px rail (design section 6).
          className="mt-1 grid grid-cols-2 gap-1 md:grid-cols-1"
        >
          <button
            type="button"
            aria-label="Corriente convencional"
            title="Corriente convencional"
            aria-pressed={convention === "conventional"}
            onClick={() => setCurrentConvention("conventional")}
            className={optionButtonClass(convention === "conventional")}
          >
            <span className={THUMBNAIL_CLASS}>
              <CirclePlus className="size-5 shrink-0" aria-hidden="true" />
            </span>
            <span className={HIDE_IN_RAIL}>Convencional</span>
          </button>
          <button
            type="button"
            aria-label="Corriente real"
            title="Corriente real"
            aria-pressed={convention === "real"}
            onClick={() => setCurrentConvention("real")}
            className={optionButtonClass(convention === "real")}
          >
            <span className={THUMBNAIL_CLASS}>
              <CircleMinus className="size-5 shrink-0" aria-hidden="true" />
            </span>
            <span className={HIDE_IN_RAIL}>Real</span>
          </button>
        </div>
        <p className={`mt-1 text-[13px] text-[var(--ink-soft)] ${HIDE_IN_RAIL}`}>
          {CONVENTION_HINT[convention]}
        </p>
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
              {/* Design section 4: below 768 px, the horizontal palette uses
                  44 px symbols; on desktop, use the 36 px symbol from section 8. */}
              <span data-drag-ghost className={THUMBNAIL_CLASS}>
                <Glyph {...GLYPH_PROPS} />
              </span>
              {/* Design section 4: the 72 px rail shows only the symbol; keep
                  the name in `title` and as the button's accessible name. */}
              <span className="md:max-[1100px]:hidden">{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
