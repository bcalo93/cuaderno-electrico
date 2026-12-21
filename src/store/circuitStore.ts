import { create } from "zustand"

import {
  addComponent as addComponentCommand,
  connect as connectCommand,
  createCircuit,
  disconnect as disconnectCommand,
  moveComponent as moveComponentCommand,
  removeComponent,
  rotateComponent as rotateComponentCommand,
  toggleSwitch as toggleSwitchCommand,
  updateComponent as updateComponentCommand,
} from "../domain/model/circuit"
import type { AddComponentInput, ComponentPatch } from "../domain/model/circuit"
import type { Circuit, Wire } from "../domain/model/types"
import { persistBurnedLamps } from "../domain/simulation/simulate"
import { readSymbolSet, writeSymbolSet } from "./appearance"
import type { SymbolSet } from "./appearance"
import { defaultStorage, initialStateFrom } from "./persistence"

export type Selection = { kind: "component" | "wire"; id: string }

export type TutorialState = {
  active: boolean
  stepIndex: number
  completed: boolean
  /** Registrado la primera vez que se acciona un interruptor con el tutorial activo. */
  switchToggled: boolean
}

export interface CircuitStore {
  circuit: Circuit
  selection: Selection | null
  past: Circuit[]
  future: Circuit[]
  tutorial: TutorialState
  symbolSet: SymbolSet
  /** Hay ediciones desde la última carga: el guardado automático solo escribe con dirty. */
  dirty: boolean
  addComponent: (input: AddComponentInput) => void
  moveComponent: (id: string, x: number, y: number) => void
  rotateComponent: (id: string) => void
  updateComponent: (id: string, patch: ComponentPatch) => void
  removeSelected: () => void
  connect: (source: Wire["source"], target: Wire["target"]) => void
  disconnect: (wireId: string) => void
  toggleSwitch: (id: string) => void
  undo: () => void
  redo: () => void
  clear: () => void
  loadCircuit: (circuit: Circuit) => void
  select: (selection: Selection | null) => void
  setTutorial: (patch: Partial<TutorialState>) => void
  setSymbolSet: (next: SymbolSet) => void
}

const HISTORY_LIMIT = 50

export const useCircuitStore = create<CircuitStore>()((set, get) => {
  // Aplica un comando del dominio y, solo si cambió el circuito, empuja el
  // estado previo a `past` y vacía `future`.
  function commit(recipe: (circuit: Circuit) => Circuit): void {
    const current = get().circuit
    const edited = recipe(current)
    if (edited === current) {
      return
    }
    const next = persistBurnedLamps(edited)
    set((state) => ({
      circuit: next,
      past: [...state.past, structuredClone(current)].slice(-HISTORY_LIMIT),
      future: [],
      dirty: true,
    }))
  }

  function pushPast(past: Circuit[], snapshot: Circuit): Circuit[] {
    return [...past, structuredClone(snapshot)].slice(-HISTORY_LIMIT)
  }

  // Hidratación única al crear el store: seedIds después de leer el guardado y
  // sin marcar dirty (arquitectura 14).
  const storage = defaultStorage()
  const initial = initialStateFrom(storage)
  const initialCircuit = persistBurnedLamps(initial.circuit)
  const symbolSet = readSymbolSet(storage)

  return {
    circuit: initialCircuit,
    selection: null,
    past: [],
    future: [],
    tutorial: initial.tutorial,
    symbolSet,
    dirty: initial.dirty,

    addComponent: (input) => commit((circuit) => addComponentCommand(circuit, input)),

    // Una entrada de historial por llamada: el lienzo es responsable de llamar
    // una sola vez al soltar, no por píxel.
    moveComponent: (id, x, y) => commit((circuit) => moveComponentCommand(circuit, id, x, y)),

    rotateComponent: (id) => commit((circuit) => rotateComponentCommand(circuit, id)),

    updateComponent: (id, patch) => commit((circuit) => updateComponentCommand(circuit, id, patch)),

    removeSelected: () => {
      const { selection } = get()
      if (selection === null) {
        return
      }
      if (selection.kind === "component") {
        commit((circuit) => removeComponent(circuit, selection.id))
      } else {
        commit((circuit) => disconnectCommand(circuit, selection.id))
      }
      set({ selection: null })
    },

    connect: (source, target) => commit((circuit) => connectCommand(circuit, source, target)),

    disconnect: (wireId) => commit((circuit) => disconnectCommand(circuit, wireId)),

    toggleSwitch: (id) => {
      commit((circuit) => toggleSwitchCommand(circuit, id))
      if (get().tutorial.active) {
        set((state) => ({ tutorial: { ...state.tutorial, switchToggled: true } }))
      }
    },

    undo: () => {
      const { past, future, circuit } = get()
      const previous = past[past.length - 1]
      if (previous === undefined) {
        return
      }
      set({
        circuit: structuredClone(previous),
        past: past.slice(0, -1),
        future: pushPast(future, circuit),
        dirty: true,
      })
    },

    redo: () => {
      const { past, future, circuit } = get()
      const next = future[future.length - 1]
      if (next === undefined) {
        return
      }
      set({
        circuit: structuredClone(next),
        future: future.slice(0, -1),
        past: pushPast(past, circuit),
        dirty: true,
      })
    },

    clear: () => {
      set({ circuit: createCircuit(), selection: null, past: [], future: [], dirty: true })
    },

    loadCircuit: (circuit) => {
      // Un ejemplo recién cargado no se guarda hasta la próxima edición.
      set({
        circuit: persistBurnedLamps(structuredClone(circuit)),
        selection: null,
        past: [],
        future: [],
        dirty: false,
      })
    },

    select: (selection) => set({ selection }),

    setTutorial: (patch) =>
      set((state) => ({ tutorial: { ...state.tutorial, ...patch }, dirty: true })),

    setSymbolSet: (next) => {
      if (get().symbolSet === next) {
        return
      }
      set({ symbolSet: next })
      writeSymbolSet(storage, next)
    },
  }
})
