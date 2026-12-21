import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { AppShell } from "@/ui/AppShell"
import { useCircuitStore } from "@/store/circuitStore"
import { STORAGE_KEY } from "@/store/persistence"
import { litLampCircuit, singleBatteryCircuit } from "@/test/fixtures"
import { installCircuit, resetAppStore } from "@/test/store"

const canvasMock = vi.hoisted(() => ({ addAtViewCenter: vi.fn() }))

vi.mock("@/editor/CircuitCanvas", async () => {
  const React = await import("react")
  return {
    CircuitCanvas: function MockCanvas({
      ref,
    }: {
      ref?: import("react").Ref<{ addAtViewCenter: (type: string) => void }>
    }) {
      React.useImperativeHandle(ref, () => ({ addAtViewCenter: canvasMock.addAtViewCenter }))
      return React.createElement("div", { "data-testid": "canvas" })
    },
  }
})

vi.mock("@/editor/palette/Palette", async () => {
  const React = await import("react")
  return {
    Palette: function MockPalette({ onAdd }: { onAdd: (type: string) => void }) {
      return React.createElement(
        "button",
        { type: "button", onClick: () => onAdd("battery") },
        "Agregar desde paleta"
      )
    },
  }
})

vi.mock("@/editor/toolbar/Toolbar", async () => {
  const React = await import("react")
  return {
    Toolbar: function MockToolbar() {
      return React.createElement("div", { "data-testid": "toolbar" })
    },
  }
})

vi.mock("@/tutorial/TutorialCard", async () => {
  const React = await import("react")
  return {
    TutorialCard: function MockTutorialCard({ onShowExamples }: { onShowExamples?: () => void }) {
      return React.createElement(
        "button",
        { type: "button", onClick: () => onShowExamples?.() },
        "Ejemplos del tutorial"
      )
    },
  }
})

beforeEach(() => {
  localStorage.clear()
  canvasMock.addAtViewCenter.mockReset()
})

