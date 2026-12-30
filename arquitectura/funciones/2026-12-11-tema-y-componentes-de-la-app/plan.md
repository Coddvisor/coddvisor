# El tema y los primeros componentes de la app

Autor: DR
Fecha: 2026-12-15
Aprobó: DR, 2026-12-30

El plan de `especificacion.md`. Sale de la revisión del subagente `arquitecto`
sobre el código de `main` del 15-dic-2026. Lo marcado «por confirmar» es
conocimiento general que su tarea comprueba primero; lo demás se comprobó en
el repositorio, en el registro de npm o en el código de la librería ese día.
Las decisiones 3, 4 y 11 las eligió quien aprueba al planear; las demás las
decide el plan, y quien aprueba puede cambiarlas.

## Lo que se construye

El código tiene **cuatro partes**, en este orden, y se une en entregas: primero
lo que usa la app de Talento (decisión 1). S0 a S3 son partes, no solicitudes:
donde dice «la solicitud S1» o «la solicitud S3», vale la entrega que traiga
esa tarea.

- **S0, las dos pruebas de riesgo** (T4 y T9), en `bench/`, fuera del sistema.
  La especificación pide que el plan empiece por ellas.
- **S1, lo compartido:** el reparto para mostrar en el núcleo, el tema del
  teléfono y las letras en `tokens`, y las recetas en tres capas, con Talento
  igual que antes.
- **S2, la web:** la lógica y los contratos comunes, y los componentes nuevos
  en `ui-web`.
- **S3, el teléfono:** `paquetes/ui-movil`, la app con su tema, su muestra y su
  catálogo, y las reglas. Esperaba a la S3 de «La app arranca»
  (`../2026-12-11-la-app-arranca/`, sus tareas T24 a T30), que ya está en
  `main`.

