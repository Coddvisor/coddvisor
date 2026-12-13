# Productos: crearlos, cargarlos y saber cuánto le deja cada uno

Autor: FA
Fecha: 2026-12-11
Cumple: RF-CAT-01, RF-CAT-02, RF-CAT-03, RF-CAT-04, RF-CAT-05, RF-CAT-09, RF-NEG-05, RF-REG-02, RF-REP-01, RNF-CFG-01, RNF-INT-03, RNF-USA-01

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
  de barras, la carga desde una hoja, dejar de vender y sus listas (partes 1, 2,
  4, 6, 8 y 9).
- **Entrega 2, ola 1:** el costo y lo que le deja, encender solo lo que usa,
  encontrar sin internet, crear desde la venta, cambiar varios precios, lo que
  va ganando y el consejero (partes 3, 5, 7, 10 y 11). Su código espera a que se
  abra la ola 1.

Hasta que llegue RF-REG-02, las tallas y los colores se ven siempre, cerrados y
opcionales, y la plantilla trae sus columnas. Esconderlos a quien no los usa y
ofrecer encenderlos es de la entrega 2.

Las partes 2, 7, 8, 9 y 10 y el precio propio de una talla no tienen
requerimiento todavía. Se escriben en la solicitud del plan, con la estimación de
su ola recalculada: en `../../requerimientos/RF-CAT.md`, la 2, la 8, la 9 y el
precio por talla en la ola 0, y la 7 en la ola 1; en
`../../requerimientos/RF-REP.md`, la 10 en la ola 1. Lo que no quede escrito sale
de esta función.

El primer costo completa las ventas de los últimos 30 días, también las hechas
con el costo apagado (partes 3 y 10). Hoy RF-REP-01 dice que esas quedan
incompletas: se cambia en la solicitud del plan, a la vista.

La parte 10 invita a la dueña a encender el costo si lo tiene apagado. Hoy RF-REG-02,
RF-REP-01 y RF-REP-06 dicen que lo apagado no aparece en ninguna pantalla; solo
RF-REP-09 deja mostrar el camino para encenderlo. Esa misma excepción se suma a
los tres en la solicitud del plan, y solo para la dueña: nadie más ve nada del
costo apagado.

La parte 11, el consejero, tampoco tiene requerimiento: la brújula lo pide en 7.2
y anota que falta escribirlo
(`../../brujula/21-decisiones-abiertas-cambios-reglas.md`, C14). Vale para todo el
sistema, no solo para Productos, así que se escribe en su propia solicitud, en la
ola 1, y se coordina con los topes de RF-CST-06. Hasta que exista, la parte 11 no
se construye, y sus criterios de «Terminado cuando» esperan con ella.

Las trece preguntas de la brújula (`../../brujula/20-como-usar-brujula-construir.md`):

1. **¿A qué ventaja suma?** A la 1, el historial comprobado. Cada venta guarda
   el producto y el costo que tenía ese día. Sin un producto bien creado, la
   historia del negocio nace incompleta.
2. **¿Ayuda a saber cuánto gana?** Sí, es su centro. Junto al precio dice en
   soles cuánto le deja («Le deja S/ 13.00 por cada uno»). Arriba de la lista
   dice cuánto le dejaron todos sus productos en 30 días, y si falta algún costo,
   lo dice y ofrece completarlo.
3. **¿Cuánto cuesta en el plan Básico?** Guardar textos y números de 500
   productos no tiene un costo por uso [HIPÓTESIS: menos de S/ 0.10 al mes por
   negocio; se mide en el piloto]. Las fotos sí ocupan espacio: cada una se
   achica a unos 100 KB antes de guardarse. El plan Básico guarda una foto por
   producto y hasta 500 fotos, unos 50 MB por negocio. El tope es un dato de
   cada plan, no del código (RNF-CFG-01).
4. **¿Se entiende sin nadie que explique?** Solo el nombre y el precio son
   obligatorios. Se comprueba con 5 personas sin contexto técnico: al menos 4
   crean un producto, cargan una hoja y dicen cuánto les deja un producto, sin
   ayuda.
5. **¿Qué le enseña, cuando puede actuar?** Un solo consejo a la vez, con sus
   cifras en soles: que lo que más vende no siempre es lo que más le deja, que
   vender no es ganar y cuánto le cuesta una rebaja (parte 11). Los consejos de
   lo que se acaba y de lo que no se vende llegan con «Lo que tiene».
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
    de fábrica, y la dueña cambia sus categorías, colores y tallas en «Sus
    listas». También son datos los 30 días de la cuenta, cuántos costos se piden
    a la vez, el porcentaje de la rebaja del ejemplo y desde cuándo un producto
    le deja poco (menos del 10 %, con un precio que le deje el 20 %).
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
       estaban marcadas «costo por completar», y las de los últimos 30 días
       hechas con el costo apagado. Las más antiguas quedan incompletas. Cada
       venta guarda que su costo se anotó después. Un segundo costo ya no las
       cambia.

     En los tres queda quién lo cambió, cuándo y por qué.
