# Notas: design-taste-frontend con su kit y los colores de la marca

Tercera ronda (`encargo-kit-marca.md`, 2-dic-2026). Se partió de
`design-taste-frontend-kit/` y se cambió solo el color. Los valores salen de
`marca/colores.css`, en su modo claro, sin tocar ninguno.

## Qué cambió y qué no

- **Cambió:** los tokens de color del `:root`, las propiedades de color de
  algunas reglas (color, fondo, borde, contorno y sombra) y la meta
  `theme-color`.
- **No cambió:** el cuerpo de las cuatro pantallas es idéntico, letra por
  letra. Ninguna regla perdió ni ganó selectores, y ningún tamaño, letra,
  radio, espacio, tiempo de movimiento ni ícono se movió. Las capturas de las
  dos versiones miden lo mismo (por ejemplo, Inicio a 1440: 1440x1246 en las
  dos).
- **Sin modo oscuro**, como la versión del kit. Por eso solo se pegó el bloque
  claro de `colores.css`.
- Cada pantalla trae ese bloque pegado, porque son archivos sueltos. Si la
  marca cambia, hay que volver a pegarlo.

## La tabla de papeles

| Token del kit | Papel de la marca | Hex | Dónde se ve |
|---|---|---|---|
| `--bg` | `--fondo` | `#F7F9FC` | el fondo de la pantalla y de las barras fijas |
| `--surface` | `--superficie` | `#EEF1F7` | el menú lateral, el aviso «Sin internet», el vuelto |
| `--paper`, `--card` | `--tarjeta` | `#FFFFFF` | tarjetas, campos, tabla, barra de pestañas |
| `--ink` | `--tinta` | `#0B1841` | el texto, los íconos, la pestaña elegida, el avatar |
| `--muted` | `--texto-3` | `#5B6785` | rótulos y notas: fechas, horas, cabeceras de tabla |
| (el `--muted` del menú) | `--texto-2` | `#3A476B` | el menú lateral y la barra de abajo en reposo |
| `--line` | `--borde` | `#D9DFEC` | bordes de tarjetas y líneas de la tabla |
| `--line-strong` | `--borde-fuerte` | `#A7B0C6` | campos, el paso − +, los filtros |
| `--action` (botón) | `--boton` | `#FF8F1F` | el botón principal y la acción «Vender» |
| `--action-ink` | `--boton-texto` | `#0B1841` | el texto del botón principal |
| relleno tonal | `--boton-2` | `#E3F5FE` | botones secundarios, escanear, el + de los frecuentes, los íconos de las acciones |
| texto del tonal | `--boton-2-texto` | `#1554E0` | el texto y el ícono de esos botones |
| `.link` y «Volver» | `--enlace` | `#1554E0` | «Ver las ventas de hoy», «Ver productos», «Volver a la venta» |
| `--action` (foco y elegido) | `--enlace` | `#1554E0` | el anillo de foco, las casillas y radios marcados, la opción elegida |
| marca sobre lo elegido | `--tarjeta` | `#FFFFFF` | el visto de las casillas y los radios |
| `--accent` | `--resalte` | `#1554E0` | el fondo del texto seleccionado |
| `--error` | `--error` | `#C4203F` | «Venció ayer», «Por cobrar, venció ayer», «Anular» |
| sombras | `--cobalto` | `#0B1841` | la sombra de las tarjetas al pasar el puntero y la del menú de fila |

**Reglas de la tabla:**

- Cada token con nombre del kit toma un solo valor de la marca.
- Las mezclas que el kit escribe dentro de una regla se dejaron con la misma
  fórmula, ahora con valores de la marca. Son el cambio al pasar el puntero, al
  presionar, el halo del foco, el tinte de lo elegido, el borde de las casillas
  y el cuadro del ícono en «Vender». Ningún hex queda fuera de la marca.
- Una excepción en esas mezclas: en «Vender», el cuadro del ícono mezclaba el
  color del botón con su texto. En el kit el texto era claro y el cuadro salía
  más claro. Con la marca el texto es cobalto y el cuadro salía café. Se mezcla
  con `--fondo`, para que siga siendo más claro, como en el kit.
- Los tokens inversos del kit (`--p-inv-*`) no los usa ninguna pantalla. Se
  quitaron.
- `--correcto`, `--aviso` y sus fondos no se usan. El kit solo pinta el estado
  de alerta, y en texto, sin fondo. «Pagada», «Por enviar» y «Sin internet»
  siguen en tinta, con ícono y palabra, como en el kit.
