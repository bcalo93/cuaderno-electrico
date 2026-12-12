# Reporte de QA en navegador (T18)

- **Fecha:** 2026-12-07 (inicio ~23:10, hora local) — 2026-12-08 (cierre pasada la medianoche).
- **URL:** `http://127.0.0.1:5173/` — **puerto 5173** (estaba libre; no hizo falta usar otro).
- **Servidor:** `pnpm run dev --host 127.0.0.1 --port 5173`.
- **Herramienta:** `playwright-cli` (v0.1.25, disponible en el PATH), sesión fija `-s=circuito-qa`, navegador Chromium.
- **Viewport:** el de la herramienta (1280×720) salvo en el caso 7, donde se fijaron 1280×800, 900×800 y 390×844. En el caso 2 se dejó constancia del efecto del alto de la ventana.
- **Diálogos nativos:** no apareció ningún `window.alert` ni `window.confirm` en toda la sesión. Las confirmaciones de los ejemplos ocurren dentro del propio diálogo («Esto reemplaza lo que está en el cuaderno.», botones «Cancelar» / «Reemplazar»), como pide el diseño 15.

## Tabla de los nueve casos

| # | Caso | Estado | Detalle |
| --- | --- | --- | --- |
| 1 | Arranque | Pasado | Snapshot con «Circuito eléctrico» y la tarjeta «Bienvenido» (tutorial activo tras limpiar el almacenamiento). Consola sin errores. |
| 2 | Tutorial | **Fallido** | Con el tutorial activo, los bornes de los componentes agregados con clic quedan bajo la tarjeta del tutorial y el arrastre de cables no se puede completar. Ver «Fallos» y el defecto D1. |
| 3 | Ejemplos | Pasado | Serie y paralelo correctos en el panel; «Medir» con 0,9 A y 9 V; «Con interruptor» corta y repone la corriente; confirmación en el diálogo, nunca nativa. |
| 4 | Cortocircuito | Pasado | Banner con «Cortocircuito»; el snapshot no contiene `NaN`. |
| 5 | Inspector y deshacer | Pasado | Voltaje 9→12 y resistencia 100→22 Ω visibles en el inspector; «Deshacer» restaura el valor anterior. «Rotar» no aparece para un punto de unión. |
| 6 | Persistencia | Pasado | `circuito-electrico:v1` con JSON `version: 1`; tras recargar el circuito sigue en el lienzo y el tutorial no arranca solo. |
| 7 | Anchos | Pasado¹ | 1280×800 y 390×844 correctos. A 900×800 el riel mostraba los nombres cortados; corregido (arreglo 1) y repetido: solo símbolos, nombres accesibles intactos. |
| 8 | Movimiento reducido | Pasado | Con `reduce` activo, la corriente se dice con texto («Corriente circulando»); 0 partículas en movimiento y flecha estática por cable. |
| 9 | Accesibilidad mínima | Pasado | El snapshot expone los cinco controles de la barra; Esc cierra el diálogo de ejemplos; Tab llega a un control de la paleta. |

¹ Falló durante la ejecución por el defecto corregido en el arreglo 1; repetido después del arreglo: pasado.

## Fallos

### Caso 2 — Tutorial (fallido)

Comando que lo reproduce (a 1280×720, viewport por defecto de la herramienta):

```
playwright-cli -s=circuito-qa open http://127.0.0.1:5173
playwright-cli -s=circuito-qa localstorage-clear
playwright-cli -s=circuito-qa reload
playwright-cli -s=circuito-qa click <ref de «Empezar»>
playwright-cli -s=circuito-qa click <ref de «Pila»>
playwright-cli -s=circuito-qa click <ref de «Lámpara»>
playwright-cli -s=circuito-qa run-code "async page => { /* arrastre entre
   .react-flow__handle[data-handleid=b] de battery_1 y
   .react-flow__handle[data-handleid=a] de lamp_2 */ }"
```

Resultado: no se creó ningún cable, la barra siguió en «Circuito abierto» y el tutorial se quedó en «4 de 7».

Captura: `docs/qa/caso-2-1280x720.png` (los dos componentes no son visibles: quedan enteramente bajo la tarjeta del tutorial).

Causa: los componentes agregados con clic caen en el centro visible del lienzo (arquitectura 11) y la tarjeta del tutorial, anclada abajo al centro del lienzo (diseño 14), a 1280×720 cubre ese punto por completo. El mousedown del arrastre cae sobre la tarjeta, no sobre los bornes.

Diagnóstico posterior (no cuenta como paso del caso): tras pulsar «Ahora no» para retirar la tarjeta, el mismo arrastre entre bornes creó 2 cables y la barra pasó a «Corriente circulando» (inspector de la lámpara: «Encendida», 0,9 A y 9 V). El gesto de cableado funciona; el impedimento es la tarjeta sobre el punto de inserción.

