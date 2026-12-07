import { GRID, JUNCTION_SIZE, NODE_H, NODE_W } from "@/domain/model/constants"

// Los tamaños viven una sola vez, en el dominio. Aquí solo se reexportan para
// que los símbolos del editor los usen sin repetir números.
export { GRID, JUNCTION_SIZE, NODE_H, NODE_W }

/** Centro del símbolo estándar (diseño 6). */
export const SYMBOL_CX = NODE_W / 2
export const SYMBOL_CY = NODE_H / 2

/** Distancia del borne al borde de la caja (diseño 6). */
export const TERMINAL_INSET = 8

/** Radio visual del borne, en px de vista (diseño 6). */
export const TERMINAL_R = 7

/** Trazo de los símbolos, en px de vista (diseño 6). */
export const SYMBOL_STROKE = 2

/** Centro de la caja de la unión (diseño 6). */
export const JUNCTION_C = JUNCTION_SIZE / 2

/** Distancia de cada borne de la unión al centro (diseño 6, arquitectura 7.3). */
export const JUNCTION_ARM = 16
