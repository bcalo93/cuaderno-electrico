import { getSpec } from "@/domain/catalog"
import type { Circuit } from "@/domain/model/types"

const batterySpec = getSpec("battery")
const lampSpec = getSpec("lamp")
const switchSpec = getSpec("switch")
const ammeterSpec = getSpec("ammeter")
const voltmeterSpec = getSpec("voltmeter")
const junctionSpec = getSpec("junction")

export interface Example {
  /** Stable example ID; IDs for its parts use the `exN_` prefix. */
  id: string
  /** Name from design section 15. */
  name: string
  /** Description from design section 15. */
  description: string
  circuit: Circuit
}

/*
 * The five examples from design section 15, with their IDs, center coordinates,
 * and wires; do not approximate positions. `props` does not repeat the type
 * (architecture section 7.1), and unspecified values come from
 * `getSpec(type).defaults`; the initial label is `getSpec(type).label` with
 * the « 2» suffix from architecture section 7.2. These are object literals
 * because `addComponent` generates IDs with `nextId`, while these IDs must
 * remain stable.
 */

const unaLampara: Example = {
  id: "ex1",
  name: "Una lámpara",
  description: "Una pila, una lámpara y dos cables. El circuito más chico que enciende.",
  circuit: {
    components: [
      {
        id: "ex1_bat",
        type: "battery",
        x: 240,
        y: 280,
        rotation: 0,
        label: batterySpec.label,
        props: { ...batterySpec.defaults },
      },
      {
        id: "ex1_lamp",
        type: "lamp",
        x: 480,
        y: 280,
        rotation: 0,
        label: lampSpec.label,
        props: { ...lampSpec.defaults },
      },
    ],
    wires: [
      {
        id: "ex1_w1",
        source: { componentId: "ex1_bat", terminalId: "b" },
        target: { componentId: "ex1_lamp", terminalId: "a" },
      },
      {
        id: "ex1_w2",
        source: { componentId: "ex1_lamp", terminalId: "b" },
        target: { componentId: "ex1_bat", terminalId: "a" },
      },
    ],
  },
}

const conInterruptor: Example = {
  id: "ex2",
  name: "Con interruptor",
  description: "El interruptor corta la corriente sin desarmar nada. Ábrelo y mira la lámpara.",
  circuit: {
    components: [
      {
        id: "ex2_bat",
        type: "battery",
        x: 200,
        y: 200,
        rotation: 0,
        label: batterySpec.label,
        props: { ...batterySpec.defaults },
      },
      {
        id: "ex2_sw",
        type: "switch",
        x: 400,
        y: 200,
        rotation: 0,
        label: switchSpec.label,
        props: { closed: true },
      },
      {
        id: "ex2_lamp",
        type: "lamp",
        x: 600,
        y: 200,
        rotation: 0,
        label: lampSpec.label,
        props: { ...lampSpec.defaults },
      },
      {
        id: "ex2_j1",
        type: "junction",
        x: 600,
        y: 360,
        rotation: 0,
        label: junctionSpec.label,
        props: {},
      },
      {
        id: "ex2_j2",
        type: "junction",
        x: 200,
        y: 360,
        rotation: 0,
        label: `${junctionSpec.label} 2`,
        props: {},
      },
    ],
    wires: [
      {
        id: "ex2_w1",
        source: { componentId: "ex2_bat", terminalId: "b" },
        target: { componentId: "ex2_sw", terminalId: "a" },
      },
      {
        id: "ex2_w2",
        source: { componentId: "ex2_sw", terminalId: "b" },
        target: { componentId: "ex2_lamp", terminalId: "a" },
      },
      {
        id: "ex2_w3",
        source: { componentId: "ex2_lamp", terminalId: "b" },
        target: { componentId: "ex2_j1", terminalId: "n" },
      },
      {
        id: "ex2_w4",
        source: { componentId: "ex2_j1", terminalId: "w" },
        target: { componentId: "ex2_j2", terminalId: "e" },
      },
      {
        id: "ex2_w5",
        source: { componentId: "ex2_j2", terminalId: "n" },
        target: { componentId: "ex2_bat", terminalId: "a" },
      },
    ],
  },
}

const dosLamparasEnSerie: Example = {
  id: "ex3",
  name: "Dos lámparas en serie",
  description: "Un solo camino. Las dos brillan menos y las recorre la misma corriente.",
  circuit: {
    components: [
      {
        id: "ex3_bat",
        type: "battery",
        x: 160,
        y: 200,
        rotation: 0,
        label: batterySpec.label,
        props: { ...batterySpec.defaults },
      },
      {
        id: "ex3_l1",
        type: "lamp",
        x: 360,
        y: 200,
        rotation: 0,
        label: lampSpec.label,
        props: { ...lampSpec.defaults },
      },
      {
        id: "ex3_l2",
        type: "lamp",
        x: 560,
        y: 200,
        rotation: 0,
        label: `${lampSpec.label} 2`,
        props: { ...lampSpec.defaults },
      },
      {
        id: "ex3_j1",
        type: "junction",
        x: 560,
        y: 360,
        rotation: 0,
        label: junctionSpec.label,
        props: {},
      },
      {
        id: "ex3_j2",
        type: "junction",
        x: 160,
        y: 360,
        rotation: 0,
        label: `${junctionSpec.label} 2`,
        props: {},
      },
    ],
    wires: [
      {
        id: "ex3_w1",
        source: { componentId: "ex3_bat", terminalId: "b" },
        target: { componentId: "ex3_l1", terminalId: "a" },
      },
      {
        id: "ex3_w2",
        source: { componentId: "ex3_l1", terminalId: "b" },
        target: { componentId: "ex3_l2", terminalId: "a" },
      },
      {
        id: "ex3_w3",
        source: { componentId: "ex3_l2", terminalId: "b" },
        target: { componentId: "ex3_j1", terminalId: "n" },
      },
      {
        id: "ex3_w4",
        source: { componentId: "ex3_j1", terminalId: "w" },
        target: { componentId: "ex3_j2", terminalId: "e" },
      },
      {
        id: "ex3_w5",
        source: { componentId: "ex3_j2", terminalId: "n" },
        target: { componentId: "ex3_bat", terminalId: "a" },
      },
    ],
  },
}

