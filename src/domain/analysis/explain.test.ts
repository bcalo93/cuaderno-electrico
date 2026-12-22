import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit, toggleSwitch } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit } from "../model/types"
import type { SimulationResult } from "../simulation/simulate"
import { simulate } from "../simulation/simulate"
import type { CurrentConvention } from "../simulation/convention"
import { explain, type Explanation } from "./explain"
import { analyze, type TopologyAnalysis } from "./topology"

const EMPTY_BODY =
  "Cuando armes un circuito, aquí vas a ver si está en serie, en paralelo o abierto."
const NO_SOURCE_BODY = "Agrega una pila. Sin ella no hay quien empuje la corriente."
const OPEN_BODY =
  "El circuito está abierto: la corriente no tiene un camino de vuelta. Une los bornes que faltan. Un interruptor abierto también corta el camino."

function explainOf(circuit: Circuit, convention: CurrentConvention = "conventional"): Explanation {
  return explain(circuit, simulate(circuit), analyze(circuit), convention)
}

/** Example «Dos lámparas en serie» from design section 15. */
function twoLampsInSeries(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 160, y: 200 })
  circuit = addComponent(circuit, { type: "lamp", x: 360, y: 200 })
  circuit = addComponent(circuit, { type: "lamp", x: 560, y: 200 })
  circuit = addComponent(circuit, { type: "junction", x: 560, y: 360 })
  circuit = addComponent(circuit, { type: "junction", x: 160, y: 360 })
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_2", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_2", terminalId: "b" },
    { componentId: "lamp_3", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_3", terminalId: "b" },
    { componentId: "junction_4", terminalId: "n" }
  )
  circuit = connect(
    circuit,
    { componentId: "junction_4", terminalId: "w" },
    { componentId: "junction_5", terminalId: "e" }
  )
  return connect(
    circuit,
    { componentId: "junction_5", terminalId: "n" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

/** Example «Dos lámparas en paralelo» from design section 15. */
function twoLampsInParallel(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 180, y: 260 })
  circuit = addComponent(circuit, { type: "junction", x: 340, y: 260 })
  circuit = addComponent(circuit, { type: "lamp", x: 500, y: 140 })
  circuit = addComponent(circuit, { type: "lamp", x: 500, y: 380 })
  circuit = addComponent(circuit, { type: "junction", x: 660, y: 260 })
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "junction_2", terminalId: "w" }
  )
  circuit = connect(
    circuit,
    { componentId: "junction_2", terminalId: "n" },
    { componentId: "lamp_3", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "junction_2", terminalId: "s" },
    { componentId: "lamp_4", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_3", terminalId: "b" },
    { componentId: "junction_5", terminalId: "n" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_4", terminalId: "b" },
    { componentId: "junction_5", terminalId: "s" }
  )
  return connect(
    circuit,
    { componentId: "junction_5", terminalId: "w" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

/** Example «Una lámpara» from design section 15. */
function oneLampLoop(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 240, y: 280 })
  circuit = addComponent(circuit, { type: "lamp", x: 480, y: 280 })
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_2", terminalId: "a" }
  )
  return connect(
    circuit,
    { componentId: "lamp_2", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

function shortedBattery(): Circuit {
  const circuit = addComponent(createCircuit(), { type: "battery", x: 240, y: 280 })
  return connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

/** Two lamps with the switch between them, open. */
function openSwitchBetweenLamps(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 160, y: 200 })
  circuit = addComponent(circuit, { type: "lamp", x: 360, y: 200 })
  circuit = addComponent(circuit, { type: "switch", x: 560, y: 200 })
  circuit = addComponent(circuit, { type: "lamp", x: 760, y: 200 })
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_2", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_2", terminalId: "b" },
    { componentId: "switch_3", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "switch_3", terminalId: "b" },
    { componentId: "lamp_4", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_4", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
  return toggleSwitch(circuit, "switch_3")
}

/** Battery and two 100 Ω resistors in series. */
function twoResistorsInSeries(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 160, y: 200 })
  circuit = addComponent(circuit, { type: "resistor", x: 360, y: 200 })
  circuit = addComponent(circuit, { type: "resistor", x: 560, y: 200 })
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "resistor_2", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "resistor_2", terminalId: "b" },
    { componentId: "resistor_3", terminalId: "a" }
  )
  return connect(
    circuit,
    { componentId: "resistor_3", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

/** Battery, a lamp, and a resistor in series: a mixed group. */
function lampAndResistorInSeries(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 160, y: 200 })
  circuit = addComponent(circuit, { type: "lamp", x: 360, y: 200 })
  circuit = addComponent(circuit, { type: "resistor", x: 560, y: 200 })
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_2", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_2", terminalId: "b" },
    { componentId: "resistor_3", terminalId: "a" }
  )
  return connect(
    circuit,
    { componentId: "resistor_3", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

/** Two lamps in parallel followed by two lamps in series. */
function seriesAndParallel(): Circuit {
  let circuit = createCircuit()
  circuit = addComponent(circuit, { type: "battery", x: 160, y: 200 })
  circuit = addComponent(circuit, { type: "lamp", x: 360, y: 120 })
  circuit = addComponent(circuit, { type: "lamp", x: 360, y: 280 })
  circuit = addComponent(circuit, { type: "lamp", x: 560, y: 200 })
  circuit = addComponent(circuit, { type: "lamp", x: 760, y: 200 })
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_2", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_3", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_2", terminalId: "b" },
    { componentId: "lamp_4", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_3", terminalId: "b" },
    { componentId: "lamp_4", terminalId: "a" }
  )
  circuit = connect(
    circuit,
    { componentId: "lamp_4", terminalId: "b" },
    { componentId: "lamp_5", terminalId: "a" }
  )
  return connect(
    circuit,
    { componentId: "lamp_5", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

describe("explain", () => {
  beforeEach(() => {
    resetIds()
  })

  it("dos lámparas en serie: kind series y el cuerpo con «en serie» y la corriente con coma decimal", () => {
    const explanation = explainOf(twoLampsInSeries())

    expect(explanation.kind).toBe("series")
    expect(explanation.body).toContain("en serie")
    expect(explanation.body).toContain("0,45 A")
  })

  it("dos lámparas en paralelo: kind parallel y el cuerpo con «en paralelo»", () => {
    const explanation = explainOf(twoLampsInParallel())

    expect(explanation.kind).toBe("parallel")
    expect(explanation.body).toContain("en paralelo")
    expect(explanation.body).toContain("(9 V)")
    expect(explanation.body).toContain("(1,8 A)")
  })

  it("un lazo simple de una lámpara: kind simple", () => {
    const explanation = explainOf(oneLampLoop())

    expect(explanation.kind).toBe("simple")
    expect(explanation.body).toContain("La pila entrega 0,9 A.")
    expect(explanation.body).toContain(
      "La corriente sale del borne positivo de la pila y vuelve al negativo."
    )
  })

  it("en el modelo real el cuerpo simple habla de electrones", () => {
    const explanation = explainOf(oneLampLoop(), "real")

    expect(explanation.kind).toBe("simple")
    expect(explanation.body).toContain(
      "Los electrones salen del borne negativo de la pila y vuelven al positivo."
    )
    expect(explanation.body).toContain("La pila entrega 0,9 A.")
  })

  it("cortocircuito: kind short", () => {
    const explanation = explainOf(shortedBattery())

    expect(explanation.kind).toBe("short")
    expect(explanation.body).toContain("Cortocircuito")
  })

  it("circuito vacío: kind empty con el texto del diseño", () => {
    const explanation = explainOf(createCircuit())

    expect(explanation.kind).toBe("empty")
    expect(explanation.body).toBe(EMPTY_BODY)
  })

  it("sin pila: el cuerpo del diseño, aunque no haya kind propio", () => {
    const circuit = addComponent(createCircuit(), { type: "lamp", x: 240, y: 280 })
    const explanation = explainOf(circuit)

    expect(explanation.body).toBe(NO_SOURCE_BODY)
  })

  it("el interruptor abierto gana a la detección de serie", () => {
    const explanation = explainOf(openSwitchBetweenLamps())

    expect(explanation.kind).toBe("open")
    expect(explanation.body).toBe(OPEN_BODY)
  })

  it("dos resistencias en serie: el cuerpo dice «resistencias»", () => {
    const explanation = explainOf(twoResistorsInSeries())

    expect(explanation.kind).toBe("series")
    expect(explanation.body).toContain("Estas resistencias están en serie")
  })

  it("lámpara y resistencia en serie: el cuerpo dice «componentes»", () => {
    const explanation = explainOf(lampAndResistorInSeries())

    expect(explanation.kind).toBe("series")
    expect(explanation.body).toContain("Estas componentes están en serie")
  })

  it("serie y paralelo a la vez: kind mixed", () => {
    const explanation = explainOf(seriesAndParallel())

    expect(explanation.kind).toBe("mixed")
    expect(explanation.body).toContain("en serie")
    expect(explanation.body).toContain("en paralelo")
  })

  it("el título es el fijo del panel", () => {
    expect(explainOf(oneLampLoop()).title).toBe("Qué está pasando")
  })

  describe("valores de la pila ausentes", () => {
    function okResult(): SimulationResult {
      return {
        status: "ok",
        nodeVoltages: {},
        branches: [],
        wireCurrents: {},
        lamps: {},
        meters: {},
        message: null,
      }
    }

    function emptyAnalysis(): TopologyAnalysis {
      return { series: [], parallel: [] }
    }

    it("sin pila formatea la corriente con el guion", () => {
      const circuit = addComponent(createCircuit(), { type: "lamp", x: 0, y: 0 })
      const explanation = explain(circuit, okResult(), emptyAnalysis(), "conventional")

      expect(explanation.kind).toBe("simple")
      expect(explanation.body).toContain("La pila entrega —.")
    })

    it("con pila pero sin ramas en el resultado también usa el guion", () => {
      const circuit = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })
      const explanation = explain(circuit, okResult(), emptyAnalysis(), "conventional")

      expect(explanation.kind).toBe("simple")
      expect(explanation.body).toContain("La pila entrega —.")
    })

    it("ignora cargas ausentes o que no son lámpara ni resistencia", () => {
      let circuit = createCircuit()
      circuit = addComponent(circuit, { type: "battery", x: 0, y: 0 })
      circuit = addComponent(circuit, { type: "lamp", x: 160, y: 0 })
      circuit = addComponent(circuit, { type: "ammeter", x: 320, y: 0 })
      const analysis: TopologyAnalysis = {
        series: [
          { branchIds: ["lamp_2", "ammeter_3"], loadIds: ["lamp_2", "ammeter_3", "missing"] },
        ],
        parallel: [],
      }

      const explanation = explain(circuit, okResult(), analysis, "conventional")

      expect(explanation.kind).toBe("series")
      expect(explanation.body).toContain("Estas lámparas están en serie")
    })

    it("un grupo sin lámparas ni resistencias dice «componentes»", () => {
      let circuit = createCircuit()
      circuit = addComponent(circuit, { type: "battery", x: 0, y: 0 })
      circuit = addComponent(circuit, { type: "ammeter", x: 160, y: 0 })
      const analysis: TopologyAnalysis = {
        series: [{ branchIds: ["ammeter_2"], loadIds: ["ammeter_2", "missing"] }],
        parallel: [],
      }

      const explanation = explain(circuit, okResult(), analysis, "conventional")

      expect(explanation.kind).toBe("series")
      expect(explanation.body).toContain("Estas componentes están en serie")
    })
  })
})
