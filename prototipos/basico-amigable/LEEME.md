# Maqueta del Básico sin RUC, versión amigable

Las mismas pantallas, los mismos datos y los mismos módulos que
`prototipos/basico/` (los carga de allí), con otro aspecto para comparar:
cada sección con su color de la marca, los íconos en baldosas de color, botones
y tarjetas con relieve que se hunden al tocar, letra redonda y gruesa (Nunito),
y una celebración corta, con confeti de los colores de la marca, cuando la caja
cuadra, se abre o se crea un producto. Con «reducir movimiento» no hay confeti.

Desde el 11-dic-2026 suma:

- **La nota del gato** en cada pantalla: qué es, para qué le sirve y «Cómo se
  usa» en tres pasos. Se cierra con «Entendido» y vuelve con el botón «?» junto
  al título. El texto es general: «Registrar gasto» sirve para cualquier pago,
  no solo para mercadería.
- **Íconos propios de Coddvisor**, ilustrados con una sola receta: forma llena,
  el color base de la sección, una sombra honda abajo y un toque de luz. Van
  donde el ícono es protagonista (menú, barra del celular, título, filas y
  pantallas vacías); en botones y avisos sigue el ícono de línea.
- **El cuaderno:** una trama de puntos muy suave detrás de las pantallas.
- **Movimientos ligeros,** de 200 ms o menos y con una sola curva: la pantalla
  entra subiendo 4 px, la ficha elegida dibuja su visto y la baldosa del menú
  se asoma al pasar el puntero.

- **Sonidos cortos y suaves,** generados en el navegador, sin archivos: dos
  notas que suben cuando algo sale bien, un «pop» cuando algo queda anotado,
  dos notas graves cuando falta un dato y un clic casi imperceptible al elegir
  una opción. Nunca son la única señal: el texto siempre está. Se silencian con
  el botón de la franja de arriba, y la elección se recuerda.
- **Un lenguaje más amable en las dos maquetas:** «Informes» en vez de
  «Reportes», «sencillo» en vez de «fondo», «Poner dinero» y «Sacar dinero»,
  productos «En pausa» y errores que dicen qué hacer sin culpar.

Lo que esta propuesta hace distinto de `design-taste-frontend`, a propósito,
para conversarlo: íconos a color y un segundo juego ilustrado, letra Nunito
con pesos gruesos, relieve en botones y tarjetas, y el confeti, que dura 700 ms.

Solo tiene dos archivos propios: `estilo.css` (el aspecto) y `tema.js` (pone el
color de cada ícono, la baldosa junto al título y la celebración). No cambia
ningún dato ni ninguna regla. Es una propuesta de la persona B para conversar.

## Cómo abrirla

Desde la raíz del repositorio, `python3 -m http.server 8145` y en el navegador
<http://localhost:8145/prototipos/basico-amigable/>.

En un solo archivo, para publicarla:

```bash
node prototipos/basico/empaquetar.mjs maqueta-amigable.html prototipos/basico-amigable
```
