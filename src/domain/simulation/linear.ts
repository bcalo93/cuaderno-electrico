/** Un pivote con valor absoluto por debajo de este umbral hace singular la matriz. */
const PIVOT_EPSILON = 1e-10

/** Se lanza cuando el sistema no tiene solución única: un pivote queda cerca de cero. */
export class SingularMatrixError extends Error {
  constructor(message = "The matrix is singular") {
    super(message)
    this.name = "SingularMatrixError"
  }
}

/**
 * Resuelve `a * x = z` por eliminación de Gauss con pivoteo parcial,
 * sobre copias densas: los arreglos de entrada nunca se mutan.
 */
export function solveLinear(a: number[][], z: number[]): number[] {
  const n = z.length
  if (a.length !== n || a.some((row) => row.length !== n)) {
    throw new Error("solveLinear: the matrix must be square and match the vector length")
  }

  const m = a.map((row) => [...row])
  const b = [...z]

  for (let col = 0; col < n; col += 1) {
    // Pivoteo parcial: la fila del pivote es la de mayor valor absoluto en la columna.
    let pivotRow = col
    let pivotAbs = Math.abs(m[col]![col]!)
    for (let row = col + 1; row < n; row += 1) {
      const candidate = Math.abs(m[row]![col]!)
      if (candidate > pivotAbs) {
        pivotRow = row
        pivotAbs = candidate
      }
    }
    if (pivotAbs < PIVOT_EPSILON) {
      throw new SingularMatrixError(`Pivot at column ${col} is below ${PIVOT_EPSILON}`)
    }

    if (pivotRow !== col) {
      const heldRow = m[col]!
      m[col] = m[pivotRow]!
      m[pivotRow] = heldRow
      const heldValue = b[col]!
      b[col] = b[pivotRow]!
      b[pivotRow] = heldValue
    }

    const pivot = m[col]![col]!
    for (let row = col + 1; row < n; row += 1) {
      const factor = m[row]![col]! / pivot
      if (factor === 0) {
        continue
      }
      m[row]![col] = 0
      for (let k = col + 1; k < n; k += 1) {
        m[row]![k] = m[row]![k]! - factor * m[col]![k]!
      }
      b[row] = b[row]! - factor * b[col]!
    }
  }

  // Sustitución hacia atrás.
  const x = new Array<number>(n).fill(0)
  for (let row = n - 1; row >= 0; row -= 1) {
    let sum = b[row]!
    for (let k = row + 1; k < n; k += 1) {
      sum -= m[row]![k]! * x[k]!
    }
    x[row] = sum / m[row]![row]!
  }
  return x
}
