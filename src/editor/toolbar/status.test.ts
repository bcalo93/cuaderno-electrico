import { describe, expect, it } from "vitest"

import { STATUS_TEXT, statusClass } from "@/editor/toolbar/status"

describe("estado de la simulación en la barra", () => {
  it("tiene un texto para cada estado", () => {
    expect(STATUS_TEXT.empty).toBe("Sin circuito")
    expect(STATUS_TEXT["no-source"]).toBe("Falta una pila")
    expect(STATUS_TEXT.open).toBe("Circuito abierto")
    expect(STATUS_TEXT.short).toBe("Cortocircuito")
    expect(STATUS_TEXT.ok).toBe("Corriente circulando")
  })

  it("destaca el cortocircuito y el funcionamiento normal", () => {
    expect(statusClass("ok")).toContain("--accent")
    expect(statusClass("short")).toContain("--danger")
    expect(statusClass("empty")).toContain("--ink-soft")
    expect(statusClass("open")).toContain("--ink-soft")
    expect(statusClass("no-source")).toContain("--ink-soft")
  })
})