const dosLamparasEnParalelo: Example = {
  id: "ex4",
  name: "Dos lámparas en paralelo",
  description:
    "Dos caminos. Cada lámpara brilla como si estuviera sola, y la pila entrega el doble de corriente.",
  circuit: {
    components: [
      {
        id: "ex4_bat",
        type: "battery",
        x: 180,
        y: 260,
        rotation: 0,
        label: batterySpec.label,
        props: { ...batterySpec.defaults },
      },
      {
        id: "ex4_jl",
        type: "junction",
        x: 340,
        y: 260,
        rotation: 0,
        label: junctionSpec.label,
        props: {},
      },
      {
        id: "ex4_l1",
        type: "lamp",
        x: 500,
        y: 140,
        rotation: 0,
        label: lampSpec.label,
        props: { ...lampSpec.defaults },
      },
      {
        id: "ex4_l2",
        type: "lamp",
        x: 500,
        y: 380,
        rotation: 0,
        label: `${lampSpec.label} 2`,
        props: { ...lampSpec.defaults },
      },
      {
        id: "ex4_jr",
        type: "junction",
        x: 660,
        y: 260,
        rotation: 0,
        label: `${junctionSpec.label} 2`,
        props: {},
      },
    ],
    wires: [
      {
        id: "ex4_w1",
        source: { componentId: "ex4_bat", terminalId: "b" },
        target: { componentId: "ex4_jl", terminalId: "w" },
      },
      {
        id: "ex4_w2",
        source: { componentId: "ex4_jl", terminalId: "n" },
        target: { componentId: "ex4_l1", terminalId: "a" },
      },
      {
        id: "ex4_w3",
        source: { componentId: "ex4_jl", terminalId: "s" },
        target: { componentId: "ex4_l2", terminalId: "a" },
      },
      {
        id: "ex4_w4",
        source: { componentId: "ex4_l1", terminalId: "b" },
        target: { componentId: "ex4_jr", terminalId: "n" },
      },
      {
        id: "ex4_w5",
        source: { componentId: "ex4_l2", terminalId: "b" },
        target: { componentId: "ex4_jr", terminalId: "s" },
      },
      {
        id: "ex4_w6",
        source: { componentId: "ex4_jr", terminalId: "w" },
        target: { componentId: "ex4_bat", terminalId: "a" },
      },
    ],
  },
}

const medir: Example = {
  id: "ex5",
  name: "Medir",
  description:
    "El amperímetro va en el camino. El voltímetro se conecta a los dos bornes de lo que quieres medir.",
  circuit: {
    components: [
      {
        id: "ex5_bat",
        type: "battery",
        x: 140,
        y: 200,
        rotation: 0,
        label: batterySpec.label,
        props: { voltage: 9 },
      },
      {
        id: "ex5_amm",
        type: "ammeter",
        x: 300,
        y: 200,
        rotation: 0,
        label: ammeterSpec.label,
        props: {},
      },
      {
        id: "ex5_lamp",
        type: "lamp",
        x: 480,
        y: 200,
        rotation: 0,
        label: lampSpec.label,
        props: { ...lampSpec.defaults },
      },
      {
        id: "ex5_volt",
        type: "voltmeter",
        x: 480,
        y: 80,
        rotation: 0,
        label: voltmeterSpec.label,
        props: {},
      },
      {
        id: "ex5_j1",
        type: "junction",
        x: 480,
        y: 340,
        rotation: 0,
        label: junctionSpec.label,
        props: {},
      },
      {
        id: "ex5_j2",
        type: "junction",
        x: 140,
        y: 340,
        rotation: 0,
        label: `${junctionSpec.label} 2`,
        props: {},
      },
    ],
    wires: [
      {
        id: "ex5_w1",
        source: { componentId: "ex5_bat", terminalId: "b" },
        target: { componentId: "ex5_amm", terminalId: "a" },
      },
      {
        id: "ex5_w2",
        source: { componentId: "ex5_amm", terminalId: "b" },
        target: { componentId: "ex5_lamp", terminalId: "a" },
      },
      {
        id: "ex5_w3",
        source: { componentId: "ex5_lamp", terminalId: "b" },
        target: { componentId: "ex5_j1", terminalId: "n" },
      },
      {
        id: "ex5_w4",
        source: { componentId: "ex5_j1", terminalId: "w" },
        target: { componentId: "ex5_j2", terminalId: "e" },
      },
      {
        id: "ex5_w5",
        source: { componentId: "ex5_j2", terminalId: "n" },
        target: { componentId: "ex5_bat", terminalId: "a" },
      },
      {
        id: "ex5_w6",
        source: { componentId: "ex5_volt", terminalId: "a" },
        target: { componentId: "ex5_lamp", terminalId: "a" },
      },
      {
        id: "ex5_w7",
        source: { componentId: "ex5_volt", terminalId: "b" },
        target: { componentId: "ex5_lamp", terminalId: "b" },
      },
    ],
  },
}

export const EXAMPLES: readonly Example[] = [
  unaLampara,
  conInterruptor,
  dosLamparasEnSerie,
  dosLamparasEnParalelo,
  medir,
]
