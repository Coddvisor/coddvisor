# RF-REV Reversos: cambio, devolución y anulación

Cambiar, devolver y anular son una sola operación con dos decisiones: qué parte
de la venta se revierte y con qué se liquida. Las condiciones las pone cada
tienda.

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-REV-01 Una sola operación de reverso

Ola: 1

**La regla.** El cambio, la devolución y la anulación son una sola operación, el
reverso de venta, que sigue las reglas de cada negocio.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una venta de 2 polos, cuando el cliente cambia uno de talla, entonces ese
  polo vuelve al stock y sale la prenda nueva, los dos enlazados a la venta
  original.
- Dado una anulación de toda la venta, entonces es el mismo reverso aplicado a
  todas las líneas.
- Dado cualquier reverso, entonces la venta original queda intacta (RF-VEN-08).

## RF-REV-02 Con qué se liquida el reverso

Ola: 1, 2 y 3

**La regla.** En la ola 1, el reverso se liquida con otra prenda o con dinero.
En la ola 2 se suma la nota de crédito, y en la ola 3, el vale.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un cambio por una prenda S/ 20 más cara, entonces el cliente paga la
  diferencia con cualquier medio.
- Dado un cambio por una prenda S/ 20 más barata en una tienda que no devuelve
  dinero, entonces el cliente completa con otra prenda. Desde la ola 3 también
  puede recibir un vale.
- Dado un negocio que emite (ola 2), entonces el reverso genera la nota de
  crédito.

## RF-REV-03 No devolver más de lo vendido ni de lo cobrado

Ola: 1

**La regla.** Nunca se devuelve más de lo vendido ni más de lo cobrado.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una venta de S/ 120 con S/ 80 cobrados y S/ 40 por cobrar, cuando se
  devuelve todo, entonces el dinero devuelto no pasa de S/ 80 y el saldo se
  cancela.
- Dado 1 polo vendido, cuando alguien intenta devolver 2, entonces el sistema no
  lo permite.

## RF-REV-04 Reglas de devolución de cada tienda

Ola: 1

**La regla.** Cada tienda fija si acepta cambios y devoluciones, en qué plazo,
con qué condiciones y quién autoriza. El sistema avisa cuando un caso queda
fuera de esa regla.

**De fábrica.** Acepta cambios dentro de 7 días. Que devolver dinero pida el PIN
del encargado sigue propuesto y se confirma en las visitas a tiendas. El dueño
cambia todo en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado una tienda con plazo de 7 días, cuando un cliente vuelve a los 8 días,
  entonces el sistema avisa que está fuera de plazo y solo deja seguir con la
  autorización que fije la regla.
- Dado una tienda que no devuelve dinero, entonces la opción «devolver dinero»
  no aparece.

## RF-REV-05 Reemplazar un cobro mal registrado

Ola: 1

**La regla.** Un cobro mal registrado se reemplaza sin tocar la venta. Por
ejemplo, un pago por Yape anotado como efectivo.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una venta de S/ 70 cobrada como efectivo que se pagó por Yape, cuando el
  cajero la corrige, entonces queda un reemplazo enlazado. La caja del día
  muestra S/ 70 menos en efectivo y S/ 70 más en Yape.
- Dado un turno ya cerrado, entonces el reemplazo cae en el turno abierto y se
  explica en su cierre, sin reabrir el turno anterior (RF-CAJ-04).
