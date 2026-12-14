# Plan Básico sin RUC: plan de la maqueta para dos personas

La maqueta navegable del plan Básico, que es gratis y es la ola 1, «Vender sin
complicarse» (`arquitectura/bases/07-primer-alcance.md`). Se diseña para una
tienda de ropa y calzado sin RUC que deja el cuaderno: lo más simple posible,
para que la dueña la entienda sin ayuda. Todo lo que se puede encender viene
apagado: de fábrica, un producto es un nombre y un precio, y se vende sin abrir
caja, sin contar stock y sin costo. La dueña enciende lo que quiere con cuatro
preguntas al registrarse, o después en Ajustes (RF-REG-02).

Diez pantallas, cada una con una sola fila en el menú, salvo el registro y la
guía del RUC, que no la tienen:

1. Inicio: el de la dueña (EX-07), con el medidor del régimen, y el de quien
   vende (RF-CAJ-06)
2. Vender, con descuento y fiado
3. Ventas, el historial, desde donde se anula, se devuelve y se cambia
4. Le deben: lo fiado y sus pagos
5. Gastos y compras: gastos con categoría, gastos que se repiten y compras
6. Productos: nombre y precio; costo, stock, talla y color si están encendidos
7. Reportes: una sola pantalla con cuatro pestañas, El día, El mes, Lo más
   vendido y Lo comprado
8. Caja: solo si la dueña la enciende
9. Ajustes: lo que se enciende, los medios de cobro, las categorías de gastos,
   las reglas y el equipo
10. El registro con sus cuatro preguntas, y la guía para sacar el RUC

Después viene el Básico del Nuevo RUS con talonario, sobre la misma maqueta
(al final, «Lo que sigue»). Lo de la ola 6, de los planes pagados, no entra.

**No es el sistema.** Como la maqueta del ERP, es HTML suelto: no toca la
base ni pasa por `npm run verificar`. Sirve de ejemplo para especificar cada
módulo después con sus siete fases; lo que se construye lo dicen los
requerimientos (`arquitectura/requerimientos/`).

(Cambio del 11-dic-2026, para alinearla con la ola 1 del 10-dic-2026: antes,
la maqueta traía la caja prendida, una sola persona, una bodega de ejemplo,
seis pantallas y nada de fiado, descuento, devolución, cambio, gastos que se
repiten, compras aparte, ganancia del mes, medidor ni guía del RUC.)

## Lo que confirma la fundadora antes de tocar las pantallas

La ola 1 trae más de lo que entra en ocho días de maqueta. Esta lista dice qué
se recomienda construir ahora y qué no. La fundadora la confirma o la cambia
en la solicitud que trae este plan, y recién después se arma la base común
(Paso 0). Lo que no responda queda como dice la columna «Se recomienda».

| Pieza | Requerimiento | Se recomienda | Por qué |
|---|---|---|---|
| La caja, apagada de fábrica | RF-CAJ-07 | Entra | Es el cambio que más toca: cada pantalla funciona con caja y sin ella |
| Las cuatro preguntas al registrarse | RF-REG-02 | Entra | Es lo que hace que la dueña deje el cuaderno sin complicarse |
| El costo y la ganancia, encendibles | RF-REG-02, RF-REP-01, RF-REP-06, RF-REP-09 | Entra | Sin costo no hay ganancia del día ni del mes |
| El stock, encendible | RF-REG-02, RF-CAT-08, RF-CAT-11 | Entra, simple | Una cantidad por producto que sale de sus movimientos, contarlo al encender y el aviso de lo que se acaba. Sin ajustes con aprobación |
| La talla y el color, encendibles | RF-REG-02, RF-CAT-01 | Entra, al final | Es lo más largo: toca Productos, Vender y Lo más vendido. Si el calendario se atrasa, es lo primero que pasa a una segunda tanda |
| La dueña y sus ayudantes | RF-NEG-05, RF-VEN-02 | Entra | Cada pantalla pregunta por el permiso, nunca por el rol. En la maqueta se cambia quién la usa desde la barra de arriba, sin entrar con clave |
| Descuento simple, sin tope | RF-VEN-03 | Entra | A una prenda o a toda la venta, en soles o en porcentaje |
| Fiado, con sus pagos y el límite que solo avisa | RF-VEN-07, RF-DAT-01 | Entra | Es lo que el cuaderno hace hoy y la maqueta no tenía |
| Anular, devolver y cambiar, con conexión | RF-REV-01 a RF-REV-03 | Entra | La maqueta simula «Sin internet» para mostrar que vender sigue y anular no |
| Reemplazar un cobro mal registrado | RF-REV-05 | No entra | Es ola 1, pero no cambia lo que se ve de la venta: se especifica sin maqueta |
| Gastos con categoría | RF-CAJ-08 | Entra | |
| Gastos que se repiten | RF-CAJ-09 | Entra | |
| Compras aparte de los gastos | RF-CAJ-10 | Entra | Con el total del lote repartido entre las prendas |
| Cuánta plata le quedó hoy | RF-REP-07 | Entra | |
| Lo más vendido y lo que no se vende | RF-REP-08 | Entra | |
| La ganancia del día y del mes | RF-REP-06, RF-REP-09 | Entra | |
| El día en una cifra con su semana, y la meta del mes | RF-REP-04, RF-REP-05 | Entra | Ya estaban |
| Por resolver: el fiado vencido y la venta sin stock | RF-VEN-11, RF-VEN-07, RF-CAT-10 | Entra, simple | Una tarjeta en el inicio de la dueña con cada pendiente y su acción de un toque (EX-15). Sin los cobros por confirmar, que son de la ola 6 |
| Exportar todo | RF-REP-03 | No entra | Un botón que baja una hoja no enseña nada nuevo en la maqueta |
| El medidor del régimen | RF-TRI-07 | Entra | Las categorías y las cuotas son datos con fecha en `datos.js`, marcados para que los revise un contador |
| La guía para sacar el RUC | RF-TRI-08 | Entra | Sus pasos son un dato del país en `datos.js` |
| Yape y Plin cobrados al registrar, sin número de operación | RF-VEN-06, RF-CAJ-01 | Entra | En la ola 1, Ajustes no muestra el número de operación ni el monto por confirmar |
| Vender sin conexión de verdad | RF-VEN-09 | No entra | La maqueta no tiene servidor: solo simula «Sin internet» |
| Lo de la ola 6: tope de descuento, autorizaciones, Yape por confirmar, anotar para después, plazo de cambios, varias cajas, equipo de piso y permiso de mensajes | RF-VEN-03, RF-VEN-04, RF-VEN-06, RF-VEN-10, RF-REV-04, RF-CAJ-05, RF-NEG-09, RF-DAT-02 | No entra | Es de los planes pagados |

## Lo que se decidió para empezar

Cada punto es una propuesta: los dos la confirman o la cambian antes del Paso
0. En la pantalla sale con la marca «Propuesta» y se cambia en `datos.js`, sin
tocar el programa.

1. **Un solo plan Básico; el régimen es un dato del negocio.** Se pidieron
   «tres tipos de plan Básico según el régimen». Se recomienda un plan Básico
   y que el régimen del negocio (sin RUC, Nuevo RUS, con RUC), con su fecha,
   prenda o apague lo que corresponde. Por mérito: el negocio sin RUC que saca
   su RUC no cambia de plan ni de precio ni pierde nada; solo se le prende lo
   que su régimen permite. Tres planes obligarían a «cambiar de plan» al
   formalizarse, justo cuando conviene facilitarlo. Es lo que ya dicen
   RF-PLA-01 y RF-TRI-02, y desde el 10-dic-2026 el plan Básico es gratis y
   trae la ola 1 (07, «La ola 1 es el plan Básico»). En la maqueta: `D.planes`
   y `D.regimenes`, y el programa pregunta `C.tiene('funcion')`, nunca por el
   nombre del régimen ni del plan.
2. **Se enciende solo lo que se usa** (RF-REG-02). Cuatro interruptores, los
   cuatro apagados de fábrica: llevar la caja, controlar stock, llevar costo y
   ganancia, y usar talla y color. Son reglas con fecha (RF-REG-01): el
   programa pregunta `C.regla('controlar-stock')`, nunca `si el régimen es sin
   RUC`. Lo apagado no sale en ninguna pantalla ni en Ajustes sus propias
   reglas. Apagar no borra nada: lo guardado vuelve a verse al encender. El
   stock que se apagó no siguió las ventas, así que al encenderlo se cuenta
   otra vez. Apagar la talla y el color no quita las variantes de los
   productos que ya las tienen. (Cambio del 11-dic-2026: antes, el stock era
   una función del plan, apagada en el sin RUC, y no había costo, talla ni
   color que encender.)
3. **Al registrarse, cuatro preguntas** en palabras de dueña, una por pantalla
   y una por interruptor, como «¿Quiere saber cuántas prendas le quedan?». Se
   pueden saltar, y entonces todo queda apagado y se vende en seguida. Las
   preguntas y su texto son datos (`D.preguntas`). «Empezar de cero» lleva a
   este registro. (Nuevo el 11-dic-2026.)
4. **Productos con nombre y precio.** La categoría y el código de barras son
   opcionales. El costo se pide solo con el costo encendido, y la talla y el
   color, solo con la talla y el color encendidos: entonces un producto es un
   modelo con sus variantes, y las tallas y los colores de fábrica salen de la
   plantilla del rubro (`D.ejes`). Cada producto dice su nivel: sin
   variantes, por talla, por color o por talla y color, y se puede cambiar
   después (RF-CAT-01). Apagar la talla y el color no le quita las variantes
   a un producto que ya las tiene: se sigue vendiendo por talla y color, y
   solo los nuevos nacen sin ellas (RF-REG-02). Con el costo encendido, cada
   venta congela el costo vigente de cada línea (RF-REP-01). El costo vigente
   es el último que se anotó, en el producto o en una compra (RF-CAJ-10).
   Cada costo es una fila con su fecha, su motivo y quién lo anotó: una
   corrección no pisa la anterior, y completar el costo de una prenda ya
   vendida completa la ganancia de esa venta sin tocarla (RF-CAT-09,
   RF-REP-06). (Cambio del 11-dic-2026: antes, el costo era siempre opcional
   y no había variantes.)
5. **Sin RUC no se entrega nada al cliente** (RF-TRI-03): al cobrar no hay
   botón para imprimir, compartir ni enviar.
