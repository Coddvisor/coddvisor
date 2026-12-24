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
jest-expo.

Lo que más pesa para las tareas que siguen no es un criterio: **las recetas de
hoy no llegan enteras al teléfono.** De sus 564 clases, 137 quedan fuera sin
que Uniwind avise, y una llega mal: el borde del botón principal mide diez
veces lo que debe. Está en «Las recetas de verdad en el teléfono».

## Cómo leer las cifras

| Nivel | Qué quiere decir |
|---|---|
| **medido** | Lo midió esta prueba, y se repite con la orden que se indica |
| **leído** | Leído en el registro de npm, en la documentación o en el código de la librería |
| **sin comprobar** | No se pudo medir aquí. Se dice por qué |

## Con qué se probó

| Herramienta | Versión | De dónde sale |
|---|---|---|
| Storybook y `@storybook/react-native-web-vite` | 11.0.6 | Storybook, la del catálogo de versiones; su paquete para React Native Web, la misma |
| Vite | 8.4.4 | La del catálogo |
| Tailwind y `@tailwindcss/vite` | 4.3.5 | La del catálogo |
| Uniwind | 1.14.0 | La que nombra `arquitectura/consultas/stack.json`. Lleva por dentro Tailwind 4.3.3 |
| React y React DOM | 19.3.1 | La del catálogo |
| React Native | 0.88.2 | La del catálogo |
| react-native-web | 0.21.4 | La que pide Expo 58, y la última que acepta el paquete de Storybook |
| Expo, jest-expo y Jest | 58.1.4, 58.0.17 y 30.5.2 | Las del catálogo |
| Playwright y axe | 1.66.0 y 4.14.1 | Las del catálogo, con Chromium 160 |
| TypeScript | 7.0.2 | La del catálogo |

- **Se probó con Storybook 11.0.6**, el del catálogo de versiones
  (`pnpm-workspace.yaml`), como pide la tarea. `@storybook/react-native-web-vite`
  existe para esa versión (leído en npm) y funciona (medido).
- **react-native-web va en la 0.21.4.** Es la que pide Expo 58.1.4 (leído en su
  lista de módulos, `bundledNativeModules.json`: `~0.21.4`). La 0.22.0 no sirve
  todavía: ninguna versión del paquete de Storybook la acepta, tampoco la
  11.1.0 ni la 11.2.0-alpha.1 (leído en npm el 23-dic-2026).
- Uniwind 1.14.1 salió el 7-dic-2026 con cuatro arreglos: la caché de Metro,
  el lector de clases, los tipos de su configuración y los temas extra en
  Windows (leído en sus notas). No se probó: la prueba va con la versión que
  nombra `stack.json`.
- El equipo: una Mac con Apple M4, 10 núcleos y 16 GB, con Node 26.15.0.

## Criterio por criterio

| # | Criterio | Resultado | Evidencia (medido) |
|---|---|---|---|
| 1 | Claro y oscuro | **Pasa** | 15 de 15 pruebas. Cada pieza, con el color, la medida y las sombras de los tokens en los dos modos |
| 2 | Las esquinas cambiadas con la vista abierta | **Pasa** | 6 de 6 pruebas. Las tres escalas, sin recargar ni volver a montar |
| 3 | axe | **Pasa** | 17 de 17 pruebas. 7 historias por 2 modos sin faltas, y 2 casos de control |
| 4 | Una captura a 375 | **Pasa** | 2 de 2 pruebas. Una por modo, de 375 por 812 píxeles |
| 5 | El tiempo de construir | **Pasa** | 10.0 s la primera vez y 10.5 s de mediana, con la Mac saturada por otras sesiones. Con la Mac tranquila, 0.8 s |
| 6 | Uniwind entiende `@theme inline reference` y las variables encadenadas | **Pasa** | 38 de 38 pruebas en el navegador y 7 de 7 en el programa del teléfono |
| 7 | `updateCSSVariables` repinta lo ya dibujado | **Pasa**, sin comprobar en un aparato | 12 de 12 pruebas en el navegador y 5 de 5 en el programa del teléfono |
| 8 | jest-expo resuelve `className` | **Pasa**, preparado. De fábrica, no | 23 de 23 pruebas con jest-expo preparado. De fábrica, 2 pruebas dejan escrito que no |

