# Mediciones de la investigación del stack

Código de las mediciones del informe
`arquitectura/research_notes/investigacion-stack-2026-11-30.md`.
No es parte del sistema: no lo revisa `npm run verificar` y nada de aquí viaja
a un cliente. Se guarda para que cualquiera repita las cifras.

## Qué hay

| Carpeta | Qué mide |
|---|---|
| `sqlite/` | Bases en el navegador: SQLite oficial con sus VFS (sistemas de archivos virtuales) opfs-sahpool, opfs y opfs-wl, y en memoria, wa-sqlite (OPFSCoopSyncVFS, IDBBatchAtomicVFS), PGlite (IndexedDB y OPFS) e IndexedDB a secas. Abrir, sembrar 5,000 variantes, buscar, vender y volver a abrir |
| `sqlite/durabilidad.mjs` | Cierre brusco: vende sin parar, mata el navegador entero con SIGKILL (la señal que mata un proceso sin aviso) y revisa que ninguna venta confirmada falte ni quede a medias |
| `sqlite/pesos.mjs` | Lo que baja cada motor la primera vez, con su JavaScript minificado |
| `sqlite/arranque.mjs` | Si opfs-sahpool borra la base cuando su arranque falla, con y sin `preserveOnInitFailure` |
| `pantallas/` | La misma pantalla de caja (lista virtualizada de 5,000 variantes, grilla talla x color, carrito) en siete versiones: sin marco, Preact 11, Preact por preact/compat, React 19, React 19 con React Compiler, Svelte 5 y Solid 1.9 |
| `pantallas/oficina/` | Una pantalla de la oficina con el stack propuesto el 30-nov-2026 (React Hook Form, TanStack Query, Zustand, Radix como en shadcn/ui, Tailwind 4), armada con React y con Preact: peso y prueba de que funciona |
| `pantallas/compat/` | Si react-hook-form, @tanstack/react-virtual y react-i18next corren sobre preact/compat, y qué funciones de React 19 faltan |
| `comun/probar-freno.mjs` | Demuestra que el freno de DevTools no alcanza al Worker |
| `comun/` | El servidor de archivos (con y sin las cabeceras COOP/COEP de aislamiento entre orígenes) y el freno de CPU (procesador) |
| `herramientas/dinero.mjs` | Cuentas de dinero (sumas, cuotas, IGV y detracción) con number, decimal.js, big.js, bignumber.js, decimal.js-light y dinero.js 2, y el peso de cada una. Lo usa `arquitectura/research_notes/herramientas-adicionales-2026-12-01.md` |
| `herramientas/openapi-rpc.ts` | Una ruta de Hono con Zod que da a la vez el documento OpenAPI (la descripción estándar de una API), la validación y el cliente tipado, sin generar código. Se revisa con TypeScript 7 |
| `base/negocio-activo.mjs` | PostgreSQL 17 (PGlite 0.4.6, como Supabase) frente a 18 (PGlite 0.5.17): el negocio activo con `set_config` y `nullif`, `uuidv7()` y `WITHOUT OVERLAPS`, `numeric` con `Infinity` y `NaN`, y que el superusuario se salta la seguridad por fila forzada. Lo usa `arquitectura/research_notes/skills-y-agentes-2026-12-01.md` |
| `comprobante/valor-resumen.mjs` | Si la caja, sin red y sin la llave, calcula el «valor resumen» del QR de la boleta: 100 boletas con una plantilla canónica y SHA-1, firmadas después con xml-crypto; qué cambios de un intermediario rompen el resumen, y el tamaño del QR. Se corre con `node comprobante/valor-resumen.mjs`. Lo usa `arquitectura/research_notes/comprobante-electronico-2026-12-02.md` |
| `diseno/` | La prueba de diseño a ciegas del 2-dic-2026: el encargo y los datos ficticios, cuatro versiones de cuatro pantallas (una con el estilo actual y tres con skills de diseño de terceros), `medir.mjs` (contraste y tamaños con axe-core, peso y velocidad con la CPU frenada) y `armar-comparacion.mjs`, que arma `comparar.html`. En `diseno/sitio/`, la portada de hoy contra la de `design-taste-frontend` con su kit completo. La ronda de letras (D10) la arma `armar-letras.mjs` y se compara en `comparar-letras.html`. Lo usa `arquitectura/research_notes/prueba-de-diseno-2026-12-02.md` |
| `formularios/` | La prueba T4 del 23-dic-2026: el mismo formulario de diez campos, uno por tipo de campo, con Zod y las claves de error del catálogo de textos, hecho con React Hook Form y con TanStack Form, en el navegador (Vite) y en el teléfono (Expo 58, en un simulador de iPhone y en el emulador de Android). Mide los dibujos por tecla, el peso en Hermes, los tipos con TypeScript 7, la demora del campo controlado y sin controlar, y los nombres de `inputMode`, `autoComplete` y `enterKeyHint`. Tiene su propio `package.json`, pide Node 26 y se repite con su `LEEME.md`. Su informe está en `resultados/formularios.md` |
| `catalogo-movil/` | La prueba T9 del 23-dic-2026: el catálogo de los componentes del teléfono en el navegador, con Storybook 11, React Native Web y Uniwind, y un tema del teléfono armado desde los tokens de verdad. Mide claro y oscuro, las esquinas cambiadas con la vista abierta, axe, una captura a 375 píxeles, el tiempo de construir, si Uniwind entiende las variables encadenadas, si `updateCSSVariables` repinta lo ya dibujado, si jest-expo resuelve `className` y cuántas clases de las recetas de verdad llegan al teléfono. Tiene su propio `package.json` y su `LEEME.md`: se instala y se corre desde su carpeta. Su informe es `resultados/catalogo-movil.md`. Lo usa `arquitectura/funciones/2026-12-11-tema-y-componentes-de-la-app/` |
| `resumir.mjs` | Arma las tablas del informe a partir de `resultados/` |
| `resultados/` | Lo que salió de cada medición, en JSON (formato de datos en texto), y los informes de las dos pruebas del 23-dic-2026 |

