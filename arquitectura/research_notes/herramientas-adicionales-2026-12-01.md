# Herramientas adicionales: revisión de la tabla de 16 tecnologías

Hecha el 1-dic-2026 en la rama `investigacion/stack`. Revisa la tabla «Tecnologías
que incorporaría y no aparecen en la propuesta» contra el stack de
`stack-desde-cero-2026-12-01.html`, que parte desde cero con web, app para
Android e iOS y servidor. Dice qué se suma, qué se ajusta y qué se reemplaza.

## Cómo leer las cifras

| Nivel | Qué quiere decir |
|---|---|
| **medido** | Lo midió esta revisión con el código de `bench/herramientas/` |
| **leído** | Leído en el registro de npm (versión, fecha, licencia, lo que exporta un paquete) |
| **extracto** | Visto en el resumen de un buscador sobre una página primaria, sin abrir la página |
| **sin confirmar** | No se encontró fuente o las fuentes se contradicen |

## Veredicto

1. **Nueve de las dieciséis ya estaban** en «Stack desde cero»: Zod, pnpm, Turborepo, React Native con Expo, TanStack Router, Table y Virtual, Vitest y Sentry. La tabla parece haberse escrito sobre una versión anterior.
2. **Cinco se suman**: OpenAPI, Testcontainers, GitHub Actions, OpenTelemetry y Biome. Dos de ellas con un ajuste: OpenAPI sin generar código y OpenTelemetry a través de Sentry al principio.
3. **Una se reemplaza**: decimal.js por dinero.js 2. La necesidad es real y de prioridad alta; la herramienta no es la mejor para dinero.
4. **Una se posterga**: Storybook. Sirve cuando el sistema de diseño crece o entra otra persona, no en la primera semana.
5. **Vitest no es «una alternativa a node:test»**: desde cero es la herramienta de pruebas por omisión, salvo en los componentes de React Native, donde Expo recomienda Jest.

## Herramienta por herramienta

| # | Herramienta | Prioridad de la tabla | Veredicto | Prioridad propuesta | Por qué |
|---|---|---|---|---|---|
| 1 | Zod | Alta | Ya estaba | Alta | Un esquema sirve al formulario, a la app, a la entrada del servidor y al documento OpenAPI. Zod 4.6.7 (leído) |
| 2 | pnpm Workspaces | Alta | Ya estaba, con dos mejoras | Alta | `minimumReleaseAge: 10080` hace cumplir sola la regla de esperar 7 días antes de instalar una versión nueva (pnpm, extracto). Los catálogos de pnpm fijan una sola versión de React para la web y la app |
| 3 | Turborepo | Media | Ya estaba | Media | Ordena y guarda en caché las tareas del monorepo. Nx hace más, pero pesa más para un equipo de una o dos personas. Turbo 2.11.13 (leído) |
| 4 | React Native con Expo | «Alta si son parte del MVP» | Ya estaba | Alta | La app es parte del producto desde el inicio. Expo SDK 58 con React Native 0.88 (extracto); Expo admite monorepos con pnpm y dependencias aisladas desde el SDK 54 (extracto) |
| 5 | TanStack Router | Alta | Ya estaba | Alta | Rutas tipadas en la web. La app usa Expo Router |
| 6 | TanStack Table | Alta | Ya estaba | Alta | Las listas densas del contador. Va en su versión 9 (9.3.1, leído) |
| 7 | TanStack Virtual | Media | Ya estaba | Media | Listas de miles de filas en la web. En la app lo hace FlashList |
| 8 | OpenAPI | Alta | Se suma, con un ajuste | Alta | Ver «OpenAPI sin generar código» |
| 9 | Vitest | «Alternativa a node:test» | Ya estaba, con un ajuste | Alta | Vitest 5 para núcleo, servidor y web. Para componentes de React Native, jest-expo con React Native Testing Library, que es lo que Expo documenta; vitest-native sigue en beta (extracto) |
| 10 | Testcontainers | Alta | Se suma | Alta | Pruebas con un PostgreSQL de verdad: seguridad por fila, colas de pg-boss y la replicación que usa PowerSync. Los ejecutores Linux de GitHub Actions ya traen Docker (extracto). Para pruebas rápidas de SQL, PGlite en memoria |
| 11 | GitHub Actions | Alta | Se suma | Alta | Revisión de cada cambio y despliegue del servidor. Las compilaciones de iOS van por EAS Build, sin pagar ejecutores con macOS. GitHub bajó el precio de sus ejecutores el 1-ene-2026 y postergó el cobro a los propios (extracto) |
| 12 | Sentry | Alta | Ya estaba | Alta | Errores de la web, la app y el servidor |
| 13 | OpenTelemetry | Media | Se suma, más adelante | Media | El SDK de Sentry para Node ya trae OpenTelemetry por dentro (extracto). Se arranca con Sentry y se agrega `@hono/otel` (1.4.1, leído) cuando haya varios servicios o un segundo sistema de monitoreo. La ingesta OTLP de Sentry está en beta (extracto) |
| 14 | Storybook | Media | Se posterga | Baja al inicio | Storybook 11.0.0 se publicó hoy, 1-dic-2026 (leído): hay que esperar los 7 días de todos modos. Sirve cuando el sistema de diseño pase de unos 20 componentes o entre una segunda persona. Existe también para React Native |
| 15 | decimal.js | Alta | Se reemplaza | Alta | Ver «Dinero: dinero.js en vez de decimal.js» |
| 16 | Biome | Alta | Se suma | Alta | Formato y revisión de estilo en una sola herramienta. Con TypeScript 7 es la opción más limpia: typescript-eslint no admitía TypeScript 7 al salir (extracto). Biome 2.6.9 (leído) |

