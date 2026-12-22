import { useEffect, useId, useRef, useState } from "react"
import type { ChangeEvent } from "react"

import { formatValue } from "@/domain/analysis/format"
import type { NumberField } from "@/domain/catalog/types"
import type { BranchReading, SimulationResult } from "@/domain/simulation/simulate"
import {
  clampToField,
  displayValue,
  formatNumberText,
  LOG_SLIDER_STEPS,
  parseNumberText,
  sliderPositionOf,
  sliderValue,
} from "@/editor/inspector/numberField"

type LampInfo = SimulationResult["lamps"][string]
type MeterInfo = SimulationResult["meters"][string]

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

// The lamp-status field does not reimplement the brightness formula; the view
// only translates it into text. 0.05 is the same threshold architecture
// section 13 uses to define a lit lamp (`lampLit`).
const LIT_THRESHOLD = 0.05

interface NumberFieldRowProps {
  field: NumberField
  value: number
  onCommit: (value: number) => void
}

/**
 * Slider and number input from design section 9. Send typed values to the
 * store immediately (the domain clamps them), and clamp the text to the field
 * range on blur.
 */
export function NumberFieldRow({ field, value, onCommit }: NumberFieldRowProps) {
  const inputId = useId()
  const [text, setText] = useState(() => formatNumberText(value))
  const editingRef = useRef(false)

  // The store value takes precedence, except while the input is being edited.
  useEffect(() => {
    if (!editingRef.current) {
      setText(formatNumberText(value))
    }
  }, [value])

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>): void => {
    editingRef.current = true
    setText(event.target.value)
    const parsed = parseNumberText(event.target.value)
    if (parsed !== null) {
      onCommit(parsed)
    }
  }

  const handleBlur = (): void => {
    editingRef.current = false
    const parsed = parseNumberText(text)
    if (parsed === null) {
      setText(formatNumberText(value))
      return
    }
    const clipped = clampToField(field, parsed)
    setText(formatNumberText(clipped))
    onCommit(clipped)
  }

  const handleSlider = (event: ChangeEvent<HTMLInputElement>): void => {
    onCommit(sliderValue(field, Number(event.target.value)))
  }

  const sliderProps =
    field.scale === "log"
      ? { min: 0, max: LOG_SLIDER_STEPS, step: 1, value: sliderPositionOf(field, value) }
      : { min: field.min, max: field.max, step: field.step, value }

  return (
    <div className="mt-4">
      <label htmlFor={inputId} className="block font-semibold">
        {field.label}
      </label>
      <input
        type="range"
        aria-label={field.label}
        onChange={handleSlider}
        className={`mt-2 w-full accent-[var(--accent)] ${focusRing}`}
        {...sliderProps}
      />
      <div className="mt-2 flex items-center gap-2">
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          value={text}
          onChange={handleTextChange}
          onFocus={() => {
            editingRef.current = true
          }}
          onBlur={handleBlur}
          className={`w-28 rounded-lg border border-[var(--line-strong)] bg-[var(--sheet)] px-2 py-1.5 font-mono ${focusRing}`}
        />
        <span className="text-sm text-[var(--ink-soft)]">{field.unit}</span>
      </div>
    </div>
  )
}

interface SwitchFieldRowProps {
  closed: boolean
  onToggle: () => void
}

/** Wide switch button: «Abrir» or «Cerrar», depending on the current state. */
export function SwitchFieldRow({ closed, onToggle }: SwitchFieldRowProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`mt-4 min-h-11 w-full rounded-lg bg-[var(--accent)] px-3 font-semibold text-[var(--accent-ink)] hover:opacity-90 ${focusRing}`}
    >
      {closed ? "Abrir" : "Cerrar"}
    </button>
  )
}

export function NoteFieldRow({ text }: { text: string }) {
  return <p className="mt-4 text-sm text-[var(--ink-soft)]">{text}</p>
}

/** Lamp status line: the view supplies the text based on brightness. */
export function LampStatusRow({ lamp }: { lamp: LampInfo | undefined }) {
  if (lamp?.burned) {
    return <p className="mt-4">Quemada</p>
  }
  if (lamp === undefined || lamp.brightness <= LIT_THRESHOLD) {
    return <p className="mt-4">Apagada</p>
  }
  return <p className="mt-4">{lamp.overdriven ? "Muy brillante" : "Encendida"}</p>
}

/** Selected branch reading: Nunito label and monospaced value. */
export function BranchReadings({ reading }: { reading: BranchReading }) {
  return (
    <dl className="mt-4 space-y-1">
      <div className="flex items-baseline justify-between gap-3">
        <dt>Corriente</dt>
        <dd className="font-mono">{formatValue(displayValue(reading.current), "A")}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt>Voltaje</dt>
        <dd className="font-mono">{formatValue(displayValue(reading.voltage), "V")}</dd>
      </div>
    </dl>
  )
}

/** Meter reading, large and monospaced. */
export function MeterReading({ meter }: { meter: MeterInfo }) {
  const value = meter.value === null ? null : displayValue(meter.value)
  return (
    <p className="mt-4 font-mono text-2xl">
      {formatValue(value, meter.kind === "ammeter" ? "A" : "V")}
    </p>
  )
}

interface EditableLabelProps {
  value: string
  onChange: (label: string) => void
}

/** Inspector title: input with no border until it receives focus (design section 9). */
export function EditableLabel({ value, onChange }: EditableLabelProps) {
  const [text, setText] = useState(value)
  const editingRef = useRef(false)

  useEffect(() => {
    if (!editingRef.current) {
      setText(value)
    }
  }, [value])

  return (
    <input
      type="text"
      aria-label="Etiqueta"
      value={text}
      onFocus={() => {
        editingRef.current = true
      }}
      onChange={(event) => {
        editingRef.current = true
        setText(event.target.value)
        onChange(event.target.value)
      }}
      onBlur={() => {
        editingRef.current = false
      }}
      className={`w-full rounded-lg border border-transparent px-1 py-0.5 text-lg font-bold hover:border-[var(--line)] focus:border-[var(--line-strong)] focus:bg-[var(--sheet)] ${focusRing}`}
    />
  )
}
