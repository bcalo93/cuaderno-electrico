import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { LampSymbol } from "@/editor/nodes/symbols"

describe("LampSymbol", () => {
  it("muestra la grieta cuando la lámpara se quema", () => {
    const { container } = render(
      <svg>
        <LampSymbol rotation={0} closed={false} brightness={0.5} burned={true} />
      </svg>
    )

    expect(container.querySelector("feGaussianBlur")).toBeNull()
    expect(container.querySelector("title")?.textContent).toBe("Lámpara quemada")
    expect(container.querySelector('circle[stroke="var(--danger)"]')).not.toBeNull()
    expect(container.querySelector('path[stroke="var(--danger)"]')).not.toBeNull()
  })
})
