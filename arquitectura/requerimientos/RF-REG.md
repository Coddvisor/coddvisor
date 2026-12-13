# RF-REG Reglas de la tienda

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-REG-01 Un solo panel de reglas de la tienda

Ola: 0 y 1

**La regla.** Todas las reglas que cada tienda maneja a su manera están en un
solo panel. Cada regla es un dato con fecha, nace con un valor de fábrica y el
dueño la cambia cuando quiera. Ninguna regla de tienda vive en el programa. Las
reglas como datos son de la ola 0, y la pantalla del dueño, de la ola 1.
(Cambio del 9-dic-2026, a pedido de la fundadora: antes, pasar el tope de
descuento y anular pedían desde el primer día el PIN del encargado, y para
devolver dinero ese PIN estaba propuesto. La tabla suma tres reglas: aceptar
un cambio fuera de plazo y las dos del PIN. Es lo que dice EX-27 en
`../bases/04-experiencia.md`.) (Cambio del 10-dic-2026: la tabla suma llevar
la caja, que cada negocio prende o apaga, RF-CAJ-07, y los medios de cobro,
RF-CAJ-01, y el monto por confirmar pasa a ser de cada medio que pide número
de operación; antes, la tabla no tenía esas dos filas y el monto era solo de
Yape.) (Cambio del 10-dic-2026, decisión de la fundadora: la tabla suma lo
que se enciende y se apaga (RF-REG-02), el medidor del régimen, las
categorías de gastos y lo más vendido, y la nota dice qué reglas son de la ola
6 o rigen solo con algo encendido.) (Cambio del 11-dic-2026: antes, la tabla no
tenía las reglas de la constancia de registrar, RF-CST, que entran en la ola
3.) (Cambio del 12-dic-2026: antes, la tabla no tenía cuánto dura la sesión de
cada rol, RF-NEG-13.) (Cambio del 12-dic-2026, a pedido de DN, y lo confirma el
administrador que une la solicitud del plan de la caja: la tabla suma los
motivos de la caja, y el cajero ve lo esperado antes de contar; antes, no lo
veía.)

**De fábrica.** Las reglas de hoy y su valor de fábrica están en la tabla de
abajo. Lo que hace esperar a otra persona, su autorización o su PIN, viene
apagado: se hace y queda anotado, y el dueño lo prende cuando quiera. Las
cambia el dueño. El encargado de sede ve el panel, pero no lo cambia.

