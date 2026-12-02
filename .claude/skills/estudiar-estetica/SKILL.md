---
name: estudiar-estetica
description: Estudiar la estética y las animaciones de otro sitio, app o sistema (tipografía, colores, espaciado, sombras, cortes de pantalla, animaciones al hacer scroll, al pasar el mouse o al hacer clic, transiciones entre pantallas, efectos 3D, Lottie, canvas) para entender cómo están hechas, cuánto cuestan en un celular barato y diseñar la versión de Coddvisor con su propia marca. Úsela siempre que la persona quiera saber «cómo hicieron» un efecto o un diseño que le gustó, pida analizar una página «ultra sofisticada», quiera inspirarse en la estética de otro producto o replicar una animación, aunque no diga «analizar». Trae scripts que miden el sistema visual, inventarían las animaciones, graban lo que se mueve al interactuar y miden la fluidez. Para la lógica o la ingeniería de una función (sin internet, sincronizar, permisos), use estudiar-funcion.
---

# Estudiar la estética y las animaciones de otro sitio o sistema

La meta es entender la **técnica**: qué sistema visual hay detrás (letras,
escala, colores, espacios), cómo está construida cada animación, qué la
dispara y cuánto le cuesta a un celular. Con eso se diseña la versión de
Coddvisor, con la marca de Coddvisor. Nunca se copia el código, los textos,
las imágenes, las ilustraciones, las letras ni la marca del otro: el
`CLAUDE.md` del proyecto permite que las ideas ajenas inspiren, pero no usar lo
de otros.

## 1. La pregunta y la carpeta

Antes de abrir nada, deje escrito:

- **Qué página o pantalla** y **qué le gustó** a la persona («la portada,
  cuando las tarjetas aparecen al bajar»).
- **Para qué parte de Coddvisor**: el sitio público (`web/`) o el sistema que
  usa el cliente (`sistema/`). Cambia cuánto movimiento cabe (ver el paso 6).

Si la persona no lo dijo, pregúntele lo que falte.

Lo que salga se guarda **fuera del repositorio**, que es público:
`~/Documents/Coddvisor/investigaciones/AAAA-MM-DD-<tema>/` (créela si no
existe). Ahí van las capturas, la salida de cada script (guárdela en JSON con
el nombre del script) y el informe. Nunca se agregan a git.

## 2. El navegador y el permiso

Use el navegador de la sesión: el que está dentro de la app de Claude o
Claude en Chrome, el que la persona prefiera. Los scripts corren con la
herramienta de JavaScript de cualquiera de los dos.

- Una página pública se mira como cualquier visitante. No se saltan inicios
  de sesión, muros de pago ni protecciones, no se descarga el sitio entero y,
  si la pantalla pide cuenta, se usa solo la cuenta propia de la persona, sin
  tocar nada en ella.
- **El panel del navegador tiene que estar a la vista** para medir fluidez y
  animaciones. Una pestaña escondida va a menos cuadros por segundo o se
  detiene, y los números salen falsos. Revise con la herramienta que lista las
  pestañas; si dice que el panel está escondido, muéstrelo o pídale a la
  persona que lo haga y que deje la ventana visible.

## 3. Cómo se corren los scripts

Los scripts están en `scripts/`, junto a este archivo. Lea el archivo entero
y pase su texto, tal cual, a la herramienta de JavaScript del navegador, en la
pestaña de la página. Cada uno devuelve un objeto con un campo `comoLeerlo` o
`aviso` que explica la salida.

| Script | Qué responde | Cambia la página |
|---|---|---|
| `sistema-visual.js` | Variables CSS, letras, escala de tamaños, colores, espacios, radios, sombras, cortes de pantalla, fuentes cargadas | No |
| `animaciones.js` | Lo que se anima ahora, los `@keyframes` y transiciones declarados, lo atado al scroll, las librerías (GSAP, Three.js, Lottie, Rive y otras), canvas, video y SVG animado | No |
| `grabar-iniciar.js` y `grabar-leer.js` | Lo que aparece y se mueve durante una acción: scroll, mouse, clic, cambio de pantalla | Agrega escuchas mientras graba; `grabar-leer.js` las quita |
| `medir-fluidez.js` | Cuadros por segundo al bajar la página, cuadros lentos con el script culpable, saltos de diseño | Mueve el scroll unos segundos y lo devuelve |

