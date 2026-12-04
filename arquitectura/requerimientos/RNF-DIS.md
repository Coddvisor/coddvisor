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
