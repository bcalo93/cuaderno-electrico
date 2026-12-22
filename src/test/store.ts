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
    | "circuit"
    | "selection"
    | "past"
    | "future"
    | "tutorial"
    | "symbolSet"
    | "currentConvention"
    | "dirty"
  >
>

/** Resets the store to a known state while preserving its actions. */
export function resetAppStore(overrides: StoreOverrides = {}): void {
  resetIds()
  useCircuitStore.setState({
    circuit: createCircuit(),
    selection: null,
    past: [],
    future: [],
    tutorial: { ...EMPTY_TUTORIAL },
    symbolSet: "schematic",
    currentConvention: "conventional",
    dirty: false,
    ...overrides,
  })
}

/** Installs a prebuilt circuit and resets the rest of the state. */
export function installCircuit(circuit: Circuit, overrides: StoreOverrides = {}): void {
  resetAppStore({ circuit, ...overrides })
}
