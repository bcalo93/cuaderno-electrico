import { useEffect, useRef, useState } from "react"
import { ReactFlowProvider } from "@xyflow/react"

import { CircuitCanvas } from "@/editor/CircuitCanvas"
import type { CircuitCanvasHandle } from "@/editor/CircuitCanvas"
import { Inspector } from "@/editor/inspector/Inspector"
import { Palette } from "@/editor/palette/Palette"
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
  const selection = useCircuitStore((state) => state.selection)
  const tutorial = useCircuitStore((state) => state.tutorial)
  const setTutorial = useCircuitStore((state) => state.setTutorial)

  // Guardado automático (arquitectura 14): 300 ms después del último cambio y
  // solo con ediciones desde la última carga.
  useEffect(() => installPersistence(useCircuitStore, defaultStorage()), [])

  // Atajos del diseño 10. Con el foco en un input no se intercepta nada: el
  // texto se edita con sus propios atajos. React Flow no borra (deleteKeyCode
  // desactivado): Delete y Backspace pasan por removeSelected, la única puerta
  // de borrado.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (isTypingTarget(event.target)) {
        return
      }
      const store = useCircuitStore.getState()
      const mod = event.ctrlKey || event.metaKey
      const key = event.key.toLowerCase()

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault()
        store.removeSelected()
        return
      }
      if (mod && key === "z") {
        event.preventDefault()
        if (event.shiftKey) {
          store.redo()
        } else {
          store.undo()
        }
        return
      }
      if (mod && key === "y") {
        event.preventDefault()
        store.redo()
        return
      }
      // R rota la selección; Ctrl+R sigue recargando la página.
      if (!mod && !event.altKey && key === "r" && store.selection?.kind === "component") {
        event.preventDefault()
        store.rotateComponent(store.selection.id)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Diseño 14: «Tutorial» retoma el paso guardado; «Ver tutorial» reinicia desde
  // el paso 1 sobre el circuito actual, sin borrarlo.
  function handleTutorial(): void {
    if (tutorial.completed) {
      setTutorial({ active: true, stepIndex: 0, completed: false, switchToggled: false })
    } else {
      setTutorial({ active: true })
    }
  }

  return (
    <div className="flex h-screen flex-col bg-[var(--paper)] text-[var(--ink)]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--line-strong)] px-5">
        <h1 className="text-lg font-bold">Circuito eléctrico</h1>
        <nav className="flex items-center gap-2">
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
          {/* Banner de estado sobre el área de trabajo (diseño 11). */}
          <StatusBanner />
          {/* El provider envuelve lienzo y barra: los controles de zoom de la
              barra usan useReactFlow y useViewport (diseño 10). */}
          <ReactFlowProvider>
            <div className="relative min-h-[280px] flex-1" data-tour="canvas">
              <CircuitCanvas ref={canvasRef} />
              <EmptyState />
              <TutorialCard onShowExamples={() => setExamplesOpen(true)} />
            </div>
            <Toolbar />
          </ReactFlowProvider>
        </section>

        {/* Columna derecha (diseño 9 y 13): sin selección, el inspector cede el
            espacio y el panel «Qué está pasando» queda arriba, con la línea del
            inspector debajo. Con selección, inspector arriba y panel debajo.
            Cada mitad tiene su propio scroll si el contenido no entra. */}
        <aside className="hidden w-[300px] shrink-0 flex-col border-l border-[var(--line-strong)] bg-[var(--panel)] p-4 min-[1100px]:flex">
          {selection === null ? (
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
          )}
        </aside>
      </div>

      <ExamplesDialog open={examplesOpen} onClose={() => setExamplesOpen(false)} />
    </div>
  )
}
