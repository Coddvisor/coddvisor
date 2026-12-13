# RF-REP Ganancia y reportes

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-REP-01 Ganancia real por prenda desde la primera venta

Ola: 1

**La regla.** La tienda ve cuánto ganó de verdad con cada prenda desde la
primera venta: lo cobrado menos el costo, los descuentos y los reversos. El
costo de cada línea se congela al vender, desde la primera venta; la pantalla
puede llegar después, dentro de la ola 1, sin perder un dato. Vale para el
negocio que lleva costo y ganancia (RF-REG-02). Si lo enciende después de
vender sin él, las ventas de antes no tienen costo congelado, y su ganancia
sale incompleta, nunca como ganancia. (Cambio del 10-dic-2026, decisión de la
fundadora: antes, toda tienda llevaba costo y ganancia.)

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
- Dado un negocio que no lleva costo y ganancia, entonces ninguna pantalla
  muestra costo ni ganancia, y los reportes muestran lo vendido.

## RF-REP-02 Reportes del día

Ola: 1

**La regla.** Los reportes del día muestran ventas, cobros por medio, gastos,
compras, caja, reversos y lo que quedó pendiente. Un negocio que no lleva su
caja (RF-CAJ-07) ve lo mismo sin turnos ni cierres: lo cobrado del día por
medio de cobro. (Cambio del 10-dic-2026: antes, todo negocio tenía turnos de
caja, y los reportes no mostraban gastos ni compras.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un vendedor, entonces solo ve los reportes de su turno o, si el
  negocio no lleva su caja, solo lo que cobró él ese día.
- Dado el dueño, entonces ve el día de todas sus sedes en una sola pantalla.
- Dado un negocio que no lleva su caja, entonces el reporte del día muestra
  lo cobrado por medio de cobro, sin turnos, aperturas ni cierres.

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
abierta, que es la de quien vende (RF-CAJ-06). Un día sin dato es uno en que
no se vendió, lleve o no el negocio su caja (RF-CAJ-07). (Cambio del
10-dic-2026: antes, un día sin dato era uno en que la caja no se abrió.)

**De fábrica.** Nada propio de la tienda. En el Perú, la semana empieza el
lunes.

**Casos que cubre su prueba:**

- Dado S/ 1,284.50 cobrados hoy y S/ 1,146.90 el martes pasado, entonces la
  tarjeta de la cifra dice S/ 1,284.50 y, junto a ella, que sube 12 % frente al
  martes pasado, con su ícono y su texto. Esa tarjeta tiene una sola cifra.
- Dado que hoy se cobró menos que el martes pasado, entonces la comparación
  dice que baja, con su porcentaje, su ícono y su texto, en el color del texto
  y no en el de un error.
- Dado que el martes pasado no se vendió, o que el negocio tiene menos de una
  semana, entonces en vez de la comparación dice que todavía no hay con
  qué comparar, nunca un porcentaje.
- Dado la tarjeta de las barras, entonces no muestra ninguna cifra hasta que se
  toca una barra, y al tocarla muestra solo la de ese día.
- Dado un día de la semana en que no se vendió, entonces su barra no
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
  cada barra, lo que cobró él ese día, con caja o sin ella (RF-REP-02).

## RF-REP-05 La meta del mes

Ola: 1

**La regla.** El dueño puede ponerse una meta de ventas para el mes. Cuenta lo
vendido en el mes en todo el negocio, cobrado o no: una venta con saldo por
cobrar (RF-VEN-07) también cuenta. La pantalla de quien vende la muestra en
su propia tarjeta (RF-CAJ-06): primero el texto, con cuánto le falta («Le
faltan S/ 271.00 para su meta»), y
después la barra, que acompaña al texto y nunca va sola (EX-21). Cuando la
pasa, lo dice con texto. (Cambio del 10-dic-2026, decisión de la fundadora: antes, la mostraba la pantalla de la caja abierta.)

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

## RF-REP-06 La ganancia del día

Ola: 1

**La regla.** Quien puede ver la ganancia ve cuánto ganó hoy: la suma de la
ganancia de cada prenda vendida en el día (RF-REP-01), con los reversos del
día ya restados. No resta los gastos: un alquiler pagado un día no hace ver ese
día como pérdida, y los gastos se restan en la ganancia del mes (RF-REP-09).
Lo cobrado no es lo ganado: una tienda que cobró S/ 1,000 en polos que le
costaron S/ 700 ganó S/ 300. Va en su propia tarjeta, con una sola cifra
(EX-21), en los reportes del día (RF-REP-02) y en el resumen del día
(RF-REP-07). En un negocio que usa caja, aparece también al cerrarla, después
de registrar lo contado y nunca antes, para que no ayude a ajustar la cuenta a
lo esperado (RF-CAJ-04). Si alguna prenda vendida hoy no tiene costo, la
tarjeta lo dice, con cuántas son y cómo completarlo (RF-CAT-09), y la cifra se
muestra como incompleta, nunca como la ganancia del día. Lo mismo con una
venta por monto (RF-VEN-13), que no tiene costo: la tarjeta dice cuánto se
vendió sin producto. (Cambio del 12-dic-2026, propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: antes, toda venta
tenía prendas.) Una ganancia que baja
de cero se dice con palabras («Hoy perdió S/ 25.00»), en el color del texto y
nunca en el de un error. La cifra es la del día en las sedes que ve esa
persona: el dueño, todo el negocio; el encargado, su sede. Es la promesa de
cada noche: cerrar sabiendo cuánto ganó. Solo existe en un negocio que lleva
costo y ganancia (RF-REG-02). (Requerimiento nuevo del 10-dic-2026, decisión
de la fundadora.)

**De fábrica.** Quién ve la cifra sigue el permiso «Ver costo y ganancia»
(RF-NEG-05): el dueño y el contador sí, el encargado según la regla, el
vendedor y el cajero no. El dueño lo cambia en el panel de reglas
(RF-REG-01). La cifra no tiene reglas propias.

**Casos que cubre su prueba:**

- Dado un día con tres polos de costo S/ 15.00 vendidos a S/ 35.00 y un
  pantalón de costo S/ 40.00 vendido a S/ 70.00, cuando la dueña abre el
  resumen del día, entonces ve que hoy ganó S/ 90.00, y lo cobrado sigue
  siendo S/ 175.00 en su propia tarjeta.
- Dado ese mismo día y S/ 600 de alquiler anotados hoy como gasto, entonces la
  ganancia del día sigue siendo S/ 90.00.
- Dado un negocio que usa caja, cuando el dueño todavía está contando la caja,
  entonces no ve la ganancia hasta registrar lo contado.
- Dado que hoy se devolvió uno de esos polos, entonces la ganancia del día es
  S/ 70.00.
- Dado un polo vendido hoy con «costo por completar», entonces la tarjeta dice
  que a 1 prenda le falta el costo, ofrece completarlo y muestra la ganancia
  como incompleta, nunca como la ganancia del día.
- Dado que se completa ese costo, entonces la ganancia del día se recalcula y
  deja de ser incompleta.
- Dado una venta de S/ 120 por monto hoy, entonces la tarjeta muestra la
  ganancia como incompleta y dice que S/ 120 se vendieron sin producto.
- Dado un día en que se vendió con descuentos por debajo del costo, entonces
  dice que hoy perdió, con la cifra, en el color del texto y no en el de un
  error.
- Dado un ayudante sin el permiso de ver la ganancia, entonces no la ve en
  ninguna pantalla.
- Dado dos sedes, entonces el dueño ve la ganancia del día de todo el negocio y
  el encargado, solo la de su sede.
- Dado un día sin ninguna venta, entonces dice que hoy no hubo ventas, sin una
  cifra de ganancia.
- Dado un negocio que no lleva costo y ganancia, entonces la tarjeta no
  aparece.

## RF-REP-07 Cuánta plata le quedó hoy

Ola: 1

**La regla.** El resumen del día dice, sin contar billetes, cuánta plata entró
y salió hoy: lo cobrado por cada medio (efectivo, billetera, tarjeta,
transferencia), menos los gastos y las compras pagados con ese medio
(RF-CAJ-08 y RF-CAJ-10), y lo que
le deben las ventas fiadas de hoy (RF-VEN-07). La plata que puso el dueño
suma, y la que sacó para la casa resta (RF-CAJ-12), cada una en su propia
línea y nunca en lo cobrado. Lo que salió sin clasificar (RF-CAJ-13) resta en
su medio, en su propia línea. Las demás entradas y salidas de la caja
(RF-CAJ-03), como el sencillo para el vuelto o el depósito al banco, suman o
restan en el efectivo, cada una en su línea («Depositó S/ 300.00 en el
banco»). Si en un medio salió más de lo que entró, se
dice con palabras («En efectivo salieron S/ 50.00 más de lo que entró hoy»),
en el color del texto y nunca en el de un error. (Cambio del 12-dic-2026,
propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: antes, solo restaban los gastos y las compras,
y no se decía cómo se muestra un medio en negativo.) Primero va el texto, una idea
por línea («En efectivo le quedaron S/ 320.00»), y las cifras van en el color
del texto. Es lo que reemplaza la cuenta del cuaderno al final del día, y
funciona igual si el negocio usa caja o no. Con caja, no reemplaza el cierre:
el cierre cuenta lo que hay (RF-CAJ-04), y el resumen dice lo que se anotó. Se
puede ver en cualquier momento del día, también sin conexión, con lo que tiene
el aparato.

**De fábrica.** Quién lo ve sigue el permiso «Ver los reportes del día»
(RF-NEG-05): un ayudante ve solo lo suyo.

**Casos que cubre su prueba:**

- Dado S/ 400 cobrados hoy en efectivo y S/ 80 de gastos pagados en efectivo,
  entonces el resumen dice que en efectivo le quedaron S/ 320.00.
- Dado S/ 150 cobrados por Yape y S/ 15 de pasaje pagado por Yape, entonces
  dice que por Yape le quedaron S/ 135.00.
- Dado una venta de S/ 200 fiada hoy con S/ 80 pagados, entonces los S/ 80
  cuentan en su medio y el resumen dice que hoy quedaron S/ 120.00 por cobrar.
- Dado un día sin gastos, entonces el resumen no muestra una línea de gastos en
  cero.
- Dado S/ 400 cobrados hoy en efectivo, S/ 500 que puso la dueña y S/ 100 que
  sacó para la casa, ambos en efectivo, entonces el resumen dice que en
  efectivo le quedaron S/ 800.00, y lo cobrado sigue siendo S/ 400.00.
- Dado S/ 60 en efectivo anotados como «No sé todavía», entonces el resumen
  los resta del efectivo, en una línea que dice que faltan clasificar.
- Dado S/ 600 cobrados hoy en efectivo y S/ 300 depositados al banco desde la
  caja, entonces el resumen dice en su línea que depositó S/ 300.00, y en
  efectivo le quedaron S/ 300.00.
- Dado S/ 100 cobrados en efectivo y S/ 150 sacados para la casa en efectivo,
  entonces dice que en efectivo salieron S/ 50.00 más de lo que entró hoy, sin
  color de error.
- Dado un ayudante, entonces el resumen es solo de lo que cobró y gastó él.
- Dado ventas, gastos o plata del dueño anotados sin conexión en este aparato
  que todavía no suben, entonces el resumen los cuenta y dice que hay
  anotaciones por subir.

## RF-REP-08 Lo más vendido

Ola: 1

**La regla.** Los reportes muestran las prendas que más se venden, por
unidades y por importe, en el período que se elige con las píldoras Hoy, Semana
y Mes (RF-REP-04), y las que no se vendieron en los últimos días. Cada fila
dice el nombre de la prenda y su cifra; con talla y color, se ve por modelo y,
al tocarlo, por talla y color. Las devoluciones del período se restan. Ayuda a
saber qué volver a comprar y qué rematar.

**De fábrica.** Muestra las 10 primeras, y «sin vender» son las prendas que no
se vendieron en 30 días; esa lista también muestra 10 y trae más solo al
pedirlas, por partes. El dueño cambia los dos números en el panel de reglas
(RF-REG-01). Quién lo ve sigue «Ver los reportes del día» (RF-NEG-05).

**Casos que cubre su prueba:**

- Dado 12 polos y 3 casacas vendidos en la semana, cuando la dueña elige
  Semana, entonces el polo va primero por unidades.
- Dado que las 3 casacas suman S/ 360 y los 12 polos S/ 300, cuando elige ver
  por importe, entonces la casaca va primero.
- Dado un polo vendido y devuelto en la misma semana, entonces no cuenta en la
  semana.
- Dado una blusa que no se vende desde hace 31 días, entonces aparece entre las
  que no se vendieron.
- Dado un negocio que usa talla y color, cuando toca el polo, entonces ve cuánto
  se vendió de cada talla y color.
- Dado un negocio con 5 mil prendas, entonces ni la lista de lo más vendido
  ni la de lo que no se vende traen más de las que muestran.

## RF-REP-09 La ganancia del mes

Ola: 1

**La regla.** El mes muestra lo que ganó: la ganancia de las prendas
vendidas en el mes (RF-REP-01) menos los gastos del mes (RF-CAJ-08). Las
compras de mercadería no se restan: lo comprado se vuelve costo cuando se
vende (RF-CAJ-10). La cifra va con su comparación frente al mes anterior en palabras («En diciembre ganó S/ 2,140.00, sube
8 % frente a noviembre»). Dice «ganó» solo con el costo; sin costo, nunca. Debajo, en su propia tarjeta, cuánto se gastó por
categoría. Si el negocio no lleva costo y ganancia, la tarjeta muestra lo
vendido y lo gastado en el mes, y explica que para ver la ganancia necesita
anotar el costo, con el camino para encenderlo (RF-REG-02). Si a alguna prenda
vendida le falta el costo, o si hubo ventas por monto (RF-VEN-13), la cifra
sale incompleta, como en RF-REP-06. Lo
malo se dice claro y sin color de error. La plata que el dueño puso o sacó
para la casa (RF-CAJ-12) no cuenta. Lo que salió sin clasificar (RF-CAJ-13) no
se resta, y mientras quede algo sin clasificar la cifra sale incompleta, como
en RF-REP-06: junto a ella dice cuánto falta clasificar, con el camino para
hacerlo, y no muestra el porcentaje frente al mes anterior. Si el negocio no
lleva costo y ganancia, la tarjeta muestra también lo comprado de mercadería
en el mes, en su propia línea. (Cambio del 12-dic-2026, propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: antes, no
existían la plata del dueño ni lo que salió sin clasificar, y sin costo la
tarjeta no mostraba lo comprado. También: antes, la cifra decía «le
quedaron», igual que la plata del resumen del día, que es otra cifra.)

**De fábrica.** Quién lo ve sigue «Ver costo y ganancia» (RF-NEG-05). El mes
empieza el día 1.

**Casos que cubre su prueba:**

- Dado S/ 3,000 de ganancia de prendas en el mes y S/ 860 de gastos, entonces
  dice que en el mes ganó S/ 2,140.00.
- Dado S/ 1,982 que ganó el mes anterior, entonces dice que sube 8 %
  frente a ese mes.
- Dado un mes anterior sin ventas o con pérdida, entonces no muestra un
  porcentaje: dice cuánto ganó o perdió en cada mes.
- Dado gastos de S/ 600 en alquiler y S/ 260 en pasajes, entonces la tarjeta de
  gastos los muestra por categoría.
- Dado S/ 300 que la dueña sacó para la casa en el mes, entonces lo que ganó en
  el mes no cambia.
- Dado un negocio sin costo, entonces la tarjeta del mes nunca dice «ganó».
- Dado S/ 90 sin clasificar en el mes, entonces la cifra sale incompleta, dice
  junto a ella que faltan clasificar S/ 90.00 y no muestra el porcentaje frente
  al mes anterior.
- Dado un negocio sin costo que vendió S/ 4,000, gastó S/ 600 y compró S/ 2,500
  de mercadería en el mes, entonces la tarjeta muestra las tres cifras, cada
  una en su línea.
- Dado gastos mayores que la ganancia, entonces dice cuánto perdió en el mes,
  con su cifra, en el color del texto.
- Dado un negocio que no lleva costo y ganancia, entonces muestra lo vendido y
  lo gastado, y no una ganancia.
- Dado un ayudante sin el permiso de ver la ganancia, entonces no ve esta
  tarjeta.
