# Construir suave con poco JavaScript: qué ofrece la web a diciembre de 2026 y cómo encaja en Talento

> **Correcciones.** Una verificación independiente revisó esta nota. Donde no coincidan, vale [verificacion.md](verificacion.md), parte 2. Lo que más cambia: **el CSS de la transición de esta nota pierde todos los toques**; use el corregido. Tampoco es cierto que cancelar no rescate el toque.

*23-dic-2026. Evidencia: [Guía] norma, documentación o datos oficiales de compatibilidad, [Obs] observación o medición a gran escala, [Empresa] cifra de la propia empresa, [Proveedor] de quien vende la herramienta, [Opinión], y [Medición propia] hecha hoy para esta nota. «(res.)»: solo se leyó un resumen de la página. «(sin verificar)»: viene de un buscador o de una fuente secundaria. Sin etiqueta, es lectura del código de este repositorio.*

**Palabras que se repiten.**

- **Baseline**: la marca común de los navegadores. «Nueva» significa que ya está en Chrome, Edge, Safari y Firefox. «Amplia», que lleva 30 meses ahí. «Limitada», que falta alguno.
- **Compositor**: la parte del navegador que mueve lo ya pintado sin molestar al programa. Lo que él anima no se traba.
- **Respaldo**: lo que ve quien tiene un navegador que no entiende la función.
- **Enrutador**: la pieza que cambia de página sin recargar (TanStack Router). **SPA**: web que llega vacía y se arma en el teléfono.
- **CSP**: la política de seguridad que dice qué puede cargar la página.
- **WebView**: el navegador que otras apps llevan dentro.

**En una línea.** Casi todo lo que hace suave a una web ya viene en el navegador, y Talento usa la mitad. Lo que falta es poco código. Pero hay dos trampas que solo se vieron al probar: la transición de React no anima con este enrutador, y la transición de fábrica se come los toques.

