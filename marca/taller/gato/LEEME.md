# El gato ilustrado

Aquí están las propuestas del gato entero, el que acompaña a la persona en la
app: en la bienvenida, en las pantallas vacías, en los primeros pasos y en las
celebraciones (brújula, 10.8). Son propuestas para calcar y corregir. El dibujo
final lo hace la persona que lleva la app (C25 de la brújula).

| Archivo | Qué es |
|---|---|
| `bocetos.svg`, de `fuente.mjs` | Los tres primeros caminos (A, B y C), con seis caras cada uno |
| `mascota.svg` y `mascota.png`, de `mascota.mjs` | El gato del ícono, entero: el cuarto camino, que sale del ícono de la app (C26). Por ahora, solo la pose principal |
| `paleta.json` | Los tonos que la marca no tiene: dos de los bocetos y los tres valores de luz del gato del ícono |

Para volver a dibujarlos, desde la raíz del repositorio:

```bash
node marca/taller/gato/fuente.mjs
```

```bash
node marca/taller/gato/mascota.mjs
```

El PNG de la hoja se saca del SVG con la orden de Chrome que está en
`../RELEVO.md`, «Las herramientas».

## El gato del ícono

Sale del ícono aprobado de la app (`../icono-app/`): toma de ahí el trazo de la
cabeza, los ojos, los tonos y la dirección de la luz, sin copiar ningún número.
Si el ícono cambia, el gato cambia con él.

Tuvo tres versiones:

1. **De frente y plana.** No gustó: la cabeza se veía separada del cuerpo y las
   patas, falsas.
2. **En tres cuartos, con el proceso de un estudio:** construcción, silueta,
   color y volumen. Gustó el rumbo, pero las sombras eran franjas de un solo
   tono y las piezas se veían superpuestas.
3. **La de hoy.** Es el mismo dibujo, con la luz rehecha según las reglas de
   abajo.

### Cómo se arma, en orden

1. **Construcción.** Óvalos para el pecho, el anca y las patas, y dos líneas de
   postura.
2. **Silueta.** Pintado de un solo color, se tiene que leer como gato sin
   ningún detalle.
3. **Un solo color.** Todas las piezas llevan el mismo relleno, el degradado del
   ícono extendido al gato entero. Así, donde no hay sombra no se ve dónde
   termina una pieza y dónde empieza otra.
4. **La luz.** Al final, y solo con sombras y luces suaves. Ninguna línea, salvo
   las rayitas de los dedos.

### Las reglas de la luz

Se estudiaron antes de dibujar esta versión. Las fuentes están abajo.

1. **Una sola luz,** arriba a la izquierda, la del ícono.
2. **Tres valores.** La base es el degradado del ícono. La sombra va donde una
   forma se aleja de la luz o donde otra la tapa. La oclusión es lo más oscuro y
   lo más chico: va solo donde dos partes se tocan o tocan el suelo.
3. **La sombra decrece.** La que una parte echa sobre otra es nítida junto a
   quien la echa, y se ablanda y se pierde al alejarse. La de una forma que gira
   es suave en todo su borde.
4. **La sombra tiene color.** No es la base con gris ni con marrón: es más
   oscura y tira al rojo. La luz es más clara y tira al amarillo
   (`paleta.json`, «mascota»).
5. **Las sombras son siempre más oscuras que las luces,** aunque les rebote luz
   del suelo. La banda de sombra del anca va un poco hacia adentro, para que el
   borde quede algo más claro.
6. **Bordes que se pierden.** Una pata sale del pecho sin borde arriba; el
   borde aparece más abajo, donde ya hay sombra. El pliegue del anca es fuerte
   abajo y adelante, y casi se pierde arriba y atrás.

### Cómo se hace cada sombra

- **Se difumina primero y se recorta después.** Cada sombra es una forma
  difuminada, recortada a la pieza que la recibe. Un degradado que termina en
  transparente igual deja un borde; una forma difuminada no.
- **La sombra echada es la forma de quien la echa,** corrida hacia abajo y a la
  derecha, difuminada y recortada a quien la recibe. La cabeza la echa sobre el
  pecho; la pata de cerca, sobre el anca; el anca, sobre la pata de atrás; el
  cuerpo, sobre el nacimiento de la cola.
- **Una máscara hace que aparezca de a pocos** donde tiene que perderse.
- **El suelo lleva dos sombras:** una ancha y muy suave, y debajo de cada apoyo
  una corta y más oscura.

Dónde encaja cada pieza:

- **El anca** toca el contorno del lomo en un punto y con su misma dirección.
  De ahí para abajo, ella es el contorno.
- **Las patas de adelante** son de una pieza con su pie.
- **La pata de atrás** asoma por debajo del anca.
- **La cola** nace debajo del anca y sube afinándose.

## El gato de perfil

Es el mismo gato, de pie y caminando hacia la derecha. Nació el 17-dic-2026 para
la página de error de Talento, donde persigue un ovillo, se echa y duerme. Su
dibujo vive en `prototipos/talento/gato-error.js`, que lo arma y lo mueve; aquí
quedan sus reglas. Lo aprobó quien lleva la app después de rechazar dos
versiones: la primera no se leía como gato («ni siquiera una silueta de gato»),
porque seguía las reglas de luz pero no al animal.

