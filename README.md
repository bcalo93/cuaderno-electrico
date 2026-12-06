# Circuito eléctrico

Simulador web de circuitos de corriente continua para estudiantes de secundaria. Se arman esquemas con drag and drop (pila, lámpara, resistencia, interruptor, medidores) y se ve la corriente, el brillo y si el circuito está en serie o en paralelo.

## Documentos

| Documento | Para qué |
| --- | --- |
| [docs/arquitectura.md](docs/arquitectura.md) | Stack, capas, modelo de dominio, motor de simulación y decisiones que no se reabren |
| [docs/diseno.md](docs/diseno.md) | Pedagogía, layout, símbolos, copy en español, tutorial y ejemplos |
| [docs/plan-implementacion.md](docs/plan-implementacion.md) | Tareas atómicas (T01–T18) para subagentes, una por vez |

Empieza por la arquitectura. No implementes fuera del plan.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, `@xyflow/react` 13, Zustand 5, Vitest. Dependencias con pnpm, nunca con npm. Simulación propia por análisis nodal modificado. Cada componente es un dato plano más una especificación en un catálogo; no hay jerarquía de clases. Sin backend.

## Versiones instaladas

| Paquete | Versión |
| --- | --- |
| `react` | 19.3.1 |
| `vite` | 8.4.1 |
| `tailwindcss` | 4.3.5 |
| `@xyflow/react` | 13.0.3 |
| `zustand` | 5.1.0 |
| `vitest` | 5.1.2 |

Instalado con pnpm 12.26.0 (`packageManager` fijado en `package.json`). Combinación estable para el peer de `typescript-eslint`: `typescript` 6.0.3 en lugar de 7.x, porque ese plugin pide `<6.1.0`.
