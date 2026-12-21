import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import {
  RealisticAmmeterSymbol,
  RealisticBatterySymbol,
  RealisticLampSymbol,
  RealisticSwitchSymbol,
  RealisticVoltmeterSymbol,
} from "@/editor/nodes/realistic"
import type { SymbolProps } from "@/editor/nodes/symbols"

const symbolProps: SymbolProps = {
  rotation: 0,
  closed: false,
  brightness: 0,
  burned: false,
}

describe("símbolos realistas", () => {
  it("muestra la lámpara apagada o encendida y la grieta de una lámpara quemada", () => {
    const { container, rerender } = render(<RealisticLampSymbol {...symbolProps} />)

    expect(container.querySelector("feGaussianBlur")).toBeNull()
    expect(container.querySelector("title")).toBeNull()

    rerender(<RealisticLampSymbol {...symbolProps} brightness={0.5} />)

    expect(container.querySelector("feGaussianBlur")).not.toBeNull()

    rerender(<RealisticLampSymbol {...symbolProps} burned={true} />)
    expect(container.querySelector("feGaussianBlur")).toBeNull()
    expect(container.querySelector("title")?.textContent).toBe("Lámpara quemada")
    expect(container.querySelector('path[stroke="var(--danger)"]')).not.toBeNull()
  })

  it("dibuja el interruptor cerrado y abierto", () => {
    const { container, rerender } = render(<RealisticSwitchSymbol {...symbolProps} closed={true} />)

    expect(container.querySelector('line[x1="44"][x2="80"]')).not.toBeNull()

    rerender(<RealisticSwitchSymbol {...symbolProps} closed={false} />)

    expect(container.querySelector('line[x1="44"][x2="68"]')).not.toBeNull()
  })

  it("recorta a cero un nivel de batería que no es finito", () => {
    const { container } = render(
      <RealisticBatterySymbol {...symbolProps} batteryLevel={Number.NaN} />
    )

    expect(container.querySelector('rect[x="49"][y="31"]')).toHaveAttribute("width", "0")
  })

  it("ubica la aguja con lecturas nulas, ausentes y fuera de escala", () => {
    const { container, rerender } = render(
      <RealisticAmmeterSymbol {...symbolProps} meterReading={null} />
    )
    const zeroTip = container.querySelector('line[x1="60"][y1="36"]')?.getAttribute("x2")

    rerender(<RealisticAmmeterSymbol {...symbolProps} />)
    expect(container.querySelector('[data-symbol="ammeter"]')).not.toBeNull()

    rerender(<RealisticAmmeterSymbol {...symbolProps} meterReading={1} />)
    const measuredTip = container.querySelector('line[x1="60"][y1="36"]')?.getAttribute("x2")
    expect(measuredTip).not.toBe(zeroTip)

    rerender(<RealisticAmmeterSymbol {...symbolProps} meterReading={5} />)
    const overScaleTip = container.querySelector('line[x1="60"][y1="36"]')?.getAttribute("x2")
    rerender(<RealisticAmmeterSymbol {...symbolProps} meterReading={2} />)
    const fullScaleTip = container.querySelector('line[x1="60"][y1="36"]')?.getAttribute("x2")
    expect(overScaleTip).toBe(fullScaleTip)

    rerender(<RealisticVoltmeterSymbol {...symbolProps} meterReading={12} />)
    expect(container.querySelector('[data-symbol="voltmeter"]')).not.toBeNull()
  })
})
