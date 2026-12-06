import { getSpec } from "../catalog"
import { snap } from "./geometry"
import { nextId } from "./ids"
import type {
  Circuit,
  CircuitComponent,
  ComponentType,
  PropsByType,
  Rotation,
  Wire,
} from "./types"

export function createCircuit(): Circuit {
  return { components: [], wires: [] }
}

export function exampleLabel(type: ComponentType, existing: readonly CircuitComponent[]): string {
  const base = getSpec(type).label
  const taken = new Set(
    existing.filter((component) => component.type === type).map((component) => component.label),
  )
  if (!taken.has(base)) {
    return base
  }
  let n = 2
  while (taken.has(`${base} ${n}`)) {
    n += 1
  }
  return `${base} ${n}`
}

type Common = {
  id: string
  x: number
  y: number
  rotation: Rotation
  label: string
}

type ComponentFactory = {
  [K in ComponentType]: (props: PropsByType[K], common: Common) => CircuitComponent
}

// Cada entrada fija el discriminante `type` junto a su `props`: la unión
// correlacionada de types.ts no se construye desde un K genérico sin `as`.
const createComponent: ComponentFactory = {
  battery: (props, common) => ({ ...common, type: "battery", props }),
  resistor: (props, common) => ({ ...common, type: "resistor", props }),
  lamp: (props, common) => ({ ...common, type: "lamp", props }),
  switch: (props, common) => ({ ...common, type: "switch", props }),
  ammeter: (props, common) => ({ ...common, type: "ammeter", props }),
  voltmeter: (props, common) => ({ ...common, type: "voltmeter", props }),
  junction: (props, common) => ({ ...common, type: "junction", props }),
}

export type AddComponentInput<K extends ComponentType = ComponentType> = {
  type: K
  x: number
  y: number
  rotation?: Rotation
  label?: string
  props?: Partial<PropsByType[K]>
}

export function addComponent<K extends ComponentType>(
  circuit: Circuit,
  input: AddComponentInput<K>,
): Circuit {
  const spec = getSpec(input.type)
  const props = spec.clamp({ ...spec.defaults, ...input.props })
  const component = createComponent[input.type](props, {
    id: nextId(input.type),
    x: snap(input.x),
    y: snap(input.y),
    rotation: input.rotation ?? 0,
    label: input.label ?? exampleLabel(input.type, circuit.components),
  })
  return { ...circuit, components: [...circuit.components, component] }
}

export function moveComponent(circuit: Circuit, id: string, x: number, y: number): Circuit {
  if (!circuit.components.some((component) => component.id === id)) {
    return circuit
  }
  return {
    ...circuit,
    components: circuit.components.map((component) =>
      component.id === id ? { ...component, x: snap(x), y: snap(y) } : component,
    ),
  }
}

function nextRotation(rotation: Rotation): Rotation {
  switch (rotation) {
    case 0:
      return 90
    case 90:
      return 180
    case 180:
      return 270
    case 270:
      return 0
  }
}

export function rotateComponent(circuit: Circuit, id: string): Circuit {
  const component = circuit.components.find((candidate) => candidate.id === id)
  if (component === undefined || !getSpec(component.type).canRotate) {
    return circuit
  }
  return {
    ...circuit,
    components: circuit.components.map((candidate) =>
      candidate.id === id
        ? { ...candidate, rotation: nextRotation(candidate.rotation) }
        : candidate,
    ),
  }
}

export type ComponentPatch = {
  [K in ComponentType]: {
    label?: string
    props?: Partial<PropsByType[K]>
  }
}[ComponentType]

export function updateComponent(circuit: Circuit, id: string, patch: ComponentPatch): Circuit {
  if (!circuit.components.some((component) => component.id === id)) {
    return circuit
  }
  return {
    ...circuit,
    components: circuit.components.map((component) => {
      if (component.id !== id) {
        return component
      }
      const spec = getSpec(component.type)
      const props = spec.clamp({ ...component.props, ...patch.props })
      return Object.assign({ ...component }, { props, label: patch.label ?? component.label })
    }),
  }
}

export function removeComponent(circuit: Circuit, id: string): Circuit {
  if (!circuit.components.some((component) => component.id === id)) {
    return circuit
  }
  return {
    components: circuit.components.filter((component) => component.id !== id),
    wires: circuit.wires.filter(
      (wire) => wire.source.componentId !== id && wire.target.componentId !== id,
    ),
  }
}

function endpointExists(circuit: Circuit, endpoint: Wire["source"]): boolean {
  const component = circuit.components.find((candidate) => candidate.id === endpoint.componentId)
  if (component === undefined) {
    return false
  }
  return getSpec(component.type).terminals.includes(endpoint.terminalId)
}

function connectsSamePair(wire: Wire, source: Wire["source"], target: Wire["target"]): boolean {
  const forward =
    wire.source.componentId === source.componentId &&
    wire.source.terminalId === source.terminalId &&
    wire.target.componentId === target.componentId &&
    wire.target.terminalId === target.terminalId
  const backward =
    wire.source.componentId === target.componentId &&
    wire.source.terminalId === target.terminalId &&
    wire.target.componentId === source.componentId &&
    wire.target.terminalId === source.terminalId
  return forward || backward
}

export function connect(
  circuit: Circuit,
  source: Wire["source"],
  target: Wire["target"],
): Circuit {
  const sameTerminal =
    source.componentId === target.componentId && source.terminalId === target.terminalId
  if (sameTerminal || !endpointExists(circuit, source) || !endpointExists(circuit, target)) {
    return circuit
  }
  if (circuit.wires.some((wire) => connectsSamePair(wire, source, target))) {
    return circuit
  }
  const wire: Wire = { id: nextId("wire"), source, target }
  return { ...circuit, wires: [...circuit.wires, wire] }
}

export function disconnect(circuit: Circuit, wireId: string): Circuit {
  if (!circuit.wires.some((wire) => wire.id === wireId)) {
    return circuit
  }
  return { ...circuit, wires: circuit.wires.filter((wire) => wire.id !== wireId) }
}

export function toggleSwitch(circuit: Circuit, id: string): Circuit {
  const component = circuit.components.find((candidate) => candidate.id === id)
  if (component === undefined || component.type !== "switch") {
    return circuit
  }
  return {
    ...circuit,
    components: circuit.components.map((candidate) =>
      candidate.type === "switch" && candidate.id === id
        ? { ...candidate, props: { closed: !candidate.props.closed } }
        : candidate,
    ),
  }
}
