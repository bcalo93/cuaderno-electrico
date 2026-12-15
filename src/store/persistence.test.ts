import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { addComponent, connect, createCircuit } from "../domain/model/circuit"
import { resetIds } from "../domain/model/ids"
import type { Circuit } from "../domain/model/types"
import { useCircuitStore } from "./circuitStore"
import {
  SAVE_DELAY_MS,
  STORAGE_KEY,
  defaultStorage,
  initialStateFrom,
  installPersistence,
  parseSaveFile,
  readSaveFile,
  toSaveFile,
} from "./persistence"
import type { PersistedSlice, StorageLike } from "./persistence"

function fakeStorage(seed: string | null = null): StorageLike & { writes: string[] } {
  const data = new Map<string, string>()
  if (seed !== null) {
    data.set(STORAGE_KEY, seed)
  }
  const writes: string[] = []
  return {
    writes,
    getItem: (key: string): string | null => data.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      data.set(key, value)
      writes.push(value)
    },
  }
}

function rawSave(
  tutorialCompleted = false,
  tutorialStep = 0,
  circuit: unknown = { components: [], wires: [] }
): string {
  return JSON.stringify({
    version: 1,
    circuit,
    tutorialCompleted,
    tutorialStep,
  })
}

function sampleCircuit(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 0, y: 0 })
  circuit = addComponent(circuit, { type: "lamp", x: 160, y: 0 })
  return circuit
}

describe("parseSaveFile", () => {
  beforeEach(() => resetIds())

  it("un JSON con version: 2 devuelve null", () => {
    const raw = JSON.stringify({
      version: 2,
      circuit: { components: [], wires: [] },
      tutorialCompleted: false,
      tutorialStep: 0,
    })
    expect(parseSaveFile(raw)).toBeNull()
  })

  it("un JSON válido se parsea", () => {
    const file = parseSaveFile(rawSave(true, 3))
    expect(file?.version).toBe(1)
    expect(file?.tutorialCompleted).toBe(true)
    expect(file?.tutorialStep).toBe(3)
    expect(file?.circuit).toEqual({ components: [], wires: [] })
  })

  it("ida y vuelta con toSaveFile conserva el guardado", () => {
    const slice: PersistedSlice = {
      circuit: sampleCircuit(),
      tutorial: { active: true, stepIndex: 2, completed: false, switchToggled: true },
      dirty: true,
    }
    expect(parseSaveFile(JSON.stringify(toSaveFile(slice)))).toEqual(toSaveFile(slice))
  })

  it("valida componentes y cables guardados", () => {
    const circuit = sampleCircuit()
    const battery = circuit.components.find((component) => component.type === "battery")
    const lamp = circuit.components.find((component) => component.type === "lamp")
    if (battery === undefined || lamp === undefined) {
      throw new Error("faltan componentes del circuito")
    }
    const connected = connect(
      circuit,
      { componentId: battery.id, terminalId: "b" },
      { componentId: lamp.id, terminalId: "a" }
    )

    expect(parseSaveFile(rawSave(false, 0, connected))?.circuit).toEqual(connected)
  })

  it("acepta cada rotación permitida y rechaza una rotación inválida", () => {
    const component = sampleCircuit().components[0]
    if (component === undefined) {
      throw new Error("falta el componente")
    }

    for (const rotation of [0, 90, 180, 270] as const) {
      const circuit = { components: [{ ...component, rotation }], wires: [] }
      expect(parseSaveFile(rawSave(false, 0, circuit))).not.toBeNull()
    }

    const invalidCircuit = { components: [{ ...component, rotation: 45 }], wires: [] }
    expect(parseSaveFile(rawSave(false, 0, invalidCircuit))).toBeNull()
  })

  it("rechaza componentes y cables que no tienen la forma esperada", () => {
    const component = sampleCircuit().components[0]
    if (component === undefined) {
      throw new Error("falta el componente")
    }
    const endpoint = { componentId: component.id, terminalId: "a" }
    const otherEndpoint = { componentId: component.id, terminalId: "b" }
    const invalidComponents: unknown[] = [
      null,
      { ...component, type: "capacitor" },
      { ...component, props: null },
    ]
    const invalidWires: unknown[] = [
      null,
      { id: 3, source: endpoint, target: otherEndpoint },
      { id: "wire", source: null, target: otherEndpoint },
      { id: "wire", source: { componentId: 3, terminalId: "a" }, target: otherEndpoint },
      {
        id: "wire",
        source: { componentId: component.id, terminalId: "invalid" },
        target: otherEndpoint,
      },
      { id: "wire", source: { componentId: component.id, terminalId: 3 }, target: otherEndpoint },
      { id: "wire", source: endpoint, target: null },
      { id: "wire", source: endpoint, target: { componentId: component.id, terminalId: 3 } },
    ]

    for (const invalidComponent of invalidComponents) {
      expect(
        parseSaveFile(rawSave(false, 0, { components: [invalidComponent], wires: [] }))
      ).toBeNull()
    }
    for (const invalidWire of invalidWires) {
      expect(
        parseSaveFile(rawSave(false, 0, { components: [component], wires: [invalidWire] }))
      ).toBeNull()
    }
  })

  it("un JSON inválido o con otra forma se ignora", () => {
    expect(parseSaveFile(null)).toBeNull()
    expect(parseSaveFile("{esto no es json")).toBeNull()
    expect(parseSaveFile("42")).toBeNull()
    expect(
      parseSaveFile(
        JSON.stringify({
          version: 1,
          circuit: { components: "no", wires: [] },
          tutorialCompleted: false,
          tutorialStep: 0,
        })
      )
    ).toBeNull()
    expect(parseSaveFile(rawSave(false, -1))).toBeNull()
  })
})

