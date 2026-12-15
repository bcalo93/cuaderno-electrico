import { describe, expect, it } from "vitest"

import { resolveShortcut } from "@/editor/shortcuts"
import type { ShortcutInput } from "@/editor/shortcuts"

function keyOf(key: string, overrides: Partial<ShortcutInput> = {}): ShortcutInput {
  return {
    key,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    selectionKind: "component",
    ...overrides,
  }
}

describe("atajos del editor", () => {
  it("Delete y Backspace quitan la selección", () => {
    expect(resolveShortcut(keyOf("Delete"))).toBe("remove")
    expect(resolveShortcut(keyOf("Backspace"))).toBe("remove")
  })

  it("Ctrl/Cmd+Z deshace y con Shift rehace", () => {
    expect(resolveShortcut(keyOf("z", { ctrlKey: true }))).toBe("undo")
    expect(resolveShortcut(keyOf("z", { metaKey: true }))).toBe("undo")
    expect(resolveShortcut(keyOf("Z", { ctrlKey: true, shiftKey: true }))).toBe("redo")
    expect(resolveShortcut(keyOf("z", { metaKey: true, shiftKey: true }))).toBe("redo")
  })

  it("Ctrl/Cmd+Y rehace", () => {
    expect(resolveShortcut(keyOf("y", { ctrlKey: true }))).toBe("redo")
    expect(resolveShortcut(keyOf("Y", { metaKey: true }))).toBe("redo")
  })

  it("R rota solo un componente seleccionado y sin modificadores", () => {
    expect(resolveShortcut(keyOf("r"))).toBe("rotate")
    expect(resolveShortcut(keyOf("R"))).toBe("rotate")
    expect(resolveShortcut(keyOf("r", { selectionKind: "wire" }))).toBeNull()
    expect(resolveShortcut(keyOf("r", { selectionKind: null }))).toBeNull()
    expect(resolveShortcut(keyOf("r", { altKey: true }))).toBeNull()
  })

  it("no intercepta Ctrl/Cmd+R ni teclas ajenas", () => {
    expect(resolveShortcut(keyOf("r", { ctrlKey: true }))).toBeNull()
    expect(resolveShortcut(keyOf("r", { metaKey: true }))).toBeNull()
    expect(resolveShortcut(keyOf("x"))).toBeNull()
    expect(resolveShortcut(keyOf("z"))).toBeNull()
  })
})
