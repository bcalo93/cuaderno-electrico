# Design

Cuaderno eléctrico is part of **Mesa de Ciencia**, a collection of digital labs for exploring science. The interface is a notebook for schematics, not CAD software or a game. Students aged 13 to 17 should understand what to do without a teacher explaining the tool.

If this document and the architecture disagree about behavior, the architecture takes precedence. If they disagree about copy, color, or layout, this document takes precedence.

The recommended umbrella domain is `mesadeciencia.org`; registration and availability must be confirmed before publication. The root page can serve as a catalog and link to stations such as circuits and molecules. The shared favicon (`public/favicon.svg`) depicts a laboratory table with connections, using this guide's teal accent and paper background to identify tools across different sciences.

## 1. Principles

1. **The phenomenon comes before the instrument.** A lit lamp teaches more than a panel of numbers. Numbers confirm what students have already seen.
2. **A circuit is a closed drawing.** Wires are orthogonal, on graph paper, with large terminals. If it looks like a diagram in a textbook, the transition is direct.
3. **Handle errors gently.** An open circuit is not a student's failure. It is the normal state halfway through an exercise. Explain a short circuit and say what to do next.
4. **Use few words.** Each help text fits in two sentences. Use classroom terms: battery, terminal, lamp, current, voltage, resistance, in series, in parallel.
5. **The app can be used without a mouse.** Clicking the palette adds a component. Tab reaches the controls. The tutorial does not require a gesture that a trackpad cannot perform.
6. **Decoration must not compete with the schematic.** No marketing gradients, mascot, or confetti when a lamp lights up.

## 2. Audience

A secondary school student using a classroom browser, often on a Chromebook or tablet, sometimes with a keyboard. They may be offline after opening the page. They do not have an account and may never have built a circuit before.

Teachers do not have a separate view. To demonstrate series and parallel circuits, they open the examples.

## 3. Tone

Use neutral Latin American Spanish. Address the user as «tú». Use short sentences and the present tense. Do not say «usuario», «componente electrónico», or «netlist». Do not use strings of exclamation marks. One exclamation mark in the whole tutorial, on the step where the lamp lights up, is the maximum.

Good: «Arrastra una pila al cuaderno.»
Bad: «¡Genial! ¡Agreguemos un componente de tipo batería a tu canvas!»

## 4. Layout

Desktop, width ≥ 1100 px:

```
┌──────────────────────────────────────────────────────────────┐
│ Cuaderno eléctrico          Tutorial    Ejemplos            │
├────────────┬─────────────────────────────────┬───────────────┤
│ Paleta     │                                 │ Inspector     │
│            │                                 │               │
│ Pila       │            Lienzo               │ Lecturas      │
│ Resistencia│                                 │               │
│ Lámpara    │                                 │               │
│ Interruptor│                                 │               │
│ Amperímetro│                                 │               │
│ Voltímetro │                                 │ Qué está      │
│ P. de unión│                                 │ pasando       │
│            ├─────────────────────────────────┤               │
│            │ Deshacer Rehacer Rotar Borrar   │               │
│            │ Limpiar          estado         │               │
└────────────┴─────────────────────────────────┴───────────────┘
```

Dimensions:

- Top bar: 56 px, 20 px horizontal padding.
- Palette: 220 px.
- Inspector: 300 px.
- Canvas bottom bar: 52 px.
- Canvas: remaining space. Paper background, not a floating white panel with a large shadow.

Between 768 and 1099 px:

- The palette becomes a 72 px rail showing only the symbol. Keep the name as the button's `title` and accessible name even though it is not shown in the rail.
- The inspector is not fixed. A «Detalles» button in the top bar opens a 320 px overlay panel from the right, with a clear close control.

Below 768 px:

- Horizontal palette below the top bar, with horizontal scrolling and 44 px symbols.
- Inspector becomes a bottom sheet when an item is selected, up to 45% of the viewport height, with a close handle.
- The tutorial card sits at the top center of the canvas. Click-to-add avoids the area it covers; the card can be dismissed with «Ahora no».

The canvas must never have less than 280 px of usable height.

App footer, at all sizes: a 44 px strip below the workspace that does not overlap the canvas. It displays `© 2026 Brahian Emmanuel Calo Suhr` and a «Licencias» link, which opens the legal page in another tab. If the window is shorter than the minimum content height, allow vertical scrolling rather than reducing the canvas below 280 px.