describe("readSaveFile", () => {
  beforeEach(() => resetIds())

  it("lee del almacenamiento inyectado y devuelve null sin guardado", () => {
    expect(readSaveFile(fakeStorage())).toBeNull()
    expect(readSaveFile(null)).toBeNull()
    expect(readSaveFile(fakeStorage(rawSave(false, 2)))?.tutorialStep).toBe(2)
    expect(readSaveFile(fakeStorage("{corrupto"))).toBeNull()
  })

  it("devuelve null si el almacenamiento lanza al leer", () => {
    const storage: StorageLike = {
      getItem() {
        throw new Error("almacenamiento bloqueado")
      },
      setItem() {},
    }

    expect(readSaveFile(storage)).toBeNull()
  })
})

describe("almacenamiento no disponible", () => {
  it("devuelve null si acceder a localStorage lanza", () => {
    vi.stubGlobal(
      "window",
      Object.defineProperty({}, "localStorage", {
        get() {
          throw new Error("almacenamiento bloqueado")
        },
      })
    )

    try {
      expect(defaultStorage()).toBeNull()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("la limpieza de persistencia sin almacenamiento es una función vacía", () => {
    const stop = installPersistence(useCircuitStore, null)

    expect(stop).not.toThrow()
    stop()
  })
})

describe("initialStateFrom", () => {
  beforeEach(() => resetIds())

  it("sin guardado es primera visita: tutorial activo y sin dirty", () => {
    const initial = initialStateFrom(fakeStorage())
    expect(initial.tutorial.active).toBe(true)
    expect(initial.circuit.components).toHaveLength(0)
    expect(initial.dirty).toBe(false)
  })

  it("con guardado el tutorial no arranca solo y se retoma el paso", () => {
    const initial = initialStateFrom(fakeStorage(rawSave(true, 5)))
    expect(initial.tutorial.active).toBe(false)
    expect(initial.tutorial.completed).toBe(true)
    expect(initial.tutorial.stepIndex).toBe(5)
    expect(initial.tutorial.switchToggled).toBe(false)
    expect(initial.dirty).toBe(false)
  })

  it("seedIds después de hidratar: los ids nuevos no reutilizan los guardados", () => {
    const saved: Circuit = {
      components: [
        {
          id: "battery_7",
          type: "battery",
          x: 0,
          y: 0,
          rotation: 0,
          label: "Pila",
          props: { voltage: 9 },
        },
      ],
      wires: [],
    }
    initialStateFrom(
      fakeStorage(
        JSON.stringify({
          version: 1,
          circuit: saved,
          tutorialCompleted: false,
          tutorialStep: 0,
        })
      )
    )

    const added = addComponent(createCircuit(), { type: "lamp", x: 0, y: 0 })
    expect(added.components[0]?.id).toBe("lamp_8")
  })
})

describe("guardado automático", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetIds()
    useCircuitStore.setState({
      circuit: createCircuit(),
      selection: null,
      past: [],
      future: [],
      tutorial: { active: true, stepIndex: 0, completed: false, switchToggled: false },
      dirty: false,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("no guarda un ejemplo recién cargado hasta que hay una edición", () => {
    const storage = fakeStorage()
    const stop = installPersistence(useCircuitStore, storage)

    const example = addComponent(createCircuit(), { type: "lamp", x: 32, y: 32 })
    useCircuitStore.getState().loadCircuit(example)
    vi.advanceTimersByTime(SAVE_DELAY_MS)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()

    useCircuitStore.getState().addComponent({ type: "battery", x: 0, y: 0 })
    vi.advanceTimersByTime(SAVE_DELAY_MS)
    const saved = parseSaveFile(storage.getItem(STORAGE_KEY))
    expect(saved?.version).toBe(1)
    expect(saved?.circuit.components).toHaveLength(2)

    stop()
  })

  it("el debounce escribe una sola vez por ráfaga de cambios", () => {
    const storage = fakeStorage()
    const stop = installPersistence(useCircuitStore, storage)

    useCircuitStore.getState().addComponent({ type: "battery", x: 0, y: 0 })
    vi.advanceTimersByTime(SAVE_DELAY_MS - 1)
    useCircuitStore.getState().addComponent({ type: "lamp", x: 160, y: 0 })
    vi.advanceTimersByTime(SAVE_DELAY_MS)

    expect(storage.writes).toHaveLength(1)
    expect(parseSaveFile(storage.getItem(STORAGE_KEY))?.circuit.components).toHaveLength(2)

    stop()
  })

  it("dirty queda falso tras loadCircuit y verdadero tras una edición", () => {
    useCircuitStore.getState().loadCircuit(createCircuit())
    expect(useCircuitStore.getState().dirty).toBe(false)

    useCircuitStore.getState().addComponent({ type: "battery", x: 0, y: 0 })
    expect(useCircuitStore.getState().dirty).toBe(true)

    useCircuitStore.getState().undo()
    expect(useCircuitStore.getState().dirty).toBe(true)

    useCircuitStore.getState().loadCircuit(createCircuit())
    expect(useCircuitStore.getState().dirty).toBe(false)
  })
})
