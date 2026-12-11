# Gastos y compras

Autor: FE
Fecha: 2026-12-11
Cumple: RF-CAJ-08, RF-CAJ-10, RNF-POR-03, RNF-DIS-02, RNF-INT-03, RNF-PRI-01, RNF-CFG-01, EX-13, EX-14, EX-29

## Para qué

Para que la dueña deje de anotar en el cuaderno lo que paga para su negocio.
Son dos cosas:

- **lo que compra para vender**, que es mercadería;
- **lo que gasta para atender**, como la luz, el alquiler o las bolsas.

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

- **La dueña:** anota sus compras y sus gastos, los revisa por período y anula
  lo que anotó por error.
- **Su ayudante (vendedor o cajero):** anota un gasto, por ejemplo el mototaxi
  que trajo la mercadería. No anota compras (RF-NEG-05).
- **El encargado:** anota compras y gastos, como la dueña.
- **El contador:** solo lee.

## Lo que hace

Ejemplo: la Bodega Mery paga el miércoles S/ 650 por Yape a la Distribuidora
Los Andes (arroz, azúcar, aceite y fideos) y S/ 6 de mototaxi en efectivo.

1. **Registrar un pago.** Un solo botón ámbar, «Registrar gasto», abre el
   formulario. Sirve para las compras y para los gastos. Pide, en este orden:
   - **«¿Qué pagó?»:** Compra o Gasto, con su ayuda debajo:
     - «Compra de mercadería: lo que compra para vender.»
     - «Gasto del negocio: luz, agua, alquiler, bolsas y lo demás que paga
       para atender.»
     - De fábrica, Compra.
   - **«Monto»:** perdona el formato, «35», «35.50», «S/ 35.50», «35,50» o
     «1,234.50» (EX-13), y guarda el importe exacto, en la moneda del negocio
     (RNF-INT-03).
   - **«Categoría»:** las de su tipo, como fichas. Si cambia el tipo y la
     categoría elegida no es del otro, se quita.
   - **«¿A quién le pagó? (si quiere)»:** sugiere los nombres que ya escribió.
   - **«Fecha»:** de fábrica, hoy. No acepta un día que todavía no llega. La
     hora no se pregunta: un pago de otro día cuenta solo por su día.
   - **«¿Qué fue? (si quiere)»:** por ejemplo, «arroz y azúcar».
   - **«¿Cómo pagó?»:** sus medios de cobro prendidos, en su orden (RF-CAJ-01).
     De fábrica, el primero cuyo dinero cae en la caja: el efectivo.
   - **«Guardar»**, abajo, siempre a la vista.
2. **Un error a la vez.** Se revisan en orden, junto a su campo, y cada uno se
   borra al corregirlo:
   - monto: «Escriba el monto, por ejemplo 35 o 35.50.»;
   - categoría: «Elija una categoría.»;
   - fecha: «Elija la fecha en que pagó.», «Esa fecha todavía no llega: elija
     hoy o un día anterior.» o «Esa fecha no existe: elíjala en el
     calendario.»;
   - medio: «Elija cómo pagó.»
3. **Se guarda una sola vez.** Dos toques seguidos en «Guardar», o el mismo
   pago enviado dos veces, dejan un solo pago (RNF-DIS-02). Al guardar, vuelve
   a la lista con el aviso «Se registró la compra de S/ 650.00» o «Se registró
   el gasto de S/ 6.00». La lista se abre en el período y la página donde cae
   el pago, y su fila se marca un momento.