- `--texto-2` va solo en el menú lateral y en la barra de abajo. La guía de
  marca pone los enlaces de navegación en texto secundario; el kit los tenía en
  su único texto suave.
- La marca de WhatsApp conserva sus colores: es un ícono de terceros. El logo
  de Coddvisor ya estaba en cobalto y ámbar.

## Lo que propuso `start.mjs brand`

Se corrió tres veces en la carpeta de trabajo, con `--page software --type geist
--radius soft`. No escribe archivos.

**Con fondo `#F7F9FC`, tinta `#0B1841` y acento ámbar `#FF8F1F`:**

| Papel del kit | Propuso | La marca dice |
|---|---|---|
| fondo | `#f7f9fc` | igual |
| superficie | `#e9ecf2` (una mezcla) | `#EEF1F7` |
| tinta | `#0b1841` | igual |
| texto suave | `#5a6785` | `#5B6785`, casi igual |
| acento | `#ff8f1f` con texto `#111111` | ámbar con texto cobalto |
| **botón (acción)** | **`#0b1841` con texto `#f7f9fc`** | **ámbar con texto cobalto** |
| banda inversa | cobalto, con botón ámbar y texto `#111111` | no se usa |

- **La diferencia grande es el botón.** El kit pone el acento en el botón solo
  si se separa 2.2 a 1 del fondo. El ámbar sobre `#F7F9FC` da 2.16, así que el
  script deja el botón en cobalto y el ámbar como simple acento. La marca manda
  lo contrario: un solo botón lleno, ámbar con texto cobalto (7.5 a 1). En la
  página mandó la marca.
- Para el texto sobre el ámbar el script eligió `#111111`, que no es de la
  marca. Se usó cobalto.
- Con `--surface` y `--muted` de la marca, el script los respetó tal cual, y el
  resto quedó igual.
- Con el azul real como acento, el script pone el botón lleno en azul con texto
  claro. La marca usa el azul para enlaces y para el texto del botón
  secundario, nunca como relleno de botón.

## Qué dijeron los controles

Los mismos de la segunda ronda, con Chrome for Testing 1243 y el perfil dentro
de la carpeta de trabajo. Un Chrome por vez; después de cada uno no quedó
ninguno vivo.

### `consistency.mjs --page software --root .`

Teléfono a 375x812 y 360x780; web a 1440x900, 1280x800 y 1024x768 (el script
además barre 768 y 320).

| Pantalla | Kit | Marca | Diferencia |
|---|---|---|---|
| movil-caja | 22 FAIL, 7 WARN | 22 FAIL, 9 WARN | +1 hover, +1 copy-buttons |
| movil-cobrar | 23 FAIL, 18 WARN | 25 FAIL, 16 WARN | +2 off-grid, −2 section-gaps |
| web-inicio | 63 FAIL, 47 WARN | 72 FAIL, 54 WARN | +6 button-styles, +3 flush y +1 hover-move en FAIL; +6 flush en WARN; copy-headings bajó de FAIL a WARN |
| web-ventas | 55 FAIL, 27 WARN | 61 FAIL, 30 WARN | +6 button-styles, +3 WARN button-styles |

**Pasan en las cuatro**, igual que en el kit: contraste del texto (`contrast` y
`text-contrast`), anillo de foco, foco visible, foco tapado, nombres
accesibles, escala de títulos, movimiento reducido y texto cortado; en el
teléfono, además, tamaño de toque y nada fuera de pantalla. Los FAIL y WARN que ya tenía
el kit siguen igual y por la misma razón (están explicados en las notas del
kit).

**Por qué aparecen los nuevos.** Ninguno viene de un cambio de diseño:

- **Los bordes ahora son opacos.** En el kit, `--line` y `--line-strong` eran
  la tinta con transparencia (11 % y 20 %), y el script no los cuenta como
  contorno. `--borde` y `--borde-fuerte` son colores llenos, y sí los cuenta.
  Por eso ahora ve como botones con contorno las tarjetas de acción de Inicio,
  el filtro de fecha de Ventas y los frecuentes de la caja. De ahí salen
  `button-styles` (tres estilos), `hover` en los frecuentes, `hover-move` en la
  tarjeta «Lo que vendió hoy», `copy-buttons` y los `flush` nuevos. Esas piezas
  ya eran así en el kit: el script ahora las ve.
