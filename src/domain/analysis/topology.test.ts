import { beforeEach, describe, expect, it } from "vitest"

import { addComponent, connect, createCircuit } from "../model/circuit"
import { resetIds } from "../model/ids"
import type { Circuit } from "../model/types"
import { analyze } from "./topology"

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

/** Two lamps with a switch between them, as in the example from section 9. */
function twoLampsWithSwitch(): Circuit {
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
  return connect(
    circuit,
    { componentId: "lamp_4", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

describe("analyze", () => {
  beforeEach(() => {
    resetIds()
  })

  it("dos lámparas en serie: una cadena con las dos lámparas como cargas", () => {
    const analysis = analyze(twoLampsInSeries())

    expect(analysis.series).toEqual([
      { branchIds: ["battery_1", "lamp_2", "lamp_3"], loadIds: ["lamp_2", "lamp_3"] },
    ])
    expect(analysis.parallel).toEqual([])
  })

  it("dos lámparas en paralelo: las dos unen el mismo par de supernodos", () => {
    const analysis = analyze(twoLampsInParallel())

    expect(analysis.parallel).toEqual([
      { branchIds: ["battery_1", "lamp_3", "lamp_4"], loadIds: ["lamp_3", "lamp_4"] },
    ])
    expect(analysis.series).toEqual([])
  })

  it("el interruptor cerrado no es rama didáctica: las lámparas siguen en serie", () => {
    const analysis = analyze(twoLampsWithSwitch())

    expect(analysis.series).toEqual([
      { branchIds: ["battery_1", "lamp_2", "lamp_4"], loadIds: ["lamp_2", "lamp_4"] },
    ])
  })

  it("un lazo simple de una lámpara: ningún grupo junta dos cargas", () => {
    const analysis = analyze(oneLampLoop())

    expect(analysis.series.flatMap((group) => group.loadIds)).toEqual(["lamp_2"])
    expect(analysis.parallel.flatMap((group) => group.loadIds)).toEqual(["lamp_2"])
  })

  it("un ciclo de cables entre bornes de la misma unión no rompe el análisis", () => {
    let circuit = addComponent(createCircuit(), { type: "junction", x: 0, y: 0 })
    circuit = connect(
      circuit,
      { componentId: "junction_1", terminalId: "n" },
      { componentId: "junction_1", terminalId: "e" }
    )
    circuit = connect(
      circuit,
      { componentId: "junction_1", terminalId: "e" },
      { componentId: "junction_1", terminalId: "s" }
    )

    const analysis = analyze(circuit)

    expect(analysis.series).toEqual([])
    expect(analysis.parallel).toEqual([])
  })
})
