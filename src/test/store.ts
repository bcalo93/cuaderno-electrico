import { createCircuit } from "@/domain/model/circuit"
import { resetIds } from "@/domain/model/ids"
import type { Circuit } from "@/domain/model/types"
import { useCircuitStore } from "@/store/circuitStore"
import type { CircuitStore } from "@/store/circuitStore"

export const EMPTY_TUTORIAL: CircuitStore["tutorial"] = {
  active: false,
  stepIndex: 0,
  completed: false,
  switchToggled: false,
}

type StoreOverrides = Partial<
  Pick<
    CircuitStore,
    "circuit" | "selection" | "past" | "future" | "tutorial" | "symbolSet" | "dirty"
  >
>

/** Deja el store en un estado conocido; las acciones se conservan. */
export function resetAppStore(overrides: StoreOverrides = {}): void {
  resetIds()
  useCircuitStore.setState({
    circuit: createCircuit(),
    selection: null,
    past: [],
    future: [],
    tutorial: { ...EMPTY_TUTORIAL },
    symbolSet: "schematic",
    dirty: false,
    ...overrides,
  })
}

/** Instala un circuito ya armado y reinicia el resto del estado. */
export function installCircuit(circuit: Circuit, overrides: StoreOverrides = {}): void {
  resetAppStore({ circuit, ...overrides })
}
