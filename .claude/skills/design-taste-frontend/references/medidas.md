# Medidas de la versión ganadora, como propuesta de tokens

Los valores concretos que usó la versión que ganó la prueba del 2-dic-2026. Son
una **propuesta**: entran a `paquetes/tokens` (formato DTCG, tres niveles) y a
`ui-recetas` por la skill `sistema-de-diseno`, nunca pegados como CSS.

Las notas de investigación que se citan aquí están en
`arquitectura/research_notes/`, y las variantes de la prueba en `bench/`.

## Cómo leer las tablas

- **Nombre propuesto:** en inglés, como decidió el fundador el 3-dic-2026 (D1,
  en EX-17). Es provisional hasta que nazca `paquetes/tokens`. El nivel
  (primitivo, semántico o de componente) lo fija `sistema-de-diseno`.
- **Fuente G:** la versión ganadora,
  `bench/diseno/variantes/design-taste-frontend-marca/`.
  - «G base»: el bloque común de las cuatro pantallas (la línea 21 de cada una).
  - «G web» y «G móvil»: el bloque de su cara (línea 24 de `web-*.html` o de
    `movil-*.html`).
  - «G inicio» y «G ventas»: el bloque propio de esa pantalla (línea 27).
- **Fuente K:** el kit original, taste-skill 2.5.1, commit
  `952435f63acece7d2fcb4b4d3c1786c1c43603e0`, carpeta `skills/taste-skill/`.
  Se cita el archivo (`assets/system.css`, `assets/motion/motion.css`, etc.).
- **Nivel:** leído en los archivos. Los contrastes de la última tabla están
  calculados con la fórmula de WCAG 2.2.
- **Ningún color va aquí como valor.** Los colores son papeles de
  `marca/colores.css`; esta página solo dice qué papel toma cada pieza.

## Espacios

| Nombre propuesto | Valor | Uso | Fuente |
|---|---|---|---|
| `space-1` a `space-10` | 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px | todo margen, separación y relleno | G base `--s-1` a `--s-10`; K `assets/system.css` |
| `gutter-phone` | 16 px | margen a cada lado en el teléfono | G móvil `--gut`. El kit pone 24 (K `system.css`, bajo 640 px) |
| `page-padding` | 32 px; 24 bajo 1200 px | relleno de la página en la web | G web `--pad` |
| `card-padding` | 24 px | relleno de la tarjeta | G base `.card`. K `system.css` da 16 y 24 desde 640 px |
| `page-gap` | 24 px | entre bloques de una pantalla web | G inicio y G ventas `.page` |
| `screen-gap` | 16 px | entre bloques de una pantalla del teléfono | G móvil `.screen` |

**Valores fuera de la escala** que usó la ganadora: 14 px (filas de tareas,
separación en las acciones grandes), 10 px (filas del carrito, cifras de
ventas), 6 px (filtros, estados, menú de fila) y 2 px (entre ítems del menú
lateral). Se llevan al paso más cercano o se vuelven tokens de componente con
nombre.

## Medidas de la pantalla

| Nombre propuesto | Valor | Uso | Fuente |
|---|---|---|---|
| `sidebar-width` | 248 px; 80 bajo 1200 px | menú lateral de la web | G web `--side-w` |
| `topbar-height` | 72 px | barra de arriba de la web | G web `--top-h` |
| `tabbar-height` | 64 px | barra de pestañas del teléfono | G móvil `--tab-h` |
| `actionbar-height` | 73 px (12 + 48 + 12 + 1 de borde) | barra de la acción principal en el teléfono | G móvil `--foot-h` |
| `scroll-padding-bottom` | las dos barras + 16 px | que el foco nunca quede bajo una barra | G móvil `html` |

## Radios

