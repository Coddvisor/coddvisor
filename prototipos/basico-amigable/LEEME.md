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

Antes había un selector «Diseño» con el sobrio, el 4 («Mercado de colores») y
cuatro mercados con íconos planos para comparar. Se quitaron el 11-dic-2026:
están en el historial (commit 6db31040), y las ocho primeras propuestas, en
el commit d213b90e.

## Sus archivos

Son propios `estilo.css` (el aspecto de base), `propuestas.css` (lo que suma «Original amigable») y `tema.js` (el color de cada
ícono, las ilustraciones, el gato guía, la nota, los primeros pasos, el resumen del
cierre y los sonidos). No cambia ningún dato ni ninguna regla.

## Cómo abrirla

Desde la raíz del repositorio, `python3 -m http.server 8145` y en el navegador
<http://localhost:8145/prototipos/basico-amigable/>.

En un solo archivo, para publicarla:

```bash
node prototipos/basico/empaquetar.mjs maqueta-amigable.html prototipos/basico-amigable
```
