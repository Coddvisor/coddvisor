# El gato ilustrado

Aquí están las propuestas del gato entero, el que acompaña a la persona en la
app: en la bienvenida, en las pantallas vacías, en los primeros pasos y en las
celebraciones (brújula, 10.8). Son propuestas para calcar y corregir. El dibujo
final lo hace la persona que lleva la app (C25 de la brújula).

| Archivo | Qué es |
|---|---|
| `bocetos.svg`, de `fuente.mjs` | Los tres primeros caminos (A, B y C), con seis caras cada uno |
| `mascota.svg` y `mascota.png`, de `mascota.mjs` | El gato del ícono, entero: el cuarto camino, dibujado con las reglas del ícono de la app (C26) |
| `paleta.json` | Los dos tonos de los bocetos que la marca no tiene |

Para volver a dibujarlos, desde la raíz del repositorio:

```bash
node marca/taller/gato/fuente.mjs
```

```bash
node marca/taller/gato/mascota.mjs
```

## El gato del ícono

Sale del ícono aprobado de la app (`../icono-app/`). Toma de ahí la cabeza, los
ojos, la dirección de la luz, los tonos, la boleta y el maletín
(`../icono-talento/`), sin copiar ningún número. Si el ícono cambia, el gato
cambia con él.

Las reglas que se sacaron del ícono:

1. **La cabeza es la del ícono.** Tiene el mismo trazo y mide algo menos de la mitad del gato
   sentado. A la mitad o más, se ve de juguete.
2. **Habla con los ojos y las orejas.** No tiene boca, nariz, bigotes ni rayas.
   Para «preocupado», las orejas caen hacia afuera.
3. **Una sola luz y ninguna línea.** El degradado del ícono cubre al gato
   entero, de arriba a la izquierda hacia abajo.
4. **Un tinte separa las piezas.** El cuerpo, las ancas y la cola llevan encima
   un tinte plano un poco más hondo. La cabeza y las patas no lo llevan.
5. **Todo es redondo.** Las patas son cápsulas y la cola es un trazo grueso con la
   punta redonda.
6. **Los objetos llevan filo; el gato, nunca.**

De 32 px para abajo no se usa el gato entero, porque las patas se funden. En su
lugar va la cabeza del ícono, en un color plano y sin el punto de luz.

Lo revisó un revisor independiente, que lo miró como lo haría un estudio de
ilustración. Se corrigió lo que encontró:

- el cuerpo de bolo, que ahora tiene ancas y patas largas;
- la luz partida por piezas;
- el collar de sombra;
- la celebración con salto y brazos en Y, que se veía infantil;
- la cara de preocupado, que no se distinguía;
- el brazo de «pensando»;
- el maletín apoyado en el suelo.

## Lo que falta

- Que la persona que lleva la app y la fundadora elijan entre los cuatro caminos.
- Probar con personas si se reconoce como el gato del ícono, sobre todo «preocupado» en tamaño chico.
- Dibujarlo a mano sobre esta guía, y después animarlo.
