# RF-VEN Vender y cobrar

La venta es rápida, queda a nombre de quien atendió y de quien cobró, y una vez
cobrada no se toca. Lo que cada tienda maneja distinto se decide en el panel de
reglas, no en el programa.

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-VEN-01 Armar y cerrar una venta en mostrador

Ola: 1

**La regla.** En el mostrador se arma una venta con una o varias prendas y se
cierra. Cuánto tiempo y cuántos toques toma lo dice RNF-REN-01. La venta mueve
el stock solo si el negocio lo controla (RF-REG-02), y la caja solo si la
lleva (RF-CAJ-07). (Cambio del 10-dic-2026, decisión de la fundadora: antes, toda
venta movía stock y caja.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un polo M negro encontrado, cuando el vendedor lo toca, entonces entra a
  la venta con su precio vigente.
- Dado una venta de 3 prendas en un negocio que controla stock y usa caja,
  cuando se cobra, entonces la venta, la salida de stock y la entrada de caja
  se guardan juntas, o no se guarda ninguna (RNF-INT-01).
- Dado un negocio que no controla stock ni usa caja, cuando se cobra una venta,
  entonces queda la venta con su cobro, nada pide abrir una caja y no se mueve
  ningún stock.
- Dado una venta armada y sin cobrar, cuando el vendedor la descarta, entonces
  no queda nada en stock ni en caja.

## RF-VEN-02 Quién atendió y quién cobró

Ola: 1

**La regla.** Cada venta guarda quién atendió y quién cobró.

**De fábrica.** En una tienda sin equipo de piso, quien atendió es quien armó la
venta.

**Casos que cubre su prueba:**

- Dado que un vendedor atendió y un cajero cobró, entonces la venta guarda a los
  dos, y la comisión (ola 3) se calcula con quien atendió.
- Dado una tienda sin equipo de piso, entonces quien atendió es, por defecto,
  quien armó la venta.

## RF-VEN-03 Descuento hasta el tope del rol

Ola: 1 y 6

**La regla.** En la ola 1, quien vende puede dar un descuento a una prenda o a
toda la venta, en soles o en porcentaje, sin tope, y queda anotado a su
nombre. En la ola 6 se suma el tope de cada rol: quien vende da un descuento
hasta el tope de su rol, y pasarlo sigue la regla de RF-VEN-04, que de fábrica
se hace y queda anotado, y si el dueño la prende, pide autorización. (Cambio
del 10-dic-2026, decisión de la fundadora: antes, el tope del rol era de la
ola 1. Cambio del 9-dic-2026, a pedido de la fundadora: antes decía «Pasarlo
pide la autorización de RF-VEN-04», que dejó de valer cuando RF-VEN-04 pasó a
no pedir nada de fábrica.)

**De fábrica.** En la ola 1, sin tope. Desde la ola 6, el tope del vendedor es
10 %. El dueño lo cambia en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado un polo de S/ 35, cuando la dueña le da S/ 5 de descuento, entonces la
  venta cobra S/ 30 y el descuento queda anotado a su nombre.
- Dado una venta de S/ 100, cuando se le da 10 % a toda la venta, entonces
  cobra S/ 90 y cada prenda guarda su parte del descuento.
- Dado una blusa de S/ 59.90, cuando se le da 10 %, entonces el descuento es
  de S/ 5.99, con el redondeo del núcleo, y la blusa cobra S/ 53.91.
- Dado tres prendas de S/ 10 y S/ 1 de descuento a toda la venta, entonces el
  descuento se reparte sin perder céntimos y suma exactamente S/ 1.00
  (RNF-INT-03).
- Dado un polo de S/ 35, cuando alguien intenta darle S/ 40 de descuento,
  entonces el sistema no lo deja: una prenda no se vende por menos de cero.
- Dado un vendedor con tope de 10 % (ola 6), cuando da 10 %, entonces la venta
  sigue sin pedir nada.
- Dado que el mismo vendedor da 15 % (ola 6), entonces el sistema aplica la
  regla de autorización del panel (RF-VEN-04).

## RF-VEN-04 Autorización configurable al milímetro

Ola: 1 y 6

**La regla.** Cuatro acciones pueden pedir autorización: pasar el tope de
descuento, anular, dejar saldo por cobrar y devolver. Para cada una, el dueño
elige si se pide y de quién: del encargado de sede o del dueño. Si elige no
pedirla, no se pide, pero la acción queda registrada igual, a nombre de quien
la hizo. Quien autoriza lo hace en la misma caja: toca su nombre o, si la
tienda pide el PIN de quien autoriza, pone su PIN. (Cambio del 9-dic-2026, a
pedido de la fundadora: antes, pasar el tope de descuento y anular pedían
desde el primer día el PIN del encargado de sede, y toda autorización era con
PIN. Ahora ninguna se pide hasta que el dueño la prende, como dice EX-27 en
`../bases/04-experiencia.md`. Cambio del 10-dic-2026, decisión de la
fundadora: antes era de la ola 1. En la ola 1 nada pide autorización: todo
se hace y queda anotado a nombre de quien lo hizo. Pedirla es de la ola 6.)

**De fábrica.** Ninguna de las cuatro pide autorización, y el PIN de quien
autoriza está apagado. Dejar saldo por cobrar sigue sin pedir permiso
(RF-VEN-07). El dueño prende cada una en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado la ola 1, entonces el panel de reglas no ofrece pedir autorización, y
  descontar, anular, fiar y devolver se hacen sin pedir nada y quedan
  anotados con el nombre de quien lo hizo.
- Dado la regla de fábrica, cuando un vendedor anula, entonces anula sin pedir
  nada y la anulación queda registrada con su nombre.
- Dado que el dueño prendió la autorización del encargado para anular, cuando
  un vendedor anula, entonces el encargado toca su nombre en la misma caja y
  la anulación queda a nombre de los dos.
- Dado que el dueño prendió además el PIN de quien autoriza, cuando un vendedor
  anula, entonces el encargado pone su PIN en la misma caja y la anulación
  queda a nombre de los dos.
- Dado que el dueño exige su propia autorización para devolver dinero, entonces
  nadie más puede autorizar una devolución.
- Nadie puede autorizar su propia acción, salvo que el dueño haya apagado la
  autorización para esa acción.

## RF-VEN-05 Cobrar con uno o varios medios

Ola: 1

**La regla.** Una venta se cobra con uno o varios de los medios que la tienda
tiene prendidos (RF-CAJ-01), por ejemplo efectivo, una billetera, tarjeta o
transferencia. Al cobrar salen solo esos, en el orden que eligió el dueño, y el
primero sale elegido: cambiarlo es un toque (EX-09). Si solo queda un medio
prendido, se cobra con él sin elegir. Solo el medio que da vuelto, el
efectivo, recibe más de lo que falta cobrar. El sistema los registra todos y
no se conecta con ninguno. (Cambio del 10-dic-2026: antes, la regla nombraba
una lista fija de medios y no decía en qué orden salían.)

**De fábrica.** Los medios de fábrica de RF-CAJ-01, prendidos y en su orden:
efectivo, Yape y Plin. El dueño los cambia en el panel de reglas (RF-REG-01).
(Cambio del 10-dic-2026: antes, «Nada: es igual en toda tienda».)

**Casos que cubre su prueba:**

- Dado una venta de S/ 120, cuando se cobra S/ 50 en efectivo y S/ 70 por Yape,
  entonces la venta queda cobrada y cada medio cae donde corresponde
  (RF-CAJ-01).
- Dado S/ 200 en efectivo para una venta de S/ 120, entonces el sistema muestra
  un vuelto de S/ 80 y a la caja entran solo S/ 120.
- Dado una venta de S/ 120, cuando se anotan S/ 150 por Yape, entonces el
  sistema no lo acepta, porque Yape no da vuelto.
- Dado una tienda que no lleva su caja (RF-CAJ-07), cuando se cobran S/ 200 en
  efectivo por una venta de S/ 120, entonces el vuelto es S/ 80 y la venta
  queda sin turno.
- Dado los medios de fábrica, cuando se cobra, entonces el efectivo sale
  elegido.
- Dado medios que suman menos que el total, entonces la venta no se cierra como
  cobrada, salvo que quede un saldo por cobrar (RF-VEN-07).
- Dado que el dueño apagó Plin, cuando se cobra, entonces Plin no sale entre
  los medios.
- Dado que el dueño apagó Yape y Plin y solo queda el efectivo, cuando se
  cobra, entonces el cobro va en efectivo sin pedir que se elija el medio.

## RF-VEN-06 Estado del cobro por billetera o transferencia

Ola: 1 y 6

**La regla.** Un cobro por un medio que pide el número de operación (una
billetera o una transferencia, RF-CAJ-01) queda «cobrado al registrar» o «por
confirmar», según su monto. (Cambio del 10-dic-2026: antes, la regla hablaba
de billetera o transferencia, sin decir que es un dato de cada medio.) Un número de operación no se puede
usar dos veces, y los cobros se cuadran cada día. Sin internet, cada caja solo
conoce los números que anotó ella: si dos cajas anotan el mismo número sin
conexión, el sistema lo detecta cuando vuelve la red y manda ese cobro a «Por
resolver» para que el encargado lo revise. En la ola 1, un cobro por billetera
o transferencia queda cobrado al registrar, sin número de operación. (Cambio
del 10-dic-2026, decisión de la fundadora: antes era de la ola 1.)

**De fábrica.** Un cobro por Yape o por Plin de menos de S/ 200 queda cobrado
al registrar, y uno de S/ 200 o más, por confirmar. El monto es un dato de
cada medio de cobro: el dueño lo cambia en el panel de reglas (RF-REG-01).
(Cambio del 10-dic-2026: antes, solo Yape tenía monto.)

**Casos que cubre su prueba:**

- Dado la ola 1, cuando el cliente paga S/ 250 por Yape, entonces el cobro
  queda cobrado al registrar, sin pedir número de operación.
- Dado la regla de fábrica (ola 6), cuando el cliente paga S/ 120 por Yape y el vendedor
  anota la operación 123456, entonces la venta queda cobrada.
- Dado la regla de fábrica, cuando el cliente paga S/ 250 por Yape, entonces el
  cobro queda «por confirmar» hasta que alguien confirme que el pago llegó.
- Dado que el número 123456 ya se usó en el negocio, cuando alguien intenta
  usarlo otra vez, entonces el sistema lo rechaza y dice en qué venta se usó.
- Dado un cobro «por confirmar», entonces espera confirmación. Si el pago no
  llega, el cobro pasa a «Por resolver» (RF-VEN-11).
- Dado el final del día, entonces el sistema muestra la lista de cobros por
  billetera para compararla con el aplicativo.
- Dado que dos cajas sin conexión anotan el mismo número de operación, cuando
  vuelve la red, entonces el sistema lo detecta y manda ese cobro a «Por
  resolver».

## RF-VEN-07 Venta con saldo por cobrar (fiado)

Ola: 1 y 6

**La regla.** Una venta puede quedar con saldo por cobrar, con fecha de pago y
sin interés. El saldo se cobra después, en uno o varios pagos. El dueño puede
ponerle a cada cliente un límite de saldo. En la ola 1, pasar el límite solo
avisa. Desde la ola 6, el dueño puede elegir que pasarlo, o dejar saldo por
cobrar, pida autorización (RF-VEN-04). (Cambio del 10-dic-2026, decisión de la fundadora: antes, todo era de la ola 1.)

**De fábrica.** Dejar saldo por cobrar no pide permiso. El límite de saldo por
cliente está apagado; si el dueño lo enciende y una venta lo pasa, el sistema
avisa. Desde la ola 6, el dueño puede exigir autorización. Todo se cambia en
el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado una venta de S/ 200 con S/ 80 pagados, cuando el vendedor pone como fecha
  de pago el 15-feb, entonces queda un saldo de S/ 120 a nombre del cliente, sin
  pedir permiso.
- Dado que la fecha vence sin pago, entonces el saldo aparece en «Por resolver»
  del dueño. Nunca suma interés ni mora (EXC-01).
- Dado un saldo por cobrar, entonces el cliente tiene que estar registrado
  (RF-DAT-01).
- Dado un pago a cuenta de S/ 50, entonces el saldo baja a S/ 70 y los S/ 50
  cuentan en lo cobrado del día en que se cobran, y en su caja si el negocio
  la usa.
- Dado un cliente con límite de S/ 300 y S/ 250 de saldo, cuando una venta lo
  deja en S/ 400, entonces el sistema avisa y la venta sigue (ola 1).
- Dado que el dueño eligió pedir permiso al pasar el límite (ola 6), cuando
  una venta lo pasa, entonces pide la autorización de RF-VEN-04.

## RF-VEN-08 Una venta cobrada no se edita

Ola: 1

**La regla.** Una venta cobrada no se edita. Un error se corrige con otro
registro enlazado a ella.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una venta cobrada, entonces ninguna pantalla permite cambiar sus precios,
  prendas ni medios de cobro.
- Dado un error, cuando se corrige, entonces queda un reverso o un reemplazo de
  cobro enlazado a la venta original, con autor y motivo.

## RF-VEN-09 Vender sin conexión y subir una sola vez

Ola: 1

**La regla.** La caja vende sin depender de la conexión: la venta se guarda en
el aparato y sube una sola vez cuando vuelve la red. Sigue abierto si cada venta
guardada sin red lleva una marca de «hora estimada».

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una caja sin internet durante 3 horas, cuando vende 40 veces, entonces
  las 40 ventas quedan guardadas en el aparato y el vendedor no nota diferencia.
- Dado que vuelve la red, entonces las 40 ventas suben. Si una sube dos veces,
  el servidor la guarda una sola vez (RNF-DIS-02).
- Dado dos cajas sin red que vendieron la última unidad, entonces no se pierde
  ninguna venta: la segunda queda como venta sin stock, con aviso (RNF-INT-04).

## RF-VEN-10 Anotar para después

Ola: 1 y 6

**La regla.** Sin red, un ingreso de mercadería, un ajuste, un cambio, una
devolución o una anulación se anotan en el aparato. La nota no mueve stock ni
caja hasta que alguien la completa con red. Así se comprueba con el servidor que
no se devuelva más de lo cobrado. En la ola 1, anular, devolver, cambiar,
ingresar mercadería y ajustar stock piden conexión: sin red, la pantalla lo
dice en palabras, y vender sigue funcionando (RF-VEN-09). (Cambio del
10-dic-2026, decisión de la fundadora: antes era de la ola 1.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado la ola 1 y ninguna conexión, cuando alguien quiere anular, devolver,
  cambiar, ingresar mercadería o ajustar stock, entonces la pantalla dice que
  necesita internet para eso, y vender sigue funcionando.
- Dado un cambio de talla M por L sin internet (ola 6), cuando el cajero lo anota,
  entonces queda en el aparato una nota visible con lo que entregó y lo que
  recibió.
- Dado que vuelve la red, entonces la nota aparece para completarse como reverso
  real, con autorización si la regla la pide.
- Dado una nota sin completar al cierre de caja, entonces el cierre la muestra
  como pendiente.

## RF-VEN-11 Por resolver

Ola: 1

**La regla.** Todo lo que quedó pendiente se junta en un solo lugar, «Por
resolver»: ventas sin stock, saldos vencidos y ventas de aparatos
desconectados. Desde la ola 6 llegan también los cobros que no llegaron, los
números de operación repetidos que se anotaron sin internet (RF-VEN-06) y las
notas sin completar (RF-VEN-10). Cada caso se resuelve con autor y motivo,
incluso cuando se da por perdido. (Cambio del 10-dic-2026, decisión de la
fundadora: antes, todo llegaba desde la ola 1.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un saldo vencido que el cliente no va a pagar, cuando el dueño lo da por
  perdido, entonces queda un hecho de tesorería con autor y motivo, y la venta
  original no se toca.
- Dado un caso resuelto, entonces sale de la bandeja y queda en el historial.

## RF-VEN-12 El historial de ventas

Ola: 1

**La regla.** Las ventas se ven en una lista, de la más nueva a la más
antigua, con su hora, lo que se vendió, el total y cómo se cobró. Se filtra
por día y se busca por prenda. Al tocar una venta se ve su detalle, y desde ahí
se anula, se devuelve o se cambia (RF-REV-01), o se corrige un cobro mal
registrado (RF-REV-05). Una venta anulada o devuelta sigue en la lista, con lo
que le pasó. Es lo primero que reemplaza al cuaderno: ver lo que se vendió.

**De fábrica.** Quien vende ve sus ventas; el dueño y el contador ven todas, y
el encargado, las de su sede (RF-NEG-05).

**Casos que cubre su prueba:**

- Dado tres ventas hoy y dos ayer, cuando la dueña abre el historial, entonces
  ve las cinco, las de hoy primero, cada una con su hora, su total y su medio
  de cobro.
- Dado que la dueña elige ayer, entonces ve solo las dos de ayer.
- Dado que escribe «polo», entonces ve solo las ventas que tienen un polo.
- Dado una venta anulada, entonces sigue en la lista, marcada como anulada, y
  no suma en lo vendido.
- Dado una venta hecha sin conexión que todavía no sube, entonces aparece en
  el historial del aparato que la hizo, marcada como por subir.
- Dado un ayudante, entonces solo ve las ventas que hizo él.
- Dado un negocio con 50 mil ventas, entonces la lista carga por partes y
  nunca trae todas de una vez.