4. **Tallas y colores** (RF-CAT-01), si el negocio los usa. Se tocan las tallas
   y los colores, y las combinaciones salen solas: S, M y L en negro y blanco
   son 6. Una talla puede tener su propio precio. Las tallas salen en el orden
   en que se usan, y nunca hay dos veces la misma combinación. Puede escribir
   una talla o un color que no esté en la lista («3XL», «lila»), y quedan
   guardados para el siguiente producto (parte 9). Cada combinación puede llevar su código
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
   - **Sin internet** se busca y se crea con nombre, precio y código. Cambiar
     precios, cargar una hoja y cambiar, juntar o dejar de usar algo de sus
     listas esperan a que vuelva la señal, y la pantalla lo dice.
   - Si dos teléfonos sin señal crean el mismo código, al subir entran los dos y
     el segundo queda por resolver: se le pide elegir cuál se queda con el
     código. Si los dos crean «Carteras», queda una sola.
6. **Cargar desde una hoja de cálculo** (RF-CAT-03). La plantilla trae solo las
   columnas que el negocio usa.
   - Una fila es una combinación: la talla, el color, el precio y el código de
     fábrica van en su fila. Las filas con el mismo nombre son un solo producto.
   - Lo que ya tiene se reconoce primero por su código y después por su nombre.
     Si es algo que dejó de vender, se pregunta si lo vuelve a vender.
   - Si la hoja trae tallas o colores y el negocio no los usa, ofrece
     encenderlos.
   - «s» y «S», o «negro» y «Negra», son lo mismo: no crean otra combinación.
   - Una categoría, un color o una talla que no está en sus listas se crea, y la
     revisión lo dice antes de guardar («Categoría nueva: Gorras»). Nunca se
     pierde callada. Si lo que trae es otro nombre de algo que ya tiene («Polo»),
     va en lo que ya tiene (Polos), y también lo dice.
   - Si la hoja trae otra categoría para un producto que ya tiene, el producto
     pasa a esa, y la revisión lo dice. Si la columna viene vacía, no cambia. Si
     sus filas traen dos categorías distintas, queda en la primera, y lo dice.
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
   tallas con precio propio. El precio nuevo se redondea hacia arriba a los 10
   céntimos, que es un dato.
   - **Cada cambio de precios queda en su historial** (falta su requerimiento; se
     escribe en la solicitud del plan). Dice quién lo hizo, cuándo, a qué
     productos y de cuánto a cuánto. Desde ahí la dueña vuelve a los precios de
     antes cuando quiera, también días después y aunque ya haya vendido con el
     precio nuevo: lo vendido conserva el precio con que se cobró (RF-VEN-08).
   - Volver atrás es otro cambio, que también queda en el historial: nada se
     borra. Si después otra persona cambió el precio de alguno, ese no lo pisa:
     lo muestra y ella decide.
   - Ver el historial y volver atrás es de quien puede cambiar precios.
8. **Dejar de vender un producto.** Sale de la venta y sigue en el historial.
   Se puede volver a vender cuando quiera. Nada se borra.
