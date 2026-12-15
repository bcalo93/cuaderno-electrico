export type FocusMove = "focus-first" | "focus-last" | "focus-panel" | null

export interface FocusTrapInput {
  shiftKey: boolean
  activeInside: boolean
  activeIsFirst: boolean
  activeIsLast: boolean
  hasFocusable: boolean
}

/**
 * Decide el movimiento de foco para un Tab dentro de un diálogo modal.
 * `null` significa dejar que el navegador avance normalmente.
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
