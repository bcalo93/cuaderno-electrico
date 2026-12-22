import { useEffect, useRef, useState } from "react"
import { ReactFlowProvider } from "@xyflow/react"

import { CircuitCanvas } from "@/editor/CircuitCanvas"
import type { CircuitCanvasHandle } from "@/editor/CircuitCanvas"
import { Inspector } from "@/editor/inspector/Inspector"
import { Palette } from "@/editor/palette/Palette"
import { resolveShortcut } from "@/editor/shortcuts"
import { Toolbar } from "@/editor/toolbar/Toolbar"
import { useCircuitStore } from "@/store/circuitStore"
import { defaultStorage, installPersistence } from "@/store/persistence"
import { TutorialCard } from "@/tutorial/TutorialCard"
import { EmptyState } from "@/ui/EmptyState"
import { ExamplesDialog } from "@/ui/ExamplesDialog"
import { ExplanationPanel } from "@/ui/ExplanationPanel"
import { StatusBanner } from "@/ui/StatusBanner"

const topBarButton =
  "rounded-lg border border-[var(--line)] px-3 py-1.5 font-semibold hover:bg-[var(--line)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const quietButton = `min-h-11 rounded-lg px-2 font-semibold text-[var(--ink-soft)] hover:bg-[var(--line)] ${focusRing}`

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  )
}

