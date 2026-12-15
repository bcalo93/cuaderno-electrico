export type ShortcutAction = "remove" | "undo" | "redo" | "rotate"

export interface ShortcutInput {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
  selectionKind: "component" | "wire" | null
}

/**
 * Traduce una pulsación del diseño 10 a una acción del editor. No conoce el DOM
 * ni el store: el listener decide antes si el foco está en un campo de texto.
 */
export function resolveShortcut(input: ShortcutInput): ShortcutAction | null {
  const { key, ctrlKey, metaKey, shiftKey, altKey, selectionKind } = input
  if (key === "Delete" || key === "Backspace") {
    return "remove"
  }
  const mod = ctrlKey || metaKey
  const lower = key.toLowerCase()
  if (mod && lower === "z") {
    return shiftKey ? "redo" : "undo"
  }
  if (mod && lower === "y") {
    return "redo"
  }
  if (!mod && !altKey && lower === "r" && selectionKind === "component") {
    return "rotate"
  }
  return null
}
