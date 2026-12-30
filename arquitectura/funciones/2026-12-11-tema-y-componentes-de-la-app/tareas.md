# El tema y los primeros componentes de la app

Autor: DR
Fecha: 2026-12-15

**Qué va ahora y qué espera** (cambio del 29-dic-2026; plan, decisión 1):

- **Primera entrega, lo que usa la app de Talento:** T9 a T14, T18, T19, T24 a
  T29, T33 a T35, T37, T39, T41 y T42. Va en una sola solicitud. De lo que
  faltaba al escribir este cambio, el orden es T19, T28, T29, T24, T33, T34,
  T37 y T42.
- **Segunda entrega, lo que usa el ERP:** T20 a T23, T30 a T32, T36, T38 y
  T40. No se empieza mientras el ERP y su app estén en pausa.

Las tareas de `plan.md`, en cuatro partes. S0 va primero
porque la especificación pide empezar por T4 y T9. S3 esperaba a la S3 de «La
app arranca» (`../2026-12-11-la-app-arranca/tareas.md`, T24 a T30), que creó
`aplicaciones/movil` y ya está en `main`. Donde una tarea dice «la solicitud
S1» o «la solicitud S3», vale la entrega que la traiga (plan, decisión 1).
Ninguna tarea toca un flujo de GitHub ni el candado. Cada tarea empieza por su
prueba.

## S0, las dos pruebas de riesgo

- [x] T1 La prueba T4 en `bench/formularios/`: el mismo formulario con React Hook Form y con TanStack Form, en Vite y en Expo 58 con el emulador, con Zod, las claves de error del catálogo y un campo por tipo. Cumple: EX-17.
  Hecho cuando: su informe en `bench/resultados/` dice, para las dos, cuántas veces se vuelve a dibujar por tecla, el peso en Hermes, si los tipos pasan con TypeScript 7, la demora al escribir en un `TextInput` controlado y si `inputMode`, `autoComplete` y `enterKeyHint` se llaman igual en la web y en el teléfono. (hecha por DR, 2026-12-23)
- [x] T2 La prueba T9 en `bench/catalogo-movil/`: el Storybook del catálogo (`pnpm-workspace.yaml`) con `@storybook/react-native-web-vite`, `uniwind/vite` y un tema del teléfono armado a mano desde los tokens de verdad. Cumple: EX-17, EX-18.
  Hecho cuando: su informe dice con qué versión de Storybook probó, y pasa o falla en cada criterio de la decisión 4 del plan: claro y oscuro, las esquinas cambiadas con la vista abierta, axe, una captura a 375, el tiempo de construir, si Uniwind entiende `@theme inline reference` y las variables encadenadas, si `updateCSSVariables` repinta lo ya dibujado y si jest-expo resuelve `className`. (hecha por DR, 2026-12-23)
- [x] T3 El resultado de T4 y T9 en `arquitectura/consultas/stack.json` (D4 dice si entra el visor del navegador; la librería de formularios queda elegida), en la sección 8 de `investigacion-del-stack-indice.md` y, si ganó TanStack Form, en la skill `pantalla`. Necesita: T1, T2. Cumple: EX-17.
  Hecho cuando: `pnpm verificar` pasa y la página «Consultar stack» muestra las dos decisiones con su fecha. (hecha por DR, 2026-12-23)

## S1, lo compartido

- [x] T4 `repartirParaMostrar` en `paquetes/nucleo`: redondea cada fila con el modo del país y reparte la diferencia por el resto más grande, sin contar lo anulado; un total que no sale de las filas vuelve como error con nombre. Cumple: EX-29, PL-04.
  Hecho cuando: la prueba «S/ 100.00 en tres se ve 33.34 + 33.33 + 33.33» pasa, y la de mil repartos al azar con semilla (0, 2 y 4 decimales, los tres modos, negativos y signos mezclados) comprueba que las filas suman el total redondeado y ninguna se aleja más de una unidad. (hecha por DR, 2026-12-26)
- [x] T5 `generar.ts` escribe `generado/tema.movil.css` en el formato de Uniwind, uno por producto, con los modos `light` y `dark`, los valores ya resueltos y cada letra con un solo nombre. Cumple: EX-17, EX-18.
  Hecho cuando: la prueba «cada variable del teléfono existe en claro y en oscuro y vale lo mismo que la de la web» pasa en cada escala de esquinas y en cada producto, y la de lo generado igual a su fuente también. (hecha por DR, 2026-12-26)
