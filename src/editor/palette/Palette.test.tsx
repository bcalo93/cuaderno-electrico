import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { catalog, getSpec } from "@/domain/catalog"
import type { ComponentType } from "@/domain/model/types"
import { PALETTE_DRAG_TYPE, Palette } from "@/editor/palette/Palette"
import { useCircuitStore } from "@/store/circuitStore"
import { resetAppStore } from "@/test/store"

describe("Palette", () => {
  it("agrega cada tipo al hacer clic con su nombre accesible", async () => {
    const user = userEvent.setup()
    resetAppStore()
    const onAdd = vi.fn()
    render(<Palette onAdd={onAdd} />)

    const types: ComponentType[] = [
      "battery",
      "resistor",
      "lamp",
      "switch",
      "ammeter",
      "voltmeter",
      "junction",
    ]
    expect([...Object.keys(catalog)].sort()).toEqual([...types].sort())
    for (const type of types) {
      await user.click(screen.getByRole("button", { name: getSpec(type).label }))
    }

    for (const type of types) {
      expect(onAdd).toHaveBeenCalledWith(type)
    }
  })

  it("cambia entre ilustración esquemática y real", async () => {
    const user = userEvent.setup()
    resetAppStore()
    render(<Palette onAdd={vi.fn()} />)

    const schematic = screen.getByRole("button", { name: "Esquema" })
    const realistic = screen.getByRole("button", { name: "Real" })
    expect(schematic).toHaveAttribute("aria-pressed", "true")
    expect(realistic).toHaveAttribute("aria-pressed", "false")

    await user.click(realistic)
    expect(useCircuitStore.getState().symbolSet).toBe("realistic")
    expect(realistic).toHaveAttribute("aria-pressed", "true")

    await user.click(schematic)
    expect(useCircuitStore.getState().symbolSet).toBe("schematic")
  })

  it("cambia el sentido de la corriente y explica el modelo activo", async () => {
    const user = userEvent.setup()
    resetAppStore()
    render(<Palette onAdd={vi.fn()} />)

    const conventional = screen.getByRole("button", { name: "Corriente convencional" })
    const real = screen.getByRole("button", { name: "Corriente real" })
    expect(conventional).toHaveAttribute("aria-pressed", "true")
    expect(real).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByText("La corriente sale del borne positivo de la pila.")).toBeInTheDocument()

    await user.click(real)
    expect(useCircuitStore.getState().currentConvention).toBe("real")
    expect(real).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByText("Los electrones salen del borne negativo de la pila.")
    ).toBeInTheDocument()
    expect(
      screen.queryByText("La corriente sale del borne positivo de la pila.")
    ).not.toBeInTheDocument()

    await user.click(conventional)
    expect(useCircuitStore.getState().currentConvention).toBe("conventional")
  })

  it("inicia el arrastre con el tipo y una miniatura temporal", () => {
    vi.useFakeTimers()
    resetAppStore()
    render(<Palette onAdd={vi.fn()} />)
    const setData = vi.fn()
    const setDragImage = vi.fn()
    const dataTransfer = {
      setData,
      setDragImage,
      effectAllowed: "",
    }

    fireEvent.dragStart(screen.getByRole("button", { name: getSpec("battery").label }), {
      dataTransfer,
    })

    expect(setData).toHaveBeenCalledWith(PALETTE_DRAG_TYPE, "battery")
    expect(dataTransfer.effectAllowed).toBe("copy")
    expect(setDragImage).toHaveBeenCalledOnce()
    expect(document.body.querySelector('span[style*="-9999px"]')).not.toBeNull()

    vi.runAllTimers()
    expect(document.body.querySelector('span[style*="-9999px"]')).toBeNull()
  })

  it("no prepara imagen si el elemento encontrado no es HTML", () => {
    resetAppStore()
    render(<Palette onAdd={vi.fn()} />)
    const button = screen.getByRole("button", { name: getSpec("battery").label })
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    vi.spyOn(button, "querySelector").mockReturnValue(svg)
    const setDragImage = vi.fn()

    fireEvent.dragStart(button, {
      dataTransfer: { setData: vi.fn(), setDragImage, effectAllowed: "" },
    })

    expect(setDragImage).not.toHaveBeenCalled()
  })

  it("no prepara imagen si la copia del símbolo no es HTML", () => {
    resetAppStore()
    render(<Palette onAdd={vi.fn()} />)
    const button = screen.getByRole("button", { name: getSpec("battery").label })
    const glyph = button.querySelector("[data-drag-ghost]")
    if (!(glyph instanceof HTMLElement)) {
      throw new Error("falta el símbolo de arrastre")
    }
    vi.spyOn(glyph, "cloneNode").mockReturnValue(
      document.createElementNS("http://www.w3.org/2000/svg", "svg")
    )
    const setDragImage = vi.fn()

    fireEvent.dragStart(button, {
      dataTransfer: { setData: vi.fn(), setDragImage, effectAllowed: "" },
    })

    expect(setDragImage).not.toHaveBeenCalled()
    expect(document.body.querySelector('svg[style*="-9999px"]')).toBeNull()
  })
})
