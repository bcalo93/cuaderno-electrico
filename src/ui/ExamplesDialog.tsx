import { useEffect, useRef, useState } from "react"
import type { ReactElement } from "react"

import { EXAMPLES } from "@/content/examples"
import type { Example } from "@/content/examples"
import { seedIds } from "@/domain/model/ids"
import { useCircuitStore } from "@/store/circuitStore"
import { resolveFocusMove } from "@/ui/focusTrap"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const primaryButton = `min-h-11 rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] hover:opacity-90 ${focusRing}`

const quietButton = `min-h-11 rounded-lg px-2 font-semibold text-[var(--ink-soft)] hover:bg-[var(--line)] ${focusRing}`

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Confirmation from design section 15, in the same dialog and never a native dialog. */
const CONFIRM_TEXT = "Esto reemplaza lo que está en el cuaderno."

interface ExamplesDialogProps {
  open: boolean
  onClose: () => void
}

/**
 * Examples dialog (design section 15): list of five rows, inline confirmation
 * if the notebook has components, dismissible with Esc or «Cerrar», and traps
 * focus before returning it to the button that opened the dialog (design section 16).
 */
export function ExamplesDialog({ open, onClose }: ExamplesDialogProps): ReactElement | null {
  const hasComponents = useCircuitStore((state) => state.circuit.components.length > 0)
  const panelRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const [pending, setPending] = useState<Example | null>(null)

  // Move focus into the dialog and return it to the button that opened it.
  useEffect(() => {
    if (!open) {
      return
    }
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panelRef.current?.focus()
    return () => previous?.focus()
  }, [open])

  // Esc closes the dialog; Tab cycles focus inside it.
  useEffect(() => {
    if (!open) {
      return
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== "Tab") {
        return
      }
      // This effect listens only while the dialog is open, when the panel is mounted.
      const panel = panelRef.current!
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement
      const move = resolveFocusMove({
        shiftKey: event.shiftKey,
        activeInside: panel.contains(active),
        activeIsFirst: active === first,
        activeIsLast: active === last,
        hasFocusable: first !== undefined && last !== undefined,
      })
      if (move === null) {
        return
      }
      event.preventDefault()
      if (move === "focus-panel") {
        panel.focus()
        return
      }
      // When focusable elements exist, resolveFocusMove selects one of the endpoints.
      const target = move === "focus-first" ? first! : last!
      target.focus()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (pending !== null) {
      confirmRef.current?.focus()
    }
  }, [pending])

  function load(example: Example): void {
    const store = useCircuitStore.getState()
    store.loadCircuit(example.circuit)
    // Seed IDs after loading the example (design section 15).
    seedIds(example.circuit)
    setPending(null)
    onClose()
  }

  function handleOpen(example: Example): void {
    if (hasComponents) {
      setPending(example)
      return
    }
    load(example)
  }

  function handleCancel(): void {
    setPending(null)
    panelRef.current?.focus()
  }

  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[var(--overlay)] p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="examples-title"
        tabIndex={-1}
        className={`w-[480px] max-w-full rounded-lg border border-[var(--line-strong)] bg-[var(--panel)] p-5 shadow-[var(--shadow)] ${focusRing}`}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="examples-title" className="text-lg font-bold">
            Ejemplos
          </h2>
          <button type="button" onClick={onClose} className={quietButton}>
            Cerrar
          </button>
        </div>
        {pending === null ? (
          <ul className="mt-4 flex flex-col gap-3">
            {EXAMPLES.map((example) => (
              <li key={example.id} className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold">{example.name}</h3>
                  <p className="mt-1 text-sm text-[var(--ink-soft)]">{example.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpen(example)}
                  className={`${primaryButton} shrink-0`}
                >
                  Abrir
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <p>{CONFIRM_TEXT}</p>
            <div className="mt-4 flex gap-2">
              <button ref={confirmRef} type="button" onClick={handleCancel} className={quietButton}>
                Cancelar
              </button>
              <button type="button" onClick={() => load(pending)} className={primaryButton}>
                Reemplazar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