describe("AppShell", () => {
  it("conecta la paleta con el lienzo y muestra los paneles", () => {
    resetAppStore()
    render(<AppShell />)
    expect(screen.getByRole("heading", { name: "Cuaderno eléctrico" })).toBeInTheDocument()
    expect(screen.getByText("© 2026 Brahian Emmanuel Calo Suhr")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Licencias" })).toHaveAttribute(
      "href",
      "/licenses.html"
    )
    fireEvent.click(screen.getByRole("button", { name: "Agregar desde paleta" }))
    expect(canvasMock.addAtViewCenter).toHaveBeenCalledWith("battery")
    expect(screen.getByTestId("toolbar")).toBeInTheDocument()
  })

  it("abre y cierra el panel de detalles en pantallas medianas", async () => {
    const user = userEvent.setup()
    resetAppStore()
    render(<AppShell />)
    const detailsButton = screen.getByRole("button", { name: "Detalles" })
    expect(detailsButton).toHaveAttribute("aria-expanded", "false")

    await user.click(detailsButton)
    expect(detailsButton).toHaveAttribute("aria-expanded", "true")
    const aside = screen.getByRole("complementary", { name: "Detalles" })
    expect(
      within(aside).getByText("Selecciona un elemento para ver sus datos.")
    ).toBeInTheDocument()

    await user.click(within(aside).getByRole("button", { name: "Cerrar" }))
    expect(screen.queryByRole("complementary", { name: "Detalles" })).not.toBeInTheDocument()
  })

  it("muestra la hoja inferior al seleccionar, se descarta y reaparece al cambiar la selección", async () => {
    const user = userEvent.setup()
    const circuit = litLampCircuit()
    installCircuit(circuit)
    render(<AppShell />)
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument()

    act(() => {
      useCircuitStore.getState().select({ kind: "component", id: "battery_1" })
    })
    const closeSheet = screen.getByRole("button", { name: "Cerrar" })
    const sheet = closeSheet.parentElement
    if (sheet === null) {
      throw new Error("falta la hoja")
    }
    expect(within(sheet).getByText("Pila")).toBeInTheDocument()
    await user.click(closeSheet)
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument()

    const wireId = circuit.wires[0]?.id
    if (wireId === undefined) {
      throw new Error("falta el cable")
    }
    act(() => {
      useCircuitStore.getState().select({ kind: "wire", id: wireId })
    })
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument()
    expect(screen.getAllByRole("heading", { name: "Cable" })).not.toHaveLength(0)
  })

  it("reanuda o reinicia el tutorial desde la barra superior", async () => {
    const user = userEvent.setup()
    resetAppStore()
    const { rerender } = render(<AppShell />)
    await user.click(screen.getByRole("button", { name: "Tutorial" }))
    expect(useCircuitStore.getState().tutorial).toMatchObject({ active: true, stepIndex: 0 })

    installCircuit(singleBatteryCircuit(), {
      tutorial: { active: false, stepIndex: 3, completed: true, switchToggled: true },
    })
    rerender(<AppShell />)
    await user.click(screen.getByRole("button", { name: "Ver tutorial" }))
    expect(useCircuitStore.getState().tutorial).toEqual({
      active: true,
      stepIndex: 0,
      completed: false,
      switchToggled: false,
    })
  })

  it("abre ejemplos desde la barra y desde el cierre del tutorial", async () => {
    const user = userEvent.setup()
    resetAppStore()
    render(<AppShell />)

    await user.click(screen.getByRole("button", { name: "Ejemplos" }))
    expect(screen.getByRole("dialog", { name: "Ejemplos" })).toBeInTheDocument()
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cerrar" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Ejemplos del tutorial" }))
    expect(screen.getByRole("dialog", { name: "Ejemplos" })).toBeInTheDocument()
  })

  it("aplica atajos globales sin interceptar la escritura en campos", () => {
    installCircuit(singleBatteryCircuit(), {
      selection: { kind: "component", id: "battery_1" },
      past: [singleBatteryCircuit()],
    })
    render(<AppShell />)

    const labelInputs = screen.getAllByRole("textbox", { name: "Etiqueta" })
    const labelInput = labelInputs[0]
    if (labelInput === undefined) {
      throw new Error("falta el campo de etiqueta")
    }
    const typingDelete = createEvent.keyDown(labelInput, { key: "Backspace" })
    fireEvent(labelInput, typingDelete)
    expect(typingDelete.defaultPrevented).toBe(false)
    expect(useCircuitStore.getState().circuit.components).toHaveLength(1)

    const rotate = createEvent.keyDown(window, { key: "r" })
    fireEvent(window, rotate)
    expect(rotate.defaultPrevented).toBe(true)
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(90)

    const undo = createEvent.keyDown(window, { key: "z", ctrlKey: true })
    fireEvent(window, undo)
    expect(undo.defaultPrevented).toBe(true)
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(0)

    fireEvent.keyDown(window, { key: "z", ctrlKey: true, shiftKey: true })
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(90)

    fireEvent.keyDown(window, { key: "z", ctrlKey: true })
    fireEvent.keyDown(window, { key: "y", ctrlKey: true })
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(90)

    const reload = createEvent.keyDown(window, { key: "r", ctrlKey: true })
    fireEvent(window, reload)
    expect(reload.defaultPrevented).toBe(false)

    fireEvent.keyDown(window, { key: "Delete" })
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0)
  })

  it("ignora atajos que no corresponden", () => {
    resetAppStore()
    render(<AppShell />)
    const unused = createEvent.keyDown(window, { key: "x" })
    fireEvent(window, unused)
    expect(unused.defaultPrevented).toBe(false)
  })

  it("no intercepta atajos si el foco está en contenido editable", () => {
    installCircuit(singleBatteryCircuit(), {
      selection: { kind: "component", id: "battery_1" },
    })
    render(<AppShell />)
    const editable = document.createElement("div")
    editable.contentEditable = "true"
    Object.defineProperty(editable, "isContentEditable", { configurable: true, value: true })
    document.body.appendChild(editable)

    const rotate = createEvent.keyDown(editable, { key: "r" })
    fireEvent(editable, rotate)

    expect(rotate.defaultPrevented).toBe(false)
    expect(useCircuitStore.getState().circuit.components[0]?.rotation).toBe(0)
    editable.remove()
  })

  it("guarda con debounce tras una edición y deja de guardar al desmontar", () => {
    vi.useFakeTimers()
    resetAppStore()
    const { unmount } = render(<AppShell />)

    act(() => {
      useCircuitStore.getState().addComponent({ type: "battery", x: 0, y: 0 })
    })
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(localStorage.getItem(STORAGE_KEY)).toContain("battery")

    unmount()
    localStorage.clear()
    act(() => {
      useCircuitStore.getState().addComponent({ type: "resistor", x: 160, y: 0 })
    })
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