| Parte | Qué se toca | Qué cambia | Cumple |
|---|---|---|---|
| Plan | `especificacion.md` | Suma el título y el párrafo a los componentes (decisión 11), con su aclaración; se vuelve a aprobar | EX-17 |
| S0 | `bench/formularios/` (nuevo) | La prueba T4: React Hook Form frente a TanStack Form, en Vite y en Expo 58 con el emulador. Mide el registro por tipo de campo con Zod, las claves de error del catálogo, cuántas veces se vuelve a dibujar por tecla, el peso en Hermes, los tipos con TypeScript 7 y la demora al escribir en un `TextInput` controlado | EX-17 |
| S0 | `bench/catalogo-movil/` (nuevo) | La prueba T9: el Storybook del catálogo (`pnpm-workspace.yaml`) con `@storybook/react-native-web-vite`, `uniwind/vite` y el tema del teléfono salido de los tokens de verdad. Mide claro y oscuro, el cambio de esquinas con la app abierta, axe, una captura a 375, el tiempo de construir, si Uniwind entiende las variables encadenadas y si jest-expo resuelve `className` | EX-17, EX-18 |
| S0 | `arquitectura/consultas/stack.json`, `arquitectura/research_notes/investigacion-del-stack-indice.md` (sección 8) y la skill `pantalla` si gana TanStack Form | El resultado de T4 y T9; D4 dice si el catálogo del navegador entra | EX-17 |
| S1 | `paquetes/nucleo` | `repartirParaMostrar`: las filas de una tabla, redondeadas para mostrarse de modo que sumen el total que se ve (decisión 6). Lo guardado no cambia | EX-29, PL-04 |
| S1 | `paquetes/tokens` (`generar.ts`, `fuente/`, `generado/`) | `generado/tema.movil.css` en el formato de Uniwind, uno por producto (`tema.movil.talento.css`), con el mismo vocabulario de clases que la web; `generado/radios.movil.ts`, cada escala de esquinas en píxeles; y en cada letra, sus archivos por peso (decisiones 2 y 8) | EX-17, EX-18 |
| S1 | `marca/fuentes/` | Geist y Geist Mono en TTF de 400, 500 y 700, y Space Grotesk y Space Mono en TTF, con su licencia OFL (decisión 8) | EX-17 |
| S1 | `paquetes/ui-recetas` | **Ordena, sin cambiar lo que hace:** cada receta se parte en la parte común (`comun.ts`), la capa de la web (`web.ts`) y la del toque (`toque.ts`), con las entradas `.`, `./web` y `./toque` (decisión 3): cada lado importa de la suya sus recetas ya armadas, y `.` trae los contratos y la lógica común. Antes, una prueba congela las clases de cada receta en cada variante | EX-17, EX-08 |
| S1 | `paquetes/ui-web` y `aplicaciones/talento/pruebas-e2e/` | La web usa común más web; `@source` apunta a la carpeta de `ui-recetas`, menos la capa del toque, la lista de lo que solo sirve en la web y las pruebas. Las capturas de las pantallas principales de Talento, antes y después (decisión 14) | EX-17, RF-TAL-19 |
| S2 | `paquetes/ui-recetas` | Las recetas comunes nuevas (`marcoConMenu`, `estadoDeLaPantalla`, `tabla`, `tema`), los contratos de opciones (`PropsComunesDe*`), la lógica pura en `logica/` (la pestaña marcada, el ancho de las columnas fijas, el modelo de la tabla) y `paridad.json` con lo que solo vive en la web y su motivo | EX-17, EX-26, EX-29 |
| S2 | `paquetes/ui-web` | `Tema` (pone `data-tema`, `data-radio` y `data-producto`, claro de fábrica), `MarcoConMenu`, `EstadoDeLaPantalla` y `Tabla`, cada uno con su historia, Playwright y axe | EX-17, EX-18, EX-26, EX-29 |
| S2 | `biome.json` | `ui-web` no importa `@coddvisor/ui-recetas/toque`, y `ui-movil` no importa `/web` | EX-08 |
| S3 | `pnpm-workspace.yaml` y `.github/dependabot.yml` | Uniwind; `@shopify/flash-list`, `react-native-svg`, `react-native-safe-area-context` y Reanimated en las versiones del SDK 58; si pasó T9, react-native-web 0.21 y `@storybook/react-native-web-vite`. Dependabot sube juntas las que trae Expo | EX-17 |
| S3 | `paquetes/ui-movil` (nuevo) | `Tema`, `Titulo`, `Parrafo`, `Boton`, `CampoDeTexto`, `EstadoDeLaPantalla`, `MarcoConMenu` y `Tabla`, con las mismas opciones que la web; sus historias; jest-expo con el reporter de «La app arranca» | EX-17, EX-18, EX-26, EX-29 |
| S3 | `aplicaciones/movil` | `global.css` con el tema del teléfono, `withUniwindConfig` en Metro, las letras con el plugin de expo-font, `Tema` en la raíz con claro y suave, que son los de fábrica. La muestra usa el catálogo. La ruta del catálogo, solo en la variante de prueba (decisión 4). `revisar-tienda` frena también el catálogo | EX-17, EX-18, EX-26, EX-29 |
| S3 | `biome.json` y `.dependency-cruiser.cjs` | **Se quita la excepción de la muestra.** La app no importa `uniwind`, `@shopify/flash-list`, `react-native-svg`, `@rn-primitives/*`, `tailwind-variants` ni `@coddvisor/ui-recetas` (decisión 15). El catálogo solo lo usa su ruta | EX-08, EX-17 |
| S3 | `herramientas/corridas-de-flujos.json`, `herramientas/flujos-en-el-aparato.ts` y `herramientas/telefono.test.ts` | Las corridas suman campos optativos (oscuro, letra máxima, ancho de 375 y etiquetas), y una cuarta corrida, «Perú, oscuro y letra máxima», solo para el catálogo. El caso de la muestra con `Text` pasa de «pasa» a «frena». No toca el flujo de GitHub, que ya lee la lista | EX-18, EX-08 |
| S3 | `herramientas/paridad-de-componentes.test.ts` (nuevo) | La prueba de la misma lista (decisión 10) | EX-08, EX-17 |
| S3 | `paquetes/LEEME.md`, `paquetes/tokens/LEEME.md` y la skill `sistema-de-diseno` | Que existen `ui-movil` y el tema del teléfono, y que React Native Reusables llega con lo primero que flota | EX-17 |

No se toca ningún módulo, tabla, ruta del servidor ni contrato. Cambian las
dependencias entre paquetes: `ui-recetas` y `ui-web` suman `@coddvisor/nucleo`
(decisión 6); nace `ui-movil`, que usa `tokens`, `ui-recetas` y `nucleo`, y no
`textos`: sus textos y el formateador le llegan por sus opciones, como ya pasa
en `ui-web`.

## Decisiones

**1. Se une por entregas: primero lo que usa la app de Talento.**
- Se decidió: S0 y la primera mitad de lo compartido ya están en `main` (T1 a
  T8 y T15 a T17). Lo que falta va en dos entregas, cada una en su solicitud
  con su `Plan:`. Ninguna toca `.github/workflows/` ni el candado.
  - **Primera entrega, lo que usa la app de Talento** (R16,
    `../../talento/rondas/r16-entrar-en-la-app/`): T9 a T14, T18, T19, T24 a
    T29, T33 a T35, T37, T39, T41 y T42. Trae las recetas en capas, `ui-movil`
    con `Tema`, `Titulo`, `Parrafo`, `Boton` y `CampoDeTexto`, la prueba de la
    misma lista, las historias de esos cinco y la puerta de Biome (decisión 15).
  - **Segunda entrega, lo que usa el ERP:** T20 a T23, T30 a T32, T36, T38
    y T40. Trae el Marco con su menú, los cuatro estados, la tabla, la muestra y
    el catálogo dentro del teléfono. No se empieza mientras el ERP y su app
    estén en pausa. Si una pantalla de Talento necesita una de estas piezas,
    esa tarea se adelanta en modo cambio.
  - **Este plan no lleva la línea «En pausa:»**, que frenaría también la
    primera entrega. Lo que espera lo dice `tareas.md`.
