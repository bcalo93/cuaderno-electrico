import type { ReactElement } from "react"

import { useCircuitStore } from "@/store/circuitStore"

/** Ghosted schematic from design section 12: a battery and lamp joined by a dashed loop. */
function GhostCircuit(): ReactElement {
  return (
    <svg
      viewBox="0 0 240 130"
      width="240"
      height="130"
      fill="none"
      stroke="var(--line-strong)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Battery */}
      <line x1="24" y1="60" x2="52" y2="60" />
      <line x1="52" y1="48" x2="52" y2="72" />
      <line x1="62" y1="42" x2="62" y2="78" strokeWidth="3.5" />
      <line x1="62" y1="60" x2="88" y2="60" />
      {/* Lamp */}
      <line x1="152" y1="60" x2="160" y2="60" />
      <circle cx="176" cy="60" r="16" />
      <line x1="165" y1="49" x2="187" y2="71" />
      <line x1="187" y1="49" x2="165" y2="71" />
      <line x1="192" y1="60" x2="208" y2="60" />
      {/* Dashed loop */}
      <path d="M88 60 H152" strokeDasharray="6 6" />
      <path d="M208 60 H224 V112 H16 V60 H24" strokeDasharray="6 6" />
    </svg>
  )
}

export function EmptyState(): ReactElement | null {
  const visible = useCircuitStore(
    (state) => state.circuit.components.length === 0 && !state.tutorial.active
  )
  if (!visible) {
    return null
  }
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
      <GhostCircuit />
      <h2 className="text-lg font-bold text-[var(--ink)]">Arma tu primer circuito</h2>
      <p className="max-w-sm text-[var(--ink-soft)]">
        Arrastra una pila y una lámpara, y únelas con dos cables.
      </p>
      <button
        type="button"
        onClick={handleStartTutorial}
        className="pointer-events-auto mt-2 min-h-11 rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        Iniciar tutorial
      </button>
    </div>
  )
}

function handleStartTutorial(): void {
  useCircuitStore.getState().setTutorial({
    active: true,
    stepIndex: 0,
    completed: false,
    switchToggled: false,
  })
}
