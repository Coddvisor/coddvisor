# Maqueta del Básico sin RUC, versión amigable

Las mismas pantallas, los mismos datos y los mismos módulos que
`prototipos/basico/` (los carga de allí), con otro aspecto y ayudas para quien
recién empieza. Es una propuesta de la persona B para conversar.

## La idea, en una frase

Amable pero adulta, como una libreta de negocio bien llevada: letra Geist (la
de la marca), bordes finos, un solo botón ámbar por vista, y el color de cada
sección solo como acento, en la baldosa de su ícono y en lo elegido.

(Cambio del 11-dic-2026: la primera versión tenía letra Nunito gruesa, relieve
en botones y tarjetas, íconos ilustrados, confeti y una trama de puntos. Se
veía infantil, y se quitó.)

## Lo que trae

- **Color por sección, como acento:** Vender ámbar, Ventas azul, Caja verde,
  Gastos rojo, Productos celeste, Informes amarillo y Ajustes gris, en la
  baldosa del ícono del menú, del título y de las filas.
- **La nota de cada pantalla:** qué es, para qué le sirve y «Cómo se usa» en
  tres pasos. Se cierra con «Entendido» y vuelve con el botón «?» junto al
  título. El texto es general: «Registrar gasto» sirve para cualquier pago.
- **Primeros pasos:** una tarjeta en Vender y en Caja con cinco pasos (agregar
  un producto, abrir la caja, la primera venta, anotar un pago y cerrar la
  caja), su avance y un botón para hacer cada uno. Cuenta solo lo que hace la
  persona, no los datos de ejemplo, y se puede ocultar.
- **El cierre con ganancia («Así le fue hoy»):** si la caja cuadró, lo que
  vendió, cuánto ganó cerca (lo vendido menos lo que le costó), los gastos del
  negocio del día y cuánto le queda. Si a un producto vendido le falta el
  costo, lo dice y lleva a Productos. Si esa semana cerró la caja todos los
  días que la abrió, lo dice; nunca muestra una racha rota.
- **Sonidos cortos y suaves,** generados en el navegador: dos notas cuando algo
  sale bien, un «pop» cuando algo queda anotado, dos notas graves cuando falta
  un dato y un clic casi imperceptible al elegir una opción. Nunca son la única
  señal. Se silencian con el botón de la franja de arriba.
- **Movimientos de 200 ms o menos, con una sola curva:** la pantalla entra
  bajando 4 px, la ficha elegida dibuja su visto y la barra de los primeros
  pasos se llena. Con «reducir movimiento» no se mueve nada.

La gamificación sigue G1, G2, G4 y G5 de `arquitectura/propuestas/fase-0.md`:
progreso real, nada de rachas rotas ni premios por cantidad, y lo que sale bien
se celebra con texto.

Lo que esta propuesta hace distinto de `design-taste-frontend`, para
conversarlo: los íconos llevan el color de su sección y los sonidos.

## Original amigable y sus variantes (11-dic-2026)

Lo pulcro de la maqueta original (blanco, bordes finos, Geist, un solo botón
ámbar y mucho aire), con lo amigable puesto en lo visual:

- **Ilustraciones planas por sección,** en vectores y con los colores de la
  marca: una sombra suave en el piso, brillos planos, detalles (el visto del
  recibo, la gaveta con su billete, la flecha que sube) y pequeños adornos. Van
  junto al título y, en grande, en las pantallas vacías.
- **El equipo guía cada pantalla:** Daniel, Felipe, Diego y Fernanda, en
  los bustos de la biblioteca de personajes V1 (`personajes/<nombre>/bust.svg`
  y `happy.svg`, tal cual; `equipo.js` los pone), acompañan la nota de
  ayuda. Felipe guía Vender y Ventas; Daniel, Informes; Diego, Caja y Gastos y
  compras; y Fernanda, Productos y Ajustes. Cada uno asoma junto a su paso en
  los primeros pasos y, cuando algo sale bien, cambia a su cara feliz con un
  saltito; Diego celebra en el resumen de la caja. Tienen movimientos suaves,
  solo con CSS: se mecen como respirando, cada uno a su ritmo, asoman
  desde abajo de su círculo al aparecer la nota y no se inclinan al pasar el
  puntero. Con «reducir movimiento» se quedan quietos. (Cambio del
  11-dic-2026: antes guiaba un gato. Los recortes del PDF de la hoja v2 están
  en el commit 5d19c863, y los personajes dibujados aquí, que además
  parpadeaban, en el 4c6d2966.)