- Se descartó: unir solo con las 41 tareas hechas, que deja a la app de Talento
  esperando un menú y una tabla que su entrada no usa; y cerrar este plan y
  pasar lo del ERP a otro, que parte una especificación aprobada y deja sin
  destino los números de tarea que citan «La web arranca» y R16.
- (Cambio del 29-dic-2026. Antes eran cuatro solicitudes, S0 a S3, en ese
  orden, y la del teléfono traía los ocho componentes juntos. La S3 de «La app
  arranca», que esta esperaba, ya está en `main`.)
- Se rompe si: la S3 de «La app arranca» cambia las rutas de las que depende
  esta (`src/muestra/`, la tarea `revisar-tienda`, el bloque de la excepción en
  `biome.json`). Entonces las tareas de S3 se ajustan en modo cambio.

**2. Los tokens llegan al teléfono con Uniwind, en un tema generado.**
- Se decidió: Uniwind (ya elegido en `stack.json`, 1.14) lee
  `tema.movil.css`, que `generar.ts` arma desde la misma fuente que el de la
  web. Los modos se escriben como Uniwind los llama (`light` y `dark`), los
  valores ya resueltos, sin variables encadenadas, y cada letra con un solo
  nombre, porque React Native no acepta una lista de letras. Un tema por
  producto, al compilar: el generador recorre los productos del `resolver` sin
  nombrar ninguno.
- Se descartó: un `StyleSheet` generado, que duplica cada receta en objetos y
  rompe el punto 2 de la especificación; y NativeWind 5, cuyo soporte de
  Tailwind 4 y su costo en un Android barato están por confirmar.
- Se rompe si: `Uniwind.updateCSSVariables` no repinta lo ya dibujado (lo mide
  T9). Entonces las esquinas pasan a temas de Uniwind: claro y oscuro por cada
  escala, seis temas.

**3. Las recetas, en tres capas, todas a la vez.**
- Se decidió: cada receta se parte en la parte común, que solo lleva lo que
  entienden Tailwind y Uniwind; la capa de la web, y la del toque (`active:` y
  la variante `movimiento`). La lista de lo que solo sirve en la web es un
  dato, y una prueba la aplica a la parte común. El primer commit congela las
  clases que arma hoy cada receta en cada variante; el que separa no cambia
  ninguna.
  - **La lista lleva catorce familias de clases.** Ocho no dicen nada en un
    teléfono: `hover:`, `focus-visible:`, `motion-*:`, `cursor-*`, `sr-only`,
    `transition-*`, `has-*` y `min-h-dvh`. Las otras seis las midió la prueba
    T9 (`bench/resultados/catalogo-movil.md`, «Las recetas de verdad en el
    teléfono»): Uniwind las deja fuera sin avisar. Son lo que mira a los hijos
    (`[&>svg]:shrink-0`); la rejilla y las medidas que el teléfono no tiene
    (`grid-cols-1`, `col-start-1`, `sticky`, `w-fit`, `w-max`); lo que mira un
    atributo `aria` (`aria-invalid:`, `aria-busy:`); lo que dibuja una pieza de
    más (`before:`, `after:`, `backdrop:`); lo que mira al grupo (`group-*`); y
    el lugar entre hermanos y lo que se abre (`first:`, `last:`, `open:`).
  - **La parte común tampoco lleva un paso fuera de la escala** (`p-5`): en la
    web no hace nada y en el teléfono sí, porque Uniwind pide `--spacing`.
  - **Lo que el teléfono también necesita lo hace la capa del toque con una
    variante.** El borde del error de un campo, que la web pinta con
    `aria-invalid:`, en el teléfono es una variante que elige el componente.
  - **El borde del botón principal va en cada lado con su clase.** Con Uniwind
    1.14.0 la clase de hoy da un borde de 40 píxeles en vez de 4. Se queda en
    la capa de la web, tal como está, y la capa del toque la escribe con el
    cálculo al revés (`calc(-1*var(--line-primary-edge))`), que da 4 en los
    dos lados. Así la web no cambia ninguna clase y la foto de las recetas no
    se vuelve a congelar.
  - **La lista es un dato y crece con lo que se mide.** Vive en
    `paquetes/ui-recetas/solo-de-la-web.json`, y cada familia dice de dónde
    sale. Al separar las recetas, con las de ese día, se midieron tres más:
    lo que mira los colores forzados del sistema (`forced-colors:`), que
    Uniwind aplica siempre, sin mirar nada; lo que mira el ancho de su caja o
    a quien lo contiene (`@max-…:`, `in-…:`); y las clases propias de la hoja
    de la web. Una prueba de `ui-movil` arma cada receta del teléfono en cada
    variante y busca cada clase en la hoja que compila Uniwind: frena la que
    no llega y la que llega sin su condición. Así se nota el día en que una
    versión nueva de Uniwind deja fuera otra familia.
  - **Cada lado importa sus recetas ya armadas.** `./web` y `./toque` entregan
    cada receta con su parte común y su capa. `.` trae los contratos y la
    lógica común, no recetas: un componente no puede usar por descuido una
    receta sin su capa.
  - **El orden de las clases no se cuida.** Con las capas, las clases de la
    web quedan después de las comunes. Una prueba que mire el orden de las
    clases en el texto se ajusta para comprobar lo mismo sin exigir su lugar.

  (Cambio del 29-dic-2026, por el resultado de la prueba T9: antes, la lista
  llevaba solo las ocho primeras familias, y el plan no decía nada del borde
  del botón ni de los pasos fuera de la escala. Con la lista corta, 79 clases
  que el teléfono ignora quedaban en la parte común y las recetas se habrían
  tenido que partir dos veces.)

  (Segundo cambio del 29-dic-2026, al separar las recetas: antes, el plan no
  decía que la lista crece con lo que se mide, qué entrega cada entrada ni
  qué pasa con el orden de las clases.)
