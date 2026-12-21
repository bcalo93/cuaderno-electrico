# Diseño

Cuaderno eléctrico forma parte de **Mesa de Ciencia**, una colección de laboratorios digitales para explorar las ciencias. La interfaz es un cuaderno de esquemas, no un CAD ni un juego. Un alumno de 13 a 17 años tiene que entender qué hacer sin que un docente explique la herramienta.

Si este documento y la arquitectura discrepan en comportamiento, gana la arquitectura. Si discrepan en copy, color o layout, gana este documento.

El dominio paraguas recomendado es `mesadeciencia.org`; queda pendiente de registro y de confirmar disponibilidad antes de publicar. La página raíz puede servir como catálogo y enlazar estaciones como circuitos y moléculas. El favicon común (`public/favicon.svg`) representa una mesa de laboratorio con conexiones, usando el acento teal y el papel de esta guía para identificar herramientas de distintas ciencias.

## 1. Principios

1. **El fenómeno antes que el instrumento.** La lámpara que enciende enseña más que un panel de números. Los números confirman lo que ya se vio.
2. **Un circuito es un dibujo cerrado.** Los cables son ortogonales, sobre papel cuadriculado, con bornes grandes. Si parece un diagrama del libro, el traslado es directo.
3. **Errores en voz baja.** Un circuito abierto no es un fallo del alumno. Es el estado normal a mitad de un ejercicio. El cortocircuito se explica y se dice cómo seguir.
4. **Pocas palabras.** Cada texto de ayuda cabe en dos frases. Los nombres son los del aula: pila, borne, lámpara, corriente, voltaje, resistencia, en serie, en paralelo.
5. **Se puede terminar sin el mouse.** Clic en la paleta agrega. Tab llega a los controles. El tutorial no exige un gesto que el trackpad no pueda hacer.
6. **Nada decorativo compite con el esquema.** Sin gradientes de marketing, sin mascota, sin confeti al encender la lámpara.

## 2. Quién lo usa

Estudiante de secundaria en un navegador de aula, a menudo Chromebook o tablet, a veces con teclado. Puede estar sin red después de abrir la página. No tiene cuenta. Puede no haber armado nunca un circuito.

El docente no tiene una vista propia. Si quiere mostrar serie y paralelo, abre los ejemplos.

## 3. Tono

Español neutro de Latinoamérica. Tuteo. Frases cortas. Presente. No se dice «usuario», ni «componente electrónico», ni «netlist». No se anima con signos de exclamación en cadena. Una exclamación en todo el tutorial, en el paso en que la lámpara enciende, es el máximo.

Correcto: «Arrastra una pila al cuaderno.»
Incorrecto: «¡Genial! ¡Agreguemos un componente de tipo batería a tu canvas!»

## 4. Layout

Escritorio, ancho ≥ 1100 px:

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

Medidas:

- Barra superior: 56 px, padding horizontal 20 px.
- Paleta: 220 px.
- Inspector: 300 px.
- Barra inferior del lienzo: 52 px.
- Lienzo: el resto. Fondo de papel, no un panel blanco flotando con sombra grande.

Entre 768 y 1099 px:

- La paleta se vuelve un riel de 72 px con solo el símbolo. El nombre se conserva como `title` y como nombre accesible del botón, aunque no se muestre en el riel.
- El inspector no está fijo. Un botón «Detalles» en la barra superior abre un panel superpuesto de 320 px desde la derecha, con cierre claro.

Menos de 768 px:

- Paleta horizontal bajo la barra superior, con scroll lateral, símbolos de 44 px.
- Inspector como hoja inferior al seleccionar algo, altura máxima 45 % del alto, con agarre de cierre.
- La tarjeta del tutorial queda arriba y centrada en el lienzo. Agregar con clic evita el área que cubre; se puede cerrar con «Ahora no».

El lienzo nunca queda con menos de 280 px de alto útil.

Pie de la aplicación, en todos los tamaños: franja de 44 px bajo el área de trabajo, sin superponerse al lienzo. Muestra `© 2026 Brahian Emmanuel Calo Suhr` y el enlace «Licencias», que abre la página legal en otra pestaña. Si la ventana es más baja que el contenido mínimo, se permite el desplazamiento vertical antes que reducir el lienzo de 280 px.

## 5. Sistema visual

Nombre interno: Cuaderno. Papel cálido, tinta oscura, un solo acento. El naranja está reservado a la corriente. No usarlo en botones.

