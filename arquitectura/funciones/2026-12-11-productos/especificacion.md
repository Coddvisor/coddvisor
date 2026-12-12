# Productos: crearlos, cargarlos y saber cuánto le deja cada uno

Autor: FA
Fecha: 2026-12-11
Cumple: RF-CAT-01, RF-CAT-02, RF-CAT-03, RF-CAT-04, RF-CAT-05, RF-CAT-09, RF-NEG-05, RF-REG-02, RNF-CFG-01, RNF-INT-03, RNF-USA-01

## Para qué

Sin productos no hay venta, y sin el costo de cada producto no hay ganancia.
Esta función es la puerta de las dos cosas: que una dueña que nunca usó un
sistema deje sus productos listos para vender, y que con el costo, cuando
quiera anotarlo, vea cuánto le deja cada uno.

La maqueta navegable está en `../../../prototipos/productos/`. Muestra el
módulo entero. Esta especificación es solo su primera parte (vea «Fuera de
alcance»).

Se construye en dos entregas, porque sus requerimientos son de dos olas:

- **Entrega 1, ola 0:** crear, avisar lo repetido, tallas y colores, el código
  de barras, la carga desde una hoja y dejar de vender (partes 1, 2, 4, 6 y 8).
- **Entrega 2, ola 1:** el costo y lo que le deja, encender solo lo que usa,
  encontrar sin internet, crear desde la venta y cambiar varios precios (partes
  3, 5 y 7). Su código espera a que se abra la ola 1.

Hasta que llegue RF-REG-02, las tallas y los colores se ven siempre, cerrados y
opcionales, y la plantilla trae sus columnas. Esconderlos a quien no los usa y
ofrecer encenderlos es de la entrega 2.

Las partes 2, 7 y 8 y el precio propio de una talla no tienen requerimiento
todavía. Se escriben en `../../requerimientos/RF-CAT.md` en la solicitud del
plan: la 2, la 8 y el precio por talla en la ola 0, y la 7 en la ola 1. Lo que
no quede escrito sale de esta función.

Las trece preguntas de la brújula (`../../brujula/20-como-usar-brujula-construir.md`):

1. **¿A qué ventaja suma?** A la 1, el historial comprobado. Cada venta guarda
   el producto y el costo que tenía ese día. Sin un producto bien creado, la
   historia del negocio nace incompleta.
2. **¿Ayuda a saber cuánto gana?** Sí, es su centro. Junto al precio dice en
   soles cuánto le deja («Le deja S/ 13.00 por cada uno»). La lista muestra
   primero lo que falta para saberlo: «3 productos no tienen costo, y su
   ganancia del mes está incompleta».
3. **¿Cuánto cuesta en el plan Básico?** Guardar textos y números de 500
   productos no tiene un costo por uso [HIPÓTESIS: menos de S/ 0.10 al mes por
   negocio; se mide en el piloto]. Las fotos sí ocupan espacio: cada una se
   achica antes de guardarse. El tope está en «Dudas».
4. **¿Se entiende sin nadie que explique?** Solo el nombre y el precio son
   obligatorios. Se comprueba con 5 personas sin contexto técnico: al menos 4
   crean un producto, cargan una hoja y dicen cuánto les deja un producto, sin
   ayuda.
5. **¿Qué le enseña, cuando puede actuar?** Un solo consejo a la vez, con su
   botón. Primero, los productos sin costo. Los consejos de lo que se acaba y
   de lo que no se vende llegan con sus propias partes.
6. **¿Premia anotar más o menos?** No. No hay metas, medallas ni comparación
   por cuántos productos tiene.
7. **¿Qué mide y qué nunca mide?** Mide conteos sin persona: productos creados
   por cada camino, cargas empezadas y terminadas, errores por hoja. Nunca
   guarda en esa medida nombres de productos, precios, costos ni fotos.
8. **¿Qué ve otro negocio?** Nada.
9. **¿Puede cortar una venta?** No. Un producto sin costo, sin foto o sin
   categoría se vende igual. Dejar de vender un producto no toca lo ya vendido.
10. **¿Qué valor está escrito a mano?** Ninguno. Las unidades, las categorías
    sugeridas, las tallas, los colores y las preguntas son datos con su valor
    de fábrica.
11. **¿Bonito, cercano y rápido?** La cifra más grande de la ficha del producto
    es la que la dueña busca: el precio y lo que le deja. Usa solo componentes
    del catálogo, en claro y en oscuro, y en el teléfono de referencia.
