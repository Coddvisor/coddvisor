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

## Original amigable, el diseño que abre (11-dic-2026)

Lo pulcro de la maqueta original (blanco, bordes finos, Geist, un solo botón
ámbar y mucho aire), con lo amigable puesto en lo visual y en poca cantidad:

- **Una ilustración plana por sección,** en vectores y con los colores de la
  marca, junto al título y en las pantallas vacías: el carrito con productos
  (Vender), el recibo con monedas (Ventas), la caja registradora (Caja), la
  bolsa con su recibo (Gastos), las cajas con su etiqueta (Productos), la
  pizarra con barras (Informes) y los interruptores (Ajustes).
- **El menú** con cada ícono sobre el color suave de su sección, y la sección
  elegida pintada con ese color.
- **El gato guía,** chico, en la nota de ayuda.

## Los mercados (11-dic-2026)

En la franja de arriba, «Diseño» cambia entre el sobrio, el 4 («Mercado de
colores», el que gustó de las ocho primeras) y cuatro mercados que salen de
él. Las otras siete primeras están en el historial (commit d213b90e).

Lo común a los cuatro mercados:

- **Títulos y cifras en Space Grotesk,** la letra de la marca.
- **Íconos planos de dos tintas:** el color vivo de la sección y el cobalto de
  Coddvisor para los detalles, sin sombras ni brillos.
- **El gato guía,** plano y en vectores (menos de 1 KB), sacado del isotipo:
  parpadea, mira de lado a lado, mueve la cola, inclina la cabeza al pasar el
  puntero por su globo, asoma en el paso que sigue de los primeros pasos y se
  alegra (ojos felices y un brinco) cuando la caja cuadra o se terminan los
  primeros pasos. Habla desde un globo de diálogo. Con «reducir movimiento» se
  queda quieto.
- **El color de la sección siempre a la vista** en el menú y en el título.

Los cuatro, cada uno con su idea y lo propio:

- **A. Toldo a rayas:** arriba de cada pantalla, el toldo a rayas del color de
  la sección, con ondas; debajo, todo blanco y ordenado.
- **B. Cajones del puesto:** la pantalla entera toma el color claro de su
  sección; las tarjetas son cajones blancos con su canto de color.
- **C. Letrero del barrio:** el título va en un letrero cobalto colgado de dos
  cuerdas ámbar, con la baldosa de la sección.
- **D. Calle de puestos:** el menú es la calle, cada sección con su color
  siempre visible; la pantalla abierta lleva su toldo con ondas.

Valen para el modo claro; en el oscuro manda el diseño sobrio. La elegida se
recuerda en el navegador.

## Sus archivos

Son propios `estilo.css` (el aspecto sobrio), `propuestas.css` (el 4 y los cuatro mercados) y `tema.js` (el color de cada
ícono, los íconos planos, el gato guía, la baldosa del título, la nota, los primeros pasos, el resumen del
cierre, los sonidos y el selector de diseño). No cambia ningún dato ni ninguna regla.

## Cómo abrirla

Desde la raíz del repositorio, `python3 -m http.server 8145` y en el navegador
<http://localhost:8145/prototipos/basico-amigable/>.

En un solo archivo, para publicarla:

```bash
node prototipos/basico/empaquetar.mjs maqueta-amigable.html prototipos/basico-amigable
```