### Color

| Token | Hex claro | Hex oscuro | Uso |
| --- | --- | --- | --- |
| `--paper` | `#f3efe4` | `#1b1915` | Fondo de la aplicación |
| `--sheet` | `#fbf8f1` | `#221f1a` | Lienzo |
| `--ink` | `#1c2430` | `#e9e3d3` | Texto y símbolos |
| `--ink-soft` | `#5c6570` | `#a49b88` | Texto secundario |
| `--line` | `#e4dccb` | `#312c24` | Cuadrícula menor y bordes |
| `--line-strong` | `#d3c8b0` | `#40392e` | Cuadrícula mayor y separadores |
| `--panel` | `#fffdf8` | `#28231c` | Paleta, inspector, tarjetas |
| `--accent` | `#0f6e6b` | `#3bb3aa` | Botones primarios, selección, foco |
| `--accent-ink` | `#ffffff` | `#052a27` | Texto sobre acento |
| `--current` | `#e08a00` | `#f5a623` | Cables con corriente y puntos de flujo |
| `--wire` | `#8d8476` | `#a89e8a` | Cable sin corriente |
| `--glow` | `#ffb020` | `#ffc24d` | Halo de la lámpara |
| `--danger` | `#9d3b3b` | `#e07a6a` | Banner de cortocircuito |
| `--danger-bg` | `#f8e8e4` | `#3a2621` | Fondo de ese banner |
| `--info` | `#245c73` | `#7fb3c7` | Banner de circuito abierto |
| `--info-bg` | `#e7f0f4` | `#203038` | Fondo de ese banner |
| `--shadow` | `0 1px 0 rgba(28,36,48,.06)` | `0 1px 0 rgba(0,0,0,.45)` | Sombra única |
| `--overlay` | `rgba(28,36,48,.35)` | `rgba(0,0,0,.6)` | Velo del diálogo de ejemplos |

El modo oscuro se activa con la preferencia del sistema (`prefers-color-scheme`), sin toggle: es la misma metáfora del cuaderno invertida — tinta clara sobre papel cálido oscuro. El naranja sigue reservado a la corriente. El acento teal se aclara para conservar contraste sobre el fondo oscuro, y por eso `--accent-ink` se invierte a oscuro.

No introducir otra paleta. No usar violeta. El positivo de la pila se marca con el signo `+` en `--ink`, no con un rojo decorativo. El negativo, con `−`.

### Tipografía

- Interfaz: Nunito, pesos 400, 600 y 700. Tamaño base 16 px. Interlineado 1.45.
- Lecturas y valores editables: IBM Plex Mono, 15 px.
- Título de la barra: Nunito 700, 18 px.
- No usar otra familia. Cargar ambas con `@fontsource`, pesos justos, no el paquete completo si el paquete por peso existe (`@fontsource/nunito/600.css`, etc.).

### Espaciado y forma

Escala de 4 px. Radios: 8 px en tarjetas y botones, 999 px solo en el punto de unión y en los bornes. Sombras: una, `0 1px 0 rgba(28, 36, 48, 0.06)`. Nada de sombras difusas grandes.

Foco visible: anillo de 2 px `--accent` con offset de 2 px. No quitar `outline` sin reemplazo.

### Cuadrícula del lienzo

Líneas cada 16 px en `--line`, y cada 80 px en `--line-strong`, opacidad completa pero colores ya suaves. No usar puntos. Es papel cuadriculado de escuela.

### Movimiento

- Los puntos de corriente recorren el cable. Sin rebote, sin easing llamativo.
- Abrir un panel: 120 ms, opacidad y un desplazamiento de 4 px. No más.
- `prefers-reduced-motion: reduce`: sin puntos viajando. En su lugar, una flecha estática sobre el cable, apuntando al sentido de la corriente. El brillo de la lámpara permanece, porque es información, no adorno.

## 6. Símbolos

Todos en un SVG de `120×72`, centro en `(60, 36)`, trazo `--ink` de 2 px, puntas redondeadas, fondo transparente. Los bornes son círculos de 7 px de radio visual y 16 px de área de clic, centro en los extremos: `(8, 36)` y `(112, 36)`, que equivalen a las coordenadas locales `(-52, 0)` y `(52, 0)`. Color del borne: `--panel` con borde `--ink`. Cuando acepta una conexión en curso, el borde pasa a `--accent` y el radio visual a 9 px.

