export type FocusMove = "focus-first" | "focus-last" | "focus-panel" | null

export interface FocusTrapInput {
  shiftKey: boolean
  activeInside: boolean
  activeIsFirst: boolean
  activeIsLast: boolean
  hasFocusable: boolean
}

/**
 * Determines focus movement for Tab inside a modal dialog.
 * `null` means let the browser proceed normally.
 */
export function resolveFocusMove(input: FocusTrapInput): FocusMove {
  const { shiftKey, activeInside, activeIsFirst, activeIsLast, hasFocusable } = input
  if (!hasFocusable) {
    return "focus-panel"
  }
  if (shiftKey) {
    return !activeInside || activeIsFirst ? "focus-last" : null
  }
  return !activeInside || activeIsLast ? "focus-first" : null
}