6. **Los medios de cobro los configura la dueña** (RF-CAJ-01, RF-VEN-05). En
   Ajustes agrega uno con su nombre, elige dónde cae su dinero (la caja, una
   cuenta o un aplicativo), lo prende o lo apaga y ordena cómo salen al
   cobrar. Vender muestra solo los prendidos, en ese orden, con el primero
   elegido; si queda uno solo, cobra con él sin preguntar. El efectivo siempre
   está: no se apaga, no se elimina, cae siempre en la caja y es el único que
   da vuelto. Un medio usado no se elimina, se apaga, y renombrarlo o apagarlo
   no cambia las ventas de antes. De fábrica: efectivo, Yape y Plin, en ese
   orden; Yape y Plin caen en la cuenta de la dueña. En la ola 1 todo cobro
   queda cobrado al registrar, sin número de operación ni monto por confirmar:
   esos dos datos de cada medio existen para la ola 6, valen `false` y `null`,
   y Ajustes no los muestra. La transferencia o la tarjeta las agrega la
   dueña. (Cambio del 11-dic-2026: antes, Yape y Plin pedían el número de
   operación y quedaban por confirmar desde S/ 200.)
7. **La caja es opcional y viene apagada** (RF-CAJ-07). La dueña la enciende
   al registrarse o en Ajustes. Prendida, se abre con su fondo, se anotan sus
   entradas y salidas y se cierra viendo lo esperado. Apagada, se vende sin
   abrir nada, la Caja no sale en el menú y lo cobrado se ve por día y por
   medio de cobro en Reportes. Hay una sola caja: varias cajas son de la ola 6.
   (Cambio del 11-dic-2026: antes venía prendida.)
8. **La dueña y sus ayudantes** (RF-NEG-05). Un ayudante tiene el rol de
   vendedor o cajero. Lo que puede cada rol es un dato (`D.roles`, copiado de
   la tabla de RF-NEG-05), y el programa pregunta `C.puede('ver-ganancia')`,
   nunca por el nombre del rol. Lo que RF-NEG-05 y RF-REG-01 dejan a una
   regla del panel (ver costo y ganancia, la meta, lo que le deben, lo
   esperado en la caja y el medidor) se marca en `D.roles` con la regla que
   lo decide, y `C.puede` la lee: si la dueña la cambia, cambia lo que ve su
   ayudante. Un ayudante vende, cobra, da descuento sin tope, deja fiado,
   anota gastos, abre y cierra la caja si está encendida, ve solo sus ventas
   y lo suyo del día, y ve lo que se está acabando. De fábrica no ve costo,
   ganancia, meta, lo que le deben, lo esperado antes de contar la caja,
   compras, Ajustes ni el medidor. El menú no le ofrece lo que no puede, y
   las filas que le muestran solo lo suyo lo dicen en su nombre: «Sus
   ventas», «Sus reportes» (EX-22).
   Sin PIN, sin autorizaciones y sin trabas (EX-27): todo se hace y queda
   anotado a nombre de quien lo hizo. Cada venta guarda quién atendió y quién
   cobró (RF-VEN-02). En la maqueta, la barra de arriba elige quién la usa,
   sin clave. (Cambio del 11-dic-2026: antes, una sola persona.)
9. **Reportes es una sola fila del menú**, con cuatro pestañas:
   - **El día**: la cifra con su semana y las píldoras Hoy, Semana y Mes
     (RF-REP-04), cuánta plata le quedó por medio de cobro (RF-REP-07), la
     ganancia del día (RF-REP-06, con el costo encendido) y lo vendido por
     medio de cobro (RF-REP-02, EX-23).
   - **El mes**: lo que le quedó en el mes (RF-REP-09), o lo vendido y lo
     gastado si no lleva costo, y lo gastado por categoría.
   - **Lo más vendido**: por unidades y por importe, con las píldoras, y lo
     que no se vende (RF-REP-08).
   - **Lo comprado**: cuánto se compró en el período, por prenda, aparte de
     los gastos (RF-CAJ-10). Cada compra, con sus líneas, se ve y se anula en
     Gastos y compras: aquí solo se resume, con otro nombre (EX-22).

   Ninguna tiene fila propia en el menú, y ninguna pestaña lleva a otra
   pantalla (EX-22). Son las pestañas de texto de la maqueta del ERP
   (`C.pestanas` en `prototipos/erp/nucleo.js`, la clase `.pestanas` en su
   `estilo.css`): una línea fina debajo, la elegida en el color del texto con
   su marca, y las otras apagadas. La pestaña elegida va en la dirección
   (`#reportes/el-mes`), para volver a ella. Un ayudante ve El día y Lo más
   vendido, solo de lo suyo. (Cambio del 11-dic-2026: antes, Ventas, Compras
   y Lo más vendido.)
10. **El inicio de la dueña es una lista de tareas** (EX-07): Vender,
    Registrar gasto y Anotar compra, y debajo una tarjeta por tema, cada una
    con una sola cifra (EX-21): lo que le deben, los gastos que se repiten y
    esperan su confirmación, la meta del mes, lo que se está acabando (con el
    stock encendido) y el medidor del régimen. Quien vende, y la dueña cuando
    atiende la caja abierta, ve el inicio de quien vende (RF-CAJ-06): lo
    cobrado hoy, «Vender» y «Registrar gasto», y debajo las tarjetas de lo
    que le deben, la meta y lo que se está acabando, cada una solo si
    `C.puede` la deja y si tiene algo que decir. El inicio de la dueña suma
    una tarjeta «Por resolver», con el fiado vencido y las ventas sin stock
    (RF-VEN-11), cada pendiente con su acción de un toque (EX-15). Las dos
    son la misma fila
    «Inicio»: cambia lo que muestra según quién la usa. (Nuevo el
    11-dic-2026.)
11. **El medidor del régimen nunca bloquea** (RF-TRI-07). Lo ve solo la dueña,
    en su inicio: primero el texto y después la barra. Cuenta lo vendido en el
    mes, cobrado o no, y lo comprado, y usa el mayor. Avisa al 80 %. Las
    categorías del Nuevo RUS, sus topes y sus cuotas son datos con fecha
    (`D.regimenSimple`), con las cifras que trae RF-TRI-07 y la marca «Lo
    revisa un contador». Si el negocio no anota compras, dice que mide solo
    lo vendido. Quién más lo ve es una regla del panel. El régimen del negocio
    y su categoría, con su fecha, se guardan en `negocio` (RF-TRI-02). Lleva a la guía del RUC (RF-TRI-08), que es un dato
    del país (`D.guiaRuc`). La maqueta no hace el trámite. (Nuevo el
    11-dic-2026.)
12. **Lo que sigue fuera de esta maqueta** (arriba, la tabla): reemplazar un
    cobro, exportar, vender sin conexión de verdad, la boleta de talonario y
    todo lo de la ola 6. La venta se anula, se devuelve o se cambia con un
    reverso, sin plazo ni condiciones. (Cambio del 11-dic-2026: antes quedaban
    fuera el fiado, los clientes, los descuentos, las devoluciones parciales y
    los cambios.)
13. **Negocio de ejemplo inventado**: una tienda de ropa y calzado sin RUC,
    «Modas Lucía», de la dueña Lucía y su ayudante Rosa, vendedora. Trae 60
    días de ventas, fiados, gastos, gastos que se repiten y compras, contados
    desde hoy: se arman al abrir la maqueta por primera vez, así no envejecen,
    y salen de una semilla fija: el mismo «hoy» da siempre los mismos datos.
    Con 60 días alcanza para comparar un mes con los mismos días del anterior
    (RF-REP-04, RF-REP-09). El ejemplo respondió que sí al costo y que no a lo
    demás, para que se vea la ganancia de entrada, y sus productos no tienen
    variantes. El día en que empieza la semana
    es un dato del país en `datos.js` (en el Perú, el lunes), nunca un número
    en `reportes.js`. (Cambio del 11-dic-2026: antes, la Bodega Mery, una
    bodega de barrio con la caja prendida. Cambio del 10-dic-2026, a
    propuesta del lado A: antes, 30 días.)
14. **La maqueta general es la referencia de diseño de todo el Básico**
    (`prototipos/erp/`), pedido de la persona el 10-dic-2026. Cada pantalla
    se mira con la que más se le parece en la maqueta general: el menú, las
    tarjetas, las tablas, los botones, los campos, el Registro, el Inicio,
    Vender, Ventas, Le deben, Reportes, la Caja, Gastos y compras, Productos y
    Ajustes. Se toma su diseño, no su código, y mandan los requerimientos y
    las reglas EX. Los cambios a la base común no renombran ninguna clase ni
    función del contrato. De la maqueta general no se toma lo que choca con
    las reglas de hoy:
    - lo que «El contrato», en sus tablas, deja fuera: las tarjetas que
      reemplazan a la tabla en el celular (`.lista-cel`), las columnas que se
      esconden (`.col-ancha`) y las medidas que no son las de los tokens, por
      EX-29;
    - el año en dos cifras y los días contados con la hora del aparato
      (`setHours`), por EX-19;
    - el medio de la caja escrito por su nombre (`medioDeCaja: 'efectivo'`),
      por RF-CAJ-01: se decide por los datos del medio.
    (Cambio del 10-dic-2026: antes, solo las pestañas de Reportes, el punto 9,
    y las tablas se tomaban de la maqueta general.)

## Las pantallas que cambian

Ninguna pantalla está construida todavía: el Paso 0 no se unió. La tabla dice
cómo cambia cada una frente al plan del 10-dic-2026.

| Pantalla | Ruta | Antes | Ahora | Lado |
|---|---|---|---|---|
| Registro | `#registro` | No existía | Nueva: las cuatro preguntas, que se pueden saltar. «Empezar de cero» lleva aquí | B |
| Inicio | `#inicio` | No existía | Nueva: el de la dueña (EX-07), con Por resolver y el medidor; el de quien vende (RF-CAJ-06), con sus tarjetas | A |
| Guía del RUC | `#guia-ruc` | No existía | Nueva: los pasos, los requisitos y cuánto pagaría con lo que vendió este mes | A |
| Vender | `#vender` | Pedía abrir la caja, prendida de fábrica; cobrar con número de operación | Vende de frente; pide abrir la caja solo si la encendieron. Descuento a una prenda o a la venta. Fiado con el cliente, su fecha de pago y el aviso del límite. Elige talla y color si están encendidos. Avisa si no hay stock, vende igual y lo deja en Por resolver. Sin número de operación | A |
| Ventas | `#ventas`, `#ventas/<id>` | Solo anular la venta entera | Anular, devolver una parte y cambiar por otra prenda, con la diferencia cobrada o devuelta. Pide conexión. Busca por prenda. Un ayudante ve solo sus ventas | A |
| Le deben | `#le-deben`, `#le-deben/<id>` | No existía | Nueva: los clientes con saldo, sus ventas fiadas, anotar un pago y su límite | A |
| Gastos y compras | `#gastos`, `#gastos/<id>`, `#compras/<id>` | Una lista de gastos y compras, sin repetidos | Tres pestañas: Gastos, con su categoría; Se repiten, con el recordatorio que se confirma con un toque; y Compras, con sus líneas o el total del lote repartido. Un ayudante solo anota gastos | B |
| Productos | `#productos`, `#productos/<id>` | Nombre, precio, categoría, código y costo, sin stock | Nombre y precio. Costo con su historia, stock con su conteo, y el nivel de tallas y colores, cada uno solo si está encendido. Con el stock encendido, pide contar antes de mostrar un saldo | B |
| Reportes | `#reportes/el-dia`, `#reportes/el-mes`, `#reportes/mas-vendido`, `#reportes/lo-comprado` | Ventas, Compras y Lo más vendido | El día, El mes, Lo más vendido y Lo comprado (punto 9) | A |
| Caja | `#caja` | Siempre en el menú | Sale del menú hasta que la encienden. Suma los pagos de lo fiado y la diferencia de los cambios. Al cerrar, guarda la explicación de la diferencia, y la ganancia del día sale después de lo contado | B |
| Ajustes | `#ajustes` | La caja y los medios de cobro | Lo que se enciende (cuatro interruptores), los medios de cobro sin número de operación, las categorías de gastos, la meta del mes, el límite de saldo, lo más vendido, el medidor, lo que ve el ayudante, el régimen del negocio y el equipo. Solo la dueña lo cambia | B |

