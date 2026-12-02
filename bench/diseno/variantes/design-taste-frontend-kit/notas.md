# Notas: design-taste-frontend con su kit completo

Segunda ronda de la skill design-taste-frontend (taste-skill 2.5.1, MIT), ahora
con sus scripts, piezas y controles. Cuatro pantallas, cada una un solo HTML con
el CSS, el JS y los íconos dentro. De internet solo carga Google Fonts.

## El plan

**Idea.** El cuaderno de la bodega, pasado en limpio: fondo de papel, una sola
tinta verde azulada, un solo botón lleno por pantalla y cada estado dicho con
ícono y palabra. Primero lo que hay que hacer y después las cifras.

**Paleta**, repartida por `start.mjs deal --light` (teal-on-paper):

| Papel | Hex | Uso |
|---|---|---|
| fondo | `#f7f9f8` | el fondo de la pantalla |
| superficie | `#ebf0ee` | el menú lateral, los avisos y el vuelto |
| tinta | `#06525c` | el texto, los íconos y el botón principal |
| tinta suave | `#2f737d` | las etiquetas y las notas cortas (5.4:1 sobre blanco) |
| acción | `#06525c` | el botón lleno, con su texto en `#f7f9f8` |
| papel | `#ffffff` | las tarjetas, los campos y la tabla (agregado: es la superficie blanca del kit) |
| alerta | `#d92d20` al 72 % con la tinta | «Venció ayer» y «Anular», siempre con ícono y texto |

El primer reparto, sin `--light`, dio soot-pale-lime: fondo oscuro con acento
lima. Lo descarté porque el encargo pide modo claro y porque chocaba con el logo
(azul marino `#0B1841` y punto naranja `#FF8F1F`). Del reparto claro tomé lo
primero que salió, como manda el kit.

**Letras.** Geist 400 y 500, con títulos en 500 y tracking -0.035em. Geist Mono
solo en Ventas, para los números de comprobante. Radio «soft» (8, 12 y 20 px).
Botones «tonal»: el secundario es la tinta al 8 % sin borde.

## Scripts del kit que corrí

Cada comando se corrió con `cd "$W" &&` delante, con Chrome for Testing 1243 y
su perfil dentro de la carpeta de trabajo. Los de Chrome corrieron uno por vez, y
después de cada uno comprobé que no quedara ningún Chrome vivo.

- **`start.mjs deal`** (dos veces) y **`start.mjs css`**:
  - Primer reparto: soot-pale-lime (descartado). Segundo, con `--light`:
    teal-on-paper, geist, soft y tonal.
  - `css` imprimió los tokens que están pegados en cada página.
  - Listas repartidas: nav-cards, footer-dark, close-type, dark-band, tonal e
    initial. De ellas solo aplica **tonal**.
- **`moments.mjs pick --page software`** dio *word-highlight*: una frase que se
  ilumina al bajar. No se montó, porque una pantalla de trabajo no tiene momentos.
- **`icons.mjs find` y `fetch`** trajeron 41 glifos de lucide y la marca de
  WhatsApp. Yape y Plin no están en ningún juego permitido.
- **`photos.mjs search`**, seis búsquedas para los frecuentes: pan, leche
  evaporada, arroz, aceite, gaseosa y huevos.
  - El aceite, la leche y la gaseosa solo volvieron con marca legible, o como
    otra cosa (la gaseosa salía como cerveza).
  - El kit prohíbe los parecidos y las marcas legibles, y pide un mismo
    tratamiento para todo el juego.
  - **No hay fotos.**
- **`copy-lint.mjs --kind software`** (los 4): 0 FAIL.
  - 2 WARN «copy-stat-strip» en Caja y Ventas. Son las cantidades del carrito y
    las filas de la tabla, que vienen de `datos.json`: no aplica.
- **`consistency.mjs --page software --root .`**: el teléfono a 375 y 360, la
  web a 1440, 1280 y 1024 (el script además barre 768).
  - Pasan en las cuatro pantallas: contraste del texto, anillo de foco, foco
    visible, foco tapado, nombres accesibles, tamaño de toque (en el teléfono),
    escala de títulos, movimiento reducido, texto cortado y nada fuera de pantalla.
  - Lo que sigue en FAIL o WARN está más abajo, con su porqué.