## 5. Sistema visual

Internal name: Cuaderno. Warm paper, dark ink, one accent. Reserve orange for current. Do not use it for buttons.

### Color

| Token | Light hex | Dark hex | Use |
| --- | --- | --- | --- |
| `--paper` | `#f3efe4` | `#1b1915` | Application background |
| `--sheet` | `#fbf8f1` | `#221f1a` | Canvas |
| `--ink` | `#1c2430` | `#e9e3d3` | Text and symbols |
| `--ink-soft` | `#5c6570` | `#a49b88` | Secondary text |
| `--line` | `#e4dccb` | `#312c24` | Minor grid and borders |
| `--line-strong` | `#d3c8b0` | `#40392e` | Major grid and dividers |
| `--panel` | `#fffdf8` | `#28231c` | Palette, inspector, cards |
| `--accent` | `#0f6e6b` | `#3bb3aa` | Primary buttons, selection, focus |
| `--accent-ink` | `#ffffff` | `#052a27` | Text on accent |
| `--current` | `#e08a00` | `#f5a623` | Wires carrying current and flow dots |
| `--wire` | `#8d8476` | `#a89e8a` | Wire with no current |
| `--glow` | `#ffb020` | `#ffc24d` | Lamp halo |
| `--danger` | `#9d3b3b` | `#e07a6a` | Short-circuit banner |
| `--danger-bg` | `#f8e8e4` | `#3a2621` | Banner background |
| `--info` | `#245c73` | `#7fb3c7` | Open-circuit banner |
| `--info-bg` | `#e7f0f4` | `#203038` | Banner background |
| `--shadow` | `0 1px 0 rgba(28,36,48,.06)` | `0 1px 0 rgba(0,0,0,.45)` | Single shadow |
| `--overlay` | `rgba(28,36,48,.35)` | `rgba(0,0,0,.6)` | Examples-dialog overlay |

Dark mode follows the system preference (`prefers-color-scheme`), with no toggle: it is the same notebook metaphor inverted—light ink on warm, dark paper. Orange remains reserved for current. Lighten the teal accent to maintain contrast against the dark background, so `--accent-ink` is inverted to a dark color.

Do not introduce another palette. Do not use purple. Mark the battery's positive terminal with a `+` sign in `--ink`, not a decorative red. Mark the negative terminal with `−`.

### Typography

- Interface: Nunito, weights 400, 600, and 700. Base size 16 px. Line height 1.45.
- Readings and editable values: IBM Plex Mono, 15 px.
- Bar title: Nunito 700, 18 px.
- Do not use another font family. Load both with `@fontsource`, using only the required weights rather than the full package when per-weight packages are available (`@fontsource/nunito/600.css`, etc.).

### Spacing and shape

Use a 4 px spacing scale. Radii: 8 px on cards and buttons, 999 px only on the junction and terminals. Use one shadow: `0 1px 0 rgba(28, 36, 48, 0.06)`. No large, diffuse shadows.

Visible focus: a 2 px `--accent` ring with a 2 px offset. Do not remove `outline` without a replacement.

### Canvas grid

Lines every 16 px in `--line` and every 80 px in `--line-strong`, at full opacity but with already-muted colors. Do not use dots. It should look like school graph paper.

### Motion

- Current dots travel along the wire. No bouncing or conspicuous easing.
- Opening a panel: 120 ms, using opacity and a 4 px translation. No more.
- `prefers-reduced-motion: reduce`: no traveling dots. Instead, show a static arrow on the wire pointing in the direction of current. Keep the lamp's brightness because it conveys information, not decoration.

## 6. Symbols

Draw all symbols in a `120×72` SVG, centered at `(60, 36)`, with a 2 px `--ink` stroke, rounded caps, and a transparent background. Terminals are circles with a 7 px visual radius and a 16 px click target, centered at the ends: `(8, 36)` and `(112, 36)`, equivalent to local coordinates `(-52, 0)` and `(52, 0)`. Terminal color: `--panel` fill with a `--ink` border. When a terminal can accept the current connection, change its border to `--accent` and its visual radius to 9 px.

The junction is the exception: a `40×40` box, an 8 px disk in the center, and four terminals arranged in a cross 16 px from the center.