## El reparto

| | Persona A: la venta, lo que le deben y lo que se ve | Persona B: el dinero, lo que vende y el negocio |
|---|---|---|
| Pantallas | `#inicio`, `#guia-ruc`, `#vender`, `#ventas`, `#ventas/<id>`, `#le-deben`, `#le-deben/<id>`, `#reportes` con sus cuatro pestañas | `#registro` y `#ajustes`, `#caja`, `#gastos`, `#gastos/<id>`, `#compras/<id>`, `#productos`, `#productos/<id>` |
| Archivos | `inicio.js`, `pdv.js`, `ventas.js`, `ledeben.js`, `reportes.js` | `ajustes.js` (con el registro), `caja.js`, `gastos.js`, `productos.js` |
| Escribe en | `ventas` y `clientes` (`pdv.js`), `reversos` (`ventas.js`), `pagos` y `limites` (`ledeben.js`) | `reglas`, `personas`, `medios`, `categorias` y `negocio` (`ajustes.js`), `turnos` y `movimientos` (`caja.js`), `gastos`, `repetidos`, `compras`, `anulaciones` y `proveedores` (`gastos.js`), `productos`, `costos` y `conteos` (`productos.js`) |
| Lee de | todo | todo |
| Requerimientos | RF-VEN-01, 02, 03, 05, 06 (su parte de la ola 1), 07, 08, 11 (su parte) y 12, RF-REV-01, 02 y 03, RF-DAT-01, RF-CAJ-06, RF-CAT-04, RF-CAT-10, RF-REP-01, 02, 04, 05, 06, 07, 08 y 09, RF-TRI-03, 07 y 08 | RF-REG-01 y 02, RF-CAJ-01 a 04, 07, 08, 09 y 10, RF-CAT-01, 02, 05, 08, 09 y 11, RF-NEG-05 (el equipo), RF-TRI-02 (el régimen del negocio) |
| Pruebas | `pruebas/inicio.prueba.js`, `pdv.prueba.js`, `ventas.prueba.js`, `ledeben.prueba.js`, `reportes.prueba.js` | `pruebas/ajustes.prueba.js` (con el registro), `caja.prueba.js`, `gastos.prueba.js`, `productos.prueba.js` |
| Puertos | servidor 8141 a 8145, Chrome 9441 a 9445 | servidor 8151 a 8154, Chrome 9451 a 9454 |

El registro vive en `ajustes.js`, con su propia ruta: las cuatro preguntas
encienden las mismas reglas que Ajustes, y así `reglas` y `personas` siguen
con un solo archivo que las escribe.

Los dos lados pesan parecido. A tiene la venta, que creció con el descuento,
el fiado y el cambio, y los reportes, que pasaron de tres pestañas a cuatro.
B tiene Ajustes, que pasó de dos cosas a ocho, Gastos y compras, que se
partió en tres, y Productos con sus interruptores. Si A se atrasa, la guía
del RUC pasa a B: solo lee. Si B se atrasa, la talla y el color pasan a una
segunda tanda, como dice la lista de arriba.

Con todo apagado de fábrica, cada pantalla funciona de las dos formas y
pregunta `C.regla('...')`, nunca otra cosa. Vender pide abrir la caja solo si
la caja está encendida y no hay una abierta. Gastos no pregunta si se pagó
con dinero de la caja: un gasto o una compra en efectivo sale sola de la
caja si hay una abierta (RF-CAJ-08), y si no, queda sin turno. Reportes muestra lo cobrado por
día y por medio de cobro, con caja o sin ella. Ninguna pantalla habla de
costo, stock, talla ni color mientras están apagados.

## El contrato: lo que comparten

Vive en los **archivos comunes**: `index.html`, `estilo.css`, `nucleo.js`,
`datos.js`, `pruebas/correr.mjs` y `pruebas/ayudas.js`. Nadie los cambia dentro
de la rama de su módulo (abajo, «Cómo se cambia el contrato»).

### Cada colección tiene un solo dueño que escribe

Así nadie pisa los datos del otro y ningún módulo espera a otro: los dos leen
todo y cada uno escribe solo lo suyo. `pruebas/correr.mjs` lo revisa solo
(`D.duenos` dice qué archivo escribe cada colección).

| Colección | Escribe | Campos |
|---|---|---|
| `productos` | `productos.js` | `id`, `nombre`, `precio`, `categoria` o `null`, `codigo` o `null`, `nivel` (`sin`, `talla`, `color` o `talla-color`, RF-CAT-01; se cambia después), `variantes` (`[]` o `[{ id, talla, color, codigo }]`), `estado` |
| `costos` | `productos.js` | `id`, `producto`, `variante` o `null`, `costo` (por unidad, en diezmilésimas), `desde`, `motivo`, `venta` y `linea` (si completa el costo de una línea ya vendida, o `null`), `por`, `estado`. Una corrección es una fila nueva: la historia queda (RF-CAT-09) |
| `conteos` | `productos.js` | `id`, `producto`, `variante` o `null`, `cantidad`, `fecha`, `motivo` (`al-encender` o `ajuste`, con su texto), `por`, `estado`. El stock de una prenda es su último conteo más lo comprado y menos lo vendido después, con los reversos; nadie guarda un saldo (RNF-INT-05) |
| `ventas` | `pdv.js` | `id`, `numero`, `fecha`, `turno` (`null` si no lleva caja), `lineas` (`producto`, `variante`, `nombre`, `talla`, `color`, `cantidad`, `precio`, `descuento` en céntimos ya repartido, `costo` por unidad en diezmilésimas o `null`), `descuento` (`null`, o `{ tipo: 'soles' o 'porcentaje', valor, alcance: 'linea' o 'venta' }`), `total`, `cobros` (`medio`, `nombre`, `caeEn`, `monto`), `recibido` y `vuelto` (del medio que da vuelto), `cliente` o `null`, `porCobrar` (céntimos), `fechaPago` o `null`, `atendio`, `cobro`, `por`, `estado` |
| `clientes` | `pdv.js` | `id`, `nombre`, `celular`, `por`, `estado`. Nace solo al fiar (RF-DAT-01); la venta solo lo referencia |
| `reversos` | `ventas.js` | `id`, `venta`, `tipo` (`anulacion`, `devolucion` o `cambio`), `fecha`, `turno` (el abierto al hacerlo, o `null`), `motivo`, `devueltas` (`linea`, `cantidad`, `importe`, `costo`), `nuevas` (como las líneas de una venta), `diferencia` (céntimos: más, cobra; menos, devuelve), `movimientos` (`medio`, `nombre`, `caeEn`, `monto`, con signo), `saldoCancelado`, `por`, `estado` |
| `pagos` | `ledeben.js` | `id`, `venta`, `cliente`, `fecha`, `turno` o `null`, `medio`, `nombre`, `caeEn`, `monto`, `por`, `estado` |
| `limites` | `ledeben.js` | `id`, `cliente`, `monto` o `null`, `desde`, `por`, `estado`. Rige el último |
| `turnos` | `caja.js` | `id`, `abierto`, `fondo`, `por` (quien la abre), `cerrado`, `cerradoPor`, `contado` (por medio), `explicacion` (de la diferencia, si la hay), `situacion` (`abierta` o `cerrada`), `estado` |
| `movimientos` | `caja.js` | `id`, `turno`, `fecha`, `tipo` (`entrada` o `salida`), `monto`, `motivo`, `por`, `estado` |
| `gastos` | `gastos.js` | `id`, `fecha`, `categoria`, `monto`, `medio`, `nombre`, `caeEn`, `turno` (si salió de una caja abierta y su medio cae en la caja; si no, `null`), `nota`, `repetido` (el que lo recordó, o `null`), `ocurrencia` (el día que recordaba, o `null`: así el alquiler del 31-dic confirmado el 2-ene no da por pagado el de enero), `situacion` (`registrado`, o `descartado` si se descarta un recordatorio), `por`, `estado` |
| `repetidos` | `gastos.js` | `id`, `categoria`, `monto`, `medio`, `cada` (hoy solo `mes`), `dia` (si el mes no lo tiene, el último día), `nota`, `desde`, `por`, `estado` |
| `compras` | `gastos.js` | `id`, `fecha`, `proveedor` o `null`, `lineas` (`producto`, `variante`, `cantidad`, `costo` por unidad en diezmilésimas: con el total del lote, repartido con `C.repartir` sin perder nada), `total` (céntimos), `medio`, `nombre`, `caeEn`, `turno`, `por`, `estado` |
| `anulaciones` | `gastos.js` | `id`, `registro` (un gasto o una compra), `fecha`, `turno` (el abierto al anular, o `null`), `motivo`, `por`, `estado`. Un gasto o una compra está anulado si tiene una anulación activa |
| `proveedores` | `gastos.js` | `id`, `nombre`, `celular` o `null`, `estado`. Aparte de la compra, porque puede ser una persona (RNF-PRI-01) |
| `reglas` | `ajustes.js` | `id`, `regla`, `valor`, `desde`, `por`, `estado`. Cada cambio es una fila nueva con su fecha: la que rige es la última, y lo anterior conserva la suya (RF-REG-01). Las reglas de hoy, con su valor de fábrica, están en `D.reglas` |
| `medios` | `ajustes.js` | `id`, `nombre` (no se repite, sin contar mayúsculas, tildes ni espacios), `caeEn` (`caja`, `cuenta` o `aplicativo`), `permiteApagar` (`false` solo en el efectivo), `permiteVuelto` (`true` solo en el efectivo), `requiereOperacion` y `porConfirmarDesde` (en la ola 1, siempre `false` y `null`), `orden` (no se repite; uno nuevo entra al final), `desde`, `por`, `estado` (`activo`: sale al cobrar; `inactivo`: no sale; uno ya usado no pasa a `eliminado`) |
| `categorias` | `ajustes.js` | `id`, `nombre` (no se repite), `deFabrica`, `orden`, `desde`, `por`, `estado`. Las de fábrica salen de la plantilla del rubro (`D.categoriasGasto`) |
| `personas` | `ajustes.js` | `id`, `nombre`, `rol` (un id de `D.roles`), `desde`, `por`, `estado`. La dueña nace con el negocio |
| `negocio` | `ajustes.js` | `id`, `nombre`, `regimen` (un id de `D.regimenes`), `categoria` (del régimen simple, o `null`), `desde`, `por`, `estado`. Rige la última fila (RF-TRI-02); el medidor y la guía la leen |