### Caso 7 — Anchos (falló a 900×800, corregido)

Comando que lo reprodujo:

```
playwright-cli -s=circuito-qa resize 900 800
playwright-cli -s=circuito-qa screenshot --filename=docs/qa/caso-7-900x800.png
```

Resultado: el riel de 72 px mostraba los nombres de los ítems cortados («P», «R», «Lá»…) en vez de «solo el símbolo» (diseño 4).

Captura: `docs/qa/caso-7-900x800.png` (⚠ muestra el estado **previo** al arreglo 1; sirve como evidencia del fallo y como captura del ancho de 900×800).

## Errores de `playwright-cli console`

**0 errores** en toda la sesión. Avisos, repetidos en cada carga de página:

- `[INFO] Download the React DevTools for a better development experience…` (desarrollo, inofensivo).
- `[WARNING] React Flow: It seems like you are hiding the attribution. Please only do this when you are subscribed to React Flow Pro…`

Sobre el segundo: la ficha T18 indica que un aviso de la atribución de React Flow no falla ningún caso. Queda anotado como defecto menor (D5) porque la arquitectura 11 condiciona `hideAttribution` a que la licencia de la versión instalada lo permita.

## Arreglos hechos

1. **`src/editor/palette/Palette.tsx`** — En el riel de 72 px (768–1100 px) el nombre del ítem se seguía renderizando y salía cortado; el diseño 4 pide el riel «con solo el símbolo». Se oculta el nombre en ese rango (`md:max-[1100px]:hidden`) y se agrega `aria-label={spec.label}` al botón para no perder el nombre accesible al ocultar el texto (diseño 16 y caso 7: «sin perder los nombres accesibles»). El `title` con el nombre ya existía (diseño 4: «el nombre aparece en title y al foco»; al enfocar el control, el nombre accesible se expone a la tecnología de asistencia).
   Verificación: repetido el caso 7 a 900×800 (riel solo con símbolos; el snapshot conserva «Pila» … «Punto de unión» como nombres de los botones) y, al final de la sesión, `pnpm test` (110 pruebas), `pnpm run lint` y `pnpm run build`, los tres en cero.

No se aplicó ningún otro arreglo: los demás defectos encontrados exigen cambiar decisiones fijadas (arquitectura 11 / diseño 14) o agregar componentes, lo que las reglas de T18 prohíben.

## Defectos abiertos

- **D1 — La tarjeta del tutorial tapa el punto de inserción del clic en la paleta.** A alturas de ventana de ~720 px o menos, los componentes agregados con clic caen en el centro visible del lienzo y quedan bajo la tarjeta: no se ven, no se pueden mover, seleccionar ni cablear, y bloquea el paso 4 del tutorial («Cierra el circuito»). Captura: `docs/qa/caso-2-1280x720.png`. No se corrige porque el arreglo exige cambiar una decisión fijada: la inserción en el centro visible (arquitectura 11) o el anclaje de la tarjeta (diseño 14, «anclada abajo al centro del lienzo»). Posibles rumbos para el dueño del diseño: bajar la tarjeta cuando el paso pide cablear, insertar fuera de la tarjeta, o acotar la altura de la tarjeta.
  - **Resuelto.** El punto de inserción por clic se desplaza en pasos de 24 px hasta el primer lugar libre que la tarjeta no tapa, con holgura vertical para que el crecimiento de la tarjeta al cambiar de paso y la franja de estado (diseño 11) no lo vuelvan a cubrir; verificado en navegador a 1280×720: los bornes quedan libres y el tutorial completó el paso 4 «Cierra el circuito».
- **D2 — Los componentes agregados con clic se apilan y se tapan entre sí.** La regla «desplazado 24 px si ese punto está ocupado» (arquitectura 11) deja cajas que se solapan en su mayor parte: el segundo nodo tapa los bornes del primero, y un punto de unión (40×40 px) puede quedar completamente debajo de un nodo de 120×72 px, inalcanzable sin antes arrastrar otro componente (en el caso 5 hizo falta recargar la página para poder seleccionarlo). No se corrige porque el desplazamiento está fijado en la arquitectura.
  - **Resuelto.** «Ocupado» se interpreta como caja que se pisa con la de otro componente (no solo centro idéntico) y el desplazamiento de 24 px busca el primer lugar libre; en navegador, seis clics consecutivos dejaron cero solapes y un punto de unión volvió a ser seleccionable.
