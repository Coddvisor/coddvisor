# A dónde puede llegar la luz

Estado: **exploración.** Nada de esto está aprobado y ningún ícono cambia. Se
hizo el 17-dic-2026 para ver cómo se verían la cara del gato y los íconos de
hoy con las reglas de luz del gato entero (`../gato/LEEME.md`). Si se descarta,
todo queda como está.

| Archivo | Qué es |
|---|---|
| `exploracion.svg` y `exploracion.png` | La hoja: cada dibujo de hoy junto a su versión con luz, en grande y en chico |
| `fuente.mjs` | El dibujo. Toma los íconos de hoy de sus propios archivos, sin copiarlos |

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

## Qué se ve

Se miró en grande y en los tamaños reales de 40, 29 y 16 px. Después la miró
una revisora independiente, y se corrigió lo que encontró: las sombras de los
ojos parecían ojeras, el papel quedaba gris y las sombras se apilaban entre el
ojo y la boleta.

- **En grande, la cara gana.** Deja de verse recortada y se parece a la
  mascota.
- **A 40 y 29 px gana el ícono de hoy.** El papel blanco puro, los ojos más
  negros y los bordes limpios se leen mejor que con luz.
- **Cada ícono pide algo distinto.** La boleta aguanta sin filo, porque el
  papel blanco contrasta solo. El maletín no: sin filo pierde el asa a 29 px o
  menos, y el asa es lo que dice «maletín».
- **La web queda igual o peor.** A 32 y 16 px la luz no se nota, y los ojos,
  que en el logo son huecos, contrastan menos.

## Qué se recomienda

**No cambiar los íconos.** La luz está bien hecha, pero en el tamaño en que un
ícono se usa suma poco o resta. Usar la cara con luz solo en grande: en la
mascota y en la pantalla de arranque. La revisora independiente llegó al mismo
veredicto, ícono por ícono.

## Qué pediría decidir, si se quisiera adoptar

- Los íconos de la app y de Talento están aprobados (C26 y C27 de la brújula).
  Cambiarlos es una decisión nueva de la fundadora.
- La guía de marca dice que al logo no se le ponen sombras, brillos ni
  contornos (`../../identidad-de-marca.html`, «Usos incorrectos»). El ícono de
  la web usa el logo: llevarle luz pide cambiar esa regla a la vista.
- Habría que rehacer el juego entero de cada ícono: el oscuro y el teñido del
  iPhone, y las capas de Android. El de un solo color de Android es una tinta
  plana y seguiría como hoy.
- Antes de cambiar un ícono aprobado, se prueba con personas, como se hizo con
  el de la app.
