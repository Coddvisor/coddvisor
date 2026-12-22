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
la caja sigue sin conexión. Si la base tarda o no da turno, el paso que falló no
guarda nada, lo ya confirmado antes queda, y toda pantalla dice «inténtelo
otra vez», nunca «algo falló». Está propuesto: falta aprobarlo. (Cambio del
20-dic-2026: antes no nombraba la base.)

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Una prueba por dependencia, con esa dependencia apagada: el sistema se degrada
  como dice esta regla y no pierde ningún dato.
- Dado un pedido cualquiera, cuando la base corta la consulta, se cruza con otro
  pedido o no da turno, entonces responde 503 «inténtelo otra vez», ese paso no
  guarda nada y queda una línea en el registro sin datos de personas.

## RNF-DIS-04 Si Talento se cae, la tienda sigue

Ola: 1

**La regla.** Si Talento, la comunidad o el registro de cuentas se saturan o se
caen, en el sistema de gestión se sigue entrando, vendiendo, cobrando y quitando
el acceso a alguien. Mientras tanto esperan, y la pantalla lo dice: invitar,
cambiar un rol, sumar un local, cambiar los datos del negocio o su plan y abrir
un negocio nuevo. A quien hay que bajar de rol con urgencia se lo suspende.
Quitar un acceso desde el sistema vale desde el pedido siguiente, y ningún dato
que llegue después lo devuelve hasta que el registro confirme ese corte.
(Requerimiento nuevo del 20-dic-2026, a pedido de la fundadora; cómo se cumple:
`../propuestas/bases-por-producto.md`.)

**De fábrica.** Nada: no es una regla de la tienda. El plazo con que llega un
corte hecho desde Talento es un dato de Coddvisor, con 5 minutos como valor de
trabajo.

**Casos que cubre su prueba:**

- Dado un negocio que ya tenía su copia y el registro de cuentas apagado, cuando
  una vendedora entra, vende y cobra, entonces las tres cosas terminan y quedan
  guardadas.
- Dado el registro colgado 30 segundos por pedido, cuando se vende, entonces la
  venta no le hace ninguna llamada.
- Dado el registro apagado, cuando la dueña le quita el acceso a un cajero,
  entonces el cajero no puede hacer nada desde su pedido siguiente, y al volver
  el registro el corte queda anotado también allí, antes de aceptar cualquier
  invitación que ese cajero dejó pendiente.
- Dado un acceso quitado desde el sistema que el registro todavía no confirmó,
  cuando llega una copia anterior o una más nueva que no trae el corte, entonces
  el acceso sigue quitado.
- Dado un acceso quitado desde Talento, cuando pasa el plazo, entonces tampoco
  entra al sistema, y antes de eso la pantalla de Talento dice que está pendiente.
- Dada una copia que corta a la dueña principal o a muchas personas a la vez,
  cuando llega, entonces no se aplica sola y avisa al equipo.
- Dada una copia que cambia con qué cuenta de Google entra alguien que ya había
  entrado, cuando llega, entonces no vale hasta que se confirma.
- Dada una persona que está en dos negocios, cuando llega atrasada la copia de
  uno, entonces no pisa lo que trajo la del otro, y ninguna trae datos del otro.
- Dado el registro apagado, cuando la dueña invita a alguien, entonces la pantalla
  dice que por ahora no se puede y que vender sigue igual, y no queda nada a
  medias.