12. **¿Asusta o promete de más?** No. Dice «le deja», nunca «utilidad» ni
    «margen», y aclara que esa cifra no resta el alquiler ni los demás gastos.
13. **¿Trae o retiene negocios?** Retiene: cargar los productos es el paso
    donde más gente abandona un sistema. También prepara el catálogo para
    compartir, que saldrá de lo que aquí se cargue.

## Quién lo usa

- **La dueña o el dueño**, que crea productos, cambia precios y ve el costo y
  lo que le deja cada uno.
- **El encargado de sede**, que también crea productos, cambia precios y carga
  la hoja. Ve el costo y lo que le deja solo si la dueña lo permite.
- **Quien vende**, que encuentra el producto, ve su precio y, si falta, lo crea
  rápido desde la venta. No ve el costo ni la ganancia, salvo que la dueña lo
  permita, y mientras no los vea tampoco se le pide el costo al crear.
- **El contador**, que mira los productos con su costo y no cambia nada.

Es la tabla de permisos de RF-NEG-05 (`../../requerimientos/RF-NEG.md`).

Es para todos los planes, en la web y en la app.

## Lo que hace

1. **Crear un producto con lo mínimo** (RF-CAT-01). Nombre y precio, y ya se
   puede vender. Todo lo demás es opcional y se agrega después: categoría,
   costo, código y foto. «Crear y agregar otro» deja cargar varios seguidos sin
   salir. La pantalla muestra solo el nombre, el precio y, si lo lleva, el
   costo; las tallas, la categoría, la foto y el código están cerrados y se
   abren al tocarlos. Crear dos veces por un doble toque o por reintentar sin red deja un
   solo producto.
2. **Avisar lo que ya existe.** Si escribe un nombre igual a uno que tiene, le
   muestra ese producto, con un botón para abrirlo, en vez de crear otro. Si se parece («Polo básico» y
   «Polos basico»), pregunta si es el mismo. Nunca junta dos productos sin
   preguntar.
3. **Decir cuánto le deja** (RF-CAT-09), si el negocio lleva costo y ganancia.
   - El costo se anota por unidad o por paquete: «una caja de 12 por S/ 150»
     son S/ 12.50 cada uno.
   - Al lado del precio dice lo que le deja en soles y, más chico, el
     porcentaje.
   - Si el precio es menor que el costo, lo dice con palabras y deja guardar:
     un remate es una decisión de la dueña.
   - Al cambiar el costo se pregunta por qué, porque no es lo mismo:
     - **«Ahora me cuesta esto».** Rige desde hoy. Lo ya vendido guarda el
       costo de su día.
     - **«Lo había anotado mal».** Corrige también la ganancia de lo ya
       vendido, que muestra que se corrigió.
     - **No lo había anotado.** El primer costo completa las ventas que
       estaban marcadas «costo por completar».

     En los tres queda quién lo cambió, cuándo y por qué.
4. **Tallas y colores** (RF-CAT-01), si el negocio los usa. Se tocan las tallas
   y los colores, y las combinaciones salen solas: S, M y L en negro y blanco
   son 6. Una talla puede tener su propio precio. Las tallas salen en el orden
   en que se usan, y nunca hay dos veces la misma combinación. Puede escribir
   una talla o un color que no esté en la lista («3XL», «lila»), y quedan
   guardados para el siguiente producto. Cada combinación puede llevar su código
   de fábrica, opcional, que se escribe o se escanea en su casilla después de
   crear el producto. El nivel (sin
   variantes, por talla, por color, por talla y color) se cambia libre mientras
   no haya stock anotado. Todas las combinaciones de un producto son del mismo
   nivel. Apagar tallas y colores no toca los productos que ya las tienen.
5. **Encontrar un producto** (RF-CAT-04, RF-CAT-05). Por nombre, por color, por
   talla, por código o por categoría, también sin internet. Con «polo neg»
   aparecen los polos que hay en negro. El código de una combinación abre esa
   combinación exacta. El lector de códigos funciona sin configurar nada. Si lo
   que busca ya no se vende, lo dice y ofrece volver a venderlo. Si no existe,
   ofrece crearlo con ese nombre o con ese código.