- **La superficie se separa menos del fondo.** `#EEF1F7` sobre `#F7F9FC` se
  lee menos como caja que `#ebf0ee` sobre `#f7f9f8`. Por eso «Vuelto» cae en
  `off-grid`, como ya caían los radios y el «S/» del monto: está dentro de su
  propia caja. Y por lo mismo se fue el aviso de `section-gaps` en Cobrar.
- **La pestaña elegida (WARN button-styles en Ventas).** En el kit la pestaña
  elegida y el botón principal eran del mismo verde azulado. Con la marca, la
  pestaña va en cobalto (la tinta) y el botón en ámbar, y el script la lee como
  un estilo de botón más. Es lo que manda la marca: el ámbar es solo para el
  botón principal.
- **`button-contrast` (WARN), igual que en el kit.** El hielo de los botones
  secundarios queda a 1.06–1.10 del fondo. En el kit era 1.1–1.2. Cada botón
  dice su verbo en azul (5.6 a 1 sobre hielo), y el estado no depende del
  relleno.

### `perf.mjs`

Las cuatro a 1440 y 390, tres cargas: **0 FAIL y 0 WARN**, como en el kit.

- 42 KiB transferidos en el teléfono y 62 KiB en la web; 29 a 38 KiB son letras.
- Sin tareas largas. Desplazamiento 0.000 en la carga.

## Lo que se cambió por el contraste

El ámbar no se lee sobre claro: 2.16 a 1 sobre `#F7F9FC` y 2.28 sobre blanco.
La guía de marca lo marca «no pasa». En el kit, `--action` hacía de botón, de
anillo de foco y de marca de lo elegido, porque los tres eran la tinta. Con la
marca se separaron:

- **El anillo de foco y el borde de los campos con foco** van en `--enlace`
  (5.9 a 1 sobre el fondo, 6.2 sobre blanco). Es el foco del estilo actual.
- **Las casillas y los radios marcados, y el borde de la opción elegida**, van
  en `--enlace`. El visto pasó de `--boton-texto` a `--tarjeta`, porque el
  cobalto sobre el azul da 2.8 a 1 y el blanco da 6.2.
- **El borde de las casillas sin marcar** sigue siendo la tinta al 48 %. Con
  cobalto da 3.5 a 1; en el kit daba 2.5.

Medidos aparte, todos pasan: tinta sobre fondo 16.3, `--texto-3` sobre fondo
5.4 y sobre la superficie 5.0, `--texto-2` sobre la superficie 8.1, cobalto
sobre ámbar 7.5, azul sobre hielo 5.6, error sobre blanco 5.8.

## Desvíos del encargo

- Los comentarios de licencia del kit quedaron tal cual, aunque uno dice
  «Paleta ... teal-on-paper». Justo debajo se agregó un comentario que dice
  de dónde salen ahora los colores.
- Los tokens inversos del kit, que nadie usa, se quitaron en vez de recolorearlos.
- Las sombras pasaron de negro a cobalto con transparencia, como en el estilo
  actual, para que no quede un color fuera de la marca.
- Para revisar a ojo usé `shoot.mjs --no-tiles` en las dos versiones. Una
  captura directa con Chrome se colgó; la detuve y no quedó ningún Chrome
  vivo.

## Autocrítica

- **Hay mucho azul.** El kit tenía un solo color; la marca reparte azul en los
  secundarios, los enlaces, el foco y lo elegido. En Inicio hay seis botones
  hielo con texto azul y tres cuadros de ícono azules junto al ámbar de
  «Vender». Se ve más cargado que la versión del kit.
- **El ámbar destaca más que el verde azulado del kit.** Eso cumple «un solo
  botón lleno», pero cambia el peso de la pantalla, sobre todo en la caja, donde
  la barra de abajo es lo más fuerte.
- **El hielo casi no se separa del fondo** (1.06 a 1). Los secundarios se leen
  por el texto azul, no por el relleno. En el kit pasaba lo mismo, un poco menos.
- **Las mezclas siguen siendo colores derivados.** El halo del foco, el tinte
  de lo elegido y los cambios al pasar el puntero no están en `colores.css`;
  salen de mezclar valores que sí están.
- **Los controles empeoraron en número sin que el diseño cambie.** Si alguien
  lee solo los totales, va a pensar que esta versión es peor. La tabla de
  arriba explica cada diferencia.
- **La prueba no es pura.** Para que se lea, el foco y lo elegido pasaron del
  color del botón al azul. Si esta versión pierde, parte puede deberse a eso y
  no solo a la paleta.