- **`shoot.mjs --no-tiles`** (los 4): capturas de página entera para revisar.
  Además usé el Chromium sin ventana a 375, 360, 1024, 1280 y 1440. Las capturas
  quedaron en la carpeta de trabajo.
- **`perf.mjs`** (los 4, a 1440 y 390, tres cargas): **0 FAIL y 0 WARN**.
  - Unos 61 KiB transferidos, de los que 38 KiB son letras.
  - Sin tareas largas y desplazamiento 0.000.
- **`gate.mjs`** no se corrió. Su uso como gancho está prohibido en este
  encargo, y suelto repite estos tres controles con las reglas de sitio.

### Lo que los controles hicieron cambiar

- **focus-ring.** El campo «¿Con cuánto le pagan?» quitaba el contorno sin
  poner nada en su lugar. Ahora tiene el anillo de campo del kit.
- **focus-hidden.** Las barras fijas tapaban los botones − y + enfocados. Se
  agregó `scroll-padding-bottom`.
- **focus-visible.** Los radios estaban escondidos, y el foco caía en algo que
  no se veía. Ahora cada opción muestra su radio, como el `.m-check` del kit pero
  redondo.
- **button-contrast.** Los montos rápidos parecían apagados. Ahora llevan borde
  y fondo blanco.
- **text-contrast.** El detalle de «Cuánto tiene» estaba en tinta suave y el kit
  pide 7:1 para el texto corrido. Pasó a la tinta.
- **off-viewport a 768.** Un texto para lector de pantalla se salía de la tabla.
  La caja de la tabla ahora contiene su desplazamiento.
- **hover.** «Volver a la venta» ahora dibuja su subrayado, como el `.link` del
  kit.

### FAIL y WARN que quedan, y por qué no aplican

- **De página de sitio:** hero-fill, hero-screen, cta, nav, no-visual,
  text-only, one-section, section-height, section-air, section-gaps,
  container-edges, row-lines, flush, empty-area, copy-headline, copy-headings,
  copy-actions, copy-length, stranded-action, moment-none y share-meta.
  - Miden una página de empresa: un hero, una barra de navegación arriba,
    secciones con foto o pieza, y un botón al final de cada una.
  - `encargo-kit-completo.md` deja fuera esas reglas.
- **links.** Los enlaces apuntan a `#` porque las otras pantallas no existen en
  esta prueba.
- **off-grid.** Los radios y el «S/» del monto están dentro de su propia caja,
  no en la columna de la página.
- **field-label.** Las casillas de cada fila de la tabla llevan `aria-label`
  («Elegir la venta B001-00000412»). Una etiqueta visible por fila haría la
  tabla ilegible.
- **button-styles.** El botón secundario sale en dos alturas: 48 px arriba,
  junto al principal (que el encargo pide de 48 px), y 36 px dentro de la tabla
  y de la lista, que es el `.btn--sm` del propio kit.
- **button-contrast (WARN).** En la web, el fondo tonal repartido queda a
  1.1–1.2:1 del fondo. Lo mantuve porque cada botón dice su verbo y el estado no
  depende del relleno. Es el punto más débil del reparto.
- **pinned (WARN).** El menú lateral es fijo a propósito: es el menú de la
  aplicación.
- **label-centre (WARN).** En las acciones grandes de Inicio, el texto va junto a
  su ícono, a la izquierda.
- **copy-buttons (WARN).** El control busca verbos en inglés. «Cobrar», «Pagar» y
  los demás son verbos.
- **font-load (WARN)** en las pantallas del teléfono: el token `--font-mono`
  existe, pero esas pantallas no usan letra mono, así que no se carga.
- **skip-link (WARN)** en el teléfono: React Native no tiene enlace para saltar.
  La web sí lo tiene.

## Qué del kit se aplicó y qué no

**Se aplicó, pegado y recortado a lo que usan las pantallas:**

- `system.css`:
  - los tokens de espacio, letra, radio y botón;
  - `.btn` principal y secundario (tonal) y `.btn--sm`;
  - `.link` con el subrayado que se dibuja;
  - `.card` con su elevación de 2 px;
  - `.field` y el anillo de foco de los campos;
  - `:focus-visible` de 2 px en el color de acción, y `.sr-only`;
  - `.tabs` y `.tab`.
