# RF-TRI Situación tributaria

La situación tributaria cambia los papeles que salen, no los pasos de la venta.

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-TRI-01 Asistente de RUC y régimen

Ola: 0

**La regla.** El dueño ingresa su RUC y su régimen en un asistente paso a paso.
El sistema los comprueba y le propone sus series. Nadie edita las tasas de
impuestos.

**De fábrica.** Nada: es igual en toda tienda. Las tasas de impuestos no se
cambian desde ninguna pantalla.

**Casos que cubre su prueba:**

- Dado un RUC válido, cuando el dueño lo ingresa, entonces el sistema trae la
  razón social y el régimen y le pide confirmarlos.
- Dado que el servicio que comprueba el RUC no responde, entonces el negocio
  queda como «RUC por comprobar» y el sistema reintenta solo. No emite nada
  hasta comprobarlo.
- Dado cualquier persona, cuando busca cómo cambiar una tasa de impuesto,
  entonces no existe pantalla para hacerlo.

## RF-TRI-02 Situación tributaria con fecha

Ola: 0

**La regla.** La situación tributaria del negocio se guarda con la fecha desde
la que rige. Dice qué puede emitir el negocio y qué operaciones caben en su
régimen. Un cambio rige desde su fecha y no toca lo anterior.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un negocio sin RUC que pasa al Nuevo RUS el 1-mar, entonces la venta que
  hizo el 28-feb sigue siendo para siempre una venta sin RUC.
- Dado un cambio de situación tributaria, cuando se registra, entonces el plan
  comercial no cambia (RF-PLA-01).
- Dos situaciones tributarias que se cruzan en fechas son imposibles: la base lo
  impide.

## RF-TRI-03 Sin RUC no sale nada hacia el cliente

Ola: 1

**La regla.** Un negocio sin RUC no entrega nada a quien compra: ni impreso ni
por mensaje. Depende de la opinión escrita de un tributarista: mientras falte,
la primera tienda sin RUC no entra a vender. Eso frena a esa tienda, no la
construcción.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un negocio sin RUC, cuando cobra una venta, entonces no aparece ningún
  botón para imprimir, compartir ni enviar.

## RF-TRI-04 Nuevo RUS con talonario

Ola: 1

**La regla.** Un negocio del Nuevo RUS que sigue dando su boleta de talonario
registra sus ventas en el sistema. Anotar el número de esa boleta es opcional.

**De fábrica.** Anotar el número de la boleta de talonario está apagado. El
dueño lo enciende en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado un negocio del Nuevo RUS con el campo apagado, cuando cobra, entonces la
  venta se cierra sin pedir número de talonario.
- Dado que el dueño enciende el campo en el panel de reglas, cuando se cobra,
  entonces el sistema pide el número y no deja repetirlo en la misma serie.

## RF-TRI-05 Aviso cuando algo no cabe en el régimen

Ola: 1

**La regla.** Cuando una operación no cabe en el régimen del negocio, por
ejemplo una segunda sede o acercarse a los topes del Nuevo RUS, el sistema la
registra igual, no la bloquea y avisa.

En el Nuevo RUS, los topes miran las ventas y también las compras, cada
una por separado, y del año y de cada mes: basta que una de las cuatro
cifras pase su tope para que el negocio ya no quepa (D. Leg. 937, art. 3.1).
Las compras que cuenta el sistema son las que el negocio registra: la
mercadería que ingresa con su costo (RF-CAT-09). Cada venta y cada compra
cuenta en el mes y el año de su fecha, y lo anulado o devuelto se resta.

Cuando una cifra pasa su tope, el aviso dice que ese mes ya no cabe en el
Nuevo RUS y que el régimen nuevo se elige en ese mismo mes. Si no lo elige,
queda en el Régimen General (art. 12.1). El aviso no decide por el dueño: le
dice qué cifra pasó, cuánto, y que lo converse con su contador. (Cambio del
10-dic-2026: antes, solo contaba las ventas del año. Una tienda que compraba
fuerte en un mes para la campaña salía del régimen sin aviso, y si las compras
pasan el tope, SUNAT presume ventas no declaradas sin admitir prueba en
contra, art. 18.)