Si `hojasCerradasPorOtroOrigen` sale mayor que cero, hay hojas de estilo de otro dominio
que el navegador no deja leer: sus `@keyframes` no aparecen en la lista, pero
lo que se anima igual se ve en `corriendo` y en la grabación, y las medidas de
`sistema-visual.js` salen de los estilos ya aplicados a cada elemento.

## 4. Los pasos

### 4.1 Mirar

Capture la página en computadora y en celular (cambie el tamaño de la
ventana al de un celular, recargue y vuelva al tamaño normal al terminar).
Anote qué llama la atención antes de medir nada: es lo que el informe tiene
que explicar.

### 4.2 El sistema visual

Corra `sistema-visual.js`. Las variables CSS cuentan la **intención** del
diseñador (sus nombres suelen decir el sistema: `--space-4`, `--radius-lg`);
los conteos cuentan lo que de verdad se usa. Busque el patrón: una escala de
tamaños con proporción fija, espacios múltiplos de 4 u 8, pocos colores con
un acento, sombras en capas. El patrón es lo que se aprende; los valores
exactos son del otro.

### 4.3 Las animaciones que ya están

Corra `animaciones.js`. Dice qué técnica usa cada efecto:

- **CSS puro** (`CSSAnimation`, `CSSTransition`): `@keyframes` y transiciones.
- **Atado al scroll con CSS** (`ScrollTimeline` o `ViewTimeline` en la línea de
  tiempo, `porScroll` en lo declarado): sin JavaScript, avanza con la barra.
- **Animaciones del navegador desde JavaScript** (`Animation`).
- **Librerías**: `librerias` dice cuáles hay y su versión; para GSAP y
  ScrollTrigger lista cada animación con sus propiedades, duración, curva y
  rango de scroll; para Lottie, sus cuadros y duración.
- **Dibujo**: canvas 2D o WebGL (y qué motor, si se declara), video de fondo,
  SVG con animación.

### 4.4 Lo que se mueve al interactuar

`animaciones.js` solo ve el momento en que corre. Para lo que aparece al
bajar, al pasar el mouse o al hacer clic:

1. Corra `grabar-iniciar.js`.
2. Haga **una sola acción** con las herramientas del navegador (bajar, pasar
   el mouse sobre un botón, abrir un menú). Una acción por grabación, para
   saber qué disparó qué.
3. Corra `grabar-leer.js`.

Cómo leerlo: si una animación aparece en 0 y sigue hasta el final, corre sola
(en bucle o atada al scroll); si aparece a mitad, la disparó la acción.
Cientos de cambios de estilo en el mismo elemento (`movidasPorJavaScript`)
son una librería que anima cuadro a cuadro. Una clase que se agrega al entrar
en pantalla (`clasesQueSeAgregan`) suele ser un observador que dispara una
transición CSS.

Para ver una animación rápida en cámara lenta, en la misma pestaña:
`document.getAnimations().forEach((a) => (a.playbackRate = 0.1))`. Sirve para
CSS y las animaciones del navegador, no para las librerías; recargue la
página para volver a la normalidad.

### 4.5 La fluidez

Corra `medir-fluidez.js` con el panel a la vista. Si devuelve `aviso`, léalo
antes de usar los números. Esta computadora es varias veces más rápida que el
celular de referencia de Coddvisor: si aquí ya hay cuadros de más de 50 ms o
cuadros largos, en el celular se va a trabar. Para una medida fiel, la
persona puede abrir la página en un celular de gama baja o usar el panel de
rendimiento de las herramientas para desarrolladores de Chrome, con la
computadora frenada a la velocidad de un celular.

### 4.6 3D, shaders y canvas

Lo que se dibuja en un canvas no está en la página como elementos: los
scripts dicen que existe, de qué tamaño es y qué motor usa, pero no qué hay
adentro. Para ver más:

- **Captura de un cuadro de WebGL**: la persona instala en su Chrome una
  extensión de captura de WebGL (por ejemplo, Spector.js) y captura un cuadro.
  Muestra cada paso de dibujo, los shaders y las texturas. La sesión no
  instala extensiones.
- **REA**, opcional, para el JavaScript minificado: encontrar los shaders
  (textos con `gl_FragColor`, `void main`), la librería y su versión, o el
  archivo de origen si el sitio publica sus mapas de código. Use
  `analyze_web_bundle` y `export_web_scripts` como dice
  `../estudiar-funcion/references/rea.md`, que también explica cómo abrir el
  navegador para REA y qué herramientas pregunta la pared.

Un archivo Lottie, Rive o un modelo 3D es obra del otro: se mira cómo está
armado (capas, cuadros, duración), no se descarga para usarlo.

## 5. Lo que no se copia

- Ni el CSS ni el JavaScript del otro, ni siquiera un pedazo pequeño. Se
  escribe la técnica con palabras propias: «aparece con el scroll usando la
  línea de tiempo de la vista del navegador, de 0 a 40 % de la entrada, de
  transparente a visible subiendo 40 px». Eso es una técnica, no es de nadie.
- Ni los textos, las imágenes, las ilustraciones, los íconos, los archivos de
  animación ni los modelos 3D.
- Ni las letras: saber cuál usa está bien, pero usarla pide su licencia, y
  Coddvisor ya tiene las suyas.
- Ni la combinación de colores que hace reconocible a la otra marca.
- En todo lo que entre al repositorio no se nombra a la otra empresa ni a su
  producto; se describe la idea en general. En la carpeta privada y en la
  conversación sí se puede nombrar.

## 6. La versión de Coddvisor

Con el informe en la mano, diseñe la versión propia:

- **Con la marca de Coddvisor**: los colores de `marca/colores.css`, las
  letras de `sistema/diseno/letras.css` y las medidas de
  `sistema/diseno/medidas.css`. Nunca los valores del otro. Una duración o una
  curva que se repite es un dato con nombre, no un número suelto en el código
  (`arquitectura/bases/03-nada-fijo-en-el-codigo.md`); si todavía no existen
  medidas de movimiento, propóngalas en el informe.
- **Rápida en el celular de referencia** (`arquitectura/bases/04-experiencia.md`,
  EX-20: un Android de gama baja, respuesta a un toque en 200 milisegundos o
  menos, registrar un producto en menos de 100). Ninguna animación demora la
  respuesta a un toque. Se anima `transform` y `opacity`; animar tamaños,
  posiciones, sombras grandes o filtros obliga a recalcular la página en cada
  cuadro. Si el CSS lo resuelve (animaciones atadas al scroll, transiciones de
  vista del navegador), no se agrega una librería: cada kilobyte de
  JavaScript cuenta en ese celular.
- **Para todos**: con `prefers-reduced-motion: reduce` el movimiento se quita
  o se cambia por un fundido corto, nada importante depende de una animación
  y nada parpadea más de tres veces por segundo.
- **Según dónde va**: en `sistema/` el movimiento sirve para algo (confirmar
  un toque, mostrar de dónde viene una pantalla, que se note un cambio); en
  `web/` cabe más expresión, con las mismas reglas de velocidad.
- Antes de construir, revise las técnicas actuales con la habilidad
  `modern-web-guidance` si la sesión la tiene, y su soporte en los navegadores
  de Android.
- Si se construye, es un cambio normal del proyecto: su rama, sus pruebas y
  `npm run verificar` dentro de `sistema/` (y de `web/` si toca el sitio).

## 7. El informe y lo que se le entrega a la persona

Escriba el informe con la plantilla `assets/informe-estetica.md`, en la
carpeta de la investigación.

A la persona entréguele un resumen corto: las tres a cinco técnicas que hacen
que la página se vea y se sienta así, cómo está hecha cada una, cuánto cuesta
y la propuesta para Coddvisor, con la ruta del informe. Diga lo que no se
pudo medir (panel escondido, el interior de un canvas, hojas cerradas).
