import { describe, expect, it } from "vitest"

import type { CircuitComponent } from "../model/types"
import { catalog, electricalOf, getSpec, specOf } from "./index"

const lamp: CircuitComponent = {
  id: "lamp_1",
  type: "lamp",
  x: 0,
  y: 0,
  rotation: 0,
  label: "Lámpara",
  props: { resistance: 10, ratedVoltage: 9 },
}

const resistor: CircuitComponent = {
  id: "resistor_1",
  type: "resistor",
  x: 0,
  y: 0,
  rotation: 0,
  label: "Resistencia",
  props: { resistance: 10 },
}

describe("catalog", () => {
  it("tiene exactamente las siete claves de ComponentType", () => {
    expect(Object.keys(catalog).sort()).toEqual(
      ["ammeter", "battery", "junction", "lamp", "resistor", "switch", "voltmeter"].sort()
    )
  })
})

describe("electricalOf", () => {
  it("una lámpara de 10 Ω y una resistencia de 10 Ω devuelven el mismo rol", () => {
    expect(electricalOf(lamp)).toEqual({ kind: "resistance", ohms: 10 })
    expect(electricalOf(resistor)).toEqual(electricalOf(lamp))
  })

  it("una lámpara quemada se comporta como un circuito abierto", () => {
    expect(
      electricalOf({
        ...lamp,
        props: { resistance: 10, ratedVoltage: 9, burned: true },
      })
    ).toEqual({ kind: "open" })
  })

  it("el interruptor cerrado es conductor y el abierto es open", () => {
    const closed: CircuitComponent = {
      id: "switch_1",
      type: "switch",
      x: 0,
      y: 0,
      rotation: 0,
      label: "Interruptor",
      props: { closed: true },
    }
    const open: CircuitComponent = {
      id: "switch_2",
      type: "switch",
      x: 0,
      y: 0,
      rotation: 0,
      label: "Interruptor",
      props: { closed: false },
    }
    expect(electricalOf(closed)).toEqual({ kind: "conductor" })
    expect(electricalOf(open)).toEqual({ kind: "open" })
  })
})

describe("specs del catálogo", () => {
  it("la unión no rota y tiene cuatro bornes", () => {
    expect(getSpec("junction").canRotate).toBe(false)
    expect(getSpec("junction").terminals).toEqual(["n", "e", "s", "w"])
  })

  it("specOf devuelve el spec del tipo del componente", () => {
    expect(specOf(lamp).label).toBe("Lámpara")
    expect(specOf(resistor).label).toBe("Resistencia")
  })
})

describe("brightness de la lámpara", () => {
  it("con 0.9 A es 1 y con 0.45 A es aproximadamente 0.25", () => {
    const brightness = getSpec("lamp").brightness
    if (brightness === undefined) {
      throw new Error("el spec de la lámpara debe definir brightness")
    }
    const props = { resistance: 10, ratedVoltage: 9 }
    expect(brightness(props, 0.9)).toEqual({ brightness: 1, overdriven: false })
    const half = brightness(props, 0.45)
    expect(half.brightness).toBeCloseTo(0.25, 5)
    expect(half.overdriven).toBe(false)
  })

  it("una lámpara quemada queda apagada incluso si recibe corriente", () => {
    const brightness = getSpec("lamp").brightness
    if (brightness === undefined) {
      throw new Error("el spec de la lámpara debe definir brightness")
    }
    expect(brightness({ resistance: 10, ratedVoltage: 9, burned: true }, 2)).toEqual({
      brightness: 0,
      overdriven: false,
    })
  })
})