If the node is not a junction, show a label in Nunito 600, 12 px, `--ink-soft`, outside the terminals' drag targets. It normally sits below the symbol; when rotated, its position follows the rotation (90° to the left, 180° above, 270° to the right) while the text remains horizontal:

| Type | Label below the symbol |
| --- | --- |
| Battery | Voltage, `9 V` |
| Resistor | Resistance, `100 Ω` |
| Lamp | None. Brightness speaks for itself. In the inspector, «encendida» or «apagada» |
| Switch | `cerrado` or `abierto` |
| Ammeter | Reading, or `—` |
| Voltmeter | Reading, or `—` |

The reading shows the sign of the active current model (section 8): `0,9 A` in «Convencional» and `−0,9 A` in «Real», using the same minus glyph as the battery's negative terminal. A reading without current is `—`, and a zero is `0`, never `−0`.

### Battery

Horizontal line from `(8, 36)` to `(44, 36)`. Short, negative plate at `x = 48`, from `y = 28` to `y = 44`, with a 2 px stroke. Gap. Long, positive plate at `x = 58`, from `y = 22` to `y = 50`, with a 3.5 px stroke. Line from `(62, 36)` to `(112, 36)`. Put a `−` beside the short plate and a `+` beside the long plate, in Nunito 700 at 11 px.

### Resistor

IEC rectangle, `36×18`, centered at `(60, 36)`. Draw lines from the terminals to the rectangle. No zigzag.

### Lamp

Circle of radius 14 in the center. Two diagonals from corner to corner of the inscribed square, like the filament cross in textbooks. Draw lines from the terminals to the circle. Halo: a circle of radius 22, filled with `--glow`, with opacity equal to brightness, and `feGaussianBlur` with deviation 4, behind the symbol. Do not render the halo when the lamp is off or burned out. When it burns out, show a `--danger` crack in the glass and the title «Lámpara quemada»; the branch becomes open. Removing it and adding another is the only way to restore it.

### Switch

Connect the left terminal to a pivot at `(46, 36)`. When closed, draw a line to `(78, 36)` and then to the right terminal. When open, draw the lever from the pivot to `(74, 22)` and leave a visible gap to the right terminal, which retains a 10 px stub. The lever's click target is a button at least 32 px wide. Clicking the lever toggles its state without starting a drag. Clicking elsewhere on the node selects it.

### Ammeter and voltmeter

Circle of radius 16. Center the letter `A` or `V` in Nunito 700, 16 px. Draw lines to the terminals.

### Junction

Use an 8 px disk. With three or more wires, enlarge the disk to 10 px and fill it with solid `--ink`, so it reads as the junction dot in a schematic. With fewer than three wires, use `--ink-soft`. Apply the same rule to a regular component terminal with two or more wires: fill the terminal with `--ink`.

### Realistic set

There are two illustration sets. The schematic in this section is the default. The other set depicts the same components as laboratory objects: a cylindrical battery, banded resistor, light bulb, knife switch, needle meters, and a splice. Switch sets in the palette's «Ilustración» group using «Esquema» and «Real».

This is not another color palette or a breadboard. Terminals, labels, brightness, burned lamps, and the gap in an open switch follow the rules in this section. The battery bar fills horizontally to show the current voltage against the 24 V maximum. Meter needles show the magnitude of the current reading on 0–2 A and 0–24 V scales; the exact value, with the sign of the active current model, remains below the symbol. Resistor bands do not encode the value.

### Selection

Use a 2 px `--accent` ring with a 10 px radius, 4 px from the node's edge. Do not turn the symbol blue.

## 7. Wires

Orthogonal, with corners of radius 8 px. Stroke width 2.5 px.

- No appreciable current (`|I| < 0.01` A): use `--wire`.
- With current: use `--current`, with width `2.5 + min(|I|, 1.5)` px.
- Selected: use a `--accent` stroke plus a second 1 px `--accent-ink` stroke down the center to distinguish it from the nodes' accent.

Direction: if current from `source` to `target` is positive, dots travel from `source` to `target`; if it is negative, they travel the other way. Use three dots per wire, spaced one-third of the path apart. One loop lasts `clamp(0.8 / max(|I|, 0.05), 0.45, 3.5)` seconds, with linear timing.