La unión es la excepción: caja `40×40`, un disco de 8 px en el centro, cuatro bornes en cruz a 16 px del centro.

Si el nodo no es una unión, una etiqueta en Nunito 600 de 12 px, color `--ink-soft`, que no participa del área de arrastre de los bornes. Normalmente queda debajo del símbolo; al rotar, su posición acompaña el giro (90° a la izquierda, 180° arriba, 270° a la derecha) y el texto permanece horizontal:

| Tipo | Etiqueta bajo el símbolo |
| --- | --- |
| Pila | el voltaje, `9 V` |
| Resistencia | la resistencia, `100 Ω` |
| Lámpara | nada. El brillo habla. En el inspector, «encendida» o «apagada» |
| Interruptor | `cerrado` o `abierto` |
| Amperímetro | la lectura, o `—` |
| Voltímetro | la lectura, o `—` |

### Pila

Línea horizontal de `(8, 36)` a `(44, 36)`. Placa corta, la negativa, en `x = 48`, de `y = 28` a `y = 44`, trazo 2. Hueco. Placa larga, la positiva, en `x = 58`, de `y = 22` a `y = 50`, trazo 3.5. Línea de `(62, 36)` a `(112, 36)`. Signo `−` junto a la placa corta, signo `+` junto a la larga, 11 px, Nunito 700.

### Resistencia

Rectángulo IEC de `36×18` centrado en `(60, 36)`. Líneas desde los bornes hasta el rectángulo. Sin zigzag.

### Lámpara

Círculo de radio 14 en el centro. Dos diagonales de esquina a esquina del cuadrado inscrito, como la cruz de filamento de los libros. Líneas desde los bornes hasta el círculo. Halo: círculo de radio 22, relleno `--glow`, opacidad igual al brillo, `feGaussianBlur` con desviación 4, detrás del símbolo. Si está apagada o quemada, el halo no se renderiza. Si se quema, el vidrio muestra una grieta `--danger` y el título «Lámpara quemada»; la rama queda abierta. Quitarla y agregar otra es la única forma de restaurarla.

### Interruptor

Borne izquierdo unido a un punto de apoyo en `(46, 36)`. Si está cerrado, una línea hasta `(78, 36)` y de ahí al borne derecho. Si está abierto, la línea del apoyo va a `(74, 22)` y hay un hueco visible hasta el borne derecho, que conserva un tocón de 10 px. El área de la palanca es un botón de al menos 32 px. Clic en la palanca alterna el estado y no inicia un arrastre. Clic en el resto del nodo selecciona.

### Amperímetro y voltímetro

Círculo de radio 16. Letra `A` o `V` en Nunito 700, 16 px, centrada. Líneas hasta los bornes.

### Punto de unión

Disco de 8 px. Si tiene tres o más cables, el disco pasa a 10 px y a `--ink` sólido, para que se lea como el punto de soldadura de un esquema. Con menos de tres, el disco es `--ink-soft`. Esto también se aplica a un borne normal de otro componente cuando tiene dos o más cables: el borne se rellena de `--ink`.

### Set realista

Hay dos ilustraciones. El esquema de esta sección es el valor por defecto. El otro set dibuja el mismo componente como objeto de laboratorio: pila cilíndrica, resistencia de bandas, bombilla, interruptor de cuchilla, medidores de aguja y un empalme. Se cambia desde la paleta, en el grupo «Ilustración», con «Esquema» y «Real».

No es otra paleta de color y no es una protoboard. Los bornes, las etiquetas, el brillo, la lámpara quemada y el hueco del interruptor abierto siguen las reglas de esta sección. La barra de la pila se llena horizontalmente con el voltaje actual frente al máximo de 24 V. Las agujas indican la lectura actual en escalas de 0–2 A y 0–24 V; el valor exacto sigue debajo del símbolo. Las bandas de la resistencia no codifican el valor.

### Selección

Anillo de 2 px `--accent`, radio 10 px, a 4 px del borde del nodo. No cambiar el color del símbolo a azul.

## 7. Cables

Ortogonales, esquinas con radio 8 px. Trazo 2.5 px.

- Sin corriente apreciable (`|I| < 0.01` A): color `--wire`.
- Con corriente: color `--current`, ancho `2.5 + min(|I|, 1.5)` px.
- Seleccionado: trazo `--accent`, más un segundo trazo `--accent-ink` de 1 px por el centro para que se distinga del acento de los nodos.

