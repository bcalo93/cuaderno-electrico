import { addComponent, connect, createCircuit } from "@/domain/model/circuit"
import { resetIds } from "@/domain/model/ids"
import type { Circuit } from "@/domain/model/types"

/** Pila de 10 V y lámpara de 10 V / 10 Ω en serie, con dos cables. */
export function litLampCircuit(): Circuit {
  resetIds()
  const battery = addComponent(createCircuit(), {
    type: "battery",
    x: 0,
    y: 0,
    props: { voltage: 10 },
  })
  const lamp = addComponent(battery, {
    type: "lamp",
    x: 160,
    y: 0,
    props: { resistance: 10, ratedVoltage: 10 },
  })
  const first = connect(
    lamp,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "lamp_2", terminalId: "a" }
  )
  return connect(
    first,
    { componentId: "lamp_2", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}

/** Solo una pila, sin cables: estado abierto y con fuente. */
export function singleBatteryCircuit(): Circuit {
  resetIds()
  return addComponent(createCircuit(), {
    type: "battery",
    x: 0,
    y: 0,
    props: { voltage: 9 },
  })
}

/** Pila unida por un cable directo entre sus bornes: cortocircuito. */
export function shortCircuit(): Circuit {
  resetIds()
  const battery = addComponent(createCircuit(), {
    type: "battery",
    x: 0,
    y: 0,
    props: { voltage: 9 },
  })
  return connect(
    battery,
    { componentId: "battery_1", terminalId: "b" },
    { componentId: "battery_1", terminalId: "a" }
  )
}
