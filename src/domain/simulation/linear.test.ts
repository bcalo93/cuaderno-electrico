import { describe, expect, it } from "vitest"

import { SingularMatrixError, solveLinear } from "./linear"

describe("solveLinear", () => {
  it("la identidad 3×3 devuelve el vector", () => {
    const identity = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]
    expect(solveLinear(identity, [1, 2, 3])).toEqual([1, 2, 3])
  })

  it("resuelve 2x + y = 5 y x + 3y = 5", () => {
    const x = solveLinear(
      [
        [2, 1],
        [1, 3],
      ],
      [5, 5]
    )
    expect(x[0]).toBeCloseTo(2)
    expect(x[1]).toBeCloseTo(1)
  })

  it("una matriz singular lanza SingularMatrixError", () => {
    const singular = [
      [1, 2],
      [2, 4],
    ]
    expect(() => solveLinear(singular, [3, 6])).toThrow(SingularMatrixError)
  })

  it("resuelve un sistema que necesita pivoteo", () => {
    // El primer elemento es 0, pero la matriz es invertible: exige intercambiar filas.
    const x = solveLinear(
      [
        [0, 1],
        [1, 0],
      ],
      [2, 3]
    )
    expect(x[0]).toBeCloseTo(3)
    expect(x[1]).toBeCloseTo(2)
  })

  it("lanza si la matriz no es cuadrada o no coincide con el vector", () => {
    expect(() => solveLinear([[1, 2]], [1, 2])).toThrow("the matrix must be square")

    expect(() =>
      solveLinear(
        [
          [1, 0, 0],
          [0, 1, 0],
        ],
        [1, 2]
      )
    ).toThrow("the matrix must be square")

    expect(() =>
      solveLinear(
        [
          [1, 0],
          [0, 1, 0],
        ],
        [1, 2]
      )
    ).toThrow("the matrix must be square")
  })

  it("no muta los arreglos de entrada", () => {
    const a = [
      [2, 1],
      [1, 3],
    ]
    const z = [5, 5]
    const aCopy = a.map((row) => [...row])
    const zCopy = [...z]
    solveLinear(a, z)
    expect(a).toEqual(aCopy)
    expect(z).toEqual(zCopy)
  })
})