**Con qué navegadores se cuenta.** Vigentes al 23-dic-2026: Chrome y WebView de Android 159, Samsung Internet 31 (por dentro es Chromium 148, unas 11 versiones atrás), Safari de iPhone 27.3 (14-dic-2026) y Firefox 162 ([datos de MDN](https://github.com/mdn/browser-compat-data)) [Guía]. En el Perú, en noviembre de 2026: Chrome de computadora 55,67 %, Chrome de Android 27,04 %, Edge 6,11 %, Safari de iPhone 3,64 %, Firefox 2,24 % y Samsung Internet 0,48 % ([caniuse, datos de StatCounter](https://raw.githubusercontent.com/Fyrd/caniuse/main/region-usage-json/PE.json)) [Obs]. Es uso de todo tipo de webs, no de quien busca trabajo desde el celular.

**El ensayo de esta nota** [Medición propia]. Una web mínima con las versiones exactas del repositorio (React 19.3.1, TanStack Router 1.171.0, Vite 8.4.4), una lista de 30 tarjetas y su detalle, con datos que tardan 120 ms. Se corrió en Chromium 160 sobre una Mac M4, fuera del repositorio. No es un teléfono, y no se probó en Safari ni en Firefox.

---

## 1. Transiciones entre pantallas

**Conclusión.** La transición dentro de la misma web ya es Baseline nueva y sirve para llevar el título del aviso de la lista al detalle. Conviene hacerla con la opción del enrutador, no con el componente de React, que aquí no se activa. Y hay que sacar la raíz de la transición: con la raíz dentro, los toques que caen durante la animación se pierden.

**Hallazgos con su fuente**

| Función | Baseline | Chrome Android y WebView | Samsung | iPhone | Firefox |
|---|---|---|---|---|---|
| [Misma página](https://webstatus.dev/features/view-transitions) | Nueva, 14-oct-2025 | 111 | 22 | 18 | 144 |
| [Con tipos, para distinguir ir de volver](https://webstatus.dev/features/active-view-transition) | Nueva, 13-ene-2026 | 125 | 27 | 18.2 | 147 |
| [Entre documentos](https://webstatus.dev/features/cross-document-view-transitions) | Nueva, 8-dic-2026 | 126 | 28 | 18.2 | 162 |
| De un solo trozo de la pantalla | Limitada | 147 | 31 | No | No |

- **De fábrica dura 250 ms**, y mientras dura, lo capturado no recibe toques ([norma del W3C](https://www.w3.org/TR/css-view-transitions-1/)) [Guía] (res.). Choca con los 200 ms de EX-17: la duración se escribe a mano.
- **Se congela la pantalla mientras se cambia el contenido.** Chrome pide no esperar a la red ahí dentro ([Chrome](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)) [Guía] (res.).
- **React 19.3 volvió estable `<ViewTransition>`** el 9-sep-2026 ([React](https://react.dev/blog/2026/09/09/react-19-3)) [Guía] (res.). Solo se activa con actualizaciones marcadas como transición, no con las urgentes ([referencia](https://react.dev/reference/react/ViewTransition)) [Guía] (res.).
- **El enrutador guarda su estado fuera de React.** React trata esos cambios como urgentes ([useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)) [Guía] (res.). Es la causa más probable de lo de abajo.

**Lo que se midió** [Medición propia]

| Prueba | Resultado |
|---|---|
| `<ViewTransition>` con el estado propio de React (control) | Anima al ir y al volver |
| `<ViewTransition>` con TanStack Router | **0 transiciones** al ir y 0 al volver. No da error: solo no anima |
| Opción `defaultViewTransition: true` del enrutador | Anima al ir, al volver y **también en la primera carga** |
| La misma opción, con `types` que devuelve `false` al volver y al cargar | Anima solo al ir |
| Tocar una tarjeta durante la transición, tal como viene | **0 de 20** toques abrieron el aviso |
| Lo mismo, con `pointer-events: none` en la capa de la transición | 0 de 20 |
| Lo mismo, cancelando la transición al apoyar el dedo | 0 de 20 |
| Lo mismo, con `:root { view-transition-name: none }` | **20 de 20** |

- En la prueba de toques la animación se alargó a 400 ms, con toques a los 60 y a los 150 ms. Con 200 ms el hueco es más corto (no se probó).
- Con la raíz fuera, el título compartido siguió viajando de la tarjeta al aviso.
- Con la animación en 200 ms, la transición entera tomó de 217 a 315 ms; una corrida suelta llegó a 864. El cambio de contenido, de 5 a 81 ms.
- **El aviso de «el navegador ya animó».** Al volver con el gesto de deslizar, el navegador hace su propia animación y avisa con `hasUAVisualTransition` (Chrome 118, Safari 18, Firefox 149; [MDN](https://github.com/mdn/browser-compat-data)) [Guía]. Ni el enrutador ni React lo miran, según su código. Si no se anima al volver, el problema desaparece.

**En contra**

- **Cuesta en equipos lentos.** En 5 sitios y 120 000 vistas móviles, la transición **entre documentos** sumó 70 ms al pintado principal. En laboratorio, 5 ms sin freno y 77 con la CPU 20 veces más lenta y sin caché ([corewebvitals.io](https://www.corewebvitals.io/pagespeed/view-transition-web-performance)) [Proveedor] (res.). No informa significancia. No mide la transición dentro de una SPA.
- **Un caso real de pérdida de respuesta.** La guía de Shopify para tiendas pide cancelarla si la persona toca, porque retrasa el toque ([Shopify](https://shopify.dev/docs/storefronts/themes/best-practices/performance/cancel-view-transitions-on-interaction)) [Empresa] (res., sin cifras). En el ensayo de aquí, cancelar no rescató ese toque.
- **No se puede retomar a medio camino.** Una lista de rendimiento de animaciones la pone en nivel C por eso ([Motion](https://motion.dev/magazine/web-animation-performance-tier-list)) [Proveedor] (res.).
- **Hay una falla abierta del enrutador**: si la pestaña se oculta en plena transición, deja un error suelto en la consola. La navegación sí termina ([TanStack 7906](https://github.com/TanStack/router/issues/7906)) [Obs] (res.). Ensuciaría el registro de errores.
- **La primera carga también anima** con `true`: durante ese rato la portada no responde al dedo.

**Inferencias**

- En navegadores con transición pero sin tipos (Chrome 111 a 124, Safari 18.0, Firefox 144 a 146) el enrutador ignora la función `types` y anima siempre. Se resuelve preguntando antes si hay tipos y, si no, apagando la opción.
- Las transiciones entre documentos no aplican: Talento no cambia de documento. Servirían si el sitio público enlaza a Talento, y solo dentro del mismo origen. Son dos orígenes, así que no.
- Cuánto debe durar y qué debe viajar ya está en la nota hermana «Movimiento e inmersión en la web», secciones 3 y 4.

**Vacíos**

- No se probó en Safari, en Firefox ni en un Galaxy A16. La norma dice que los toques se pierden en todos, pero solo se comprobó en Chromium.
- No se halló en los reportes del enrutador uno que diga que `<ViewTransition>` no se activa. Puede cambiar en una versión nueva: conviene una prueba que avise.

---

## 2. Animación sin JavaScript

**Conclusión.** Entrar con suavidad ya funciona en Talento con `@starting-style`. Falta la salida: hoy los diálogos y los paneles desaparecen de golpe. Solo la posición, la escala, el giro y la opacidad son seguros en un celular barato; animar el alto sigue sin convenir.

**Hallazgos con su fuente**

| Función | Baseline | Chrome Android | Samsung | iPhone | Firefox | Respaldo |
|---|---|---|---|---|---|---|
| [`@starting-style`](https://webstatus.dev/features/starting-style) | Nueva, 6-ago-2024 | 117 | 24 | 17.5 | 129 | Aparece sin animar |
| [`transition-behavior: allow-discrete`](https://webstatus.dev/features/transition-behavior) | Nueva, 6-ago-2024 | 117 | 24 | 17.4 | 129, a medias | Desaparece sin animar |
| [`linear()`, curvas de resorte](https://webstatus.dev/features/linear-easing) | Amplia, 11-jun-2026 | 113 | 23 | 17.2 | 112 | No hace falta |
| [Atada al desplazamiento](https://webstatus.dev/features/scroll-driven-animations) | Nueva, 27-oct-2026 | 115 | 23 | 26 | 159 | Quieto |
| [`interpolate-size`, animar hasta «auto»](https://webstatus.dev/features/interpolate-size) | Limitada | 129 | 28 | No | No | Cambia de golpe |
| [WAAPI, animar desde el programa](https://webstatus.dev/features/web-animations) | Amplia, 2023 | 84 | 14 | 14 | 75 | No hace falta |

- **La salida desde la capa superior** (diálogos y menús) necesita además la propiedad `overlay`, que solo está en Chromium. Firefox acepta la sintaxis, pero no anima el paso a oculto ([MDN](https://github.com/mdn/browser-compat-data)) [Guía]. El respaldo seguro: marcar «cerrando», esperar la animación con `getAnimations()` y después cerrar.
- **Qué anima el compositor.** Posición, escala, giro y opacidad. Mover con `top` y `left` perdió el 50 % de los cuadros en la demostración de la guía; con `transform`, el 1 % ([web.dev](https://web.dev/articles/animations-guide)) [Guía] (res.). El filtro y el recorte también pueden, según el navegador; el color de fondo se repinta ([Motion](https://motion.dev/magazine/web-animation-performance-tier-list)) [Proveedor] (res.).
- **El ancho y el alto se calculan en cada cuadro.** Chrome los evita desde la versión 144 solo si el valor no cambia. Safari y Firefox no tienen esa mejora ([Bramus, equipo de Chrome](https://www.bram.us/2025/11/13/animating-css-width-or-height-no-longer-force-a-main-thread-animation-in-chrome-under-the-right-conditions)) [Guía] (res.). Por eso lo compartido debe medir lo mismo en las dos pantallas.
- **Safari 27.3 pasó sus animaciones por tiempo al mismo camino acelerado** que las de desplazamiento ([notas de Safari](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes)) [Guía].

**Qué usa ya Talento.** `starting:open:` en el panel lateral, el menú y el mensaje pasajero, solo al entrar. La escena de entrada solo mueve posición, escala y opacidad. `Dialogo.tsx` y `PanelLateral.tsx` se quitan de la página al cerrar: por eso no hay salida.

**En contra**

- Poner toda duración en 0,01 ms para «reducir movimiento» no conviene: la guía consultada (`modern-web-guidance`) lo desaconseja [Guía]. Se apaga caso por caso.

**Inferencias**

- La salida puede durar 120 ms, la medida que ya existe para cerrar un panel. Falta conectarla.
- Lo atado al desplazamiento no hace falta para ninguna tarea de Talento.

**Vacíos.** No se midió cuántos cuadros se pierden al abrir un panel en un A16 o un A07.

---

## 3. Forma, color y texto

**Conclusión.** Lo que da armonía sin costo ya es Baseline amplia: `color-mix`, `oklch`, `text-wrap: balance`, consultas de contenedor, `subgrid` y `:has()`. La curva continua llegó al iPhone hace nueve días y falta en Firefox: se puede usar como adorno, nunca como algo de lo que dependa el diseño.

**Hallazgos con su fuente**

| Función | Baseline | Chrome Android | Samsung | iPhone | Firefox | Para qué en Talento |
|---|---|---|---|---|---|---|
| [`corner-shape`](https://webstatus.dev/features/corner-shape) | Limitada | 139 | 30 | 27.3 | No | Tarjeta con curva continua |
| [`color-mix`](https://webstatus.dev/features/color-mix) y [`oklch`](https://webstatus.dev/features/oklab) | Amplia, 9-nov-2025 | 111 | 22 | 16.2 | 113 | Estados del botón desde un solo color |
| [Colores relativos](https://webstatus.dev/features/relative-color) | Nueva, 16-sep-2024 | 125 | 27 | 18 | 128 | Lo mismo; no hace falta |
| [`light-dark()`](https://webstatus.dev/features/light-dark) | Amplia, 13-nov-2026 | 123 | 27 | 17.5 | 120 | Ya resuelto con `data-tema` |
| [`text-wrap: balance`](https://webstatus.dev/features/text-wrap-balance) | Amplia, 13-nov-2026 | 114 | 23 | 17.5 | 121 | Títulos. Ya se usa |
| [`text-wrap: pretty`](https://webstatus.dev/features/text-wrap-pretty) | Limitada | 117 | 24 | 26 | No | Párrafos. Ya se usa |
| [`text-box`](https://webstatus.dev/features/text-box) | Nueva, 18-ago-2026 | 133 | 29 | 18.2 | 154 | Centrar de verdad la letra en el botón |
| [Consultas de contenedor](https://webstatus.dev/features/container-queries) | Amplia, 14-ago-2025 | 105 | 20 | 16 | 110 | Una tarjeta que se adapta a su sitio |
| [`subgrid`](https://webstatus.dev/features/subgrid) | Amplia, 15-mar-2026 | 117 | 24 | 16 | 71 | Alinear sueldo y distrito entre tarjetas |
| [`:has()`](https://webstatus.dev/features/has) | Amplia, 19-jun-2026 | 105 | 20 | 15.4 | 121 | Ya se usa |
| [Posición con ancla](https://webstatus.dev/features/anchor-positioning) | Nueva, 8-dic-2026 | 157 completa | 28 en parte | 27 | 162 | Menús sin cálculo en JavaScript |

- **`balance` tiene tope**: funciona hasta seis líneas, y Chrome pide no ponerlo en todo ([Chrome](https://developer.chrome.com/docs/css-ui/css-text-wrap-balance)) [Guía] (res.). Talento lo usa solo en títulos y lemas: está bien.
- **La curva continua sigue a su borde y a su sombra.** Sin soporte queda la esquina redonda normal, y eso basta como respaldo, según la guía consultada [Guía]. El gusto y la cuenta del radio están en la nota hermana «Formas suaves y calidez», sección 4.
- **El menú de hoy se ubica con JavaScript** (`ubicar()` en `Menu.tsx`) y se cierra al desplazar. Con ancla, el navegador lo sigue y lo voltea cuando no cabe.

**En contra**

- **El ancla es muy nueva.** La versión completa pide Chrome 157, y Samsung Internet va en 148. La parte básica (ubicar y voltear) está desde Chrome 128, Samsung 28, iPhone 26 y Firefox 147. Hay que usar solo esa parte.
- Hay otra trampa de respaldo: si se quita el margen de fábrica del menú sin preguntar por el ancla, en un navegador viejo queda pegado a una esquina. Va dentro de `@supports` [Guía].
- `text-box` cambia el alto del texto. Adoptarlo obliga a revisar el alto de todos los botones a la vez.

**Inferencias**

- Las consultas de contenedor son lo que más rinde de esta lista: la misma tarjeta sirve en la lista de 420 px y a todo el ancho del celular, sin variantes. Hoy solo las usa el cartel.
- Pasar los tokens a `oklch` no cambia lo que ve la persona. No es prioridad.

**Vacíos.** No se comprobó si Space Grotesk trae los datos que `text-box` necesita para centrar bien.

---

## 4. Controles: menos piezas propias, más del navegador

**Conclusión.** La base de Talento ya es la correcta: `<dialog>`, `popover` y `<select>` nativos. Faltan cuatro atributos baratos que ahorran toques en el teclado y en los formularios. FedCM y el `<select>` a medida deben esperar.

**Hallazgos con su fuente**

| Función | Baseline | Chrome Android | Samsung | iPhone | Firefox | WebView |
|---|---|---|---|---|---|---|
| [`popover`](https://webstatus.dev/features/popover) | Nueva, 27-ene-2025 | 116 | 23 | 18.3 | 125 | 114 |
| [`popover=hint`, globos de ayuda](https://webstatus.dev/features/popover-hint) | Nueva, 14-dic-2026 | 151 | No | 27.3 | 153 | 151 |
| [`closedby`, cerrar el diálogo tocando fuera](https://webstatus.dev/features/dialog-closedby) | Nueva, 14-dic-2026 | 134 | 29 | 27.3 | 141 | 134 |
| [`command` y `commandfor`](https://webstatus.dev/features/invoker-commands) | Nueva, 12-dic-2025 | 135 | 29 | 26.2 | 144 | 135 |
| [`<select>` a medida](https://webstatus.dev/features/customizable-select) | Limitada | 135 | 29 | 27 | No | 135 |
| [`field-sizing`, el campo crece solo](https://webstatus.dev/features/field-sizing) | Nueva, 16-jun-2026 | 123 | 27 | 26.2 | 152 | 123 |
| [`interestfor`, abrir al pasar el puntero](https://webstatus.dev/features/interest-invokers) | Limitada | 149 | 30 en parte | No | No | 142 en parte |
| [`inert`](https://webstatus.dev/features/inert) | Amplia, 11-oct-2025 | 102 | 19 | 15.5 | 112 | 102 |
| [`:user-invalid`](https://webstatus.dev/features/user-pseudos) | Amplia, 2-may-2026 | 119 | 25 | 16.5 | 88 | 119 |
| [`enterkeyhint`](https://webstatus.dev/features/enterkeyhint) | Amplia, 2-may-2024 | 77 | 12 | 13.4 | 94 | 77 |
| [FedCM, entrar con la cuenta del navegador](https://webstatus.dev/features/fedcm) | Limitada | 136 | 29 | No | No | **No** |
| [Passkeys (WebAuthn)](https://webstatus.dev/features/webauthn) | Amplia, 7-mar-2024 | 70 | 10 | 13 | 92 | Depende de la app |

- **Autocompletar ahorra.** En formularios de dirección y de tarjeta de webs populares de Estados Unidos, quien autocompleta abandona 75 % menos y tarda 35 % menos ([Chrome, 2024](https://developer.chrome.com/blog/autofill-insights-2024)) [Empresa] (res.). El propio estudio avisa que es correlación.
- **`enterkeyhint` no está en ningún campo de Talento.** Cambia la tecla del teclado a «Siguiente», «Buscar» o «Enviar». Son 0 KiB. `autocomplete` e `inputmode` sí están en nombre, celular, fecha, dirección y código.
- **Entrar con Google no funciona dentro de otras apps.** Google bloquea ese acceso en los WebView desde el 30-sep-2021 ([Google](https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/)) [Guía] (res.). Talento ya lo detecta (`navegador-de-otra-app.ts`). FedCM no lo arregla, porque tampoco está en WebView.
- **El WebView de una app grande puede ser otro.** Meta anunció en 2022 su propio WebView para Facebook en Android, porque mucha gente actualiza la app y no el del sistema ([Meta](https://engineering.fb.com/2022/09/30/android/launching-a-new-chromium-based-webview-for-android/)) [Empresa] (res.). No se puede suponer su versión: se pregunta por la función, nunca por el navegador.

**En contra**

- **El `<select>` nativo es mejor en el celular que uno a medida.** Abre la rueda o la lista del teléfono, con la letra que la persona eligió. A medida solo ganaría algo en la computadora.
- `field-sizing` sin tope puede empujar el botón fuera de la pantalla. Necesita alto mínimo y máximo.
- `closedby="any"` en un diálogo con texto escrito choca con EX-12 (nunca se pierde lo escrito). Solo sirve en diálogos sin campos.
- `:user-invalid` marca en rojo al salir del campo. Si no trae al lado qué hacer, rompe EX-04.

**Inferencias**

- `command` y `commandfor` abren un diálogo antes de que React termine de cargar. Hoy no sirve de nada: sin React no hay página. Vale recién con la página escrita en el servidor (sección 5).
- Las passkeys encajan con quien vuelve seguido, el negocio. Quien postula una vez usa el código que ya existe. Piden una función propia, con su plan.

**Vacíos.** No se comprobó qué dejan hacer con passkeys los navegadores de WhatsApp, TikTok e Instagram.

---

## 5. Rapidez: qué sirve en esta web y qué no

**Conclusión.** Las reglas de especulación no sirven dentro de una SPA y además la política de seguridad de hoy las bloquea en línea. La palanca de Talento es otra: pedir el aviso al apoyar el dedo, partir el programa por ruta y escribir la página pública en el servidor. TanStack Start ya es estable y permite lo último ruta por ruta.

Cuánto gana cada cosa está medido en la nota hermana «Velocidad que se siente», sección 4. Aquí va el cómo.

**Hallazgos con su fuente**

- **Especular no aplica adentro.** Las reglas solo sirven cuando el navegador cambia de documento, no en los cambios de ruta de una SPA ([Chrome](https://developer.chrome.com/docs/web-platform/prerender-pages)) [Guía] (res.). Soporte: [limitado](https://webstatus.dev/features/speculation-rules); Chrome 109, Samsung 21, iPhone 27.3 solo para pedir antes, sin preparar la página ([notas de Safari](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes)) [Guía]. Con ahorro de datos o batería baja, Chrome no especula.
- **La CSP de hoy, probada** [Medición propia]. Con la misma política del Worker:

| En el HTML | ¿Pasa? |
|---|---|
| Reglas de especulación en línea | **No.** Tendrían que ir en un archivo, con el encabezado `Speculation-Rules` |
| Atributo `style="…"` escrito en el HTML | **No.** El color no se aplicó |
| Bloque de datos `<script type="application/json">` | **Sí** |

- **La precarga del enrutador es por enlace.** Al tocar pide de inmediato; lo pedido vale 30 s ([TanStack](https://tanstack.com/router/latest/docs/framework/react/guide/preloading)) [Guía] (res.). Pero vive en sus propios enlaces. En Talento solo lo son `BotonALaPagina` y `EnlaceALaPagina` (`enlaces.ts`). Los del catálogo (`EnlaceDeLaPagina`) navegan con `alNavegar`: **encender `defaultPreload` no los toca**. Hay que darles un aviso de «voy a ir» que llame a `router.preloadRoute` al apoyar el dedo.
- **Lo que da en el ensayo** [Medición propia]: abrir el detalle pasó de 167 a 180 ms a 91 a 93 ms, con 80 ms entre apoyar y soltar. Los pedidos fueron los mismos, 3 y 3: lo precargado no se pidió dos veces. Son dos corridas por caso, no una estadística.
- **`content-visibility: auto`** no pinta lo que está fuera de la vista. [Nueva desde el 15-sep-2025](https://webstatus.dev/features/content-visibility): Chrome 108, Samsung 21, iPhone 26, Firefox 130. En una demostración bajó de 232 a 30 ms ([web.dev](https://web.dev/articles/content-visibility)) [Guía] (res.).
- **Volver al instante (bfcache).** Lo impiden `unload` y `no-store` en la página ([web.dev](https://web.dev/articles/bfcache)) [Guía] (res.). Talento no usa `unload`, y su HTML sale con `max-age=0`: puede entrar. Solo ayuda al volver desde otro sitio; dentro de la SPA cuenta `lo-cargado.ts`, que ya guarda la lista 5 minutos.
- **`scheduler.yield`** parte trabajos de más de 50 ms ([web.dev](https://web.dev/articles/optimize-long-tasks)) [Guía] (res.). Chrome 129, Samsung 28, Firefox 142; Safari no. Con el siguiente cuadro en 30 a 40 ms, hoy no hay qué partir.
- **Letra sin salto.** Las medidas de respaldo (`ascent-override` y sus pares) son [Baseline nueva desde el 14-dic-2026](https://webstatus.dev/features/font-metric-overrides), con el iPhone 27.3. `letras.css` no las tiene y ninguna letra se precarga.
- **React Compiler** es estable. En una tienda de Meta, cargas y navegaciones mejoraron hasta 12 % y algunas interacciones fueron 2,5 veces más rápidas ([React](https://react.dev/blog/2025/10/07/react-compiler-1)) [Empresa] (res.). Desde `@vitejs/plugin-react` 6.1 viene una versión en Rust que se prende con `compiler: true` ([LogRocket](https://blog.logrocket.com/rust-react-compiler-vs-babel/)) [Obs] (res.). El repositorio tiene la 6.3.1.

**Cómo escribir en el servidor la página pública**

| Camino | Qué da | Qué cuesta | Juicio |
|---|---|---|---|
| A. El Worker pega los datos del aviso en un bloque JSON | Ahorra el viaje a la API, 150 ms en la red mala. La CSP lo deja | Poco: el Worker ya pide y guarda ese aviso para la cabecera. Sigue sin verse nada antes del JavaScript | Primer paso |
| B. El Worker escribe un HTML de muestra y React lo borra | Se ve antes | Dos versiones de la misma pantalla. Rehacer la página devuelve el pintado principal a 1 760 ms (nota hermana) | No |
| C. Armar la ruta con las piezas del enrutador (`RouterServer`, `renderRouterToString`) | HTML de verdad, sin cambiar de marco | Escribir y cuidar a mano lo que Start ya trae | Solo si D no entra |
| D. TanStack Start con armado por ruta | Aviso y portada escritos; el panel sigue como hoy, con `ssr: false` | Cambia el arranque, la construcción y parte de la puerta | **Probar primero en una ruta** |
| E. Escribir al construir (prerender) | Páginas fijas, como ayuda y privacidad | Un aviso cambia por minuto: no sirve para avisos | Para lo fijo |

- Start llegó a 1.0 el 13-oct-2026 ([TanStack](https://tanstack.com/blog/tanstack-start-1-0)) [Proveedor] (res.). Cada ruta elige `true`, `false` o `'data-only'`, y una hija solo puede ser más restrictiva que su madre ([armado por ruta](https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr)) [Guía] (res.).
- Cloudflare lo recibe con Vite y admite un punto de entrada propio ([Cloudflare](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/)) [Guía] (res.). Eso importa: la puerta de hoy reparte más que Talento.
- **Trampa con la CSP.** Cinco componentes ponen medidas con `style={…}`: `Graficos.tsx` (dos), `BarraDeAvance.tsx`, `Cartel.tsx` y `EscenaDeEntrada.tsx`. Hoy funciona, porque React las pone desde el programa. Escritas en el servidor, el navegador las ignoraría. No conviene abrir la política: se cambian antes o esas rutas no se escriben en el servidor.

**En contra**

- `content-visibility` puede dejar contenido fuera del recorrido de algunas ayudas técnicas, según la guía de Chrome consultada [Guía]. Y sin medida reservada hace saltar la barra de desplazamiento. Con 20 avisos el ahorro es dudoso.
- El compilador de React tiene una cifra de campo más modesta: el toque bajó 15 %, de 275 a 240 ms, en una web en producción [Empresa] (sin verificar). Talento ya está en 30 a 40 ms: no arregla nada que hoy duela. React pide fijar su versión exacta si faltan pruebas.
- Una SPA no recibe castigo por serlo. Google recomienda no cambiar de arquitectura solo por la nota ([web.dev](https://web.dev/articles/vitals-spa-faq)) [Guía] (res.). El motivo aquí es otro: hoy la portada tarda 1,64 s en mostrar su título en la red mala (nota hermana).
- Hay un motor compatible con React de 23,3 KB frente a 69,2 KB, comprimidos ([TanStack Redact](https://tanstack.com/redact/latest/docs/performance)) [Proveedor] (res.). Va en 0.1, empeora la hidratación 21 % y no publica datos de celulares ni de Safari. No es base para un producto.

**Inferencias**

- Apoyar el dedo también inicia un desplazamiento, así que algún pedido se perderá. Es chico, y mucho menos que precargar todo lo visible, que paga la persona.

**Vacíos.** No se construyó Talento con Start. El costo real sobre la puerta y sobre el peso no se conoce.

---

## 6. La pantalla del celular: bordes, teclado y barra de abajo

**Conclusión.** Tres cambios en la línea de `viewport` y en la barra bastan para que la web se sienta como una app. Hoy Talento ya usa `dvh`, pero no reserva la zona del gesto de abajo ni dice qué hacer cuando sale el teclado.

**Hallazgos con su fuente**

- **`dvh` y `svh`** son [Baseline amplia desde el 5-jun-2025](https://webstatus.dev/features/viewport-unit-variants): Chrome 108, Samsung 21, iPhone 15.4, Firefox 101. Talento ya usa `min-h-dvh` y `max-h-dvh`.
- **De borde a borde en Android.** Desde Chrome 135, en teléfonos, la página se extiende bajo la barra del gesto si declara `viewport-fit=cover`. Sin eso, Chrome pone una franja propia que se retrae al desplazar ([Chrome](https://developer.chrome.com/docs/css-ui/edge-to-edge)) [Guía] (res.).
- **La receta de la barra fija.** Reservar `safe-area-max-inset-bottom` como relleno fijo y mover la barra con `bottom`. Poner el margen que cambia dentro del relleno obliga a recalcular en cada cuadro (misma fuente).
- **El teclado.** Desde Chrome 108 el teclado ya no achica la página: puede tapar lo que está fijo abajo. `interactive-widget=resizes-content` la vuelve a achicar ([Chrome](https://developer.chrome.com/blog/viewport-resize-behavior)) [Guía] (res.). Está en Chrome 108, Firefox 132 ([Mozilla](https://bugzilla.mozilla.org/show_bug.cgi?id=1916002), res.) y Safari 27.3 desde el 14-dic-2026 ([notas de Safari](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes)) [Guía].
- **La letra del teléfono.** `<meta name="text-scale" content="scale">` hace que la web respete el tamaño de letra elegido en Android. Chrome y WebView 146, Samsung 31; ni iPhone ni Firefox ([MDN](https://github.com/mdn/browser-compat-data)) [Guía]. Pide medidas en `rem`, sin alto fijo en lo que lleva texto y sin fijar la letra de la raíz.

**Qué tiene hoy Talento.** `width=device-width, initial-scale=1` y nada más. La barra de abajo es `fixed inset-x-0 bottom-0` con 4 rem, sin zona segura. La de acción es `sticky`.

**En contra**

- Poner `viewport-fit=cover` sin la zona segura es peor que no ponerlo: el gesto del teléfono taparía la barra. Van en el mismo cambio o no van.
- `resizes-content` achica la página al escribir. Con barra de pestañas y barra de acción fijas, en 360 × 640 puede quedar muy poco sitio para el campo. Hay que esconder la barra de pestañas mientras el teclado está abierto.
- `text-scale` puede partir tarjetas con el texto al 200 %. No se prende sin la prueba de letra grande en todas las rutas. El informe móvil, tema 5, ya pide probar al 200 %.

**Inferencias**

- En la conversación con el negocio, `resizes-content` es lo que mantiene «Enviar» a la vista. Es la pantalla que más gana.
- La línea de `viewport` vale para toda la web: no se puede prender en una sola ruta de la SPA. Se prueba entera.

**Vacíos.** No se probó en un teléfono con gestos ni con el teclado abierto en un iPhone 27.3.

---

## 7. Cómo se comprueba en máquina

**Conclusión.** Talento ya revisa accesibilidad en claro y oscuro, y el peso del JavaScript. Le faltan cuatro guardias: que nada salte, que el toque responda, 320 px en todas las rutas y las otras dos familias de navegadores. Ninguna reemplaza medir en la calle ni en un A16.

**Hallazgos con su fuente**

| Qué | Cómo | Límite |
|---|---|---|
| Accesibilidad | axe con Playwright, ya está | Halló el 57,38 % de 294 958 problemas en más de 13 000 páginas ([Deque](https://www.deque.com/automated-accessibility-coverage-report/)) [Proveedor] (res.). El resto lo ve una persona |
| Zoom de 400 % | Una pantalla de 320 px equivale a 1 280 px con ese zoom ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)) [Guía] (res.). La prueba: ancho 320 y que nada pida desplazar de lado | Tablas y mapas quedan fuera |
| Que nada salte (CLS) | `PerformanceObserver` de `layout-shift` dentro de Playwright | [Solo Chromium](https://webstatus.dev/features/layout-instability) lo informa |
| Que el toque responda (INP) | Toques de verdad y `event` con CPU frenada. [Baseline nueva desde el 12-dic-2025](https://webstatus.dev/features/event-timing), con Safari 26.2 | Es una señal, no el dato de la calle: el P75 pide visitas reales ([web.dev](https://web.dev/articles/inp)) [Guía] (res.) |
| Carga | Lighthouse CI 0.18.0, del 17-dic-2026, con Lighthouse 13.9.0 ([versiones](https://github.com/GoogleChrome/lighthouse-ci/releases)) [Guía] (res.) | Al solo cargar no hay toques: no da INP |
| Que no cambie sin querer | `toHaveScreenshot` | La imagen depende del sistema, la versión y el equipo ([Playwright](https://playwright.dev/docs/test-snapshots)) [Guía] (res.). Solo se compara en la misma máquina de GitHub |
| La calle | `web-vitals`, unos 3 KB comprimidos ([repositorio](https://github.com/GoogleChrome/web-vitals)) [Guía] (res.) | Es un dato que sale del teléfono: pasa antes por privacidad |

- **Medir dentro de una SPA ya se puede.** Chrome 151 cuenta los cambios de página sin recarga, y los datos públicos los muestran aparte desde octubre de 2026 ([Chrome](https://developer.chrome.com/docs/crux/release-notes)) [Obs] (res.). Con ellos, los sitios que cumplen todo suben de 57,5 % a 61,8 %.

**En contra**

- Las capturas fallan por un píxel de la letra. Sirven para el catálogo de componentes, no para páginas con datos (inferencia).
- Lighthouse CI repite en parte lo que hace `medir.ts`, que ya mide el resultado a la vista. Basta con un observador de CLS en las pruebas que ya existen (inferencia).

**Inferencias**

- Hoy todas las pruebas corren en Chromium. Los hallazgos de la sección 1 muestran por qué importa: una transición que «funciona» puede comerse toques, y solo se ve si la prueba toca a mitad de camino.
- El WebKit de Playwright no es el Safari del iPhone. Sirve de primer aviso, no de visto bueno.

**Vacíos.** No se midió cuánto tiempo suman a cada solicitud WebKit y Firefox.

---

## Qué adoptar

| Decisión | Qué | Por qué |
|---|---|---|
| **Adoptar ya** | Precarga al apoyar el dedo, con `router.preloadRoute` | De unos 170 a unos 92 ms en el ensayo, sin pedidos de más |
| | Partir el programa por ruta | Quien solo mira un aviso no baja el panel del negocio |
| | `enterkeyhint` en todo campo; `:user-invalid` | Amplias y sin costo |
| | Letra con medidas de respaldo y una precargada | Quita el salto; quien no la entiende queda como hoy |
| | Consultas de contenedor, `subgrid`, `color-mix` | Amplias, sin respaldo |
| | Pruebas de CLS, 320 px y toque a mitad de movimiento | Lo que no se prueba se rompe |
| **Con respaldo** | Título compartido de la lista al aviso, con la opción del enrutador | Nueva; sin ella, cambia de golpe |
| | Salida de diálogos y paneles, 120 ms | Firefox pide el respaldo de «cerrando» |
| | `viewport-fit=cover` con zona segura, e `interactive-widget` | Sin soporte, queda como hoy |
| | `field-sizing` en textos largos | Sin él, el alto fijo de hoy |
| | Ancla en menús, solo la parte básica | Sin ella, el cálculo de hoy |
| | `popover=hint` y `closedby`, sin campos escritos | Nuevas desde el 14-dic-2026; en Samsung falta la primera |
| | `corner-shape` | Adorno: sin ella, esquina redonda |
| | Datos del aviso en el HTML y, después, Start en una ruta | Lo de más peso, y lo más caro |
| **Esperar** | `<ViewTransition>` de React | No se activa con el enrutador de hoy |
| | React Compiler | Hoy el toque ya cumple. Se mide antes de sumarlo |
| | `text-scale` | Primero, la prueba de letra grande en todas las rutas |
| | FedCM, `<select>` a medida, `interestfor` | Sin iPhone, sin Firefox o sin WebView |
| | Passkeys | Buenas para el negocio, con su propio plan |
| | Transición de un solo trozo | Solo Chromium |
| **No usar** | Reglas de especulación dentro de Talento | No aplican a una SPA |
| | `interpolate-size` y animar el alto | Choca con EX-17 y falta en dos familias |
| | Animación atada al desplazamiento | Ninguna tarea la pide |
| | Transición de la pantalla completa (raíz) | Pierde toques: 0 de 20 |
| | `content-visibility` en la lista de 20 | Riesgo con ayudas técnicas y ganancia dudosa |
| | Motor alterno compatible con React | Versión 0.1, sin datos de celulares |

## Orden de construcción

| Paso | Qué | Impacto | Esfuerzo | Se sabe que salió bien si |
|---|---|---|---|---|
| 1 | Precarga al apoyar el dedo y pedidos en paralelo | Alto | Chico | `medir.ts`: abrir un aviso, 150 ms de mediana y 200 en P95 |
| 2 | Guardias: CLS, 320 px en todas las rutas, toque a mitad de movimiento, WebKit y Firefox en las cinco rutas públicas | Alto | Mediano | Las pruebas fallan si se rompe a propósito |
| 3 | Lo que no se nota: `enterkeyhint`, letra de respaldo, zona segura, teclado, texto que crece | Medio | Chico | CLS de 0,02; barra libre del gesto; «Enviar» a la vista con teclado |
| 4 | Partir por ruta | Alto en la primera visita | Mediano | Quien abre un aviso no baja el panel; baja el techo de 570 KiB |
| 5 | Datos del aviso dentro del HTML | Medio | Chico | 0 pedidos a la API al abrir un enlace compartido |
| 6 | Prueba de Start en la ruta del aviso, con plan y medida | El más alto en enlaces compartidos | Grande | Con JavaScript apagado se leen puesto, sueldo y distrito |
| 7 | Salida de diálogos y título compartido | Medio, en gusto | Mediano | 0 toques perdidos; 200 ms o menos; quieto con «reducir movimiento» |
| 8 | Ancla en menús y curva continua | Bajo | Chico | `ubicar()` desaparece cuando el respaldo ya no haga falta |

El movimiento va casi al final a propósito: sobre un pedido lento, solo adorna la espera.

---

## Reglas que salen de aquí

| N.º | Regla | Medida exacta | Por qué, con su fuente | Firmeza |
|---|---|---|---|---|
| 1 | Ninguna animación se come un toque | 20 de 20 toques a mitad de movimiento llegan a su botón. `:root` sin nombre de transición | 0 de 20 con la raíz dentro [Medición propia]; [norma](https://www.w3.org/TR/css-view-transitions-1/) | Alta en Chromium; media en los demás |
| 2 | Todo enlace interno pide al apoyar el dedo | 100 % de los enlaces a avisos; 0 pedidos repetidos; nunca la ficha de quien postula | De 167 a 180 a 91 a 93 ms [Medición propia]; [TanStack](https://tanstack.com/router/latest/docs/framework/react/guide/preloading) | Alta |
| 3 | Se anima al ir, no al volver ni al cargar | 0 transiciones al volver y en la primera carga; 1 al ir | El navegador ya anima el gesto de volver ([MDN](https://github.com/mdn/browser-compat-data)); ensayo propio | Media |
| 4 | Lo que viaja mide lo mismo en las dos pantallas | 1 elemento; diferencia de ancho y alto, 0 px | Si cambia, se recalcula en cada cuadro ([Bramus](https://www.bram.us/2025/11/13/animating-css-width-or-height-no-longer-force-a-main-thread-animation-in-chrome-under-the-right-conditions)) | Alta |
| 5 | Solo se mueve lo que mueve el compositor | 0 animaciones de `top`, `left`, ancho, alto o margen | 50 % de cuadros perdidos frente a 1 % ([web.dev](https://web.dev/articles/animations-guide)) | Alta |
| 6 | Lo que entra suave, sale suave | Entrar 200 ms, salir 120. Con respaldo en Firefox | Medidas que ya existen; [MDN](https://github.com/mdn/browser-compat-data) | Media |
| 7 | Una función nueva entra según su sello | Amplia: directo. Nueva: con `@supports` o pregunta previa. Limitada: solo adorno. 0 preguntas por el nombre del navegador | [webstatus](https://webstatus.dev); [WebView de Meta](https://engineering.fb.com/2022/09/30/android/launching-a-new-chromium-based-webview-for-android/) | Alta |
| 8 | Se mira el navegador más atrasado | La función debe estar en el Chromium de Samsung Internet (hoy 148) o tener respaldo | Va unas 11 versiones detrás ([MDN](https://github.com/mdn/browser-compat-data)) | Media: 0,48 % de uso |
| 9 | La barra de abajo respeta el gesto | 0 px de botón bajo la zona segura; `cover` y zona segura en el mismo cambio | [Chrome](https://developer.chrome.com/docs/css-ui/edge-to-edge) | Alta |
| 10 | El teclado nunca tapa la acción | «Enviar» y el campo a la vista en 360 × 640 con teclado abierto | [Chrome](https://developer.chrome.com/blog/viewport-resize-behavior) | Media |
| 11 | Cada campo dice su tecla | 100 % con `enterkeyhint`, y `autocomplete` donde exista un valor | [Chrome, 2024](https://developer.chrome.com/blog/autofill-insights-2024), con reparo | Media |
| 12 | Controles del navegador primero | 0 listas desplegables a medida en el celular; diálogo y menú nativos | Falta en Firefox ([webstatus](https://webstatus.dev/features/customizable-select)) | Alta |
| 13 | La página pública llega escrita, sin aflojar la seguridad | 0 cambios a `script-src` y `style-src`; 0 atributos `style` en ese HTML | Bloqueados con la política de hoy [Medición propia] | Alta |
| 14 | 320 px en todas las rutas | 0 px de desplazamiento lateral, en claro y oscuro | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Alta |
| 15 | axe es el piso, no el visto bueno | 0 fallas de axe y, además, una vuelta con teclado y lector por ronda | Ve el 57 % ([Deque](https://www.deque.com/automated-accessibility-coverage-report/)) | Media: cifra del proveedor |

La forma de cumplir las reglas 1, 3 y 4, probada en el ensayo:

```css
:root { view-transition-name: none; }
::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 200ms; }
@media (prefers-reduced-motion: reduce) { ::view-transition-group(*) { animation: none; } }
```

```ts
// Anima solo al ir. `__TSR_index` es interno del enrutador: necesita su prueba.
defaultViewTransition: {
  types: ({ fromLocation, toLocation }) =>
    !fromLocation || toLocation.state.__TSR_index < fromLocation.state.__TSR_index ? false : ["adelante"],
}
```

Probado con «reducir movimiento» encendido: nada se desplaza y queda un fundido de 200 ms. Si se quita también la animación de lo que sale y lo que entra, el cambio es de golpe.

---

## Qué confirma, matiza o contradice de las reglas EX

- **EX-17, confirma**: mover solo forma, opacidad y color. Es justo lo que el compositor hace sin trabarse.
- **EX-17, choca de fábrica**: la transición del navegador dura 250 ms y puede animar ancho y alto. Se cumple escribiendo la duración y compartiendo algo del mismo tamaño. La regla no necesita cambiar por esto.
- **EX-17, le falta algo**: habla de cuánto dura lo que se mueve, no de si se puede tocar mientras tanto. Propuesta: «ninguna animación detiene ni pierde un toque».
- **EX-17, le falta la salida**: nombra cerrar un panel en 120 ms, y hoy los paneles se cierran en 0.
- **EX-18, confirma y amplía**: 48 px no bastan si el gesto del teléfono tapa el botón. Propuesta: medir los 48 px por encima de la zona segura.
- **EX-20, confirma**: responder en 200 ms se logra pidiendo antes, no animando. La meta de 300 KiB la discute la nota hermana «Velocidad que se siente».
- **EX-08, confirma**: un solo menú y un solo diálogo. Pasar al ancla se hace una vez, en el catálogo.
- **EX-12, matiza**: «cerrar tocando fuera» no va en un diálogo con algo escrito.
- **EX-04, matiza**: marcar el campo en rojo sin decir qué hacer no cumple, aunque lo haga el navegador.
- **EX-26, sin conflicto**: la barra de abajo se queda. Solo se esconde mientras el teclado está abierto, y eso hay que escribirlo en la regla.

## Cómo supera a las bolsas grandes

Esta nota no midió a ninguna. Lo que sigue es la ventaja que dan estas piezas, no una comparación probada; los casos están en las notas hermanas.

- **Abrir un aviso se siente inmediato**, porque ya se pidió cuando el dedo bajó. No depende de tener más servidores.
- **Nada estorba al dedo**: ni capas, ni saltos, ni transiciones que tragan toques.
- **Se siente hecha para el teléfono**: el teclado dice «Siguiente», la lista es la del aparato y la barra respeta el gesto.
- **Un enlace compartido se lee aunque el programa no haya llegado**, cuando se cumplan los pasos 5 y 6.
- **Cero código de terceros**: la política de seguridad de hoy ya lo impide. Mantenerla es parte de la rapidez.

## Las diez cifras de más peso, para verificar

| N.º | Cifra | Fuente | Población |
|---|---|---|---|
| 1 | 0 de 20 toques llegan con la transición de fábrica; 20 de 20 sin la raíz | Medición propia | Chromium 160, animación de 400 ms, toques a 60 y 150 ms |
| 2 | 0 transiciones de `<ViewTransition>` con el enrutador | Medición propia | React 19.3.1 con TanStack Router 1.171.0 |
| 3 | De 167 a 180 ms a 91 a 93 ms al precargar | Medición propia | Dos corridas por caso, datos con 120 ms de demora, Mac M4 |
| 4 | 250 ms de duración de fábrica | [W3C](https://www.w3.org/TR/css-view-transitions-1/) | Norma |
| 5 | 70 ms más de pintado principal en celular | [corewebvitals.io](https://www.corewebvitals.io/pagespeed/view-transition-web-performance) | 5 sitios, 7 días, 120 000 vistas móviles; entre documentos |
| 6 | 50 % de cuadros perdidos con `top` y `left`; 1 % con `transform` | [web.dev](https://web.dev/articles/animations-guide) | Una demostración |
| 7 | 57,38 % de los problemas los halla axe | [Deque](https://www.deque.com/automated-accessibility-coverage-report/) | 294 958 problemas, más de 13 000 páginas |
| 8 | 75 % menos abandono al autocompletar | [Chrome](https://developer.chrome.com/blog/autofill-insights-2024) | Webs populares de Estados Unidos; correlación |
| 9 | Chrome de Android 27,04 % e iPhone 3,64 % en el Perú | [caniuse](https://raw.githubusercontent.com/Fyrd/caniuse/main/region-usage-json/PE.json) | Noviembre de 2026, todo tipo de webs |
| 10 | Chromium 148 en Samsung Internet, con Chrome en 159 | [MDN](https://github.com/mdn/browser-compat-data) | 23-dic-2026 |

*Herramientas usadas: la skill `modern-web-guidance` (sus guías de noviembre y diciembre van detrás de los datos de webstatus en Safari 27.3 y Firefox 162; donde chocan, mandan los datos) y Playwright 1.66 para el ensayo.*