- `motion.css` y `motion.js`:
  - los tiempos `--m-*`;
  - el paso de los botones (sube 1 px y al presionar baja con escala .985);
  - la casilla `.m-check` con su visto que se dibuja;
  - la marca de la pestaña que se desliza (la función `tabs()`, adaptada);
  - la entrada del menú de fila con `--m-panel`;
  - el bloque de movimiento reducido.
- `system.js`: la selección de pestañas con flechas (`tabs()`), sin esconder
  paneles, porque la tabla es una sola.
- `icon.css`: los tamaños 16, 20, 24 y 28, con un solo tratamiento por juego
  (lucide en línea y en la tinta).
- La voz de `copy-voice.md`, en el registro «solo hechos», bajo la voz del
  cliente: usted, palabras de negocio, sin signos de admiración.
- Las reglas de piso: un solo botón lleno por vista, el acento casi nunca y
  etiquetas de 13 px o más.

**Cambios a la escala del kit:**

- El h1 usa `--t-h2` (unos 45 px a 1280) y el h2 usa `--t-h3`: la escala de
  portada es para sitios.
- En el teléfono el h1 mide 30 px.
- `--btn-h` sube a 48 px por la acción principal.
- El margen del teléfono es de 16 px en vez de 24.
- No hay modo oscuro.

**No aplica a una pantalla de app:**

- una sección por pantalla, la entrada del hero y los momentos;
- los fondos y efectos (`backgrounds`, `fx`) y `layout.css`;
- la cabecera de `starter.html` (og y twitter);
- las piezas de `assets/ui`: son dibujos animados de producto para una portada,
  y aquí la pantalla misma es el producto;
- los bucles de las tarjetas y el gate.

**El teléfono** usa solo lo que React Native dibuja: cajas flex, bordes, radios,
texto y SVG. No usa grid, desenfoque de fondo, mezcla de capas ni texto con
degradado, y nada depende del puntero.

## Íconos y marcas de terceros

- **Lucide 1.2.100** (`@iconify-json/lucide`), licencia ISC, de Lucide
  Contributors: 41 glifos de interfaz. Los trajo `icons.mjs fetch`.
- **WhatsApp**: la marca a color `logos:whatsapp-icon`.
  - Viene de gilbarbara/logos, en el commit `d6960edc1b73`, licencia CC0-1.0,
    de Gil Barbara.
  - La marca es de su dueño. Solo está en el botón «Recordar por WhatsApp», para
    decir por dónde sale el recordatorio.
- **Yape y Plin** no tienen marca en ningún juego permitido, y el kit prohíbe
  dibujar parecidos. Van con su nombre y el glifo `smartphone` de lucide.
- **Tarjeta** va con `credit-card` de lucide, sin las marcas de las tarjetas,
  para mantener un solo tratamiento.
- **Logo de Coddvisor**: los SVG de `marca/logo/` del repositorio.
- **Fotos**: ninguna.

## Autocrítica

- **movil-caja.** Los frecuentes ocupan la mitad de la primera pantalla. Del
  carrito, a 812 px, se ven dos líneas antes de la barra fija. El total aparece
  dos veces (en el título y en el botón), y para quitar un producto hay que
  bajarlo a cero.
- **movil-cobrar.** Yape y Plin comparten el mismo glifo de teléfono: solo el
  nombre los distingue. Los montos rápidos no marcan cuál coincide con lo
  escrito, y el campo de DNI o RUC queda bajo la barra hasta que se desliza.
- **web-inicio.** La columna derecha (cifras, lo vendido y lo que se acaba) es
  más alta que «Para hoy», y en pantallas altas deja aire debajo de la lista. A
  1024 los títulos de tarea pasan a dos líneas, y los íconos de tipo se esconden
  bajo 1200 px.
- **web-ventas.** Los estados largos («Por cobrar, vence el 09/12/26») ocupan dos
  líneas incluso a 1280. Los botones tonales se ven tenues. Los filtros guardados
  mueven la marca, pero no cambian las filas: es una maqueta.