- Los montos son **céntimos enteros** (S/ 12.50 es `1250`). Nunca decimales.
  El costo por unidad va en **diezmilésimas** enteras (S/ 15.0000 es
  `150000`), porque repartir un lote pide cuatro decimales (RF-CAT-09,
  RNF-INT-03). Un porcentaje se redondea con `C.porcentaje` y un total se reparte con
  `C.repartir`, que no pierde céntimos y da el resto a la primera parte
  (RF-CAT-09, RNF-INT-03).
- Las fechas son milisegundos. «Ahora» sale siempre de `C.ahora()`, nunca de
  `Date.now()`: las pruebas fijan el día, y los reportes y las cajas dan
  siempre lo mismo.
- **Nada se borra.** `estado` es `activo`, `inactivo` o `eliminado`; el ciclo
  de vida va en `situacion`.
- **Una venta cobrada no se toca** (RF-VEN-08). Anularla, devolver una parte
  o cambiar una prenda crea un reverso enlazado, con su motivo y quién lo hizo
  (RF-REV-01). Nunca devuelve más de lo vendido ni más de lo cobrado: lo que
  quedaba por cobrar se cancela (RF-REV-03). El reverso cae en el turno
  abierto al hacerlo, nunca en el de la venta: un turno cerrado no cambia
  (RF-CAJ-04). Una venta está anulada si tiene un reverso de anulación
  activo.
- **El saldo de una venta fiada** es su `porCobrar` menos sus pagos y lo que
  canceló un reverso. Nadie lo guarda: lo da `C.saldoDe(venta)`. Un pago cae
  en el turno abierto al cobrarlo, y cuenta en lo cobrado del día en que se
  cobra (RF-VEN-07).
- **Un gasto o una compra se anula** con su propia fila en `anulaciones`, que
  no toca el registro: deja de restar en todo (lo que le quedó, el mes, lo
  gastado por categoría, el medidor y el stock) desde el día en que se anula,
  y si salió de una caja, su dinero vuelve al turno abierto al anular, nunca
  a uno cerrado (RF-CAJ-04, RF-CAJ-08, RF-CAJ-10).
- Cada fila dice **quién la hizo** (`por`): la persona elegida en la barra de
  arriba (`C.persona()`).
- La venta guarda el nombre, el precio y, con el costo encendido, el costo de
  cada línea al venderla: si el producto cambia después, la venta y su
  ganancia no cambian (RF-REP-01). Con el costo apagado, `costo` es `null`, y
  una venta de antes de encenderlo sale como ganancia incompleta, nunca como
  ganancia.
- La venta, el pago y el reverso guardan también el nombre y el destino de
  cada medio al cobrar: si la dueña lo renombra, lo apaga o cambia dónde cae
  su dinero, lo de antes no cambia (RF-CAJ-01, RNF-CFG-02).
- **Los medios, las categorías y las reglas de fábrica** son datos del país y
  del rubro en `datos.js`, y los crean el primer arranque y «Empezar de cero»,
  no solo los datos de ejemplo. Esa carga, y la de los datos de ejemplo, es la
  única excepción a «un solo dueño que escribe»: la hace `C.sembrar()`, del
  núcleo, solo en esos dos momentos, y `D.duenos` la declara a la vista para
  que la revisión no la cuente. El efectivo viene de ahí: `ajustes.js` nunca
  escribe su `permiteApagar`, su `permiteVuelto` ni su `caeEn`. Ninguna
  pantalla pregunta por el id `efectivo`, por el id de un rol ni por el de un
  régimen.

(Cambio del 11-dic-2026: entran `costos`, `conteos`, `clientes`, `pagos`,
`limites`, `repetidos`, `compras`, `anulaciones`, `proveedores`,
`categorias`, `personas` y `negocio`; las compras salen de `gastos`; el costo
sale del producto; anular un gasto deja de cambiar su fila; la venta suma el descuento, el fiado, la variante y quién
atendió y cobró; el reverso suma la devolución parcial y el cambio. Cambio
del 10-dic-2026, a propuesta del lado A: antes, anular cambiaba la venta, que
tenía dos archivos que la escribían, y las filas no guardaban quién las hizo
ni el costo de cada línea. El mismo día se sumaron al núcleo `C.ahora()`, las
fechas del país, las píldoras y las barras.) (Cambio del 10-dic-2026: toda
lista de registros es una tabla, EX-29, y toda fecha dice «Hoy», «Ayer» o
día/mes/año, EX-19.)

### Lo que trae `datos.js`

Todo lo que puede variar por país, rubro, plan o negocio, nunca en un módulo:

| Dato | Qué es |
|---|---|
| `D.reglas` | Las reglas de RF-REG-01 que usa la maqueta, con su valor de fábrica y el interruptor del que dependen: `llevar-caja`, `controlar-stock`, `llevar-costo` y `usar-talla-color`, los cuatro en `false`; `limite-saldo` (apagado), `meta-mes` (sin meta), `mas-vendido` (10 prendas), `sin-vender` (30 días), `medidor-aviso` (80 %), `medidor-quien` (solo la dueña), `se-acaba` (2 o menos, con el stock), `tolerancia-caja` (S/ 0.50, con la caja), `venta-sin-stock` (se registra con aviso, con el stock) y lo que ve el vendedor (costo y ganancia, meta, lo que le deben y lo esperado antes de contar la caja: no) |
| `D.preguntas` | Las cuatro preguntas del registro, con su texto y la regla que encienden |
| `D.roles` | Dueña y vendedor o cajero, con sus permisos de RF-NEG-05. Un permiso que decide el panel dice su regla (`{ segun: 'vendedor-ve-costo' }`). El encargado y el contador no entran en la maqueta |
| `D.medios` | Efectivo, Yape y Plin, sin número de operación |
| `D.categoriasGasto` | Alquiler, luz y agua, internet y teléfono, pasajes, bolsas y empaques, sueldos y otros |
| `D.ejes` | Las tallas y los colores de fábrica de la plantilla de ropa y calzado |
| `D.regimenSimple` | Las categorías del Nuevo RUS con su tope, su cuota y su fecha, marcadas «Lo revisa un contador» |
| `D.guiaRuc` | Los pasos y los requisitos para sacar el RUC, con su fecha |
| `D.menu`, `D.listas`, `D.duenos` | El menú, con el permiso y la regla que pide cada fila y su nombre cuando la persona solo ve lo suyo; las pantallas que son tablas; y quién escribe cada colección, con la siembra a la vista |
| `D.filasPorPagina` | Cuántas filas lleva una página, el mismo número en todas las tablas (EX-29). Ninguna pantalla escribe el suyo |
| `D.tiposDeGasto` | Los tipos de lo que se paga, compra o gasto, cada uno con su nombre, su plural, su ícono y su tono. No es `D.categoriasGasto`, que dice en qué se gastó |
| `D.tintes`, `D.tintesDeCategoria` | La lista cerrada de tintes, cada uno con su clase `.tinte--<nombre>` en la propuesta de tokens de `estilo.css`, y el tinte de cada categoría de fábrica |
| `D.periodos` | Hoy, Semana, Mes, Todo y Fechas, en ese orden, cada uno con su `id`, su `nombre`, desde cuándo cuenta (`inicio`) y cómo se dice en una frase (`frase`, `fraseDe`); en Fechas, además, los nombres de Desde y Hasta y los textos de los calendarios. Ninguna pantalla escribe su lista ni su cuenta (EX-32). Cómo se dice un rango de días va en los datos del país (`D.paises`, `fecha.rango`) |
| `D.zonaHoraria`, el inicio de la semana y la forma de la fecha | Del país |
| `D.ejemplo` | La semilla y las respuestas del negocio de ejemplo |

### Lo que da `nucleo.js` (no se cambia sin acuerdo)

