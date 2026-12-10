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

**De fábrica.** El aviso le llega solo al dueño. El dueño elige en el panel de
reglas (RF-REG-01) a quién más le llega.

**Casos que cubre su prueba:**

- Dado un negocio del Nuevo RUS, cuando registra una segunda sede, entonces la
  sede se crea y el dueño recibe el aviso de que no cabe en su régimen.
- Dado que las ventas del año llegan al 80 % del tope del Nuevo RUS (S/ 96,000
  cuando se escribió el documento), entonces el dueño recibe un aviso y el
  vendedor no ve nada.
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
