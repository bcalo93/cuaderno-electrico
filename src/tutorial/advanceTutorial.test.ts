import { describe, expect, it } from "vitest"

import type { TutorialStep } from "@/content/tutorial"
import { addComponent, createCircuit } from "@/domain/model/circuit"
import type { Circuit } from "@/domain/model/types"
import type { StepCondition } from "@/domain/tutorial/conditions"
import { advanceTutorial } from "@/tutorial/advanceTutorial"

function step(condition: StepCondition): TutorialStep {
  return { condition, target: null, title: "", body: "", help: null, button: "" }
}

function factsOf(
  circuit: Circuit,
  options: { brightness?: number[]; switchToggled?: boolean } = {}
) {
  return {
    circuit,
    lampBrightness: options.brightness ?? [],
    switchToggled: options.switchToggled ?? false,
  }
}

const empty = createCircuit()
const withBattery = addComponent(createCircuit(), { type: "battery", x: 0, y: 0 })

describe("avance del tutorial", () => {
  it("los pasos de reconocimiento siempre se muestran", () => {
    const steps = [step({ type: "ack" }), step({ type: "ack" })]
    expect(advanceTutorial(0, steps, factsOf(empty))).toEqual({
      stepIndex: 1,
      completed: false,
    })
  })

  it("se detiene en la siguiente condición no cumplida", () => {
    const steps = [step({ type: "ack" }), step({ type: "count", component: "battery", min: 1 })]
    expect(advanceTutorial(0, steps, factsOf(empty))).toEqual({
      stepIndex: 1,
      completed: false,
    })
  })

  it("salta condiciones ya cumplidas hasta el siguiente paso de reconocimiento", () => {
    const steps = [
      step({ type: "ack" }),
      step({ type: "count", component: "battery", min: 1 }),
      step({ type: "ack" }),
    ]
    expect(advanceTutorial(0, steps, factsOf(withBattery))).toEqual({
      stepIndex: 2,
      completed: false,
    })
  })

  it("evalúa brillo y palanca para saltar pasos", () => {
    const steps = [
      step({ type: "ack" }),
      step({ type: "lampLit" }),
      step({ type: "switchToggled" }),
    ]
    expect(advanceTutorial(0, steps, factsOf(empty, { brightness: [0.8] }))).toEqual({
      stepIndex: 2,
      completed: false,
    })
    expect(
      advanceTutorial(0, steps, factsOf(empty, { brightness: [0.8], switchToggled: true }))
    ).toEqual({ stepIndex: 3, completed: true })
  })

  it("cierra al superar el último paso", () => {
    const steps = [step({ type: "ack" }), step({ type: "count", component: "battery", min: 1 })]
    expect(advanceTutorial(0, steps, factsOf(withBattery))).toEqual({
      stepIndex: 2,
      completed: true,
    })
  })
})
