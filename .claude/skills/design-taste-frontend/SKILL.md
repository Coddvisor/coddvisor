---
name: design-taste-frontend
description: Da la dirección visual y de movimiento de las pantallas y los componentes del sistema de Coddvisor, en la web de oficina y en la app. Se usa al diseñar o revisar cómo se ve y cómo se mueve una pantalla o un componente (botones, tarjetas, foco, radios, espacios, íconos, casillas, pestañas, paneles y modo oscuro). No se usa para el sitio público ni para páginas de venta. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# design-taste-frontend

Traducción adaptada de la skill del mismo nombre (taste-skill 2.5.1, licencia
MIT). Ganó a ciegas, con los colores de la marca, en las cuatro pantallas de la
prueba del 2-dic-2026
(`arquitectura/research_notes/prueba-de-diseno-2026-12-02.md`). Trae lo que
gustó: el armado, las piezas y el movimiento. De dónde viene y qué se cambió:
`ORIGEN.md`. Los valores: `paquetes/tokens`; de dónde salió cada uno,
`references/medidas.md`.

## Quién manda

1. `arquitectura/bases/` manda sobre todo.
2. `sistema-de-diseno` manda en dónde vive cada pieza: tokens, recetas, web y app.
3. `textos` manda en cómo habla el sistema.
4. Esta skill da la dirección visual: cómo se ve y cómo se mueve.

Si esta skill choca con una de arriba, manda la de arriba. Si la regla de
arriba estorba, se propone el cambio como dice `06-antes-de-unir.md`.

**En Talento, el diseño ya está dibujado:** manda la maqueta navegable,
`prototipos/talento/`. Esta skill ayuda a construirla y a revisar lo que la
maqueta no muestra; no propone otra dirección. Si la maqueta choca con las
bases o la marca, mandan ellas y se dice a la vista
(`arquitectura/talento/CLAUDE.md`, «La maqueta que manda»). (Cambio del
29-dic-2026, decisión de FA.)

## Tres cosas fijas

- **Los colores salen de `marca/colores.css` y del tema del negocio.** Nunca de
  un reparto de paleta. Un componente pide un papel, nunca un valor. Aquí los
  papeles van con su nombre de `marca/colores.css` (`--boton`, `--enlace`,
  `--tinta`). En el código llevan su nombre en inglés (`primary`,
  `foreground`), como manda EX-17 desde la decisión D1. La equivalencia está en
  `paquetes/tokens`, y una prueba exige que diga lo mismo que
  `marca/colores.css`.
- **Los valores no se pegan como CSS.** Cada medida se vuelve token en
  `paquetes/tokens`, y la forma de cada pieza, receta en `ui-recetas` (skill
  `sistema-de-diseno`). Los tiempos, las curvas y las sombras también son tokens.
- **Claro y oscuro, siempre.** Todo componente se diseña y se revisa en los dos
  modos. El fundador pidió modo oscuro; la versión que ganó no lo tenía.

## El método

**Antes de construir**, escriba en el plan, no en la pantalla:

1. **La idea, en una frase.** Por ejemplo: «El cuaderno de la bodega, pasado en
   limpio: fondo de papel, una sola tinta, un solo botón lleno y cada estado con
   ícono y palabra».
2. **La tarea y su única acción principal** (EX-09 y EX-10).
3. **El patrón:** lista, documento, ficha o panel (skill `pantalla`).
4. **Qué se mueve y para qué,** una línea por movimiento: «la marca de la
   pestaña dice qué filtro está puesto». Un movimiento sin para qué se quita.

**Al terminar, la autocrítica:** dos o tres líneas por pantalla sobre lo más
débil, sin rodeos. Ejemplos de la prueba:

- «Los botones secundarios se ven tenues: el relleno casi no se separa del fondo.»
- «El total aparece dos veces, en el título y en el botón.»

Después, la lista del final. Lo que no se arregla queda escrito en la solicitud.

## Las reglas de piso

- **Un solo botón lleno por vista,** el ámbar de `--boton` con su texto en
  `--boton-texto` (EX-10). Lo demás es secundario, discreto, enlace o menú.
- **El acento casi nunca.** Nueve de cada diez partes de la pantalla son
  neutras: fondo, tarjetas, tinta y bordes. El ámbar, solo en el botón
  principal. El azul de `--enlace`, solo en lo que se toca o se elige: enlaces,
  foco, lo elegido y el texto del secundario. Si una vista se llena de azul,
  pase secundarios a enlace o a un menú.