## El freno de CPU: por qué no se usa el de DevTools

El freno de Chrome DevTools (`Emulation.setCPUThrottlingRate`) **no frena los
Workers**. Medido el 30-nov-2026 con Chromium 1243 (Playwright 1.63): un mismo
cálculo tardó 64 ms en un Worker con freno 1x y 65 ms con freno 4x, mientras en la
página pasó de 65 a 277 ms. Pedirle el freno al Worker por CDP (el protocolo de las herramientas de Chrome) responde
«Operation is only supported for pages, not workers». Como SQLite corre en un
Worker, una medición con el freno de DevTools saldría hasta cuatro veces más
optimista de lo real.

Por eso `comun/con-freno.sh` limita la CPU con cgroups (v1) del sistema
operativo: un cuarto de núcleo para todo el navegador, en periodos de 10 ms.
Calibrado (`resultados/freno-x1.json` y `freno-cgroup-x4.json`): el mismo cálculo
pasó de unos 65 ms a entre 254 y 299 ms, en el Worker y en la página.
Es un freno pesimista para lo que cruza procesos: en un teléfono de ocho núcleos
el proceso del navegador corre en paralelo, y aquí comparte el mismo cuarto de
núcleo con la página y el Worker. Hace falta poder escribir en `/sys/fs/cgroup/cpu` (en el contenedor de la
investigación, sí).

Qué equivale a un Galaxy A16 o A07 es una **estimación**: este procesador
(Xeon a 2.1 GHz) con freno 4x se toma como más lento que esos teléfonos. Lo
confirma solo una medición en el teléfono real (prueba 2 del informe).

## Cómo se repite

Hace falta Node 22 o superior y el Chromium de Playwright (en el contenedor ya
estaba; `require('playwright')` lo encuentra).

```bash
cd bench && npm install
```

```bash
node comun/probar-freno.mjs --etiqueta=x1
```

```bash
comun/con-freno.sh 4 node comun/probar-freno.mjs --etiqueta=cgroup-x4
```

```bash
node sqlite/pesos.mjs
```

```bash
node sqlite/correr.mjs --etiqueta=x1 --rep=3
```

```bash
comun/con-freno.sh 4 node sqlite/correr.mjs --etiqueta=x4 --rep=3
```

```bash
node sqlite/durabilidad.mjs --ciclos=25
```

```bash
node sqlite/arranque.mjs
```

```bash
node pantallas/armar.mjs
```

```bash
comun/con-freno.sh 4 node pantallas/correr.mjs --etiqueta=x4 --rep=5
```

```bash
node pantallas/compat/armar-y-probar.mjs
```

```bash
node pantallas/oficina/armar-y-probar.mjs
```

```bash
node resumir.mjs
```

`sqlite/todo.sh` corre la medición de bases completa (unos 40 minutos).

Las pruebas de herramientas del 1-dic-2026:

```bash
node herramientas/dinero.mjs
```

```bash
npx tsc -p herramientas/tsconfig.json && node --experimental-strip-types herramientas/openapi-rpc.ts
```

La prueba de la base del 1-dic-2026 (escribe `resultados/base.json`):

```bash
node base/negocio-activo.mjs
```

La prueba de diseño del 2-dic-2026 (escribe `diseno/resultados/medicion.json` y
después `diseno/comparar.html`). Usa Playwright y axe-core de `package.json`, y
el Chromium de la caché de Playwright; con otro, se pasa en `CHROMIUM=`:

```bash
node diseno/medir.mjs --rep=3
```

```bash
node diseno/armar-comparacion.mjs
```

`comparar.html` se abre en el navegador. Lo que la persona ordena queda en su
navegador; «Copiar resultado» lo deja listo para pegar.