| Para qué | Función |
|---|---|
| Leer y escribir | `C.lista(col)`, `C.buscar(col, id)`, `C.guardar(col, fila)`, `C.nuevoId(col)`, `C.siguienteNumero(col)` |
| Quién la usa | `C.persona()`: la elegida en la barra de arriba. `C.puede('permiso')`: lo dice su rol en `D.roles` y, si es «según la regla», la regla que rige. Ninguna pantalla pregunta por el rol |
| Lo encendido | `C.regla('id')`: la que rige hoy, o la que regía en un momento (`C.regla('id', ms)`). Ninguna pantalla nombra a otra: cada fila de `D.menu` dice la regla y el permiso que pide, y el menú la muestra o la esconde con esos datos |
| La caja, para todos | `C.turnoAbierto()`, `C.ventasDelTurno(id)`, `C.reversosDelTurno(id)`, `C.pagosDelTurno(id)`, `C.gastosDelTurno(id)` (gastos y compras), `C.esperadoEnCaja(id)`: el fondo, más lo cobrado que cae en la caja (ventas, pagos de lo fiado y diferencias de los cambios), menos lo devuelto, lo gastado y lo comprado desde la caja, más las entradas y menos las salidas |
| Las ventas, para todos | `C.reversosDe(idVenta)`, `C.anulada(idVenta)`, `C.saldoDe(idVenta)`, `C.leDeben()`: los clientes con saldo y cuánto. `C.porResolver()`: el fiado vencido y las ventas sin stock |
| Gastos y compras, para todos | `C.anuladoGasto(id)`: si tiene una anulación activa. `C.tipoDeGasto(id)`: su tipo, de `D.tiposDeGasto`, con el que Gastos y compras, Reportes y la Caja lo nombran y lo dibujan |
| Lo que vende, para todos | `C.costoVigente(producto, variante)`: el último costo anotado, en `costos` o en una compra. `C.costoDeLinea(venta, linea)`: el congelado o, si no tenía, el que la completó. `C.stock(producto, variante)`: el último conteo más lo comprado y menos lo vendido después, con los reversos; `null` si no se contó desde que se encendió |
| Las cifras, para todos | `C.cobrado(desde, hasta, persona)`, por medio de cobro. `C.quedo(dia, persona)`: lo que le quedó por medio de cobro y lo que quedó por cobrar (RF-REP-07). `C.ganancia(desde, hasta)`: la cifra y cuántas prendas no tienen costo (RF-REP-06, RF-REP-09). Las usan el inicio, Reportes y el cierre de la caja |
| Plan y régimen | `C.tiene('funcion')`, `C.negocio()` |
| Medios de cobro | `C.medios()`: los prendidos, en su orden, solo para cobrar. `C.medio(id)` y `C.mediosTodos()`: cualquiera, también uno apagado. Lo ya cobrado (el cierre de la caja, los reportes, lo que le quedó y la devolución) recorre lo guardado en cada cobro, o `C.mediosTodos()`, nunca `C.medios()`. Ninguna pantalla pregunta `si el medio es efectivo`: lo que suma a la caja se pregunta por `caeEn`, el vuelto por `permiteVuelto` y si se puede apagar por `permiteApagar` |
| Importes | `C.porcentaje(centimos, porcentaje)`, `C.repartir(total, partes)`: en céntimos o en diezmilésimas, lo que reciba |
| Conexión | `C.enLinea()`: la maqueta la simula con «Sin internet» en la barra de arriba. La piden anular, devolver y cambiar (RF-REV-01), y con el stock encendido, anotar una compra y ajustar el stock (RF-CAT-09, RF-VEN-10). Vender, anotar un gasto y una compra sin stock no la piden |
| Fechas | `C.ahora()`, `C.inicioDelDia(ms)`, `C.inicioDeSemana(ms)`, `C.inicioDelMes(ms)`, con la zona horaria (`D.zonaHoraria`), el día en que empieza la semana y la forma de la fecha del país, que están en `datos.js`. El día se cuenta con `Intl.DateTimeFormat(…, { timeZone })`, nunca con `setHours`, `getDate()` ni restando 86 400 000 ms. Los datos de ejemplo arman cada momento con `C.haceDias(n, 'hh:mm')`, a esa hora del país |
| Pantallas | `C.ruta(id, { titulo, dibujar })`, `C.ir('#ruta')`, `C.alCambiar(fn)`. El menú es un dato (`D.menu`): `nucleo.js` lo dibuja y muestra cada fila según la regla y el permiso que ella misma declara; los módulos solo registran sus rutas |
| Piezas de pantalla | `C.modal(...)`, `C.confirmar(...)`, `C.avisar(texto)`, `C.vacio(...)`, `C.icono(nombre)`, `C.cifra(...)`, `C.avance(texto, parte, total)` (la meta y el medidor: el texto primero y la barra después, EX-21), `C.pestanas(grupo, opciones, elegida)`, `C.pildoras(...)`, `C.barras(...)`, `C.interruptor(...)` (Ajustes) y `C.tabla({ nombre, columnas, filas, pie, vacio })`, la única forma de dibujar una lista de registros (EX-29) |
| Tablas largas | `C.paginas(total, pagina, { uno, varios })`: la barra de páginas al pie de una tabla («51 a 100 de 1,480 ventas», «Anterior» y «Siguiente»); da la página, `desde`, `hasta` y su HTML, que se pasa a `C.tabla(..., { paginas })`. `D.filasPorPagina` (en `datos.js`): cuántas filas lleva una página, el mismo número en todas las tablas; ninguna pantalla escribe el suyo. Una tabla con páginas no lleva fila de total (EX-29) |
| Lo cobrado por medio | `C.tablaPorMedio(filas, opciones)`: «Cómo le pagaron», una tabla plegable con una fila por medio usado, con su ícono, en cuántas ventas y cuánto. Es la misma pieza en el Historial y en la Caja, así las cifras de arriba no crecen con los medios (EX-23) |
| Color de las categorías | `C.tinteDeCategoria(nombre)`: el tinte del cuadro de un producto, de `D.tintesDeCategoria`, o `null` si su categoría no tiene, y el cuadro va en gris |
| El rango de un período | `C.rangoDelPeriodo(id, fechas)` → `{ desde, hasta }` en ms, con `hasta` excluido, en días enteros de la zona del país: Hoy, Semana y Mes, de su inicio a las 00:00 de mañana; Todo, de `-Infinity` a `Infinity`; Fechas, de las 00:00 de Desde a las 00:00 del día después de Hasta. `fechas` es `{ desde, hasta }` en `AAAA-MM-DD`, el texto de los campos; si no vale, da `null`. Un registro cuenta si `desde <= fecha < hasta` |
| Los días de Fechas | `C.fechasDelPeriodo(id)` → `{ desde, hasta }` en `AAAA-MM-DD`: los días con que empiezan Desde y Hasta al elegir Fechas después de ese período. Hoy, de hoy a hoy; Semana, del primer día de la semana a hoy; Mes y Todo, del día 1 a hoy |
| El período en una frase | `C.frasesDelPeriodo(id, fechas, forma)` → «hoy», «esta semana», «este mes»; Todo, `null`; Fechas, con las fechas de `C.fecha` (EX-19): «del 01/12/2026 al 08/12/2026», «del 01/12/2026 a hoy», «el 05/12/2026», «hoy» o «ayer». Con `forma` `'de'`, para ir después de un nombre: «de esta semana», «del 05/12/2026». La pantalla la pone donde decía «esta semana» o «de esta semana» |
| Elegir el período | `C.elegirPeriodo({ nombre, ids, elegido, fechas, etiqueta })` → HTML: las píldoras de los períodos que pide la pantalla (`C.pildoras`, a todo el ancho y en una fila en el celular, `.pildoras--una-fila`; con cinco, en el celular cada una mide su nombre más una parte igual del resto y la elegida se rellena en su lugar, porque cinco partes iguales no dejan aire a «Semana» ni a «Fechas») y, con Fechas, un solo campo debajo (`[data-periodo-abrir]`, un botón con forma de campo, de 48 px) que dice el rango en cifras, «01/12/2026 - 11/12/2026», también hoy, como todo campo de fecha (EX-19). En la computadora, el campo va a la derecha de las píldoras; en la tableta y el celular, debajo. Al tocarlo se abren a la vez los dos calendarios de la base, Desde y Hasta (`[data-calendario]`), flotando sobre lo de abajo sin moverlo, con días de 36 px: lado a lado en la computadora; en el celular y la tableta, uno solo, con las píldoras Desde y Hasta arriba (`[data-periodo-lados]`), que pasa solo a Hasta después de elegir Desde. Cada uno en el mes de su día, con los días después de hoy apagados. Elegir Desde después de Hasta lleva Hasta a ese día, y al revés: el rango nunca queda al revés y no hay errores que decir. Se cierran con «Listo», Escape o al tocar fuera. Los títulos y los textos de los calendarios están en `D.periodos`, y la forma del campo, en `D.paises` (`fecha.rango.campo`). Pedido de la persona del 11-dic-2026: «Lo de las fechas solo debe ser un input» y «al presionar sobre ese único input debe abrirme los 2 al mismo tiempo». Al cambiar el período o un día, dispara en su contenedor el evento `periodo`, que burbujea, con `detail: { nombre, id, fechas }` (`fechas`, `null` si no es Fechas). La pantalla escucha `periodo` y nada más, guarda `id` y `fechas` en su vista y vuelve a la página 1 |
| Formato | `C.soles(centimos)`, `C.aCentimos(texto)`, `C.fecha(ms)`: «Hoy», «Ayer» o 08/12/2026, solo en tablas y fichas (EX-19). `C.fechaCompleta(ms)`: siempre 08/12/2026, para los campos y las frases con fecha, que tienen una clave para hoy y otra para los demás días. `C.hora(ms)`, `C.esc(texto)`. Ninguna pantalla arma una fecha por su cuenta |

(Cambio del 11-dic-2026: entran `C.persona`, `C.puede`, `C.regla` con su
momento, `C.pagosDelTurno`, `C.reversosDe` en lugar de `C.reversoDe`,
`C.anulada`, `C.saldoDe`, `C.leDeben`, `C.porResolver`, `C.anuladoGasto`,
`C.costoVigente`, `C.costoDeLinea`, `C.stock`, `C.sembrar`,
`C.cobrado`, `C.quedo`, `C.ganancia`, `C.porcentaje`, `C.repartir`,
`C.enLinea`, `C.avance` y `C.interruptor`. El mismo día, al revisar la
maqueta, entran `C.paginas`, `C.tablaPorMedio`, `C.tipoDeGasto`,
`C.tinteDeCategoria`, `C.rangoDelPeriodo`, `C.fechasDelPeriodo`,
`C.frasesDelPeriodo` y `C.elegirPeriodo`.)

**Las tablas** (EX-29). Las ventas, lo que le deben, los gastos, los que se
repiten, las compras, los productos, los movimientos de la caja, las líneas
de una venta y el detalle de cada reporte son tablas dibujadas con `C.tabla`.
Los medios de cobro, las categorías, los interruptores y el equipo de Ajustes
no: son listas cortas de filas con su botón. Las pantallas que son tablas
están en `D.listas`, en `datos.js` (`#ventas`, `#le-deben`, las tres pestañas
de `#gastos`, `#productos`, `#caja` y las cuatro pestañas de `#reportes`); no
las declara cada módulo. La revisión abre solo las que el menú muestra con lo
que está encendido: con la caja apagada, `#caja` no se abre.

`C.tabla({ nombre, columnas, filas, pie, vacio })`:

- `nombre`: el texto que nombra la tabla, su `caption`, escondido si la
  pantalla ya muestra ese título.
- `columnas`: `[{ clave, titulo, tipo }]`, con `tipo` `texto`, `fecha`,
  `importe`, `cantidad` o `estado`. El tipo decide el formato (`C.fecha`,
  `C.soles`) y la alineación: `importe` y `cantidad` van a la derecha, y su
  encabezado también. Ninguna pantalla pasa un valor ya formateado ni HTML.
  Una `fecha` va en un `<time datetime="AAAA-MM-DD">` y lleva su hora debajo,
  en la misma celda. Como mucho seis columnas: lo demás se ve al abrir el
  registro. (Cambio del 11-dic-2026: antes, cinco. El Historial suma la
  columna Estado, para que lo anulado se note, EX-29.)
- `filas`: `[{ id, abre, valores, anulada }]`. `abre` es la ruta del
  registro, o `null`, y entonces la fila no se toca (los movimientos de la
  caja no tienen pantalla propia). Una fila anulada sigue en la tabla con su
  estado «Anulada», con ícono y texto, y no suma. Una venta con devolución o
  cambio dice «Con devolución» o «Con cambio» y suma lo que quedó.
- `pie`: el total de cada columna de importes, de todas las filas que pasan
  el filtro, con «Total» en su primera celda. Solo en una tabla sin páginas:
  con páginas, el total va arriba, en su cifra (EX-29).
