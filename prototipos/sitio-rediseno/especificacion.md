# Rediseño del sitio público: la maqueta

Autor: FE
Fecha: 2026-12-09
Cumple: EX-01, EX-02, EX-08, EX-10, EX-17, EX-18, EX-20, EX-21

Sigue el formato de las siete fases (`arquitectura/funciones/LEEME.md`), en su
forma ligera: es una maqueta en `prototipos/`, fuera del candado. La
especificación va primero y dice cómo se comprueba cada mejora, para no
rediseñar a ojo.

## Para qué

El sitio existe para que la dueña de un negocio entienda en un minuto qué hace
Coddvisor y elija uno de tres caminos: usar una herramienta gratis, ver cómo
funciona o pedir probarlo. Ese último camino es el que trae los pilotos.

Hoy la marca es fuerte (cobalto, ámbar, el gato, títulos grandes y livianos),
pero queda tapada por capas que se sumaron sin una regla. En la portada hay 37
tamaños de letra, 25 piezas con sombra y 57 animaciones corriendo en la primera
pantalla. En celular mide 14 pantallas de alto, y el título tarda 1.4 s en
verse completo. Las mediciones están fuera del repositorio, en
`~/Documents/Coddvisor/investigaciones/2026-12-09-portada-actual/`.

La maqueta muestra, antes de tocar el sitio real, una portada y tres moldes de
página más rápidos de leer, más tranquilos y con las mismas medidas de la
maqueta de Talento. Así el sitio y Talento se ven como una sola empresa.

## Quién lo usa

- **La dueña de una tienda de ropa y calzado**, el primer rubro. Entra desde
  un Android modesto, con datos móviles, entre una clienta y otra. Llega por
  WhatsApp, Instagram o Google y lee a pedazos. Quiere saber si le sirve a su
  tienda, si es difícil y quién está detrás.
- **Quien busca una herramienta gratis**, como el IGV de una venta o la
  gratificación. Entra por Google a una herramienta o a una guía, y no conoce
  Coddvisor.
- **El equipo**, que mira la maqueta lado a lado con el sitio de hoy y decide
  qué pasa al sitio real.

## Lo que hace

Una maqueta navegable con cuatro moldes, que juntos arman más de 30 de las 43
páginas del sitio:

1. **La portada.** Conserva los tres caminos y lo que ya funciona bien: las
   seis cosas contadas con las palabras del dueño y los datos de ejemplo del
   día, que cuadran al céntimo (S/ 4,320.50). Cambia el orden, el largo y el
   ritmo de las secciones. El teléfono que pasaba pantallas del sistema se
   reemplaza por dibujos de lo que la dueña hace (su cuaderno de ventas, la
   boleta, el cierre de la noche), con esos mismos datos de ejemplo y
   rotulados como ejemplo. Agrega una cosa que se toca, una sola: una
   herramienta gratis que ya funciona, puesta en la misma portada. No hay
   pantallas del sistema ni demostraciones de venta (decidido el 10-dic-2026,
   primera duda).
2. **Una herramienta gratis**, por ejemplo el IGV de una venta.
3. **Una guía del blog**, por ejemplo «¿Boleta o factura?».
4. **La página de un rubro**, la de ropa y calzado.

Los cuatro moldes comparten la cabecera, el menú, el pie y las mismas medidas.

Arriba va una barra de la maqueta, como en la de Talento, para cambiar de
molde, prender o apagar «menos movimiento» y abrir un **medidor en vivo**. El
medidor cuenta en la misma página los tamaños de letra, las sombras, las
animaciones que corren y el alto en pantallas. Así cualquiera del equipo
comprueba los criterios de abajo sin herramientas.

### La voz: que no parezca hecho por una IA

Pedido del 9-dic-2026: el sitio tiene que tener personalidad y no mostrar las
marcas de una página armada por una IA.