4. **La lista.** Título «Gastos y compras» y la bajada «Lo que pagó para su
   negocio».
   - **El período:** «Hoy», «Semana», «Mes», «Todo» y «Fechas». De fábrica,
     Mes. La semana empieza el lunes y el mes el día 1, en el día del negocio.
     Con «Fechas» se eligen «Desde» y «Hasta», con los errores de la maqueta.
   - **Tres cifras de lo vigente del período:**
     - «Lo que pagó este mes», con la nota «12 pagos, sin contar 1 anulado.»;
     - «Compras», con «5 compras.»;
     - «Gastos», con «7 gastos.»
     - Sin nada, la cifra es «—», nunca un cero.
   - **Una tabla (EX-29)** con lo del período, del más nuevo al más viejo,
     también lo anulado. Arriba, el título de la sección («Pagos de este mes»,
     «Todas sus compras») y las píldoras «Todos», «Compras» y «Gastos». Sus
     columnas:
     - «Qué pagó»: el mosaico del tipo, la categoría y debajo lo que fue;
     - «Fecha»: «Hoy», «Ayer» o el día, con la hora debajo;
     - «Le pagó a»;
     - «Medio de pago»;
     - «Monto».
   - **Lo anulado** queda en la tabla, apagado, con la insignia roja
     «Anulado».
   - **Páginas de 50 filas:** «1 a 50 de 55 pagos», con «Anterior» y
     «Siguiente». Sin fila de total: el total lo dicen las cifras.
   - **Tocar una fila** abre su ficha.
   - **Si la tabla no cabe**, la primera columna y el monto quedan fijos y lo
     demás corre de lado.
5. **Lo vacío enseña** (EX-14).
   - Sin ningún pago, la tarjeta dice:
     - título: «Todavía no registró pagos»;
     - texto: «Anote aquí lo que paga para su negocio: la mercadería que
       compra para vender y los gastos, como la luz o el alquiler. Así sabe
       cuánto le queda de lo que vende.»;
     - botón: «Registrar gasto».
   - Sin nada en el período, dice «No registró pagos hoy» y cómo registrar.
6. **La ficha de un pago.**
   - El título es lo que fue, o la categoría. La bajada es «Compra de
     mercadería» o «Gasto del negocio».
   - Muestra el monto grande, la fecha con su hora, la categoría, a quién se
     le pagó, con qué y quién lo anotó.
   - No se edita.
   - Si la dirección no lleva a ningún pago: «No encontramos este registro».
7. **Anular.**
   - Un pago vigente lleva «Anular la compra» o «Anular el gasto».
   - La ventana dice «Deja de contar en sus reportes. No se borra: queda
     anotado como anulado.» y pide «¿Por qué lo anula?», con el error
     «Escriba el motivo.».
   - Al anular, el pago queda con la fecha, el motivo y quién lo anuló, y la
     ficha lo dice: «Anulado. No cuenta en sus reportes.»
   - No se deshace. Si fue un error, se registra de nuevo, y los dos quedan
     (RF-CAJ-08).
   - Anular dos veces el mismo pago, desde dos pestañas o dos personas, deja
     una sola anulación.
8. **Las categorías son datos** (RNF-CFG-01).
   - Cada tipo tiene las suyas, de la plantilla del rubro y del país. Las de la
     bodega de la maqueta son:
     - de compra: Mercadería, Bebidas, Lácteos, Pan y Otros productos;
     - de gasto: Luz, Agua, Alquiler, Bolsas y envases, Movilidad, Internet y
       teléfono, y Otros.
   - Una categoría nueva aparece para elegir en el siguiente pago, sin tocar el
     programa.
   - Una categoría desactivada no se ofrece, pero los pagos que la usaron la
     siguen nombrando.
9. **A quién se le pagó es un dato personal** cuando es una persona
   (RNF-PRI-01). Se guarda aparte del pago, para poder borrarlo sin tocar el
   pago.
10. **Lo que leen los demás.** Una compra es plata que sale, pero no es un
    gasto: la mercadería se vuelve costo cuando se vende (RF-CAJ-10). Lo que
    esta función guarda tiene que alcanzar para que las otras funciones
    cuenten bien:
    - el resumen del día resta las compras y los gastos de su medio
      (RF-REP-07);
    - la ganancia del mes resta solo los gastos (RF-REP-09);
    - los reportes muestran las compras en su propia pestaña.
    Lo anulado no cuenta en ninguna.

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
- **RF-CAJ-10**, anotar una compra con el stock y el costo apagados. El cambio
  propuesto en `../../requerimientos/RF-CAJ.md`: sin stock ni costo, una
  compra no lleva líneas por prenda.
