import { useState } from "react"
import { useReactFlow, useViewport } from "@xyflow/react"
import { Eraser, Redo2, RotateCw, Trash2, Undo2 } from "lucide-react"

import { formatValue } from "@/domain/analysis/format"
import { getSpec } from "@/domain/catalog"
import { STATUS_TEXT, statusClass } from "@/editor/toolbar/status"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const iconButton = `flex size-11 items-center justify-center rounded-lg hover:bg-[var(--line)] disabled:opacity-40 ${focusRing}`

const textButton = `min-h-11 rounded-lg border border-[var(--line-strong)] px-3 font-semibold hover:bg-[var(--line)] disabled:opacity-40 ${focusRing}`

export function Toolbar() {
  const [confirmingClear, setConfirmingClear] = useState(false)
  const circuit = useCircuitStore((state) => state.circuit)
  const selection = useCircuitStore((state) => state.selection)
  const pastLength = useCircuitStore((state) => state.past.length)
  const futureLength = useCircuitStore((state) => state.future.length)
  const undo = useCircuitStore((state) => state.undo)
  const redo = useCircuitStore((state) => state.redo)
  const removeSelected = useCircuitStore((state) => state.removeSelected)
  const rotateComponent = useCircuitStore((state) => state.rotateComponent)
  const clear = useCircuitStore((state) => state.clear)
  const { result } = useSimulation()
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const { zoom } = useViewport()

  const selectedComponent =
    selection?.kind === "component"
      ? circuit.components.find((candidate) => candidate.id === selection.id)
      : undefined
  const canRotate = selectedComponent !== undefined && getSpec(selectedComponent.type).canRotate

  // Nothing can be cleared when the circuit is empty, so do not ask for confirmation (design section 10).
  function requestClear(): void {
    const current = useCircuitStore.getState().circuit
    if (current.components.length === 0 && current.wires.length === 0) {
      return
    }
    setConfirmingClear(true)
  }

  return (
    <div className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-t border-[var(--line-strong)] px-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Deshacer"
          title="Deshacer"
          disabled={pastLength === 0}
          onClick={undo}
          className={iconButton}
        >
          <Undo2 className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Rehacer"
          title="Rehacer"
          disabled={futureLength === 0}
          onClick={redo}
          className={iconButton}
        >
          <Redo2 className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Rotar"
          title="Rotar"
          disabled={!canRotate}
          // Disable the button unless a rotatable component is selected.
          onClick={() => rotateComponent(selectedComponent!.id)}
          className={iconButton}
        >
          <RotateCw className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Borrar selección"
          title="Borrar selección"
          disabled={selection === null}
          onClick={removeSelected}
          className={iconButton}
        >
          <Trash2 className="size-5" aria-hidden="true" />
        </button>
        {confirmingClear ? (
          <div className="flex items-center gap-1">
            <span className="px-1 font-semibold">¿Limpiar?</span>
            <button
              type="button"
              onClick={() => {
                clear()
                setConfirmingClear(false)
              }}
              className={textButton}
            >
              Sí
            </button>
            <button type="button" onClick={() => setConfirmingClear(false)} className={textButton}>
              No
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label="Limpiar el cuaderno"
            title="Limpiar el cuaderno"
            onClick={requestClear}
            className={iconButton}
          >
            <Eraser className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Alejar"
          title="Alejar"
          onClick={() => zoomOut()}
          className={iconButton}
        >
          −
        </button>
        <span className="w-16 text-center font-mono text-sm">
          {formatValue(Math.round(zoom * 100), "%")}
        </span>
        <button
          type="button"
          aria-label="Acercar"
          title="Acercar"
          onClick={() => zoomIn()}
          className={iconButton}
        >
          +
        </button>
        <button
          type="button"
          onClick={() => void fitView({ padding: 0.2 })}
          className={`ml-2 ${textButton}`}
        >
          Ajustar
        </button>
        <span className={`ml-3 text-sm font-semibold ${statusClass(result.status)}`}>
          {STATUS_TEXT[result.status]}
        </span>
      </div>
    </div>
  )
}
