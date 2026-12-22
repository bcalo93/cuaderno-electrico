import type { StorageLike } from "./persistence"

export type SymbolSet = "schematic" | "realistic"

export const SYMBOL_SET_STORAGE_KEY = "circuito-electrico:symbol-set"

export function parseSymbolSet(raw: string | null): SymbolSet {
  if (raw === "schematic" || raw === "realistic") {
    return raw
  }
  return "schematic"
}

export function readSymbolSet(storage: StorageLike | null): SymbolSet {
  if (storage === null) {
    return "schematic"
  }
  try {
    return parseSymbolSet(storage.getItem(SYMBOL_SET_STORAGE_KEY))
  } catch {
    return "schematic"
  }
}

export function writeSymbolSet(storage: StorageLike | null, set: SymbolSet): void {
  if (storage === null) {
    return
  }
  try {
    storage.setItem(SYMBOL_SET_STORAGE_KEY, set)
  } catch {
    // The appearance preference is optional; the notebook still works without storage.
  }
}