- Se descartó: separar solo las recetas que hoy tienen par en el teléfono, que
  deja dos reglas a la vez y obliga a R16 a separar otra vez; poner la capa
  de la web en `ui-web` y la del toque en `ui-movil`, que reparte la forma de un
  componente en dos paquetes; y corregir el borde del botón con una sola clase
  para los dos lados, que cambia una clase de la web ya congelada.
- Se rompe si: alguien empieza a fusionar clases con `tailwind-merge`. Hoy se
  usa `tailwind-variants/lite`, sin fusión: el orden de las capas no importa.
  También si una versión nueva de Uniwind deja fuera otra familia de clases:
  no avisa, así que se vuelve a medir con `medir/recetas-de-verdad.cjs` de la
  prueba T9 al subir Uniwind.

**4. Cada componente se ve solo, en el teléfono y en el navegador.**
- Se decidió: las historias se escriben una vez, en el formato de Storybook
  (`*.stories.tsx`), en `ui-movil`. Dos visores:
  - **en el teléfono, siempre:** la ruta `app/catalogo/[componente].tsx` de la
    app, solo en la variante de prueba. Arma cada historia con sus opciones,
    sin cargar Storybook, y recibe por enlace el modo y las esquinas. Maestro
    la recorre a 375 píxeles, en claro, en oscuro y con la letra al máximo;
  - **en el navegador, si pasa T9:** Storybook para React Native Web, con axe y
    una captura a 375, como `ui-web`.
- Se descartó: solo el navegador, que no es el teléfono (ni Hermes ni la letra
  del sistema); y Storybook dentro del aparato, que pide otro arranque de la
  app y no corre en GitHub.
- Se rompe si: T9 falla. Queda solo el visor del teléfono, como dice D4 («si la
  T9 falla, al principio solo para la web»).
- (Cambio del 29-dic-2026.) T9 pasó. El visor del navegador llega con la
  primera entrega (T34) y el del teléfono, con la segunda (T38 y T40).

**5. El campo de texto, sin librería de formularios.**
- Se decidió: `CampoDeTexto` controlado, con las opciones comunes `etiqueta`,
  `ayuda`, `error`, `inputMode`, `autoComplete` y `enterKeyHint` (que se llamen
  igual en los dos lados lo confirma T4). El valor y su evento son de cada
  lado. T4 elige la librería, y su adaptador llega con el primer formulario.
- Se descartó: atar el campo a la librería desde ya, que obliga a cambiar todos
  los campos si se cambia de librería; y esperar a T4 para diseñar el campo,
  que frena la función.
- Se rompe si: T4 mide que un `TextInput` controlado se retrasa en Hermes.
  Entonces entra una variante no controlada, con las mismas opciones.

**6. La tabla.**
- Se decidió:
  - **En el teléfono**, FlashList v2 (en `stack.json`, y la 2.3 viene con el
    SDK 58) dentro de un desplazamiento horizontal. La primera columna y la del
    importe siguen el corrimiento con `Animated` y el controlador nativo. La
    primera mide a lo más el 40 % y su texto baja de renglón: las filas tienen
    alto variable. **En la web**, `<table>` con `th scope`, las columnas fijas
    con `sticky` y TanStack Virtual.
  - **Dos formas, por su tipo:** la tabla *entera* (todas sus filas, como las
    líneas de una venta) puede llevar total, calculado de sus filas; la tabla
    *por páginas* pide una página a la vez a su fuente, con cursor y límite, y
    lleva la barra de EX-29; su total, si lo hay, llega de la fuente. Las dos
    dibujan solo las filas que se ven. Cuántas filas lleva una página es un
    dato, el mismo en todas las tablas.
  - **El reparto:** en la tabla entera, `repartirParaMostrar` del núcleo
    redondea cada fila con el modo del país y reparte la diferencia por el
    resto más grande, como ya hace `repartir`: S/ 100.00 en tres se ve 33.34 +
    33.33 + 33.33. Ninguna fila se aleja más de una unidad de su importe. Lo
    anulado va tachado, con su propio redondeo, y el total no lo cuenta. Si el
    total no sale de las filas, es un error con nombre, nunca un arreglo
    callado.
  - La lógica (las columnas fijas, el modelo de la tabla y el reparto) vive en
    `ui-recetas/logica/`, con el núcleo, y la usan los dos lados.
