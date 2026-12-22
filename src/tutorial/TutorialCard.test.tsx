import { act, fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { TUTORIAL_CLOSING, TUTORIAL_STEPS } from "@/content/tutorial"
import { useCircuitStore } from "@/store/circuitStore"
import { TutorialCard } from "@/tutorial/TutorialCard"
import { litLampCircuit } from "@/test/fixtures"
import { installCircuit, resetAppStore } from "@/test/store"

function activeAt(
  stepIndex: number,
  overrides: Partial<ReturnType<typeof useCircuitStore.getState>["tutorial"]> = {}
) {
  resetAppStore({
    tutorial: {
      active: true,
      stepIndex,
      completed: false,
      switchToggled: false,
      ...overrides,
    },
  })
}

describe("TutorialCard", () => {
  it("no se muestra si el tutorial está inactivo", () => {
    resetAppStore()
    const { container } = render(<TutorialCard />)
    expect(container).toBeEmptyDOMElement()
  })

  it("muestra el paso, el contador y avanza con un paso de reconocimiento", () => {
    activeAt(0)
    render(<TutorialCard />)

    expect(screen.getByRole("heading", { name: TUTORIAL_STEPS[0]?.title })).toBeInTheDocument()
    expect(screen.getByText(`1 de ${TUTORIAL_STEPS.length}`)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: TUTORIAL_STEPS[0]?.button }))
    expect(useCircuitStore.getState().tutorial.stepIndex).toBe(1)
  })

  it("cierra con «Ahora no»", () => {
    activeAt(0)
    render(<TutorialCard />)
    fireEvent.click(screen.getByRole("button", { name: "Ahora no" }))
    expect(useCircuitStore.getState().tutorial.active).toBe(false)
  })

  it("muestra la ayuda después de 40 segundos sin cumplir la condición", () => {
    vi.useFakeTimers()
    activeAt(1)
    render(<TutorialCard />)
    const step = TUTORIAL_STEPS[1]
    if (step === undefined || step.help === null) {
      throw new Error("el paso de prueba debe tener ayuda")
    }

    expect(screen.getByText("Te espero")).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(39_999)
    })
    expect(screen.queryByText(step.help)).not.toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.getByText(step.help)).toBeInTheDocument()
  })

  it("reinicia el contador de ayuda al cambiar de paso", () => {
    vi.useFakeTimers()
    activeAt(1)
    render(<TutorialCard />)
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    act(() => {
      useCircuitStore.getState().setTutorial({ stepIndex: 2 })
    })
    act(() => {
      vi.advanceTimersByTime(39_000)
    })
    expect(screen.getByText("Te espero")).toBeInTheDocument()
  })

  it("se salta pasos ya cumplidos y se detiene en el siguiente pendiente", () => {
    activeAt(0)
    render(<TutorialCard />)
    fireEvent.click(screen.getByRole("button", { name: TUTORIAL_STEPS[0]?.button }))
    act(() => {
      useCircuitStore.setState({ circuit: litLampCircuit() })
    })
    fireEvent.click(screen.getByRole("button", { name: TUTORIAL_STEPS[1]?.button }))
    expect(useCircuitStore.getState().tutorial.stepIndex).toBe(4)
  })

  it("completa el tutorial y ofrece los ejemplos", () => {
    installCircuit(litLampCircuit(), {
      tutorial: { active: true, stepIndex: 6, completed: false, switchToggled: true },
    })
    const onShowExamples = vi.fn()
    render(<TutorialCard onShowExamples={onShowExamples} />)

    fireEvent.click(screen.getByRole("button", { name: TUTORIAL_STEPS[6]?.button }))

    expect(useCircuitStore.getState().tutorial).toMatchObject({
      stepIndex: TUTORIAL_STEPS.length,
      completed: true,
    })
    expect(screen.getByRole("heading", { name: TUTORIAL_CLOSING.title })).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: TUTORIAL_CLOSING.button }))
    expect(onShowExamples).toHaveBeenCalledOnce()
    expect(useCircuitStore.getState().tutorial.active).toBe(false)
  })

  it("completa el tutorial aunque no se pase el callback de ejemplos", () => {
    installCircuit(litLampCircuit(), {
      tutorial: { active: true, stepIndex: 6, completed: false, switchToggled: true },
    })
    render(<TutorialCard />)
    fireEvent.click(screen.getByRole("button", { name: TUTORIAL_STEPS[6]?.button }))
    fireEvent.click(screen.getByRole("button", { name: TUTORIAL_CLOSING.button }))
    expect(useCircuitStore.getState().tutorial.active).toBe(false)
  })

  it("marca el objetivo con el anillo y lo limpia al desmontar o cambiar de objetivo", () => {
    const target = document.createElement("div")
    target.dataset.tour = "palette-battery"
    document.body.appendChild(target)
    activeAt(1)

    const { unmount } = render(<TutorialCard />)
    expect(target).toHaveClass("tour-ring")

    act(() => {
      useCircuitStore.getState().setTutorial({ stepIndex: 2 })
    })
    expect(target).not.toHaveClass("tour-ring")

    const canvas = document.createElement("div")
    canvas.dataset.tour = "canvas"
    document.body.appendChild(canvas)
    act(() => {
      useCircuitStore.getState().setTutorial({ stepIndex: 3 })
    })
    expect(canvas).toHaveClass("tour-ring")
    unmount()
    expect(canvas).not.toHaveClass("tour-ring")
    target.remove()
    canvas.remove()
  })

  it("ignora objetivos que no existen en el DOM", () => {
    activeAt(1)
    const { container } = render(<TutorialCard />)
    expect(container.querySelector(".tour-ring")).toBeNull()
  })

  it("no marca nada cuando no hay objetivo", () => {
    activeAt(0)
    render(<TutorialCard />)
    expect(document.querySelector(".tour-ring")).toBeNull()
  })

  it("usa el cuerpo del modelo de corriente activo cuando el paso habla del sentido", () => {
    const step = TUTORIAL_STEPS[4]
    const realBody = step?.bodyByModel?.real
    if (step === undefined || realBody === undefined) {
      throw new Error("el paso de la lámpara debe describir el modelo real")
    }

    activeAt(4)
    const { unmount } = render(<TutorialCard />)
    expect(screen.getByText(step.body)).toBeInTheDocument()

    unmount()
    resetAppStore({
      tutorial: { active: true, stepIndex: 4, completed: false, switchToggled: false },
      currentConvention: "real",
    })
    render(<TutorialCard />)
    expect(screen.getByText(realBody)).toBeInTheDocument()
    expect(screen.queryByText(step.body)).not.toBeInTheDocument()
  })
})