9. **Sus listas: categorías, colores y tallas propias.** Cada negocio nace con las
   de su rubro y las hace suyas.
   - **Se crean al usarlas.** Escribe «Carteras» en «Otra categoría» al crear un
     producto, o la trae en su hoja, y queda en su lista. No hay un paso aparte.
     Si deja el producto a medias, no se crea nada.
   - **No se repiten por escribirlas distinto.** «Negra» es Negro, «Polo» es Polos
     y «xxl» es 2XL. En las categorías el género sí cuenta: Gorros y Gorras son
     dos. Lo que dejó de usar vuelve solo si lo escribe otra vez, y la revisión
     de la hoja lo dice («Vuelve a usar Polos»).
   - **«Sus listas» es opcional.** Se llega por un enlace en Productos. Muestra las
     tallas y los colores solo a quien los usa. Ahí se cambia un nombre, el lugar
     en que sale y el tono de un color, se junta una repetida con otra, se deja de
     usar y se vuelve a usar. Todo tiene su «Deshacer» y nada se borra.
   - **Cambiar un nombre lo corrige en todos sus productos.** Cada producto apunta
     a su categoría, y cada combinación a su color y a su talla, por su id, no por
     la palabra. Por eso «Rosado» pasa a «Palo rosa» en todos a la vez. Un
     comprobante ya emitido conserva el nombre que llevaba.
   - **El nombre de antes se sigue reconociendo.** Al cambiar un nombre o juntar
     dos, el viejo queda como otro nombre de la que sigue, para que la próxima
     hoja no lo cree de nuevo. Un nombre es de un solo valor, y se puede quitar.
   - **«Deshacer» dura lo que dura el aviso.** Si en ese rato otra persona cambió
     lo mismo, no deshace y lo dice. Juntar no se separa después: por eso, antes
     de juntar, dice cuántos productos pasan.
   - **Dejar de usar** solo deja de ofrecerla. Los productos que la tienen la
     conservan, y editarlos no la vuelve a encender.
   - **Juntar dos que chocan no se puede todavía.** Si un producto tiene los dos
     colores en la misma talla, hay que elegir uno de sus dos códigos y precios, y
     sumar sus cantidades: va con «Lo que tiene». Lo mismo con dos tallas en el
     mismo color. La pantalla no junta nada, dice qué productos son y qué hacer:
     quitar ahí el que está de más, o dejarlos así si son distintos.
   - Lo que solo describe, como la tela o la temporada, queda fuera.
   - Las crea quien puede crear productos. Cambiar un nombre, juntar y dejar de
     usar es de quien puede cambiar el catálogo: la dueña y el encargado. Esa
     fila se suma a la tabla de RF-NEG-05 en la solicitud del plan.
10. **Lo que va ganando**, si el negocio lleva costo y la persona tiene el permiso
    «Ver costo y ganancia». La cuenta de cada prenda es la de RF-REP-01, y la
    cifra se dice como en RF-REP-06 y RF-REP-09. Arriba de la lista, una
    tarjeta con una sola cifra: «Sus productos le dejaron en 30 días S/ 3,778.00»,
    y «Sin restar alquiler ni otros gastos».
    - Suma todos los productos, también los que ya no vende: lo cobrado, con su
      descuento, menos el costo que tenía cada venta. Una devolución resta el día
      en que se devuelve. Cambiar hoy un precio o un costo no cambia la cifra,
      salvo que corrija uno mal anotado.
    - Son los últimos 30 días con hoy, en la hora del negocio. La dueña ve todo el
      negocio; el encargado, su sede. Mientras se cuenta la caja se esconde a
      quien se esconde la ganancia del día (RF-REP-06).
    - «Cómo sale la cuenta» abre las tres cifras: vendió, le costó, le dejó.
    - Si a algo de lo vendido le falta el costo, dice «Cifra incompleta» y cuántos
      productos son, y ofrece completarlos ahí, hasta cinco a la vez. Cuenta
      productos y no prendas, porque el costo se anota una vez por producto. El
      botón sale solo a quien puede cambiar un costo: el contador ve la cifra.
    - Si cuenta ventas de antes con un costo anotado después, lo dice: «Con el costo
      que anotó hoy. En 5 productos, también cuenta lo que vendió antes de
      anotarlo».
    - Una pérdida se dice en palabras («En sus productos perdió en 30 días S/
      20.00»), en el color del texto.
    - Sin ventas, explica qué verá ahí. Con el costo apagado invita a empezar con
      sus 5 más vendidos, y al guardar el primer costo lo enciende. Esa invitación
      la ve solo la dueña, que es quien enciende y apaga (RF-REG-02).
    - Se esconde al buscar o filtrar, para que en el celular los resultados no
      queden abajo.
    - En el celular, la tarjeta y el consejo se muestran plegados, para que la
      lista empiece antes. La cifra conserva toda su salvedad («Sin restar
      alquiler ni otros gastos», «Cifra incompleta»), y un consejo urgente, su
      palabra y su botón. Se pliega lo que enseña: «Cómo sale la cuenta», la
      explicación del consejo y sus otros botones. «Ver la cuenta y el consejo»,
      o tocar la tarjeta, lo abre sin mover la pantalla.
    - La lista se puede ordenar por «Lo que más le dejó en 30 días».

    No reemplaza la ganancia del día ni la del mes de los reportes: usa la misma
    ganancia por prenda (RF-REP-01) en otro período. Nunca dice «ganó en el mes»,
    porque no resta los gastos.