**De fábrica.** El aviso le llega solo al dueño. El dueño elige en el panel de
reglas (RF-REG-01) a quién más le llega. Se avisa desde el 80 % de cada tope:
ese 80 % es un dato de Coddvisor, guardado junto a los topes. Los topes son
datos de la ley, cada uno con su vigencia y su norma: cuando cambian, se agrega
el valor nuevo y el programa no se toca. Cuando se escribió este documento,
eran S/ 96,000 al año y S/ 8,000 al mes, en ventas y en compras.

**Casos que cubre su prueba:**

- Dado un negocio del Nuevo RUS, cuando registra una segunda sede, entonces la
  sede se crea y el dueño recibe el aviso de que no cabe en su régimen.
- Dado que las ventas del año llegan al 80 % del tope del año, entonces el
  dueño recibe un aviso y el vendedor no ve nada.
- Dado que las ventas del año son S/ 40,000 y en noviembre ingresa mercadería
  por S/ 9,000, cuando se registra el ingreso, entonces el ingreso se guarda y
  el dueño recibe el aviso de que las compras de noviembre pasaron el tope del
  mes, de que noviembre ya no cabe en el Nuevo RUS y de que el régimen nuevo se
  elige ese mismo mes.
- Dado que las ventas de un mes llegan a S/ 6,400, el 80 % del tope del mes,
  entonces el dueño recibe un aviso de ese mes, aunque las ventas del año estén
  lejos del tope del año.
- Dado que las compras del año llegan al 80 % del tope del año y las ventas
  no, entonces el dueño recibe el aviso de las compras.
- Dado un mes con S/ 8,200 en ventas, cuando se anula una venta de S/ 500 de
  ese mes, entonces la cifra del mes baja a S/ 7,700 y el aviso dice que el mes
  está cerca del tope, ya no que lo pasó.
- Dado que el tope cambia desde una fecha, entonces cada mes se mide con el
  tope del mes vigente en ese mes, y el año, con el tope del año vigente el día
  en que se registra la operación.
- Dado que el dueño cambia en el panel quién recibe el aviso, entonces desde ese
  momento también le llega a la persona que eligió.

## RF-TRI-06 Negocio con RUC en otro régimen antes de la ola 2

Ola: 0, 1 y 2

