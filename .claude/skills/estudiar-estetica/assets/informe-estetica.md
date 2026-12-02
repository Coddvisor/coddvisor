# Informe de estética: <qué página o pantalla>

- **Fecha:** AAAA-MM-DD
- **Página:** <dirección o nombre de la pantalla>
- **Qué le gustó a la persona:** <en sus palabras>
- **Para qué parte de Coddvisor:** sitio público (`web/`) o sistema (`sistema/`)
- **Cómo se midió:** navegador, tamaño de ventana, panel a la vista o no

Este informe vive fuera del repositorio. Aquí sí se puede nombrar al otro
producto; en lo que entre al repositorio, no.

## En una frase

<Qué hace que se vea y se sienta así. Por ejemplo: «pocas letras grandes con
mucho aire, un solo color de acento y cada bloque que sube suave al entrar».>

## El sistema visual

| Qué | Lo que usa | El patrón |
|---|---|---|
| Letras | <familias y pesos> | <por ejemplo, una para títulos y otra para texto> |
| Escala de tamaños | <tamaños más usados> | <proporción entre pasos> |
| Colores | <fondo, texto, acento> | <cuántos y para qué> |
| Espacios | <los más usados> | <múltiplos de 4, de 8> |
| Radios y sombras | <valores> | <capas, suavidad> |
| Cortes de pantalla | <anchos> | <qué cambia en cada uno> |

## Las animaciones

Una fila por efecto. «Propiedades» dice qué se anima: `transform` y `opacity`
son baratas; tamaños, posiciones, sombras y filtros son caras.

| Qué se mueve | Qué lo dispara | Técnica | Duración y curva | Propiedades | Costo |
|---|---|---|---|---|---|
| <elemento> | carga, scroll, mouse, clic, cambio de pantalla | CSS, atado al scroll, animación del navegador, librería, canvas | <ms y curva> | <lista> | bajo, medio, alto |

### Cómo está hecho cada efecto

<Por cada efecto que importa, la técnica explicada con palabras propias: qué
lo dispara, de qué estado a qué estado va, en cuánto tiempo, qué librería o
API usa. Sin pegar el código del otro.>

## La fluidez

- Cuadros por segundo al bajar: <número> (pantalla de <número>)
- Cuadros lentos y muy lentos: <número>
- Cuadros largos y el script culpable: <resumen>
- Saltos de diseño: <número>
- Lo que se espera en un Android de gama baja: <deducción>

## Accesibilidad

- ¿Respeta `prefers-reduced-motion`? <sí, no, en parte>
- ¿Algo importante depende de una animación? <sí o no>
- ¿Hay parpadeos rápidos? <sí o no>

## Lo que no se pudo saber

<El interior de un canvas, hojas de estilo cerradas, una medida con el panel
escondido, lo que hace falta probar en un celular de verdad.>

## La versión de Coddvisor

- **Qué se toma:** <la técnica, no los valores>
- **Qué se cambia y por qué:** <para un celular barato, para la marca, para
  quien prefiere menos movimiento>
- **Con qué medidas de Coddvisor:** <colores de `marca/colores.css`, medidas de
  `sistema/diseno/`; medidas de movimiento nuevas que haría falta crear>
- **Con qué técnica:** <CSS, animación atada al scroll, transición de vista,
  librería solo si hace falta y cuánto pesa>
- **Cómo se ve sin movimiento:** <la versión para `prefers-reduced-motion`>
- **Cómo se comprueba:** <medir con `medir-fluidez.js` en la página propia y
  en un celular de gama baja>