export function AppShell() {
  const canvasRef = useRef<CircuitCanvasHandle>(null)
  const [examplesOpen, setExamplesOpen] = useState(false)
  // «Detalles» panel at 768–1099 px and bottom sheet below 768 px (design section 4).
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [sheetDismissed, setSheetDismissed] = useState(false)
  const selection = useCircuitStore((state) => state.selection)
  const tutorial = useCircuitStore((state) => state.tutorial)
  const setTutorial = useCircuitStore((state) => state.setTutorial)

  // The bottom sheet is dismissed with its handle and reappears when the
  // selection changes (design section 4: "when an item is selected").
  useEffect(() => setSheetDismissed(false), [selection])

  // Autosave (architecture section 14): 300 ms after the last change, and only
  // for edits made since the last load.
  useEffect(() => installPersistence(useCircuitStore, defaultStorage()), [])

  // Shortcuts from design section 10. Do not intercept anything while an input
  // has focus; it handles its own shortcuts. React Flow does not delete
  // (deleteKeyCode is disabled): Delete and Backspace go through removeSelected,
  // the single deletion path.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (isTypingTarget(event.target)) {
        return
      }
      const store = useCircuitStore.getState()
      const action = resolveShortcut({
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        selectionKind: store.selection?.kind ?? null,
      })
      if (action === null) {
        return
      }
      event.preventDefault()
      if (action === "remove") {
        store.removeSelected()
      } else if (action === "undo") {
        store.undo()
      } else if (action === "redo") {
        store.redo()
      } else {
        // resolveShortcut returns «rotate» only when a component is selected.
        store.rotateComponent(store.selection!.id)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Design section 14: «Tutorial» resumes the saved step; «Ver tutorial» restarts
  // at step 1 on the current circuit without clearing it.
  function handleTutorial(): void {
    if (tutorial.completed) {
      setTutorial({ active: true, stepIndex: 0, completed: false, switchToggled: false })
    } else {
      setTutorial({ active: true })
    }
  }

  // Reuse the right-column content unchanged in the 768–1099 px overlay panel
  // (design section 4: "the inspector is not fixed").
  const columnContent =
    selection === null ? (
      <>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ExplanationPanel />
        </div>
        <div className="mt-4">
          <Inspector />
        </div>
      </>
    ) : (
      <>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Inspector />
        </div>
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          <ExplanationPanel />
        </div>
      </>
    )

  return (
    <div className="flex h-screen min-h-[432px] flex-col bg-[var(--paper)] text-[var(--ink)]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--line-strong)] px-5">
        <h1 className="text-lg font-bold">Cuaderno eléctrico</h1>
        <nav className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((open) => !open)}
            className={`hidden md:max-[1099px]:inline-flex ${topBarButton}`}
          >
            Detalles
          </button>
          <button type="button" onClick={handleTutorial} className={topBarButton}>
            {tutorial.completed ? "Ver tutorial" : "Tutorial"}
          </button>
          <button type="button" onClick={() => setExamplesOpen(true)} className={topBarButton}>
            Ejemplos
          </button>
        </nav>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <Palette onAdd={(type) => canvasRef.current?.addAtViewCenter(type)} />

        <section className="flex min-h-0 flex-1 flex-col">
          {/* The provider wraps the canvas and bar: the bar's zoom controls use
              useReactFlow and useViewport (design section 10). */}
          <ReactFlowProvider>
            <div className="relative min-h-[280px] flex-1" data-tour="canvas">
              <CircuitCanvas ref={canvasRef} />
              <EmptyState />
              {/* Outside the layout flow: the banner does not change the canvas
                  size or position. On desktop it appears in the right panel. */}
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 z-10 min-[1100px]:hidden ${
                  detailsOpen ? "md:max-[1099px]:hidden" : ""
                }`}
              >
                <StatusBanner placement="canvas" />
              </div>
              {/* 320 px overlay panel from the right at 768–1099 px
                  (design section 4), with a clear close control. */}
              {detailsOpen ? (
                <aside
                  aria-label="Detalles"
                  className={`absolute inset-y-0 right-0 z-20 hidden w-[320px] flex-col overflow-y-auto border-l border-[var(--line-strong)] bg-[var(--panel)] p-4 shadow-[var(--shadow)] md:max-[1099px]:flex ${focusRing}`}
                >
                  <div className="flex shrink-0 justify-end">
                    <button
                      type="button"
                      onClick={() => setDetailsOpen(false)}
                      className={quietButton}
                    >
                      Cerrar
                    </button>
                  </div>
                  {columnContent}
                </aside>
              ) : null}
              {/* Bottom sheet when an item is selected below 768 px (design section 4):
                  maximum height 45% of the viewport, with a close handle. */}
              {selection !== null && !sheetDismissed ? (
                <div className="absolute inset-x-0 bottom-0 z-20 flex max-h-[45vh] flex-col rounded-t-lg border-t border-[var(--line-strong)] bg-[var(--panel)] shadow-[var(--shadow)] md:hidden">
                  <button
                    type="button"
                    aria-label="Cerrar"
                    onClick={() => setSheetDismissed(true)}
                    className={`flex min-h-11 w-full shrink-0 items-center justify-center rounded-t-lg hover:bg-[var(--line)] ${focusRing}`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-12 rounded-full bg-[var(--line-strong)]"
                    />
                  </button>
                  <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                    <Inspector />
                  </div>
                </div>
              ) : null}
              <TutorialCard onShowExamples={() => setExamplesOpen(true)} />
            </div>
            <Toolbar />
          </ReactFlowProvider>
        </section>

        {/* Right column (design sections 9 and 13): without a selection, the
            inspector gives up its space and «Qué está pasando» moves to the top,
            with the inspector's helper line below. With a selection, the
            inspector is above the panel. Each half scrolls independently if needed. */}
        <aside className="hidden w-[300px] shrink-0 flex-col border-l border-[var(--line-strong)] bg-[var(--panel)] p-4 min-[1100px]:flex">
          {columnContent}
        </aside>
      </div>

      <footer className="flex min-h-11 shrink-0 items-center justify-center gap-2 border-t border-[var(--line)] px-3 text-xs text-[var(--ink-soft)]">
        <span>© 2026 Brahian Emmanuel Calo Suhr</span>
        <span aria-hidden="true">·</span>
        <a
          href={`${import.meta.env.BASE_URL}licenses.html`}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex min-h-11 items-center rounded px-2 font-semibold hover:bg-[var(--line)] ${focusRing}`}
        >
          Licencias
        </a>
      </footer>

      <ExamplesDialog open={examplesOpen} onClose={() => setExamplesOpen(false)} />
    </div>
  )
}