**La regla.** Un negocio con RUC en el Régimen MYPE Tributario, el Especial o el
General se registra y carga su catálogo desde la ola 0. Vende con el sistema
desde la ola 2, cuando llega la emisión electrónica. La excepción es de la
ola 1: un negocio que ya vendía con el sistema sin RUC o en el Nuevo RUS y pasa
a uno de esos regímenes sigue registrando sus ventas igual, sin perder nada.
El sistema le explica que, hasta la ola 2, sus comprobantes los emite por
fuera, y no le entrega nada a quien compra. (Cambio del 10-dic-2026, decisión de la fundadora: antes, todo negocio en otro régimen dejaba de vender hasta la ola 2.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un negocio sin RUC que vende con el sistema, cuando registra su RUC en
  el Régimen MYPE, entonces sigue vendiendo como antes, el sistema le explica
  que sus comprobantes los emite por fuera hasta la ola 2, y no aparece ningún
  botón para entregar nada a quien compra.
- Dado un negocio del Régimen MYPE en la ola 1, cuando intenta abrir caja, o
  vender si no lleva su caja (RF-CAJ-07), entonces el sistema le explica que
  venderá cuando llegue la emisión
  electrónica y lo deja seguir cargando su catálogo.
- Dado ese negocio, cuando llega la ola 2, entonces vende sin volver a cargar
  nada.

## RF-TRI-07 El medidor del régimen

Ola: 1

**La regla.** Un negocio sin RUC o del Nuevo RUS ve, como un medidor que se va
llenando, cuánto vendió y cuánto compró en el mes frente al tope de su
categoría del régimen simple de su país, que en el Perú es el Nuevo RUS. La
ley cuenta las dos cosas, así que la categoría la fija la mayor; si el
negocio no anota sus compras (RF-CAJ-10), el medidor lo dice y mide solo lo
vendido. Al negocio sin RUC se le mide contra la categoría que le tocaría.
Primero va el texto y después la barra, que nunca va sola (EX-21): «Este mes
vendió S/ 3,600.00 de los S/ 5,000.00 de la categoría 1. Si sacara su RUC,
pagaría S/ 20 al mes» (cifras de cuando se escribió). Al acercarse al tope avisa, y al pasarlo dice cuánto
pasó, qué categoría o qué régimen le toca y cuánto pagaría, con el camino a la
guía para sacar el RUC (RF-TRI-08). Nunca bloquea una venta ni ninguna otra
cosa: vender y registrar siguen siempre, porque las ventas que no se registran
igual ocurren, y el historial de lo vendido es lo que lo ayuda a formalizarse
(RF-TRI-05). El período, que en el Perú es el mes, los topes, las categorías
y las cuotas son parámetros legales del país con su fecha, nunca números del
programa: un cambio de la ley se carga como dato y rige desde su fecha. Lo
anual lo sigue avisando RF-TRI-05. Sus casos los revisa un contador antes de
construirlo. Lo que cuenta es lo vendido,
cobrado o no, como la meta del mes (RF-REP-05). (Requerimiento nuevo del
10-dic-2026, decisión de la fundadora.)

**De fábrica.** Lo ve solo el dueño, en el inicio del negocio (EX-07). Avisa
al llegar al 80 % del tope de su categoría. El dueño elige en el panel de
reglas (RF-REG-01) a quién más le llega y en qué porcentaje avisa.

**Casos que cubre su prueba:**

- Dado S/ 3,000 vendidos y S/ 5,600 comprados en el mes, entonces el medidor
  usa lo comprado, dice que pasó el tope de la categoría 1 y por qué.
- Dado un negocio que no anota sus compras, entonces el medidor dice que mide
  solo lo vendido.
- Dado un negocio sin RUC con S/ 3,600 vendidos en el mes y la categoría 1 del
  Nuevo RUS en S/ 5,000 con cuota de S/ 20 (los datos cuando se escribió este requerimiento),
  entonces el medidor dice cuánto vendió, el tope y que con RUC pagaría S/ 20
  al mes, y la barra va al 72 %.
- Dado que llega a S/ 4,000, entonces avisa que se acerca al tope de la
  categoría 1.
- Dado que pasa los S/ 5,000, entonces dice cuánto pasó, que le toca la
  categoría 2 y cuánto pagaría en ella, y sigue vendiendo sin ningún bloqueo.
- Dado que pasa el tope de la última categoría del Nuevo RUS, entonces dice qué
  régimen le toca y ofrece la guía para sacar el RUC, sin bloquear nada.
- Dado el primer día del mes siguiente, entonces el medidor empieza vacío.
- Dado un negocio del Nuevo RUS de la categoría 1, entonces se mide contra el
  tope de su propia categoría.
- Dado que el país cambia el tope de una categoría desde una fecha, cuando se
  carga el dato nuevo, entonces el medidor usa el nuevo desde esa fecha, sin
  cambiar el programa (RNF-CFG-01).
- Dado un ayudante, entonces no ve el medidor, salvo que el dueño lo haya
  elegido en el panel.

## RF-TRI-08 La guía para sacar el RUC

Ola: 1

**La regla.** Un negocio sin RUC tiene a mano una guía, en palabras de dueño,
con los pasos y los requisitos para sacar su RUC y elegir su régimen: qué
necesita, dónde se hace, cuánto pagaría con lo que vende y qué gana al
formalizarse, como dar boleta a quien la pide. El sistema no hace el trámite.
La guía es un dato del país, con su fecha, y se actualiza sin cambiar el
programa. Se llega a ella desde el medidor (RF-TRI-07) y desde el panel del
negocio. Cuando el negocio registra su RUC, la guía lo lleva al asistente de
RUC y régimen (RF-TRI-01), y su situación tributaria cambia desde esa fecha
(RF-TRI-02). Si elige un régimen que no es el Nuevo RUS, sigue vendiendo
(RF-TRI-06), y la guía se lo dice antes de elegir. (Requerimiento
nuevo del 10-dic-2026, decisión de la fundadora.)

**De fábrica.** Nada: es igual en todo negocio del mismo país.

**Casos que cubre su prueba:**

- Dado un negocio sin RUC, cuando abre la guía desde el medidor, entonces ve
  los pasos y los requisitos, y cuánto pagaría con lo que vendió este mes.
- Dado un negocio con RUC, entonces la guía no aparece en el panel.
- Dado que cambian los requisitos del país, cuando se carga la guía nueva,
  entonces se muestra sin cambiar el programa (RNF-CFG-01).
- Dado que la dueña termina el trámite, cuando registra su RUC desde la guía,
  entonces su situación tributaria cambia desde ese día y sus ventas de antes
  siguen siendo ventas sin RUC (RF-TRI-02).
