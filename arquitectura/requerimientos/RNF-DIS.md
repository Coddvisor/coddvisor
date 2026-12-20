# RNF-DIS Disponibilidad y trabajo sin conexión

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RNF-DIS-01 Vender sin conexión hasta 72 horas

Ola: 1

**La regla.** Vender, cobrar y cerrar caja funcionan sin conexión hasta 72
horas. Las 72 horas son un valor de trabajo.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Dado un aparato en modo avión durante 72 horas, cuando registra 300 ventas,
  cobra y cierra caja, entonces todo funciona y nada se pierde.

## RNF-DIS-02 Aplicar dos veces da lo mismo que una

Ola: 1

**La regla.** Cada operación lleva un identificador único: aplicarla dos veces
da el mismo resultado que aplicarla una.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Prueba automática que sube la misma venta dos veces: queda una sola venta, con
  un solo movimiento de stock y de caja.

## RNF-DIS-03 Cada dependencia externa dice cómo se degrada

Ola: 0

**La regla.** Cada servicio de afuera del que depende el sistema dice qué pasa
cuando no responde. Si Google se cae, se entra con correo y código. Si el correo
se cae, quien ya está dentro sigue vendiendo. Si el proveedor de emisión se cae,
el comprobante queda en cola, con aviso antes del plazo. Si el servidor se cae,
la caja sigue sin conexión. Está propuesto: falta aprobarlo.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Una prueba por dependencia, con esa dependencia apagada: el sistema se degrada
  como dice esta regla y no pierde ningún dato.

## RNF-DIS-04 Si Talento se cae, la tienda sigue

Ola: 1

**La regla.** Si Talento, la comunidad o el registro de cuentas se saturan o se
caen, en el sistema de gestión se sigue entrando, vendiendo, cobrando y quitando
el acceso a alguien. Mientras tanto esperan, y la pantalla lo dice: invitar,
cambiar un rol, sumar un local, cambiar los datos del negocio o su plan y dar de
alta un negocio. Quitar un acceso vale desde el pedido siguiente, y ningún dato
que llegue tarde lo devuelve. (Requerimiento nuevo del 20-dic-2026, a pedido de
la fundadora; cómo se cumple: `../propuestas/bases-por-producto.md`.)

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Dado el registro de cuentas apagado, cuando una vendedora entra, vende y
  cobra, entonces todo funciona y nada se pierde.
- Dado el registro de cuentas apagado, cuando la dueña le quita el acceso a un
  cajero, entonces el cajero no puede hacer nada desde su pedido siguiente, y al
  volver el registro el corte queda anotado también allí.
- Dado un acceso quitado desde el sistema, cuando llega del registro una copia
  anterior al corte, entonces el acceso sigue quitado.
- Dado el registro de cuentas apagado, cuando la dueña invita a alguien,
  entonces la pantalla dice que por ahora no se puede y que vender sigue igual, y
  no queda nada a medias.
- Dado el registro de cuentas lento, cuando se vende, entonces la venta no
  espera por él.