- **Íconos de dos tonos:** el mismo juego de línea, con un relleno suave del
  mismo color en la forma principal, en todas partes.
- **Alertas más claras:** el ícono en un círculo, un borde suave del color de
  la alerta y el texto en la tinta de siempre; el error de un campo lleva su
  «!»; y el aviso que flota es una tarjeta blanca con su ícono verde.
- **El menú** con el color suave de cada sección en la elegida.
- **El logo como en la web:** arriba del menú, una franja cobalto con el gato
  naranja y «coddvisor» en blanco, que es como la marca pide el logo sobre
  fondo oscuro. Debajo, el nombre del negocio.

En la franja de arriba, «Diseño» cambia entre cuatro variantes limpias:

1. **Claro:** blanco, como la original.
2. **Hielo:** el fondo pasa del hielo al blanco y las tarjetas flotan con una
   sombra azul muy suave.
3. **Cálido:** fondo de ámbar muy claro y el título en una tarjeta de
   bienvenida con la ilustración más grande.
4. **Sección suave:** la versión tranquila del «Mercado de colores»: el título
   en una franja del color suave de su sección, con una curva.

Antes el selector tenía el sobrio, el 4 («Mercado de colores») y cuatro
mercados con íconos planos. Se quitaron el 11-dic-2026:
están en el historial (commit 6db31040), y las ocho primeras propuestas, en
el commit d213b90e.

## La hoja de personajes (11-dic-2026)

`personajes.html`, aparte de la maqueta, arma la hoja con la biblioteca de
personajes V1 que trajo la persona (`personajes/`): el equipo por estatura
(`team-lineup.svg`), y por persona su descripción, estatura y hombros, la
pantalla que guía, el cuerpo de frente, de perfil y de espalda, el busto de
siempre y el feliz, y los tamaños de 64, 40 y 24 px sobre fondo claro y oscuro.
Al final, el gato: cuerpo, cabeza y su versión feliz. La biblioteca es una
versión preliminar en revisión y trae sus reglas en
`personajes/CHARACTER_GUIDELINES.md` (se usan los archivos tal cual, sin
redibujar, recolorear ni recortar, y no se pone el PDF en pantalla). Su
inventario está en `personajes/characters.json`. En un solo archivo:

```bash
node prototipos/basico/empaquetar.mjs personajes.html prototipos/basico-amigable personajes.html
```

## Sus archivos

Son propios `ilustraciones.js` (las ilustraciones de cada sección, que también usa la maqueta madre amigable, `../erp-amigable/`), `equipo.js` (pone los bustos del equipo; otra maqueta dice con `RUTA_PERSONAJES` dónde están sus imágenes), `personajes/` (la biblioteca de personajes V1), `personajes.html` (la hoja), `estilo.css` (el aspecto de base), `propuestas.css` (lo que suma «Original amigable» y sus cuatro variantes) y `tema.js` (el color de cada
ícono, las ilustraciones, el gato guía, la nota, los primeros pasos, el resumen del
cierre, los sonidos, los íconos de dos tonos y el selector). No cambia ningún dato ni ninguna regla.

## Cómo abrirla

Desde la raíz del repositorio, `python3 -m http.server 8145` y en el navegador
<http://localhost:8145/prototipos/basico-amigable/>.

En un solo archivo, para publicarla:

```bash
node prototipos/basico/empaquetar.mjs maqueta-amigable.html prototipos/basico-amigable
```
