# RNF-INT Exactitud del dinero y del stock

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RNF-INT-01 Todo junto o nada

Ola: 1

**La regla.** La venta, la salida de stock, la entrada de caja y el asiento se
guardan juntos o no se guarda ninguno.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Prueba que corta la operación a la mitad y comprueba que no quedó nada
  guardado.

## RNF-INT-02 Nada se borra

Ola: 0

**La regla.** Nada se borra. Un error se corrige con un movimiento inverso que
queda a la vista.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Dado un movimiento guardado, cuando alguien intenta borrarlo o editarlo,
  entonces la base de datos no lo deja.

## RNF-INT-03 Importes exactos y con su moneda

Ola: 0

**La regla.** Cada importe es un decimal exacto de cuatro decimales y lleva su
moneda. Nada redondea en silencio, y la base rechaza una fracción que la moneda
no tiene.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Pruebas de reparto y de suma: todo cuadra al céntimo.
- Dado un importe en soles con una fracción que el sol no tiene, cuando se
  guarda, entonces la base lo rechaza.

## RNF-INT-04 Dos cajas y la última prenda

Ola: 1

**La regla.** Si dos cajas, o dos aparatos que venden en la misma caja, venden
la última prenda en el mismo segundo, ninguna venta se pierde ni se duplica.
(Cambio del 10-dic-2026: antes decía solo dos cajas; en la ola 1, los
ayudantes venden desde su celular.)

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Prueba con dos cajas a la vez en el motor real de la base: las dos ventas
  quedan, una sola vez cada una.

## RNF-INT-05 Los saldos salen de sus movimientos

Ola: 0

**La regla.** Los saldos de stock y de caja se pueden reconstruir desde sus
movimientos.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Prueba nocturna que recalcula los saldos desde los movimientos y los compara
  con los guardados.
