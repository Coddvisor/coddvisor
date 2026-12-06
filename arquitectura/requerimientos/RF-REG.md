# RF-REG Reglas de la tienda

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-REG-01 Un solo panel de reglas de la tienda

Ola: 0 y 1

**La regla.** Todas las reglas que cada tienda maneja a su manera están en un
solo panel. Cada regla es un dato con fecha, nace con un valor de fábrica y el
dueño la cambia cuando quiera. Ninguna regla de tienda vive en el programa. Las
reglas como datos son de la ola 0, y la pantalla del dueño, de la ola 1.

**De fábrica.** Las reglas de hoy y su valor de fábrica están en la tabla de
abajo. Las cambia el dueño. El encargado de sede ve el panel, pero no lo cambia.

| Regla | De fábrica | Requerimiento | Nota |
|---|---|---|---|
| Cobro por billetera o transferencia | Cobrado al registrar; por Yape, desde S/ 200 queda por confirmar | RF-VEN-06 |  |
| Monto desde el que un cobro por Yape queda por confirmar | S/ 200 | RF-VEN-06 |  |
| Venta con saldo por cobrar | Con fecha y sin permiso | RF-VEN-07 |  |
| Límite de saldo por cliente | Apagado; si se enciende y una venta lo pasa, avisa o pide permiso | RF-VEN-07 |  |
| Número de la boleta de talonario | Apagado | RF-TRI-04 |  |
| Aviso de régimen | Solo al dueño | RF-TRI-05 |  |
| Venta sin stock con la prenda en la mano | Se registra con aviso | RF-CAT-10 |  |
| Pasar el tope de descuento | PIN del encargado | RF-VEN-04 |  |
| Anular | PIN del encargado | RF-VEN-04 |  |
| Tope de descuento del vendedor | 10 % | RF-VEN-03 |  |
| Devolver dinero | PIN del encargado | RF-REV-04 | Propuesto |
| Plazo para cambios | 7 días | RF-REV-04 |  |
| Tolerancia de diferencia en caja | S/ 0.50 en efectivo | RF-CAJ-04 |  |
| El cajero ve lo esperado antes de contar | No; el dueño lo cambia por rol | RF-CAJ-04 |  |
| El vendedor ve costo y ganancia | No | RF-NEG-05 |  |
| Pasar el cupo de cajas del plan | Deja abrir y avisa al dueño | RF-PLA-02 | Propuesto |
| Meta del mes | Sin meta | RF-REP-05 |  |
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