- `vacio`: lo que dice `C.vacio` si no hay filas (EX-14).
- De la más reciente a la más vieja, con `D.filasPorPagina` filas por página
  y Anterior y Siguiente.

Cada encabezado es `th scope="col"` y la primera celda de cada fila, `th
scope="row"`. Si la fila abre su registro, su primera celda lleva el enlace:
es lo que alcanza el teclado y lee el lector de pantalla. La parte que corre
de lado lleva `role="region"`, `tabindex="0"` y el nombre de la tabla. En
computadora y en celular, la primera columna queda fija, como mucho el 40 %
del ancho, con su texto en dos renglones si hace falta. En el celular queda
fija también, a la derecha, la columna del importe principal. La línea de una
columna fija es un borde, no una sombra. La cabecera mide `--size-table-header`
y cada fila, al menos `--size-table-row`. El color al pasar el puntero va
dentro de `@media (hover: hover)`. La tabla va directo en la pantalla o en la
pestaña, nunca dentro de otra tarjeta.

El diseño se toma de las tablas de la maqueta general
(`prototipos/erp/estilo.css`, «Tablas», y la columna fija de `.matriz`):
`.tabla-scroll`, `.tabla`, `.der` para los importes, `.doble` para una celda
de dos renglones y `tfoot` para el total. No se toman ni `.lista-cel`, que
cambia la tabla por tarjetas en el celular, ni `.col-ancha`, que esconde
columnas, ni sus medidas, que no son las de los tokens.

Las clases de `estilo.css` (botones, campos, tarjetas, filas, pestañas,
interruptores, avisos, cifras, barras de avance) son el catálogo: **un
componente, un diseño**. `.oculto` es lo que lee el lector de pantalla y no se
ve ni ocupa lugar; ninguna pantalla repite su receta. Ninguna pantalla escribe un color, un tamaño ni una
sombra; todo sale de `paquetes/tokens/generado/variables.css`. Si falta una
pieza, se pide al contrato, no se dibuja en el módulo. Los textos siguen la
skill `textos`: de usted, en palabras de dueña, sin jerga y sin el punto
medio como separador. Ningún texto nombra una autorización, un PIN ni un
número de operación (EX-27).

### Cómo se cambia el contrato

1. Quien la necesita abre una solicitud chica **solo** con ese cambio a los
   archivos comunes, y lo dice en la sincronización del día.
2. La revisa la otra persona y la une un administrador.
3. Los dos traen `main` a su rama antes de seguir.

Así nadie se sorprende con un cambio a lo que usa el otro.

## Cómo se trabaja sincronizado

- **Paso 0, la base común**, en una solicitud propia unida a `main` antes de
  partir: los archivos comunes, los nueve módulos de relleno y los datos de
  ejemplo de las veinte colecciones, con todo apagado de fábrica, el
  ejemplo con el costo encendido y los tres medios de fábrica. La arma una
  sesión de Claude que sigue este contrato tal cual, y la revisan la Persona
  A y la Persona B antes de unirla. Con los datos de ejemplo cada persona
  trabaja desde el primer día sin esperar a la otra: A vende productos de
  ejemplo aunque B no haya terminado Productos, y B cuadra la caja con ventas
  de ejemplo aunque A no haya terminado Vender. Si ya hay una base común
  empezada con el contrato del 10-dic-2026, se adapta a este; no se empieza
  de nuevo.
- **Una rama por persona** desde `main` (`claude/basico-venta` y
  `claude/basico-dinero`) y **una solicitud por módulo**, chica, en este
  orden: A, Vender, Ventas, Le deben, Inicio con la guía y Reportes; B,
  Ajustes con el registro, Gastos y compras, Productos y Caja. Los primeros
  son los del recorrido principal de la ola 1: crear el negocio, vender,
  anotar un gasto y ver el día.
- **Cada mañana**: traer `main` a su rama y correr las pruebas de los nueve.
- **Sincronización de 15 minutos al empezar el día**: qué se unió, qué cambio
  al contrato hace falta y qué bloquea.
- **La otra persona revisa** cada solicitud; la une un administrador.
- **Skills**: cada uno usa `pantalla`, `sistema-de-diseno` y `textos` en cada
  pantalla, como pide la regla 8 de `CLAUDE.md`, y `dinero-y-leyes` en el
  descuento, el reparto de una compra y el medidor.

### Las pruebas

Desde la raíz del repositorio, con sus puertos:

```bash
SERVIDOR=8141 PUERTO=9441 node prototipos/basico/pruebas/correr.mjs inicio pdv ventas ledeben reportes
```

```bash
SERVIDOR=8151 PUERTO=9451 node prototipos/basico/pruebas/correr.mjs ajustes caja gastos productos
```

Sin nombres corre todos. `--capturas` además saca cada pantalla en
computadora y en celular a `pruebas/capturas/`, como la dueña y como su
ayudante. Cada prueba nombra el requerimiento que cumple. La corrida falla
también si hay un error en la consola o si un archivo escribe una colección
que no es suya. Además, en computadora y en celular, abre cada pantalla de
`D.listas`, con sus pestañas, y falla en tres casos:

- La pantalla no muestra una tabla con un encabezado por columna, ni su
  pantalla vacía (EX-29).
- Una fecha de una tabla no va en un `<time datetime>`, o su texto no es
  «Hoy», «Ayer» o el día/mes/año de ese `datetime`, según `C.ahora()` y la
  zona del país (EX-19).
- En una tabla aparece «08/12/26», «mar 8-dic» o «8 de diciembre».

Chrome se abre con otra zona horaria (por ejemplo, `Asia/Tokyo`): «Hoy» tiene
que seguir siendo el día del país, no el del aparato. También falla:

- si no hay exactamente un medio con `permiteApagar: false`, activo y que cae
  en la caja;
- si un medio de fábrica pide el número de operación o tiene un monto por
  confirmar;
- si un módulo pregunta por el id de un rol, de un régimen, de un plan o del
  efectivo;
- si, con los cuatro interruptores apagados, alguna pantalla dice «caja»,
  «stock», «costo», «ganancia», «talla» o «color», salvo Ajustes y el
  registro, que los ofrecen, la tarjeta de El mes que explica cómo
  encender el costo para ver la ganancia (RF-REP-09), y un producto que ya
  tenía variantes (RF-REG-02);
- si un módulo escribe una colección que no es suya fuera de `C.sembrar()`.

## Los recorridos que se prueban juntos

Cuando los módulos están, se recorren de punta a punta
(`pruebas/recorridos.prueba.js`, de la base común):

1. **El primer día, sin caja** (la prueba de salida de la ola 1). Empezar de
   cero, saltar las preguntas, cargar 5 productos con nombre y precio, vender
   en efectivo y por Yape, anotar un gasto y ver el día: nada pide abrir una
   caja, la venta queda sin turno, Yape queda cobrado sin número de operación
   y Reportes dice cuánto le quedó por medio de cobro.
2. **Las preguntas** (RF-REG-02). Responder que sí al stock y que no a lo
   demás: solo el stock queda encendido, Productos pide contar antes de
   mostrar un saldo y ninguna pantalla habla de caja, costo, talla ni color.
3. **El día con caja.** Encender la caja en Ajustes, abrirla con S/ 100,
   vender en efectivo y por Yape, cobrar un pago de lo fiado en efectivo,
   cerrar la caja: lo esperado cuadra al céntimo, por medio de cobro, y la
   ganancia del día sale después de lo contado. Un gasto de S/ 20 en
   efectivo baja lo esperado sin preguntar; anulado después del cierre, sus
   S/ 20 vuelven al turno abierto y el cierre de antes no cambia. Con la caja abierta, Ajustes
   no deja apagarla y pide cerrarla primero. Al apagarla, las ventas de antes
   conservan su turno.
4. **Descuento** (RF-VEN-03). Un polo de S/ 35 con S/ 5 de descuento cobra
   S/ 30, a nombre de quien lo dio; 10 % a una blusa de S/ 59.90 descuenta
   S/ 5.99; S/ 1 a tres prendas de S/ 10 se reparte sin perder céntimos; S/ 40
   a un polo de S/ 35 no se deja.
5. **Fiado** (RF-VEN-07, RF-DAT-01). Una venta de S/ 200 con S/ 80 pagados
   pide el nombre y el celular del cliente y queda con S/ 120 por cobrar;
   «Le deben» la muestra; un pago de S/ 50 deja S/ 70 y cuenta en lo cobrado
   de ese día. Con un límite de S/ 300, una venta que lo pasa avisa y sigue.
6. **Devolver y cambiar** (RF-REV-01 a 03). De una venta de 2 polos se
   devuelve uno: el reverso queda enlazado, la venta no cambia, lo devuelto
   sale por un medio y los reportes lo restan el día del reverso. Un cambio
   por una prenda S/ 20 más cara cobra la diferencia. Con «Sin internet»,
   anular dice que necesita internet y que vender sigue funcionando. De una
   venta fiada no se devuelve más de lo cobrado: el saldo se cancela.
7. **Gastos y compras** (RF-CAJ-08 a 10). Un pasaje de S/ 15 por Yape resta
   de lo que le quedó por Yape. El alquiler de S/ 600 que se repite el día 5
   aparece ese día en el inicio, se confirma por S/ 650 y el mes siguiente
   recuerda S/ 600. Una compra de 30 polos por S/ 450 en efectivo resta S/ 450
   de lo que le quedó, no resta en la ganancia del mes y, con el costo
   encendido, deja el costo del polo en S/ 15.0000 para la venta siguiente.
   Un lote de S/ 100 entre 3 prendas da 33.3334, 33.3333 y 33.3333. Anulada,
   la compra deja de restar. Con el stock encendido y «Sin internet», anotar
   una compra pide conexión.
8. **La ganancia** (RF-REP-06, RF-REP-09). Tres polos de costo S/ 15 a S/ 35
   y un pantalón de costo S/ 40 a S/ 70: hoy ganó S/ 90.00, aunque hoy se
   anote el alquiler. Un producto sin costo deja la ganancia incompleta;
   al completar su costo en Productos, deja de serlo y la venta no cambia. Con
   el costo apagado, El mes muestra lo vendido y lo gastado y explica cómo
   encenderlo.
9. **La ayudante.** Rosa, vendedora, vende y anota un gasto. Su menú dice
   «Sus ventas» y «Sus reportes», con solo lo suyo; no ve Ajustes, Le deben,
   compras, costo, ganancia, meta ni el medidor, y el menú no se los ofrece.
   Con el stock encendido, ve la tarjeta de lo que se acaba; con la caja
   encendida, la abre y la cierra sin ver lo esperado. Cuando la dueña
   cambia la regla, Rosa ve el costo.
