import { catalog } from "../domain/catalog"
import { createCircuit } from "../domain/model/circuit"
import { seedIds } from "../domain/model/ids"
import type {
  Circuit,
  CircuitComponent,
  ComponentType,
  Rotation,
  TerminalId,
  Wire,
} from "../domain/model/types"
import type { TutorialState } from "./circuitStore"

/** Clave de `localStorage` (arquitectura 14). */
export const STORAGE_KEY = "circuito-electrico:v1"

/** Retraso del guardado automático tras el último cambio (arquitectura 14). */
export const SAVE_DELAY_MS = 300

export interface SaveFile {
  version: 1
  circuit: Circuit
  tutorialCompleted: boolean
  tutorialStep: number
}

/** Lo que del store se persiste. Estructural: no declara el store completo. */
export interface PersistedSlice {
  circuit: Circuit
  tutorial: TutorialState
  dirty: boolean
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface StoreLike {
  getState(): PersistedSlice
  subscribe(listener: (state: PersistedSlice, previous: PersistedSlice) => void): () => void
}

/** `localStorage` del navegador, o `null` donde no hay DOM (tests, SSR). */
export function defaultStorage(): StorageLike | null {
  if (typeof window === "undefined") {
    return null
  }
  try {
    return window.localStorage
  } catch {
    // Almacenamiento bloqueado por la política del navegador: seguimos sin guardado.
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isComponentType(value: unknown): value is ComponentType {
  return typeof value === "string" && Object.hasOwn(catalog, value)
}

function isRotation(value: unknown): value is Rotation {
  return value === 0 || value === 90 || value === 180 || value === 270
}

const TERMINAL_IDS: ReadonlySet<string> = new Set(
  Object.values(catalog).flatMap((spec) => [...spec.terminals]),
)

function isTerminalId(value: unknown): value is TerminalId {
  return typeof value === "string" && TERMINAL_IDS.has(value)
}

function isComponent(value: unknown): value is CircuitComponent {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.id === "string" &&
    isComponentType(value.type) &&
    typeof value.x === "number" &&
    Number.isFinite(value.x) &&
    typeof value.y === "number" &&
    Number.isFinite(value.y) &&
    isRotation(value.rotation) &&
    typeof value.label === "string" &&
    isRecord(value.props)
  )
}

function isEndpoint(value: unknown): value is Wire["source"] {
  return (
    isRecord(value) && typeof value.componentId === "string" && isTerminalId(value.terminalId)
  )
}

function isWire(value: unknown): value is Wire {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isEndpoint(value.source) &&
    isEndpoint(value.target)
  )
}

function isCircuit(value: unknown): value is Circuit {
  return (
    isRecord(value) &&
    Array.isArray(value.components) &&
    value.components.every(isComponent) &&
    Array.isArray(value.wires) &&
    value.wires.every(isWire)
  )
}

/**
 * Lee un `SaveFile` del texto guardado. Devuelve `null` ante cualquier JSON
 * inválido o forma distinta de la versión 1: nunca lanza (arquitectura 14).
 */
export function parseSaveFile(raw: string | null): SaveFile | null {
  if (raw === null) {
    return null
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(parsed) || parsed.version !== 1) {
    return null
  }
  if (
    !isCircuit(parsed.circuit) ||
    typeof parsed.tutorialCompleted !== "boolean" ||
    typeof parsed.tutorialStep !== "number" ||
    !Number.isInteger(parsed.tutorialStep) ||
    parsed.tutorialStep < 0
  ) {
    return null
  }
  return {
    version: 1,
    circuit: parsed.circuit,
    tutorialCompleted: parsed.tutorialCompleted,
    tutorialStep: parsed.tutorialStep,
  }
}

export function toSaveFile(slice: PersistedSlice): SaveFile {
  return {
    version: 1,
    circuit: slice.circuit,
    tutorialCompleted: slice.tutorial.completed,
    tutorialStep: slice.tutorial.stepIndex,
  }
}

export function readSaveFile(storage: StorageLike | null): SaveFile | null {
  if (storage === null) {
    return null
  }
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
  return parseSaveFile(raw)
}

export function writeSaveFile(storage: StorageLike, file: SaveFile): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(file))
  } catch {
    // Cuota llena o escritura bloqueada: el aula sigue funcionando sin guardado.
  }
}

/**
 * Estado inicial del store a partir del guardado (arquitectura 14): `seedIds`
 * después de hidratar, hidratar no marca `dirty`, y con guardado el tutorial no
 * arranca solo (diseño 14). Sin guardado es la primera visita.
 */
export function initialStateFrom(storage: StorageLike | null): PersistedSlice {
  const saved = readSaveFile(storage)
  if (saved === null) {
    return {
      circuit: createCircuit(),
      tutorial: { active: true, stepIndex: 0, completed: false, switchToggled: false },
      dirty: false,
    }
  }
  seedIds(saved.circuit)
  return {
    circuit: saved.circuit,
    tutorial: {
      active: false,
      stepIndex: saved.tutorialStep,
      completed: saved.tutorialCompleted,
      switchToggled: false,
    },
    dirty: false,
  }
}

/**
 * Guardado automático con debounce: escribe `SAVE_DELAY_MS` después del último
 * cambio y solo si `dirty`, para no guardar un ejemplo recién cargado antes de
 * la primera edición. Devuelve la función que lo detiene.
 */
export function installPersistence(
  store: StoreLike,
  storage: StorageLike | null,
  delayMs: number = SAVE_DELAY_MS,
): () => void {
  if (storage === null) {
    return () => {}
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.circuit === previous.circuit && state.tutorial === previous.tutorial) {
      return
    }
    if (timer !== null) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => {
      timer = null
      const current = store.getState()
      if (!current.dirty) {
        return
      }
      writeSaveFile(storage, toSaveFile(current))
    }, delayMs)
  })
  return () => {
    if (timer !== null) {
      clearTimeout(timer)
    }
    unsubscribe()
  }
}
