# RF-REP Ganancia y reportes

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-REP-01 Ganancia real por prenda desde la primera venta

Ola: 1

**La regla.** La tienda ve cuánto ganó de verdad con cada prenda desde la
primera venta: lo cobrado menos el costo, los descuentos y los reversos. El
costo de cada línea se congela al vender, desde la primera venta; la pantalla
puede llegar después, dentro de la ola 1, sin perder un dato.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un polo de costo S/ 15 vendido a S/ 35 con 10 % de descuento, entonces la
  ganancia de esa prenda es S/ 16.50.
- Dado una prenda devuelta, entonces su ganancia sale del cálculo el día del
  reverso.
- Dado una prenda con «costo por completar», entonces su ganancia aparece como
  incompleta, nunca como ganancia total.
- Dado un costo corregido después de vender, entonces la línea vendida conserva
  su costo congelado y la ganancia muestra la corrección (RF-CAT-09).

## RF-REP-02 Reportes del día

Ola: 1

**La regla.** Los reportes del día muestran ventas, cobros por medio, caja,
reversos y lo que quedó pendiente.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un vendedor, entonces solo ve los reportes de su turno.
- Dado el dueño, entonces ve el día de todas sus sedes en una sola pantalla.

## RF-REP-03 Exportar todo

Ola: 1

**La regla.** La exportación completa de los datos del negocio en hoja de
cálculo está siempre disponible.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado el dueño, cuando pide exportar, entonces recibe un archivo con ventas,
  cobros, stock, movimientos, costos y caja, que se abre en Excel o en Google
  Sheets.
- Dado un negocio en cualquier plan, entonces también puede exportar. Nunca se
  cobra por sacar los datos propios.

## RF-REP-04 El día en una cifra, con su semana

Ola: 1

**La regla.** Los reportes del día empiezan con una tarjeta: lo cobrado, en una
sola cifra grande, y junto a ella cómo le fue frente al mismo día de la semana
pasada, en palabras y con su porcentaje («Sube 12 % frente al martes pasado»),
con ícono y texto en el color del texto, nunca un color de estado. La
comparación acompaña a su cifra y no cuenta como otra cifra (EX-21). Las barras de los últimos siete días van en
su propia tarjeta, con hoy resaltado y rotulado, y la cifra de un día aparece
solo al tocar su barra. Un día sin dato dice «—», nunca un cero (EX-19). Hoy,
Semana y Mes se eligen con píldoras, que son radios nativos con forma de
píldora: una sola elección, la elegida rellena en tinta, de 48 px de alto, y la
marca viaja hasta la nueva moviendo solo su forma (transform), dentro del tope
de 200 ms y con una sola curva (EX-17). Con Semana o Mes, la cifra es la del
período en curso y se compara con los mismos días del período anterior
(«frente a los mismos días de la semana pasada»). La semana en curso empieza el
día que fija el país del negocio, que es un dato y no va escrito en el código.
Con cualquier píldora, las barras son las de los últimos siete días: la
píldora cambia la cifra y su comparación, no las barras. Estos gráficos viven
un nivel adentro del inicio del negocio (EX-07) y de la pantalla de la caja
abierta (RF-CAJ-06).

**De fábrica.** Nada propio de la tienda. En el Perú, la semana empieza el
lunes.

**Casos que cubre su prueba:**

- Dado S/ 1,284.50 cobrados hoy y S/ 1,146.90 el martes pasado, entonces la
  tarjeta de la cifra dice S/ 1,284.50 y, junto a ella, que sube 12 % frente al
  martes pasado, con su ícono y su texto. Esa tarjeta tiene una sola cifra.
- Dado que hoy se cobró menos que el martes pasado, entonces la comparación
  dice que baja, con su porcentaje, su ícono y su texto, en el color del texto
  y no en el de un error.
- Dado que el martes pasado la caja no se abrió, o que el negocio tiene menos
  de una semana, entonces en vez de la comparación dice que todavía no hay con
  qué comparar, nunca un porcentaje.
- Dado la tarjeta de las barras, entonces no muestra ninguna cifra hasta que se
  toca una barra, y al tocarla muestra solo la de ese día.
- Dado un día de la semana en que la caja no se abrió, entonces su barra no
  aparece y, al tocar su lugar, dice «—», nunca S/ 0.00.
- Dado que el dueño elige la píldora «Mes», entonces queda rellena, las otras
  se sueltan, la cifra es la del mes en curso y la comparación es con los
  mismos días del mes anterior, y es un radio del grupo, que se elige también
  con el teclado. Con «reducir movimiento», la marca cambia sin desplazarse
  (EX-17).
- Dado la píldora «Mes», entonces la tarjeta de las barras sigue mostrando los
  últimos siete días.
- Dado un jueves en el Perú y la píldora «Semana», entonces la cifra suma de
  lunes a jueves y se compara con lunes a jueves de la semana pasada.
- Dado un vendedor, entonces la cifra y las barras son solo de lo que cobró él:
  cada barra, lo de sus turnos de ese día (RF-REP-02).

