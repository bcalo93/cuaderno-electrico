import { describe, expect, it } from "vitest"

import {
  SYMBOL_SET_STORAGE_KEY,
  parseSymbolSet,
  readSymbolSet,
  writeSymbolSet,
} from "./appearance"
import type { StorageLike } from "./persistence"

function fakeStorage(seed: string | null = null): StorageLike & { writes: string[] } {
  const data = new Map<string, string>()
  if (seed !== null) {
    data.set(SYMBOL_SET_STORAGE_KEY, seed)
  }
  const writes: string[] = []
  return {
    writes,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
      writes.push(value)
    },
  }
}

describe("parseSymbolSet", () => {
  it("solo acepta los dos valores literales", () => {
    expect(parseSymbolSet(null)).toBe("schematic")
    expect(parseSymbolSet("")).toBe("schematic")
    expect(parseSymbolSet("foto")).toBe("schematic")
    expect(parseSymbolSet('"realistic"')).toBe("schematic")
    expect(parseSymbolSet('{"set":"realistic"}')).toBe("schematic")
    expect(parseSymbolSet("realistic")).toBe("realistic")
    expect(parseSymbolSet("schematic")).toBe("schematic")
  })
})

describe("preferencia de ilustración", () => {
  it("lee el valor del storage y usa esquema si la lectura falla", () => {
    expect(readSymbolSet(fakeStorage("realistic"))).toBe("realistic")
    expect(readSymbolSet(fakeStorage("invalid"))).toBe("schematic")
    expect(readSymbolSet(null)).toBe("schematic")

    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error("storage bloqueado")
      },
      setItem: () => {},
    }
    expect(readSymbolSet(throwingStorage)).toBe("schematic")
  })

  it("escribe el valor literal y no propaga errores de almacenamiento", () => {
    const storage = fakeStorage()
    writeSymbolSet(storage, "realistic")

    expect(storage.getItem(SYMBOL_SET_STORAGE_KEY)).toBe("realistic")
    expect(storage.writes).toEqual(["realistic"])

    const throwingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("storage bloqueado")
      },
    }
    expect(() => writeSymbolSet(throwingStorage, "schematic")).not.toThrow()
    expect(() => writeSymbolSet(null, "schematic")).not.toThrow()
  })
})