- **Habla la dueña.** Las seis cosas se escriben como ella las diría, en
  primera persona y en letra grande, sin comillas. Debajo va, en una frase, lo
  que cambia con Coddvisor.
- **Sin señales de plantilla.** En lo que se ve no van comillas «», viñetas,
  marcas ✓, flechas →, rayas —, rótulos chicos en mayúsculas, números 01, 02,
  03, emojis ni íconos en cuadritos de color. Una lista se escribe como frase o
  como filas con su dato. Un enlace dice adónde lleva, sin flecha.
- **Space Mono, solo en cifras:** montos, horas, tallas y códigos. Nunca en
  rótulos.
- **Una idea propia.** La portada se arma desde algo que solo tiene el negocio
  de la dueña (su cuaderno de ventas, la boleta, el cierre de la noche, la
  talla que se acaba), no desde la plantilla de una empresa de software. Se
  elige entre las direcciones de la fase 2.
- **Lo que no se toma de la skill de diseño.** El 2-dic-2026 el fundador vio la
  portada de `design-taste-frontend` y anotó «Nada me gustó, está muy simple»
  (`arquitectura/research_notes/prueba-de-diseno-2026-12-02.md`, 5.2). De esa
  skill se usa solo su revisor de señales de IA, que cuenta lo de la lista de
  arriba. Su estilo de portada, que quita todo adorno, no se usa: la página
  tiene que ser rica, con profundidad y con su contenido completo.

### El movimiento de la vitrina

Esto se decidió el 9-dic-2026: el sitio público puede contar cosas con
movimiento, dentro de estos topes. Se escribe en `04-experiencia.md` como
excepción a EX-17, en la misma solicitud que trae la maqueta:

- El texto nunca espera. El título y el primer párrafo se ven completos en el
  primer pintado.
- A lo más un bucle a la vista. Nada se mueve fuera de pantalla.
- Solo se mueven la forma y la opacidad. Nunca una sombra, un desenfoque, un
  fondo, un ancho ni un alto.
- Lo que responde a la persona usa los tiempos de EX-17. Lo que entra en
  pantalla, a lo más 700 ms, el mismo tope de la portada de Talento.
- Una sola curva de salida suave, y cada tiempo tiene nombre.
- Con «menos movimiento», todo queda quieto en su estado final.
- Cada movimiento explica algo del producto. Si solo adorna, no entra.

## Lo que cumple

Cada criterio se mide con los mismos scripts de `estudiar-estetica`, a 375 px
y a 1080 px de ancho, en la portada y en los otros tres moldes. Una pantalla de
celular es de 375 por 812 px. Los choques (criterio 18) se miden con
`medir/colisiones.js`, a 375, 768 y 1440 px. Las señales de IA (criterio 19),
con el revisor de señales de `design-taste-frontend` (`lint.mjs`) y contando
los signos en el texto visible.

