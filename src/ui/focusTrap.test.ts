import { describe, expect, it } from "vitest"

import { resolveFocusMove } from "@/ui/focusTrap"

describe("foco atrapado del diálogo", () => {
  it("sin elementos enfocables manda el foco al panel", () => {
    expect(
      resolveFocusMove({
        shiftKey: false,
        activeInside: false,
        activeIsFirst: false,
        activeIsLast: false,
        hasFocusable: false,
      })
    ).toBe("focus-panel")
  })

  it("Tab desde el último sale al primero; Shift+Tab desde el primero va al último", () => {
    const base = {
      hasFocusable: true,
      activeInside: true,
      activeIsFirst: false,
      activeIsLast: false,
    }
    expect(resolveFocusMove({ ...base, shiftKey: false, activeIsLast: true })).toBe("focus-first")
    expect(resolveFocusMove({ ...base, shiftKey: true, activeIsFirst: true })).toBe("focus-last")
  })

  it("deja avanzar normalmente cuando el foco está dentro y no toca el borde", () => {
    const base = {
      hasFocusable: true,
      activeInside: true,
      activeIsFirst: false,
      activeIsLast: false,
    }
    expect(resolveFocusMove({ ...base, shiftKey: false })).toBeNull()
    expect(resolveFocusMove({ ...base, shiftKey: true })).toBeNull()
  })

  it("recupera el foco si quedó fuera del panel", () => {
    const base = {
      hasFocusable: true,
      activeInside: false,
      activeIsFirst: false,
      activeIsLast: false,
    }
    expect(resolveFocusMove({ ...base, shiftKey: false })).toBe("focus-first")
    expect(resolveFocusMove({ ...base, shiftKey: true })).toBe("focus-last")
  })
})
