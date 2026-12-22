import { describe, expect, it } from "vitest"

import type { StorageLike } from "./persistence"
import {
  CONVENTION_STORAGE_KEY,
  parseCurrentConvention,
  readCurrentConvention,
  writeCurrentConvention,
} from "./convention"

function fakeStorage(seed: string | null = null): StorageLike & { writes: string[] } {
  const data = new Map<string, string>()
  if (seed !== null) {
    data.set(CONVENTION_STORAGE_KEY, seed)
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

describe("parseCurrentConvention", () => {
  it("solo acepta los dos valores literales", () => {
    expect(parseCurrentConvention(null)).toBe("conventional")
    expect(parseCurrentConvention("")).toBe("conventional")
    expect(parseCurrentConvention("electrones")).toBe("conventional")
    expect(parseCurrentConvention('"real"')).toBe("conventional")
    expect(parseCurrentConvention("conventional")).toBe("conventional")
    expect(parseCurrentConvention("real")).toBe("real")
  })
})

describe("preferencia de sentido de la corriente", () => {
  it("lee el valor del storage y usa el convencional si la lectura falla", () => {
    expect(readCurrentConvention(fakeStorage("real"))).toBe("real")
    expect(readCurrentConvention(fakeStorage("invalid"))).toBe("conventional")
    expect(readCurrentConvention(null)).toBe("conventional")

    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error("bloqueado")
      },
      setItem: () => {},
    }
    expect(readCurrentConvention(throwingStorage)).toBe("conventional")
  })

  it("guarda el modelo elegido y lo ignora sin storage", () => {
    const storage = fakeStorage()
    writeCurrentConvention(storage, "real")
    writeCurrentConvention(null, "real")

    expect(storage.writes).toEqual(["real"])
    expect(readCurrentConvention(storage)).toBe("real")

    const throwingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("sin espacio")
      },
    }
    expect(() => writeCurrentConvention(throwingStorage, "conventional")).not.toThrow()
  })
})
