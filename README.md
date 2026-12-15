# Circuito eléctrico

Simulador web de circuitos de corriente continua para estudiantes de secundaria. Se arman esquemas con drag and drop (pila, lámpara, resistencia, interruptor, medidores) y se ve la corriente, el brillo y si el circuito está en serie o en paralelo.

## Uso

El gestor de paquetes es **pnpm**. No se usa npm, yarn ni bun: ni para instalar, ni para correr scripts, ni para tocar el lockfile.

```sh
pnpm install      # instalar dependencias (Node.js 22 o más)
pnpm run dev             # servidor de desarrollo en http://localhost:5173
pnpm test                # tests con Vitest (dominio + UI)
pnpm test:ui             # solo tests de UI con jsdom
pnpm run test:coverage   # cobertura con umbrales
pnpm run lint            # ESLint (incluye Prettier) sobre src/ y la configuración
pnpm run format          # Prettier --write .
pnpm run format:check    # verifica el formato sin escribir
pnpm run build           # build estático en dist/ (tsc -b && vite build)
```

Para arrancar: instala, corre `pnpm run dev` y abre la URL que imprime Vite. Las decisiones de stack, modelo y motor están en [docs/arquitectura.md](docs/arquitectura.md) (sección 15, ADRs); lo que se ve en pantalla está en [docs/diseno.md](docs/diseno.md).

## Documentos

| Documento                                                  | Para qué                                                                            |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [docs/arquitectura.md](docs/arquitectura.md)               | Stack, capas, modelo de dominio, motor de simulación y decisiones que no se reabren |
| [docs/diseno.md](docs/diseno.md)                           | Pedagogía, layout, símbolos, copy en español, tutorial y ejemplos                   |
| [docs/plan-implementacion.md](docs/plan-implementacion.md) | Tareas atómicas (T01–T18) para subagentes, una por vez                              |
| [docs/plan-set-realista.md](docs/plan-set-realista.md)     | Set pictórico: assets ya dibujados y tareas R1–R3 para enchufarlos                  |

Empieza por la arquitectura. No implementes fuera del plan.

## Fuera de alcance

Para el próximo agente: esto no entra, ni como «mientras estamos» (arquitectura 2).

- Corriente alterna, capacitores, bobinas, diodos, transistores y circuitos integrados.
- Motor SPICE, netlists de fabricante, análisis transitorio o frecuencial.
- Protoboard fotográfica: el modelo mental es el esquema, no el laboratorio físico.
- Cuentas, clases, backend, base de datos, sincronización en la nube, colaboración en tiempo real, exportación a PDF o modo docente con monitoreo de alumnos.
- Aplicación de escritorio o móvil nativa: el objetivo de despliegue es un build estático (`vite build`).

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, `@xyflow/react` 13, Zustand 5, Vitest (entorno `node` y `jsdom` con Testing Library) y Prettier integrado en ESLint. Dependencias con pnpm, nunca con npm. Simulación propia por análisis nodal modificado. Cada componente es un dato plano más una especificación en un catálogo; no hay jerarquía de clases. Sin backend.

## Versiones instaladas

| Paquete                       | Versión |
| ----------------------------- | ------- |
| `react`                       | 19.3.1  |
| `vite`                        | 8.4.1   |
| `tailwindcss`                 | 4.3.5   |
| `@xyflow/react`               | 13.0.3  |
| `zustand`                     | 5.1.0   |
| `vitest`                      | 5.1.2   |
| `@vitest/coverage-v8`         | 5.1.2   |
| `@testing-library/react`      | 16.3.3  |
| `@testing-library/user-event` | 14.6.15 |
| `jsdom`                       | 31.3.0  |
| `prettier`                    | 3.10.3  |

Instalado con pnpm 12.26.0 (`packageManager` fijado en `package.json`). Combinación estable para el peer de `typescript-eslint`: `typescript` 6.0.3 en lugar de 7.x, porque ese plugin pide `<6.1.0`.
