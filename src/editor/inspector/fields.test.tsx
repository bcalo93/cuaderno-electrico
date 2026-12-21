import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { formatValue } from "@/domain/analysis/format"
import type { NumberField } from "@/domain/catalog/types"
import {
  BranchReadings,
  EditableLabel,
  LampStatusRow,
  MeterReading,
  NoteFieldRow,
  NumberFieldRow,
  SwitchFieldRow,
} from "@/editor/inspector/fields"

const voltage: NumberField = {
  kind: "number",
  key: "voltage",
  label: "Voltaje",
  unit: "V",
  min: 1,
  max: 24,
  step: 0.5,
  scale: "linear",
}

const resistance: NumberField = {
  kind: "number",
  key: "resistance",
  label: "Resistencia",
  unit: "Ω",
  min: 1,
  max: 1000,
  step: 1,
  scale: "log",
}

describe("NumberFieldRow", () => {
  it("emite el valor al instante usando coma decimal", async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<NumberFieldRow field={voltage} value={9} onCommit={onCommit} />)
    const input = screen.getByRole("textbox", { name: "Voltaje" })
    expect(input).toHaveValue("9")

    await user.clear(input)
    await user.type(input, "12,5")

    expect(onCommit).toHaveBeenLastCalledWith(12.5)
  })

  it("al perder foco restaura el valor si el texto no es numérico", async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<NumberFieldRow field={voltage} value={9} onCommit={onCommit} />)
    const input = screen.getByRole("textbox", { name: "Voltaje" })

    await user.clear(input)
    await user.tab()

    expect(input).toHaveValue("9")
    expect(onCommit).not.toHaveBeenCalled()
  })

  it("al perder foco recorta al rango y lo comunica", async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<NumberFieldRow field={voltage} value={9} onCommit={onCommit} />)
    const input = screen.getByRole("textbox", { name: "Voltaje" })

    await user.clear(input)
    await user.type(input, "100")
    await user.tab()

    expect(input).toHaveValue("24")
    expect(onCommit).toHaveBeenLastCalledWith(24)
  })

  it("sincroniza cambios externos cuando no se está editando", () => {
    const { rerender } = render(<NumberFieldRow field={voltage} value={9} onCommit={vi.fn()} />)
    const input = screen.getByRole("textbox", { name: "Voltaje" })
    rerender(<NumberFieldRow field={voltage} value={10.5} onCommit={vi.fn()} />)
    expect(input).toHaveValue("10,5")
  })

  it("no pisa el texto mientras el campo tiene foco", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<NumberFieldRow field={voltage} value={9} onCommit={vi.fn()} />)
    const input = screen.getByRole("textbox", { name: "Voltaje" })
    await user.click(input)
    await user.clear(input)
    await user.type(input, "3")

    rerender(<NumberFieldRow field={voltage} value={12} onCommit={vi.fn()} />)

    expect(input).toHaveValue("3")
  })

  it("maneja sliders lineal y logarítmico", () => {
    const onCommit = vi.fn()
    const { rerender } = render(<NumberFieldRow field={voltage} value={9} onCommit={onCommit} />)
    const linear = screen.getByRole("slider", { name: "Voltaje" })
    expect(linear).toHaveAttribute("min", "1")
    fireEvent.change(linear, { target: { value: "10.3" } })
    expect(onCommit).toHaveBeenLastCalledWith(10.5)

    rerender(<NumberFieldRow field={resistance} value={10} onCommit={onCommit} />)
    const logarithmic = screen.getByRole("slider", { name: "Resistencia" })
    expect(logarithmic).toHaveAttribute("max", "1000")
    fireEvent.change(logarithmic, { target: { value: "0" } })
    expect(onCommit).toHaveBeenLastCalledWith(1)
    fireEvent.change(logarithmic, { target: { value: "1000" } })
    expect(onCommit).toHaveBeenLastCalledWith(1000)
  })

  it("muestra la unidad junto al campo", () => {
    render(<NumberFieldRow field={resistance} value={10} onCommit={vi.fn()} />)
    expect(screen.getByText("Ω")).toBeInTheDocument()
  })
})

describe("EditableLabel", () => {
  it("emite cada cambio de texto", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<EditableLabel value="Pila" onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Etiqueta" })

    await user.type(input, "!")

    expect(onChange).toHaveBeenLastCalledWith("Pila!")
  })

  it("sincroniza el valor externo fuera de edición y no lo pisa durante el foco", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<EditableLabel value="Pila" onChange={vi.fn()} />)
    const input = screen.getByRole("textbox", { name: "Etiqueta" })
    rerender(<EditableLabel value="Fuente" onChange={vi.fn()} />)
    expect(input).toHaveValue("Fuente")

    await user.click(input)
    await user.type(input, " X")
    rerender(<EditableLabel value="Otra" onChange={vi.fn()} />)
    expect(input).toHaveValue("Fuente X")

    await user.tab()
    rerender(<EditableLabel value="Final" onChange={vi.fn()} />)
    expect(input).toHaveValue("Final")
  })
})

describe("filas presentacionales del inspector", () => {
  it("el interruptor alterna y muestra la acción disponible", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    const { rerender } = render(<SwitchFieldRow closed={false} onToggle={onToggle} />)
    await user.click(screen.getByRole("button", { name: "Cerrar" }))
    expect(onToggle).toHaveBeenCalledOnce()

    rerender(<SwitchFieldRow closed={true} onToggle={onToggle} />)
    expect(screen.getByRole("button", { name: "Abrir" })).toBeInTheDocument()
  })

  it("una nota muestra su texto", () => {
    render(<NoteFieldRow text="Una nota" />)
    expect(screen.getByText("Una nota")).toBeInTheDocument()
  })

  it("la lámpara distingue apagada, encendida y sobrecargada", () => {
    const { rerender } = render(<LampStatusRow lamp={undefined} />)
    expect(screen.getByText("Apagada")).toBeInTheDocument()
    rerender(<LampStatusRow lamp={{ brightness: 0, overdriven: false, burned: false }} />)
    expect(screen.getByText("Apagada")).toBeInTheDocument()
    rerender(<LampStatusRow lamp={{ brightness: 0.6, overdriven: false, burned: false }} />)
    expect(screen.getByText("Encendida")).toBeInTheDocument()
    rerender(<LampStatusRow lamp={{ brightness: 0.9, overdriven: true, burned: false }} />)
    expect(screen.getByText("Muy brillante")).toBeInTheDocument()
    rerender(<LampStatusRow lamp={{ brightness: 0, overdriven: false, burned: true }} />)
    expect(screen.getByText("Quemada")).toBeInTheDocument()
  })

  it("las lecturas de rama formatean corriente y voltaje", () => {
    render(<BranchReadings reading={{ componentId: "r1", current: -0, voltage: 4.5, power: 0 }} />)
    expect(screen.getByText(formatValue(0, "A"))).toBeInTheDocument()
    expect(screen.getByText(formatValue(4.5, "V"))).toBeInTheDocument()
  })

  it("los medidores muestran su unidad o un guion", () => {
    const { rerender } = render(<MeterReading meter={{ kind: "ammeter", value: -0 }} />)
    expect(screen.getByText(formatValue(0, "A"))).toBeInTheDocument()

    rerender(<MeterReading meter={{ kind: "voltmeter", value: 9 }} />)
    expect(screen.getByText(formatValue(9, "V"))).toBeInTheDocument()

    rerender(<MeterReading meter={{ kind: "ammeter", value: null }} />)
    expect(screen.getByText("—")).toBeInTheDocument()
  })
})