The sign follows the active current model (section 8). In «Real», the same circuit sends the dots the other way, and the static arrow of the reduced-motion version points with them.

If two wires connect the same pair of components, offset the second by 36 px so the loop is visible. Without that offset, the tutorial's first circuit looks like a single wire.

A wire being dragged uses a dashed `--accent` stroke. If the target is invalid, change the dashes to `--danger`; dropping it creates nothing. Do not show an error dialog.

Clicking a wire selects it. `Delete` or `Backspace` removes it, just as with a selected component.

## 8. Palette

Vertical list. Each item is a full-width, left-aligned button at least 44 px high, with a 36 px symbol thumbnail and a name:

1. Pila
2. Resistencia
3. Lámpara
4. Interruptor
5. Amperímetro
6. Voltímetro
7. Punto de unión

Help text below the palette title, 13 px in `--ink-soft`: «Arrastra al cuaderno o haz clic para agregar.»

While dragging, show the symbol at 80% opacity, anchored to the pointer. On drop over the canvas, snap the component to the grid. Dropping outside the canvas does nothing.

There are no other components and no search field.

Each item's name comes from `spec.label` in the architecture catalog, section 7.6. This list defines the order and copy. Do not duplicate the strings in another palette array.

### Option groups

Above the items, the palette header holds two option groups. Each one is a `role="group"` with a label in Nunito 600, 12 px, `--ink-soft`, and two buttons with `aria-pressed`. Each button repeats the rhythm of the items below: content aligned to the left, a 36 px symbol thumbnail, and the name after it at 14 px, so the symbols and the names form one column down the palette.

1. «Ilustración», with «Esquema» (default) and «Real», as defined in section 6.
2. «Sentido de la corriente», with «Convencional» (default) and «Real».

The second group chooses the current model (architecture section 8.9). Below it, one line in 13 px `--ink-soft` defines the active model:

- «Convencional»: La corriente sale del borne positivo de la pila.
- «Real»: Los electrones salen del borne negativo de la pila.

In «Real», the flow dots travel the other way and the ammeter and voltmeter mark the opposite sign. The choice is remembered between visits and is not part of the circuit, the history, or the saved file.

The accessible name of the current buttons is «Corriente convencional» and «Corriente real», so that «Real» is unambiguous next to the illustration button with the same name. In the 220 px column both option groups stack, one per line, so «Esquema», «Convencional» and the other labels are not cut off. Between 768 and 1099 px the labels are hidden and only the icons remain, in a single column. Below 768 px the two options of each group sit side by side, since the palette is full width.

## 9. Inspector

Visible only when something is selected. With no selection, show the «Qué está pasando» panel across the full column, plus the line «Selecciona un elemento para ver sus datos.»

Title: the label, editable on click, shown in an input with no border until it receives focus. Below it, show the type in `--ink-soft`, using `spec.label`: «Pila», «Lámpara», «Punto de unión».

Do not hard-code fields in the inspector. Render them from `spec.fields` in the order shown in this table. Limits, units, and notes live in the spec. This table defines what the spec must contain. The lamp status («Apagada», «Encendida», «Muy brillante», or «Quemada») is the `lamp-status` field; the view supplies its text based on the simulation.

Fields, in this order:

| Selection | Fields |
| --- | --- |
| Pila | Voltage, in V. Slider and numeric input. |
| Resistencia | Resistance, in Ω. Logarithmic slider and number input. |
| Lámpara | Resistance, rated voltage, and a status line: «Apagada», «Encendida», «Muy brillante», or «Quemada». |
| Interruptor | A wide button: «Abrir» or «Cerrar», depending on the current state. It can also be toggled on the canvas. |
| Amperímetro | Reading only, large and monospaced. Fixed text: «Se conecta en serie.» |
| Voltímetro | Reading only. Fixed text: «Se conecta en paralelo.» |
| Punto de unión | «Los cables que llegan aquí quedan unidos.» No fields. |
| Cable | «Cable». «Quitar cable» button. No editable resistance. |

Below the fields, if the simulation has a reading for that branch, show current and voltage in monospaced text with Nunito labels. For example: `0,45 A` and `4,5 V`. The signs follow the active current model (section 8), the same ones the meters show.

Sliders use the architecture's minimum and maximum values. The number can be typed; clamp it to the range on blur. Do not show scientific notation.