Sentido: si la corriente de `source` hacia `target` es positiva, los puntos viajan de `source` a `target`. Si es negativa, al revés. Tres puntos por cable, separados un tercio del camino. Duración de una vuelta: `clamp(0.8 / max(|I|, 0.05), 0.45, 3.5)` segundos, lineal.

Si dos cables unen los mismos dos componentes, el segundo se desplaza 36 px para que el lazo se vea. Sin ese desplazamiento, el primer circuito del tutorial parece un solo cable.

Un cable a medio arrastrar usa `--accent` punteado. Si el destino es inválido, el punteado pasa a `--danger` y soltar no crea nada. No hay diálogo de error.

Clic en un cable lo selecciona. `Delete` o `Backspace` lo borra, igual que un componente seleccionado.

## 8. Paleta

Lista vertical. Cada ítem es un botón de 44 px de alto mínimo, ancho completo, alineado a la izquierda, con el símbolo en miniatura a 36 px y el nombre:

1. Pila
2. Resistencia
3. Lámpara
4. Interruptor
5. Amperímetro
6. Voltímetro
7. Punto de unión

Texto de ayuda bajo el título de la paleta, 13 px, `--ink-soft`: «Arrastra al cuaderno o haz clic para agregar.»

El arrastre muestra el símbolo al 80 % de opacidad, anclado al puntero. Al soltar sobre el lienzo, el componente aparece snapeado a la cuadrícula. Al soltar fuera, no pasa nada.

No hay más componentes. No hay buscador.

El nombre de cada ítem sale de `spec.label` en el catálogo de la arquitectura, sección 7.6. Esta lista fija el orden y el texto. No se copia a un segundo arreglo de strings en la paleta.

## 9. Inspector

Visible solo con una selección. Sin selección, muestra el panel «Qué está pasando» ocupando toda la columna, más una línea: «Selecciona un elemento para ver sus datos.»

Título: la etiqueta, editable al clic, input sin caja hasta que recibe foco. Debajo, el tipo en `--ink-soft`, que es `spec.label`: «Pila», «Lámpara», «Punto de unión».

Los campos no se escriben a mano en el inspector. Se renderizan desde `spec.fields`, en el orden de esta tabla. Límites, unidades y notas viven en el spec. Esta tabla es el contrato de qué debe contener ese spec. El estado de la lámpara («Apagada», «Encendida», «Muy brillante» o «Quemada») es el campo `lamp-status`: el texto lo pone la vista según la simulación.

Campos, en este orden:

| Selección | Campos |
| --- | --- |
| Pila | Voltaje, en V. Slider y número. |
| Resistencia | Resistencia, en Ω. Slider logarítmico y número. |
| Lámpara | Resistencia, tensión nominal y una línea de estado: «Apagada», «Encendida», «Muy brillante» o «Quemada». |
| Interruptor | Un botón ancho: «Abrir» o «Cerrar», según el estado actual. También se acciona desde el lienzo. |
| Amperímetro | Solo la lectura, en grande, mono. Texto fijo: «Se conecta en serie.» |
| Voltímetro | Solo la lectura. Texto fijo: «Se conecta en paralelo.» |
| Punto de unión | «Los cables que llegan aquí quedan unidos.» Sin campos. |
| Cable | «Cable». Botón «Quitar cable». Sin resistencia editable. |

Debajo de los campos, si la simulación tiene lectura de esa rama: corriente y voltaje en mono, etiqueta en Nunito. Ejemplo: `0,45 A` y `4,5 V`.

Sliders con el mínimo y el máximo de la arquitectura. El número se puede tipear; al perder foco se recorta al rango. No mostrar notación científica.

Botón «Rotar» duplicado aquí y en la barra, porque en una tablet la barra puede quedar lejos. No se muestra para la unión ni para un cable.

## 10. Barra del lienzo

De izquierda a derecha, botones de icono con `aria-label` y tooltip:

| Botón | aria-label | Atajo |
| --- | --- | --- |
| Deshacer | Deshacer | Ctrl+Z / ⌘Z |
| Rehacer | Rehacer | Ctrl+Shift+Z / ⌘⇧Z, y Ctrl+Y |
| Rotar | Rotar | R, si hay un componente seleccionado |
| Borrar | Borrar selección | Delete / Backspace |
| Limpiar | Limpiar el cuaderno | ninguno |

A la derecha, un estado en texto, no un spinner:

