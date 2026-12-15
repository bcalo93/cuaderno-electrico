import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

import { resetAppStore } from "@/test/store"

// jsdom no implementa SVGPathElement ni la medición de caminos. WireEdge mide
// el trazo para ubicar la flecha de movimiento reducido.
if (typeof globalThis.SVGPathElement === "undefined") {
  globalThis.SVGPathElement = SVGElement as unknown as typeof SVGPathElement
}
if (!("getTotalLength" in SVGElement.prototype)) {
  Object.assign(SVGElement.prototype, {
    getTotalLength: () => 0,
    getPointAtLength: () => ({ x: 0, y: 0 }),
  })
}

afterEach(() => {
  cleanup()
  resizeObserverMock.instances = []
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  resetAppStore()
})

/** ResizeObserver mínimo para componentes que miden su contenedor en jsdom. */
class ResizeObserverMock implements ResizeObserver {
  static instances: ResizeObserverMock[] = []
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    ResizeObserverMock.instances.push(this)
  }

  observe(target: Element): void {
    this.callback([{ target } as ResizeObserverEntry], this)
  }

  unobserve(): void {}
  disconnect(): void {}
}

export const resizeObserverMock = ResizeObserverMock

globalThis.ResizeObserver = ResizeObserverMock