11. **El consejero** (brújula, 7.2; falta su requerimiento). Una sola tarjeta por
    pantalla, con una regla simple y las cifras de la dueña en soles.
    - Primero lo que pide una decisión, y después las que enseñan. Los botones son
      la acción, «Ver otro consejo» y «No mostrar más esto», que se puede
      deshacer. Si quitó alguno, un enlace los vuelve a mostrar. Quitarlo vale
      para esa persona, no para todo el negocio.
    - **En Productos:** lo que más vende no siempre es lo que más le deja; de cada
      S/ 10 que vende, cuánto le queda; y con 10 % menos, cuántos tendría que
      vender para quedar igual. La plata parada en lo que no se vende ya está en
      la maqueta, y llega con «Lo que tiene».
    - **En la ficha de un producto:** si pierde o le deja poco, dice en qué
      talla, y un precio con que le deje el 20 %. Si está sano, «Lo vende a S/ 25.00, le cuesta S/ 12.00 y
      le deja S/ 13.00», y aparte, lo que le haría una rebaja.
    - **Uno al día.** El primero se queda todo el día; «Ver otro consejo» muestra
      los demás solo si la dueña lo pide. Lo urgente que aparece en el día, como
      un producto que empezó a perder, sale primero igual (brújula, 7.2).
    - Las cifras van dentro de una frase, no como la cifra grande de una tarjeta
      (EX-21), y cada consejo dice una sola cosa.
    - Los consejos con costo salen solo a quien tiene «Ver costo y ganancia».
    - Un consejo sale solo si tiene las cifras para decirlo. Nunca promete que
      ganará más, y nunca dice «utilidad» ni «margen».
    - En un producto, quitar lo urgente («Pierde S/ 5.00») vale solo para ese
      producto: en otro puede ser una pérdida que la dueña no vio.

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
- RF-REP-01: la cuenta de cada prenda en la tarjeta de Productos. Que cada venta
  guarde su costo es de la venta.
- RF-REP-06 y RF-REP-09 no se cumplen aquí: la ganancia del día y la del mes son
  de los reportes. La tarjeta sigue su forma de decir la cifra (una sola,
  incompleta si falta un costo, la pérdida en palabras y quién la ve), y su
  prueba nombra su propio código, para que nadie dé esas dos por hechas.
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
  cuánto vendió y cuánto gastó, y ve cuánto le quedó hoy y en el mes. Dice «le
  quedó», nunca «ganancia», porque ahí no hay costo. Sus consejos son cuatro: lo
  que le quedó no es todo suyo, en qué se le va más, su mejor día (con 3 días o
  más) y pasar a productos. Puede pasar a tener productos cuando quiera, sin
  perder lo anotado. Anotar un gasto ya está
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
- Sin internet se crea un polo con nombre, precio y código, y se vende. Cambiar
  un precio sin señal no se puede, y la pantalla lo dice. Dos teléfonos sin
  señal que crean el mismo código dejan dos productos, y el segundo pide
  resolverse al subir.
- La dueña sube 50 % a los polos en vez de 5 % y vende 3. Dos días después
  vuelve a los precios de antes desde el historial: los polos quedan al precio
  viejo, los 3 vendidos conservan el que se cobró y el historial muestra los dos
  cambios. Si el encargado cambió después uno de esos polos, ese no se pisa.
- En el plan Básico, la foto 501 no se guarda, y la pantalla dice por qué y qué
  puede hacer. Cada foto guardada pesa unos 100 KB.
- El encargado no ve el costo ni lo que le deja cada producto hasta que la
  dueña lo permite.
- El consejo de Productos es el mismo todo el día, salvo que aparezca algo
  urgente.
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
- Con el costo apagado, ninguna pantalla nombra el costo ni la ganancia, salvo la
  invitación a encenderlo. Quien no tiene permiso no recibe ni las cifras ni la
  invitación.
- Escribir «Carteras» en «Otra categoría» y crear el producto deja la categoría en
  la lista. Escribir «polo» lo deja en Polos, sin otra categoría. Dos personas que
  crean «Carteras» a la vez dejan una sola. Salir sin crear el producto no deja
  ninguna. «Gorros» y «Gorras» son dos.
- Quien vende puede crear «Carteras» al crear un producto, y no puede cambiarle el
  nombre, juntarla ni dejar de usarla.
- Una hoja con las categorías «Mochilas» y «polo», y los colores «negra», «Lila» y
  «lilas» avisa una categoría nueva y un color nuevo, y crea solo esos dos.
- Cambiar «Rosado» por «Palo rosa» se ve en todos sus productos. La siguiente hoja
  que diga «rosado» va en Palo rosa y no crea otro color. «Deshacer» lo deja todo
  como estaba.
