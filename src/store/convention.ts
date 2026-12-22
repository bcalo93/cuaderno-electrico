import type { CurrentConvention } from "../domain/simulation/convention"
import type { StorageLike } from "./persistence"

export const CONVENTION_STORAGE_KEY = "circuito-electrico:current-convention"

export function parseCurrentConvention(raw: string | null): CurrentConvention {
  if (raw === "conventional" || raw === "real") {
    return raw
  }
  return "conventional"
}

export function readCurrentConvention(storage: StorageLike | null): CurrentConvention {
  if (storage === null) {
    return "conventional"
  }
  try {
    return parseCurrentConvention(storage.getItem(CONVENTION_STORAGE_KEY))
  } catch {
    return "conventional"
  }
}

export function writeCurrentConvention(
  storage: StorageLike | null,
  convention: CurrentConvention
): void {
  if (storage === null) {
    return
  }
  try {
    storage.setItem(CONVENTION_STORAGE_KEY, convention)
  } catch {
    // The current model is optional; the notebook still works without storage.
  }
}
