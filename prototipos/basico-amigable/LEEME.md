# Maqueta del Básico sin RUC, versión amigable

Las mismas pantallas, los mismos datos y los mismos módulos que
`prototipos/basico/` (los carga de allí), con otro aspecto para comparar:
cada sección con su color de la marca, los íconos en baldosas de color, botones
y tarjetas con relieve que se hunden al tocar, letra redonda y gruesa (Nunito),
y una celebración corta, con confeti de los colores de la marca, cuando la caja
cuadra, se abre o se crea un producto. Con «reducir movimiento» no hay confeti.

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