- Se descartó: un valor de Reanimated movido con un gesto, que no es un
  desplazamiento nativo y no lo corre un lector de pantalla; LegendList y
  FlatList, que quedan como salida si FlashList falla con React Native 0.88; y
  repartir también en la tabla por páginas, donde la página no muestra todas
  las filas del total.
- Se rompe si: FlashList v2 dentro del desplazamiento horizontal falla en
  Android 10 (se prueba primero en el emulador, y T6 lo mide en el aparato).
  También si la lógica crece hasta las vistas guardadas: entonces pasa a su
  propio paquete.

**7. El modo y las esquinas son opciones de `Tema`.**
- Se decidió: `Tema` recibe `modo` (`claro`, `oscuro` o `aparato`), `radios`
  (`suave`, `recto` o `redondo`) y `producto`, con los tipos de la lista de los
  tokens. De fábrica, claro y suave. En el teléfono llama
  `Uniwind.setTheme("light")` antes de dibujar, porque Uniwind abre siguiendo
  al aparato (comprobado), y `updateCSSVariables` al cambiar las esquinas,
  sin cerrar la app. Hasta que llegue Ajustes, la app pasa los valores de
  fábrica.
- Se descartó: guardar ya la elección en el teléfono, que inventa una fuente
  que la sincronización tendría que reemplazar; y seguir al teléfono hasta
  Ajustes, contra EX-18.
- Se rompe si: Ajustes no guarda la elección en el teléfono. La app abriría en
  claro un instante y después en oscuro. Ajustes lo guarda junto con la
  configuración que baja al teléfono.

**8. Las letras van dentro de la app.**
- Se decidió: archivos TTF fijos de 400, 500 y 700 en `marca/fuentes/`, cargados al
  compilar con el plugin de expo-font, que en Android registra una familia con
  un archivo por peso. `@coddvisor/tokens` dice qué archivos lleva cada
  producto: el sistema, Geist y Geist Mono; Talento, en R16, Space Grotesk y
  Space Mono. Que Geist tenga archivos fijos con licencia OFL está por
  confirmar.
  (Cambio del 29-dic-2026: antes decía 400 y 500. Los tokens sumaron el peso
  700 el 17-dic-2026, para la cifra grande y el rótulo, y la app lleva los
  tres.)
- Se descartó: cargarlas con la app abierta (`useFonts`), que parpadea y suma
  un paso al abrir; y los archivos variables, cuyo soporte en iPhone está por
  confirmar.
- Se rompe si: un producto pide un peso que no tiene archivo. La prueba de las
  letras lo frena.

**9. El Marco con la barra de abajo se llama `MarcoConMenu`.**
- Se decidió: `MarcoConMenu`, con `barra` (`pestanas` o `ninguna`) y `aqui`,
  la pantalla donde está la persona, obligatoria. Con barra, siempre marca una
  pestaña, y solo una: la de la fila o su grupo; «Más» si la fila o el grupo
  no tienen pestaña; y una pantalla sin fila marca la cuenta cuando la barra
  la tiene, o «Más» si no (cambio del 20-dic-2026, por «La web arranca»). Lo
  que la web de oficina le suma al marco (el negocio arriba, la cuenta con su
  menú, las filas del pie y el reparto de la barra) lo trae «La web arranca»
  (`../2026-12-11-la-web-arranca/`, filas 10 y 11) sobre este componente.
  En la web, bajo `tablet`, la barra va abajo; desde `desktop`, el menú va al
  costado con la fila marcada y su grupo abierto. El `Marco` de Talento, el
  marco de página, no cambia.
- Se descartó: renombrar el de Talento a `MarcoDePagina`, más limpio pero toca
  ocho usos de Talento sin que haga falta.
- Se rompe si: Talento en el teléfono necesita su marco de página. Lo trae R16
  con su par.

**10. La misma lista.**
- Se decidió: todo lo que exporta `ui-movil` lo exporta `ui-web` con el mismo
  nombre. Lo que solo vive en la web va en `ui-recetas/paridad.json` con su
  motivo (`BotonEnlace`, `Conversacion`...), así sumar un componente en un solo
  lado obliga a decirlo. Cada componente de cada lado cumple el
  `PropsComunesDe<X>` de `ui-recetas`; los eventos (`onClick`, `onPress`)
  quedan fuera del contrato. La prueba lee las exportaciones sin cargar los dos
  paquetes y, si falta algo, dice la lista de lo que falta.
  La prueba entra con los primeros cinco componentes y cuida a cada uno que
  llegue después, sin cambiarla. (Cambio del 29-dic-2026: antes esperaba a los
  ocho.)
- Se descartó: exigir los mismos nombres en los dos sentidos, que hoy falla por
  los veinte componentes de Talento; y un solo `tsconfig` con los tipos de la
  web y de React Native, que chocan.
