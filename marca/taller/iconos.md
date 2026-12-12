# Los íconos de Coddvisor: Mancha y Recortado

Dos familias propias, elegidas el 11-dic-2026 para que los íconos no se vean
como los de cualquier app. Las dos nacen del gato del logo: una mancha de
esquinas redondas.

| Familia | Dónde va | Tamaños |
|---|---|---|
| **Mancha** | En toda la app y la web: botones, menú, barra de abajo, campos, estados | 16, 20, 24 y 28 |
| **Recortado** | En la vitrina: tarjetas de inicio, bienvenida, pantallas vacías y celebraciones | 40 o más |

Este cambio todavía choca con la skill `design-taste-frontend`, que hoy pide un
solo juego de línea, de trazo 2 y sin color, y con la regla de no usar sombras
en reposo. Se cambia a la vista en su propia solicitud: C24 de la brújula,
sección 21. Hasta que se una, las pantallas siguen con el juego de hoy.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| El juego, un SVG por ícono | `iconos/`: `mancha-<nombre>.svg`, `mancha-<nombre>-elegido.svg`, `recortado-<nombre>-claro.svg` y `recortado-<nombre>-oscuro.svg` |
| De dónde salen | `iconos/fuente.mjs`. Se vuelven a generar con `generar.mjs` |
| Sus colores | `iconos/paleta.json`: la luz, la base y la sombra de cada material. Es la propuesta de tokens de ilustración; cuando entre a `paquetes/tokens`, la app la lee de ahí |
| Las hojas para dibujar | `02-grilla-de-iconos.svg` (Mancha) y `07-grilla-recortado.svg` (Recortado) |

## Mancha

1. **Grilla de 24, área viva de 20.** Nada se dibuja en el margen de 2.
2. **Dos valores del mismo color.** El frente va entero; el fondo, al 50 % en
   claro y al 42 % en oscuro, para llegar a 3 a 1 contra el fondo de la
   pantalla. Así hay profundidad con un solo color, el del texto que acompaña.
3. **El elegido, en ámbar.** Cuando un ícono está elegido, su fondo pasa a un
   degradado ámbar y va dentro de la píldora. El frente no cambia de forma.
4. **Nada en punta.** Radio de 3 en las formas grandes y de 1.5 en las chicas.
5. **Bordes en números enteros** de la grilla, para que no se vean borrosos
   en pantallas de 1x y 1.5x.
6. **Huecos de 1.6 o más.** Todo recorte y toda separación entre el frente y
   el fondo mide por lo menos 1.6, para que no se cierre a 16 px.
7. **Cada uno distinto a 16 px.** Dos íconos nunca comparten silueta. Si a 16
   px se confunden, se cambia uno (como la caja y productos, que pasó a ser un
   cubo).
8. **Todo en `currentColor`.** Cada forma lleva su relleno en `currentColor`,
   para que la app solo tenga que poner el color.

Cómo se dibuja en Figma, sin pluma: rectángulos y círculos, Unir (Union) para
sumarlos, Restar (Subtract) para los huecos y después el radio de las
esquinas.

## Recortado

1. **Grilla de 48, área viva de 40.**
2. **Una sola luz,** desde arriba a la izquierda, para todo el ícono. El
   degradado se mide sobre la grilla entera, no pieza por pieza: lo que está
   abajo a la derecha queda más oscuro. Si cada pieza tiene su propia luz, el
   ícono se ve armado de retazos.
3. **Tres tonos por material:** luz, base y sombra del mismo color, nunca hacia
   el gris. Salen de `iconos/paleta.json`.
4. **Esferas con degradado radial.** Solo las cabezas y las monedas.
5. **Oclusión** donde una pieza se apoya en otra: una franja oscura, como la
   sombra del toldo en la pared.
6. **Sombra de piso** suave, corrida a la derecha porque la luz viene de la
   izquierda. Es una forma dibujada dentro del ícono, sin desenfoque. En modo
   oscuro no lleva sombra de piso.
7. **Una sola cámara:** de frente y un poco desde arriba. Lo que tiene tapa la
   muestra como una franja más clara.
8. **Brillos de 1.2 o más.** Un detalle más chico desaparece a 40 px.
9. **Lo claro lleva borde.** El papel y las franjas blancas llevan un tono
   crema o un borde fino, para no perderse sobre el fondo blanco.
10. **Modo oscuro:** el cobalto pasa a un azul vivo que llega a 3 a 1 sobre el
    fondo oscuro, nunca a un gris lila.
11. **Nada que parezca una cara.** Si las ventanas y la puerta forman una cara,
    se cambian: la tienda lleva una vitrina, no dos ojos.
12. **Nunca dice un estado.** Sus colores son de marca, no de aviso, y siempre
    va con su palabra.

## Para las dos

- Ícono y palabra, siempre juntos (EX-18).
- Contraste de 3 a 1 o más con el fondo (WCAG 2.2, 1.4.11).
- Sin texto, números, símbolos de moneda, banderas, gestos de manos ni logos
  de otras empresas. Las personas, de un solo color de marca y sin rasgos de
  un solo género.
- Todo es propio: se puede estudiar cómo lo hace otra app, nunca copiarlo.
- Los nombres de los archivos, en minúsculas y con guiones.

## Cómo se hicieron y cómo se prueban

Los propuso Claude con la persona que lleva la app, en dos pasadas. La segunda
siguió una crítica hecha como la haría un diseñador senior, con una revisión
aparte que no vio la primera. La persona los corrige y los aprueba en Figma
(C25 de la brújula).

Antes de llevarlos a la app: la prueba del vistazo con cinco adultos que no
conozcan la app (4 de 5 aciertan), la prueba a 16 px, la de los ojos
entrecerrados, la de la familia completa junta y la del modo oscuro. Si alguien
no lo reconoce, se cambia el dibujo, no la persona (RNF-USA-02). Y se mide en
el teléfono de referencia cuánto cuestan los degradados del Recortado (EX-20).
