# Cuaderno eléctrico

Herramienta educativa de **Mesa de Ciencia**: un simulador web de circuitos de corriente continua para estudiantes de secundaria. Permite armar circuitos con pilas, resistencias, lámparas, interruptores y medidores; observar corriente y brillo; y explorar serie y paralelo con un tutorial y cinco ejemplos. Incluye ilustraciones esquemáticas y realistas, y guarda el circuito localmente en el navegador.

El dominio paraguas recomendado para la colección es `mesadeciencia.org`; su registro y disponibilidad deben confirmarse antes de publicar.

## Inicio rápido

Requiere Node.js 22 o superior. El gestor de paquetes es **pnpm 12.26.0**, fijado en `package.json`.

```sh
pnpm install
pnpm run dev
```

Abre la URL que imprime Vite. Los comandos disponibles son:

| Comando                  | Uso                                                      |
| ------------------------ | -------------------------------------------------------- |
| `pnpm test`              | Tests de dominio y de interfaz                           |
| `pnpm test:ui`           | Solo los tests de interfaz (`jsdom`)                     |
| `pnpm run test:coverage` | Tests con reporte y umbrales de cobertura                |
| `pnpm run lint`          | ESLint, incluido el formato de Prettier                  |
| `pnpm run format`        | Aplicar el formato                                       |
| `pnpm run format:check`  | Verificar el formato                                     |
| `pnpm run build`         | Compilar TypeScript y generar la SPA estática en `dist/` |

## Documentación

| Documento                                    | Para qué                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                       | Documentos de referencia y criterios de terminado                      |
| [docs/arquitectura.md](docs/arquitectura.md) | Alcance, capas, modelo, simulación, persistencia y decisiones cerradas |
| [docs/diseno.md](docs/diseno.md)             | Interfaz, símbolos, copy en español, tutorial y ejemplos               |

La arquitectura define el alcance y las reglas técnicas; el diseño define la presentación y los textos visibles. El alcance fuera de v1 está en la sección 2 de la arquitectura.

## Licencia y recursos

El código y los recursos originales de Cuaderno eléctrico se ofrecen bajo la
[PolyForm Noncommercial License 1.0.0](LICENSE), con un permiso educativo adicional definido por el
titular. Cubre actividades de enseñanza y aprendizaje de instituciones, docentes, tutores y grupos
formales o informales, incluidos cursos pagos independientes y sin importar la fuente de
financiación. No autoriza vender el software por separado ni usarlo comercialmente fuera de la
educación. El texto completo también se sirve junto con la aplicación en
[`public/LICENSE.txt`](public/LICENSE.txt).

Los recursos visuales propios incluyen [`public/favicon.svg`](public/favicon.svg) y los símbolos SVG
dibujados en `src/editor/nodes/symbols.tsx` y `src/editor/nodes/realistic.tsx`. No se encontraron
imágenes ni fuentes externas: las fuentes tipográficas y los iconos que sí se distribuyen vienen de
dependencias npm.

Las dependencias de producción conservan sus licencias originales. Sus avisos y textos completos
están en [`public/THIRD_PARTY_NOTICES.txt`](public/THIRD_PARTY_NOTICES.txt), también accesibles
desde [la página de licencias](public/licenses.html) de la aplicación. Tras actualizar dependencias,
regenera el inventario con `pnpm run licenses:generate`.

## Stack y versiones instaladas

React 19, TypeScript, Vite, Tailwind CSS 4, `@xyflow/react` 13, Zustand 5, Vitest, Testing Library y Prettier integrado en ESLint. La simulación propia usa análisis nodal modificado. Los componentes son datos planos descritos por un catálogo; no hay backend.

| Paquete                          | Versión |
| -------------------------------- | ------- |
| `react`                          | 19.3.1  |
| `typescript`                     | 6.0.3   |
| `vite`                           | 8.4.1   |
| `tailwindcss`                    | 4.3.5   |
| `@xyflow/react`                  | 13.0.3  |
| `zustand`                        | 5.1.0   |
| `vitest` y `@vitest/coverage-v8` | 5.1.2   |
| `@testing-library/react`         | 16.3.3  |
| `@testing-library/user-event`    | 14.6.15 |
| `jsdom`                          | 31.3.0  |
| `prettier`                       | 3.10.3  |