| Nombre propuesto | Suave (la de siempre) | Recto | Redondo | Uso | Fuente |
|---|---|---|---|---|---|
| `radius-control` | 8 | 4 | 10 | campos, ítems de menú, filtros | G base `--r-sm`; K `system.css` `data-radius` |
| `radius-panel` | 12 | 6 | 16 | avisos, menús, opciones, cuadro del ícono | G base `--r-md` |
| `radius-card` | 20 | 8 | 24 | tarjetas, tablas, carrito | G base `--r-lg` |
| `radius-button` | 8 | 4 | 999 | botones y pestañas | G base `--r-btn` |
| `radius-check` | 6 | | | la casilla | G base `.m-check` |
| `radius-pill` | 999 | 999 | 999 | la píldora del selector de pocas opciones | Decisión de la fundadora del 6-dic-2026; no viene de la ganadora. Va igual en las tres escalas: una píldora recta deja de ser píldora |

Las tres columnas son las tres escalas del kit. Sirven de lista cerrada para el
radio que elige el negocio (`sistema-de-diseno`, tema del negocio). La
ganadora usó la suave.

## Letras

La familia es Geist, y Geist Mono para códigos y comprobantes (D10, aprobada
el 3-dic-2026). Los tamaños valen con cualquier familia de la lista cerrada.

| Nombre propuesto | Valor | Uso | Fuente |
|---|---|---|---|
| `font-size-label` | 13 px, peso 500, alto 1.4, espaciado +0.01em | rótulos y cabeceras de tabla; el mínimo | G base `.t-label` |
| `font-size-small` | 14 px, alto 1.5 | tablas densas, notas, campos de filtro | G base `.t-small` |
| `font-size-body` | 16 px, alto 1.55 | texto corrido, botones, campos | G base `body` |
| `font-size-lead` | 18 px; 20 desde 1024 px | importes en listas | G base `--t-lead` |
| `font-size-card` | 18 px; 20 desde 1024 px, peso 500, alto 1.3, espaciado -0.01em | título de tarjeta y acciones grandes | G base `.t-card` |
| `font-size-h2` | 24 px; 28 desde 1024 px, alto 1.2 | título de bloque en la web | G base `--t-h3` |
| `font-size-h1` | de 30 a 48 px según el ancho, alto 1.1 | título de la pantalla en la web | G base `--t-h2`; ver nota |
| `font-size-h1-phone` | 30 px, alto 1.1 | título de la pantalla en el teléfono | G móvil `h1` |
| `font-size-h2-phone` | 16 px, peso 500, alto 1.4 | título de bloque en el teléfono | G móvil `h2` |
| `font-size-figure` | 28 px, alto 1.2, espaciado -0.02em | las tres cifras del inicio | G inicio `.fig__val` |
| `font-weight-regular`, `font-weight-medium` | 400 y 500 | los dos únicos pesos | G base |
| `title-tracking` | -0.035em con Geist | títulos; con otra letra de la lista, se mide de nuevo | G base `--display-tracking` |

**Nota.** La ganadora bajó un paso la escala del kit: su título de pantalla usa
el tamaño de `h2` del kit y su título de bloque, el de `h3`, porque la escala
grande del kit es para sitios (notas del kit en `bench/`). Usó 15 px en el menú
lateral y en la búsqueda, y 17 px en el botón de la barra de abajo: no están en
la escala y se llevan a 14 o 16.

## Controles

