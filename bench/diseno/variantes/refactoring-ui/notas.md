# Notas de la versión refactoring-ui

Guía: skill `refactoring-ui` (edisonmbli/refactoring-ui-skill, commit 6a699669).
Se corrió el Workflow A con los valores por defecto, después el Workflow B en
cada pantalla y al final el Workflow D sobre las cuatro.

## El plan

**Idea.** El sistema se ve tranquilo y ordenado. Hay un solo verde, y solo lo
lleva lo que se puede hacer: la acción principal y lo activo. Los grises son
fríos, el radio es pequeño (8 px) y las tarjetas son blancas sobre un fondo
gris muy claro. En el inicio, las tareas van antes que las cifras. Cada estado
se muestra con ícono, texto y color, nunca solo con color.

**Letra.** Figtree 400 y 600, de Google Fonts. Solo dos pesos (§2.2.b).
Tamaños: 12, 14, 16, 18, 20, 24, 30, 36 y 48.

**Paleta.** Generada con `generate_palette.py` y medida con `check_contrast.py`.
Además se usa el blanco `#ffffff` para las superficies elevadas.

| Rampa | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Verde (acción) | f6fffe | ebfffd | a7f4ec | 6ddeca | 37c5a1 | 1f8e69 | 187c51 | 11693b | 0a562a | 05431f | 002710 |
| Gris frío | f7fcfe | f0f6fa | cedae1 | afbdc6 | 8f9caa | 707a8f | 5b6377 | 464c5f | 323548 | 1d1f2f | 0e0f1c |
| Peligro | | ffebf1 | ffadc7 | f27da2 | e34f79 | ce2732 | b01c24 | 921217 | 72080c | 520002 | |
| Aviso | | fffdeb | fff5ad | ffe370 | fbc437 | e9980c | c86b04 | a34500 | 7a2f00 | 521f00 | |
| Información | | ebf9ff | abe7ff | 78cff2 | 48a3e2 | 2370c7 | 1952ab | 10378f | 072071 | 001252 | |

En modo claro, el botón principal es verde 600 con texto blanco (5.20 a 1).
El texto usa gris 900, 700 y 600 (§2.2.a). En modo oscuro, el botón es verde
400 con texto verde 950 (7.45 a 1). El único par que falló la medición (gris
400 sobre gris 800, 4.32 a 1) no se usa.

## Lo que pidió la guía y cómo se aplicó

- **Workflow A, «elija usted».** Se tomó la personalidad neutral y moderna,
  la densidad espaciosa y el modo oscuro.
  - Rampas: se fija el 500, luego 900 y 100, luego 700 y 300, y se rellena.
    La saturación sube hacia los extremos y el tono gira al aclarar y oscurecer,
    con un tope de 15° (§5.3.3, §5.4, §5.4.2).
  - Escalas fijas en `:root`: letra, espacio (4 a 96), tamaños, radio, bordes,
    cinco sombras (§6.2.1), opacidad y movimiento.
  - Dos capas de tokens: primitivos y semánticos. Los componentes solo usan los
    semánticos, y el modo oscuro solo cambia los semánticos.
- **Workflow B.** Cada archivo empieza con el brief de restricciones como
  comentario: la función, el orden de importancia (primario, secundario,
  terciario), una sola acción principal y los valores que se usan.
  - Jerarquía: se resalta quitando peso a lo demás (§2.4). El menú lateral no
    tiene fondo propio (§2.4.a).
  - Botones: tres niveles, relleno, borde y texto (§2.8.a). Etiqueta suave con
    dato fuerte (§2.5.3).
  - Espacio: hay más espacio fuera de cada grupo que dentro (§3.6). Las cifras
    van a la derecha y con números tabulares (§4.7.2). Los tamaños distintos en
    una línea se alinean por la base del texto (§4.4).
  - Relieve: los botones elevados tienen el borde de arriba más claro y una
    sombra de nivel 1 (§6.1.2). Las entradas se ven hundidas (§6.1.3).
  - Pestañas y aviso con borde de acento (§8.2). Fondo distinto en vez de
    bordes (§8.5.2). Tarjetas para elegir en vez de botones de radio (§8.6).
- **Revisión visual.** Capturas a 375, 360, 1024, 1280 y 1440, en claro y en
  oscuro. También en escala de grises, para ver que la jerarquía se sostiene
  sin color (§1.2.1).