Todo se corre con `npm run medir`, dentro de `bench/catalogo-movil/`. Tarda
entre uno y dos minutos, según qué más corra en la máquina.

### 1. Claro y oscuro

Orden: `npm run e2e` (`pruebas-navegador/modos.e2e.ts` y `bordes.e2e.ts`).

- La vista de muestra se pinta con los colores de los tokens. En claro: fondo
  `#f7f9fc`, tarjeta `#fff` con borde `#d9dfec`, botón principal `#ff8f1f` con
  letra `#0b1841`. En oscuro: fondo `#080f2e`, tarjeta `#0b1841` con borde
  `#1c2a66`, y la tinta, `#eef2ff`. Las pruebas no escriben estos valores: los
  leen del tema armado desde los tokens.
- Las medidas también: el botón mide 48 píxeles de alto como mínimo, con 24 de
  relleno a cada lado; su letra, 16 píxeles con renglón de 24.8 y peso 500.
- Las sombras hacia adentro de las recetas salen bien en el navegador: el
  borde tostado del botón principal (4 píxeles, `#b05008`) y la luz de la
  tarjeta (1 píxel).
- El modo pedido manda sobre el del equipo: con el navegador en oscuro, el
  catálogo pedido en claro se ve claro, y al revés (plan, decisión 7).
- El catálogo también funciona mientras se trabaja (`storybook dev`): arranca,
  abre una historia en el otro modo y cambia las esquinas con la vista
  abierta, sin errores en la consola (`node medir/modo-de-desarrollo.mjs`).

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
  construido. Las 7 historias, en los dos modos, no tienen faltas.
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
  la tarea T7. En otra computadora cambian, y cada corrida las vuelve a
  escribir.

### 5. El tiempo de construir

Orden: `node medir/tiempo-de-construir.mjs --rep=5`. Es el reloj de pared de
`storybook build` entero, con 7 historias.

| Corrida del 23-dic-2026 | Carga de la máquina | Historias | Primera vez | Mediana de las 5 siguientes |
|---|---|---|---|---|
| La guardada en `catalogo-movil.json` | 71 | 7 | 10.0 s | 10.5 s |
| Otra, antes de la revisión | 7 | 6 | 1.1 s | 0.8 s |
| La más tranquila del día | sin anotar | 6 | 1.0 s | 0.7 s |

- La carga es el promedio del último minuto en una Mac de 10 núcleos, leído
  antes de construir. Una carga de 71 quiere decir que otras sesiones tenían la
  máquina saturada (un simulador de iPhone, una máquina virtual y otra
  revisión): la cifra guardada no sirve como medida de velocidad. Sirve para
  saber que, aun así, construye en unos 10 segundos.
- Solo la primera fila quedó guardada. Las otras dos son de corridas anteriores
  del mismo día, con una historia menos. La revisión de esta prueba, en su
  propia copia y con carga 10, midió 5.5 s la primera vez y 1.2 s de mediana.
- **Falta** volver a correr `npm run medir` con la máquina libre, para que la
  cifra guardada sea la buena. Es una orden y tarda menos de un minuto.

- El plan no fijó un tope, así que «pasa» dice poco: construye, y muy por
  debajo de los 120 segundos que las pruebas del navegador de la web esperan a
  su catálogo (`paquetes/ui-web/playwright.config.ts`). Lo que vale es la cifra.
- Lo construido pesa 6.0 MB en 82 archivos. De eso, 1.5 MB son el JavaScript de
  las historias y 28 KB, la hoja de estilos.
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
  mismos colores, medidas, esquinas y sombras que la resuelta, también en
  cadenas de cuatro eslabones, y las esquinas se cambian igual. Un caso de
  control en cada lado comprueba que la hoja cargada es de verdad la encadenada.