- **RNF-POR-03**, con el cambio del 11-dic-2026: en la ola 1, la web va
  primero.
- **RNF-DIS-02**, guardar y anular dos veces da lo mismo que una vez.
- **RNF-INT-03**, el importe exacto y con su moneda.
- **RNF-PRI-01**, el nombre de a quién se le pagó va aparte.
- **RNF-CFG-01**, las categorías y lo de fábrica son datos.
- **EX-13**, **EX-14** y **EX-29**, el formato que se perdona, lo vacío que
  enseña y la lista como tabla.

Necesita:

- **La web** (`2026-12-11-la-web-arranca`).
- **Los medios de cobro** (`2026-12-11-medios-de-cobro`), que se especifican
  en otra sesión. «¿Cómo pagó?» ofrece los que estén prendidos en el negocio.

## Fuera de alcance

- **Los gastos que se repiten (RF-CAJ-09).** La maqueta publicada todavía no
  los tiene. Ver «Dudas».
- **La caja**, su casilla y la cuenta de la caja. Lo hace la función de la caja,
  con lo que dice «Con la caja, cuando exista».
- **Las compras con líneas por prenda**, el stock y el costo. Llegan con
  Productos.
- **Agregar, cambiar de nombre o desactivar categorías desde Ajustes.** Va con
  el panel de reglas. Aquí se usan como datos.
- **La pestaña «Compras» de Reportes**, el resumen del día, la ganancia del mes
  y exportar. Leen lo que guarda esta función, cada uno en la suya.
- **La app del teléfono.** Va después (RNF-POR-03).

## Terminado cuando

- En la web, la dueña registra la compra de S/ 650 por Yape y el gasto de S/ 6
  en efectivo. Los ve en la lista del mes con las tres cifras, abre cada ficha,
  anula uno con su motivo y deja de contar en las cifras.
- Un ayudante registra un gasto y no puede registrar una compra.
- Dos toques en «Guardar» y dos anulaciones a la vez dejan un solo pago y una
  sola anulación.
- Una categoría nueva, puesta como dato, sale en el siguiente pago.
- A 375 px y en la computadora, en claro y en oscuro, la pantalla se ve como en
  la maqueta.
- Cada caso de RF-CAJ-08 y RF-CAJ-10 que esta función cubre tiene su prueba,
  que corrió y pasó. Los de la caja, el stock y el costo quedan nombrados para
  sus funciones.

## Dudas

- [NECESITA ACLARACIÓN: RF-CAJ-08 pide que anotar un gasto funcione sin
  conexión, como vender. ¿La primera entrega en la web lo pide, o pide conexión
  y lo dice, hasta que llegue la sincronización de la web?]
- [NECESITA ACLARACIÓN: RF-CAJ-08 y RF-CAJ-10 piden que el pago y su asiento
  contable (RF-CON-01) se guarden juntos, y el módulo de contabilidad todavía no
  existe. ¿Esta función trae el asiento básico de un pago, o espera a la
  contabilidad?]
- [NECESITA ACLARACIÓN: ¿quién anula un pago? ¿Solo la dueña y el encargado,
  como con lo demás que se anula (RF-NEG-05), y el ayudante ve solo lo que
  anotó?]
- [NECESITA ACLARACIÓN: usted eligió especificar también los gastos que se
  repiten (RF-CAJ-09), y la maqueta publicada no los tiene. ¿Entran en esta
  función, con una pantalla que la maqueta todavía no muestra, o van en la
  siguiente, cuando la maqueta los tenga?]

## Aclaraciones