| # | Qué | Hoy (portada) | Meta | Base |
|---|---|---|---|---|
| 1 | Alto de la portada en celular | 14.1 pantallas | 9 o menos | EX-02 |
| 2 | Título completo a la vista | a los 1.4 s | Desde el primer pintado | EX-20 |
| 3 | Tamaños de letra distintos | 37 | 8 o menos | EX-17 |
| 4 | Textos de menos de 13 px en celular | 39 (de menos de 12 px) | 0 | EX-18 |
| 5 | Espacios distintos | 40 | Solo la escala de 4 a 128 px | EX-17 |
| 6 | Curvaturas de esquina distintas | 15 | 5, con nombre | EX-17 |
| 7 | Piezas con sombra en reposo | 25 | 0 | EX-17 |
| 8 | Animaciones infinitas fuera de pantalla | 12 | 0 | La vitrina |
| 9 | Bucles a la vista a la vez | hasta 30 | 1 | La vitrina |
| 10 | Animaciones de sombra, desenfoque o fondo | 5 | 0 | La vitrina |
| 11 | Duraciones distintas | 23 | 7, con nombre | EX-17 |
| 12 | Anchos donde cambia el diseño | 20 | 3, con nombre | EX-08 |
| 13 | Objetivos de toque de menos de 24 px | 5 | 0, y 48 px los principales | EX-18 |
| 14 | Botones ámbar en una misma pantalla | 3 en computadora | 1 | EX-10 |
| 15 | Fluidez al bajar | 60 cuadros por segundo en la Mac | 60 en la Mac, y sin cuadros largos con el procesador 4 veces más lento | EX-20 |
| 16 | Prueba con una persona sin contexto, en celular | No se hizo | Hace sola las tres tareas de abajo | EX-01 |
| 17 | Reglas de contenido | Se cumplen | Se siguen cumpliendo: 0 faltas | Reglas del sitio |
| 18 | Choques a 375, 768 y 1440 px: textos o botones encimados, cortados, fuera de la pantalla o tapados por otra pieza | 0 en lo que se lee; 44 a 67 cruces de texto dentro del dibujo de capas de «Qué hace» | 0, también dentro de los dibujos | EX-18 |
| 19 | Señales de plantilla o de IA en la portada | 12 comillas «», 13 flechas →, dos listas con ✓, 7 rótulos en mayúsculas, números 01 a 03; el revisor de señales marca 37 fallas | 0 | EX-01 |

Las tres tareas de la prueba (criterio 16):

1. A los 10 segundos de entrar, decir en una frase qué hace Coddvisor.
2. Encontrar la calculadora del IGV de una venta y usarla.
3. Llegar a «Quiero probarlo» desde una guía del blog.

Las reglas de contenido (criterio 17): las maquetas van rotuladas («Maqueta con
datos inventados; no es una captura.»), no hay clientes, logos, testimonios ni
cifras de otros, se trata de usted, los soles van con formato `S/ 4,820.50` y
no se usa el punto medio como separador.

**Lo que no cambia:** los colores de `marca/colores.css`, el logotipo y el
gato, Space Grotesk y Space Mono, el único botón ámbar «Quiero probarlo», los
tres caminos con los mismos nombres y que el sitio sea siempre claro.

## Fuera de alcance

- El sitio real (`Coddvisor/web`). Llevar la maqueta al sitio es otra solicitud
  por molde, después de aprobarla.
- Nosotros, manifiesto, constitución, la página de error, el libro de
  reclamaciones y el panel del equipo.
- Textos que prometan algo nuevo, precios o planes. Los textos se acortan; no
  se inventan funciones.
- Fotos: no hay fotos propias de negocios y no se compran.
- Modo oscuro del sitio. Se decidió antes que el sitio sigue claro.
- Cambiar de letra (decisión del 9-dic-2026, abajo).

No sirve si:

- Queda más linda pero la dueña la entiende peor.
- Sus animaciones se miran pero no explican nada.
- Se parece a cualquier plantilla de software extranjero.
- Promete algo que el sistema todavía no hace.

## Terminado cuando

- Cada criterio de «Lo que cumple» está en verde, o tiene escrito por qué no y
  quién lo aceptó.
- La fundadora aprueba la maqueta.
- La excepción de la vitrina está escrita en `04-experiencia.md`, en la misma
  solicitud que la maqueta.

## Dudas

Resueltas el 10-dic-2026 (ver la tabla de abajo): las pantallas del sistema,
las iniciales, la frase de la etapa y el Android de gama baja. Queda abierta una:

- [NECESITA ACLARACIÓN: visitas a la portada y pedidos «Quiero probarlo» de
  las últimas cuatro semanas, del panel del equipo. Son el punto de partida
  para saber si el rediseño, una vez en el sitio real, trae más pilotos. No
  frena la maqueta; frena la meta de «más pilotos» después de llevarla al
  sitio real.]

## Aclaraciones