## RF-REP-05 La meta del mes

Ola: 1

**La regla.** El dueño puede ponerse una meta de ventas para el mes. Cuenta lo
vendido en el mes en todo el negocio, cobrado o no: una venta con saldo por
cobrar (RF-VEN-07) también cuenta. La pantalla de la caja abierta la muestra
en su propia tarjeta (RF-CAJ-06): primero el texto, con cuánto le falta («Le
faltan S/ 271.00 para su meta»), y
después la barra, que acompaña al texto y nunca va sola (EX-21). Cuando la
pasa, lo dice con texto.

**De fábrica.** Sin meta: la tarjeta no aparece. El dueño la pone, la cambia o
la quita en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado una meta de S/ 18,000 y S/ 17,729 vendidos en el mes, entonces la
  tarjeta dice que le faltan S/ 271.00 y después la barra llega al 98 %.
- Dado que lo vendido pasa la meta, entonces la tarjeta dice que la pasó y por
  cuánto, y la barra queda llena.
- Dado un negocio sin meta, entonces la tarjeta no aparece.
- Dado dos sedes y una venta con saldo por cobrar, entonces la meta cuenta lo
  vendido en las dos sedes, con esa venta entera.
- Dado que el dueño cambia la meta a mitad de mes, entonces la tarjeta usa la
  nueva desde ese momento (RNF-CFG-02).

## RF-REP-06 La ganancia del día al cerrar la caja

Ola: 1

**La regla.** Al cerrar la caja, quien puede ver la ganancia ve cuánto ganó
hoy: la suma de la ganancia de cada prenda vendida en el día (RF-REP-01), con
los reversos del día ya restados. Lo cobrado no es lo ganado: una tienda que
cobró S/ 1,000 en polos que le costaron S/ 700 ganó S/ 300. La cifra aparece
después de registrar lo contado, nunca antes, para que no ayude a ajustar la
cuenta a lo esperado (RF-CAJ-04). Va en su propia tarjeta, con una sola cifra
(EX-21), y queda también en los reportes del día (RF-REP-02). Si alguna prenda
vendida hoy no tiene costo, la tarjeta lo dice, con cuántas son y cómo
completarlo (RF-CAT-09), y la cifra se muestra como incompleta, nunca como la
ganancia del día. Una ganancia que baja de cero se dice con palabras («Hoy
perdió S/ 25.00»), en el color del texto y nunca en el de un error. La cifra
es la del día en las sedes que ve esa persona: el dueño, todo el negocio; el
encargado, su sede. Si en esas sedes queda una caja abierta, dice que el día
todavía no termina (RF-CAJ-05). Es la promesa de cada noche: cerrar sabiendo
cuánto ganó. (Requerimiento nuevo del 10-dic-2026, decisión F3 de la
fundadora en la propuesta de la Fase 0, `../propuestas/fase-0.md`.)

**De fábrica.** Quién ve la cifra sigue el permiso «Ver costo y ganancia»
(RF-NEG-05): el dueño y el contador sí, el encargado según la regla, el
vendedor y el cajero no. El dueño lo cambia en el panel de reglas
(RF-REG-01). La cifra no tiene reglas propias.

**Casos que cubre su prueba:**

- Dado un día con tres polos de costo S/ 15.00 vendidos a S/ 35.00 y un
  pantalón de costo S/ 40.00 vendido a S/ 70.00, cuando el dueño cierra la
  caja y registra lo contado, entonces ve que hoy ganó S/ 90.00, y lo cobrado
  sigue siendo S/ 175.00 en su propia tarjeta.
- Dado ese mismo día, cuando el dueño todavía está contando la caja, entonces
  no ve la ganancia hasta registrar lo contado.
- Dado que hoy se devolvió uno de esos polos, entonces la ganancia del día es
  S/ 70.00.
- Dado un polo vendido hoy con «costo por completar», entonces la tarjeta dice
  que a 1 prenda le falta el costo, ofrece completarlo y muestra la ganancia
  como incompleta, nunca como la ganancia del día.
- Dado que se completa ese costo, entonces la ganancia del día se recalcula y
  deja de ser incompleta.
- Dado un día en que se vendió con descuentos por debajo del costo, entonces
  dice que hoy perdió, con la cifra, en el color del texto y no en el de un
  error.
- Dado un cajero sin el permiso de ver la ganancia, cuando cierra su caja,
  entonces no ve la ganancia del día, ni en el cierre ni en los reportes.
- Dado dos cajas en una sede y una todavía abierta, cuando el dueño cierra la
  otra, entonces ve la ganancia de lo vendido hasta ese momento y que el día
  todavía no termina.
- Dado dos sedes, entonces el dueño ve la ganancia del día de todo el negocio y
  el encargado, solo la de su sede.
- Dado una caja que cierra sin ninguna venta en el día, entonces dice que hoy
  no hubo ventas, sin una cifra de ganancia.