| Estado | Texto |
| --- | --- |
| `empty` | Sin circuito |
| `no-source` | Falta una pila |
| `open` | Circuito abierto |
| `short` | Cortocircuito |
| `ok` | Corriente circulando |

El estado `ok` usa `--accent`. `short` usa `--danger`. El resto usa `--ink-soft`. No parpadea.

Zoom: los controles nativos de React Flow se ocultan. En la barra, «−», un porcentaje, «+» y «Ajustar». Ajustar llama a `fitView` con padding 0.2. Rueda y pellizco siguen activos.

La atribución integrada de React Flow permanece visible en su ubicación predeterminada en desarrollo y producción.

## 11. Banners

Una sola franja sobre el lienzo, dentro de su columna, no un modal.

- Cortocircuito: fondo `--danger-bg`, texto `--danger`, icono `Unplug` de lucide. Texto de la arquitectura, sección 8.3.
- Circuito abierto: fondo `--info-bg`, texto `--info`, icono `Info`. Texto de la arquitectura, sección 8.5. No se muestra en los pasos 1, 2 y 3 del tutorial (índices 0, 1 y 2), para no regañar a quien todavía no conectó nada. Desde el paso 4, sí se muestra si el circuito sigue abierto.
- Advertencia de medidor: misma franja info, con el texto de la arquitectura, sección 8.8. Si hay cortocircuito, el cortocircuito gana y esta no se muestra.

Sin `window.alert`, sin toast stack, sin snackbar.

## 12. Estado vacío

Con cero componentes y el tutorial inactivo, en el centro del lienzo, sin tapar la cuadrícula por completo:

- Un esquema fantasma, trazos `--line-strong`, de una pila y una lámpara unidas por un lazo punteado. SVG inline, no una imagen.
- Título: «Arma tu primer circuito»
- Línea: «Arrastra una pila y una lámpara, y únelas con dos cables.»
- Botón primario: «Iniciar tutorial»

Desaparece en cuanto hay un componente.

## 13. Panel «Qué está pasando»

Siempre visible en la columna derecha, debajo del inspector, o arriba del todo si nada está seleccionado. Título fijo: «Qué está pasando».

Cuerpo según `explanation.kind`. Los números van en mono, dentro de la frase.

| Kind | Título interno, no se muestra | Cuerpo |
| --- | --- | --- |
| `empty` | — | «Cuando armes un circuito, aquí vas a ver si está en serie, en paralelo o abierto.» |
| `no-source` | — | «Agrega una pila. Sin ella no hay quien empuje la corriente.» |
| `short` | — | El mismo texto del banner. |
| `open` | — | «El circuito está abierto: la corriente no tiene un camino de vuelta. Une los bornes que faltan. Un interruptor abierto también corta el camino.» |
| `simple` | — | «Circuito cerrado. La corriente sale del borne positivo de la pila y vuelve al negativo. La pila entrega {I}.» |
| `series` | — | «Estas lámparas están en serie: es el mismo camino, así que las recorre la misma corriente ({I}). El voltaje de la pila se reparte entre ellas, y por eso brillan menos que solas.» |
| `parallel` | — | «Estas lámparas están en paralelo: cada una tiene su propio camino y recibe el mismo voltaje ({V}). La pila entrega la suma de las corrientes ({I}).» |
| `mixed` | — | «Hay lámparas en serie y lámparas en paralelo. En el tramo en serie la corriente es la misma. En el tramo en paralelo el voltaje es el mismo.» |

`{I}` es la corriente de la primera pila, valor absoluto, formateada. `{V}` es el voltaje de la pila. Si la detección de serie o paralelo no involucra lámparas sino solo resistencias, usar los mismos textos reemplazando «lámparas» por «resistencias». Si hay mezcla de lámparas y resistencias en el grupo, decir «componentes».

No mencionar la ley de Ohm por nombre en este panel. Si se selecciona una resistencia, el inspector ya muestra V e I, y eso alcanza.

## 14. Tutorial

Tarjeta de 360 px de ancho máximo, anclada abajo al centro del lienzo, a 16 px de la barra inferior en escritorio; en menos de 768 px queda arriba y centrada. Fondo `--panel`, borde `--line-strong`, radio 8. No bloquea clics al lienzo: no hay overlay oscuro. El elemento que toca el paso, si se puede señalar, recibe un anillo `--accent` pulsante de 1.5 s. Con `prefers-reduced-motion`, el anillo queda fijo.

