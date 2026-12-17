# El ícono de Coddvisor Talento

Estado: **aprobado** por la fundadora el 15-dic-2026 (C27 de la brújula), sin
esperar la prueba con personas. Puede cambiar más adelante. Va de la mano con
el ícono de la app (`../icono-app/`, C26, aprobado el mismo día): si ese cambia,
este cambia con él.

Es **el mismo gato** del ícono de la app, el de la boleta, con un **maletín
celeste** en lugar de la boleta. La persona que lleva la app lo eligió el
15-dic-2026 entre cuatro caminos (`caminos.png`).

**Los archivos ya están en `marca/logo/app/`**, con el nombre
`coddvisor-talento-app-…` (desde el 17-dic-2026), junto a los del ícono de la
app. Aquí quedan su fuente, sus tonos y la hoja de los caminos.

**Desde el 17-dic-2026 lleva la luz del gato** (C30), igual que el ícono de la
app y con su filo. El maletín suma un hilo de luz en el borde de arriba, sombra
hacia el fondo y la sombra de la tapa y del cierre. La hoja de los caminos queda
como registro, con los dibujos planos con que se compararon.

## Para quién y qué debe decir

- **Para quién:** quien busca trabajo y el negocio que contrata
  (`arquitectura/talento/propuestas/talento.md`). Muchas veces es la misma
  dueña que ya tiene la app del negocio en su teléfono.
- **Qué dice:** «es la app del gato de Coddvisor, la de los trabajos». El
  gato dice la familia; el maletín, el trabajo.
- **Qué no debe pasar:** que la dueña abra Talento cuando quería vender, o al
  revés.

## Los cuatro caminos que se compararon

| Camino | Qué cambia | Por qué no, o por qué sí |
|---|---|---|
| **A. El maletín (elegido)** | La boleta pasa a ser un maletín celeste, en la misma esquina | El maletín dice «trabajo» en cualquier parte. Es el que más se parece al de la app: ver «Lo que hay que mirar» |
| B. El fotocheck | El gato lleva colgado un fotocheck con una persona sin rasgos | Cambia la silueta: va abajo y al centro. Fue la segunda recomendación |
| C. Cuello y corbata | El gato se arregló para la entrevista | A 48 puntos la corbata queda chica, y se siente más de oficina que de tienda |
| D. Los colores al revés | Fondo ámbar, gato cobalto y maletín blanco | Fue la primera recomendación: el color separa más que el dibujo. Pedía una excepción a la guía de marca por el fondo ámbar entero |

Los cuatro siguen en `fuente.mjs`, para que la hoja se pueda volver a sacar.

## Lo que hay que mirar

**A 48 puntos, el ícono de Talento y el de la app se parecen.** Los dos son un
gato ámbar sobre azul con un objeto abajo a la derecha. Los separa la forma
(el maletín es ancho, la boleta es alta) y el color (celeste contra blanco).
Antes de aprobarlo, conviene probarlo con personas, como se hizo con el de la
app (`../icono-app/LEEME.md`):

- Con los dos juntos en una pantalla de inicio, pedir «abra la app de los
  trabajos» y «abra la app de su negocio». Meta, fijada antes: 4 de 5 abren
  el correcto, y el tiempo no sube contra el de la app solo.
- Preguntar qué creen que hace cada uno.

Si no pasa, lo que más separa los dos es pasarle los colores del camino D:
fondo ámbar, gato cobalto y maletín blanco. Cambiar solo el fondo no sirve,
porque el gato ámbar se pierde sobre el ámbar.

## Los archivos

Los mismos tamaños y recortes que el ícono de la app, con los nombres de la
configuración de Expo (`../RELEVO.md`, «Cómo entra el ícono a la app»). Los seis
primeros están en `marca/logo/app/`, cada uno con el nombre
`coddvisor-talento-app-` delante (por ejemplo,
`coddvisor-talento-app-iphone-claro.png`); los tres últimos, en esta carpeta.

**La herramienta.** La app de Talento se construye sobre los mismos cimientos
que la app del negocio, «La app arranca», con Expo: lo dice la ronda «Entrar
en la app» (`arquitectura/talento/rondas/r16-entrar-en-la-app/`, 15-dic-2026).
La propuesta de Talento decía Capacitor (30-nov-2026); con R16, las claves de
la tabla son las que valen.

| Archivo | Clave de Expo | Cómo es |
|---|---|---|
| `iphone-claro` | `icon` e `ios.icon.light` | Cuadrado entero de 1024, sin esquinas redondas ni transparencia: el recorte lo hace el teléfono |
| `iphone-oscuro` | `ios.icon.dark` | Igual, con el fondo azul oscuro de la marca |
| `iphone-tenido` | `ios.icon.tinted` | En grises: el teléfono le pone el tono |
| `android-delante` | `android.adaptiveIcon.foregroundImage` | Lienzo de 108 exportado a 1024. A diferencia del de la app, el maletín no sale del recorte, porque con una esquina cortada parece roto: todo entra en el círculo de 72 que muestra el teléfono. Por eso el gato va un 8 % más chico que en el de la app (escala 0.58 contra 0.63) |
| `android-fondo` | `android.adaptiveIcon.backgroundImage` | El mismo fondo del de la app |
| `android-un-color` | `android.adaptiveIcon.monochromeImage` | Una sola tinta; los ojos, la tapa, el cierre y el filo del maletín son huecos |
| `caminos.svg` y `caminos.png` | No va a la app | La hoja con los cuatro caminos, en grande, a 48 puntos (96 píxeles) y junto al de la app |
| `paleta.json` | No va a la app | Los tonos que la marca todavía no tiene. Los demás salen de `marca/colores.css` y de `../icono-app/paleta.json` |
| `fuente.mjs` | No va a la app | El dibujo. Toma el gato de `../icono-app/fuente.mjs`, para que haya uno solo. Escribe los seis SVG en `marca/logo/app/` y la hoja de los caminos aquí |

Cada dibujo está en SVG y en PNG. Para cambiarlo se corrige `fuente.mjs` o
`paleta.json` y se corre, desde la raíz del repositorio:

```bash
node marca/taller/icono-talento/fuente.mjs
```

Los PNG se sacan de los SVG con `node marca/taller/logo/imagenes.mjs`, que los
guarda junto a ellos, en `marca/logo/app/`. Saca los cinco que llevan luz; el de
un solo color no cambió y se saca con la orden de Chrome. `caminos.png` se saca con la orden
de Chrome de `../RELEVO.md`, «Las herramientas», con
`--window-size=1640,1320`. Como el ícono ya está aprobado, un cambio del dibujo
cambia la marca: lo aprueba la fundadora.

## Qué falta

1. Probarlo con personas junto al de la app («Lo que hay que mirar», arriba),
   cuando se pueda: ya está aprobado, y la prueba dice si conviene cambiarlo.
2. Verlo en un iPhone y en el Android de referencia. En el iPhone, el filo
   del maletín queda a menos de una unidad de 100 de la esquina: mirar que
   el recorte del teléfono no lo toque.
3. Ponerlo en la configuración de la app de Talento cuando exista.

Hecho el 17-dic-2026: el paso a `marca/logo/app/`, en la misma solicitud que el
ícono de la app, y la guía de marca corregida.