- [x] T6 `generar.ts` escribe `generado/radios.movil.ts`, cada escala de esquinas en píxeles, con su tipo, para que el teléfono cambie las esquinas sin cerrarse. Necesita: T5. Cumple: EX-17.
  Hecho cuando: la prueba «cada escala del teléfono tiene los mismos radios que la web» pasa. (hecha por DR, 2026-12-26)
- [x] T7 Las letras: Geist y Geist Mono en TTF de 400, 500 y 700, y Space Grotesk y Space Mono en TTF, en `marca/fuentes/` con su licencia OFL; en `fuente/`, cada letra dice sus archivos por peso, y `@coddvisor/tokens` dice qué archivos lleva cada producto. Necesita: T5. Cumple: EX-17.
  Hecho cuando: la prueba «cada letra de cada producto tiene su archivo por peso» pasa, y frena un caso de control con un peso sin archivo. (hecha por DR, 2026-12-26)
- [x] T8 La prueba que congela las clases que arma hoy cada receta en cada variante, antes de separar nada. Cumple: EX-17.
  Hecho cuando: la prueba «las clases de cada receta no cambian» pasa con las recetas de hoy y frena un caso de control con una clase de más. (hecha por DR, 2026-12-26)
- [ ] T9 Las capturas de referencia de las pantallas principales de Talento, tomadas dentro de la imagen de Docker de Playwright, antes de separar. Cumple: RF-TAL-19.
  Hecho cuando: la prueba de capturas de Talento, que nombra RF-TAL-19, corre en Docker y deja sus referencias fuera del repositorio, con la orden para repetirla en su LEEME.
- [ ] T10 Ordenar: `ui-recetas` tiene sus entradas `.`, `./web` y `./toque`, y las recetas de los controles (`boton`, `botonDeGoogle`, `campo`, `areaDeTexto`, `grupo`, `listaParaElegir`, `copiarEnlace`) se parten en común, web y toque; `ui-web` las arma con común más web. El borde del botón principal se queda en la capa de la web con su clase de hoy, y la capa del toque lo escribe con el cálculo al revés (plan, decisión 3). Va en su propio commit. Necesita: T8. Cumple: EX-17.
  Hecho cuando: la prueba «las clases de cada receta no cambian» y todas las pruebas de `ui-web` y de Talento pasan sin cambiarlas.
- [ ] T11 Ordenar: las demás recetas se parten igual, y `@source` de `ui-web` apunta a la carpeta de `ui-recetas`. Va en su propio commit. Necesita: T10. Cumple: EX-17.
  Hecho cuando: la prueba «las clases de cada receta no cambian» y todas las pruebas de `ui-web` y de Talento pasan sin cambiarlas.
- [ ] T12 La parte común no lleva nada que solo sirva en la web: las catorce familias de la decisión 3 del plan (las ocho que no dicen nada en un teléfono, como `hover:` y `focus-visible:`, y las seis que midió la prueba T9, como `[&>svg]:`, `aria-invalid:` y `first:`), ni un paso fuera de la escala (`p-5`); la lista vive en un archivo de datos. Necesita: T11. Cumple: EX-17, EX-08.
  Hecho cuando: la prueba «la parte común sirve en los dos lados» pasa y frena un caso de control por cada familia en la parte común, y otro con `p-5`.
- [ ] T13 Las capturas de Talento después de separar. Necesita: T9, T12. Cumple: RF-TAL-19.
  Hecho cuando: la prueba de capturas de Talento da cero píxeles de diferencia en Docker, y la solicitud S1 lo muestra.
- [ ] T14 Cada receta compartida declara sus parejas de texto y fondo, y ninguna lleva sombra en reposo. Necesita: T12. Cumple: EX-18, EX-17.
  Hecho cuando: la prueba «cada pareja llega a AA en claro y en oscuro» pasa, y frena un color de texto sin pareja y una receta con sombra en reposo.

## S2, la web

- [x] T15 Los contratos de opciones en `ui-recetas` (`PropsComunesDeBoton`, `DeCampoDeTexto`, `DeTitulo`, `DeParrafo`, `DeTema`, `DeMarcoConMenu`, `DeEstadoDeLaPantalla` y `DeTabla`), sin eventos, con los tipos de modo, esquinas y producto que dan los tokens. Necesita: T6. Cumple: EX-17.
  Hecho cuando: la prueba de tipos «los componentes de la web cumplen su contrato» pasa con `Boton`, `CampoDeTexto`, `Titulo` y `Parrafo`. (hecha por DR, 2026-12-26)