Partes de la tarjeta: un contador «2 de 7», título, cuerpo, y un botón. El botón dice «Seguir» solo si la condición es `ack` o si la condición de acción ya se cumplió. Si todavía no, el botón no está y en su lugar se lee «Te espero» en `--ink-soft`. A los 40 s sin cumplir, esa línea se reemplaza por el texto de ayuda del paso.

Se puede cerrar con «Ahora no». Eso deja `tutorial.active` en falso y no marca completado. «Tutorial» en la barra lo retoma en el paso guardado. Al completarlo, el botón de la barra dice «Ver tutorial» y lo reinicia desde el paso 1, sobre el circuito actual, sin borrarlo.

Primera visita, circuito vacío: el tutorial arranca solo. Si hay un circuito guardado, no arranca solo.

### Pasos

El campo `target` es un `data-tour` que la UI debe renderizar.

**1. `ack`.** Target: ninguno.
Título: Bienvenido
Cuerpo: Un circuito es un camino cerrado. Vas a armar uno en el cuaderno y a ver circular la corriente.
Botón: Empezar

**2. `count` pila ≥ 1.** Target: `palette-battery`.
Título: Coloca una pila
Cuerpo: Arrastra la pila al cuaderno, o haz clic en ella. El borne con el signo más es el positivo.
Ayuda: La pila es el primer elemento de la paleta.

**3. `count` lámpara ≥ 1.** Target: `palette-lamp`.
Título: Coloca una lámpara
Cuerpo: Arrastra una lámpara cerca de la pila. Todavía no enciende: falta el camino.
Ayuda: La lámpara está en la paleta, debajo de la resistencia.

**4. `lampLit`.** Target: ninguno. El anillo, si se implementa uno solo, va al lienzo.
Título: Cierra el circuito
Cuerpo: Arrastra desde un borne de la pila hasta un borne de la lámpara. Después une los otros dos bornes. Hacen falta dos cables, ida y vuelta.
Ayuda: Si sueltas el cable en el vacío, no se conecta. Tiene que terminar sobre un circulito.

**5. `ack`.** Se alcanza solo cuando el paso 4 ya se cumplió.
Título: La lámpara encendió
Cuerpo: Los puntos naranjas son la corriente. Salen del borne positivo y vuelven al negativo. Si abres el camino, se apagan.
Botón: Seguir

**6. `count` interruptor ≥ 1.** Target: `palette-switch`.
Título: Agrega un interruptor
Cuerpo: Arrastra un interruptor al cuaderno. Sirve para cortar el camino sin borrar los cables.
Ayuda: Está debajo de la lámpara, en la paleta.

**7. `switchToggled`.** Target: ninguno.
Título: Ábrelo y ciérralo
Cuerpo: Haz clic en la palanca del interruptor. Solo apaga la lámpara si está en el mismo camino que ella. Si no pasa nada, mira el ejemplo Con interruptor.
Ayuda: El clic es sobre la palanca, no sobre el nombre.
Botón, una vez accionado: Terminar

Al terminar, `completed` pasa a verdadero y la tarjeta se reemplaza por una de cierre, un solo `ack` visual que no cuenta en el «7»:

Título: Ya puedes seguir solo
Cuerpo: Prueba los ejemplos de serie y de paralelo. La diferencia se ve en el brillo.
Botón: Ver ejemplos

Ese botón abre el diálogo de ejemplos y cierra la tarjeta.

## 15. Ejemplos

Diálogo centrado, 480 px, título «Ejemplos», cierre con Esc y con un botón «Cerrar». Lista de cinco filas. Cada fila: nombre, una frase, botón «Abrir».

Si el circuito actual tiene al menos un componente, abrir pide confirmación en el mismo diálogo, no en `window.confirm`: «Esto reemplaza lo que está en el cuaderno.» Botones «Cancelar» y «Reemplazar».

Coordenadas en centros, ya sobre la cuadrícula de 16. Rotación 0 salvo que se indique. Ids estables, con prefijo `exN_`, para que los tests y el tutorial puedan referirse a ellos. Después de cargar, llamar `seedIds`.

Valores no indicados usan el default de la arquitectura.

### Una lámpara

Frase: Una pila, una lámpara y dos cables. El circuito más chico que enciende.

- `ex1_bat` pila en (240, 280)
- `ex1_lamp` lámpara en (480, 280)
- cable de `ex1_bat.b` a `ex1_lamp.a`
- cable de `ex1_lamp.b` a `ex1_bat.a`

