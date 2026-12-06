import type { Circuit } from "./types"

let seq = 0

export function nextId(prefix: string): string {
  seq += 1
  return `${prefix}_${seq}`
}

export function resetIds(): void {
  seq = 0
}

export function seedIds(circuit: Circuit): void {
  const ids = [
    ...circuit.components.map((component) => component.id),
    ...circuit.wires.map((wire) => wire.id),
  ]
  for (const id of ids) {
    const match = /_(\d+)$/.exec(id)
    const suffix = match?.[1]
    if (suffix !== undefined) {
      const n = Number(suffix)
      if (n > seq) {
        seq = n
      }
    }
  }
}