6. **Cargar desde una hoja de cálculo** (RF-CAT-03). La plantilla trae solo las
   columnas que el negocio usa.
   - Una fila es una combinación: la talla, el color, el precio y el código de
     fábrica van en su fila. Las filas con el mismo nombre son un solo producto.
   - Lo que ya tiene se reconoce primero por su código y después por su nombre.
     Si es algo que dejó de vender, se pregunta si lo vuelve a vender.
   - Si la hoja trae tallas o colores y el negocio no los usa, ofrece
     encenderlos.
   - «s» y «S», o «negro» y «NEGRO», son lo mismo: no crean otra combinación.
   - Si la hoja trae solo algunas tallas de un producto, el precio distinto queda
     en esas tallas. El precio y el costo de las demás no cambian, y lo dice.
   - Si la hoja cambia costos, pregunta una sola vez por toda la hoja: «Ahora me
     cuesta esto» o «Lo había anotado mal», como en la parte 3 (entrega 2).
   - Antes de guardar muestra qué se agrega, qué se actualiza y qué filas tienen
     un error, dicho en palabras de tienda. Cada dato con error se corrige ahí
     mismo, o se salta la fila, y al terminar dice qué filas saltó. Se guarda
     todo o nada, y subir la misma hoja dos veces no repite nada.
7. **Cambiar varios precios a la vez.** «Subir 5 % a los polos» muestra el
   precio de antes y el nuevo de cada uno antes de confirmar, también el de las
   tallas con precio propio, y se puede deshacer. El precio nuevo se redondea
   hacia arriba a los 10 céntimos, que es un dato.
8. **Dejar de vender un producto.** Sale de la venta y sigue en el historial.
   Se puede volver a vender cuando quiera. Nada se borra.

## Lo que cumple

- RF-CAT-01: el producto con sus ejes como dato, en sus cuatro niveles. Un eje
  nuevo, como el largo de un pantalón, se agrega como dato. Queda fuera el caso
  de pasar de nivel con stock: va con «Lo que tiene».
- RF-CAT-02: el catálogo es de cada empresa.
- RF-CAT-03, lo de la ola 0: la carga del catálogo desde una hoja, con sus
  errores antes de guardar. La cantidad inicial es de la ola 1 y va con «Lo que
  tiene». Hasta entonces la plantilla no trae la columna de cantidad.
- RF-CAT-04 y RF-CAT-05: encontrar por nombre o código, y guardar el código de
  fábrica, único dentro de cada empresa. Encontrar por foto queda fuera: va con
  la venta, donde se eligen los productos por su foto.
- RF-CAT-09: solo el costo anotado en el producto y su corrección. Quedan fuera
  los casos del lote y del ingreso de mercadería: van con «Lo que tiene».
- RF-NEG-05: quién crea, quién ve el costo y quién solo lee.
- RF-REG-02: el costo y las tallas y colores aparecen solo si están encendidos.
- RNF-CFG-01, RNF-INT-03 y RNF-USA-01: lo que varía es un dato, los importes
  son exactos y los textos hablan como la dueña.

## Fuera de alcance

El módulo se parte en varias funciones, cada una con su carpeta. Esta es la
primera. Las otras ya se ven en la maqueta:

- **Lo que tiene** (stock). Llegó mercadería, contar, sacar con motivo, aviso
  de lo que se acaba, cuántos días le alcanza y lo que no se vende: RF-CAT-07,
  RF-CAT-08, RF-CAT-10, RF-CAT-11 y RF-REP-08. También la cantidad inicial de la
  hoja (RF-CAT-03, ola 1) y los casos del lote y del ingreso de RF-CAT-09.
- **Solo mis ventas y gastos**, para quien no quiere cargar productos. Anota
  cuánto vendió y cuánto gastó, y ve cuánto le quedó. Puede pasar a tener
  productos cuando quiera, sin perder lo anotado. Anotar un gasto ya está
  pedido (RF-CAJ-08); anotar una venta sin productos no tiene requerimiento, y
  es el siguiente por escribir.
- **Otros rubros.** Elegir el rubro al registrarse, la lista de lo que suele
  vender cada uno y la venta por kilo, litro o metro. Primero va ropa y
  calzado, como dice `../../bases/07-primer-alcance.md`; agregar un rubro
  después es cargar datos.
- **Cargar con una foto** de la lista de precios o de la boleta del proveedor.
  Necesita inteligencia artificial, que entra después de la ola 1, con su
  tope de lecturas por plan y su costo medido.

Tampoco entran: unir dos productos repetidos, precios por sede, precio por
mayor, promociones, etiquetas y el catálogo público.

