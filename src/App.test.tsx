import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import App from "@/App"

vi.mock("@/ui/AppShell", () => ({
  AppShell: () => <div data-testid="app-shell" />,
}))

describe("App", () => {
  it("monta el cascarón de la aplicación", () => {
    render(<App />)

    expect(screen.getByTestId("app-shell")).toBeInTheDocument()
  })
})
