# El catálogo del teléfono en el navegador: resultado de la prueba T9

Hecha el 23-dic-2026 para la tarea T2 de «El tema y los primeros componentes de
la app» (`arquitectura/funciones/2026-12-11-tema-y-componentes-de-la-app/`,
EX-17 y EX-18). El código está en `bench/catalogo-movil/` y se repite con las
órdenes de su `LEEME.md`. Las cifras están en `catalogo-movil.json`, y las
capturas, en `catalogo-movil-375-claro.png` y `catalogo-movil-375-oscuro.png`.

## Veredicto

1. **El catálogo del navegador entra.** Los componentes del teléfono se ven uno
   por uno en Storybook, con React Native Web y Uniwind, en claro y en oscuro,
   con axe y con su captura a 375 píxeles, igual que los de la web.
2. **Las esquinas se cambian en vivo.** `Uniwind.updateCSSVariables` vuelve a
   pintar lo que ya está dibujado, sin cerrarlo ni volver a montarlo. No hace
   falta pasar a seis temas. Falta verlo en un aparato: aquí se midió en el
   navegador y en el programa del teléfono de Uniwind corriendo sobre Node.

Los ocho criterios pasan. Para llegar ahí hubo que acomodar cómo se escribe el
tema (sin eso, el catálogo no construye o sale sin colores) y preparar
jest-expo. Está en «Lo que hubo que hacer», y es lo que más les sirve a las
tareas que siguen.

## Cómo leer las cifras

| Nivel | Qué quiere decir |
|---|---|
| **medido** | Lo midió esta prueba, y se repite con la orden que se indica |
| **leído** | Leído en el registro de npm, en la documentación o en el código de la librería |
| **sin comprobar** | No se pudo medir aquí. Se dice por qué |

## Con qué se probó

| Herramienta | Versión | De dónde sale |
|---|---|---|
| Storybook y `@storybook/react-native-web-vite` | 11.0.6 | Storybook, la del repositorio; su paquete para React Native Web, la misma |
| Vite | 8.4.4 | La del repositorio |
| Tailwind y `@tailwindcss/vite` | 4.3.5 | La del repositorio |
| Uniwind | 1.14.0 | La que nombra `arquitectura/consultas/stack.json`. Lleva por dentro Tailwind 4.3.3 |
| React y React DOM | 19.3.1 | La del repositorio |
| React Native | 0.88.2 | La del repositorio |
| react-native-web | 0.21.4 | La última que acepta el paquete de Storybook |
| Expo, jest-expo y Jest | 58.1.4, 58.0.17 y 30.5.2 | Las del repositorio |
| Playwright y axe | 1.66.0 y 4.14.1 | Las del repositorio, con Chromium 160 |
| TypeScript | 7.0.2 | La del repositorio |

- **El plan dice Storybook 10.6.9 y se usó la 11.0.6**, que es la que usa hoy la
  web. `@storybook/react-native-web-vite` existe para la 11.0.6 (leído en npm) y
  funciona (medido).
- **react-native-web 0.22.0 no sirve todavía.** Ninguna versión del paquete de
  Storybook la acepta, tampoco la 11.1.0 ni la 11.2.0-alpha.1 (leído en npm el
  23-dic-2026). El plan ya decía 0.21.
- Uniwind 1.14.1 salió el 7-dic-2026 (leído). No se probó: la prueba va con la
  versión que nombra `stack.json`.
- El equipo: una Mac con Apple M4, 10 núcleos y 16 GB, con Node 26.15.0.

## Criterio por criterio

| # | Criterio | Resultado | Evidencia (medido) |
|---|---|---|---|
| 1 | Claro y oscuro | **Pasa** | 10 de 10 pruebas. Cada pieza, con el color y la medida de los tokens en los dos modos |
| 2 | Las esquinas cambiadas con la vista abierta | **Pasa** | 6 de 6 pruebas. Las tres escalas, sin recargar ni volver a montar |
| 3 | axe | **Pasa** | 15 de 15 pruebas. 6 historias por 2 modos sin faltas, y 2 casos de control |
| 4 | Una captura a 375 | **Pasa** | 2 de 2 pruebas. Una por modo, de 375 por 812 píxeles |
| 5 | El tiempo de construir | **Pasa** | 1.1 s la primera vez y 0.8 s de mediana, con 6 historias |
| 6 | Uniwind entiende `@theme inline reference` y las variables encadenadas | **Pasa** | 31 de 31 pruebas en el navegador y 6 de 6 en el programa del teléfono |
| 7 | `updateCSSVariables` repinta lo ya dibujado | **Pasa**, sin comprobar en un aparato | 12 de 12 pruebas en el navegador y 5 de 5 en el programa del teléfono |
| 8 | jest-expo resuelve `className` | **Pasa**, preparado. De fábrica, no | 16 de 16 pruebas con jest-expo preparado. De fábrica, 2 pruebas dejan escrito que no |

