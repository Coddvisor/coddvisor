# Los íconos de Coddvisor: la barra y los accesos

Dos familias propias, elegidas el 11-dic-2026: minimalistas, conocidas y
amables para una dueña de 50 años. La base es la que ya usa cualquier teléfono
moderno, para que nadie tenga que aprender nada nuevo. El toque propio es que
todo va redondeado, el trazo se lee con lentes y los objetos son de su
mostrador.

| Familia | Dónde va | Tamaños |
|---|---|---|
| **La barra** | La barra de abajo, los menús, los botones, los campos y los estados | 20, 24 y 28 (16 solo dentro de una etiqueta) |
| **Los accesos** | Los accesos del inicio, sobre la franja cobalto, cuatro por fila y con su palabra debajo | 48 o más |

Este cambio todavía choca con la skill `design-taste-frontend`, que hoy pide un
solo juego de línea, sin color, y con su juego de Lucide. Se cambia a la vista
en su propia solicitud: C24 de la brújula, sección 21. Hasta que se una, las
pantallas siguen con el juego de hoy.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| El juego, un SVG por ícono | `iconos/`: `barra-<nombre>.svg`, `barra-<nombre>-elegido.svg`, `acceso-<nombre>-claro.svg` y `acceso-<nombre>-oscuro.svg` |
| De dónde salen | `iconos/fuente.mjs`. Se vuelven a generar con `generar.mjs` |
| Los colores de los accesos | `iconos/paleta.json`: la luz y la base de cada tono. Es la propuesta de tokens de ilustración; cuando entre a `paquetes/tokens`, la app la lee de ahí |
| Las hojas para dibujar | `02-grilla-de-iconos.svg` (la barra) y `07-grilla-de-accesos.svg` (los accesos) |

## La barra

1. **Grilla de 24, área viva de 20.** Nada se dibuja en el margen de 2.
2. **Contorno de 2, todo redondeado.** Puntas y uniones redondas. Radio de 2.5
   en las formas grandes y de 2 en las chicas. El trazo no es más fino que 2:
   se lee con lentes y bajo el sol.
3. **Relleno cuando está elegido.** El ícono elegido es su contorno engordado
   hasta el borde exterior del trazo, con los huecos recortados, y va dentro
   de la píldora. La lupa no se llena, porque llena parece una paleta: se
   engrosa.
4. **Del color del texto** (`currentColor`). El color vive en los accesos, no
   en la barra.
5. **Nunca más chico que 20 px.** A 16 px el trazo se emborrona en pantallas
   baratas: 16 solo dentro de una etiqueta.
6. **Cada uno distinto a 20 px.** Dos íconos nunca comparten silueta. Si se
   confunden, se cambia uno (la caja dejó de parecer una impresora; productos
   es un paquete y no una caja de archivo).
7. **Un solo guiño del gato.** «Mi negocio» lleva dos ventanitas redondas, como
   los ojos del gato de la marca. Ningún otro ícono las lleva.

En Figma, sin pluma: rectángulos, círculos y líneas con trazo de 2. Para el
relleno, Unir (Union) y Restar (Subtract).

## Los accesos

1. **El cuadrado.** Blanco, de 48 con esquinas de 15, casi un tercio del lado.
   En modo oscuro, azul profundo. El dibujo ocupa el 56 % del lado.
2. **Lleno, sin contorno.** Formas gruesas de una o dos piezas.
3. **Un tono por ícono:** ámbar, azul real, celeste o cobalto. El color ayuda a
   recordar dónde está cada cosa.
4. **Un degradado suave del mismo tono,** de su luz a su base, de arriba a la
   izquierda hacia abajo. Sin sombras, sin relieve, sin brillos marcados.
5. **Contraste.** Cada base llega a 3 a 1 sobre el cuadrado blanco y sobre el
   azul profundo. En oscuro, el cobalto y el azul pasan a sus tonos claros de
   `paleta.json`.
6. **Objeto más insignia.** Una insignia chica, con borde del color del
   cuadrado, da el sentido cuando el objeto solo no alcanza: la flecha que
   entra en «Cobrar», la equis en «Sin internet».
7. **Lo distinto, con otra forma.** «Más» va en un círculo, para distinguirse de
   los accesos sin leer.
8. **Nunca dice un estado.** Los colores son de la marca, no de aviso, y cada
   acceso va con su palabra.

## Para las dos

- Ícono y palabra, siempre juntos (EX-18).
- Sin texto, números, símbolos de moneda, banderas, gestos de manos ni logos
  de otras empresas. Las personas, de un solo color y sin rasgos de un solo
  género.
- Todo es propio: los accesos se inspiran en cómo arman su inicio las apps de
  pagos más usadas del país, estudiado como técnica, sin copiar ningún dibujo
  ni sus colores.
- Los nombres de los archivos, en minúsculas y con guiones.

## Cómo se hicieron y cómo se prueban

Los propuso Claude con la persona que lleva la app, en varias pasadas, con una
crítica hecha como la haría un diseñador senior y una revisión aparte. La
persona los corrige y los aprueba en Figma (C25 de la brújula).

Antes de llevarlos a la app: la prueba del vistazo con cinco adultos que no
conozcan la app (4 de 5 aciertan), la prueba a 20 px, la de los ojos
entrecerrados, la de la familia completa junta y la del modo oscuro. Si alguien
no lo reconoce, se cambia el dibujo, no la persona (RNF-USA-02).
