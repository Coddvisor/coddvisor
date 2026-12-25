# El catálogo del teléfono en el navegador (prueba T9)

La prueba de riesgo T9 de la investigación del stack
(`arquitectura/research_notes/investigacion-del-stack-indice.md`, sección 8),
hecha el 23-dic-2026 para la tarea T2 de «El tema y los primeros componentes de
la app» (`arquitectura/funciones/2026-12-11-tema-y-componentes-de-la-app/`).

Responde dos preguntas del plan: si los componentes del teléfono se pueden ver
uno por uno en el navegador, con Storybook, como los de la web (decisión 4), y
si las esquinas del negocio se pueden cambiar con la app abierta (decisión 2).

El resultado, criterio por criterio, está en
[`../resultados/catalogo-movil.md`](../resultados/catalogo-movil.md).

No es parte del sistema: no lo revisa `pnpm verificar` y nada de aquí viaja a
un cliente. Tiene su propio `package.json` y se instala con npm, aparte del
monorepo. Los tokens de `paquetes/tokens/` se leen; no se cambian.

## Qué hay

| Carpeta o archivo | Qué es |
|---|---|
| `tema/armar-tema.mjs` | Arma el tema del teléfono desde los tokens de verdad (`paquetes/tokens/generado/`). No es el generador de la tarea T5: es lo justo para medir |
| `tema/tema.movil.css` | El tema como lo decidió el plan (decisión 2): los modos con los nombres de Uniwind (`light` y `dark`), cada valor ya resuelto y una sola letra por familia |
| `tema/tema.movil.encadenado.css` | El mismo tema escrito como la web: las clases leen su variable con `@theme inline reference` y las variables se encadenan. Mide si Uniwind lo entiende |
| `tema/tema.movil.json` | Lo que leen las historias y las pruebas: los modos, cada escala de esquinas en píxeles y lo que debe verse en cada modo |
| `src/` | Cinco piezas de prueba (botón, título, párrafo, tarjeta y campo de texto) con clases de sus recetas de verdad (cada archivo dice cuáles deja fuera), `Tema` (el modo y las esquinas), sus historias y las dos hojas del catálogo, una por cada escritura del tema |
| `.storybook/` | Storybook para React Native Web con Vite, Tailwind 4 y Uniwind |
| `pruebas-navegador/` | Playwright con axe contra el catálogo construido, igual que en `paquetes/ui-web`: los modos, las esquinas, las sombras de las recetas, axe y la captura a 375 píxeles |
| `pruebas/de-fabrica/` | jest-expo como está hoy en `aplicaciones/movil`: deja escrito que así no ve `className` |
| `pruebas/preparado/` | jest-expo con las tres piezas que hacen falta (`jest.preparado.config.cjs`): los estilos, las esquinas con la vista abierta, el modo, `Tema`, la escritura encadenada y el borde del botón, que Uniwind 1.14.0 compila mal |
| `pruebas/apoyo/` | Esas tres piezas: el resolvedor, la hoja compilada antes de correr y cómo se carga |
| `medir/estilos-del-telefono.cjs` | Compila una hoja para el teléfono con el transformador de Metro de Uniwind, sin Metro ni aparato |
| `medir/tiempo-de-construir.mjs` | Cuánto tarda `storybook build`, varias veces |
| `medir/modo-de-desarrollo.mjs` | Si el catálogo también funciona mientras se trabaja (`storybook dev`) |
| `medir/recetas-de-verdad.cjs` | Cuántas clases de las recetas de verdad (`paquetes/ui-recetas/recetas.ts`, que solo se lee) llegan al teléfono, y cuáles deja fuera Uniwind sin avisar |
| `medir/tema-de-la-web.cjs` | Si el tema de la web sirve tal cual en el teléfono |
| `medir/orden-de-la-hoja.cjs` | Qué pasa si Uniwind se importa antes que el tema, o si el tema se importa por su ruta |
| `medir/hojas/` | Las hojas de esas sondas |
| `medir/clases-de-fabrica.mjs` | Qué clases de fábrica de Tailwind existen con cada tema |
| `medir/todo.mjs` | Corre todo y escribe `../resultados/catalogo-movil.json` |

## Cómo se repite

Hace falta Node 26 (el de la `.nvmrc` de la raíz: `armar-tema.mjs` lee un
archivo TypeScript de los tokens) y el Chromium de Playwright 1.66.0. Todo se
corre desde esta carpeta, porque Uniwind busca su hoja desde donde se corre.

```bash
cd bench/catalogo-movil && npm ci
```

Si esa computadora no tiene el Chromium de Playwright 1.66.0:

```bash
npx playwright install chromium
```

La prueba entera (menos de un minuto con la máquina libre). Escribe
`../resultados/catalogo-movil.json` y las dos capturas, y dice «pasa» o «falla»
en cada criterio:

```bash
npm run medir
```

Cada parte, por separado:

```bash
npm run tema
```

```bash
npm run e2e
```

```bash
npm run pruebas:de-fabrica
```

```bash
npm run pruebas:preparado
```

```bash
npm run tipos
```

```bash
node medir/tiempo-de-construir.mjs --rep=5
```

```bash
node medir/modo-de-desarrollo.mjs
```

```bash
node medir/recetas-de-verdad.cjs
```

```bash
node medir/tema-de-la-web.cjs
```

```bash
node medir/orden-de-la-hoja.cjs
```

```bash
node medir/clases-de-fabrica.mjs
```

Para ver el catálogo en el navegador (en `http://localhost:6007`), con el modo
y las esquinas en la barra de arriba:

```bash
npm run historias
```

`npm run e2e` construye el catálogo dos veces, una por cada escritura del tema,
una después de la otra. No corra dos construcciones a la vez: Uniwind reescribe
su hoja dentro de `node_modules/uniwind/` en cada una. También vuelve a
escribir las dos capturas de `../resultados/`: en otra computadora cambian,
porque salen con la letra de su sistema.

Si los tokens cambiaron desde la última vez, `npm run medir` se detiene y lo
dice. El tema guardado en `tema/` es una foto de los tokens del día en que se
armó: se rehace con `npm run tema`, y después se mide.

## Cómo se instaló

`package-lock.json` se armó el 23-dic-2026 con versiones de siete días o más,
como pide el monorepo, y sin correr scripts al instalar (`.npmrc`):

```bash
npm install --before=2026-12-16T23:00:00.000Z
```

Donde el repositorio ya usa una herramienta, esta carpeta usa la misma versión
(`pnpm-workspace.yaml`). Lo que el repositorio todavía no tiene: Uniwind
1.14.0 (la que nombra `arquitectura/consultas/stack.json`),
`@storybook/react-native-web-vite` 11.0.6 (la de Storybook) y
react-native-web 0.21.4 (la que pide Expo 58, y la última que ese paquete
acepta).

## Límites

- Es un navegador (Chromium en una Mac) y Node, no un teléfono. Las pruebas de
  jest-expo corren el programa de Uniwind para el teléfono, pero sin Hermes y
  sin pantalla. Lo que solo se ve en un aparato lo dice el informe.
- La hoja del teléfono se compila con el transformador de Metro de Uniwind
  cargado por su ruta: su `package.json` no lo exporta. Una versión nueva de
  Uniwind puede moverlo.
- Las letras de verdad (Geist) todavía no están en `marca/fuentes/`: llegan con
  la tarea T7. Las capturas salen con la letra del sistema de esa computadora.
- El tiempo de construir es de una Mac con Apple M4, y depende mucho de qué más
  esté corriendo: mire la carga antes de medir (`sysctl -n vm.loadavg`). La
  cifra del informe dice con cuánta carga se midió.
