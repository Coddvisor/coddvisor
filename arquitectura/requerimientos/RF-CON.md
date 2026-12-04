# RF-CON Contabilidad básica

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-CON-01 Asiento contable básico de cada operación

Ola: 0

**La regla.** Cada venta, cobro, costo de lo vendido y movimiento de caja genera
su asiento contable, aunque el dueño no lo vea. Es solo lo básico; la
contabilidad completa está diferida. Va en la ola 0, antes de la primera venta.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una venta cobrada, entonces su asiento se guarda junto con la venta, el
  stock y la caja (RNF-INT-01). No existe venta sin asiento.
- Dado un reverso, entonces existe un asiento inverso enlazado. Ningún asiento
  se edita.
- Dado cualquier día, entonces el debe y el haber cuadran al céntimo.
