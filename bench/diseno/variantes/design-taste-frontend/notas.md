# Variante design-taste-frontend

Guía: `design-taste-frontend` (tasteskill 2.5.1, copia fija del commit
952435f6). Se aplicó a mano. No se corrió ninguno de sus scripts. Se leyeron
SKILL.md, system.md, copy.md, copy-voice.md, copy-registers.md, motion.md,
cards.md, layout-v4.md §5, library/palettes.json y library/type.json.

## El plan

**Idea.** Una hoja neutra y un bolígrafo. Todo es blanco, gris y tinta. El azul
solo marca la acción principal de cada pantalla, los enlaces, el foco y las
casillas. Los estados se distinguen por ícono, texto y peso, nunca por el
color.

**Paleta `white-link-blue`** (palettes.json), elegida a mano:

| Papel | Claro | Oscuro |
| --- | --- | --- |
| Fondo | #ffffff | #111111 |
| Superficie | #f4f4f4 | #1c1c1c |
| Tinta | #111111 | #f2f2f2 |
| Texto apagado | #6b6b6b | #9a9a9a |
| Acento | #1a4be0 (texto #ffffff) | #78a6ff (texto #111111) |

Derivados: texto corrido #373737, borde de campo #858585, acento al pasar
#1943c3 y logo #0b1841. Se eligió porque es la primera de la librería que
cubre saas, fintech y retail, es neutra en un 90 a 95 % con un solo acento y
no tiene violeta. Contraste medido: el texto apagado da 5.33:1 sobre blanco y
4.85:1 sobre superficie. El acento oscuro da 7.82:1. El borde de campo pasa
3:1.

**Letras: pareja `instrument`** (type.json), Instrument Sans de Google Fonts
(ancho 75 a 100, peso 400 a 600) para todo. La librería la propone para
software con ánimo amable y tranquilo. Tiene cifras tabulares, y su ancho
variable deja apretar los títulos (96 %) sin cambiar de familia. Títulos en
500 y nada en 700.

**Lo demás.** Radio `soft` (8, 12 y 20), botones `solid`, espacios de 4 a 64 y
etiquetas de 13 px como mínimo. El logotipo y el isotipo de una tinta salen de
`marca/logo/` y van en línea con `currentColor`.

## Lo que pidió la guía y cómo se aplicó

- **Un solo sistema.** Hay un par de botones (lleno y con borde), un estilo de
  tarjeta (blanca, borde de 1 px, radio 20) y una escala de radios y otra de
  espacios. Todo está en variables de `:root`.
- **Resaltar por contraste, no por color.** Lo vencido va en tinta, peso 500 y
  con un triángulo. Lo anulado va tachado, apagado y con la palabra «Anulada».
- **Texto** (copy.md, copy-voice.md, copy-registers.md). Cada botón lleva un
  verbo y su objeto. Cada campo tiene una etiqueta visible y cada dato sale
  una sola vez. Las cifras llevan su unidad, con `&nbsp;` entre número y
  unidad. No hay palabras de virtud y la voz es llana, de formulario.
- **Cifras tabulares** en todos los montos y las fechas.
- **Movimiento** (motion.md). Entrada en 150 ms, salida en 120 ms, presión en
  90 ms y una sola curva. El efecto al pasar el puntero existe solo con
  `(hover:hover) and (pointer:fine)`: el botón sube 1 px. Al presionar baja
  1 px y se achica a .985. Los enlaces dibujan su subrayado. El foco es un
  anillo de 2 px del acento, separado 2 px y sin transición. Con
  `prefers-reduced-motion` solo cambian los colores.
- **Navegación.** El ítem actual lleva una barra de tinta de 2 px. El filtro
  guardado activo es una píldora de tinta.
- **Tarjetas** (cards.md). Solo agrupan lo que va junto: las tres cifras, «Para
  hoy» y el lateral derecho. La tabla y el carrito van sin tarjeta.
