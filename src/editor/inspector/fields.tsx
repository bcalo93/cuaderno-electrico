import { useEffect, useId, useRef, useState } from "react"
import type { ChangeEvent } from "react"

import { formatValue } from "@/domain/analysis/format"
import type { NumberField } from "@/domain/catalog/types"
import type { BranchReading, SimulationResult } from "@/domain/simulation/simulate"

type LampInfo = SimulationResult["lamps"][string]
type MeterInfo = SimulationResult["meters"][string]

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

// El campo lamp-status no reimplementa la fórmula del brillo: la vista solo la
// traduce a texto. 0.05 es el mismo umbral con que la arquitectura 13 define
// una lámpara encendida (`lampLit`).
const LIT_THRESHOLD = 0.05

// Slider logarítmico: posiciones enteras repartidas en log(min..max).
const LOG_SLIDER_STEPS = 1000

/** Texto del input numérico: coma decimal. Los valores del rango del campo nunca necesitan notación científica. */
function formatNumberText(value: number): string {
  return String(value).replace(".", ",")
}

/** Acepta coma o punto decimal; nulo si no es un número finito. */
function parseNumberText(text: string): number | null {
  const normalized = text.trim().replace(",", ".")
  if (normalized === "") {
    return null
  }
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

/** Recorte al rango del campo, además del recorte que hace el dominio al guardar. */
function clampToField(field: NumberField, value: number): number {
  return Math.min(Math.max(value, field.min), field.max)
}

/** Ancla los pasos en el mínimo, como hace el slider nativo. */
function snapToStep(field: NumberField, value: number): number {
  return field.min + Math.round((value - field.min) / field.step) * field.step
}

/**
 * El solver devuelve -0 cuando no circula corriente; en la pantalla es un 0
 * común (el formateador de números no lo reescribe solo).
 */
function displayValue(value: number): number {
  return value === 0 ? 0 : value
}

function toSliderPosition(field: NumberField, value: number): number {
  const span = Math.log(field.max / field.min)
  return Math.round((Math.log(clampToField(field, value) / field.min) / span) * LOG_SLIDER_STEPS)
}

function fromSliderPosition(field: NumberField, position: number): number {
  const span = Math.log(field.max / field.min)
  return field.min * Math.exp((position / LOG_SLIDER_STEPS) * span)
}

interface NumberFieldRowProps {
  field: NumberField
  value: number
  onCommit: (value: number) => void
}

/**
 * Slider y número del diseño 9. El valor tipeado se manda al store al instante
 * (el dominio recorta) y al perder foco el texto se recorta al rango del campo.
 */
export function NumberFieldRow({ field, value, onCommit }: NumberFieldRowProps) {
  const inputId = useId()
  const [text, setText] = useState(() => formatNumberText(value))
  const editingRef = useRef(false)

  // Lo que llega del store manda, salvo mientras se tipea en el input.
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
    const position = Number(event.target.value)
    const next =
      field.scale === "log"
        ? snapToStep(field, fromSliderPosition(field, position))
        : snapToStep(field, position)
    onCommit(clampToField(field, next))
  }

  const sliderProps =
    field.scale === "log"
      ? { min: 0, max: LOG_SLIDER_STEPS, step: 1, value: toSliderPosition(field, value) }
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

/** Botón ancho del interruptor: «Abrir» o «Cerrar» según el estado actual. */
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

/** Línea de estado de la lámpara: el texto lo pone la vista según el brillo. */
export function LampStatusRow({ lamp }: { lamp: LampInfo | undefined }) {
  if (lamp === undefined || lamp.brightness <= LIT_THRESHOLD) {
    return <p className="mt-4">Apagada</p>
  }
  return <p className="mt-4">{lamp.overdriven ? "Muy brillante" : "Encendida"}</p>
}

/** Lectura de la rama seleccionada: etiqueta en Nunito, número en mono. */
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

/** Lectura del medidor, en grande y en mono. */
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

/** Título del inspector: input sin caja hasta que recibe foco (diseño 9). */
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
