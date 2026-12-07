import { Inspector } from "@/editor/inspector/Inspector"
import { Palette } from "@/editor/palette/Palette"
import { Toolbar } from "@/editor/toolbar/Toolbar"

const topBarButton =
  "rounded-lg border border-[var(--line)] px-3 py-1.5 font-semibold hover:bg-[var(--line)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

export function AppShell() {
  return (
    <div className="flex h-screen flex-col bg-[var(--paper)] text-[var(--ink)]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--line-strong)] px-5">
        <h1 className="text-lg font-bold">Circuito eléctrico</h1>
        <nav className="flex items-center gap-2">
          <button type="button" className={topBarButton}>
            Tutorial
          </button>
          <button type="button" className={topBarButton}>
            Ejemplos
          </button>
        </nav>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <Palette />

        <section className="flex min-h-0 flex-1 flex-col">
          {/* Región del banner, sobre el área de trabajo y vacía por ahora. */}
          <div className="shrink-0" />
          <div className="notebook-grid min-h-[280px] flex-1" />
          <Toolbar />
        </section>

        <aside className="hidden w-[300px] shrink-0 border-l border-[var(--line-strong)] bg-[var(--panel)] p-4 min-[1100px]:block">
          <Inspector />
        </aside>
      </div>
    </div>
  )
}