Los dos cables unen el mismo par de componentes. El lienzo debe separar sus trazos 36 px, uno hacia arriba y otro hacia abajo, para que se vea el lazo.

### Con interruptor

Frase: El interruptor corta la corriente sin desarmar nada. Ábrelo y mira la lámpara.

- `ex2_bat` pila en (200, 200)
- `ex2_sw` interruptor en (400, 200), cerrado
- `ex2_lamp` lámpara en (600, 200)
- `ex2_j1` unión en (600, 360)
- `ex2_j2` unión en (200, 360)
- cables: bat.b → sw.a, sw.b → lamp.a, lamp.b → j1.n, j1.w → j2.e, j2.n → bat.a

### Dos lámparas en serie

Frase: Un solo camino. Las dos brillan menos y las recorre la misma corriente.

- `ex3_bat` pila en (160, 200)
- `ex3_l1` lámpara en (360, 200)
- `ex3_l2` lámpara en (560, 200)
- `ex3_j1` unión en (560, 360)
- `ex3_j2` unión en (160, 360)
- cables: bat.b → l1.a, l1.b → l2.a, l2.b → j1.n, j1.w → j2.e, j2.n → bat.a

### Dos lámparas en paralelo

Frase: Dos caminos. Cada lámpara brilla como si estuviera sola, y la pila entrega el doble de corriente.

- `ex4_bat` pila en (180, 260)
- `ex4_jl` unión en (340, 260)
- `ex4_l1` lámpara en (500, 140)
- `ex4_l2` lámpara en (500, 380)
- `ex4_jr` unión en (660, 260)
- cables: bat.b → jl.w, jl.n → l1.a, jl.s → l2.a, l1.b → jr.n, l2.b → jr.s, jr.w → bat.a

`jr.w` a `bat.a` cruza el esquema. Es aceptable. No agregar más uniones de las listadas.

### Medir

Frase: El amperímetro va en el camino. El voltímetro se conecta a los dos bornes de lo que quieres medir.

- `ex5_bat` pila 9 V en (140, 200)
- `ex5_amm` amperímetro en (300, 200)
- `ex5_lamp` lámpara en (480, 200)
- `ex5_volt` voltímetro en (480, 80), rotación 0
- `ex5_j1` unión en (480, 340)
- `ex5_j2` unión en (140, 340)
- cables de potencia: bat.b → amm.a, amm.b → lamp.a, lamp.b → j1.n, j1.w → j2.e, j2.n → bat.a
- cables del voltímetro: volt.a → lamp.a, volt.b → lamp.b

Lecturas esperadas, a 2 decimales: amperímetro cerca de 0,90 A, voltímetro cerca de 9 V. Si el implementador obtiene eso, el ejemplo está bien cableado.

## 16. Accesibilidad

- Todo control tiene nombre accesible en español. Los botones de solo icono usan `aria-label`, no `title` como único nombre.
- El estado del circuito es texto, no solo color.
- La lámpara encendida no se comunica solo con el halo: el inspector dice «Encendida».
- Contraste mínimo: texto `--ink` sobre `--paper` y sobre `--panel`. El acento blanco sobre `#0f6e6b` solo en botones de 16 px o más.
- Tamaño de clic mínimo 44 px en paleta, barra e interruptor. Los bornes tienen área de clic de 32 px aunque se vean de 14.
- `prefers-reduced-motion` como en la sección 5.
- El diálogo de ejemplos atrapa el foco y lo devuelve al botón que lo abrió.
- El enlace «Licencias» del pie tiene nombre accesible y foco visible.
- No comunicar nada solo con un tooltip. El tooltip repite el `aria-label`; la información didáctica está en el panel.

## 17. Qué no diseñar

- Pantalla de inicio distinta del lienzo.
- Cuentas, avatares, puntajes, estrellas.
- Sonido al encender. Un aula no puede tener 30 lámparas sonando.
- Temas de color elegibles.
- Más de un banner a la vez.
- Una página de ajustes.

## 18. Criterio visual de terminado

Alguien que no vio el código, mirando la pantalla, puede decir:

1. Esto es un cuaderno, no un editor de nodos genérico.
2. Sé dónde está la pila y cómo se conecta un cable.
3. Cuando la lámpara enciende, entiendo por qué sin leer un manual.
4. El texto podría estar en un libro de la escuela, no en un dashboard.
