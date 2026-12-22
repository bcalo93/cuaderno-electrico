import { Fragment, useLayoutEffect } from "react"
import type { ReactElement } from "react"
import { Handle, useUpdateNodeInternals } from "@xyflow/react"
import type { NodeProps } from "@xyflow/react"

import { specOf } from "@/domain/catalog"
import { SYMBOL_STROKE, TERMINAL_R } from "@/editor/constants"
import type { Rotation } from "@/domain/model/types"
import { anchor, batteryLevelOf, captionOf, handlePoint } from "@/editor/nodes/componentNodeModel"
import { symbolsOf } from "@/editor/nodes/symbolSets"
import type { ComponentFlowNode } from "@/editor/toFlow"
import type { SymbolProps } from "@/editor/nodes/symbols"
import { useCircuitStore } from "@/store/circuitStore"
import { useSimulation } from "@/store/useSimulation"

/** Terminal click target (design section 16): 14 px visually, 32 px interactively. */
const TERMINAL_HIT = 32

/** Junction terminals are 16 px from the center, so 32 px click targets would overlap. */
const JUNCTION_HIT = 20

/** Filled terminal disk: covers the 7 px circle and its stroke (design section 6). */
const TERMINAL_DISK = TERMINAL_R * 2 + SYMBOL_STROKE

/** Number of wires that fills a terminal (design section 6). */
const TERMINAL_DISK_WIRES = 2

/** Junction disk size with three or more wires (design section 6). */
const JUNCTION_DISK = 10

/** Number of wires that enlarges the junction disk (design section 6). */
const JUNCTION_DISK_WIRES = 3

/** Switch lever target: 44 px button (design sections 6 and 16). */
const LEVER_SIZE = 44

/** Center of the lever target over the symbol, covering the pivot and arm. */
const LEVER_CENTER = { x: 62, y: 30 }

const CAPTION_POSITION: Record<Rotation, string> = {
  0: "inset-x-0 bottom-1 text-center",
  90: "left-0 top-1/2 w-[42px] -translate-y-1/2 text-left break-words leading-tight",
  180: "inset-x-0 top-1 text-center",
  270: "right-0 top-1/2 w-[42px] -translate-y-1/2 text-right break-words leading-tight",
}

export function ComponentNode({ id, data, selected }: NodeProps<ComponentFlowNode>): ReactElement {
  const component = data.component
  const spec = specOf(component)
  const { width, height } = spec.size
  const updateNodeInternals = useUpdateNodeInternals()
  useLayoutEffect(() => {
    updateNodeInternals(id)
  }, [component.rotation, id, updateNodeInternals])

  const symbolSet = useCircuitStore((state) => state.symbolSet)
  const Glyph = symbolsOf(symbolSet)[component.type]
  const toggleSwitch = useCircuitStore((state) => state.toggleSwitch)
  // Use one data strategy: the node reads the simulation. It provides lamp
  // brightness and damage, as well as meter readings.
  const { result } = useSimulation()
  const lamp = result.lamps[component.id] ?? { brightness: 0, burned: false }
  const batteryLevel = batteryLevelOf(component)
  const meterReading = result.meters[component.id]?.value ?? null
  const symbolProps: SymbolProps = {
    rotation: component.rotation,
    closed: component.type === "switch" ? component.props.closed : false,
    brightness: lamp.brightness,
    burned: lamp.burned,
    batteryLevel,
    meterReading,
  }
  const caption = captionOf(component, result)
  return (
    <div
      className={`relative ${
        selected ? "rounded-[10px] outline-2 outline-offset-4 outline-[var(--accent)]" : ""
      }`}
      style={{ width, height }}
    >
      <Glyph {...symbolProps} />
      {component.type === "switch" && (
        // Clicking the lever toggles the switch without dragging or selecting
        // it (design section 6). `nodrag` is React Flow's mechanism for this.
        <div
          className="pointer-events-none absolute inset-0"
          style={{ transform: `rotate(${symbolProps.rotation}deg)` }}
        >
          <button
            type="button"
            aria-label="Interruptor"
            aria-pressed={symbolProps.closed}
            className="nodrag pointer-events-auto absolute cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{
              left: LEVER_CENTER.x - LEVER_SIZE / 2,
              top: LEVER_CENTER.y - LEVER_SIZE / 2,
              width: LEVER_SIZE,
              height: LEVER_SIZE,
            }}
            onClick={(event) => {
              event.stopPropagation()
              toggleSwitch(component.id)
            }}
          />
        </div>
      )}
      {caption !== null && (
        <span
          className={`pointer-events-none absolute text-xs font-semibold text-[var(--ink-soft)] ${CAPTION_POSITION[component.rotation]}`}
        >
          {caption}
        </span>
      )}
      {component.type === "junction" && data.wireCount >= JUNCTION_DISK_WIRES && (
        // With three or more wires, fill and enlarge the junction disk (design section 6).
        <span
          className="pointer-events-none absolute rounded-full bg-[var(--ink)]"
          style={{
            left: width / 2,
            top: height / 2,
            width: JUNCTION_DISK,
            height: JUNCTION_DISK,
            transform: "translate(-50%, -50%)",
          }}
        />
      )}
      {spec.terminals.map((terminalId) => {
        const point = handlePoint(component, terminalId)
        const size = component.type === "junction" ? JUNCTION_HIT : TERMINAL_HIT
        const filled = (data.wiresPerTerminal[terminalId] ?? 0) >= TERMINAL_DISK_WIRES
        return (
          <Fragment key={terminalId}>
            {filled && (
              // With two or more wires, fill the terminal with ink (design section 6).
              <span
                className="pointer-events-none absolute rounded-full bg-[var(--ink)]"
                style={{
                  left: point.x,
                  top: point.y,
                  width: TERMINAL_DISK,
                  height: TERMINAL_DISK,
                  transform: "translate(-50%, -50%)",
                }}
              />
            )}
            <Handle
              type="source"
              position={anchor(point.x - width / 2, point.y - height / 2)}
              id={terminalId}
              style={{
                left: point.x,
                top: point.y,
                width: size,
                height: size,
                minWidth: size,
                minHeight: size,
                transform: "translate(-50%, -50%)",
                background: "transparent",
                border: "none",
              }}
            />
          </Fragment>
        )
      })}
    </div>
  )
}