| Regla | De fábrica | Requerimiento | Nota |
|---|---|---|---|
| Medios de cobro: cuáles están prendidos, en qué orden y dónde cae su dinero | Efectivo, Yape y Plin, prendidos y en ese orden. El efectivo cae en la caja, no se apaga y es el único que da vuelto; Yape y Plin, en la cuenta del dueño | RF-CAJ-01 | El orden, propuesto |
| Cobro por un medio que pide número de operación | Cobrado al registrar; por Yape o Plin, desde S/ 200 queda por confirmar | RF-VEN-06 | Ola 6 |
| Monto desde el que un cobro queda por confirmar, en cada medio que pide número de operación | S/ 200 en Yape y en Plin | RF-VEN-06 | Ola 6 |
| Venta con saldo por cobrar | Con fecha y sin permiso | RF-VEN-07 |  |
| Límite de saldo por cliente | Apagado; si se enciende y una venta lo pasa, avisa | RF-VEN-07 | Pedir permiso, ola 6 |
| Número de la boleta de talonario | Apagado | RF-TRI-04 |  |
| Aviso de régimen | Solo al dueño | RF-TRI-05 |  |
| Medidor del régimen: a quién más le llega y en qué porcentaje avisa | Solo al dueño; avisa al 80 % | RF-TRI-07 |  |
| Venta sin stock con la prenda en la mano | Se registra con aviso | RF-CAT-10 | Si controla stock |
| Pasar el tope de descuento | No se pide, queda anotado | RF-VEN-04 | Ola 6 |
| Anular | No se pide, queda anotado | RF-VEN-04 | Ola 6 |
| Tope de descuento del vendedor | 10 % | RF-VEN-03 | Ola 6 |
| Devolver dinero | No se pide, queda anotado | RF-REV-04 | Ola 6 |
| Plazo para cambios | 7 días | RF-REV-04 | Ola 6 |
| Aceptar un cambio fuera de plazo | No se pide, queda anotado | RF-REV-04 | Ola 6 |
| PIN para cambiar quién vende | Apagado | RF-NEG-07 |  |
| Cuánto aguanta sin uso la sesión de cada rol | Dueño, encargado y contador: 12 horas. Vendedor o cajero: 7 días | RF-NEG-13 | Solo se acorta |
| PIN de quien autoriza | Apagado | RF-VEN-04 | Ola 6 |
| Llevar la caja: abrirla con su fondo, anotar sus entradas y salidas y cerrarla | Apagada | RF-CAJ-07 |  |
| Tolerancia de diferencia en caja | S/ 0.50 en efectivo | RF-CAJ-04 | Si lleva la caja |
| El cajero ve lo esperado antes de contar | Sí; el dueño se lo puede ocultar | RF-CAJ-04 | Si lleva la caja |
| El encargado anota la plata que pone o saca el dueño | No | RF-CAJ-12 |  |
| El vendedor vende solo con el monto | Sí | RF-VEN-13 |  |
| Motivos de lo que entra y de lo que sale de la caja | Entra: sencillo para el vuelto, dinero de la casa y otro. Sale: para la casa, depósito al banco y otro | RF-CAJ-03 | Si lleva la caja |
| El vendedor ve costo y ganancia | No | RF-NEG-05 |  |
| Pasar el cupo de cajas del plan | Deja abrir y avisa al dueño | RF-PLA-02 | Propuesto |
| Meta del mes | Sin meta | RF-REP-05 |  |
| Controlar stock | Apagado | RF-REG-02 |  |
| Llevar costo y ganancia | Apagado | RF-REG-02 |  |
| Usar talla y color | Apagado | RF-REG-02 |  |
| Categorías de gastos | Alquiler, luz y agua, internet y teléfono, pasajes, bolsas y empaques, sueldos y otros | RF-CAJ-08 |  |
| Lo más vendido: cuántas prendas muestra y desde cuántos días una prenda está «sin vender» | 10 prendas; 30 días | RF-REP-08 |  |
| Días de atención de cada sede | Lunes a sábado | RF-CST-03 | Ola 3 |
| Feriados regionales de cada sede | Ninguno; los del país vienen solos | RF-CST-03 | Ola 3 |
| Días cerrados | Ninguno; se declaran antes o hasta el día siguiente | RF-CST-03 | Ola 3 |
| Días para cumplir la semana | Un día menos que los que atiende la sede, nunca menos de 1 | RF-CST-03 | Ola 3 |
| Hora de la sede | La de su país | RF-CST-02 | Ola 3 |
| Hora de corte de la jornada de cada sede | 5:00 | RF-CST-02 | Ola 3; si lleva la caja |
| Reconocimientos (la semana, los primeros pasos y la meta de constancia) | Encendidos | RF-CST-07 | Ola 3 |
| Detalle de la constancia por persona | Apagado | RF-CST-07 | Ola 3 |
| Meta de constancia del mes | Sin meta | RF-CST-05 | Ola 3 |
| Hora de cierre de cada sede para el aviso | La que se aprende de sus cierres | RF-CST-06 | Ola 3 |
| Avisos de cierre, de la semana y de primeros pasos | Encendidos | RF-CST-06 | Ola 3 |
| Aviso de lo que se está acabando | 2 o menos por talla y color | RF-CAT-11 | Si controla stock |
| El vendedor ve la meta del mes | No | RF-NEG-05 | Propuesto |
| El vendedor ve lo que le deben los clientes | No | RF-NEG-05 | Propuesto |

**Casos que cubre su prueba:**

- Dado que el dueño cambia una regla, entonces la regla nueva rige desde ese
  momento y lo hecho antes conserva la regla que tenía (RNF-CFG-02).
- Dado un encargado de sede, cuando abre el panel, entonces puede verlo pero no
  cambiarlo.
- Dado que una tienda pide una regla nueva, entonces se agrega como dato con su
  valor de fábrica, sin tocar las pantallas de venta.

## RF-REG-02 Encender solo lo que usa

Ola: 1

**La regla.** El negocio usa solo lo que necesita. Cuatro cosas se encienden y
se apagan: llevar la caja (RF-CAJ-07, con sus propias reglas), controlar stock (RF-CAT-08), llevar costo y ganancia (RF-CAT-09 y
RF-REP-01) y usar talla y color (RF-CAT-01). Lo apagado no aparece en ninguna
pantalla, ni en el panel de reglas sus propias reglas. Al registrarse, el dueño
responde pocas preguntas en palabras de dueño, una por cada cosa («¿Quiere
saber cuántas prendas le quedan?»), y con sus respuestas se enciende lo que
pidió; puede saltarlas y todo queda apagado. Después lo cambia cuando quiera en
el panel de reglas. Apagar algo no borra nada: lo guardado se conserva y
vuelve a verse al encenderlo. El stock que se apagó no siguió las ventas, así
que al encenderlo de nuevo se cuenta otra vez (RF-CAT-08). Apagar la talla y
el color no quita las variantes de los modelos que ya las tienen: se siguen
vendiendo por talla y color, y solo los modelos nuevos nacen sin variantes.
Cargar una hoja de cálculo con stock o con tallas y colores (RF-CAT-03)
ofrece encender lo que hace falta. Cada interruptor es un dato con fecha, como toda
regla (RF-REG-01), y lo que se hizo antes de un cambio conserva lo que regía.
Es lo que hace que una persona que nunca usó un sistema deje el cuaderno sin
complicarse. (Requerimiento nuevo del 10-dic-2026, decisión de la fundadora.)