- **La resuelta no sale más chica.** Las recetas leen algunas variables por
  su nombre de la web (`var(--primary-edge)` dentro de una sombra), así que el
  tema resuelto tiene que declarar también esas variables, además de las de
  cada clase. Con todas, su hoja compilada para el teléfono pesa 34 KB, contra
  32 KB de la encadenada.
- **Para quien cambia el plan:** la decisión 2 pedía valores resueltos por si
  Uniwind no entendía las cadenas. Las entiende. Escribir el tema del teléfono
  como el de la web, con las mismas variables, es otra salida que funciona y
  no repite nada.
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
  con el valor nuevo. React no los vuelve a montar, ni a ellos ni a lo que
  llevan adentro, y quien los envuelve no se vuelve a dibujar. La hoja
  compilada lo explica: cada clase que lee una variable queda anotada como
  dependiente de las variables, y Uniwind avisa a esas piezas (leído en
  `uniwind/src/core/native/` y visto en la hoja compilada).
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
     lo pide un archivo de la app (unas 15 líneas);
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
- **El resolvedor es más angosto que el de Metro.** El de Uniwind en Metro
  también les cambia `react-native` a las librerías instaladas. Si una
  librería, como la lista de la tabla, tiene que entender `className` en una
  prueba, hay que ampliarlo.
- La hoja compilada es la misma para iPhone y para Android (medido).
- Una historia se arma en jest-expo con sus opciones, sin cargar Storybook: su
  componente, con lo que la historia le da (`pruebas/preparado/clases.test.tsx`).
  Las historias de esta prueba no llevan un marco propio; eso no se probó.

## Las recetas de verdad en el teléfono

No es un criterio de la tarea. Salió de la revisión de esta prueba, y cambia lo
que necesitan saber las tareas de las recetas y de los componentes.

Orden: `node medir/recetas-de-verdad.cjs`. Lee `paquetes/ui-recetas/recetas.ts`
sin cambiarlo, toma las clases que la web entiende con su tema y mira cuáles
quedan en la hoja que Uniwind compila para el teléfono.

- **De 564 clases, 427 llegan al teléfono y 137 no.** Uniwind las deja fuera
  sin avisar: cero avisos al compilar (medido).
- De las 137, **58 son de lo que el plan ya cuenta como «solo de la web»**
  (decisión 3): `hover:`, `focus-visible:`, `motion-*:` y `has-*`.
- **Las otras 79 no están en esa lista.** Por familia:

| Familia | Clases | Ejemplos |
|---|---|---|
| Lo que mira a los hijos | 21 | `[&>svg]:shrink-0`, `[&>button]:px-0` |
| La rejilla y las medidas que el teléfono no tiene | 15 | `grid-cols-1`, `desktop:col-start-1`, `sticky`, `w-fit`, `w-max` |
| Lo que mira un atributo `aria` | 14 | `aria-invalid:border-error`, `aria-busy:cursor-progress`, `disabled:not-aria-busy:opacity-(--opacity-disabled)` |
| Lo que dibuja una pieza de más | 13 | `before:absolute`, `after:inset-0`, `backdrop:bg-foreground` |
| Lo que mira al grupo | 10 | `group-data-[ancho=comun]/marco:max-w-content-common` |
| El lugar entre hermanos y lo que se abre | 6 | `first:rounded-t-card`, `last:border-b-0`, `open:flex` |

- **Al revés también pasa.** De lo que el plan cuenta como solo de la web, 21
  clases sí quedan en la hoja del teléfono, como estilos de React Native:
  `cursor-pointer`, `transition-*`, `sr-only`, `min-h-dvh` y las de «reducir
  movimiento». Qué hace el teléfono con las primeras no se midió. Uniwind no
  frena ninguna: las tiene que frenar la lista de la prueba 8 del plan.
- **Las 9 de «reducir movimiento» se aplican sin mirar ese ajuste.** La hoja
  del teléfono guarda `motion-safe:` y `motion-reduce:` sin su condición.
  `motion-reduce:hidden`, que la receta de la pausa usa para esconder algo solo
  a quien pidió menos movimiento, lo escondería siempre. El plan ya lo evita
  con la variante `movimiento` (decisión 12): esto confirma por qué.
