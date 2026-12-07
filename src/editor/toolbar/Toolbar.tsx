import { Eraser, Redo2, RotateCw, Trash2, Undo2 } from "lucide-react"

// Botones de la barra del lienzo, con los aria-label del diseño. Todavía sin
// atajos ni comportamiento.
const ACTIONS = [
  { label: "Deshacer", Icon: Undo2 },
  { label: "Rehacer", Icon: Redo2 },
  { label: "Rotar", Icon: RotateCw },
  { label: "Borrar selección", Icon: Trash2 },
  { label: "Limpiar el cuaderno", Icon: Eraser },
] as const

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

export function Toolbar() {
  return (
    <div className="flex h-[52px] shrink-0 items-center justify-between border-t border-[var(--line-strong)] px-3">
      <div className="flex items-center gap-1">
        {ACTIONS.map(({ label, Icon }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            title={label}
            className={`flex size-9 items-center justify-center rounded-lg hover:bg-[var(--line)] ${focusRing}`}
          >
            <Icon className="size-5" aria-hidden="true" />
          </button>
        ))}
      </div>
      <span className="text-sm text-[var(--ink-soft)]">Sin circuito</span>
    </div>
  )
}