- **Se resalta con peso o tamaño, no con color.** Nada de fondos de color
  detrás de una palabra.
- **Etiquetas de 13 px o más.** Nada visible mide menos: ni notas, ni cabeceras
  de tabla, ni rótulos. El texto corrido, 16 px en `--tinta`. En tablas densas y
  notas, 14. `--texto-3` es para rótulos, fechas y notas, nunca para leer de
  corrido.
- **Cada estado con ícono y palabra** (EX-18). «Por cobrar, venció ayer» lleva
  su ícono además del color de error. El color solo nunca dice nada.
- **Un solo sistema.** Un par de botones, un estilo de tarjeta, una escala de
  radios, un grosor de línea y un aspecto de enlace.
- **Dos cajas como máximo,** una dentro de otra. Nunca texto en una caja dentro
  de otra caja.
- **Los números,** con cifras del mismo ancho para que las columnas se alineen.
  Una cifra nunca es más grande que el título de la pantalla.

## Las piezas

### Botones

- **Principal:** relleno `--boton`, texto `--boton-texto`, 16 px a peso 500.
- **Secundario tonal:** relleno `--boton-2`, texto `--boton-2-texto`, sin borde.
  Es el botón «tonal» de la skill, ahora con el papel de la marca. Fue el punto
  débil de la prueba: el hielo casi no se separa del fondo (1.06 a 1). Se lee
  por su texto azul y su verbo. Nunca dependa del relleno para decir que algo
  se toca.
- **Discreto:** un ícono de 20 y su palabra a peso 500, los dos en `--texto-2`,
  sin relleno, sin borde y sin subrayado, con 48 de alto. Es para lo que
  acompaña sin pedir atención: volver, salir, reportar. Se
  reconoce por su ícono y su alto, como una fila (EX-18): sin ícono no es un
  botón discreto, es un enlace y va subrayado. (Cambio del 23-dic-2026, ronda
  R36 de Talento: los enlaces azules sueltos hacían de menú y competían con el
  botón lleno. Cambio del 30-dic-2026, R59: los enlaces del pie de Talento van
  subrayados, como en su maqueta.)
- **Alturas:** en la web, 48 en botones, enlaces y campos: es lo que revisa la
  prueba de EX-18 (`04-experiencia.md`, «Lo que se revisa solo»). En el
  teléfono, 48 en lo principal y 44 en lo demás que se toca. La versión que
  ganó usó 44 en el menú lateral de la web y 36 en filtros, pestañas y botones
  de tabla: eso choca con esa prueba y no entra mientras un administrador del
  repositorio no la cambie.
- Dos botones por fila como máximo. En el teléfono, el principal y el secundario
  van a todo el ancho; en la computadora, del ancho de su texto. El discreto
  mide siempre lo que su texto. (Cambio del 23-dic-2026, R36: antes solo decía
  qué hacer en el teléfono, y en la computadora salían botones de lado a lado.)
- Nunca un cuarto estilo: ni solo borde, ni degradado, ni sombra, ni inclinado.
- Deshabilitado: a media opacidad y quieto.

### Foco

- Un anillo de 2 px, separado 2 px del control, en `--enlace`. El ámbar no
  llega a 3 a 1 sobre claro; por eso el foco es azul (celeste en oscuro).
- Aparece entero de una vez. El foco nunca se anima.
- Un campo con foco pone su borde en `--enlace` y suma un halo suave de 4 px.
- El borde de un campo, de la casilla o del paso − + es `--borde-control`
  (`border-control`), que llega a 3 a 1. `--borde-fuerte` no llega: solo
  separa, nunca es la única señal de un control.
- Un control con foco nunca queda debajo de una barra fija: el desplazamiento
  deja espacio para las barras de arriba y de abajo.

### Selector de pocas opciones

- Para elegir entre pocas opciones a la vista (Hoy, Semana o Mes; la sede; la
  caja) se usan píldoras, nunca un menú desplegable ni pestañas.
- Son radios con forma de píldora: en la web, `input type="radio"` dentro de
  un `fieldset` con su `legend`; en el teléfono, el grupo se anuncia como
  `radiogroup` y cada píldora como `radio`. Se elige una sola, y con el
  teclado las flechas pasan de una a otra.
