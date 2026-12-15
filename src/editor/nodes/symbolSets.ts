import type { SymbolSet } from "@/store/appearance"

import { realisticSymbols } from "./realistic"
import { schematicSymbols } from "./symbols"

const SYMBOL_SETS = {
  schematic: schematicSymbols,
  realistic: realisticSymbols,
} satisfies Record<SymbolSet, typeof schematicSymbols>

export function symbolsOf(set: SymbolSet) {
  return SYMBOL_SETS[set]
}