- **Workflow D.** La tabla está al final. Se corrigieron los P0 y P1.

## Lo que no se pudo aplicar, y por qué

- **Los cinco entregables del Workflow A.** No se corrió `emit_tokens.py`
  (el encargo lo prohíbe), así que solo existen las variables en `:root` y
  esta paleta. Tampoco hay `DESIGN.md` ni archivo de tokens.
- **Tokens repetidos.** Como cada pantalla es un archivo sin dependencias, los
  tokens están copiados en los cuatro archivos.
- **Tailwind.** No se hizo el mapeo a Tailwind (`10-tailwind-mapping.md`) porque
  las páginas son HTML plano.
- **Sombra interior en el teléfono.** React Native no tiene una sombra interior
  simple. Por eso, en el teléfono las entradas hundidas usan un borde de arriba
  más oscuro, y la sombra interior queda solo para la web.
- **Gris primero (§1.2.1).** No fue una pasada aparte antes del color. Se hizo
  como comprobación, con capturas en grises. El orden de importancia sí quedó
  escrito antes del código, en el brief de cada archivo.
- **Rampa de «bien».** El estado «bien» usa la rampa verde de la acción y no
  tiene rampa propia (§5.2.3). Se hizo así para no tener dos verdes.
- **Salto en la rampa gris.** Entre el 100 y el 200 la rampa gris da un salto
  más grande que los demás (§5.3.3). Se dejó como salió del script.
- **Ilustración del estado vacío (§8.4).** El encargo no permite imágenes, así
  que se usó un ícono de Lucide dentro de un círculo.
- **Medida de quiebre de la web.** El cambio de diseño a 1199 px está escrito a
  mano porque CSS no acepta variables dentro de `@media`.
- **Escala en px.** La guía prefiere rem por accesibilidad (§4.1.2), pero aquí
  va en px, como pide el encargo para que se pueda medir.

## Choques entre la guía y el encargo (ganó el encargo)

- **Densidad.** La guía dice que se empiece con mucho aire (§3.1). El encargo
  pide listas densas en la web. Las filas de la tabla miden 40 px, y queda
  anotado como densidad elegida a propósito (§3.1.2).
- **Workflow D.** La guía dice que solo se diagnostica, pero el encargo pide
  corregir los P0 y P1, y se corrigieron.
- **Estados vacíos.** La guía los marca como P0 (§8.4), y el encargo pide
  pantallas con datos. Se diseñaron igual, pero solo se ven si se agrega
  `#vacio` al final de la dirección. Un script de cuatro líneas los muestra, y
  sin él la página se ve completa.
- **Tamaños mínimos.** La guía no dice nada de tamaños de toque. Se aplicaron
  los del encargo: 24 px como mínimo, 44 px en el teléfono y 48 px o más para
  la acción principal.

## Lo que se omitió o se agregó respecto de `datos.json`

- **Acciones de cada fila de ventas.** «Ver», «Reenviar a SUNAT», «Devolver o
  corregir» y «Anular» van en el menú «⋯» de cada fila, que no se dibuja
  abierto. El número de la venta funciona como «Ver».
- **Datos que no se muestran.** La hora 10:48 no se muestra, y los menús de
  «Crear» y de los filtros no se dibujan abiertos.
- **Barra de la app.** La pantalla de cobrar no la lleva, porque es un paso
  dentro de la venta.
- **Selección de ventas.** Las 3 ventas «Por enviar» aparecen elegidas para
  mostrar la acción sobre varias. «Reenviar a SUNAT» se usa como acción sobre
  esas ventas.
- **El total en la caja.** Aparece dos veces, en la etiqueta «Total» y en el
  botón «Cobrar S/ 55.30», que es el texto que da `datos.json`.
- **Textos agregados.**
  - Etiquetas: «Frecuentes», «En esta venta», «Total», «c/u», «Medio de
    pago», «Vuelto», «Comprobante» y «De mayor a menor importe».
  - En la tabla: los encabezados, «3 ventas elegidas», «Quitar selección»,
    «Anterior» y «Siguiente».
  - Los textos de los tres estados vacíos.
  - En el menú lateral, el nombre del negocio bajo «Coddvisor».

## Autocrítica