**De fábrica.** Las cuatro apagadas: un producto es un nombre y un precio, se
vende sin contar stock, sin costo y sin abrir caja. Las cambia el dueño.

**Casos que cubre su prueba:**

- Dado una dueña que se registra y responde que sí quiere saber cuántas
  prendas le quedan y que no a lo demás, entonces queda encendido solo el
  stock.
- Dado una dueña que salta las preguntas, entonces las cuatro quedan apagadas
  y puede vender en seguida.
- Dado la caja apagada, entonces ninguna pantalla pide abrirla ni cerrarla, y
  las reglas de la caja no aparecen en el panel.
- Dado el stock encendido con movimientos, cuando la dueña lo apaga, vende 5
  polos y lo vuelve a encender, entonces los movimientos de antes siguen ahí,
  y el sistema le pide contar cada prenda antes de mostrar un saldo.
- Dado un modelo con tallas y colores, cuando la dueña apaga la talla y el
  color, entonces ese modelo se sigue vendiendo por talla y color, y el
  siguiente modelo que crea nace sin variantes.
- Dado la talla y el color apagados, cuando la dueña carga una hoja con una
  columna de talla, entonces el sistema le ofrece encenderlos antes de
  guardar.
- Dado que la dueña enciende la caja a mediodía, entonces las ventas de la
  mañana no quedan en ninguna caja, y las siguientes sí, desde que la abre.
- Dado un ayudante, cuando abre el panel de reglas, entonces no puede cambiar
  lo que está encendido.
- Dado que mañana se agrega otra cosa para encender, entonces se agrega como
  dato con su valor de fábrica, sin tocar las pantallas de venta (RNF-CFG-01).

## RF-REG-03 Encender y apagar módulos

Ola: 0

**La regla.** Coddvisor es configurable por completo: cada negocio enciende o
apaga cada módulo (por ejemplo, tesorería) en Ajustes, en el panel de reglas
(RF-REG-01). Un módulo apagado no aparece en ningún menú ni pantalla, sin
candados ni avisos de que existe. Apagarlo no borra nada y no detiene lo que
otros módulos necesitan de él: con tesorería apagada se sigue cobrando con
los medios del negocio (RF-CAJ-01), y al encenderla se ven los mismos, sin
perder nada. Qué módulos existen y cuáles se pueden apagar son datos, no
nombres escritos en el programa. Cada cambio es un dato con fecha, como toda
regla (RNF-CFG-02). Solo el dueño lo cambia (RF-NEG-05). Lo que el plan no
trae no aparece, como dice RF-PLA-02. Tesorería no se apaga con una caja
abierta (RF-CAJ-07): el sistema dice quién la abrió y pide cerrarla antes.
(Requerimiento nuevo del 11-dic-2026, a pedido de DN.) (Cambio del
12-dic-2026, a pedido de DN, y lo confirma el administrador que une la
solicitud del plan de la caja: antes, apagar tesorería no miraba la caja.)

**De fábrica.** Qué módulos vienen encendidos es un dato de cada plan, que
Coddvisor cambia sin tocar el programa. En el plan Básico, el gratuito,
tesorería viene encendida.

**Casos que cubre su prueba:**

- Dado un negocio nuevo del plan Básico, entonces tesorería está
  encendida y la dueña ve sus medios de cobro en Ajustes.
- Dado que la dueña apaga tesorería, entonces ningún menú ni pantalla la
  muestra, y vende igual con efectivo, Yape y Plin.
- Dado tesorería apagada, cuando la dueña la vuelve a encender, entonces ve
  sus medios tal como estaban.
- Dado un módulo que no se puede apagar, entonces Ajustes no ofrece apagarlo.
- Dado una caja abierta, cuando la dueña intenta apagar tesorería, entonces no
  se apaga, y el sistema dice quién la abrió y que primero hay que cerrarla.
- Dado que Coddvisor cambia qué módulos trae encendidos un plan, entonces los
  negocios que se abren después nacen así, y los de antes no cambian.
- Dado un encargado o un vendedor, entonces no ve cómo encender ni apagar un
  módulo, y no puede hacerlo.