Duplicate the «Rotar» button here and in the bar because the bar may be far away on a tablet. Do not show it for a junction or wire.

## 10. Canvas bar

From left to right, icon buttons with an `aria-label` and tooltip:

| Button | aria-label | Shortcut |
| --- | --- | --- |
| Deshacer | Deshacer | Ctrl+Z / ⌘Z |
| Rehacer | Rehacer | Ctrl+Shift+Z / ⌘⇧Z, and Ctrl+Y |
| Rotar | Rotar | R, when a component is selected |
| Borrar | Borrar selección | Delete / Backspace |
| Limpiar | Limpiar el cuaderno | none |

On the right, show the status as text, not a spinner:

| Status | Text |
| --- | --- |
| `empty` | Sin circuito |
| `no-source` | Falta una pila |
| `open` | Circuito abierto |
| `short` | Cortocircuito |
| `ok` | Corriente circulando |

Use `--accent` for `ok`, `--danger` for `short`, and `--ink-soft` for the other states. Do not blink.

Zoom: hide React Flow's native controls. In the bar, show «−», a percentage, «+», and «Ajustar». «Ajustar» calls `fitView` with padding 0.2. Wheel and pinch zoom remain enabled.

Keep React Flow's built-in attribution visible in its default position in development and production.

## 11. Banners

Show a single banner above the canvas, inside its column, not as a modal.

- Short circuit: `--danger-bg` background, `--danger` text, and the lucide `Unplug` icon. Use the text from section 8.3 of the architecture.
- Open circuit: `--info-bg` background, `--info` text, and the `Info` icon. Use the text from section 8.5 of the architecture. Do not show it during tutorial steps 1, 2, and 3 (indices 0, 1, and 2), so it does not reprimand students who have not connected anything yet. Starting at step 4, show it if the circuit is still open.
- Meter warning: use the same info banner with the text from section 8.8 of the architecture. If there is a short circuit, show the short-circuit banner instead.

No `window.alert`, toast stack, or snackbar.

## 12. Empty state

With no components and the tutorial inactive, show this at the center of the canvas without fully obscuring the grid:

- A ghosted schematic, with `--line-strong` strokes, of a battery and lamp connected in a loop with dashed wires. Use inline SVG, not an image.
- Title: «Arma tu primer circuito»
- Line: «Arrastra una pila y una lámpara, y únelas con dos cables.»
- Primary button: «Iniciar tutorial»

Hide it as soon as a component is added.

## 13. «Qué está pasando» panel

Always visible in the right column, below the inspector, or at the very top when nothing is selected. Fixed title: «Qué está pasando».

Choose the body based on `explanation.kind`. Render numbers in monospaced text within the sentence.

| Kind | Internal title, not displayed | Body |
| --- | --- | --- |
| `empty` | — | «Cuando armes un circuito, aquí vas a ver si está en serie, en paralelo o abierto.» |
| `no-source` | — | «Agrega una pila. Sin ella no hay quien empuje la corriente.» |
| `short` | — | The same text as the banner. |
| `open` | — | «El circuito está abierto: la corriente no tiene un camino de vuelta. Une los bornes que faltan. Un interruptor abierto también corta el camino.» |
| `simple` | — | «Circuito cerrado. La corriente sale del borne positivo de la pila y vuelve al negativo. La pila entrega {I}.» In «Real»: «Circuito cerrado. Los electrones salen del borne negativo de la pila y vuelven al positivo. La pila entrega {I}.» |
| `series` | — | «Estas lámparas están en serie: es el mismo camino, así que las recorre la misma corriente ({I}). El voltaje de la pila se reparte entre ellas, y por eso brillan menos que solas.» |
| `parallel` | — | «Estas lámparas están en paralelo: cada una tiene su propio camino y recibe el mismo voltaje ({V}). La pila entrega la suma de las corrientes ({I}).» |
| `mixed` | — | «Hay lámparas en serie y lámparas en paralelo. En el tramo en serie la corriente es la misma. En el tramo en paralelo el voltaje es el mismo.» |

`{I}` is the formatted absolute current from the first battery. `{V}` is the battery voltage. If series or parallel detection involves only resistors and no lamps, use the same copy with «lámparas» replaced by «resistencias». If the group mixes lamps and resistors, say «componentes».