- [x] T16 La pestaña marcada, en `ui-recetas/logica/`: siempre una y solo una; una fila o un grupo sin pestaña (Ajustes y Ayuda, cuando no caben en la barra) marcan «Más»; una pantalla sin fila marca la cuenta si la barra la tiene, y «Más» si no. Espera a T3 de «La web arranca», que pone al día EX-26 en `04-experiencia.md`. Cumple: EX-26.
  Hecho cuando: la prueba «siempre hay una pestaña marcada, y solo una» pasa con y sin la cuenta en la barra, y sus dos casos de control, uno que quita la marca de «Más» y otro que quita la de la cuenta en una pantalla sin fila, la hacen fallar. (hecha por DR, 2026-12-26)
- [x] T17 El modelo de la tabla, en `ui-recetas/logica/`: la tabla entera con su total repartido y la tabla por páginas con su total de la fuente; el ancho de la primera columna, a lo más el 40 %; lo anulado no cuenta; cuántas filas lleva una página es un dato. Necesita: T4. Cumple: EX-29.
  Hecho cuando: la prueba «una tabla entera de S/ 100.00 en tres filas muestra 33.34 + 33.33 + 33.33» pasa, y la de tipos frena una tabla por páginas con total calculado de su página. (hecha por DR, 2026-12-26)
- [ ] T18 Las recetas nuevas `tema`, `marcoConMenu`, `estadoDeLaPantalla` y `tabla`, con su parte común, su capa de la web y su capa del toque (con la variante `movimiento`). Necesita: T12, T14. Cumple: EX-17, EX-26, EX-29.
  Hecho cuando: las pruebas de la parte común y del contraste pasan con las cuatro, con la cabecera de la tabla, la columna fija y la pestaña sin marcar en la lista de parejas.
- [ ] T19 `Tema` en `ui-web`: pone `data-tema`, `data-radio` y `data-producto`; de fábrica, claro y suave. Necesita: T15, T18. Cumple: EX-17, EX-18.
  Hecho cuando: la prueba «el tema abre en claro de fábrica» pasa, y la historia se ve en claro, en oscuro y con las tres escalas.
- [ ] T20 `MarcoConMenu` en `ui-web`: bajo `tablet`, la barra de abajo; desde `desktop`, el menú al costado con la fila marcada y su grupo abierto; y la forma sin barra. Necesita: T16, T19. Cumple: EX-26, EX-18.
  Hecho cuando: la prueba de Playwright con axe lo ve a 375 con la barra y una pestaña marcada, a 1280 con el menú al costado, y sin barra, en claro y en oscuro.
- [ ] T21 `EstadoDeLaPantalla` en `ui-web`: vacía, con su para qué y su primer paso; cargando, con avance después de un segundo; con un error, con qué hacer y «Reintentar»; y sin internet. Los textos llegan por sus opciones, revisados con la skill `textos`. Necesita: T19. Cumple: EX-18.
  Hecho cuando: la prueba de Playwright con axe ve los cuatro estados en claro y en oscuro, y el lector de pantalla los anuncia.
- [ ] T22 `Tabla` entera en `ui-web`: `<table>` con su nombre y `th scope`, la primera columna fija, los importes a la derecha, el total al pie repartido, lo anulado tachado y anunciado, y tocar una fila abre su registro. Necesita: T17, T19. Cumple: EX-29, EX-18.
  Hecho cuando: la prueba de Playwright con axe ve 33.34 + 33.33 + 33.33 = 100.00, las columnas fijas a 375 y la fila que se abre, en claro y en oscuro.
- [ ] T23 `Tabla` por páginas en `ui-web`: pide una página a su fuente, dibuja solo las filas que se ven con TanStack Virtual, y lleva la barra de EX-29 con «Anterior» y «Siguiente» de 48 px, desactivados en los extremos. Necesita: T22. Cumple: EX-29, EX-18.
  Hecho cuando: la prueba «una tabla con 5,000 filas pide una página y dibuja solo las que se ven» pasa en Playwright, y la historia lo muestra.
- [ ] T24 La regla de Biome de las capas: `ui-web` no importa `@coddvisor/ui-recetas/toque`, y `ui-movil` no importa `@coddvisor/ui-recetas/web`. Necesita: T12. Cumple: EX-08.
  Hecho cuando: la prueba de las reglas del teléfono frena sus dos casos de control, y el repositorio real pasa.

## S3, el teléfono