10. **El medidor** (RF-TRI-07, RF-TRI-08). Con S/ 3,600 vendidos en el mes,
    el inicio de la dueña dice cuánto vendió de los S/ 5,000 de la categoría
    1 y que con RUC pagaría S/ 20.00 al mes, con la barra al 72 %; a
    S/ 4,000 avisa; pasados los S/ 5,000 dice qué categoría le toca, vende
    sin ningún bloqueo y lleva a la guía del RUC. Sin compras anotadas, dice
    que mide solo lo vendido.
11. **Un producto nuevo.** Se crea en Productos, se vende y sale en «Lo más
    vendido». Desactivado, ya no se vende, pero la venta vieja lo sigue
    nombrando. Con la talla y el color encendidos, el siguiente nace con su
    nivel y sus variantes, y Lo más vendido lo abre por talla y color. Al
    apagarlos, ese producto se sigue vendiendo por talla y color.
14. **Por resolver** (RF-VEN-11). Una venta fiada con la fecha vencida y una
    venta sin stock salen en la tarjeta del inicio de la dueña, cada una con
    su acción.
12. **Medios de cobro** (RF-CAJ-01, RF-VEN-05). En Ajustes se agrega
    «Tarjeta», que cae en la cuenta, y se pone primera: sale primera al
    cobrar, se cobra con ella, los reportes la muestran y la caja no la suma;
    no acepta más que el total, porque no da vuelto. Se apaga Plin: deja de
    salir al cobrar y las ventas de antes lo siguen nombrando. El efectivo no
    tiene cómo apagarse, eliminarse ni cambiar de destino. Con Yape y Plin
    apagados, se cobra en efectivo sin elegir el medio. Ajustes no muestra el
    número de operación ni el monto por confirmar. «Empezar de cero» deja
    efectivo, Yape y Plin.
13. **Sin RUC.** Al cobrar no hay nada para imprimir ni compartir.

## Terminado es

- Navegable con los datos de ejemplo y con «Empezar de cero».
- Visto en computadora y en celular, en claro y en oscuro, como la dueña y
  como su ayudante.
- La venta simple en 3 toques y menos de 10 segundos (EX-09), contados desde
  Vender.
- Sus pruebas pasan, con el requerimiento nombrado, sin errores en la consola.
- Lo que la maqueta decidió sin requerimiento lleva «Propuesta» y está en
  «Lo que queda por decidir», al final de este archivo.
- Revisado por la otra persona.

## Calendario

Una sola estimación, con jornada completa de cada persona y ayudantes en
paralelo desde el primer día de módulos: la maqueta queda navegable y
revisada el mar 22-dic-2026, con el mié 23-dic de holgura. Es más larga que
la del 10-dic-2026 (vie 18-dic) porque la ola 1 suma cuatro pantallas y los
cuatro interruptores. Si la talla y el color pasan a una segunda tanda, se
gana un día.

| Día | Persona A | Persona B |
|---|---|---|
| vie 11-dic | La fundadora confirma la lista de «Lo que confirma la fundadora». Se une este plan | Lo mismo |
| lun 14-dic | Paso 0, la base común con el contrato de este plan: la arma una sesión de Claude y la revisan las dos personas; se une a `main` ese día | Lo mismo |
| mar 15-dic | Vender, con caja y sin ella, con descuento y fiado | Ajustes con el registro y el equipo |
| mié 16-dic | Ventas, con devolver y cambiar, y Le deben | Gastos y compras, con los que se repiten |
| jue 17-dic | Inicio con el medidor y la guía del RUC | Productos, con el costo y el stock |
| vie 18-dic | Reportes, con sus cuatro pestañas | Caja, y la talla y el color |
| lun 21-dic | Los catorce recorridos juntos y sus arreglos | Lo mismo |
| mar 22-dic | Recorrerla con la fundadora; escribir los requerimientos que faltan de su lado | Lo mismo |

### Con ayudantes en paralelo

Cada módulo es un archivo propio con su prueba propia, así que cada persona
puede repartir sus módulos entre ayudantes en paralelo desde el mar 15-dic.
Cada ayudante lee este archivo, toca solo su archivo y su prueba, y usa sus
puertos:

| Ayudante | Servidor | Chrome |
|---|---|---|
| A: Inicio, Vender, Ventas, Le deben, Reportes | 8141 a 8145 | 9441 a 9445 |
| B: Ajustes con el registro, Caja, Gastos y compras, Productos | 8151 a 8154 | 9451 a 9454 |

Dos corridas con el mismo puerto se pisan y las dos fallan. (Cambio del
11-dic-2026: antes, tres puertos por lado, del 8141 al 8146.)

## Lo que falta escribir en los requerimientos

Ya escrito el 10-dic-2026, en la ola 1: la caja opcional y apagada
(RF-CAJ-07), encender solo lo que se usa (RF-REG-02), los gastos, los que se
repiten y las compras (RF-CAJ-08 a 10), el stock como algo que se enciende
(RF-CAT-08), lo más vendido (RF-REP-08) y la pestaña de compras (RF-CAJ-10).

- Las tres cifras del inicio de la dueña (EX-07) en un negocio sin caja ni
  deudas con proveedores: la maqueta muestra lo que le deben y deja
  «cuánto tiene» y «cuánto debe» como «Propuesta»: A.
- Qué trae el plan Básico como derechos del plan (RF-PLA-02): común.
- Cómo se ve el cambio de quién usa el celular cuando la dueña y su ayudante
  comparten uno, con el PIN apagado (RF-NEG-07): A.

## Lo que sigue

- **Básico del Nuevo RUS**: el número de la boleta de talonario al cobrar,
  apagado de fábrica (RF-TRI-04), y el aviso de los topes del régimen
  (RF-TRI-05). Se suma en `D.regimenes` y en Vender.
- **Ola 6, de los planes pagados**: el tope de descuento por rol, las
  autorizaciones, Yape y Plin por confirmar con su número de operación,
  anotar para después sin conexión, el plazo de los cambios, varias cajas y
  el equipo de piso.
- **Básico con RUC**: la boleta y la factura electrónicas (ola 2).

## Lo que queda por decidir

Se llena mientras se construye: cada «Propuesta» de una pantalla, con su
archivo.

- `inicio.js`: las cifras «cuánto tiene» y «cuánto debe» del inicio de la
  dueña (arriba, «Lo que falta escribir»).
- `inicio.js`: el texto del medidor que pide RF-TRI-07 lleva tres importes
  (lo vendido, el tope y la cuota) en una tarjeta, y EX-21 pide una cifra por
  tarjeta. Se propone que la cuota vaya en la guía del RUC; mientras no se
  decida, la maqueta sigue a RF-TRI-07.
- `pdv.js`: qué dice el aviso del límite de saldo a un ayudante que no puede
  ver lo que le deben. Se propone «Este cliente pasa su límite», sin el
  saldo.

Lo que sigue es de la **versión aparte de la persona A**, del 11-dic-2026, que
trae todas las pantallas. Está hecha sobre el contrato del 10-dic-2026: una
bodega de ejemplo, la caja prendida de fábrica, una sola persona y seis
pantallas. Todavía no sigue lo que este plan pide desde el 11-dic-2026.

### El Punto de venta (`pdv.js`)

Cada una es una Propuesta de la maqueta, con su prueba en
`pruebas/pdv.prueba.js` (el número es el de `PRUEBAS-A.md`).

- **Los cinco valores de `D.puntoDeVenta`** (`datos.js`), que vivían escritos
  en `pdv.js` hasta la revisión del 11-dic-2026 (prueba 75):
  - «Lo que más vende» cuenta los últimos **30 días** y muestra hasta **12**
    productos (prueba 39).
  - La lista muestra hasta **40** productos; con más, dice cuántos hay y pide
    escribir (prueba 48).
  - El cobro en efectivo propone lo justo y **3** montos redondos, juntados
    con hasta **3** billetes iguales (prueba 40).
- **Cuántos toques:** una venta simple toma tres, con la caja apagada y con la
  caja abierta (pruebas 33 y 34).
- **El lector, Enter y Enter:** con el buscador vacío, Enter abre el cobro con
  el cursor en lo recibido y Enter lo confirma; un Enter sostenido o sobre el
  medio de pago no cobra (pruebas 44, 70 y 71).
- **Si la caja se cierra con una venta armada,** la venta sigue intacta, el
  cobro lleva a `#caja` y se cobra al abrir otra (prueba 38).
- **Lo que se toca dos veces:** un doble toque en «Cobrar» o en «Confirmar
  cobro» cuenta como uno, y el segundo no llega a lo que queda debajo (pruebas
  28, 72 y 73).
- **Deshacer:** quitar una línea y descartar la venta no preguntan y se
  deshacen; «Deshacer» no cruza de una venta cobrada a otra (pruebas 51b y
  74).
- **Lo recibido:** se acepta en cualquier formato; con dos medios va dentro
  del pago en efectivo (pruebas 24 y 79). ¿Redondear el efectivo cuando el
  total termina en 5 céntimos, que casi no circulan? Ningún requerimiento lo
  pide todavía.
- **Cómo se ve:** los productos en cuadros con el tinte de su categoría,
  «Lo que más vende» primero, los medios en píldoras de 48 (hasta seis; con
  más, una lista), el cobro en un panel o una hoja, la venta cobrada con una
  sola cifra (el vuelto) y «Pagar con dos medios» como enlace (pruebas 39,
  41, 47, 48, 51c, 53, 64, 65 y 69).
- **En el celular:** la barra con «La venta» y «Cobrar» siempre sobre el
  menú, también vacía; tocar un producto no mueve la lista; la venta cobrada
  tapa solo su título, el vuelto y «Nueva venta» (pruebas 43, 49, 51f y 59).
- **Avisos:** un número que no es un código y está en varios nombres no dice
  que no hay ninguno; un producto que se desactiva sale de la venta armada
  con un aviso (pruebas 76 y 77).

### Reportes (`reportes.js`)

Decidido por la persona A el 11-dic-2026 («Sí, aplícalas»), con sus pruebas
en `pruebas/reportes.prueba.js` (el número es el de `PRUEBAS-A.md`):

- **Lo cobrado explica la diferencia con el Historial.** Reportes resta lo
  anulado el día en que se anula (RF-REP-01) y el Historial no cuenta la
  venta anulada. Si en el período se anularon ventas de antes, la cifra lleva
  la nota «Restó S/ 20.00 de ventas de antes.», con su monto, siempre que
  pase: en negativo y en positivo, un solo texto para los dos (antes, solo en
  negativo y «Devolvió S/ 20.00 de ventas de antes.»). Esa nota va en lugar
  de la comparación, porque la cifra lleva un solo renglón: la nota explica
  por qué no coincide con el Historial, que sin ella parece un error, y el
  porcentaje mezclaría lo vendido en el período con lo devuelto de otro.
  Entra en un renglón a 1280 y a 375, con caja y sin ella (prueba 66).
