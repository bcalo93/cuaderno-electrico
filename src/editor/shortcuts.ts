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
 * Maps a key press from design section 10 to an editor action. It does not know
 * about the DOM or store; the listener first decides whether focus is in a text field.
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
