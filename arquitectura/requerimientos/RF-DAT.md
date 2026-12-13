# RF-DAT Datos de los clientes y de la tienda

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-DAT-01 Registrar a quien compra

Ola: 1

**La regla.** Al cliente se le registra solo cuando hace falta: saldo por
cobrar, separación o envío de comprobante. Nunca se le exige en una venta
simple. Sus datos se guardan aparte, y la venta solo lo referencia (RNF-PRI-01).
Para un saldo por cobrar basta su nombre; el celular es opcional. (Cambio del
12-dic-2026, propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: antes, el celular era
obligatorio, y fiarle a un vecino trababa la venta.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una venta simple, entonces no se pide ningún dato del cliente.
- Dado una venta con saldo por cobrar, entonces se pide su nombre, y el celular
  se puede dejar en blanco.
- Dado un cliente registrado, entonces sus datos están en un registro aparte y
  la venta solo lo referencia (RNF-PRI-01).

## RF-DAT-02 Permiso para recibir mensajes

Ola: 6

**La regla.** Se guarda el permiso de quien compra para recibir mensajes, con su
origen, su fecha y su retiro. Enviarle su propio comprobante no necesita este
permiso. Está propuesto: falta aprobarlo. (Cambio del 10-dic-2026, decisión
de la fundadora: antes era de la ola 1, que no envía mensajes.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un cliente que acepta recibir novedades por WhatsApp, entonces queda
  guardado su permiso, con la fecha y con quién lo tomó.
- Dado que lo retira, entonces no se le envía nada más y el retiro queda
  guardado.
- Dado un cliente sin permiso, cuando se le envía su propio comprobante,
  entonces el envío no pide el permiso.

## RF-DAT-03 Entregar los datos a la tienda que se va

Ola: 1 y 4

**La regla.** La tienda que se va recibe todos sus datos durante 30 días.
Después solo queda información sin nombres ni documentos. La entrega es de la
ola 1, y la baja con anonimización, de la ola 4. Depende de la opinión de un
abogado.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una tienda que avisa que se va, entonces durante 30 días puede exportar
  todo (RF-REP-03).
- Dado el día 31, entonces los datos personales se anonimizan y las cifras
  quedan sin nombres.