| Nombre propuesto | Valor | Uso | Fuente |
|---|---|---|---|
| `control-height` | 48 px | botón principal, campos, opciones en fila, barra de acción | G web y G móvil `--btn-h`. El kit da 44 (K `system.css`) |
| `control-height-md` | 44 px | ítems del menú lateral, búsqueda web, paso − +, montos rápidos | G web `.nav-item`, `.search`; G móvil `.step`, `.quick` |
| `control-height-sm` | 36 px | botón chico, pestañas, filtros, ítems del menú de fila | G base `--btn-h-sm`; K `system.css` |
| `button-padding-x` | 24 px; 16 en el chico | relleno a los lados | G base `.btn`, `.btn--sm` |
| `button-gap` | 8 px | entre ícono y texto | G base `.btn` |
| `field-padding-x` | 12 px | relleno del campo | G base `.field` |
| `field-label-gap` | 8 px, rótulo a 14 px y peso 500 | rótulo arriba del campo | G base `.field` |
| `amount-field-height` | 56 px, cifra a 24 px y peso 500 | «¿Con cuánto le pagan?» | G móvil `.paid` |
| `check-size` | 20 px; visto de 10 por 6 con trazo de 2 | la casilla | G base `.m-check` |
| `radio-size` | 18 px, borde de 1.5 px | la opción redonda | G móvil `.opt input` |
| `table-row-height` | 48 px; cabecera 40 | filas de la tabla web | G ventas `.tbl` |
| `tile-min-height` | 76 px | los productos frecuentes de la caja | G móvil `.tile` |
| `action-tile-height` | 80 px, cuadro del ícono de 44 | las acciones grandes del inicio | G inicio `.act` |
| `line-width` | 1 px | bordes y líneas | G base |
| `selected-border-width` | 2 px | borde de la opción elegida | G móvil `.opt` |

**Choque con la prueba de EX-18.** En la web, la prueba de
`04-experiencia.md` pide 48 en botones, enlaces y campos. `control-height-md`
y `control-height-sm` solo valen en el teléfono mientras un administrador del
repositorio no cambie esa prueba. En la web, todo control usa `control-height`.

## Foco

| Nombre propuesto | Valor | Fuente |
|---|---|---|
| `focus-ring-width` | 2 px, línea entera | G base `:focus-visible`; K `system.css` |
| `focus-ring-offset` | 2 px | ídem |
| `focus-ring-radius` | 2 px | ídem |
| `focus-ring-color` | papel `--enlace` | G base. En el kit era el color de acción; la ganadora lo pasó a `--enlace` porque el ámbar no llega a 3 a 1 sobre claro |
| `field-focus` | borde en `--enlace`, anillo de 1 px en `--enlace` y halo de 4 px en `--enlace` al 20 % | G base `.field :focus`; K `assets/motion/motion.css` |
| `focus-duration` | 0 ms | G base; K `motion.css` («no transition») |

## Tarjeta y su elevación

| Nombre propuesto | Valor | Fuente |
|---|---|---|
| `card-rest` | relleno `--tarjeta`, borde de 1 px en `--borde`, sin sombra | G base `.card`; K `references/cards.md` |
| `card-lift` | -2 px | G base `--m-lift`; K `motion.css` |
| `card-hover-border` | la tinta al 16 % | G base `.card:hover`; K `motion.css` |
| `shadow-card-hover` (claro) | `0 1px 2px` cobalto al 6 % y `0 14px 32px -18px` cobalto al 20 % | G base `.card:hover` |
| `shadow-card-hover` (oscuro) | las mismas medidas, en negro a unos 0.63 de opacidad | K `motion.css`: la opacidad es 0.75 menos 0.55 por la luminosidad de la tarjeta. Con `--tarjeta` oscura (`#0B1841`, luminosidad 0.23) da 0.63. Estimado |
| `card-highlight` (solo oscuro) | luz de 1 px arriba, blanco al 5 a 7 % | K `references/cards.md`. La ganadora no tiene modo oscuro |
| `shadow-menu` | `0 1px 2px` cobalto al 6 % y `0 16px 32px -16px` cobalto al 24 % | G ventas `.menu` |

## Movimiento

En `sistema/` estas medidas ya existen, con nombre en español, en
`sistema/diseno/medidas.css` (cambio del 6-dic-2026): `--duracion-presion`
(`duration-press`), `--duracion-puntero` (`duration-hover-in`),
`--duracion-puntero-sale` (`duration-hover-out`), `--duracion-panel`
(`duration-panel-open`), `--duracion-cierre` (`duration-panel-close`),
`--curva-salida` (`ease-ui`), `--presion-baja` y `--presion-escala`
(`press-offset` y `press-scale`). El botón principal se hunde su `--filete`
en lugar del `press-offset`. La guardia VF-06 frena un tiempo o una curva
escritos a mano, en `sistema/` y en el monorepo.