- **movil-caja.** A 375 caben las cuatro líneas, pero muy justas. A 360 la
  última línea queda bajo el pie y hay que desplazar. Los frecuentes ocupan un
  tercio de la pantalla, y el «+» verde es una señal pequeña para tocar con una
  mano.
- **movil-cobrar.** El campo del DNI queda a medias bajo el pie a 812 px, así
  que hay que desplazar para llegar a él, aunque sea opcional. A 360 las cuatro
  tarjetas de pago miden unos 76 px de ancho. Yape y Plin comparten ícono, así
  que el texto es lo que las distingue.
- **web-inicio.** «Para hoy» manda y cada pendiente tiene su botón. Aun así,
  las tres tarjetas blancas de cifras, que van arriba, todavía atraen la vista
  antes que la lista. La columna de la derecha, sin fondo, se siente algo
  suelta. A 1024 baja como dos columnas y la página se alarga.
- **web-ventas.** La tabla es densa y se lee bien, y el estado es una sola
  frase. A 1024 el estado ocupa dos líneas y la tabla queda pegada al borde
  derecho. Las acciones de cada fila están escondidas en «⋯». En modo oscuro,
  la fila elegida y la fila bajo el puntero tienen el mismo gris, y solo la
  casilla las distingue.

## Workflow D: hallazgos

Se revisó con las capturas a 1280 y 375 (y 360, 1024 y 1440), en claro, oscuro
y grises, siguiendo el orden jerarquía, espacio, letra, color, profundidad,
imágenes y terminación.

**Sistémico:** ninguno. Los 12 sistemas de §1.5.3 están definidos en `:root`.
En imágenes no hubo hallazgos: solo hay íconos Lucide, dibujados a 24 y
mostrados a 16, 20 o 24, y las iniciales «RQ».

| # | Lente | Sev | Lugar | Regla | Antes | Cambio | Esfuerzo | Estado |
|---|---|---|---|---|---|---|---|---|
| 1 | terminación | P0 | caja: carrito; inicio: «Para hoy»; ventas: toda la lista | §8.4 | No había estado vacío diseñado | Bloque vacío con ícono, título y una frase. Se ocultan el total y «Cobrar», la nota y «Por acabarse», y las pestañas, filtros, resumen y tabla. En ventas, «Nueva venta» pasa al bloque. Se ve con `#vacio` | M | Corregido |
| 2 | color | P0 | ventas, oscuro: fila bajo el puntero y filtros | §5.6 | Gris tenue sobre gris 800: 4.32 a 1 | En la fila bajo el puntero, la fila elegida y el filtro, el texto tenue pasa a secundario (6.28 a 1) | S | Corregido |
| 3 | jerarquía | P0 | ventas: «Nueva venta» y número de venta | encargo | El botón principal medía 40 px y el enlace del número 17 px de alto | Botón de 48 px, con «Exportar» al mismo alto; enlace de 24 px | S | Corregido |
| 4 | jerarquía | P1 | las 4 pantallas, oscuro | §2.7.1 | Ícono del mismo gris que el texto tenue (400) | Ícono en gris 500 (3.78 a 1 sobre la superficie) | S | Corregido |
| 5 | color | P1 | ventas, oscuro: filas elegidas y barra de selección | §2.3, §5.6.1 | Gris sobre un bloque verde oscuro saturado | Token `--color-selected`: verde 100 en claro, gris 800 en oscuro | S | Corregido |
| 6 | color | P1 | cobrar: medio de pago elegido | §5.7 | Solo borde y color, mientras los otros grupos llevan un ✓ | ✓ en la esquina de la tarjeta elegida | S | Corregido |
| 7 | espacio | P1 | ventas: columnas «Cliente» y «Estado» | §3.2 | Anchos sueltos de 128 y 152 px | Tokens `--size-col-cliente` y `--size-col-estado` | S | Corregido |
| 8 | espacio | P1 | las 4 pantallas: foco y subrayado | §1.5 | `outline-offset: 2px` y `text-underline-offset: 3px` sueltos | Tokens `--focus-offset` y `--underline-offset` | S | Corregido |
| 9 | profundidad | P2 | botones secundarios, filtros y frecuentes | §6.2.2 | Solo el botón principal tiene estado presionado | Hundirlos al presionar (`--shadow-inner`) | S | Queda |
| 10 | terminación | P2 | ventas: casillas | §8.1 | Casilla del navegador con `accent-color` | Casilla dibujada; la dará la librería de React | M | Queda |