## Terminado cuando

- De 5 personas sin contexto técnico y sin ayuda, al menos 4 crean su primer
  producto con nombre y precio en menos de un minuto, cargan una hoja y dicen
  cuánto les deja un producto, en el teléfono de referencia.
- «S, M y L en negro y blanco» crea 6 combinaciones, y la misma combinación no
  puede existir dos veces aunque dos personas la creen a la vez.
- Con «polo neg» aparecen los polos en negro en menos de 100 milisegundos, sin
  internet, en el teléfono de referencia y con 5,000 combinaciones cargadas.
- Un doble toque en «Crear producto», o un reintento porque la conexión se cortó
  al crear, deja un solo producto.
- Una hoja de 400 filas con 3 errores muestra esas 3 filas y no guarda nada
  hasta corregirlas o saltarlas. Si las salta, al terminar dice cuáles. Subida
  dos veces, no repite ningún producto.
- Una hoja con 6 filas de un mismo polo, cada una con su talla, su color y su
  código, crea un producto con 6 combinaciones y 6 códigos. El código de una
  combinación la abre a ella, no solo a su producto.
- Una hoja que trae solo la XL de un polo, a otro precio, no cambia el precio ni
  el costo de las demás tallas.
- Una hoja que cambia 10 costos pregunta una sola vez por qué. Con «Lo había
  anotado mal» corrige la ganancia de lo ya vendido; con «Ahora me cuesta esto»,
  no.
- Guardar un producto sin cambiar nada no cambia ningún precio ni crea ninguna
  combinación.
- Una talla o un color escrito y sin agregar no se pierde al guardar.
- Un costo que no se entiende no se pierde: la pantalla lo dice y no guarda
  hasta corregirlo.
- Subir 10 % un polo de S/ 35.00 lo deja en S/ 38.50, y su talla XL de S/ 40.00
  queda en S/ 44.00. Subir 5 % el de S/ 35.00 lo deja en S/ 36.80, no en
  S/ 36.75.
- Una caja de 12 por S/ 150 deja un costo de S/ 12.50 por unidad, y con un
  precio de S/ 29.90 dice que le deja S/ 17.40. Tres por S/ 100 se muestran
  como S/ 33.34 cada uno, redondeado hacia arriba.
- «Ahora me cuesta esto» no cambia la ganancia de una venta de ayer. «Lo había
  anotado mal» sí la corrige, y se ve quién, cuándo y por qué.
- Con el costo apagado, ninguna pantalla nombra el costo ni la ganancia. Quien
  no tiene permiso tampoco los recibe.
- Dos personas editan el mismo producto a la vez: la segunda ve que otra
  persona lo cambió y decide. Nada se pierde en silencio.
- Dos negocios de prueba no ven los productos del otro.
- Cada caso de los requerimientos que esta parte cubre (vea «Lo que cumple»)
  tiene su prueba, que corrió y pasó.

## Dudas

- [NECESITA ACLARACIÓN: ¿cuántas fotos y de qué tamaño puede guardar un negocio
  del plan Básico?]
- [NECESITA ACLARACIÓN: ¿cuánto tiempo se puede deshacer un cambio de precios
  si ya se vendió con el precio nuevo?]
- [NECESITA ACLARACIÓN: ¿el encargado de sede ve el costo de fábrica, o solo
  cuando la dueña lo enciende? Propuesta: solo cuando lo enciende.]
- [NECESITA ACLARACIÓN: ¿qué se puede hacer sin internet? Propuesta: buscar y
  crear con nombre, precio y código, sí; cambiar precios y cargar una hoja piden
  conexión. Si dos teléfonos crean el mismo código sin red, entran los dos y el
  segundo queda por resolver.]
- [NECESITA ACLARACIÓN: ¿el primer costo completa también las ventas hechas antes
  de encender el costo? Propuesta: no. Completa solo las que se hicieron con el
  costo encendido y sin anotar; las de antes siguen incompletas, como dice
  RF-REP-01.]

## Aclaraciones

- ¿Los rubros que no son ropa entran antes de la ola 4? No: ropa y calzado
  primero, con los rubros como dato para sumar los demás sin rehacer nada.
  (FA, 2026-12-11)
- ¿Cargar con una foto entra en la ola 1? No: después de la ola 1.
  (FA, 2026-12-11)
- ¿La dueña puede agregar sus propios colores? Sí, además de los de la lista.
  (FA, 2026-12-11)