EX-17 pide pocos tiempos, una sola curva y nada de más de 200 ms. La ganadora
usaba 240 ms para la marca de la pestaña y tres curvas (`ease-ui`,
`ease-travel` y `ease-enter`); EX-17 lo cambió el 6-dic-2026. La tabla deja
las dos curvas descartadas para que nadie las vuelva a proponer sin cambiar
antes la regla.

| Nombre propuesto | Valor | Uso | Fuente |
|---|---|---|---|
| `duration-hover-in` | 150 ms | entra el puntero | G base `--m-in`; K `motion.css` |
| `duration-hover-out` | 120 ms | sale el puntero | G base `--m-out`; K ídem |
| `duration-press` | 90 ms | presionar | G base `--m-press`; K ídem |
| `duration-card-lift` | 180 ms al subir; 120 al bajar | la tarjeta con enlace | G base `.card:hover`; K ídem |
| `duration-panel-open` | 200 ms | abrir un menú o un panel | G base `--m-panel`; K ídem |
| `duration-panel-close` | 120 ms | cerrarlo | K `motion.css` `--m-close`. La ganadora cerró en 200 |
| `duration-slide` | 200 ms | la marca de la pestaña y de la píldora | G base `--m-slide`; K ídem. La ganadora usaba 240 ms; EX-17 la bajó a 200 (cambio del 6-dic-2026). Puede unirse con `duration-panel-open` |
| `duration-tick` | 160 ms el tamaño; 100 ms la opacidad | el visto de la casilla | G base `.m-check::before`; K ídem |
| `duration-ui` | 180 ms | color de pestañas y cambios sueltos | G base `--dur`; K `system.css` |
| `ease-ui` | `cubic-bezier(.2, .8, .2, 1)` | la única curva: todo paso de la interfaz, también lo que viaja (EX-17). En `sistema/`, `--curva-salida` | G base `--ease`; K `system.css` |
| `ease-travel` | `cubic-bezier(.65, 0, .35, 1)` | Descartada por EX-17 (6-dic-2026): la marca de la pestaña usa `ease-ui` | G base `--m-ease-io`; K `motion.css` |
| `ease-enter` | `cubic-bezier(.22, 1, .36, 1)` | Descartada por EX-17 (6-dic-2026): lo que entra usa `ease-ui` | K `motion.css`. La ganadora no lo usó |
| `button-hover-lift` | -1 px | el botón al pasar el puntero | G base `.btn:hover`; K `motion.css` |
| `press-offset` y `press-scale` | 1 px abajo y 0.985 | botón y acción grande al presionar; en el teléfono, solo la escala | G base `.btn:active`, G inicio `.act:active`, G móvil `.tile:active` |
| `panel-drop` | 4 px | el menú de fila baja hasta su lugar | G ventas `.menu`. El kit usa 6 en el menú del sitio y 8 en la hoja del teléfono (K `motion.css`) |
| `tick-scale-from` | 0.7 | el visto crece de 70 % a su tamaño | G base `.m-check::before`; K ídem |
| `tab-indicator` | toma el tamaño nuevo al instante, parte escalado al de la pestaña anterior y se asienta a escala 1 | la marca de la pestaña; la píldora usa la misma marca | G ventas, función `tabs()`; K `assets/motion/motion.js` |

**Con «reducir movimiento»** (G base y G ventas; K `motion.css`): ninguna
transformación; la presión del principal se ve como un tono más hondo del
botón (en `sistema/`, `--boton-presionado`, que pasa 4.5 a 1 con su texto; la
mezcla al 74 % con el fondo aclaraba el botón en el modo claro); el visto aparece a su tamaño y solo cambia la opacidad; la marca
de la pestaña y el menú, sin transición.

## Mezclas que se vuelven tokens

La ganadora las escribe con `color-mix` dentro de cada regla. En el set son
tokens que arma `paquetes/tema-negocio` en claro y en oscuro, y que se
comprueban con el resto de la paleta. En el teléfono no se calcula ninguna.