- **Llegar no es valer lo mismo: el borde del botón principal sale mal.** La
  receta lo escribe
  `shadow-[inset_0_calc(var(--line-primary-edge)*-1)_0_var(--primary-edge)]`.
  En el navegador mide 4 píxeles. En el programa del teléfono de Uniwind 1.14.0
  mide 40: al compilar, Uniwind pega al `-1` el valor que le sigue en la sombra,
  y `-1` con `0` queda `-10`. Con los factores al revés,
  `calc(-1*var(--line-primary-edge))`, sale bien en los dos lados
  (`pruebas/preparado/bordes.test.tsx` y `pruebas-navegador/bordes.e2e.ts`). La
  primera prueba deja escrito el defecto: si un día falla, Uniwind lo arregló.
- **Las variables que una receta lee por su nombre tienen que existir en el
  tema del teléfono.** La luz de la tarjeta lee `--line-width` y
  `--card-highlight`; el borde del botón, `--line-primary-edge` y
  `--primary-edge`. La primera versión del tema de esta prueba no las
  declaraba, y esas dos sombras salían vacías.
- **Qué llevan las piezas de esta prueba.** El botón, el título, el párrafo, la
  tarjeta y el campo usan clases de sus recetas, y cada archivo dice cuáles
  deja fuera. No son las recetas enteras: son una muestra. Por eso esta
  medición lee `recetas.ts` directamente.

## Lo que hubo que hacer

Todo medido, salvo donde dice leído. Es lo que cambia en las tareas que siguen.

1. **El tema tiene que declarar `--spacing`.** La hoja de Uniwind trae
   utilidades para el área segura que llaman a `--spacing()`, y Tailwind no
   compila una hoja que las trae si el tema no declara `--spacing`. El tema de
   la web no la declara a propósito, para que no existan los pasos fuera de la
   escala. En los tokens es `--space-1`.
   - **Con ella, en el teléfono vuelven a existir esos pasos** (`p-5`, `h-9`,
     `mt-7`), también en la hoja compilada para el teléfono. Lo demás de
     fábrica sigue sin existir: colores, esquinas, tamaños de letra, sombras y
     cortes de pantalla (`node medir/clases-de-fabrica.mjs`).
   - Una receta que use `p-5` no haría nada en la web y sí en el teléfono. La
     prueba de la parte común de las recetas (plan, prueba 8) tendría que
     frenarlo.
2. **El tema va antes que Uniwind, dentro de la capa `theme`.** La guía de
   Uniwind pone a Uniwind primero. Con ese orden, Tailwind deja las variables
   del tema fuera de toda capa, le ganan a las de cada modo y en el navegador
   una caja con `bg-card` no toma su color en ningún modo. En el teléfono no
   pasa (`node medir/orden-de-la-hoja.cjs`, que lo mira en Chromium).
3. **El tema se importa por el nombre de su paquete**, no por su ruta: en la
   app será `@import "@coddvisor/tokens/tema.movil.css"`. Antes de construir,
   Uniwind revisa la hoja compilando solo lo que no se importa por ruta (leído
   en `uniwind/src/bundler/artifacts/css/themes.ts`). Si `--spacing` llega por
   un archivo importado por ruta, esa revisión falla (medido en la misma orden).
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
8. **`Tema` pone el modo en un efecto, antes de dibujar lo de adentro.** Con
   el aparato en oscuro, Uniwind abre en oscuro. Si `Tema` espera a poner el
   modo y las esquinas para dibujar lo de adentro, eso ya nace en claro
   (`pruebas/preparado/modo.test.tsx`).
   - No sirve ponerlos durante el dibujo de `Tema`: Uniwind avisa a las piezas
     ya montadas, y React se queja (`pruebas/preparado/tema.test.tsx`). Así
     estaba la primera versión de esta prueba.
   - El modo y las esquinas de Uniwind son de toda la app. Un `Tema` dentro de
     otro cambia también lo de afuera.