Todo se corre con `npm run medir`, dentro de `bench/catalogo-movil/`. Tarda
menos de un minuto.

### 1. Claro y oscuro

Orden: `npm run e2e` (`pruebas-navegador/modos.e2e.ts`).

- La vista de muestra se pinta con los colores de los tokens. En claro: fondo
  `#f7f9fc`, tarjeta `#fff` con borde `#d9dfec`, botón principal `#ff8f1f` con
  letra `#0b1841`. En oscuro: fondo `#080f2e`, tarjeta `#0b1841` con borde
  `#1c2a66`, y la tinta, `#eef2ff`. Las pruebas no escriben estos valores: los
  leen del tema armado desde los tokens.
- Las medidas también: el botón mide 48 píxeles de alto como mínimo, con 24 de
  relleno a cada lado; su letra, 16 píxeles con renglón de 24.8 y peso 500.
- El modo pedido manda sobre el del equipo: con el navegador en oscuro, el
  catálogo pedido en claro se ve claro, y al revés (plan, decisión 7).
- El catálogo también funciona mientras se trabaja (`storybook dev`): arranca
  en 1.6 s, abre la primera historia en 0.5 s, en el otro modo, y cambia las
  esquinas con la vista abierta, sin errores en la consola
  (`node medir/modo-de-desarrollo.mjs`).

### 2. Las esquinas cambiadas con la vista abierta

Orden: `npm run e2e` (`pruebas-navegador/esquinas.e2e.ts`).

- El catálogo abre con la escala que se le pide: suave (8 píxeles en el botón y
  20 en la tarjeta), recto (4 y 8) o redondo (999 y 24).
- Con la vista abierta, cambia de dos maneras: por un toque dentro de la
  historia, que llama a `Uniwind.updateCSSVariables`, y por la barra de
  Storybook. En las dos, el botón y la tarjeta son las mismas piezas de antes:
  llevan una marca que se perdería si se volvieran a montar o si la página se
  recargara.
- El modo también cambia con la vista abierta, y las esquinas elegidas siguen.

### 3. axe

Orden: `npm run e2e` (`pruebas-navegador/axe.e2e.ts`).

