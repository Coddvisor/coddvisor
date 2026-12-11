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
`../bases/04-experiencia.md`.) (Cambio del 11-dic-2026: antes, la tabla no
tenía las reglas de la constancia de registrar, RF-CST, que entran en la ola
3.)

**De fábrica.** Las reglas de hoy y su valor de fábrica están en la tabla de
abajo. Lo que hace esperar a otra persona, su autorización o su PIN, viene
apagado: se hace y queda anotado, y el dueño lo prende cuando quiera. Las
cambia el dueño. El encargado de sede ve el panel, pero no lo cambia.

| Regla | De fábrica | Requerimiento | Nota |
|---|---|---|---|
| Cobro por billetera o transferencia | Cobrado al registrar; por Yape, desde S/ 200 queda por confirmar | RF-VEN-06 |  |
| Monto desde el que un cobro por Yape queda por confirmar | S/ 200 | RF-VEN-06 |  |
| Venta con saldo por cobrar | Con fecha y sin permiso | RF-VEN-07 |  |
| Límite de saldo por cliente | Apagado; si se enciende y una venta lo pasa, avisa o pide permiso | RF-VEN-07 |  |
| Número de la boleta de talonario | Apagado | RF-TRI-04 |  |
| Aviso de régimen | Solo al dueño | RF-TRI-05 |  |
| Venta sin stock con la prenda en la mano | Se registra con aviso | RF-CAT-10 |  |
| Pasar el tope de descuento | No se pide, queda anotado | RF-VEN-04 |  |
| Anular | No se pide, queda anotado | RF-VEN-04 |  |
| Tope de descuento del vendedor | 10 % | RF-VEN-03 |  |
| Devolver dinero | No se pide, queda anotado | RF-REV-04 |  |
| Plazo para cambios | 7 días | RF-REV-04 |  |
| Aceptar un cambio fuera de plazo | No se pide, queda anotado | RF-REV-04 |  |
| PIN para cambiar quién vende | Apagado | RF-NEG-07 |  |
| PIN de quien autoriza | Apagado | RF-VEN-04 |  |
| Tolerancia de diferencia en caja | S/ 0.50 en efectivo | RF-CAJ-04 |  |
| El cajero ve lo esperado antes de contar | No; el dueño lo cambia por rol | RF-CAJ-04 |  |
| El vendedor ve costo y ganancia | No | RF-NEG-05 |  |
| Pasar el cupo de cajas del plan | Deja abrir y avisa al dueño | RF-PLA-02 | Propuesto |
| Meta del mes | Sin meta | RF-REP-05 |  |
| Días de atención de cada sede | Lunes a sábado | RF-CST-03 | Ola 3 |
| Feriados regionales de cada sede | Ninguno; los del país vienen solos | RF-CST-03 | Ola 3 |
| Días cerrados | Ninguno; se declaran antes o hasta el día siguiente | RF-CST-03 | Ola 3 |
| Días para cumplir la semana | Un día menos que los que atiende la sede, nunca menos de 1 | RF-CST-03 | Ola 3 |
| Hora de la sede | La de su país | RF-CST-02 | Ola 3 |
| Hora de corte de la jornada de cada sede | 5:00 | RF-CST-02 | Ola 3 |
| Reconocimientos (la semana, los primeros pasos y la meta de constancia) | Encendidos | RF-CST-07 | Ola 3 |
| Detalle de la constancia por persona | Apagado | RF-CST-07 | Ola 3 |
| Meta de constancia del mes | Sin meta | RF-CST-05 | Ola 3 |
| Hora de cierre de cada sede para el aviso | La que se aprende de sus cierres | RF-CST-06 | Ola 3 |
| Avisos de cierre, de la semana y de primeros pasos | Encendidos | RF-CST-06 | Ola 3 |
| Aviso de lo que se está acabando | 2 o menos por talla y color | RF-CAT-11 |  |
| El vendedor ve la meta del mes | No | RF-NEG-05 | Propuesto |
| El vendedor ve lo que le deben los clientes | No | RF-NEG-05 | Propuesto |

**Casos que cubre su prueba:**

- Dado que el dueño cambia una regla, entonces la regla nueva rige desde ese
  momento y lo hecho antes conserva la regla que tenía (RNF-CFG-02).
- Dado un encargado de sede, cuando abre el panel, entonces puede verlo pero no
  cambiarlo.
- Dado que una tienda pide una regla nueva, entonces se agrega como dato con su
  valor de fábrica, sin tocar las pantallas de venta.