Do not name Ohm's law in this panel. When a resistor is selected, the inspector already shows V and I, which is enough.

## 14. Tutorial

Card at most 360 px wide, anchored at the bottom center of the canvas, 16 px from the bottom bar on desktop; below 768 px, place it at the top center. Use a `--panel` background, `--line-strong` border, and radius 8. Do not block canvas clicks; there is no dark overlay. If the step has a target, highlight that element with a pulsing `--accent` ring lasting 1.5 s. With `prefers-reduced-motion`, keep the ring static.

Card contents: a counter such as «2 de 7», a title, body, and a button. The button says «Seguir» only when the condition is `ack` or the action condition has been met. Until then, omit the button and show «Te espero» in `--ink-soft` instead. After 40 s without meeting the condition, replace that line with the step's help text.

The card can be dismissed with «Ahora no». This sets `tutorial.active` to false without marking the tutorial complete. «Tutorial» in the bar resumes from the saved step. After completion, the bar button says «Ver tutorial» and restarts the tutorial at step 1 on the current circuit without clearing it.

On the first visit with an empty circuit, start the tutorial automatically. If a circuit is saved, do not start it automatically.

### Steps

The `target` field is a `data-tour` attribute that the UI must render.

**1. `ack`.** Target: none.
Title: Bienvenido
Body: Un circuito es un camino cerrado. Vas a armar uno en el cuaderno y a ver circular la corriente.
Button: Empezar

**2. `count` battery ≥ 1.** Target: `palette-battery`.
Title: Coloca una pila
Body: Arrastra la pila al cuaderno, o haz clic en ella. El borne con el signo más es el positivo.
Help: La pila es el primer elemento de la paleta.

**3. `count` lamp ≥ 1.** Target: `palette-lamp`.
Title: Coloca una lámpara
Body: Arrastra una lámpara cerca de la pila. Todavía no enciende: falta el camino.
Help: La lámpara está en la paleta, debajo de la resistencia.

**4. `lampLit`.** Target: none. If implementing a single ring, put it on the canvas.
Title: Cierra el circuito
Body: Arrastra desde un borne de la pila hasta un borne de la lámpara. Después une los otros dos bornes. Hacen falta dos cables, ida y vuelta.
Help: Si sueltas el cable en el vacío, no se conecta. Tiene que terminar sobre un circulito.

**5. `ack`.** Reach this step only after step 4 is complete.
Title: La lámpara encendió
Body: Los puntos naranjas son la corriente. Salen del borne positivo y vuelven al negativo. Si abres el camino, se apagan.
Body in «Real»: Los puntos naranjas son los electrones. Salen del borne negativo y vuelven al positivo. Si abres el camino, se apagan.
Button: Seguir

**6. `count` switch ≥ 1.** Target: `palette-switch`.
Title: Agrega un interruptor
Body: Arrastra un interruptor al cuaderno. Sirve para cortar el camino sin borrar los cables.
Help: Está debajo de la lámpara, en la paleta.

**7. `switchToggled`.** Target: none.
Title: Ábrelo y ciérralo
Body: Haz clic en la palanca del interruptor. Solo apaga la lámpara si está en el mismo camino que ella. Si no pasa nada, mira el ejemplo Con interruptor.
Help: El clic es sobre la palanca, no sobre el nombre.
Button after toggling: Terminar

When the tutorial ends, set `completed` to true and replace the card with a closing card, a single visual `ack` that does not count toward the «7»:

Title: Ya puedes seguir solo
Body: Prueba los ejemplos de serie y de paralelo. La diferencia se ve en el brillo.
Button: Ver ejemplos

That button opens the examples dialog and closes the card.

## 15. Examples

Centered dialog, 480 px, title «Ejemplos», dismissible with Esc and a «Cerrar» button. List five rows, each with a name, one sentence, and an «Abrir» button.

If the current circuit has at least one component, ask for confirmation in the same dialog, not with `window.confirm`: «Esto reemplaza lo que está en el cuaderno.» Buttons: «Cancelar» and «Reemplazar».

Coordinates refer to component centers and are already aligned to the 16 px grid. Rotation is 0 unless specified. Use stable IDs with the `exN_` prefix so tests and the tutorial can refer to them. Call `seedIds` after loading.

Unspecified values use the architecture defaults.

### Una lámpara

