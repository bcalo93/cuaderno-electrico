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
import type { CurrentConvention } from "../domain/simulation/convention"
import { persistBurnedLamps } from "../domain/simulation/simulate"
import { readSymbolSet, writeSymbolSet } from "./appearance"
import type { SymbolSet } from "./appearance"
import { readCurrentConvention, writeCurrentConvention } from "./convention"
import { defaultStorage, initialStateFrom } from "./persistence"

export type Selection = { kind: "component" | "wire"; id: string }

export type TutorialState = {
  active: boolean
  stepIndex: number
  completed: boolean
  /** Recorded the first time a switch is toggled while the tutorial is active. */
  switchToggled: boolean
}

export interface CircuitStore {
  circuit: Circuit
  selection: Selection | null
  past: Circuit[]
  future: Circuit[]
  tutorial: TutorialState
  symbolSet: SymbolSet
  /** Model used to describe current direction: conventional or real (architecture section 8.9). */
  currentConvention: CurrentConvention
  /** There have been edits since the last load; autosave writes only when dirty. */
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
  setCurrentConvention: (next: CurrentConvention) => void
}

const HISTORY_LIMIT = 50

export const useCircuitStore = create<CircuitStore>()((set, get) => {
  // Apply a domain command and, only if the circuit changed, push the previous
  // state to `past` and clear `future`.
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

  // Hydrate once when creating the store: call seedIds after reading the save
  // and do not mark the state dirty (architecture section 14).
  const storage = defaultStorage()
  const initial = initialStateFrom(storage)
  const initialCircuit = persistBurnedLamps(initial.circuit)
  const symbolSet = readSymbolSet(storage)
  const currentConvention = readCurrentConvention(storage)

  return {
    circuit: initialCircuit,
    selection: null,
    past: [],
    future: [],
    tutorial: initial.tutorial,
    symbolSet,
    currentConvention,
    dirty: initial.dirty,

    addComponent: (input) => commit((circuit) => addComponentCommand(circuit, input)),

    // One history entry per call: the canvas is responsible for calling once
    // on drop, not for every pixel.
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
      // Do not save a newly loaded example until the next edit.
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

    setCurrentConvention: (next) => {
      if (get().currentConvention === next) {
        return
      }
      set({ currentConvention: next })
      writeCurrentConvention(storage, next)
    },
  }
})