- [ ] T25 El catálogo de `pnpm-workspace.yaml` suma Uniwind, `@shopify/flash-list`, `react-native-svg`, `react-native-safe-area-context` y Reanimated en las versiones del SDK 58 y, si pasó T9, react-native-web 0.21 y `@storybook/react-native-web-vite`; Dependabot sube juntas las que trae Expo. Necesita: T3. Cumple: EX-17.
  Hecho cuando: `pnpm install` pasa con la espera de 7 días, y la prueba de Dependabot pasa.
- [ ] T26 El esqueleto de `paquetes/ui-movil`: su `package.json`, su `tsconfig`, jest-expo con el reporter de «La app arranca», el tema del teléfono para las pruebas y su `src/index.ts`. Necesita: T5, T25. Cumple: EX-17.
  Hecho cuando: `pnpm verificar` revisa los tipos y corre las pruebas de `ui-movil`, y su archivo de resultados llega al informe.
- [ ] T27 `Tema` en `ui-movil`: pide claro antes de dibujar, sigue al aparato con «aparato», cambia las esquinas sin desmontar y elige la variante `movimiento` con lo que dice el aparato. Necesita: T6, T15, T26. Cumple: EX-17, EX-18.
  Hecho cuando: las pruebas de jest-expo «abre en claro aunque el teléfono esté en oscuro», «con aparato y el teléfono en oscuro se ve oscuro» y «cambiar las esquinas no cierra la app» pasan.
- [ ] T28 `Titulo`, `Parrafo` y `Boton` en `ui-movil`, con la capa del toque, 48 por 48 como mínimo en lo principal y la variante `reducido`. Necesita: T27. Cumple: EX-17, EX-18.
  Hecho cuando: las pruebas de jest-expo del botón (48 por 48, presionado, con «reducir movimiento» y con el borde del principal del ancho que dice su token) pasan, y la prueba de la letra al máximo no encuentra ningún alto fijo ni ningún `allowFontScaling={false}`.
- [ ] T29 `CampoDeTexto` en `ui-movil`, con su etiqueta, su ayuda y su error, controlado, con las opciones comunes. Necesita: T27. Cumple: EX-18.
  Hecho cuando: la prueba de jest-expo «el campo anuncia su etiqueta y su error» pasa.
- [ ] T30 `EstadoDeLaPantalla` en `ui-movil`, con los cuatro estados. Necesita: T21, T28. Cumple: EX-18.
  Hecho cuando: la prueba de jest-expo «cada estado se anuncia y dice qué hacer» pasa con los cuatro, su historia se ve en el navegador y la prueba de la misma lista pasa.
- [ ] T31 `MarcoConMenu` en `ui-movil`, con la barra de abajo que crece en alto con la letra grande, y la forma sin barra. Necesita: T16, T20, T28. Cumple: EX-26, EX-18.
  Hecho cuando: la prueba de jest-expo «siempre hay una pestaña marcada, y solo una» pasa en el teléfono, la forma sin barra no dibuja la barra, su historia se ve en el navegador y la prueba de la misma lista pasa.
- [ ] T32 `Tabla` en `ui-movil`: FlashList v2 dentro de un desplazamiento horizontal, la primera columna y la del importe fijas, la primera de a lo más el 40 % con su texto en dos renglones, la tabla entera y la por páginas. Necesita: T17, T23, T28. Cumple: EX-29.
  Hecho cuando: las pruebas de jest-expo «una tabla con 5,000 filas pide una página y dibuja menos de las que tiene», «33.34 + 33.33 + 33.33 = 100.00» y «tocar una fila la abre» pasan, su historia se ve en el navegador y la prueba de la misma lista pasa.
- [ ] T33 La prueba de la misma lista en `herramientas/paridad-de-componentes.test.ts`, con `ui-recetas/paridad.json` y su motivo para lo que solo vive en la web, y la prueba de tipos «los componentes del teléfono cumplen su contrato». Necesita: T19, T28, T29. Cumple: EX-08, EX-17.
  Hecho cuando: la prueba pasa con el repositorio real y, con un componente de más en `ui-movil`, falla diciendo la lista de lo que falta.
  (Cambio del 29-dic-2026: antes esperaba también a T20, T21, T23 y T30 a T32. Entra con los cinco componentes que ya tienen su par, y T30, T31 y T32 no terminan si ella no pasa.)
- [ ] T34 Las historias de `ui-movil` (`*.stories.tsx`), cada componente en claro y en oscuro y en las tres escalas y, si pasó T9, Storybook para React Native Web con axe y una captura a 375. Necesita: T33. Cumple: EX-17, EX-18.
  Hecho cuando: cada componente de `ui-movil` tiene su historia, y si pasó T9, la prueba del visor del navegador pasa con axe.
  (Cambio del 29-dic-2026.) Entra con los cinco componentes de la primera entrega. T30, T31 y T32 traen cada una la historia del suyo.