| Pregunta | Respuesta | Quién | Fecha |
|---|---|---|---|
| ¿Qué abarca la maqueta? | La portada y los moldes de herramienta, guía y rubro (opción 1B) | FE | 2026-12-09 |
| ¿Cuánto movimiento cabe en el sitio? | El de la vitrina, con topes escritos como excepción a EX-17 (opción 2A) | FE | 2026-12-09 |
| ¿Se unifica la letra? | No. El sitio y Talento siguen con Space Grotesk y Space Mono, y el sistema con Geist (D10). Las medidas sí se comparten (opción 3A) | FE | 2026-12-09 |
| ¿Dónde vive la maqueta? | En `prototipos/sitio-rediseno/`, como la de Talento, fuera del sitio real | La sesión, aceptado con el plan | 2026-12-09 |
| ¿Que no parezca hecho por una IA? | Sí: sin comillas, viñetas ni otras señales, con la voz de la dueña y una idea propia (ver «La voz») | FE | 2026-12-09 |
| ¿Se revisa que nada choque? | Sí: nada encimado, cortado, fuera de pantalla ni tapado, a tres anchos (criterio 18) | FE | 2026-12-09 |
| ¿La maqueta puede mostrar pantallas del sistema con datos inventados? | No. La cosa que se toca en la portada es una herramienta gratis que ya funciona, y el teléfono que pasaba pantallas se reemplaza por dibujos de lo que la dueña hace, rotulados como ejemplo | FE | 2026-12-10 |
| ¿Es cierta la frase «El sistema ya funciona. Venta, caja, inventario, asistencia y planilla...»? | No todavía. La maqueta no la copia y la sección de la etapa dice solo lo que el sistema hace hoy, escrito en `/planear` con la dueña | FE | 2026-12-10 |
| ¿Hay un Android de gama baja para medir? | Sí. La fluidez (criterio 15) y la prueba con una persona sin contexto (criterio 16) se hacen en ese teléfono, y además con el procesador 4 veces más lento en Chrome | FE | 2026-12-10 |

Lo que la sesión decidió sola, porque no cambia lo que se construye (se puede
objetar):

- **Los títulos.** Siguen grandes y livianos, como en el sitio de hoy: peso 400,
  y 350 sobre fondo oscuro. Los títulos de peso 700 de Talento son de pantallas
  de trabajo. La portada tiene un escalón propio para su título. Un tamaño que
  crece con la pantalla cuenta como un solo tamaño en el criterio 3. Los ocho
  tamaños son 13, 14, 16, 18, 22 y 32 px, el título de sección y el de la
  portada.
- **Cómo se acorta la portada.** Se quita texto repetido y se juntan secciones.
  Nada se esconde en carruseles ni en pestañas para cumplir el criterio 1.
- **El único bucle a la vista.** Es la pieza principal de la portada. Lo demás
  se mueve una vez al aparecer, o cuando la persona lo toca.
- **Las herramientas y las guías.** Usan el mismo cálculo y los mismos textos
  del sitio (`src/datos/herramientas.ts`, `src/articulos/`): el IGV es la venta
  entre 1.18, con la tasa como dato, y cada guía lleva sus fuentes y su fecha
  de revisión.
- **El menú.** Los mismos grupos y enlaces de `src/datos/navegacion.ts`:
  Rubros, Producto, Recursos y Nosotros (decisión del 6-dic-2026).
- **El ámbar.** El botón de la cabecera va en su forma secundaria. El ámbar
  queda para el llamado del contenido, uno por pantalla.
- **Una sola excepción a EX-17.** La solicitud 332 (10-dic-2026) ya escribe en
  `04-experiencia.md` una excepción para escenas de adorno en una página
  pública. La de la vitrina no se agrega como un segundo párrafo: se une a esa
  en uno solo, con los topes de arriba, en la solicitud de la maqueta, una vez
  que la 332 esté unida a `main`.