`armar-comparacion.mjs` deja fuera la primera ronda de `design-taste-frontend`
(solo sus reglas): en la comparación compite su segunda ronda, con el kit
completo (`variantes/design-taste-frontend-kit/`, encargo en
`encargo-kit-completo.md`).

La tercera ronda (`encargo-kit-marca.md`) es la misma versión con los colores
de la marca, contra el estilo actual y la del kit con su paleta. Tiene su
propia comparación, para no tocar el resultado de la segunda:

```bash
node diseno/armar-comparacion.mjs --solo=actual,design-taste-frontend-kit,design-taste-frontend-marca --salida=comparar-marca.html
```

La ronda de letras (`encargo-letras.md`, decisión D10) usa la versión que ganó la
tercera ronda con otras letras. `armar-letras.mjs` arma las dos versiones nuevas
y falla si el cambio toca algo más que las letras. La medición y la comparación
van a sus propios archivos:

```bash
node diseno/armar-letras.mjs
```

```bash
node diseno/medir.mjs --rep=3 --solo=design-taste-frontend-marca,design-taste-frontend-letras-marca,design-taste-frontend-letras-mezcla --salida=medicion-letras.json
```

```bash
node diseno/armar-comparacion.mjs --solo=design-taste-frontend-marca,design-taste-frontend-letras-marca,design-taste-frontend-letras-mezcla --salida=comparar-letras.html --medicion=medicion-letras.json --aviso=letras
```

La portada del sitio, a ciegas: la de hoy (`diseno/sitio/actual/`, copia de la
rama `main` con las rutas relativas) contra la que hizo `design-taste-frontend`
con su kit (`diseno/sitio/design-taste-frontend/`, encargo en
`diseno/sitio/encargo-portada.md`). Esas dos carpetas no están en el
repositorio: antes de medir se traen como dice la sección siguiente. Escribe
`diseno/resultados/medicion-portada.json` y `diseno/sitio/comparar-portada.html`:

```bash
node diseno/sitio/medir-portada.mjs --rep=3
```

```bash
node diseno/sitio/armar-comparacion-portada.mjs
```

Las comparaciones cargan las páginas en un marco, así que se abren con el
servidor del bench (`comun/servidor.mjs`), no como archivo.

## Lo que no está en el repositorio

El 3-dic-2026 esta carpeta entró a `main` con la investigación, en una
solicitud propia, aparte de F0. Quedaron fuera tres cosas. `.gitignore` las
deja fuera si se vuelven a armar o a traer. Están completas en la rama
`claude/brave-bohr-bha9ff`, en el commit `cc02a6e`.

- **Las páginas de comparación:** `diseno/comparar.html`,
  `diseno/comparar-marca.html`, `diseno/comparar-letras.html` y
  `diseno/sitio/comparar-portada.html`. Las arman los scripts y cada una pesa
  más de 500 KB, salvo la de la portada. Las tres primeras se vuelven a armar
  con las órdenes de arriba, después de `npm install`: no hace falta medir de
  nuevo.
- **La copia de la portada de hoy** (`diseno/sitio/actual/`). El sitio vive en
  `Coddvisor/web`.
- **La portada de `design-taste-frontend`**
  (`diseno/sitio/design-taste-frontend/`). Trae fotos de Wikimedia Commons, una
  con licencia CC BY-SA 4.0, y logos de otras marcas. El fundador los permitió
  solo para esta prueba. Queda su `notas.md`. Sus cifras están en
  `diseno/resultados/medicion-portada.json` y en la sección 4.3 de
  `arquitectura/research_notes/prueba-de-diseno-2026-12-02.md`.

Para repetir la prueba de la portada, se traen esas dos carpetas desde la raíz
del repositorio. Quedan fuera del registro de cambios:

```bash
git fetch origin claude/brave-bohr-bha9ff
```

```bash
git archive cc02a6e bench/diseno/sitio/actual bench/diseno/sitio/design-taste-frontend | tar -x
```

## Las dos pruebas de los componentes del teléfono

Las del 23-dic-2026, `formularios/` (T4) y `catalogo-movil/` (T9), tienen su propia
carpeta y sus propias dependencias. Cada una se repite con las órdenes de su
`LEEME.md` y deja su informe en `resultados/`.

## Límites

- Lo del 30-nov-2026 es Chromium en Linux, no Safari ni un teléfono. Las dos
  pruebas del 23-dic-2026 corrieron en una Mac: `formularios/`, también en un
  simulador de iPhone y en un emulador de Android. Ninguna, en un teléfono de
  verdad.
- El cierre brusco mata procesos; no corta la luz. En Linux lo escrito queda en
  la memoria del sistema operativo aunque el navegador muera, así que un corte
  de batería puede ser peor que lo medido.
- Las versiones de las librerías están fijas en `package.json`. Varias tienen
  menos de siete días (React DOM y Svelte, entre otras): la regla de los siete
  días es del sistema, no de esta carpeta.
