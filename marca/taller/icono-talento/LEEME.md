# El ícono de Coddvisor Talento

Estado: **propuesta**. Lo aprueba la fundadora, porque toca la identidad (C27
de la brújula). Va de la mano con el ícono de la app (`../icono-app/`, C26):
si ese cambia, este cambia con él.

Es **el mismo gato** del ícono de la app, el de la boleta, con un **maletín
celeste** en lugar de la boleta. La persona que lleva la app lo eligió el
15-dic-2026 entre cuatro caminos (`caminos.png`).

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

Los mismos tamaños y recortes que `../icono-app/`, con los nombres de la
configuración de Expo (`../RELEVO.md`, «Cómo entra el ícono a la app»).

**Ojo con la herramienta.** La propuesta de Talento decidió el 30-nov-2026
hacer su app con Capacitor, las mismas páginas web dentro de una app
(`arquitectura/talento/propuestas/talento.md`, «Cómo se construye»), y la app
del negocio va con Expo. Los archivos sirven para las dos, porque son las
mismas seis imágenes que piden iPhone y Android. Lo que cambia es dónde se
ponen: con Expo, en las claves de la tabla; con Capacitor, en el catálogo de
íconos de Xcode (claro, oscuro y teñido) y en el ícono adaptable de Android
(delante, fondo y un color). Lo decide el plan de la app de Talento.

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
| `fuente.mjs` | No va a la app | El dibujo. Toma el gato de `../icono-app/fuente.mjs`, para que haya uno solo |

Cada dibujo está en SVG y en PNG. Para cambiarlo se corrige `fuente.mjs` o
`paleta.json` y se corre, desde la raíz del repositorio:

```bash
node marca/taller/icono-talento/fuente.mjs
```

Los PNG se sacan de los SVG con la orden de Chrome que está en `../RELEVO.md`,
«Las herramientas». `caminos.png` va con `--window-size=1640,1320`.

## Qué falta

1. Probarlo con personas junto al de la app («Lo que hay que mirar», arriba).
2. Que la fundadora lo apruebe, o pida cambios (C27). Se decide junto con
   C26: si el ícono de la app cambia, este se rehace desde el mismo gato.
3. Verlo en un iPhone y en el Android de referencia. En el iPhone, el filo
   del maletín queda a menos de una unidad de 100 de la esquina: mirar que
   el recorte del teléfono no lo toque.
4. Si se aprueba, pasa a `marca/logo/` en su propia solicitud. La app de
   Talento todavía no existe: cuando exista, lo pone en su configuración.