Description: Una pila, una lámpara y dos cables. El circuito más chico que enciende.

- `ex1_bat` battery at (240, 280)
- `ex1_lamp` lamp at (480, 280)
- wire from `ex1_bat.b` to `ex1_lamp.a`
- wire from `ex1_lamp.b` to `ex1_bat.a`

Both wires connect the same pair of components. The canvas must offset their paths by 36 px, one upward and the other downward, so the loop is visible.

### Con interruptor

Description: El interruptor corta la corriente sin desarmar nada. Ábrelo y mira la lámpara.

- `ex2_bat` battery at (200, 200)
- `ex2_sw` switch at (400, 200), closed
- `ex2_lamp` lamp at (600, 200)
- `ex2_j1` junction at (600, 360)
- `ex2_j2` junction at (200, 360)
- wires: bat.b → sw.a, sw.b → lamp.a, lamp.b → j1.n, j1.w → j2.e, j2.n → bat.a

### Dos lámparas en serie

Description: Un solo camino. Las dos brillan menos y las recorre la misma corriente.

- `ex3_bat` battery at (160, 200)
- `ex3_l1` lamp at (360, 200)
- `ex3_l2` lamp at (560, 200)
- `ex3_j1` junction at (560, 360)
- `ex3_j2` junction at (160, 360)
- wires: bat.b → l1.a, l1.b → l2.a, l2.b → j1.n, j1.w → j2.e, j2.n → bat.a

### Dos lámparas en paralelo

Description: Dos caminos. Cada lámpara brilla como si estuviera sola, y la pila entrega el doble de corriente.

- `ex4_bat` battery at (180, 260)
- `ex4_jl` junction at (340, 260)
- `ex4_l1` lamp at (500, 140)
- `ex4_l2` lamp at (500, 380)
- `ex4_jr` junction at (660, 260)
- wires: bat.b → jl.w, jl.n → l1.a, jl.s → l2.a, l1.b → jr.n, l2.b → jr.s, jr.w → bat.a

The wire from `jr.w` to `bat.a` crosses the schematic. This is acceptable. Do not add junctions beyond those listed.

### Medir

Description: El amperímetro va en el camino. El voltímetro se conecta a los dos bornes de lo que quieres medir.

- `ex5_bat` 9 V battery at (140, 200)
- `ex5_amm` ammeter at (300, 200)
- `ex5_lamp` lamp at (480, 200)
- `ex5_volt` voltmeter at (480, 80), rotation 0
- `ex5_j1` junction at (480, 340)
- `ex5_j2` junction at (140, 340)
- power wires: bat.b → amm.a, amm.b → lamp.a, lamp.b → j1.n, j1.w → j2.e, j2.n → bat.a
- voltmeter wires: volt.a → lamp.a, volt.b → lamp.b

Expected readings, to 2 decimal places: ammeter around 0,90 A, voltmeter around 9 V. If the implementation produces these readings, the example is wired correctly.

## 16. Accessibility

- Give every control an accessible name in Spanish. Icon-only buttons use `aria-label`; do not rely on `title` as the only name.
- Show circuit status as text, not color alone.
- Do not communicate that a lamp is lit using only its halo: the inspector says «Encendida».
- Minimum contrast: `--ink` text on `--paper` and `--panel`. Use white accents on `#0f6e6b` only for buttons with text at least 16 px.
- Minimum click target of 44 px for the palette, bar, and switch. Terminals have a 32 px click target even though they look 14 px wide.
- Follow `prefers-reduced-motion` as described in section 5.
- The examples dialog traps focus and returns it to the button that opened it.
- The footer's «Licencias» link has an accessible name and visible focus.
- Do not communicate anything only through a tooltip. The tooltip repeats the `aria-label`; pedagogical information belongs in the panel.

## 17. What not to design

- A home screen separate from the canvas.
- Accounts, avatars, scores, or stars.
- Sound when a lamp lights up. A classroom cannot have 30 lamps making noise.
- User-selectable color themes.
- More than one banner at a time.
- A settings page.

## 18. Visual completion criteria

Someone who has not seen the code should be able to look at the screen and say:

1. This is a notebook, not a generic node editor.
2. I know where the battery is and how to connect a wire.
3. When the lamp lights up, I understand why without reading a manual.
4. The text could be in a school textbook, not a dashboard.