- Se rompe si: alguien agrega a `paridad.json` lo que sí debía ir al teléfono.
  El motivo queda a la vista en la solicitud.

**11. El título y el párrafo, sí; las piezas de la entrada de Talento, no.**
- Se decidió: `Titulo` y `Parrafo` (las recetas ya existen y la web ya los
  tiene) se suman a los cinco, con su cambio en la especificación. Sin ellos,
  ninguna pantalla del teléfono puede escribir un texto, y la muestra no
  cumpliría su «Terminado cuando». El botón de Google, el marco de la entrada,
  el aviso de error, la tarjeta y la lista de datos quedan en R16, tarea T27,
  que ya cuenta con «lo que Tema y componentes no traiga».
- Se descartó: sumar las cinco piezas de R16 aquí, que vuelve a aprobar una
  especificación diez piezas más grande y mete la entrada de Talento (el logo
  de Google, la noche con el gato) en los cimientos del ERP.
- Se rompe si: la tarea T27 de R16, que trae esas cinco piezas, empieza antes
  de que la primera entrega esté en `main`. Su plan lo impide: T27 y sus
  pantallas esperan a los componentes del teléfono, que trae esa entrega.
  (Cambio del 23-dic-2026: decía que toda R16 esperaba y que estaba en pausa. Con el cambio de ese día, R16
  se retoma y lo suyo que no dibuja nada en el teléfono se adelanta:
  `../../talento/rondas/r16-entrar-en-la-app/plan.md`, «Antes de esta
  ronda». Ese mismo cambio le suma a R16 otra tarea sobre `ui-movil`, su T34:
  el campo del código, el separador y la espera del `Boton` de este plan, para
  entrar con el correo y un código.)

**12. «Reducir movimiento» en el teléfono.**
- Se decidió: la capa del toque tiene la variante `movimiento` (`normal` o
  `reducido`), y `ui-movil` la elige con lo que dice el aparato. Con
  `reducido`, nada sube, baja ni se encoge, y el principal presionado toma un
  tono más hondo (EX-17).
- Se descartó: `motion-reduce:`, que Uniwind no conoce (comprobado).
- Se rompe si: un componente del teléfono se mueve sin pasar por la variante.
  Lo frena la prueba de la parte común, que no deja `motion-*:` ni
  `transition-*` en ella.

**13. La barra de abajo con la letra al máximo.**
- Se decidió: la barra crece en alto (64 px como mínimo) y el nombre de cada
  pestaña baja de renglón; nunca se corta ni se esconde, porque cada pestaña
  lleva ícono y palabra (EX-18). Lo revisa `design-taste-frontend` en la
  captura de la cuarta corrida.
- Se descartó: dejar solo los íconos con la letra grande, contra EX-18.
- Se rompe si: con cinco pestañas al 200 % la barra se come más de un cuarto de
  la pantalla. Entonces el tope de la letra de la barra pasa a ser un token con
  nombre, a la vista.

**14. Cómo se comprueba que Talento se ve igual.**
- Se decidió: la prueba que congela las clases de cada receta corre en
  `pnpm verificar`, para siempre. Además, una sola vez, las capturas de las
  pantallas principales de Talento, tomadas dentro de la imagen de Docker de
  Playwright, antes y después de separar, con cero píxeles de diferencia; el
  resultado va en la solicitud S1.
- Se descartó: guardar las capturas de referencia en el repositorio y
  compararlas en GitHub, donde el Ubuntu de GitHub y la imagen de Docker pueden
  dibujar distinto.
- Se rompe si: `@source` deja de ver una carpeta y faltan clases. Lo ven las
  capturas.

**15. La puerta de Biome se cierra.**
- Se decidió: además de quitar la excepción de la muestra, la app no importa
  `uniwind` (que trae su propio `Text` y su `Pressable`, comprobado),
  `@shopify/flash-list`, `react-native-svg`, `@rn-primitives/*`,
  `tailwind-variants` ni `@coddvisor/ui-recetas`. Cada regla con su caso de
  control.
- Se descartó: dejarlo para cuando alguien lo use, cuando ya habría una
  pantalla que dibuja su propio control.
- Se rompe si: aparece otra librería con controles propios. La regla se
  extiende en la misma solicitud que la trae.
- (Cambio del 29-dic-2026.) La lista de lo que la app no importa (T37) entra
  con la primera entrega, para que esté antes que las pantallas de Talento; R16
  la extiende a su app (su T3). La excepción de la muestra se quita con la
  segunda (T36). Hasta entonces, la muestra solo puede usar los controles de
  `react-native`, y nada de la lista.

## Pruebas

Se escriben antes del código, en este orden. T4 y T9 no son pruebas del
sistema: viven en `bench/` y no nombran código.

