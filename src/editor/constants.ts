import { GRID, JUNCTION_SIZE, NODE_H, NODE_W } from "@/domain/model/constants"

// Sizes are defined once in the domain. Re-export them here so editor symbols
// can use them without repeating numeric values.
export { GRID, JUNCTION_SIZE, NODE_H, NODE_W }

/** Center of the standard symbol (design section 6). */
export const SYMBOL_CX = NODE_W / 2
export const SYMBOL_CY = NODE_H / 2

/** Distance from a terminal to the edge of the box (design section 6). */
export const TERMINAL_INSET = 8

/** Visual radius of a terminal, in view pixels (design section 6). */
export const TERMINAL_R = 7

/** Symbol stroke width, in view pixels (design section 6). */
export const SYMBOL_STROKE = 2

/** Center of the junction box (design section 6). */
export const JUNCTION_C = JUNCTION_SIZE / 2

/** Distance from each junction terminal to the center (design section 6, architecture section 7.3). */
export const JUNCTION_ARM = 16