- Juntar Azul con Verde, si un producto tiene los dos en la S, no cambia nada y
  nombra ese producto. Si ninguno los tiene juntos, deja uno solo. Si mientras los
  junta otra persona crea un polo azul, ese polo queda en Verde.
- Una hoja que trae otra categoría para un producto lo pasa a esa y lo dice. Con
  la columna vacía, no cambia.
- Dejar de usar Polos no toca los productos que la tienen, y editar uno no la
  vuelve a encender.
- Con 34 polos a S/ 25.00 que cuestan S/ 12.00 y 14 jeans a S/ 79.00 que cuestan
  S/ 40.00, vendidos en 30 días, dice que le dejaron S/ 988.00: vendió
  S/ 1,956.00 y le costó S/ 968.00. Dejar de vender el jean o subirle hoy el
  precio no cambia esa cifra.
- Si vendió además 5 gorros sin costo, dice que la cifra está incompleta y que
  falta 1 producto, aunque el gorro ya no se venda.
- Con el costo apagado vendió 10 polos a S/ 25.00 hace 20 días y 4 hace 40. Al
  anotar S/ 12.00, dice que le dejaron S/ 130.00, con el costo que anotó hoy. Los
  4 de hace 40 días siguen incompletos. Si mañana el costo sube a S/ 14.00, esos
  S/ 130.00 no cambian.
- Una prenda vendida hace 40 días y devuelta ayer resta en los 30 días. Un polo de
  S/ 35.00 con 10 % de descuento y costo S/ 15.00 suma S/ 16.50.
- Si lo vendido costó S/ 20.00 más de lo cobrado, dice que perdió S/ 20.00, en el
  color del texto. Sin ventas, explica qué verá ahí y no muestra un cero.
- El encargado con permiso ve la cifra de su sede. El contador la ve, y no ve
  ningún botón para anotar costos. Con el costo apagado, solo la dueña ve la
  invitación.
- Con 10 % menos, ese polo le dejaría S/ 10.50, y el consejo dice que para quedar
  igual tendría que vender 43 en vez de 34.
- Un consejo que quitó no vuelve a salir hasta que lo pide. Nunca hay dos a la vez
  en una pantalla. Quitar «Pierde S/ 5.00» en un producto no lo quita en otro. Si
  aparece algo urgente que no estaba, sale primero.
- Dos personas editan el mismo producto a la vez: la segunda ve que otra
  persona lo cambió y decide. Nada se pierde en silencio.
- Dos negocios de prueba no ven los productos del otro.
- Cada caso de los requerimientos que esta parte cubre (vea «Lo que cumple»)
  tiene su prueba, que corrió y pasó.

## Dudas

Ninguna.

## Aclaraciones

- ¿Los rubros que no son ropa entran antes de la ola 4? No: ropa y calzado
  primero, con los rubros como dato para sumar los demás sin rehacer nada.
  (FA, 2026-12-11)
- ¿Cargar con una foto entra en la ola 1? No: después de la ola 1.
  (FA, 2026-12-11)
- ¿La dueña puede agregar sus propios colores? Sí, además de los de la lista.
  (FA, 2026-12-11)
- ¿También sus propias categorías, y una pantalla «Sus listas»? Sí, agréguela.
  (FA, 2026-12-11)
- ¿Qué le faltaba a la primera maqueta? Las tarjetas o frases que enseñan, y saber
  cuánto va ganando. En qué pantallas salen y cómo lo dicen es propuesta de las
  partes 10 y 11. (FA, 2026-12-11)
- ¿El primer costo completa también las ventas hechas antes de encender el costo?
  Sí, las de los últimos 30 días, y la pantalla lo dice. (FA, 2026-12-12)
- ¿Se puede invitar a encender el costo a quien lo tiene apagado? Sí, solo a la
  dueña. (FA, 2026-12-12)
- ¿Cuántas fotos guarda el plan Básico? Una por producto, achicada a unos 100
  KB, y hasta 500. El tope es un dato del plan. (FA, 2026-12-12)
- ¿Hasta cuándo se puede deshacer un cambio de precios si ya se vendió con el
  nuevo? Siempre, desde un historial de cambios de precio. Lo vendido conserva
  el precio cobrado. (FA, 2026-12-12)
- ¿El encargado de sede ve el costo? Solo si la dueña lo enciende. (FA,
  2026-12-12)
- ¿Qué se puede hacer sin internet? Buscar y crear con nombre, precio y código.
  Lo demás espera la señal. (FA, 2026-12-12)
- ¿Cada cuánto cambia el consejo? Uno al día, salvo lo urgente; los demás, si la
  dueña los pide. (FA, 2026-12-12)
