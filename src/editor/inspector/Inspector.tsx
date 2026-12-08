import { specOf } from "@/domain/catalog"
import type { NumberField } from "@/domain/catalog/types"
import type { CircuitComponent } from "@/domain/model/types"
import {
  BranchReadings,
  EditableLabel,
  LampStatusRow,
  MeterReading,
  NoteFieldRow,
  NumberFieldRow,
  SwitchFieldRow,
} from "@/editor/inspector/fields"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"

const emptyHint = "Selecciona un elemento para ver sus datos."

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const outlineButton = `rounded-lg border border-[var(--line-strong)] px-3 py-1.5 font-semibold hover:bg-[var(--line)] ${focusRing}`

/** Valor numérico vivo del campo, o nulo si este componente no lo tiene. */
function numericValueOf(component: CircuitComponent, key: NumberField["key"]): number | null {
  switch (component.type) {
    case "battery":
      return key === "voltage" ? component.props.voltage : null
    case "resistor":
      return key === "resistance" ? component.props.resistance : null
    case "lamp":
      if (key === "resistance") {
        return component.props.resistance
      }
      return key === "ratedVoltage" ? component.props.ratedVoltage : null
    default:
      return null
  }
}

/**
 * Manda el valor al store (que vuelve a recortar con `spec.clamp`) solo si
 * cambia algo: cada comando que cambia el circuito empuja historial.
 */
function commitNumber(component: CircuitComponent, key: NumberField["key"], value: number): void {
  const { updateComponent } = useCircuitStore.getState()
  switch (component.type) {
    case "battery":
      if (key === "voltage" && component.props.voltage !== value) {
        updateComponent(component.id, { props: { voltage: value } })
      }
      return
    case "resistor":
      if (key === "resistance" && component.props.resistance !== value) {
        updateComponent(component.id, { props: { resistance: value } })
      }
      return
    case "lamp":
      if (key === "resistance" && component.props.resistance !== value) {
        updateComponent(component.id, { props: { resistance: value } })
      } else if (key === "ratedVoltage" && component.props.ratedVoltage !== value) {
        updateComponent(component.id, { props: { ratedVoltage: value } })
      }
      return
    default:
      return
  }
}

function commitLabel(component: CircuitComponent, label: string): void {
  const current = useCircuitStore
    .getState()
    .circuit.components.find((candidate) => candidate.id === component.id)
  if (current === undefined || current.label === label) {
    return
  }
  useCircuitStore.getState().updateComponent(component.id, { label })
}

export function Inspector() {
  const selection = useCircuitStore((state) => state.selection)
  const circuit = useCircuitStore((state) => state.circuit)
  const { result } = useSimulation()

  if (selection === null) {
    return <p className="text-sm text-[var(--ink-soft)]">{emptyHint}</p>
  }

  if (selection.kind === "wire") {
    const wire = circuit.wires.find((candidate) => candidate.id === selection.id)
    if (wire === undefined) {
      return null
    }
    const reading = result.branches.find((branch) => branch.componentId === wire.id)
    return (
      <div>
        <h2 className="text-lg font-bold">Cable</h2>
        <button
          type="button"
          onClick={() => useCircuitStore.getState().removeSelected()}
          className={`mt-3 ${outlineButton}`}
        >
          Quitar cable
        </button>
        {reading === undefined ? null : <BranchReadings reading={reading} />}
      </div>
    )
  }

  const component = circuit.components.find((candidate) => candidate.id === selection.id)
  if (component === undefined) {
    return null
  }

  const spec = specOf(component)
  const meter = result.meters[component.id]
  // Un medidor ya muestra su lectura en grande: no repite la línea de la rama.
  const reading =
    meter === undefined
      ? result.branches.find((branch) => branch.componentId === component.id)
      : undefined

  return (
    <div>
      <EditableLabel
        key={component.id}
        value={component.label}
        onChange={(label) => commitLabel(component, label)}
      />
      <p className="text-sm text-[var(--ink-soft)]">{spec.label}</p>

      {meter === undefined ? null : <MeterReading meter={meter} />}

      {spec.fields.map((field) => {
        switch (field.kind) {
          case "number": {
            const value = numericValueOf(component, field.key)
            return value === null ? null : (
              <NumberFieldRow
                key={field.key}
                field={field}
                value={value}
                onCommit={(next) => commitNumber(component, field.key, next)}
              />
            )
          }
          case "switch":
            return (
              <SwitchFieldRow
                key={field.kind}
                closed={component.type === "switch" ? component.props.closed : false}
                onToggle={() => useCircuitStore.getState().toggleSwitch(component.id)}
              />
            )
          case "note":
            return <NoteFieldRow key={field.kind} text={field.text} />
          case "lamp-status":
            return <LampStatusRow key={field.kind} lamp={result.lamps[component.id]} />
        }
      })}

      {reading === undefined ? null : <BranchReadings reading={reading} />}

      {spec.canRotate ? (
        <button
          type="button"
          onClick={() => useCircuitStore.getState().rotateComponent(component.id)}
          className={`mt-4 ${outlineButton}`}
        >
          Rotar
        </button>
      ) : null}
    </div>
  )
}