- **Tipo `software`** en las metaetiquetas.
- **Revisión.** La lista de la sección 5 se leyó a mano frente a las capturas:
  360 y 375 en móvil y 1024, 1280 y 1440 en web, en claro y oscuro y con los
  menús abiertos.

## Lo que no se aplicó y por qué

- **Entrada del héroe, una sección por pantalla, momentos repartidos, efectos,
  escenas y bucles.** Son para páginas de venta. En una pantalla que se abre
  cien veces al día solo demoran.
- **Ficha de hechos, una admisión y un enemigo por página** (copy-voice.md).
  Son para textos que convencen. Una pantalla de trabajo informa.
- **Fotos.** El encargo las prohíbe. Hay iniciales, íconos Lucide y bloques de
  color.
- **Logos reales de terceros.** Yape, Plin, WhatsApp y SUNAT van solo como
  texto, como pide el encargo.
- **Scripts** (gate, start, deal, moments, photos, consistency y copy-lint).
  Quedaron fuera por la regla de la prueba. La paleta y las letras se
  eligieron a mano. Las capturas y la lectura de la lista reemplazan al gate.
- **Etiquetas para compartir, `names.json`, el bloque de contacto y el pie con
  datos.** No tienen lugar en pantallas internas.
- **Cabecera fija con la navegación arriba.** El encargo pide un menú lateral.

## Donde chocaron y ganó el encargo

- La guía quiere un h1 que nombre la categoría. En Inicio el h1 es el saludo
  «Buenos días, Rosa», que viene de `datos.json`.
- La guía prefiere etiquetas que sean sustantivos. «¿Con cuánto le pagan?» es
  una pregunta y viene de `datos.json`.
- El título de cada página sigue la forma «Coddvisor | Vender» y no la de la
  guía.
- Se usan íconos Lucide en lugar de las marcas reales que la guía pediría.

## Decisiones propias

- Los productos frecuentes no muestran precio: así entran seis a 375 px sin
  quitarle espacio al carrito.
- En Vender, el total aparece solo en el botón «Cobrar S/ 55.30».
- En Ventas, a 1024 px se oculta la columna Comprobante (la serie B o F del
  número ya lo dice) y la tabla se desplaza de lado si hace falta.
- La barra de selección ofrece «Enviar a SUNAT», «Exportar las 3» y «Quitar
  selección». Las tres filas «Por enviar» llegan marcadas para mostrarla.
- Textos que no venían en los datos: «Nombre o código», «Toque para agregar»,
  «cada uno», «Guardado en este teléfono», «De mayor a menor importe», «Ctrl
  K», el menú de «Crear» (una venta, una compra, un gasto, un cobro, un
  producto, un cliente), la frase de resumen de Ventas y «Ver las ventas».

## Autocrítica

**movil-caja.** Con cuatro productos el carrito ya llega al botón. Con más, hay
que desplazar y se pierde de vista lo que se agregó primero. Los frecuentes
sin precio son más limpios, pero obligan a saber el precio de memoria.

**movil-cobrar.** Entra completo en 812 px. El campo del monto recibido y el
cuadro del vuelto tienen casi el mismo peso, aunque el vuelto es lo que la
persona busca con la mirada. Las cuatro opciones de pago con ícono de teléfono
para Yape y Plin se parecen demasiado entre sí.

**web-inicio.** Las cuatro acciones y las tres cifras se leen de un vistazo. A
1024 px, «Vendió hoy» y «Por acabarse» bajan debajo de «Para hoy» y quedan
fuera de la primera vista. El botón «Recordar por WhatsApp» es más ancho que
los otros y desordena un poco la columna.

**web-ventas.** Es densa sin verse apretada, y la frase de resumen evita una
fila de cifras. A 1024 px falta la columna Comprobante y la tabla puede
desplazarse de lado. La paginación y el menú de cada fila funcionan sin
JavaScript, pero el filtro de fecha es solo un botón y no abre nada.
