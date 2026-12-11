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

Ola: 0 y 2

**La regla.** Un negocio con RUC en el Régimen MYPE Tributario, el Especial o el
General se registra y carga su catálogo desde la ola 0. Vende con el sistema
desde la ola 2, cuando llega la emisión electrónica.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un negocio del Régimen MYPE en la ola 1, cuando intenta abrir caja, o
  vender si no lleva su caja (RF-CAJ-07), entonces el sistema le explica que venderá cuando llegue la emisión
  electrónica y lo deja seguir cargando su catálogo.
- Dado ese negocio, cuando llega la ola 2, entonces vende sin volver a cargar
  nada.