| # | Prueba | Código | Cubre de «Terminado cuando» |
|---|---|---|---|
| 1 | T4 en `bench/`: el informe de React Hook Form frente a TanStack Form | — | Lo pide «Aclaraciones» |
| 2 | T9 en `bench/`: Storybook para React Native Web con Uniwind y los tokens, con los criterios de la decisión 4 | — | Decide el visor del navegador |
| 3 | `repartirParaMostrar`: S/ 100.00 en tres da 33.34 + 33.33 + 33.33; mil repartos al azar con semilla, con 0, 2 y 4 decimales, los tres modos, negativos y signos mezclados: las filas suman el total redondeado y ninguna se aleja más de una unidad; lo anulado no cuenta; un total que no sale de las filas es un error con nombre | EX-29, PL-04 | 33.34 + 33.33 + 33.33 = 100.00 |
| 4 | Cada variable del tema del teléfono existe en `light` y en `dark` y vale lo mismo que en la web, en cada escala de esquinas y en cada producto; lo generado es igual a su fuente | EX-17 | Cada medida igual a la web |
| 5 | Cada letra de cada producto tiene su archivo por peso, y el tema del teléfono da un solo nombre de letra | EX-17 | La letra dentro de la app |
| 6 | Las clases de cada receta en cada variante, congeladas antes de separar | EX-17 | Talento igual |
| 7 | Las capturas de Talento, antes y después, en Docker | RF-TAL-19 | Talento igual, por capturas |
| 8 | La parte común no lleva nada que solo sirve en la web (las catorce familias de la decisión 3 y las que se midan después) ni un paso fuera de la escala; la lista es un dato. En el teléfono, cada clase de cada receta llega a la hoja con su condición | EX-17, EX-08 | Recetas compartidas |
| 9 | Cada receta compartida declara sus parejas de texto y fondo, y cada una llega a AA en claro y en oscuro; ningún color de texto queda sin pareja; nada lleva sombra en reposo | EX-18, EX-17 | Contraste AA |
| 10 | La letra al máximo: ninguna parte con texto tiene alto fijo (solo alto mínimo), ningún `allowFontScaling={false}` y ningún tope de letra fuera de un token | EX-18 | La letra al máximo |
| 11 | La pestaña marcada: siempre una y solo una; una fila o un grupo sin pestaña (Ajustes o Ayuda, cuando no caben en la barra) marcan «Más»; una pantalla sin fila marca la cuenta si la barra la tiene, y «Más» si no; un caso de control quita la marca de «Más» y otro la de la cuenta en una pantalla sin fila, y la prueba falla con cada uno | EX-26 | Siempre una pestaña marcada |
| 12 | `ui-web`: el Marco con barra a 375 y con el menú al costado a 1280; la forma sin barra; los cuatro estados; la tabla por páginas con 5,000 filas pide una página y dibuja solo las que se ven; `th scope`; las fijas a 375; la tabla entera reparte; axe en claro y en oscuro | EX-26, EX-29, EX-18 | Los componentes en la web; 5,000 filas; sin barra |
| 13 | La misma lista: lo de `ui-movil` está en `ui-web` o en `paridad.json`, y las opciones cumplen `PropsComunesDe*` en los dos | EX-08, EX-17 | La prueba de la misma lista |
| 14 | jest-expo en `ui-movil`: `Tema` pide claro antes de dibujar; «aparato» con el teléfono en oscuro da oscuro; cambiar las esquinas sin desmontar llama `updateCSSVariables`; con «reducir movimiento» el botón usa `reducido`; la tabla con 5,000 filas pide una página y dibuja menos de las que tiene; tocar una fila la abre; los estados se anuncian | EX-17, EX-18, EX-29 | Claro de fábrica; oscuro; esquinas sin cerrar; 5,000 filas |
| 15 | Biome y dependency-cruiser: la muestra con `Text` ahora frena; `uniwind` y `@shopify/flash-list` desde la app frenan; el catálogo fuera de su ruta frena; `revisar-tienda` frena una versión con el catálogo | EX-08 | La muestra sin nada propio |
| 16 | Maestro, el catálogo: cada componente en claro y en oscuro a 375; con el teléfono en oscuro la app sigue en claro de fábrica, y con «aparato» se ve oscura; con la letra al máximo el botón principal y las pestañas se ven y se tocan; recto y redondo con la app abierta | EX-17, EX-18, EX-26 | 375 en claro y en oscuro; letra al máximo; claro de fábrica; esquinas |
| 17 | Los flujos de la muestra de «La app arranca» siguen pasando con `MarcoConMenu`, `Tabla`, `Titulo` y `Parrafo` | EX-29 | La muestra usa el catálogo |
| 18 | Talento: todas sus pruebas, sin tocarlas | RF-TAL-19 | Talento pasa sus pruebas |

Una prueba que vive en `aplicaciones/talento/` nombra un RF-TAL, como pide
`herramientas/requerimientos.ts`.

## Riesgos