- [ ] T35 `aplicaciones/movil` usa el tema: `global.css` con `tema.movil.css`, `withUniwindConfig` en Metro, las letras con el plugin de expo-font según lo que dice `@coddvisor/tokens`, y `Tema` en la raíz. Necesita: T7, T27. Cumple: EX-17.
  Hecho cuando: la app compila en el trabajo «App en Android» y la prueba de jest-expo «la app abre en claro y con la letra de su producto» pasa.
- [ ] T36 La muestra de «La app arranca» usa `MarcoConMenu`, `Tabla`, `Titulo` y `Parrafo`, y se quita su excepción de Biome; en `herramientas/telefono.test.ts` su caso pasa de «pasa» a «frena», y la solicitud lo dice. Necesita: T31, T32, T35. Cumple: EX-08, EX-26, EX-29.
  Hecho cuando: la prueba de las reglas del teléfono frena la muestra con `Text`, y los flujos de la muestra pasan en el trabajo «App en Android».
- [ ] T37 Se cierra la puerta: la app no importa `uniwind`, `@shopify/flash-list`, `react-native-svg`, `@rn-primitives/*`, `tailwind-variants` ni `@coddvisor/ui-recetas`. Necesita: T35. Cumple: EX-08, EX-17.
  Hecho cuando: la prueba de las reglas del teléfono frena un caso de control por cada una, también dentro de la muestra, y el repositorio real pasa.
  (Cambio del 29-dic-2026: antes esperaba a T36.) La muestra conserva hasta T36 su permiso para los controles de `react-native`, y ninguno más. `metro.config.js` y `global.css` siguen usando Uniwind: así se conecta el tema.
- [ ] T38 La ruta `app/catalogo/[componente].tsx`, solo en la variante de prueba, que arma cada historia y recibe por enlace el modo y las esquinas; solo su ruta la usa, y `revisar-tienda` frena una versión para las tiendas que la traiga. Necesita: T30, T31, T32, T34, T35. Cumple: EX-17, EX-18.
  Hecho cuando: la prueba de fronteras frena el catálogo fuera de su ruta, y la de `revisar-tienda` frena una versión con el catálogo.
- [ ] T39 Las corridas suman campos optativos (oscuro, letra máxima, ancho de 375 y etiquetas), `flujos-en-el-aparato.ts` los aplica en Android y en iPhone, y entra la cuarta corrida, «Perú, oscuro y letra máxima», solo con la etiqueta del catálogo. Cumple: EX-18.
  Hecho cuando: la prueba de las corridas comprueba los campos nuevos, y las tres corridas de hoy no cambian.
- [ ] T40 Los flujos de Maestro del catálogo: cada componente en claro y en oscuro a 375; claro de fábrica con el teléfono en oscuro, y oscuro con «aparato»; el botón principal y las pestañas se ven y se tocan con la letra al máximo; recto y redondo con la app abierta. Devuelve a `herramientas/corridas-de-flujos.json` la cuarta corrida, que sacó T42. Necesita: T38, T39. Cumple: EX-17, EX-18, EX-26.
  Hecho cuando: en la solicitud S3, el trabajo «App en Android» corre los flujos del catálogo y el informe los muestra, con sus capturas.
- [ ] T41 `paquetes/LEEME.md`, `paquetes/tokens/LEEME.md` y la skill `sistema-de-diseno` dicen que existen `ui-movil` y el tema del teléfono, y que React Native Reusables llega con lo primero que flota. Necesita: T26. Cumple: EX-17.
  Hecho cuando: las tres páginas lo dicen y la revisión de reglas del proyecto no encuentra nada.
- [ ] T42 La primera entrega se puede unir sin los flujos del catálogo: la fila de la cuarta corrida sale de `herramientas/corridas-de-flujos.json` hasta T40, porque todavía no hay ningún flujo con su etiqueta. Lo que T39 le enseñó al programa se queda, y sus pruebas usan una corrida escrita en la prueba. Necesita: T39. Cumple: EX-18.
  Hecho cuando: la prueba «cada corrida con etiquetas tiene al menos un flujo que las lleva» pasa con el repositorio real y frena un caso de control, y el trabajo «App en Android» pasa con las tres corridas de siempre.
  (Nueva el 29-dic-2026.)
