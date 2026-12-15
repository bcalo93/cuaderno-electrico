import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { LampSymbol } from "@/editor/nodes/symbols"

describe("LampSymbol", () => {
  it("muestra la advertencia cuando recibe más voltaje del nominal", () => {
    const { container } = render(
      <svg>
        <LampSymbol rotation={0} closed={false} brightness={0.5} overdriven={true} />
      </svg>
    )

    expect(container.querySelector("title")?.textContent).toBe("Recibe más voltaje del nominal")
  })
})