- 48 px de alto (`size.control`, `h-control`), en la web y en el teléfono, y radio
  `radius-pill`. La elegida va rellena en `--tinta` con su texto en `--fondo`,
  nunca en ámbar ni en azul. Las demás, sin relleno y con su texto en
  `--tinta`. El foco, como en todo control, en `--enlace`.
- Una sola marca viaja hasta la elegida moviendo solo su forma, en
  `duration-slide` (200 ms) y con `ease-ui`. Con «reducir movimiento», la marca
  salta. (Cambio del 6-dic-2026, decisión de la fundadora; EX-08.)

### Tarjetas y su elevación

- Relleno `--tarjeta`, borde de 1 px en `--borde`, radio grande y 24 px de
  relleno. Sin sombra en reposo.
- **Una tarjeta, un tema, una cifra (EX-21).** Si pide dos cifras, son dos
  tarjetas. Una meta se dice primero con texto y después con su barra.
- **La comparación acompaña; el gráfico va aparte.** La comparación con el
  período anterior («Sube 12 % frente al martes pasado») va junto a su cifra,
  con ícono y texto en el color del texto, nunca en un color de estado, y no
  cuenta como otra cifra. Un gráfico, como las barras de la semana, va en su
  propia tarjeta (la barra de una meta no es un gráfico: va con su texto), y
  la cifra de cada parte aparece al tocarla, o al llegar a ella con el
  teclado, una sola a la vez.
- **Cómo se revisa EX-21.** En el monorepo todavía no hay prueba de EX-21:
  cuando el catálogo tenga su pieza de cifra, la prueba contará esa pieza en
  cada tarjeta. Hasta entonces, el revisor cuenta a ojo las cifras de cada
  tarjeta. En `sistema/`, la oficina marca cada cifra con `class="cifra"` y su
  prueba cuenta esa clase; no es una convención del monorepo, donde la app no
  tiene `class`.
- **Solo la tarjeta que lleva a otro lugar se mueve.** Con puntero: sube 2 px,
  su borde se oscurece un paso y aparece una sombra suave. Una tarjeta sin
  enlace no se mueve.
- En el teléfono no hay puntero: la tarjeta que se toca se encoge un poco al
  presionar.
- **En oscuro** la tarjeta casi no se separa del fondo (1.09 a 1). Se separa por
  su borde y por una luz de 1 px en el borde de arriba, como pide la skill. La
  sombra del modo oscuro es otro token, más honda.

### La portada y su franja

- La portada es un bloque cobalto que abre la pantalla: el título, una línea
  debajo y, si hay adónde volver, el botón discreto «Volver» arriba del título.
- La franja de siete tonos la cierra por abajo, y se ven los siete. Como el
  primero también es cobalto, una línea fina la separa del bloque; cuando la
  página es oscura, otra la separa de la página. Los colores, en la guía de
  marca, «La franja de siete tonos». (Cambio del 23-dic-2026, ronda R36 de
  Talento: pegada al cobalto, la franja perdía su primer tono y se leía corta.)

### La lista que en el teléfono es de filas

- «Postulantes», de Talento, es la única (EX-29): en el teléfono cada
  postulación es una fila de borde a borde, separada por una línea y sin caja.
  Se toca entera y lleva su flecha a la derecha. No es una tarjeta: no tiene
  borde, ni radio, ni relleno propio. (Cambio del 23-dic-2026, R36: al correr
  las columnas quedaba escondido cuál falta abrir.)

### Radio

Una escala de tres pasos: 8 en controles y botones, 12 en paneles, avisos y
menús, y 20 en tarjetas y tablas. La casilla, 6, en las tres escalas. La píldora del selector de
pocas opciones, 999 (`radius-pill`), en las tres escalas. El negocio elige la
escala de una lista de tres (suave, recta o redonda): va en `data-radio`, y la
suave es la de fábrica. Lo decidió la fundadora el 7-dic-2026; los valores
están en `paquetes/tokens`.

### Espacios

Una sola escala: 4, 8, 12, 16, 24, 32, 48, 64, 96 y 128 (decidida el
7-dic-2026, en `paquetes/tokens`). Todo margen, separación y relleno sale de
ahí. En el teléfono, 16 px a cada lado; en la web,
32 (24 bajo 1200 px). Si una pieza pide otro valor, es un token de componente
con nombre, nunca un número suelto.

### Íconos