- **Las versiones.** Uniwind pide React Native 0.81 o más nuevo y React 19:
  con React Native 0.88.2 y React 19.3.1 lo confirma T9. Uniwind lleva por
  dentro Tailwind 4.3.3 y la web, la 4.3.5: la prueba 8 deja en la parte común
  solo lo que entienden los dos. react-native-web 0.22 no le sirve a
  `@storybook/react-native-web-vite`: se usa la 0.21, que es la que pide el SDK
  58. Al planear, el catálogo de versiones tenía Storybook 10.6.9; subió a la
  11 el 16-dic-2026, y T9 prueba con la que tenga `pnpm-workspace.yaml`. Todo
  con la espera de 7 días.
- **Talento cambia de aspecto.** Lo cuidan las pruebas 6, 7 y 18, y la primera
  entrega pasa por `/revision-adversaria`.
- **El contraste en oscuro.** Las parejas nuevas (la pestaña sin marcar, la
  cabecera de la tabla y la columna fija que tapa a las de atrás) entran en la
  lista de `contraste.test.ts`.
- **Dos personas a la vez.** No hay datos compartidos: el tema y las esquinas
  son de cada aparato. Si dos solicitudes cambian los tokens, se vuelve a
  generar; la prueba 4 lo exige.
- **Sin internet.** Las letras y el tema van dentro de la app: se ve igual sin
  red. El estado «sin internet» es uno de los cuatro de cada pantalla.
- **Cien mil negocios, un millón de filas.** El tema va dentro de la app y las
  esquinas son un dato que baja con la configuración: no pesa sobre el
  servidor. La tabla pide por páginas, con cursor y límite, y dibuja solo lo
  que se ve.
- **Un segundo país.** La tabla recibe la moneda, el modo de redondeo y el
  formateador como datos. Chile se prueba con la muestra.
- **Una persona que nunca usó un programa.** Cada estado dice qué pasó y qué
  hacer (EX-04, EX-14), siempre hay una pestaña marcada y la letra grande no
  corta nada.
- **Lo que todavía no se sabe**, y qué tarea lo responde: si Uniwind entiende
  `@theme inline reference` y si `updateCSSVariables` repinta (T9); si
  jest-expo resuelve `className` (T9; si no, jest prueba el comportamiento y el
  aspecto lo prueban Maestro y la prueba 9); si FlashList funciona dentro del
  desplazamiento horizontal en Android 10 (la tarea de la tabla, en el
  emulador); si TalkBack y VoiceOver anuncian la tabla (a mano, con el
  catálogo); si `wm size`, `font_scale` y `simctl content_size` funcionan en
  GitHub (la tarea de las corridas).
- **La primera entrega no se ve en un teléfono hasta R16.** El catálogo dentro
  del teléfono (T38) y sus flujos (T40) van en la segunda. Mientras tanto, los
  cinco componentes se prueban con jest-expo y en el navegador, a 375, en claro
  y en oscuro. En un aparato los prueban primero los flujos de R16 (su T31),
  en oscuro y con la letra al máximo.
- **La cuarta corrida, sin flujos.** T39 dejó lista la corrida del catálogo,
  que solo abre flujos con su etiqueta, y esos llegan con T40. Unida antes,
  Maestro no tendría qué abrir y «App en Android» saldría en rojo. T42 saca su
  fila de la lista y T40 la devuelve.

## Qué no cambia

- Ningún módulo, migración, tabla, ruta del servidor ni contrato.
- `sistema/`, el candado y los flujos de GitHub.
- Cómo se ve Talento, su `Marco` y sus pruebas.
- Que la web siga al equipo cuando no lleva `data-tema`. `Tema` de `ui-web`
  abre en claro, pero ninguna pantalla de hoy lo usa todavía.
- Las piezas de la entrada de Talento en el teléfono (R16, T27 y, desde el
  23-dic-2026, T34).
- La tarjeta con una cifra y las píldoras, el color del negocio, la pantalla de
  Ajustes, el buscador y «Crear» del Marco, las vistas guardadas de la tabla
  (TanStack Table llega con la primera pantalla) y la medición de T6.

## Skills y revisores

- **Skills:** `sistema-de-diseno` (dónde vive cada pieza, la misma lista),
  `design-taste-frontend` (cómo se ve y se mueve cada componente, la barra con
  la letra al máximo), `pantalla` (la muestra y el Marco), `textos` (los textos
  de los estados y de la barra de páginas), `dinero-y-leyes` (el reparto),
  `personalizacion` (las esquinas del negocio y el modo de la persona) y
  `sin-conexion` (las letras y el tema sin red).
- **Subagentes:** `arquitecto`, que revisó este plan; `revisor-de-pantallas`,
  `revisor-estados-imposibles` (la tabla con total o por páginas, y que siempre
  haya una pestaña), `revisor-reglas-del-proyecto` y `verificador`.
- **`/revision-adversaria`:** en la primera entrega, porque separa las recetas
  que usa Talento y cambia las reglas de Biome; y en la segunda, porque trae la
  tabla con sus importes y quita la excepción de la muestra.
- **`/validar`:** en cada entrega, contra sus tareas. «Terminado cuando» de la
  especificación se comprueba entero en la segunda; la solicitud de la primera
  dice qué puntos cumple y cuáles esperan.