## Los ajustes, en detalle

### OpenAPI sin generar código

La tabla pide OpenAPI para documentar la API. Se puede tener eso sin perder el
cliente tipado de Hono ni generar código: las rutas se definen con
`@hono/zod-openapi`.

**Medido** en `bench/herramientas/openapi-rpc.ts`, revisado con TypeScript 7.0.2:

- Una sola definición de la ruta `POST /ventas` con Zod da a la vez el documento OpenAPI 3.1 (ruta `/ventas`, esquema `Venta`), la validación de la entrada y el cliente tipado.
- Una venta sin líneas fue rechazada con estado 400 por el mismo esquema.
- Si el cliente espera un tipo distinto al que responde el servidor, TypeScript lo rechaza: `Type '"aplicado" | "recibido"' is not assignable to type '"otro"'`.

Para ver la documentación, Scalar (`@scalar/hono-api-reference`) la sirve desde el
mismo servidor (extracto). Generadores como orval o openapi-typescript quedan para
cuando un tercero consuma la API desde otro lenguaje.

### Dinero: dinero.js en vez de decimal.js

La necesidad es de prioridad alta: los números de JavaScript se equivocan con el
dinero. **Medido**: `1.10 + 2.20` da `3.3000000000000003`, y repartir S/ 100 en tres
cuotas redondeando cada una da 33.33 + 33.33 + 33.33 = 99.99: se pierde un céntimo.

Se compararon cinco librerías (`bench/herramientas/dinero.mjs`):

| Librería | Qué es | Peso en la app (gzip) | Medido |
|---|---|---|---|
| dinero.js 2.0.2 (modo bigint) | Dinero con moneda, en céntimos enteros, con reparto y redondeos con nombre | 2.2 KiB | Tres cuotas de S/ 100: 33.34 + 33.33 + 33.33. Detracción del 12 % de S/ 1,250.00: 150.00 y neto 1,100.00 |
| big.js 7.0.1 | Decimales de precisión fija | 2.9 KiB | Base de S/ 59.90 con IGV incluido: 50.76 |
| decimal.js-light 2.5.1 | decimal.js recortado | 5.8 KiB | Sin publicar desde jun-2022 (leído) |
| bignumber.js 11.1.5 | Decimales de precisión arbitraria | 8.6 KiB | 50.76 |
| decimal.js 10.6.0 | Decimales de precisión arbitraria, con funciones científicas | 12.7 KiB | 50.76 |

dinero.js 2 es estable desde el 2-mar-2026 (leído) y está hecho para dinero:
conoce la moneda (PEN y sus dos decimales), trabaja en céntimos enteros con
`bigint` y reparte sin perder céntimos (`allocate`), lo que sirve para cuotas,
pagos repartidos y detracciones.

**Una trampa medida.** `allocate` reparte el céntimo sobrante en orden, no por
redondeo. Usado para separar el IGV de S/ 59.90 en proporción 100 a 18, da base
50.77 e IGV 9.13; lo correcto con redondeo al medio hacia arriba es 50.76 y 9.14.
Para impuestos se calcula con `multiply` y `transformScale` con un redondeo
explícito (`halfUp`, `halfEven`), y cada regla lleva sus casos de prueba
confirmados por un contador.

En la base de datos, PostgreSQL guarda los montos como `numeric`; en el teléfono,
SQLite los guarda en céntimos enteros. Un solo módulo compartido convierte entre
los dos.

**Corrección del 1-dic-2026.** Lo del teléfono no es así: PowerSync entrega
`numeric` al teléfono como texto exacto, no como céntimos enteros. El módulo
compartido convierte desde ese texto. Ver `skills-y-agentes-2026-12-01.md`,
sección 5.

### Pruebas: tres herramientas, cada una en su lugar

| Qué se prueba | Herramienta | Por qué |
|---|---|---|
| Núcleo, servidor y componentes web | Vitest 5 | Rápido, entiende TypeScript sin configuración y trabaja bien en monorepos |
| Servidor contra PostgreSQL real | Vitest con Testcontainers; PGlite para lo rápido | La seguridad por fila y la replicación solo se prueban con PostgreSQL de verdad |
| Componentes de la app | jest-expo con React Native Testing Library | Es lo que documenta Expo. `react-test-renderer` no admite React 19 (extracto) |
| Flujos completos en la web | Playwright | Ya elegido |
| Flujos completos en el teléfono | Maestro | Ya elegido |

### Revisión de estilo: Biome, y por qué TypeScript 7 lo refuerza