- **Un solo juego,** de línea, con trazo de 2. La versión ganadora usó Lucide
  (licencia ISC). El set fija cuál; nunca se mezclan dos.
- **Tamaños:** 16 en botones chicos y notas, 20 en botones, menú y campos, 24
  en la barra de abajo del teléfono, y 28 como máximo.
- **Un tratamiento:** el ícono toma el color del texto que acompaña. Nunca un
  ícono a color al lado de uno en tinta.
- Una plataforma o un medio de pago se nombra solo para decir por dónde sale
  algo («Recordar por WhatsApp»), con un ícono genérico del juego. Nunca su
  logo ni un parecido: `CLAUDE.md` no deja usar logos de otras empresas.
  La única excepción es el botón para entrar con la cuenta de un proveedor
  (hoy, Google): lleva su logo oficial a color, en el fondo blanco o oscuro
  que piden sus reglas de marca, nunca en ámbar (cambio del 11-dic-2026).
- Un ícono nunca se mueve solo.

## El movimiento

Se mueve en tres lugares y nada más: lo que responde al puntero o al dedo, lo que
cambia de estado (una casilla, una pestaña) y lo que entra (un menú, un panel).
Nada se mueve porque la pantalla se desplazó.

| Qué | Tiempo |
|---|---|
| Entra el puntero | 150 ms |
| Sale el puntero | 120 ms |
| Presionar | 90 ms |
| Abrir un menú o un panel | 200 ms |
| Cerrarlo | 120 ms |
| La marca de la pestaña o de la píldora | 200 ms (`duration-slide`) |

Una sola curva para todo (EX-17): `ease-ui`, `cubic-bezier(0.2, 0.8, 0.2, 1)`,
que en `sistema/` se llama `--curva-salida`. Arranca rápido y se asienta;
ninguna rebota ni se pasa de su sitio. Nada pasa de 200 ms. (Cambio del
6-dic-2026: antes la marca de la pestaña tardaba 240 ms y había tres curvas,
una de ellas de ida y vuelta para lo que viaja. EX-17 lo cambió.)

**Las piezas que se mueven:**

1. **La respuesta al presionar.** Con puntero, el botón sube 1 px al pasar. Al
   presionar baja 1 px y se encoge a 0.985. En el teléfono, solo la presión.
   El principal es la excepción: se hunde lo que mide su borde tostado y el
   borde desaparece, y un relleno invisible cubre el lugar que dejó arriba para
   que el toque no se pierda. Con «reducir movimiento» no se mueve: toma un
   tono más hondo (`--boton-presionado`). (Cambio del 6-dic-2026.)
2. **La casilla que dibuja su visto.** Al marcarla, el visto aparece mientras
   crece de 70 % a su tamaño. El relleno pasa a `--enlace`; el visto, a
   `--tarjeta`.
3. **La marca de la pestaña o de la píldora que se desliza.** Una sola marca
   viaja a la pestaña o a la píldora elegida, solo con transformación. Lo
   elegido va en tinta, nunca en ámbar.
4. **La entrada de paneles.** Un menú o un panel aparece y baja 4 px hasta su
   lugar. Se cierra más rápido de lo que abre.
5. **El subrayado que se dibuja.** El enlace descansa sobre una línea tenue; al
   pasar el puntero, la línea se dibuja de izquierda a derecha.

**Nunca:**

- animar ancho, alto, márgenes o rellenos: solo transformación y opacidad, y el
  color al pasar el puntero;
- aparecer al desplazarse, paralaje, carruseles, pestañas que cambian solas,
  inclinar, brillar o parpadear (salvo la escena de la bienvenida, abajo);
- un importe que cuenta hacia arriba: la cifra se muestra de una vez;
- una espera antes de que un botón responda (EX-20: 200 ms o menos).

**La escena de la bienvenida** (EX-17, cambio del 11-dic-2026). En entrar,
crear la cuenta y recuperar la clave, el gato de la marca puede vivir: mira el
campo donde se escribe, parpadea cada 4 a 7 segundos y cierra los ojos mientras
se escribe la clave oculta. Detrás, un cielo con la luz de la marca. Es
ilustración, no control: nada que se toca se mueve por él ni lo espera, el
formulario se usa antes de que cargue y se detiene fuera de la vista. Lo que
responde a la persona no pasa de 500 ms; lo único que se repite es de fondo y
lento (el gato que flota, la luz que se corre). Con «reducir movimiento» queda
quieto y cambia de ánimo de una vez. Esas pantallas abren de noche (EX-18). El
modelo es la maqueta `prototipos/entrar/`.