| Nombre propuesto | Mezcla | Fuente |
|---|---|---|
| `primary-hover` | `--boton` al 84 % con `--fondo` | G base `.btn--primary:hover`; K `motion.css` |
| `primary-pressed-reduced` | un tono más hondo del botón: en `sistema/`, `--ambar-hondo` (#E87A12, 5.9 a 1 con el cobalto). La ganadora mezclaba `--boton` al 74 % con `--fondo` | G base, movimiento reducido |
| `secondary-hover` | `--boton-2-texto` al 6 % sobre `--boton-2` | G base, botón tonal |
| `field-hover-border` | la tinta al 48 % | G base `.field:hover` |
| `check-border` | la tinta al 48 % sobre el fondo (3.5 a 1 en claro) | G base `.m-check`; K `motion.css` lo fija para llegar a 3 a 1 |
| `check-border-hover` | la tinta al 64 % | G base |
| `row-hover` | la tinta al 3 % sobre `--tarjeta` | G ventas `.tbl tr:hover` |
| `row-selected` y `option-selected` | `--enlace` al 7 % sobre `--tarjeta` | G ventas `.is-sel`; G móvil `.opt` |
| `menu-item-hover` | la tinta al 6 % sobre `--tarjeta` | G ventas `.menu button:hover` |
| `nav-item-hover` | la tinta al 5 % sobre `--superficie` | G web `.nav-item:hover` |
| `selection` | `--resalte` al 30 % | G base `::selection` |

## Íconos

| Nombre propuesto | Valor | Fuente |
|---|---|---|
| `icon-size-sm` | 16 px | G base `.ic-16`; K `assets/icons/icon.css` |
| `icon-size-md` | 20 px | G base `.ic-20` |
| `icon-size-lg` | 24 px | G base `.ic-24`; barra de pestañas en G móvil |
| `icon-size-xl` | 28 px | G base `.ic-28` |
| `icon-stroke` | 2 | los SVG de las cuatro pantallas |
| juego | Lucide 1.2.100, licencia ISC, en línea y en el color del texto | `bench/diseno/variantes/design-taste-frontend-kit/notas.md` |

La ganadora usó también 18 px en el paso − + y en el logo de WhatsApp. No está
en la lista; se lleva a 16 o 20. El logo no va en el sistema: se usa un ícono
genérico del juego (`CLAUDE.md`).

## Contrastes de la marca con estas piezas

Calculados con la fórmula de WCAG 2.2 sobre los valores de
`marca/colores.css`.

| Pareja | Claro | Oscuro | Basta |
|---|---|---|---|
| `--tinta` sobre `--fondo` | 16.3 | 16.8 | 4.5 |
| `--texto-3` sobre `--fondo` | 5.4 | 6.3 | 4.5 |
| `--boton-texto` sobre `--boton` | 7.5 | 7.5 | 4.5 |
| `--boton-2-texto` sobre `--boton-2` | 5.6 | 6.4 | 4.5 |
| `--enlace` sobre `--fondo` (foco) | 5.9 | 8.2 | 3 |
| `--boton` sobre `--fondo` | 2.2 | 8.2 | no hace falta: el botón se lee por su texto |
| `--boton-2` sobre `--fondo` | 1.06 | 1.29 | no hace falta, pero es el punto débil |
| `--tarjeta` sobre `--fondo` | 1.05 | 1.09 | la tarjeta se separa por su borde |
| `--borde` sobre `--tarjeta` | 1.3 | 1.3 | es una línea de adorno, no la señal de un control |
| `--borde-fuerte` sobre `--tarjeta` | 2.2 | 1.7 | **3, si el borde es la única señal del control** |

**La última fila no pasa.** La ganadora dibuja los campos, el paso − + y los
filtros con `--borde-fuerte`. Si ese borde es lo único que dice dónde está el
control, WCAG 2.2 pide 3 a 1. Hace falta un token de borde de control más
fuerte, como el de la casilla, o que cada control tenga otra señal (relleno
distinto, rótulo pegado). Va como pregunta a `sistema-de-diseno`.