TypeScript 7, el compilador reescrito en Go, salió el 8-jul-2026 y va en 7.0.2
(leído). Microsoft lo describe como unas 10 veces más rápido que TypeScript 6
(extracto). La revisión de tipos de `bench/herramientas` tardó 0.57 s (medido, un
solo archivo).

Al salir, typescript-eslint no lo admitía y su API programable quedó para la
versión 7.1 (extracto). Biome no depende de esa API: revisa el código con su propio
motor. Por eso se recomienda:

- **Biome 2.6** para formato y revisión de estilo, con su dominio de React (reglas de hooks como `useExhaustiveDependencies`).
- **`tsc` de TypeScript 7** para los tipos, en cada cambio.
- **Oxlint** solo si hace falta revisión con tipos más profunda: su motor `tsgolint` ya es estable, sigue a TypeScript 7.0.2 y cubre 59 de las 61 reglas con tipos de typescript-eslint (extracto).
- **ESLint** queda fuera salvo que una regla imprescindible exista solo ahí, por ejemplo las del React Compiler o las de TanStack Query (sin confirmar que Biome las cubra).

## Lo que la tabla no menciona y conviene sumar

| Herramienta | Para qué | Prioridad |
|---|---|---|
| TypeScript 7 | Revisar tipos unas 10 veces más rápido | Alta, desde el día uno |
| `minimumReleaseAge` de pnpm, y Dependabot con `cooldown` o Renovate con `minimumReleaseAge` | Esperar 7 días antes de instalar o proponer una versión nueva: la mayoría de los paquetes maliciosos se detectan en horas (extracto) | Alta, desde el día uno |
| Scalar | Mostrar la documentación OpenAPI | Media |
| jest-expo con React Native Testing Library | Pruebas de componentes de la app | Alta cuando empiece la app |
| MSW | Simular la API en pruebas de la web y la app | Media |
| Knip | Encontrar dependencias y código que nadie usa | Baja |
| Lefthook | Correr Biome antes de cada commit | Baja |

## Fuentes

Consultadas el 1-dic-2026.

| Fuente | Publicación | Nivel |
|---|---|---|
| Registro de npm: versiones, fechas, licencias y exportaciones de todas las herramientas citadas | 1-dic-2026 | leído |
| [Anuncio de TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) | 8-jul-2026 | extracto |
| [TypeScript 7.0 RC](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0-rc/) | 18-jun-2026 | extracto |
| [typescript-eslint y TypeScript 7](https://github.com/typescript-eslint/typescript-eslint/issues/12518) | 2026 | extracto |
| [Oxlint: revisión con tipos estable](https://oxc.rs/blog/2026-07-22-type-aware-linting-stable) | 22-jul-2026 | extracto |
| [Biome: useExhaustiveDependencies](https://biomejs.dev/linter/rules/use-exhaustive-dependencies) y [dominios](https://biomejs.dev/linter/domains/) | sin fecha | extracto |
| [Expo: pruebas unitarias](https://docs.expo.dev/develop/unit-testing/) | sin fecha | extracto |
| [vitest-native](https://danfry1.github.io/vitest-native/) | 2026 | extracto |
| [Expo: monorepos](https://docs.expo.dev/guides/monorepos/) | sin fecha | extracto |
| [pnpm: ataques a la cadena de suministro](https://pnpm.io/supply-chain-security) | sin fecha | extracto |
| [Dependabot: edad mínima de un paquete](https://github.blog/changelog/2025-07-01-dependabot-supports-configuration-of-a-minimum-package-age/) | 1-jul-2025 | extracto |
| [Renovate: minimumReleaseAge](https://docs.renovatebot.com/key-concepts/minimum-release-age/) | sin fecha | extracto |
| [Hono con Scalar](https://hono.dev/examples/scalar) y [@hono/zod-openapi](https://www.npmjs.com/package/@hono/zod-openapi) | sin fecha | extracto |
| [Sentry y OpenTelemetry en Node](https://docs.sentry.io/platforms/javascript/guides/node/configuration/integrations/opentelemetry/) y [OTLP en Sentry](https://docs.sentry.io/concepts/otlp/) | 2026 | extracto |
| [Storybook 10.6](https://storybook.js.org/releases/10.6) y [Storybook para React Native Web con Vite](https://storybook.js.org/docs/get-started/frameworks/react-native-web-vite) | sep-2026 | extracto |
| [Testcontainers para Node.js](https://testcontainers.com/guides/getting-started-with-testcontainers-for-nodejs/) | sin fecha | extracto |
| [Cambios de precio de GitHub Actions](https://resources.github.com/actions/2026-pricing-changes-for-github-actions/) y [rebaja del 1-ene-2026](https://github.blog/changelog/2026-01-01-reduced-pricing-for-github-hosted-runners-usage/) | dic-2025 y ene-2026 | extracto |
| [dinero.js 2: guía de actualización](https://v2.dinerojs.com/docs/getting-started/upgrade-guide) | 2026 | extracto |
| `bench/resultados/dinero.json` y `bench/resultados/openapi-rpc.txt` | 1-dic-2026 | medido |
