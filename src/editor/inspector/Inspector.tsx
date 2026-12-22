import type { NumberField } from "@/domain/catalog/types"
import { specOf } from "@/domain/catalog"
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
import { labelPatch, numberPatch, numericValueOf } from "@/editor/inspector/inspectorModel"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"

const emptyHint = "Selecciona un elemento para ver sus datos."

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"

const outlineButton = `rounded-lg border border-[var(--line-strong)] px-3 py-1.5 font-semibold hover:bg-[var(--line)] ${focusRing}`

/**
 * Send the value to the store (which clamps it again with `spec.clamp`) only
 * if it changed; every command that changes the circuit adds a history entry.
 */
function commitNumber(component: CircuitComponent, key: NumberField["key"], value: number): void {
  const patch = numberPatch(component, key, value)
  if (patch !== null) {
    useCircuitStore.getState().updateComponent(component.id, patch)
  }
}

function commitLabel(component: CircuitComponent, label: string): void {
  // The selected component remains in the circuit while its label is edited.
  const current = useCircuitStore
    .getState()
    .circuit.components.find((candidate) => candidate.id === component.id)!
  const patch = labelPatch(current, label)
  if (patch !== null) {
    useCircuitStore.getState().updateComponent(component.id, patch)
  }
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
  // A meter already displays its reading prominently; do not repeat the branch reading.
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
            // v8 ignore next -- the field comes from this component's spec and always has a value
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
                // v8 ignore next -- only the switch spec declares a switch field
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