9. **Tailwind y Uniwind no buscan las clases en las mismas carpetas.** En el
   navegador, Tailwind lee por su cuenta toda la carpeta desde donde se
   construye; Uniwind, para el teléfono, lee la carpeta de la hoja y lo que
   diga `@source`. La hoja de esta prueba lo iguala con `source(none)` y dos
   `@source`. La de la app tendrá que nombrar con `@source` la carpeta de
   `ui-recetas` y la de `ui-movil`.
10. **Uniwind escribe dentro de `node_modules/uniwind/`** cada vez que
    construye: una hoja con la lista de las variables del último tema (leído en
    su código). Quien compile con Tailwind a secas lee la última que quedó: pasó
    una vez al medir, y por eso `medir/clases-de-fabrica.mjs` le pide a Uniwind
    rehacerla antes. Dos construcciones a la vez con temas de variables
    distintas se pisarían (sin comprobar). En el monorepo, lo que construya con
    Uniwind en paralelo tiene que usar las mismas variables.
11. **Storybook avisa que con TypeScript 7 no muestra las opciones de cada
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
- **El modo «como el teléfono»** de la decisión 7 (`aparato`). El `Tema` de
  esta prueba solo pide claro u oscuro. Sí se vio que, sin pedirle nada,
  Uniwind sigue al aparato.
- **Las letras de verdad.** Geist todavía no está en `marca/fuentes/`.
- **El lector de pantalla** (TalkBack y VoiceOver) y **lo presionado**
  (`active:`). La hoja compilada trae la condición de lo presionado, pero no se
  midió.
- **Qué hace el teléfono** con `cursor-*`, `transition-*` y `sr-only`, que
  llegan a la hoja compilada.
- **El tiempo de construir sin otra cosa corriendo** en la corrida guardada, y
  contra el Storybook de la web.
- **Uniwind 1.14.1**, por si ya arregla el borde del botón, y las versiones de
  Storybook posteriores a la 11.0.6.
- **«Controls» y «Docs» de Storybook** con TypeScript 7.

## Lo que este resultado le dice al plan

El plan no se tocó. Esto es para quien lo cambia y para la tarea T3.

- **Decisión 4:** T9 pasa. Quedan los dos visores, el del teléfono y el del
  navegador.
- **Decisión 2:** su «se rompe si» no se cumplió. Las esquinas siguen con
  `updateCSSVariables` y no pasan a temas. Falta el aparato. Y los «valores ya
  resueltos, sin variables encadenadas» ya no son obligados: ver el criterio 6.
- **Decisión 3 y la tarea T12** (la parte común de las recetas): la lista de lo
  que solo sirve en la web se queda corta. Faltan las seis familias de «Las
  recetas de verdad en el teléfono», y los pasos fuera de la escala del punto 1.
  Uniwind no avisa de ninguna.
- **Las tareas T10, T11 y T18** (partir las recetas en capas): el borde del
  botón principal, tal como está escrito hoy, sale mal en el teléfono con
  Uniwind 1.14.0. Con los factores al revés sale bien en los dos lados, pero
  cambia el texto de la clase, y la tarea T8 lo congela antes.
- **La tarea T5** (el tema generado) y **la T35** (la hoja de la app): los
  puntos 1 a 6 y el 9 de «Lo que hubo que hacer», y que el tema declare las
  variables que las recetas leen por su nombre. `tema/armar-tema.mjs` es un
  ejemplo que funciona, no el generador.
- **La tarea T25** (el catálogo de versiones): react-native-web 0.21.4 y
  `@storybook/react-native-web-vite` en la versión de Storybook; las dos pasan
  la espera de 7 días. `vite-plugin-rnw` 0.0.13 trae por dentro
  `@vitejs/plugin-react` 5.2.0, y el catálogo tiene la 6.3.1: quedarían las dos.
- **La tarea T26** (jest-expo en `ui-movil`): las tres piezas del criterio 8, y
  decidir si se acepta cargar el transformador de Uniwind por su ruta.
- **Las tareas T27 y T38** (`Tema` y la ruta del catálogo): los puntos 7 y 8.
- **Las tareas T28 y T29** (el botón y el campo): el borde del botón; `w-fit`
  del botón discreto, que no llega; y el borde del error del campo, que la
  receta pinta con `aria-invalid:` y el teléfono no entiende.
