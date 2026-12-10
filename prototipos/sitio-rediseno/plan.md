# Rediseño del sitio público: el plan de la maqueta

Autor: FE
Fecha: 2026-12-10
Especificación: `prototipos/sitio-rediseno/especificacion.md` (sin dudas abiertas
que frenen la maqueta; queda la de las visitas, que frena solo la meta de
pilotos)

Forma ligera: es una maqueta en `prototipos/`, fuera del candado y de la
revisión «Plan antes del código», que mira solo `aplicaciones/`, `paquetes/` y
`modulos/`. Se escribe igual para que la fundadora lo apruebe antes del código.

## La idea propia: el cierre de la noche

Decidido el 10-dic-2026. La portada sigue el día de la dueña de una tienda de
ropa y calzado, de la mañana al cierre, y termina cuando la caja cuadra al
céntimo (S/ 4,320.50, los mismos datos de ejemplo de hoy). Cada tramo del día
es una de las seis cosas contadas con sus palabras, en primera persona y en
letra grande. Lo que cambia con Coddvisor va debajo, en una frase.

- **El único bucle a la vista** es la cuenta del día que se va completando
  hasta cuadrar. Se detiene fuera de la vista y con «menos movimiento» queda
  en su estado final, cuadrada.
- **La cosa que se toca** es la calculadora del IGV de una venta, la misma de
  la herramienta gratis, con la tasa como dato.
- **Sin pantallas del sistema.** Lo que antes mostraba el teléfono son dibujos
  de lo que la dueña hace: su cuaderno, la boleta, el cierre. Van rotulados:
  «Maqueta con datos inventados; no es una captura.»
- **El orden** baja de 14.1 a 9 pantallas o menos: se quita texto repetido y
  se juntan secciones. Nada se esconde en carruseles ni pestañas.

## Cómo se arma

Carpeta `prototipos/sitio-rediseno/`, sin paso de compilación, como la de
Talento:

| Archivo | Qué es |
|---|---|
| `index.html` | La maqueta: barra, los cuatro moldes y el medidor |
| `medidas.css` | Los espacios, radios, tiempos y curva con nombre. Las mismas de `prototipos/talento-rediseno/estilo.css`; una prueba falla si se separan |
| `estilo.css` | Lo del sitio: Space Grotesk y Space Mono, los colores de `marca/colores.css`, un solo botón ámbar |
| `moldes.js` | Cambia entre portada, herramienta, guía y rubro |
| `cierre.js` | El bucle de la cuenta del día, con su pausa fuera de la vista |
| `medir/medidor.js` | El medidor en vivo de la barra: letras, sombras, animaciones, alto en pantallas |
| `medir/colisiones.js` | Ya está: el criterio 18 |

Las herramientas y las guías usan el mismo cálculo y los mismos textos del
sitio (`src/datos/herramientas.ts`, `src/articulos/`), traídos con
`npm run traer-sitio` a `web/`. No se copian a mano.

## Las pruebas, antes del código

Van en `sistema/herramientas/sitio-rediseno.test.mjs`, con Chrome, como la de la
página de error de Talento. Cada una nombra el criterio de la especificación
que cumple. Cada molde se prueba a 375, 768 y 1440 px.

1. Los criterios que una máquina puede medir (del 1 al 15, el 18 y el 19), uno
   por prueba, con su meta de la tabla. El 16 es la prueba con una persona y el
   17 lo revisa quien lee; ninguno se finge con código.
2. Sin las señales de plantilla: ni comillas «», viñetas, ✓, →, rayas —, rótulos
   en mayúsculas, números 01, 02, emojis ni íconos en cuadritos (criterio 19),
   contadas en el texto visible.
3. Con «menos movimiento» nada se mueve y todo queda en su estado final.
4. Nada se mueve fuera de la vista, y el texto se ve completo en el primer
   pintado (criterio 2).
5. Las medidas de `medidas.css` son las de la maqueta de Talento.
6. Un solo botón ámbar por pantalla (criterio 14).

## Riesgos y decisiones

- **La excepción a EX-17.** La solicitud 332 ya escribe una excepción para
  escenas de adorno. La de la vitrina se une a esa en un solo párrafo, en la
  solicitud de la maqueta, después de que la 332 esté unida a `main`. Hasta
  entonces la maqueta no se une.
- **La rama está atrás de `main`.** Antes de abrir la solicitud se trae `main`
  y se repite la verificación.
- **Fluidez en un teléfono barato.** Se mide en el Android de gama baja que hay
  (criterio 15) y también con el procesador 4 veces más lento en Chrome. Si el
  bucle no baja de 60 cuadros por segundo allí, se simplifica el bucle, no la
  meta.
- **La frase de la etapa.** La sección de la etapa dice solo lo que el sistema
  hace hoy. Su texto se escribe con la dueña, no se inventa aquí.
- **Lo que no entra:** el sitio real (`Coddvisor/web`), la página de error, el
  libro de reclamaciones, textos que prometan algo nuevo, precios o planes.
