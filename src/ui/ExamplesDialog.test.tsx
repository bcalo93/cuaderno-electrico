import { createEvent, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { EXAMPLES } from "@/content/examples"
import { useCircuitStore } from "@/store/circuitStore"
import { ExamplesDialog } from "@/ui/ExamplesDialog"
import { installCircuit } from "@/test/store"
import { litLampCircuit } from "@/test/fixtures"

describe("ExamplesDialog", () => {
  it("no renderiza nada cerrado", () => {
    const { container } = render(<ExamplesDialog open={false} onClose={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("abre con foco en el panel y lista todos los ejemplos", () => {
    render(<ExamplesDialog open={true} onClose={vi.fn()} />)
    const dialog = screen.getByRole("dialog", { name: "Ejemplos" })
    expect(dialog).toHaveFocus()
    expect(screen.getAllByRole("button", { name: "Abrir" })).toHaveLength(EXAMPLES.length)
  })

  it("carga un ejemplo directamente si el cuaderno está vacío y siembra los ids", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<ExamplesDialog open={true} onClose={onClose} />)

    await user.click(screen.getAllByRole("button", { name: "Abrir" })[0]!)

    expect(useCircuitStore.getState().circuit.components.length).toBeGreaterThan(0)
    expect(onClose).toHaveBeenCalledOnce()
    useCircuitStore.getState().addComponent({ type: "resistor", x: 0, y: 0 })
    const ids = useCircuitStore.getState().circuit.components.map((component) => component.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("pide confirmación antes de reemplazar y permite cancelar", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    installCircuit(litLampCircuit())
    render(<ExamplesDialog open={true} onClose={onClose} />)
    const initial = useCircuitStore.getState().circuit

    await user.click(screen.getAllByRole("button", { name: "Abrir" })[0]!)

    expect(screen.getByText("Esto reemplaza lo que está en el cuaderno.")).toBeInTheDocument()
    expect(useCircuitStore.getState().circuit).toBe(initial)
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus()

    await user.click(screen.getByRole("button", { name: "Cancelar" }))
    expect(screen.getByRole("dialog")).toHaveFocus()
    expect(onClose).not.toHaveBeenCalled()
  })

  it("reemplaza el circuito solo al confirmar", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    installCircuit(litLampCircuit())
    render(<ExamplesDialog open={true} onClose={onClose} />)

    await user.click(screen.getAllByRole("button", { name: "Abrir" })[0]!)
    await user.click(screen.getByRole("button", { name: "Reemplazar" }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(useCircuitStore.getState().circuit.components.length).toBeGreaterThan(0)
  })

  it("cierra con Escape y con el botón Cerrar", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const { rerender } = render(<ExamplesDialog open={true} onClose={onClose} />)

    fireEvent.keyDown(window, { key: "Escape" })
    expect(onClose).toHaveBeenCalledOnce()

    await user.click(screen.getByRole("button", { name: "Cerrar" }))
    expect(onClose).toHaveBeenCalledTimes(2)

    rerender(<ExamplesDialog open={true} onClose={onClose} />)
    fireEvent.keyDown(window, { key: "a" })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it("atrapa el foco y lo devuelve al botón que abrió el diálogo", () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <>
        <button type="button">Origen</button>
        <ExamplesDialog open={false} onClose={onClose} />
      </>
    )
    const origin = screen.getByRole("button", { name: "Origen" })
    origin.focus()
    rerender(
      <>
        <button type="button">Origen</button>
        <ExamplesDialog open={true} onClose={onClose} />
      </>
    )
    const dialog = screen.getByRole("dialog")
    expect(dialog).toHaveFocus()
    const closeButton = screen.getByRole("button", { name: "Cerrar" })
    const buttons = screen.getAllByRole("button", { name: "Abrir" })
    const firstOpen = buttons[0]
    const lastOpen = buttons[buttons.length - 1]
    if (firstOpen === undefined || lastOpen === undefined) {
      throw new Error("faltan botones de ejemplo")
    }

    closeButton.focus()
    const back = createEvent.keyDown(window, { key: "Tab", shiftKey: true })
    fireEvent(window, back)
    expect(back.defaultPrevented).toBe(true)
    expect(lastOpen).toHaveFocus()

    const forward = createEvent.keyDown(window, { key: "Tab" })
    fireEvent(window, forward)
    expect(forward.defaultPrevented).toBe(true)
    expect(closeButton).toHaveFocus()

    firstOpen.focus()
    const middle = createEvent.keyDown(window, { key: "Tab" })
    fireEvent(window, middle)
    expect(middle.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(firstOpen)

    rerender(
      <>
        <button type="button">Origen</button>
        <ExamplesDialog open={false} onClose={onClose} />
      </>
    )
    expect(origin).toHaveFocus()
  })

  it("enfoca el panel si no hay controles disponibles al tabular", () => {
    render(<ExamplesDialog open={true} onClose={vi.fn()} />)
    const dialog = screen.getByRole("dialog")
    vi.spyOn(dialog, "querySelectorAll").mockReturnValue(
      document.createDocumentFragment().querySelectorAll<HTMLElement>("button")
    )
    const tab = createEvent.keyDown(window, { key: "Tab" })

    fireEvent(window, tab)

    expect(tab.defaultPrevented).toBe(true)
    expect(dialog).toHaveFocus()
  })

  it("abre y cierra sin restaurar el foco si no había un elemento HTML previo", () => {
    const activeElement = vi.spyOn(document, "activeElement", "get").mockReturnValue(null)
    const onClose = vi.fn()
    const { rerender } = render(<ExamplesDialog open={true} onClose={onClose} />)

    expect(screen.getByRole("dialog", { name: "Ejemplos" })).toBeInTheDocument()
    rerender(<ExamplesDialog open={false} onClose={onClose} />)

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    activeElement.mockRestore()
  })
})
