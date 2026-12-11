# RF-REV Reversos: cambio, devolución y anulación

Cambiar, devolver y anular son una sola operación con dos decisiones: qué parte
de la venta se revierte y con qué se liquida. Las condiciones las pone cada
tienda.

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-REV-01 Una sola operación de reverso

Ola: 1

**La regla.** El cambio, la devolución y la anulación son una sola operación, el
reverso de venta, que sigue las reglas de cada negocio. Se hace desde el
historial de ventas (RF-VEN-12). En la ola 1 pide conexión (RF-VEN-10).
(Cambio del 10-dic-2026, decisión de la fundadora: antes, sin red se anotaba para
después.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una venta de 2 polos, cuando el cliente cambia uno de talla, entonces ese
  polo vuelve al stock y sale la prenda nueva, los dos enlazados a la venta
  original.
- Dado una anulación de toda la venta, entonces es el mismo reverso aplicado a
  todas las líneas.
- Dado cualquier reverso, entonces la venta original queda intacta (RF-VEN-08).
- Dado que no hay conexión, cuando alguien quiere anular una venta, entonces la
  pantalla dice que necesita internet para anular y que vender sigue
  funcionando.

## RF-REV-02 Con qué se liquida el reverso

Ola: 1, 2 y 3

**La regla.** En la ola 1, el reverso se liquida con otra prenda o con dinero.
En la ola 2 se suma la nota de crédito, y en la ola 3, el vale.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un cambio por una prenda S/ 20 más cara, entonces el cliente paga la
  diferencia con cualquier medio.
- Dado un cambio por una prenda S/ 20 más barata, en la ola 1, entonces la
  tienda devuelve los S/ 20 con cualquier medio o el cliente completa con otra
  prenda.
- Dado un cambio por una prenda S/ 20 más barata en una tienda que no devuelve
  dinero (desde la ola 6, RF-REV-04), entonces el cliente completa con otra
  prenda. Desde la ola 3 también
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

Ola: 1 y 6

**La regla.** Cada tienda fija si acepta cambios y devoluciones, en qué plazo,
con qué condiciones y quién autoriza. El sistema avisa cuando un caso queda
fuera de esa regla. (Cambio del 9-dic-2026, a pedido de la fundadora: antes,
que devolver dinero pidiera el PIN del encargado seguía propuesto, y un cambio
fuera de plazo solo seguía con autorización. Ahora ninguna de las dos cosas se
pide hasta que el dueño la prende, como dice EX-27 en
`../bases/04-experiencia.md`. Cambio del 10-dic-2026, decisión de la
fundadora: antes era de la ola 1. En la ola 1 no hay plazo ni condiciones: se
cambia, se devuelve o se anula cuando el negocio quiere, y queda anotado a
nombre de quien lo hizo.)

**De fábrica.** Acepta cambios dentro de 7 días. Devolver dinero y aceptar un
cambio fuera de plazo no piden autorización: se hacen y quedan anotados, a
nombre de quien los hizo. El dueño cambia todo en el panel de reglas
(RF-REG-01).

**Casos que cubre su prueba:**

- Dado la ola 1, cuando un cliente vuelve a los 30 días a devolver, entonces
  la devolución se hace sin aviso de plazo y queda anotada a nombre de quien
  la hizo.
- Dado una tienda con plazo de 7 días y la regla de fábrica, cuando un cliente
  vuelve a los 8 días, entonces el sistema avisa que está fuera de plazo, deja
  seguir y lo anota.
- Dado la regla de fábrica, cuando un vendedor devuelve dinero, entonces lo
  devuelve sin pedir nada y la devolución queda anotada a su nombre.
- Dado que el dueño prendió la autorización para aceptar un cambio fuera de
  plazo, cuando un vendedor atiende a un cliente que vuelve a los 8 días,
  entonces el sistema avisa que está fuera de plazo y solo deja seguir con esa
  autorización.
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