- **La nota de la ganancia completa** dice «Cobrado sin el costo.». Se
  aprobó «Lo cobrado menos lo que costó.» si entraba en un renglón a 375, y
  si no, el texto más cercano que entre: ahí la nota tiene 139 px, esa frase
  mide 202, «Cobrado menos lo que costó.» 185 y «Cobrado menos costo.» 143;
  «Cobrado sin el costo.», 134 (prueba 36b). Antes, «Venta menos costo.».
- **Sin ventas en el período y con la caja abierta,** Ventas muestra igual
  «Debe haber en la caja», que no depende de las ventas. El mensaje
  «Todavía no hay ventas…» sigue primero; con la caja cerrada no hay cifras
  (pruebas 69 y 70).
- **La etiqueta «Incompleta» sigue dentro de la cifra de la ganancia,** junto
  al monto, porque avisa sobre esa misma cifra (prueba 36).

Hecho el 11-dic-2026 por la tarde, a pedido de la persona, con sus pruebas:

- **Lo más vendido sin la columna «Parte».** «En lo más vendido me causa
  confusión la columna "parte"». La tabla va por unidades y la parte era de
  lo cobrado; con 40 productos iba del 0 % al 6 %; y repetía «Lo cobrado»
  (EX-31). Quedan Producto, Unidades, Ganancia aproximada y Lo cobrado, a
  1280 y a 375. Por categoría la sigue llevando: son pocas filas y se lee
  (pruebas 57 y 71).
- **El período «Fechas», con Desde y Hasta.** «También debe existir uno
  personalizado donde aparecen 2 calendarios, uno desde y otro hasta».
  Reportes usa los períodos de la base, Hoy, Semana, Mes y Fechas, sin Todo,
  y las tres pestañas cuentan el rango elegido (prueba 72). Lo elegido sigue
  al cambiar de pestaña y al volver (76). Con Fechas, la cifra se compara
  con la misma cantidad de días justo antes: «12 % más que los 5 días
  antes», en un renglón a 375, y el lector de pantalla oye cuáles (73). Si
  el rango llega a hoy, los días de antes se cortan a la misma hora (74). Las
  barras siguen siendo los últimos siete días con cualquier período, como
  pide RF-REP-04 (75).

Propuesto el mismo día, para decidir:

- **«No hay ventas» para días que ya pasaron.** «Todavía no hay ventas»
  promete que puede cambiar. Con Fechas que no llegan a hoy, Ventas y Lo más
  vendido dicen «No hay ventas del 07/12/2026 al 08/12/2026», como el
  Historial (prueba 77).
- **Por día, solo con más de un día.** Con un período de un solo día, como
  Fechas de un día o Semana un lunes, la tabla por día tendría una fila igual
  a la cifra (EX-31): no sale. Antes no salía solo con Hoy (prueba 48).

### El menú de abajo del celular (`nucleo.js`, `estilo.css`)

- Cada lugar lleva el nombre de su fila (EX-22) en dos renglones de letra de
  13 px, y la barra mide unos 69 px; la del ERP mide 63 porque sus nombres son
  de una palabra. Llegar a 63 pide nombres más cortos para las pantallas
  («Vender», «Ventas», «Gastos»), que cambiarían también su título y su fila
  del menú: es una decisión de nombres, no de la barra.
- **Decidido por la persona A el 11-dic-2026** («Sí, aplícalas»): el menú de
  abajo queda con los nombres de hoy, porque coinciden con el título de cada
  pantalla (EX-22). La barra sigue en unos 69 px.

### La Caja (`caja.js`)

Cada una es una Propuesta de la maqueta, con su prueba en
`pruebas/caja.prueba.js` (entre comillas, el comienzo de su nombre).

- **El fondo que se sugiere:** el de la última caja; sin cajas anteriores, el
  campo empieza vacío y pide el monto. Por qué: el fondo suele repetirse de un
  día a otro, y sin cajas el programa no inventa un monto. La otra salida es
  un fondo de fábrica como regla del negocio, en Ajustes. Prueba: «el fondo
  que se sugiere es el de la última caja».
- **El tono de las flechas** de La cuenta de la caja: verde lo que entra y
  amarillo lo que sale, con su signo al lado, como los mosaicos de toda la
  maqueta. Por qué: restar no es un error, y el rojo queda para lo que sí lo
  es (EX-18). Prueba: «en La cuenta de la caja, la flecha de lo que entra».
- **La dirección de antes, `#caja/<caja>`:** abre el cierre de esa caja en su
  dirección nueva, `#caja/anteriores/<caja>`. Por qué se queda: son pocas
  líneas y sirve para los enlaces guardados y las capturas de las revisiones;
  ninguna pantalla la arma ya. Si al terminar la maqueta nadie la usa, se
  quita con su prueba. Prueba: «la dirección de antes».
- **Lo contado no se pierde:** si la ventana del cierre se cierra sin querer
  (un toque fuera de ella, Escape), al volver a abrirla sigue escrito; se
  olvida al cerrar la caja. Por qué: la base cierra cualquier ventana al tocar
  el fondo, y en el cierre es donde más cuesta. La otra salida, que la base
  deje ventanas que no se cierran al tocar el fondo, es de `nucleo.js`.
  Prueba: «si la ventana del cierre se cierra sin querer».
- **Guardar lo que debía haber al cerrar** (sin hacer todavía): hoy el cierre
  de una caja anterior vuelve a calcular lo esperado con los datos de hoy, y
  Cajas anteriores lo calcula fila por fila leyendo todas las ventas. Que el
  turno guarde al cerrarse lo que debía haber, por medio, deja fijo el cierre
  (RF-CAJ-04) y la lista cuesta lo mismo con un año de ventas. Pide un campo
  nuevo en «turnos» y un acuerdo en el contrato. Sin prueba todavía.

Decidido en la revisión independiente del 11-dic-2026 (parte 3):

- **Contar primero, sin ver lo esperado:** se quitó. RF-CAJ-04 lo pide para
  el cajero que no es encargado; en el Básico hay una sola persona, la dueña
  (decisión 7), y «Debe haber en la caja» ya está al pie de La cuenta de la
  caja, a un toque. El cierre muestra lo que debe haber desde la primera
  ventana y, con dos medios en la caja, lo de cada uno junto a su campo.
  Cuando haya roles, la primera ventana y el pie siguen la regla de RF-CAJ-04
  por rol. Prueba: «al cerrar, la dueña ve lo que debe haber».
- **Por decidir: el cierre en una sola ventana.** La revisión propone una sola,
  con la diferencia en vivo. Quedan dos, contar y ver la cuenta, porque cerrar
  no se deshace y la segunda muestra la diferencia, pide qué pasó y deja
  contar de nuevo; además el recorrido de `pruebas/pdv.prueba.js` cierra con
  «Ver la cuenta». Se decide con la fundadora al recorrer la maqueta.
  La persona A decidió el 11-dic-2026 («Sí, aplícalas») que sigan las dos
  ventanas: primero se cuenta y después se ve la cuenta. **Pregunta para la
  fundadora:** ¿lo quiere en una sola ventana?

Las cinco decisiones que quedaron abiertas al rehacer la Caja, con el juicio
de esa revisión y lo que se hizo:

- **(a) La fila de las ventas, bruta, y cada devolución en su fila:** sí. Es
  la única forma de que una caja cerrada no cambie cuando después se anula una
  de sus ventas. Además, lo cobrado en una caja ya no resta lo devuelto de una
  venta de otra caja (`C.esperadoEnCaja`).
- **(b) «Ventas en la caja»:** cambiado por los medios de la caja en que se
  cobró, desde los datos («Ventas en Efectivo»), con «2 ventas, 1 anulada»
  debajo.
- **(c) El cierre de una caja anterior con la misma tabla:** sí. La fecha va
  una vez, en el título, y la tabla ya no se aplasta en la ventana.
- **(d) `#caja/<caja>`:** se queda, como Propuesta (arriba).
- **(e) La página de Cajas anteriores se conserva al abrir y cerrar un
  cierre:** sí, como está. El primer «Atrás» después de cerrar un cierre
  vuelve a la caja.

Y dos que no son de `caja.js`:

- **La movilidad, ¿salida o gasto?** «Movilidad» se ofrece como motivo de
  salida (`D.motivosCaja`, en `datos.js`) en la ventana que dice que una
  salida no es un gasto, y es también una categoría de gasto. Como salida no
  cuenta en Reportes. RF-CAJ-03 la pone de ejemplo de salida: la duda es del
  requerimiento. Hay que elegir un camino y quitarla de una de las dos listas.
- **«Otro» se reconoce por su texto** al tocarlo entre los motivos: pide una
  marca en `D.motivosCaja` (`datos.js`) para no comparar palabras.

### Gastos y compras (`gastos.js`)

Cada una es una Propuesta de la maqueta, con su prueba en
`pruebas/gastos.prueba.js` (entre comillas, el comienzo de su nombre).

- **Los períodos son los de la base** (pedido de la persona del 11-dic-2026,
  «también debe existir uno personalizado donde aparecen 2 calendarios, uno
  desde y otro hasta»): Hoy, Semana, Mes, Todo y Fechas, como en el
  Historial; de fábrica, Mes. Con Fechas, la franja, las píldoras de tipo, la
  tabla, su título y la barra de páginas cuentan solo de Desde a Hasta, y la
  frase sale de la base: «Lo que pagó del 01/12/2026 al 05/12/2026», «Pagos
  del 05/12/2026». Pruebas: «con Fechas del 01/12/2026 al 05/12/2026» y «con
  Fechas de un solo día».
- **Lo recién guardado fuera de Desde y Hasta:** la lista pasa al primer
  período, del más corto al más largo, que lo trae (Hoy, Semana, Mes o Todo),
  como ya hacía con los demás; si cae dentro, sigue en Fechas con sus días.
  Por qué: lo guardado se ve sin buscarlo (revisión independiente del
  11-dic-2026, parte 2, M3). La otra salida es estirar Desde o Hasta hasta ese
  día y quedarse en Fechas: guarda el modo elegido, pero cambia sus días sin
  que la persona lo pida. Prueba: «con Fechas, un pago guardado fuera de esos
  días se ve».

### Los calendarios de «Fechas» (`nucleo.js`)

- **Tocar fuera de los calendarios los cierra, y ese mismo toque también hace lo
  suyo.** Si la persona toca una venta de la lista para cerrarlos, la venta se
  abre. Se deja así porque es un toque menos para quien ya eligió sus días y
  sigue con otra cosa. La otra salida es que el primer toque solo cierre: evita
  abrir algo sin querer, pero obliga a tocar dos veces. Para cerrar sin tocar
  nada más están «Listo», el campo y la tecla Escape. Lo encontró la segunda
  revisión independiente del 11-dic-2026, 9.