- Las mismas reglas que la web (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`,
  `wcag22aa` y `best-practice`), con `@axe-core/playwright`, contra el Storybook
  construido. Las 6 historias, en los dos modos, no tienen faltas.
- Dos casos de control comprueban que axe ve lo que pintan React Native Web y
  Uniwind: con la letra del botón en un tono casi igual al de su fondo, axe
  marca `color-contrast`; con el campo sin su etiqueta, marca `label`.
- Las ayudas de la web (`abrir`, las faltas de axe) sirvieron casi sin cambios.
  React Native Web escribe `testID` como `data-testid`, que es lo que busca
  Playwright.

### 4. Una captura a 375

Orden: `npm run e2e` (`pruebas-navegador/captura.e2e.ts`).

- `catalogo-movil-375-claro.png` y `catalogo-movil-375-oscuro.png`: 375 por 812
  píxeles, unos 33 KB cada una. Nada se sale por el costado.
- Dos capturas seguidas salen iguales, byte por byte: sirven para comparar en
  una misma máquina.
- Salen con la letra del sistema de esta Mac. Las de verdad (Geist) llegan con
  la tarea T7. Ver «Lo que no se pudo comprobar».

### 5. El tiempo de construir

Orden: `node medir/tiempo-de-construir.mjs --rep=5`. Es el reloj de pared de
`storybook build` entero, con 6 historias.

| Corrida del 23-dic-2026 | Carga de la máquina | Primera vez | Mediana de las 5 siguientes |
|---|---|---|---|
| La guardada en `catalogo-movil.json` | 7.1 | 1.1 s | 0.8 s |
| Otra, recién instalado todo | 5.7 | 2.4 s | 0.8 s |
| Otra, con más carga | 9.7 | 2.2 s | 2.5 s |
| Otra, con la mayor carga | cerca de 12 | 2.9 s | 1.9 s |

- La carga es el promedio del último minuto en una Mac de 10 núcleos, leído
  antes de construir (en la última fila, al terminar). Otra sesión medía a la
  vez en la misma Mac, así que las cifras son pesimistas. Una corrida suelta,
  sin la carga anotada, dio 1.0 s la primera vez y 0.7 s de mediana.
- El plan no fijó un tope. Se tomó el que ya usa la web: sus pruebas del
  navegador esperan hasta 120 segundos a que su catálogo construya y se sirva
  (`paquetes/ui-web/playwright.config.ts`). La construcción más lenta de todas
  tardó 3.6 s.
- Lo construido pesa 6.0 MB en 81 archivos. De eso, 1.5 MB son el JavaScript de
  las historias y 20 KB, la hoja de estilos.
- No se comparó con el Storybook de la web: esta copia de trabajo no tiene
  instalado el monorepo.

### 6. `@theme inline reference` y las variables encadenadas

Orden: `npm run e2e` (el proyecto «encadenado») y `npm run pruebas:preparado`
(`pruebas/preparado/encadenado.test.tsx`).

- El tema se escribió de dos maneras con la misma información
  (`bench/catalogo-movil/tema/`). La resuelta, como decidió el plan: cada valor
  ya calculado. La encadenada, como la web: cada clase lee su variable con
  `@theme inline reference`, y esa variable lee otra (`bg-primary` lee
  `--primary`, que lee `--palette-amber`).
- **Uniwind entiende la encadenada, en el navegador y en el teléfono.** Da los
  mismos colores, medidas y esquinas que la resuelta, también en cadenas de
  cuatro eslabones, y las esquinas se cambian igual.
- **El plan no necesita cambiar.** La resuelta sigue siendo la mejor para el
  teléfono: su hoja compilada pesa 21 KB contra 29 KB de la encadenada, y no
  deja cadenas que resolver con la app abierta.
- **El tema de la web tal cual no sirve** (`node medir/tema-de-la-web.cjs`).
  Primero, no compila: le falta `--spacing`. Con él, compila, pero Uniwind lee
  los bloques `[data-tema="oscuro"]` y `[data-radio="redondo"]` como variables
  de siempre y gana el último: la tarjeta sale oscura en los dos modos
  (`#0b1841`) y el botón, con 999 píxeles de esquina. Por eso hace falta un
  tema del teléfono, con los modos escritos como Uniwind los llama.

### 7. `updateCSSVariables` repinta lo ya dibujado

Orden: `npm run e2e` (`pruebas-navegador/esquinas.e2e.ts`, en las dos
escrituras del tema) y `npm run pruebas:preparado`
(`pruebas/preparado/esquinas.test.tsx`).

- **En el navegador**, sí: Uniwind escribe la variable en una hoja suya y el
  navegador repinta. Es el criterio 2.
- **En el programa del teléfono de Uniwind**, bajo jest-expo, también: al
  cambiar las esquinas, el botón y la tarjeta ya montados se vuelven a dibujar
  con el valor nuevo. Se montan una sola vez, y quien los envuelve no se vuelve
  a dibujar. La hoja compilada lo explica: cada clase que lee una variable
  queda anotada como dependiente de las variables, y Uniwind avisa a esas piezas
  (leído en `uniwind/src/core/native/` y visto en la hoja compilada).
- **Sin comprobar en un aparato.** Lo de arriba corre sobre Node, sin Hermes y
  sin pantalla. Lo cierra el primer flujo de Maestro del catálogo, «recto y
  redondo con la app abierta» (plan, prueba 16).

### 8. jest-expo resuelve `className`

Orden: `npm run pruebas:de-fabrica` y `npm run pruebas:preparado`.

- **De fábrica, no.** Con jest-expo como está hoy en `aplicaciones/movil`,
  `className` pasa de largo como una opción más y la pieza queda sin estilo.
  Además Uniwind no carga: llega al teléfono como TypeScript sin compilar, y
  jest-expo no lo transforma. Uniwind no trae guía ni preset para Jest (leído
  en su documentación y en su paquete).
- **Preparado, sí**, con tres piezas (`bench/catalogo-movil/jest.preparado.config.cjs`):
  1. un resolvedor que lleva `react-native` a los componentes de Uniwind cuando
     lo pide la app, como hace Uniwind en Metro (unas 15 líneas);
  2. `uniwind` en la lista de lo que Babel transforma;
  3. la hoja compilada para el teléfono antes de correr, con el transformador
     de Metro de Uniwind.
- Con eso, cada pieza da en jest-expo el estilo de los tokens en claro y en
  oscuro: el botón, `backgroundColor: "#ff8f1f"`, `borderRadius: 8`,
  `minHeight: 48` y `paddingHorizontal: 24`; su letra, `fontFamily: "Geist"`,
  `fontSize: 16` y `lineHeight: 24.8`. Lo apagado sale con `opacity: 0.5`.
- **El riesgo es la tercera pieza.** El transformador se carga por su ruta
  (`uniwind/dist/metro/transformer.cjs`): el paquete no lo exporta, y una
  versión nueva puede moverlo. Si eso pasa, queda el camino que el plan ya
  tenía: jest prueba el comportamiento, y el aspecto lo prueban Maestro y la
  prueba del contraste.
- La hoja compilada es la misma para iPhone y para Android (medido).
- Una historia se usa en jest-expo tal cual, sin cargar Storybook: es un
  componente (`pruebas/preparado/encadenado.test.tsx`). Es lo que la decisión 4
  espera de la ruta del catálogo en el teléfono.

## Lo que hubo que hacer

Todo medido, salvo donde dice leído. Es lo que cambia en las tareas que siguen.

1. **El tema tiene que declarar `--spacing`.** La hoja de Uniwind trae
   utilidades para el área segura que llaman a `--spacing()`, y Tailwind no
   compila una hoja que las trae si el tema no declara `--spacing`. El tema de
   la web no la declara a propósito, para que no existan los pasos fuera de la
   escala. En los tokens es `--space-1`.
   - **Con ella, en el teléfono vuelven a existir esos pasos** (`p-5`, `h-9`,
     `mt-7`). Lo demás de fábrica sigue sin existir: colores, esquinas, tamaños
     de letra, sombras y cortes de pantalla (`node medir/clases-de-fabrica.mjs`).
   - Una receta que use `p-5` no haría nada en la web y sí en el teléfono. La
     prueba de la parte común de las recetas (plan, prueba 8) tendría que
     frenarlo.
2. **El tema va antes que Uniwind, dentro de la capa `theme`.** La guía de
   Uniwind pone a Uniwind primero. Con ese orden, Tailwind deja las variables
   del tema fuera de toda capa, le ganan a las de cada modo y en el navegador
   todos los colores se pierden. En el teléfono no pasa
   (`node medir/orden-de-la-hoja.cjs`).
3. **El tema se importa por el nombre de su paquete**, no por su ruta: en la
   app será `@import "@coddvisor/tokens/tema.movil.css"`. Antes de construir,
   Uniwind revisa la hoja compilando solo lo que no se importa por ruta (leído
   en `uniwind/src/bundler/artifacts/css/themes.ts`). Si `--spacing` llega por
   un archivo importado por ruta, esa revisión falla.
4. **No se importa el Tailwind de fábrica entero** (`@import "tailwindcss"`,
   como dice la guía de Uniwind). Con él existen todas las clases de fábrica:
   `bg-red-500`, `rounded-lg`, `text-xl`, `shadow-md` y `md:`. Se importan solo
   `preflight.css` y `utilities.css`, como hace la web. El reinicio
   `--*: initial` de la web no hace falta. Si se deja delante del tema, nada
   cambia (medido). La guía de Uniwind dice que puesto después de Uniwind puede
   borrar sus utilidades (leído; no se midió).
5. **Los modos se escriben con `@variant light` y `@variant dark`** dentro de
   `:root`, no con `[data-tema]`. Uniwind exige que los dos traigan las mismas
   variables (leído).
6. **Una letra por familia en el teléfono, y la lista entera solo en el
   navegador**, con `@variant web`. React Native no acepta una lista de letras.
   Sin la lista, el catálogo del navegador cae a la letra de fábrica del
   navegador mientras no cargue los archivos de la tarea T7.
7. **Las esquinas se escriben en los dos modos, y como número.**
   `updateCSSVariables` guarda las variables por modo: escritas solo en uno, se
   pierden al pasar al otro. Y un texto como `"12px"` queda como texto, que
   React Native no acepta como esquina. `radios.movil.ts` (tarea T6) ya las
   pensaba en píxeles.
8. **`Tema` pone el modo antes del primer dibujo.** Con el aparato en oscuro,
   Uniwind abre en oscuro. Si `Tema` llama a `Uniwind.setTheme` al dibujarse
   por primera vez, lo de adentro ya nace en claro
   (`pruebas/preparado/modo.test.tsx`).
9. **Uniwind escribe dentro de `node_modules/uniwind/`** cada vez que construye:
   una hoja con la lista de las variables del último tema (leído en su código).
   Quien compile con Tailwind a secas lee la última que quedó: pasó una vez al
   medir, y por eso `medir/clases-de-fabrica.mjs` le pide a Uniwind rehacerla
   antes. Dos construcciones a la vez con temas de variables distintas se
   pisarían (sin comprobar). En el monorepo, lo que construya con Uniwind en
   paralelo tiene que usar las mismas variables.
10. **Storybook avisa que con TypeScript 7 no muestra las opciones de cada
    componente** en «Controls» ni en la tabla de «Docs». No es de React Native
    Web: es de Storybook con TypeScript 7. Las historias y las pruebas no lo
    necesitan. Los tipos pasan con TypeScript 7.0.2, y `className` en los
    componentes de React Native lo dan los tipos de Uniwind (`npm run tipos`).

## Lo que no se pudo comprobar

- **En un aparato o en un simulador.** Que `updateCSSVariables` repinta en la
  pantalla, que el primer cuadro ya sale en claro con el aparato en oscuro, y
  la letra al máximo. Esta prueba se hizo sin teléfono, como pedía el encargo.
- **Android.** Esta Mac no tiene emulador ni `adb`. Solo se comprobó que la
  hoja compilada es la misma que para iPhone.
- **Las letras de verdad.** Geist todavía no está en `marca/fuentes/`.
- **El lector de pantalla** (TalkBack y VoiceOver) y **lo presionado**
  (`active:`). La hoja compilada trae la condición de lo presionado, pero no se
  midió.
- **El tiempo de construir sin otra cosa corriendo**, y contra el Storybook de
  la web.
- **Uniwind 1.14.1** y las versiones de Storybook posteriores a la 11.0.6.
- **«Controls» y «Docs» de Storybook** con TypeScript 7.

## Lo que este resultado le dice al plan

El plan no se tocó. Esto es para quien lo cambia y para la tarea T3.

- **Decisión 4:** T9 pasa. Quedan los dos visores, el del teléfono y el del
  navegador.
- **Decisión 2:** su «se rompe si» no se cumplió. Las esquinas siguen con
  `updateCSSVariables` y no pasan a temas. Falta el aparato.
- **La versión:** donde el plan y las tareas dicen Storybook 10.6.9, hoy es la
  11.0.6. `stack.json` dice 11.0.0.
- **La tarea T5** (el tema generado) y **la T35** (la hoja de la app): los
  puntos 1 a 6 de «Lo que hubo que hacer». `tema/armar-tema.mjs` es un ejemplo
  que funciona, no el generador.
- **La tarea T12** (la parte común de las recetas): frenar también los pasos
  fuera de la escala, por el punto 1.
- **La tarea T25** (el catálogo de versiones): react-native-web 0.21.4 y
  `@storybook/react-native-web-vite` en la versión de Storybook. Las dos pasan
  la espera de 7 días.
- **La tarea T26** (jest-expo en `ui-movil`): las tres piezas del criterio 8, y
  decidir si se acepta cargar el transformador de Uniwind por su ruta.
- **La tarea T27** (`Tema`): los puntos 7 y 8.