**Con «reducir movimiento»** los colores siguen cambiando y nada sube, baja ni
se encoge. La presión se ve como un tono más hondo, la marca de la pestaña o
de la píldora salta, el visto aparece a su tamaño y el subrayado se dibuja de una vez. Igual
en la web y en el teléfono.

## En el teléfono

Solo lo que React Native puede dibujar: cajas flex, bordes, radios, texto y SVG.

- Ni rejilla (grid), ni desenfoque de fondo, ni mezcla de capas, ni texto con
  degradado.
- Nada depende del puntero. Cada respuesta va en la presión (`active:`).
- Las mezclas de color (el tono al presionar, el tinte de lo elegido, el halo
  del foco) no se calculan en el teléfono. Son tokens que arma
  `paquetes/tema-negocio`, en claro y en oscuro.
- Todo lo que se toca, 44 o más; lo principal, 48. La barra de abajo nunca tapa
  lo último de la pantalla.
- La barra de abajo marca siempre una pestaña, y solo una: la del grupo de la
  pantalla o, si su grupo no tiene pestaña o la pantalla no tiene fila
  (Ajustes, Ayuda), «Más». Una pantalla que ocupa todo, como la caja, no
  lleva la barra. (Cambio del 9-dic-2026: EX-26.)
- Se anima solo transformación y opacidad.

## Las letras: Geist y Geist Mono (D10)

Las pantallas del sistema, en la app y en la web, usan **Geist**, con los
títulos a peso 500 y las letras juntas. Los códigos y los números de
comprobante van en **Geist Mono**. Lo aprobó el fundador el 3-dic-2026 (D10),
después de que Geist ganara la ronda a ciegas de letras en las cuatro
pantallas.

- Space Grotesk y Space Mono siguen en el logo, el sitio público y las piezas
  de la marca. No van en las pantallas del sistema.
- Geist y Geist Mono tienen licencia SIL Open Font License 1.1: se empaquetan
  en la app y en la web sin pagar, con su aviso de licencia junto a los
  archivos de la letra.

Con cualquier letra de la lista vale:

- dos pesos, 400 y 500;
- mayúscula solo al inicio de la frase, nunca rótulos en mayúsculas espaciadas;
- la letra mono, solo para códigos y números de comprobante;
- la familia y el espaciado de los títulos son tokens: el tema del negocio elige
  la letra de una lista cerrada.

## Cómo habla

Manda `textos`. De la skill quedan cuatro hábitos que ya caben ahí:

- hechos donde iría un adjetivo: nada de «fácil», «rápido» ni «sencillo» sobre
  el sistema;
- el botón es un verbo, con su objeto si hace falta: «Cobrar», «Recordar por
  WhatsApp»;
- sin signos de admiración;
- un error o un aviso dice qué pasó y qué hacer, corto: «No hay internet. La
  venta quedó guardada y se enviará sola».

## Antes de darlo por terminado

Además de lo que piden `pantalla` y `sistema-de-diseno`:

- [ ] La idea está escrita en una frase, y la autocrítica, al final.
- [ ] Un solo botón lleno por vista, y es el ámbar.
- [ ] Nada mide menos de 13 px; el texto corrido, 16 en la tinta.
- [ ] Cada estado lleva ícono y palabra.
- [ ] El foco se ve a 3 a 1 en claro y en oscuro, y nunca queda tapado.
- [ ] El borde que marca un control (campo, casilla, paso) es `border-control`,
      que llega a 3 a 1; nunca `border-strong`.
- [ ] Solo la tarjeta con enlace se mueve, y solo 2 px.
- [ ] Un solo juego de íconos, en el color del texto, y ningún logo de otra
      empresa, salvo el del botón para entrar con un proveedor de cuenta.
- [ ] En la web, botones, enlaces y campos de 48.
- [ ] Con «reducir movimiento», nada se desplaza y todo se entiende.
- [ ] Capturas en claro y en oscuro, también con foco y al presionar.
- [ ] Ningún valor escrito a mano: todo sale de un token.
- [ ] El selector de pocas opciones es de píldoras de 48: radios nativos y la
      elegida en tinta.
- [ ] La comparación va junto a su cifra y el gráfico, en su propia tarjeta.