Antes de dibujarlo se estudió la anatomía y la caminata del gato. Lo que quedó:

- **La silueta se juzga primero y sola.** Lo que la hace de gato, de más a
  menos: dos orejas en triángulo sobre una cabeza ancha; cola tan larga como el
  tronco, de grosor parejo; pata de atrás en Z y pata de adelante fina; cuerpo
  largo y bajo.
- **El tronco** es más largo que alto (1,27 veces el alto a la cruz). El lomo
  tiene el bulto de la cruz, una depresión leve y la grupa, que no queda más
  baja. La panza sube poco hacia la ingle. El pecho asoma por delante de las
  patas.
- **La pata de adelante** gira desde lo alto del omóplato. El brazo queda dentro
  del cuerpo: abajo solo cuelgan el antebrazo, casi recto, y una mano chica. El
  codo cae en la línea de abajo del pecho.
- **La pata de atrás** es una Z que gira desde la cadera: el muslo baja hacia
  adelante hasta la rodilla, la pierna vuelve hacia atrás hasta el corvejón, y
  el pie baja casi recto. El quiebre que apunta hacia atrás es el talón, no la
  rodilla: el gato camina sobre los dedos.
- **La cola** continúa el lomo y sube en una sola curva.
- **La cabeza va en tres cuartos,** girada unos 30 grados hacia donde camina y
  adelantada al pecho, no encima. De frente sobre un cuerpo de perfil se veía
  pegada. Se dibujó a partir de la del logo: la oreja de cerca se corre al
  centro y deja ver el cráneo detrás; la de lejos se angosta contra el borde; la
  frente, los ojos y el mentón se corren hacia adelante; el ojo de lejos mide el
  72 % del de cerca y conserva su alto. Los ojos son los de los íconos.
- **Camina en cuatro tiempos:** atrás, adelante del mismo lado, atrás y adelante
  del otro, cada pata un cuarto de ciclo después que la anterior. Si se mueven
  las diagonales juntas, trota como un perro. Parado, es una caminata suavizada
  y quieta: nunca las cuatro patas verticales, que se leen como una mesa.
- **Echado** es una hogaza: las patas se meten bajo el cuerpo y se ven el muslo
  apoyado, las dos manos y la cola rodeándolo por el piso.
- **La luz** sigue las reglas de arriba. Los tonos son los mismos del gato
  sentado, y una prueba los compara con las paletas del taller.

Lo que no se hizo: medirlo en el teléfono de referencia (usa difuminados, que
cuestan) y probarlo con personas. Las alturas de las articulaciones y los grados
de cada paso salieron de lecturas, no de láminas, y se afinaron a ojo.

### Lo que se aprendió de las herramientas

- **El difuminado de este archivo es un filtro de SVG.** Sirve para la hoja y
  para sacar imágenes. No se comprobó si los SVG que dibuja la app lo muestran
  igual; hasta comprobarlo, a la app el gato entra como imagen.
- **Para animarlo,** Rive tiene un difuminado propio de los vectores, el
  «feathering», que hace estas mismas sombras sin perder nitidez. Hay que usar
  el motor de dibujo de Rive: el de Canvas de la web no lo muestra.
- **Skills revisadas** el 17-dic-2026 en el catálogo abierto de skills. Ninguna
  se instaló, porque ninguna enseña a dibujar un personaje con volumen:
  - una arma la mascota con un generador de imágenes y pide una cuenta de Rive;
  - otra hace diagramas para diapositivas;
  - la única que dibuja a mano prohíbe los degradados y los difuminados.

### Fuentes consultadas

- La anatomía de la luz y de la sombra:
  <https://www.proko.com/lesson/shading-light-and-form-basics>
- El sombreado suave en vectores, con difuminado, recorte y máscara:
  <https://wiki.wesnoth.org/Smooth_shading_in_vector> y
  <https://wiki.wesnoth.org/Shaped_gradients_with_Gaussian_blur>
- El color de las sombras:
  <https://www.tourboxtech.com/en/news/hue-shift-guide.html>
- El difuminado de vectores para animar:
  <https://rive.app/docs/editor/fundamentals/vector-feathering>
- La anatomía del gato de perfil y sus errores típicos:
  <https://design.tutsplus.com/articles/how-to-draw-animals-cats-and-their-anatomy--vector-17417>
  y <https://www.artmistakes.com/mistakes/pencil/animal-legs-drawn-from-memory-with-wrong-joints/>
- La caminata de un cuadrúpedo, y la del gato:
  <https://design.tutsplus.com/tutorials/how-to-animate-a-four-legged-animal-walking--cms-26789>,
  <https://www.gamedeveloper.com/art/animating-four-legged-beasts> y
  <https://rustyanimator.com/cat-walk-cycle/>
- Medidas de huesos y alto a la cruz de 37 gatos:
  <https://www.mdpi.com/2306-7381/11/11/522>
- La cabeza en tres cuartos:
  <https://tips.clip-studio.com/en-us/articles/7379>

## Lo que falta

- Que la persona que lleva la app y la fundadora elijan entre los cuatro caminos.
- Si se elige el gato del ícono: sus seis caras, la pose con la boleta y la del
  maletín, con estas mismas reglas.
- Probar con personas si se reconoce como el gato del ícono.
- Dibujarlo a mano sobre esta guía, y después animarlo.