- **D3 — Sin acceso al inspector bajo 1100 px.** El diseño 4 pide, entre 768 y 1099 px, un botón «Detalles» en la barra superior que abra un panel superpuesto de 320 px, y bajo 768 px una hoja inferior al seleccionar algo. La app solo oculta la columna derecha (`hidden min-[1100px]:flex` en `src/ui/AppShell.tsx`): en ese rango y en móvil no se pueden ver lecturas, estado de la lámpara ni datos del elemento. No se corrige porque exige agregar componentes (botón, panel superpuesto, hoja inferior), prohibido por las reglas de arreglos.
  - **Resuelto.** Botón «Detalles» en la barra superior (768–1099 px) que abre el panel superpuesto de 320 px desde la derecha con cierre «Cerrar», y hoja inferior al seleccionar algo bajo 768 px (altura máxima 45 % del alto, con agarre de cierre); verificado en navegador a 900×800 y 390×844 con el inspector mostrando lecturas y estado.
- **D4 (menor) — Tamaño de los símbolos de la paleta en móvil.** El diseño 4 pide «símbolos de 44 px» en la paleta horizontal de menos de 768 px; los símbolos se renderizan a 36 px (`h-9 w-9` en `src/editor/palette/Palette.tsx`) en todos los tamaños. Hay que confirmar si «44 px» se refiere al símbolo o al área de clic (esta ya cumple los 44 px mínimos del diseño 16) antes de tocar algo.
  - **Resuelto.** Interpretación tomada: «44 px» es el símbolo (el diseño 4 dice «símbolos de 44 px» y el área de clic ya cumplía el mínimo de 44 px del diseño 16): bajo 768 px el glifo pasa a 44×44 px y el área de toque crece con él; el símbolo de 36 px del diseño 8 se conserva en escritorio. Verificado en navegador a 390×844.
- **D5 (menor) — Atribución de React Flow oculta.** La arquitectura 11 permite `proOptions={{ hideAttribution: true }}` solo si la licencia de la versión instalada lo permite; la versión instalada lo advierte como uso de React Flow Pro. Conviene decidir si se mantiene (requiere Pro) o se vuelve a mostrar la atribución.
  - **Resuelto.** Sin licencia Pro se quita `hideAttribution` y la atribución de React Flow vuelve a mostrarse; verificado en navegador (enlace «React Flow» visible y sin el aviso de consola).
- **D6 — Un circuito sin lazo cerrado se confundía con «ok en cero».** Una unión o un interruptor cerrado sin cables deja nodos flotantes: la matriz MNA vuelve singular y `simulate()` caía en el fallback de la arquitectura 8.5 (`zeroSolution`) con status `ok`; la barra decía «Corriente circulando» con todas las lecturas en 0 A mientras el banner mostraba el mensaje de circuito abierto. Esa mezcla confunde al alumno.
  - **Resuelto.** Decisión de la persona dueña del diseño: un circuito sin lazo cerrado cuenta como circuito abierto (status `open`, corrientes y brillo 0, sin `NaN`), nunca `ok` en cero; además, cada conjunto de nodos aislados de la referencia se aterriza antes de sellar la matriz, de modo que una pieza suelta sin cables lee 0 / «—» / brillo 0 sin tumbar un lazo sano (el caso mixto sigue simulando con el mensaje en `null`, no con el de abierto). Verificado con tests de dominio (pila + unión sin cables y pila + interruptor cerrado sin cables → `open` con mensaje de abierto; lazo sano + lámpara suelta → el lazo simula y la lámpara lee 0) y en navegador a 1280×720: la barra dice «Circuito abierto» con pila + unión sin cables y «Corriente circulando» con lazo sano + pieza suelta (la pieza suelta, «Apagada», 0 A y 0 V; la lámpara del lazo, «Encendida» con 0,9 A).

## Capturas

| Archivo | Contenido |
| --- | --- |
| `docs/qa/caso-2-1280x720.png` | Caso 2: los componentes agregados con clic, invisibles bajo la tarjeta del tutorial (falla D1). |
| `docs/qa/caso-7-1280x800.png` | Ancho 1280×800: paleta con nombres y columna derecha legibles. |
| `docs/qa/caso-7-900x800.png` | Ancho 900×800: el riel con los nombres cortados (estado previo al arreglo 1). |
| `docs/qa/caso-7-390x844.png` | Ancho 390×844: paleta horizontal con scroll y lienzo visible (390×512 px útiles). |

No se capturaron los demás casos por no ser necesarios según la ficha.

## Cierre

- Navegador cerrado con `playwright-cli -s=circuito-qa close`.
- Servidor de desarrollo detenido.
- Sin cambios en `package.json` ni en el lockfile; sin `playwright.config.ts` ni carpeta `e2e/`.
