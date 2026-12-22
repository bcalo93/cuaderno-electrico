import type { StepCondition } from "@/domain/tutorial/conditions"
import type { ComponentType } from "@/domain/model/types"
import type { CurrentConvention } from "@/domain/simulation/convention"

/**
 * Element highlighted by the step's ring: a UI `data-tour` attribute. Step 4
 * has no target in the design; its ring goes on the canvas.
 */
export type TourTarget = `palette-${ComponentType}` | "canvas"

export interface TutorialStep {
  condition: StepCondition
  target: TourTarget | null
  title: string
  body: string
  /** Body per current model, when the step names a direction (design section 14). */
  bodyByModel?: Partial<Record<CurrentConvention, string>>
  /** Help text that replaces «Te espero» after 40 s without meeting the condition. */
  help: string | null
  /** Button label when the step can be advanced. */
  button: string
}

export interface TutorialClosing {
  title: string
  body: string
  button: string
}

/** The seven steps from design section 14, in order. The closing step does not count toward «7». */
export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    condition: { type: "ack" },
    target: null,
    title: "Bienvenido",
    body: "Un circuito es un camino cerrado. Vas a armar uno en el cuaderno y a ver circular la corriente.",
    help: null,
    button: "Empezar",
  },
  {
    condition: { type: "count", component: "battery", min: 1 },
    target: "palette-battery",
    title: "Coloca una pila",
    body: "Arrastra la pila al cuaderno, o haz clic en ella. El borne con el signo más es el positivo.",
    help: "La pila es el primer elemento de la paleta.",
    button: "Seguir",
  },
  {
    condition: { type: "count", component: "lamp", min: 1 },
    target: "palette-lamp",
    title: "Coloca una lámpara",
    body: "Arrastra una lámpara cerca de la pila. Todavía no enciende: falta el camino.",
    help: "La lámpara está en la paleta, debajo de la resistencia.",
    button: "Seguir",
  },
  {
    condition: { type: "lampLit" },
    target: "canvas",
    title: "Cierra el circuito",
    body: "Arrastra desde un borne de la pila hasta un borne de la lámpara. Después une los otros dos bornes. Hacen falta dos cables, ida y vuelta.",
    help: "Si sueltas el cable en el vacío, no se conecta. Tiene que terminar sobre un circulito.",
    button: "Seguir",
  },
  {
    condition: { type: "ack" },
    target: null,
    title: "La lámpara encendió",
    body: "Los puntos naranjas son la corriente. Salen del borne positivo y vuelven al negativo. Si abres el camino, se apagan.",
    bodyByModel: {
      real: "Los puntos naranjas son los electrones. Salen del borne negativo y vuelven al positivo. Si abres el camino, se apagan.",
    },
    help: null,
    button: "Seguir",
  },
  {
    condition: { type: "count", component: "switch", min: 1 },
    target: "palette-switch",
    title: "Agrega un interruptor",
    body: "Arrastra un interruptor al cuaderno. Sirve para cortar el camino sin borrar los cables.",
    help: "Está debajo de la lámpara, en la paleta.",
    button: "Seguir",
  },
  {
    condition: { type: "switchToggled" },
    target: null,
    title: "Ábrelo y ciérralo",
    body: "Haz clic en la palanca del interruptor. Solo apaga la lámpara si está en el mismo camino que ella. Si no pasa nada, mira el ejemplo Con interruptor.",
    help: "El clic es sobre la palanca, no sobre el nombre.",
    button: "Terminar",
  },
]

export const TUTORIAL_CLOSING: TutorialClosing = {
  title: "Ya puedes seguir solo",
  body: "Prueba los ejemplos de serie y de paralelo. La diferencia se ve en el brillo.",
  button: "Ver ejemplos",
}
