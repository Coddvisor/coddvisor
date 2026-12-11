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

## Ocho propuestas de diseño (11-dic-2026)

En la franja de arriba, «Diseño» cambia entre el sobrio y ocho propuestas,
todas con la paleta de Coddvisor, sin fondos grises ni oscuros, y con algo
propio. Están en `propuestas.css`, una por bloque, con su idea:

1. **Cielo de la mañana:** fondo hielo y una ola celeste arriba de cada
   pantalla.
2. **Cobalto y ámbar:** el menú en cobalto con el gato ámbar, y una raya ámbar
   bajo cada título, como firma.
3. **El ticket de la bodega:** papel cálido, tarjetas con bordes picados como
   un ticket, líneas punteadas y montos en letra de caja.
4. **Mercado de colores:** cada pantalla con su toldo del color de su sección,
   que termina en ondas.
5. **Vitrina:** tarjetas que flotan con una cinta de color arriba, la de su
   sección.
6. **Atardecer en el barrio:** el título en una franja de ámbar claro a
   celeste, con el gato de marca de agua.
7. **Azul real:** una banda azul con el título en blanco y las tarjetas
   montadas encima.
8. **El sello del gato:** íconos en sellos redondos, lo elegido marcado en
   ámbar como un sello y el gato de marca de agua al pie del menú.

Valen para el modo claro; en el oscuro manda el diseño sobrio. La elegida se
recuerda en el navegador.

## Sus archivos

Son propios `estilo.css` (el aspecto sobrio), `propuestas.css` (las ocho propuestas) y `tema.js` (el color de cada
ícono, la baldosa del título, la nota, los primeros pasos, el resumen del
cierre, los sonidos y el selector de diseño). No cambia ningún dato ni ninguna regla.

## Cómo abrirla

Desde la raíz del repositorio, `python3 -m http.server 8145` y en el navegador
<http://localhost:8145/prototipos/basico-amigable/>.

En un solo archivo, para publicarla:

```bash
node prototipos/basico/empaquetar.mjs maqueta-amigable.html prototipos/basico-amigable
```
