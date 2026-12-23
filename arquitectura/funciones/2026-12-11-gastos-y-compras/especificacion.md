# Gastos y compras

Autor: FE
Fecha: 2026-12-11
Cumple: RF-CAJ-08, RF-CAJ-09, RF-CAJ-10, RF-CON-01, RF-NEG-05, RNF-POR-03, RNF-INT-01, RNF-DIS-02, RNF-INT-03, RNF-PRI-01, RNF-CFG-01, EX-12, EX-13, EX-14, EX-29
Aprobó: FE, 2026-12-11

## Para qué

Para que la dueña deje de anotar en el cuaderno lo que paga para su negocio.
Son tres cosas:

- **lo que compra para vender**, que es mercadería;
- **lo que gasta para atender**, como la luz o las bolsas;
- **lo que paga cada mes**, como el alquiler, que el sistema le recuerda.

Con eso sabe cuánto le queda de lo que vende. Es la primera pantalla de trabajo
de la web (`../2026-12-11-la-web-arranca/especificacion.md`) y sale primero ahí
(RNF-POR-03, cambio del 11-dic-2026).

La guía es la pantalla «Gastos y compras» de la maqueta del Básico sin RUC
(https://claude.ai/artifact/NHjbSFvSf84rQR4mbxE8RC#gastos): cómo se ve, qué
dice y cómo se comporta. Donde la maqueta y un requerimiento no dicen lo mismo,
esta especificación lo señala y propone el cambio a la vista.

Esta primera entrega es el Básico de fábrica: la caja, el stock y el costo
están apagados (RF-REG-02). Lo que la caja hace con un gasto se describe abajo,
pero lo construye la función de la caja.

## Quién lo usa

- **La dueña:** anota sus compras y sus gastos, los revisa por período, anula
  lo que se anotó por error y maneja lo que se repite cada mes.
- **El encargado:** hace lo mismo que la dueña.
- **Su ayudante (vendedor o cajero):** anota un gasto, por ejemplo el mototaxi
  que trajo la mercadería, y ve solo lo que él anotó. No anota compras, no
  anula y no ve lo que se repite (RF-NEG-05).
- **El contador:** solo lee.

## Lo que hace

Ejemplo: la tienda de ropa de Mery paga el martes S/ 650 por Yape a
su proveedor de blusas y S/ 6 de pasaje en efectivo.

El diseño lo eligió FE en el prototipo navegable de `prototipos/gastos/`
(https://claude.ai/artifact/Sdbec7hvb66yH9DLwkSBwS): dos acciones sobre una
sola lista, un formulario con dos pestañas y todo a la vista, y textos en
registro formal, siempre de usted y sin jerga.

1. **Dos acciones, una sola pantalla.** Gastos y compras van juntos. Arriba,
   dos botones, cada uno con la línea que explica la diferencia (brújula, C3):
   - «Registrar gasto», el único ámbar (EX-10): «Pagos para que su tienda
     funcione: alquiler, luz, agua, bolsas, pasajes, sueldos.»;
   - «Registrar compra», secundario: «Ropa, calzado y accesorios que compra
     para vender. Se consideran costo recién cuando los vende.» El ayudante no
     lo ve.
2. **El formulario, con «Gasto» y «Compra» arriba y todo a la vista.** En
   lugar del título, un selector de dos opciones a todo el ancho, «Gasto» y
   «Compra», cada una con su ícono, relleno en tinta en la elegida como «Medio
   de pago»: mezclar las dos listas de categorías confunde. Cada botón abre su
   opción, y cambiar de opción conserva lo escrito. Debajo, la línea que
   explica el tipo elegido. Nada va plegado. Pide, en
   este orden:
   - **«Categoría»:** las de la opción elegida, como cuadros grandes con su
     ícono, y al final, para la dueña, «Añadir categoría» (ver el punto 9). Al tocar una, el cursor va al monto.
   - **Con «Otros» u «Otros productos», el cursor va directo a escribir.** La
     dueña y el encargado ven «Nombre de la nueva categoría (opcional)», con
     «Guardarla para los próximos pagos» marcada (ver el punto 9). El ayudante
     ve «Especifique cuál (opcional)». Lo escrito se ve en la lista y en la
     ficha.
   - **«Monto»:** perdona el formato, «35», «35.50», «S/ 35.50», «35,50» o
     «1,234.50» (EX-13), y guarda el importe exacto, en la moneda del negocio
     (RNF-INT-03).
   - **«Medio de pago»:** sus medios de cobro prendidos, en su orden
     (RF-CAJ-01). De fábrica, el primero cuyo dinero cae en la caja: el
     efectivo.
   - **«Fecha de pago»:** de fábrica, hoy. No acepta un día que todavía no
     llega. La hora no se pregunta: un pago de otro día cuenta solo por su día.
   - **«Proveedor (opcional)»:** sugiere los nombres que ya escribió.
   - **«Nota (opcional)»:** por ejemplo, «recibo de noviembre».
   - **«Pago mensual: recordármelo el día 11 de cada mes»**, solo en un gasto y
     solo para la dueña y el encargado (ver «Los pagos mensuales»).
   - **«Guardar»**, abajo, siempre a la vista.
   Un gasto común son tres toques y el monto: «Registrar gasto», «Pasajes»,
   el monto y «Guardar» (EX-09).
3. **Un error a la vez.** Se revisan en orden, junto a su campo, y cada uno se
   borra al corregirlo:
   - monto: «Ingrese el monto, por ejemplo 35 o 35.50.»;
   - categoría: «Seleccione una categoría.»;
   - fecha: «Seleccione la fecha de pago.» o «La fecha de pago no puede ser
     posterior a hoy.»;
   - medio: «Seleccione el medio de pago.»
4. **Se guarda una sola vez, y el consejero dice qué cambió** (brújula, 7.1).
   Dos toques seguidos en «Guardar», o el mismo pago enviado dos veces, dejan
   un solo pago (RNF-DIS-02). Al guardar, vuelve a la lista, y arriba, en una
   tarjeta que se cierra:
   - un gasto, para quien puede ver la ganancia: «Gasto registrado: Luz y
     agua, S/ 85.00», con «Ventas del mes», «Gastos del mes» y «Le queda en el mes», y
     debajo «Este cálculo aún no descuenta el costo de la mercadería vendida.
     Para conocer su ganancia, registre el costo de sus productos.»;
   - una compra: «Compra registrada: Ropa, S/ 650.00», y «Las compras no
     reducen lo que le queda del mes: se consideran costo cuando se vende la
     mercadería. Compras del mes: S/ X.»;
   - el ayudante ve solo «Gasto registrado: …», sin cifras del mes
     (RF-NEG-05).
   La lista se abre en el período donde cae el pago, y su fila se marca un
   momento.
5. **La lista.** Título «Gastos y compras» y la bajada «Los pagos de su
   negocio».
   - **El período:** «Hoy», «Semana», «Mes», «Todo» y «Fechas». De fábrica,
     Mes. La semana empieza el lunes y el mes el día 1, en el día del negocio.
     Con «Fechas» se eligen «Desde» y «Hasta», con los errores de la maqueta.
   - **Tres cifras de lo vigente del período:**
     - «Total pagado este mes», con la nota «12 pagos, sin contar 1 anulado.»;
     - «Compras», con «5 compras.»;
     - «Gastos», con «7 gastos.»
     - Sin nada, la cifra es «—», nunca un cero.
   - **Una tabla (EX-29)** con lo del período, del más nuevo al más viejo,
     también lo anulado. Arriba, el título de la sección («Pagos de este mes»,
     «Todas sus compras») y las píldoras «Todos», «Compras» y «Gastos». Sus
     columnas:
     - «Concepto»: el mosaico del tipo, la categoría y debajo la nota o lo
       especificado en «Otros»;
     - «Fecha»: «Hoy», «Ayer» o el día, con la hora debajo;
     - «Proveedor»;
     - «Medio de pago»;
     - «Monto».
   - **Lo anulado** queda en la tabla, apagado, con la insignia roja
     «Anulado».
   - **Páginas de 50 filas:** «1 a 50 de 55 pagos», con «Anterior» y
     «Siguiente». Sin fila de total: el total lo dicen las cifras.
   - **Tocar una fila** abre su ficha.
   - **El ayudante ve solo lo que él anotó**, en la tabla y en las cifras.
   - **Si la tabla no cabe**, la primera columna y el monto quedan fijos y lo
     demás corre de lado.
6. **Lo vacío enseña** (EX-14).
   - Sin ningún pago, la tarjeta dice:
     - título: «Aún no hay pagos registrados»;
     - texto: «Registre aquí los pagos de su negocio: servicios, alquiler,
       insumos y la mercadería que compra para vender. Así sabrá cuánto le
       queda de lo que vende.»;
     - los dos botones de arriba.
   - Sin nada en el período, dice «No hay pagos registrados hoy» y cómo
     registrarlos.
7. **La ficha de un pago.**
   - El título es lo que fue, o la categoría. La bajada es «Compra de
     mercadería» o «Gasto del negocio».
   - Muestra el monto grande, la fecha con su hora, la categoría, el
     proveedor, el medio de pago y quién lo registró.
   - No se edita.
   - Si la dirección no lleva a ningún pago: «No encontramos este registro».
8. **Anular.**
   - Anulan solo la dueña y el encargado, como lo demás que se anula
     (RF-NEG-05). Para ellos, un pago vigente lleva «Anular compra» o «Anular
     gasto». El ayudante no ve el botón.
   - La ventana dice «El pago dejará de contar en sus cuentas. No se elimina:
     queda guardado como anulado, con su motivo.» y pide «Motivo de la
     anulación», con el error «Indique el motivo.».
   - Al anular, el pago queda con la fecha, el motivo y quién lo anuló, y la
     ficha lo dice: «Anulado. Este pago ya no cuenta en sus cuentas.»
   - No se deshace. Si fue un error, se registra de nuevo, y los dos quedan
     (RF-CAJ-08).
   - Anular dos veces el mismo pago, desde dos pestañas o dos personas, deja
     una sola anulación.
9. **Las categorías son datos, y el negocio añade las suyas** (RF-CAJ-08,
   RNF-CFG-01). Se empieza por el rubro ropa y calzado, el primero (brújula,
   sección 1; `07-primer-alcance.md`).
   - Cada tipo tiene las suyas, de la plantilla del rubro y del país:
     - de gasto, las de fábrica de RF-CAJ-08: Alquiler, Luz y agua, Internet y
       teléfono, Pasajes, Bolsas y empaques, Sueldos y Otros;
     - de compra, propuestas: Ropa, Calzado, Accesorios y Otros productos.
   - **Una categoría nueva se crea de dos formas.** Con el cuadro «Añadir
     categoría», que abre «Nueva categoría de gasto» o «de compra» con el
     cursor adentro, y «Añadir» y «Cancelar»: la nueva queda creada y elegida,
     y el cursor pasa al monto; un nombre vacío dice «Escriba el nombre de la
     categoría.». O con «Otros»: al tocarlo, el
     cursor va a «Nombre de la nueva categoría (opcional)». Si escribe un
     nombre y deja marcada «Guardarla para los próximos pagos», al guardar el
     pago la categoría queda creada y sale en los pagos siguientes, antes de
     «Otros», sin tocar el programa. Si desmarca la casilla, el pago queda en
     «Otros» con lo escrito. Un nombre que ya existe, sin contar mayúsculas,
     tildes ni espacios, no se crea: «Ya existe la categoría «Pasajes».
     Selecciónela arriba.» Crea categorías solo la dueña, como dice RF-CAJ-08;
     el encargado y el ayudante especifican cuál.
   - Una categoría desactivada no se ofrece, pero los pagos que la usaron la
     siguen nombrando.
10. **El asiento de cada pago** (RF-CON-01). Cada pago guarda su asiento
   contable básico al mismo tiempo, aunque la dueña no lo vea:
   - un gasto suma a su gasto y sale del medio con que se pagó;
   - una compra suma a la mercadería y sale del medio con que se pagó.
   - El asiento cuadra al céntimo. Las cuentas que usa son datos del país, no
     del programa.
   - El pago y su asiento se guardan juntos o no se guarda nada (RNF-INT-01).
   - Anular un pago deja su asiento inverso, enlazado al primero. Ningún
     asiento se edita ni se borra.
11. **Sin internet, lo dice.** En esta primera entrega, la web pide conexión
    para guardar y para anular. Sin internet, el formulario lo dice y guarda
    lo escrito hasta que vuelva la red: no se pierde nada (EX-12). Anotar sin
    conexión llega con la sincronización de la web, como dice RF-CAJ-08 desde
    el 11-dic-2026.
12. **A quién se le pagó es un dato personal** cuando es una persona
   (RNF-PRI-01). Se guarda aparte del pago, para poder borrarlo sin tocar el
   pago.
13. **Lo que leen los demás.** Una compra es plata que sale, pero no es un
    gasto: la mercadería se vuelve costo cuando se vende (RF-CAJ-10). Lo que
    esta función guarda tiene que alcanzar para que las otras funciones
    cuenten bien:
    - el resumen del día resta las compras y los gastos de su medio
      (RF-REP-07);
    - la ganancia del mes resta solo los gastos (RF-REP-09);
    - los reportes muestran las compras en su propia pestaña.
    Lo anulado no cuenta en ninguna.

### Los pagos mensuales (RF-CAJ-09)

La maqueta publicada todavía no lo muestra. Se arma con sus mismas piezas, en
la misma pantalla, sin una fila nueva en el menú (EX-22).

Ejemplo: el alquiler de S/ 600 que la dueña paga el día 5 de cada mes por Yape.

1. **Registrarlo una vez.** Al registrar un gasto, la casilla «Pago mensual:
   recordármelo el día 5 de cada mes» lo deja guardado para el mismo día de
   cada mes, con su categoría, su monto, su medio y su nota. Solo los gastos se repiten; las compras no.
   La dueña ve, cambia y quita sus pagos mensuales desde «Pagos mensuales»,
   en la misma pantalla.
   - Cambiar el monto, el día o el medio rige desde el siguiente
     recordatorio. Los gastos ya anotados no cambian.
   - Quitarlo deja de recordarlo. No se borra, y lo que ya se anotó con él
     queda.
2. **El recordatorio.** El día de pago, arriba de la lista aparece la tarjeta
   «Pagos pendientes», con «Alquiler del local, S/ 600.00» y «Vence hoy. Medio
   de pago habitual: Yape.», y tres acciones:
   - **«Registrar pago»:** con un toque queda anotado el gasto con esos datos y
     la fecha de hoy (EX-15);
   - **«Registrar otro monto»:** abre el formulario con todo puesto para cambiar
     el monto o la fecha. Si pagó S/ 650, queda anotado S/ 650 y el mes
     siguiente recuerda otra vez S/ 600;
   - **«Omitir este mes»:** lo descarta para ese mes, sin anotar nada.
3. **Nunca se anota solo.** Un gasto cuenta recién cuando alguien lo confirma,
   porque puede no haberse pagado.
   - Mientras no se confirme ni se descarte, el recordatorio sigue a la vista,
     también los días siguientes.
   - Si se juntan dos meses, salen los dos, cada uno con su mes.
4. **Cada recordatorio es de su mes.** Confirmar el 2 de enero el alquiler de
   diciembre no da por pagado el de enero. Si el día es 31 y el mes tiene 30,
   lo recuerda el último día del mes.
5. **Dos personas a la vez.** Si la dueña y el encargado tocan «Registrar
   pago»
   sobre el mismo recordatorio, queda un solo gasto (RNF-DIS-02).
6. **Quién lo ve.** La dueña y el encargado ven los recordatorios, los
   confirman y manejan lo que se repite. El ayudante no los ve.

### Con la caja, cuando exista

Lo construye la función de la caja, y esta especificación fija qué espera
(RF-CAJ-03, RF-CAJ-08):

- Con la caja prendida y abierta, un pago de hoy con un medio que cae en la
  caja ofrece la casilla «Lo pagué con dinero de la caja (en la caja debe haber
  S/ X)», marcada.
- Marcada, el pago sale de esa caja: lo esperado baja, no deja pagar más de lo
  que hay y el aviso termina en «: se restó de la caja».
- Anular un pago de la caja abierta lo devuelve a lo esperado.
- Un pago que salió de una caja ya cerrada no se anula: se pide anotar una
  entrada en la caja de hoy.
- Con la caja cerrada o apagada, el pago queda sin caja.

### Con el stock o el costo, cuando existan

Con los dos apagados, de fábrica, una compra queda anotada con su monto, su
categoría, a quién y qué fue, y nada más cambia (RF-CAJ-10). Las líneas por
prenda, el total del lote repartido, sumar al stock y fijar el costo vigente se
piden solo con el stock o el costo encendidos, y llegan con la función de
Productos. Esta especificación propone ese cambio en RF-CAJ-10.

## Lo que cumple

- **RF-CAJ-08**, anotar un gasto: categoría, medio, día, nota, anular con
  motivo y categorías como datos.
- **RF-CAJ-09**, los gastos que se repiten cada mes, con su recordatorio que se
  confirma con un toque.
- **RF-NEG-05**, quién anota gastos y compras, y quién anula.
- **RF-CON-01** y **RNF-INT-01**, el asiento básico de cada pago y de su
  anulación, guardado junto con el pago o nada.
- **RF-CAJ-10**, anotar una compra con el stock y el costo apagados. El cambio
  propuesto en `../../requerimientos/RF-CAJ.md`: sin stock ni costo, una
  compra no lleva líneas por prenda.
- **RNF-POR-03**, con el cambio del 11-dic-2026: en la ola 1, la web va
  primero.
- **RNF-DIS-02**, guardar y anular dos veces da lo mismo que una vez.
- **RNF-INT-03**, el importe exacto y con su moneda.
- **RNF-PRI-01**, el nombre de a quién se le pagó va aparte.
- **RNF-CFG-01**, las categorías y lo de fábrica son datos.
- **EX-12**, **EX-13**, **EX-14** y **EX-29**: lo escrito no se pierde, el
  formato se perdona, lo vacío enseña y la lista es una tabla.

Necesita:

- **La web** (`2026-12-11-la-web-arranca`).
- **Los medios de cobro** (`2026-12-11-medios-de-cobro`), que se especifican
  en otra sesión. «Medio de pago» ofrece los que estén prendidos en el negocio.

## Fuera de alcance

- **Lo que se repite cada semana, cada quince días o cada año.** Aquí, solo
  cada mes. Otras frecuencias se agregan como dato después.
- **Avisar lo que se repite fuera de la pantalla** (un mensaje o un aviso en
  el celular). Aquí se ve al abrir Gastos y compras.
- **La caja**, su casilla y la cuenta de la caja. Lo hace la función de la caja,
  con lo que dice «Con la caja, cuando exista».
- **Las compras con líneas por prenda**, el stock y el costo. Llegan con
  Productos.
- **Cambiar de nombre, desactivar u ordenar categorías.** Va con el panel de
  reglas, en Ajustes. Aquí solo se añaden.
- **La pestaña «Compras» de Reportes**, el resumen del día, la ganancia del mes
  y exportar. Leen lo que guarda esta función, cada uno en la suya.
- **Anotar sin conexión.** Llega con la sincronización de la web.
- **La contabilidad completa**: el plan de cuentas entero, los reportes
  contables y el cierre. Aquí solo el asiento básico de un pago.
- **La app del teléfono.** Va después (RNF-POR-03).

## Terminado cuando

- En la web, la dueña registra la compra de S/ 650 en Ropa por Yape y el gasto
  de S/ 6 en Pasajes, en efectivo. Los ve en la lista del mes con las tres cifras, abre cada ficha,
  anula uno con su motivo y deja de contar en las cifras.
- Un ayudante registra un gasto, no puede registrar una compra ni anular, y ve
  solo lo que él anotó.
- El alquiler de S/ 600 del día 5 aparece el 5, se confirma con un toque y
  queda anotado. Si se cambia a S/ 650 al confirmarlo, el mes siguiente
  recuerda S/ 600. Sin confirmar, no cuenta y sigue a la vista. El del 31
  aparece el 30 en un mes de 30 días.
- Dos toques en «Guardar» y dos anulaciones a la vez dejan un solo pago y una
  sola anulación.
- La dueña añade «Ropa de niños» con «Añadir categoría», y crea «Publicidad»
  desde «Otros»; las dos salen en los pagos siguientes, y una con el nombre de
  otra no se crea.
- Cada pago y cada anulación tienen su asiento, el debe y el haber de cada día
  cuadran al céntimo, y una prueba que corta el guardado a la mitad no deja
  nada.
- Sin internet, «Guardar» dice que falta la conexión y lo escrito sigue ahí
  cuando vuelve.
- A 375 px y en la computadora, en claro y en oscuro, la pantalla se ve como el
  prototipo elegido (A, con todo a la vista), con las piezas de la maqueta.
- Cada caso de RF-CAJ-08 y RF-CAJ-10 que esta función cubre tiene su prueba,
  que corrió y pasó. Los de la caja, el stock y el costo quedan nombrados para
  sus funciones.

## Dudas

Ninguna: las resolvió la aclaración del 11-dic-2026.

## Aclaraciones

- ¿La primera entrega en la web anota sin conexión? No: pide conexión, lo dice
  y guarda lo escrito hasta que vuelva la red. Sin conexión llega con la
  sincronización de la web, y RF-CAJ-08 lo anota. (FE, 2026-12-11)
- ¿El asiento contable espera al módulo de contabilidad? No: esta función trae
  el asiento básico de un pago y de su anulación, guardado junto con el pago.
  (FE, 2026-12-11)
- ¿Para quién es? Para el negocio sin RUC, el informal, como dice
  `../2026-12-11-la-web-arranca/especificacion.md`. (FE, 2026-12-11)
- ¿Quién anula un pago? La dueña y el encargado, como lo demás que se anula. El
  ayudante anota gastos y ve solo lo que él anotó. (FE, 2026-12-11)
- ¿Los gastos que se repiten entran aquí, aunque la maqueta no los muestre?
  Sí, en esta función, con las piezas de la maqueta y en la misma pantalla.
  (FE, 2026-12-11)
- Lo que se repite: solo gastos, solo cada mes, se anota con la casilla «Se
  repite cada mes» del formulario, el recordatorio sale arriba de la lista con
  «Registrar pago», «Registrar otro monto» y «Omitir este mes», y el ayudante no lo ve.
  Lo decidió la sesión, siguiendo RF-CAJ-09 y el plan de la maqueta
  (`prototipos/basico/PLAN.md`). (FE, 2026-12-11)
- ¿Un botón general o dos? Dos acciones sobre una sola lista: «Registrar
  gasto» (ámbar) y «Registrar compra», cada una con su línea que explica la
  diferencia.
  Gastos y compras van juntos, en una sola pantalla. FE lo eligió en el
  prototipo (estructura A). (FE, 2026-12-11)
- ¿Cómo se anota? Con todo a la vista: las categorías como cuadros con ícono,
  y todos los campos abiertos, sin «Más datos». (FE, 2026-12-11)
- ¿Qué dice la pantalla al guardar un gasto? Lo que le queda del mes, con lo
  vendido y lo gastado (brújula, 7.1). (FE, 2026-12-11)
- (La reemplaza la aclaración de los textos formales, más abajo.) Los textos
  pasan a palabras de dueña: «¿Cuánto pagó?», «¿Cómo pagó?»,
  «¿Cuándo pagó?», «Nota», «Registrar otro monto», «Omitir este mes» y la columna
  «Cómo pagó». FE pidió mejorar el lenguaje. (FE, 2026-12-11)
- Gastos y compras es un solo módulo, construido con el método del de
  Productos: el prototipo primero y después la especificación y el código.
  La compra no elige productos en esta función. (FE, 2026-12-11)
- ¿Para qué rubro son las categorías? Ropa y calzado, el primero. Las de gasto
  son las de fábrica de RF-CAJ-08; las de compra, Ropa, Calzado, Accesorios y
  Otros productos. (FE, 2026-12-11)
- ¿Puede el negocio añadir sus propias categorías de gasto y de compra? Sí,
  desde el formulario. (FE, 2026-12-11)
- ¿Cómo se crea una categoría? Desde «Otros»: al tocarlo, el cursor va directo
  a escribir su nombre. Cada toque lleva el foco al campo que sigue.
  (FE, 2026-12-11)
- ¿Se quita el cuadro «Añadir categoría»? No: se queda, junto con «Otros». Las
  dos formas llevan el cursor directo a escribir. (FE, 2026-12-11)
- ¿Quién trae la fila «Gastos y compras» del menú? Esta función, con su
  pantalla: una fila del catálogo de «La web arranca»
  (`../2026-12-11-la-web-arranca/`), que sale con `tesoreria.anotar_gasto` o
  `tesoreria.ver_pagos` en todo negocio con tesorería encendida. No la trae el
  régimen sin RUC, como decía el plan: el menú no lee el régimen (RF-PLA-01).
  Lo que hace la función no cambia; cambian el plan y su T35. FA, 2026-12-20
  (modo cambio, por el plan de «La web arranca»; se le avisa a FE, que lo
  escribió).
- ¿En qué base viven los pagos, los proveedores y los asientos, ahora que el ERP
  tiene la suya (`../../propuestas/bases-por-producto.md`)? En la del ERP,
  `coddvisor-gestion`, y ninguna operación cruza a la otra. Reemplaza lo que se
  eligió con una sola base, la de la ronda R9 de Talento. Lo que hace la función no
  cambia. FA, 2026-12-22 (modo cambio; lo escribió FE, que ya no está en el equipo).
