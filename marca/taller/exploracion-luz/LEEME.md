# A dónde puede llegar la luz

Estado: **exploración, con una parte aceptada.** Se hizo el 17-dic-2026 para ver
cómo se verían la cara del gato y los íconos de hoy con las reglas de luz del
gato entero (`../gato/LEEME.md`).

- **La parte 5 se aceptó.** La fundadora decidió ese mismo día que el logo tome
  la cara del ícono de la app (C29 de la brújula). El logo nuevo está en
  `marca/logo/` y su fuente en `../logo/`, que toma de aquí la cara con luz.
- **Las partes 2 y 3 se aceptaron con filo.** La persona que lleva la app
  decidió ese día que el ícono de la app y el de Talento lleven la luz, con su
  filo (C30). Están en `marca/logo/app/`; sus fuentes, en `../icono-app/` y
  `../icono-talento/`.
- **Lo que no se aceptó:** las versiones sin filo y la luz sobre el trazo del
  logo anterior (la parte 4).

La hoja queda como registro. Donde dice «Hoy», muestra lo que había antes del
cambio.

| Archivo | Qué es |
|---|---|
| `exploracion.svg` y `exploracion.png` | La hoja: cada dibujo de hoy junto a su versión con luz, en grande y en chico |
| `fuente.mjs` | El dibujo. Las versiones con filo, que son las de hoy, salen de las fuentes de los íconos; aquí solo se dibujan las que no se aceptaron |
| `antes/` | El ícono y la pestaña que el logo tenía antes del 17-dic-2026, para que la hoja siga mostrando la comparación |

Para volver a dibujarla, desde la raíz del repositorio:

```bash
node marca/taller/exploracion-luz/fuente.mjs
```

El PNG se saca del SVG con la orden de Chrome que está en `../RELEVO.md`, «Las
herramientas».

## Qué se exploró

1. **La cara.** El trazo, los ojos y el punto de luz son los del ícono. Se suma
   una luz suave arriba a la izquierda y una sombra suave abajo a la derecha.
   Cada ojo echa una sombra chica sobre la cara y, por dentro, recoge luz abajo,
   como una esfera. La cabeza echa su sombra sobre el fondo.
2. **El ícono de la app** (`../icono-app/`, C26), en dos versiones:
   - **Con filo:** el dibujo de hoy, más la luz.
   - **Sin filo:** la boleta pierde su borde oscuro y se separa del gato por la
     sombra que deja alrededor. El papel sigue blanco, con algo de sombra hacia
     abajo.
3. **El ícono de Talento** (`../icono-talento/`, C27), con las mismas dos
   versiones. El maletín gana una luz en el borde de arriba, sombra hacia el
   fondo y la sombra de la tapa.
4. **El ícono de la web** (`../../logo/coddvisor-icono.svg`), con el trazo
   exacto del logo. Los ojos del logo son huecos: la luz entra por ellos y se
   posa abajo.
5. **La web, con la cara de la app.** La idea es de quien lleva la app, del
   17-dic-2026: dejar de usar en la web la cabeza del logo, de orejas en punta,
   y poner la misma cara de la app, con luz. Se dibujó con los puntos blancos de
   los ojos y sin ellos, y plana y de un color para la pestaña del navegador.

## Qué se ve

Se miró en grande y en los tamaños reales de 40, 29 y 16 px. Una revisora
independiente la miró antes de las correcciones y recomendó no cambiar ningún
ícono: en chico ganaba el de hoy. Se corrigió lo que encontró: las sombras de
los ojos parecían ojeras, el papel quedaba gris y las sombras se apilaban entre
el ojo y la boleta.

- **En grande, la luz suma.** La cara deja de verse recortada, y la boleta y el
  maletín ganan cuerpo.
- **En chico, con filo se lee como hoy.** Después de las correcciones, a 40 y
  29 px la versión con filo se lee igual que la de hoy. Esto lo miró quien hizo
  la hoja; la revisora no la volvió a ver.
- **Sin filo, cada ícono pide algo distinto.** La boleta aguanta, porque el
  papel blanco contrasta solo. El maletín pierde el asa a 29 px o menos, y el
  asa es lo que dice «maletín».
- **La web con el trazo del logo queda igual o peor.** A 32 y 16 px la luz no
  se nota, y los ojos, que en el logo son huecos, contrastan menos.
- **La web con la cara de la app** se ve más amable y es el mismo gato de la
  app. Sin los puntos blancos queda más sobria y más cerca del logo de hoy; con
  ellos, la mirada tiene más vida. A 32 y 16 px los puntos son un píxel suelto.
- **En la pestaña no entra la luz.** A 16 px va la cabeza plana y de un color.
  La de hoy está dibujada sobre una grilla de 16 puntos y sus orejas en punta
  se leen algo mejor en ese tamaño; la cara nueva habría que ajustarla igual.

## Qué se recomienda

- **Los íconos de la app y de Talento:** si la luz gusta, adoptarla con filo y
  en los dos por igual. Así no pierden nada en chico y ganan en grande. Así se
  hizo (C30).
- **La web:** unificar con la cara de la app tiene sentido, porque hoy hay dos
  gatos distintos. Pero no es cambiar un ícono: es cambiar el logo. La cabeza en
  punta está en el logotipo, en las fotos de perfil y en las plantillas. O
  cambia en todos lados, o no cambia.
- **Los puntos blancos de los ojos:** según el tamaño. Con puntos de 48 px para
  arriba; sin puntos por debajo.
- **La luz, solo en grande.** En la pestaña y en el logotipo, la cabeza va
  plana.

## Qué pediría decidir, si se quisiera adoptar

- Los íconos de la app y de Talento están aprobados (C26 y C27 de la brújula).
  Cambiarlos es una decisión nueva de la fundadora.
- La guía de marca dice que al logo no se le ponen sombras, brillos ni
  contornos (`../../identidad-de-marca.html`, «Usos incorrectos»). El ícono de
  la web usa el logo: llevarle luz pide cambiar esa regla a la vista.
- Cambiar la cabeza del logo toca todos los archivos de `../../logo/`, la guía
  de marca, las plantillas, y el sitio, que vive en su propio repositorio.
- Habría que rehacer el juego entero de cada ícono: el oscuro y el teñido del
  iPhone, y las capas de Android. El de un solo color de Android es una tinta
  plana y seguiría como hoy.
- Antes de cambiar un ícono aprobado, se prueba con personas, como se hizo con
  el de la app.
