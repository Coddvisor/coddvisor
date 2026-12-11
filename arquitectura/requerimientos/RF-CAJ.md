# RF-CAJ Caja

Cada sol que entra o sale de una caja tiene motivo, responsable y turno.

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-CAJ-01 Medios de cobro y dónde cae el dinero

Ola: 0

**La regla.** La tienda registra los medios de cobro que usa y dónde cae el
dinero de cada uno: la caja, una cuenta o un aplicativo.

**De fábrica.** El documento no dice con qué medios nace la tienda. Un medio
nuevo se agrega como dato desde el panel (RF-REG-01).

**Casos que cubre su prueba:**

- Dado Yape configurado para caer en la cuenta del dueño, cuando se cobra por
  Yape, entonces ese dinero no suma al efectivo de la caja.
- Dado un medio nuevo, por ejemplo otra billetera, entonces se agrega como dato
  desde el panel (RNF-CFG-01).

## RF-CAJ-02 Abrir la caja con su fondo

Ola: 1

**La regla.** En un negocio que usa caja (RF-REG-02), cada caja se abre con su
fondo y con un responsable. Nunca hay dos turnos abiertos en la misma caja. Un
negocio que no usa caja vende sin abrirla, y sabe cuánta plata le quedó con el
resumen del día (RF-REP-07). (Cambio del 10-dic-2026, decisión de la
fundadora: antes, toda tienda abría su caja.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado la caja 1 de una sede, cuando el cajero la abre con S/ 100, entonces el
  turno queda a su nombre con ese fondo.
- Dado un turno abierto en la caja 1, cuando alguien intenta abrir otro,
  entonces la base de datos lo impide.
- Dado un negocio que no usa caja, entonces vende sin abrir caja y ninguna
  pantalla le pide abrirla ni cerrarla.

## RF-CAJ-03 Entradas y salidas de dinero con motivo

Ola: 1

**La regla.** Toda entrada o salida de efectivo de una caja abierta que no sea
una venta lleva su motivo. Un gasto pagado con el efectivo de la caja es una
de estas salidas, y su motivo es su categoría (RF-CAJ-07).

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado que se pagan S/ 15 de movilidad con dinero de la caja, cuando se
  registra, entonces el sistema exige el motivo y resta los S/ 15 de lo
  esperado.
- Dado una salida sin motivo, entonces no se guarda.

## RF-CAJ-04 Cerrar la caja viendo lo esperado

Ola: 1

**La regla.** En un negocio que usa caja, la caja se cierra mostrando lo
esperado, y la diferencia queda registrada. Un turno cerrado no se reabre: una corrección cae en el turno
siguiente. Contar sin ver lo esperado evita ajustar la cuenta a lo esperado.

**De fábrica.** La tolerancia de diferencia es S/ 0.50 en efectivo. El cajero
cuenta sin ver lo esperado, y el encargado sí lo ve. El dueño cambia las dos en
el panel de reglas (RF-REG-01); la segunda, por rol.

**Casos que cubre su prueba:**

- Dado S/ 540 esperados y S/ 539.70 contados con tolerancia de S/ 0.50, entonces
  la caja cierra sin pedir explicación y la diferencia queda registrada.
- Dado S/ 520 contados, entonces el sistema pide una explicación y avisa al
  dueño.
- Dado la regla de fábrica, cuando el cajero cuenta, entonces no ve lo esperado;
  el encargado sí lo ve.
- Dado un turno cerrado, entonces nadie puede reabrirlo. Una corrección cae en
  el turno siguiente.

## RF-CAJ-05 Revisar el día con varias cajas

Ola: 6

**La regla.** El día de una sede se ve con todas sus cajas: lo esperado, lo
contado y las diferencias. En la ola 1, cada sede tiene una sola caja, y los
ayudantes que venden desde su celular venden en ella. (Cambio del
10-dic-2026, decisión de la fundadora: antes era de la ola 1.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado dos cajas en una sede, cuando el encargado revisa el día, entonces ve las
  dos cajas con sus diferencias y el total.
- Dado una caja sin cerrar, entonces el día aparece como incompleto.

## RF-CAJ-06 El inicio de la caja

Ola: 1

**La regla.** Es la pantalla de quien vende. En un negocio que usa caja,
aparece mientras la caja está abierta, y la cifra es lo cobrado hoy en esa
caja. En uno que no la usa, es la pantalla de vender de todos los días, y la
cifra es lo cobrado hoy por esa persona; la dueña llega a ella con «Vender»
desde el inicio del negocio. No es el inicio del negocio: el inicio del dueño
sigue lo que pide EX-07, tres o cuatro acciones y las tres cifras (cuánto
tiene, cuánto le deben y cuánto debe). Arriba va lo cobrado hoy, en una sola
cifra grande. Debajo, dos acciones en una sola fila que ocupa todo el ancho:
«Vender», el único botón ámbar de la pantalla (EX-10), y «Registrar gasto»,
que anota un gasto con su categoría (RF-CAJ-07) y, con la caja abierta y
pagado en efectivo, es una salida con motivo (RF-CAJ-03). Debajo, una tarjeta
por tema, cada una con una sola cifra (EX-21): lo que le deben (RF-VEN-07), la
meta del mes (RF-REP-05) y lo que se está acabando (RF-CAT-11), esta última
solo si el negocio controla stock. Los gráficos de la semana quedan un nivel
adentro, en los reportes del día (RF-REP-04). (Cambio del 10-dic-2026,
decisión de la fundadora: antes solo existía con la caja abierta, y
«Registrar gasto» era solo una salida de la caja.)

**De fábrica.** Nada propio: la pantalla no tiene reglas suyas. Qué tarjetas
muestra depende del rol (RF-NEG-05), de la meta (RF-REP-05) y del aviso de lo
que se está acabando (RF-CAT-11), que el dueño maneja en el panel de reglas
(RF-REG-01). La de lo que le deben aparece cuando le deben algo.

**Casos que cubre su prueba:**

- Dado una caja abierta con S/ 640 cobrados, entonces la cifra de arriba dice
  S/ 640.00 y debajo están «Vender», el único botón ámbar, y «Registrar gasto».
- Dado una caja recién abierta, todavía sin ventas, entonces la cifra dice
  S/ 0.00 y la pantalla explica cómo hacer la primera venta (EX-14).
- Dado un vendedor, entonces la cifra es la de su turno (RF-REP-02).
- Dado que se toca «Registrar gasto», entonces se piden el monto y la
  categoría antes de guardar (RF-CAJ-07).
- Dado un negocio sin meta y sin nada que se acabe, entonces solo aparece la
  tarjeta de lo que le deben, si le deben algo.
- Dado el dueño, cuando entra sin atender una caja abierta, entonces ve el
  inicio del negocio (EX-07) y no esta pantalla.
- Dado un negocio que no usa caja, cuando un ayudante entra, entonces ve esta
  pantalla con lo que cobró hoy, sin abrir nada.
- Dado un negocio que no controla stock, entonces la tarjeta de lo que se está
  acabando no aparece.

## RF-CAJ-07 Anotar un gasto

Ola: 1

**La regla.** El negocio anota lo que gasta: cuánto, en qué (su categoría),
con qué pagó (efectivo, billetera, tarjeta o transferencia), el día y, si
quiere, una nota. Las categorías nacen de fábrica y el dueño agrega las suyas.
Un gasto pagado en efectivo con la caja abierta sale de esa caja
(RF-CAJ-03). Lo gastado se resta en el resumen del día (RF-REP-07) y en la
ganancia del mes (RF-REP-09). Un gasto anotado no se edita: se anula y se anota
de nuevo, y los dos quedan registrados. Anotar un gasto funciona sin conexión,
como vender.

**De fábrica.** Las categorías de fábrica son mercadería, alquiler, luz y
agua, internet y teléfono, pasajes, sueldos y otros. Son datos del país, no
del programa. El dueño agrega, cambia de nombre o desactiva las suyas en el
panel de reglas (RF-REG-01). Quién anota gastos sigue los roles (RF-NEG-05).

**Casos que cubre su prueba:**

- Dado que la dueña paga S/ 15 de pasaje con Yape, cuando lo anota en
  «Pasajes», entonces queda el gasto con su categoría, su medio y su día, y el
  resumen del día resta S/ 15 de lo cobrado por Yape.
- Dado una caja abierta, cuando se anota un gasto de S/ 20 pagado en efectivo,
  entonces la caja espera S/ 20 menos (RF-CAJ-03).
- Dado un gasto sin monto o sin categoría, entonces no se guarda y la pantalla
  dice qué falta.
- Dado un gasto anotado por error, cuando se anula, entonces deja de restar y
  los dos registros quedan, con autor y motivo.
- Dado que la dueña crea la categoría «Bolsas», entonces aparece para elegir
  en el siguiente gasto, sin tocar el programa (RNF-CFG-01).
- Dado un gasto anotado sin conexión, entonces sube una sola vez cuando vuelve
  la red (RNF-DIS-02).

## RF-CAJ-08 Gastos que se repiten

Ola: 1

**La regla.** Un gasto que se repite, como el alquiler o la luz, se anota una
vez con cada cuánto se repite y qué día. El sistema lo recuerda ese día, con su
monto en soles, y la dueña lo confirma con un toque o lo cambia si pagó otra
cifra. Nunca se anota solo: un gasto cuenta recién cuando alguien lo confirma,
porque puede no haberse pagado.

**De fábrica.** Sin gastos que se repitan. El dueño los crea, cambia o quita.

**Casos que cubre su prueba:**

- Dado un alquiler de S/ 600 que se repite el día 5 de cada mes, cuando llega
  el 5, entonces la dueña ve el recordatorio con S/ 600 y, al confirmarlo,
  queda anotado el gasto.
- Dado que ese mes pagó S/ 650, cuando cambia el monto al confirmarlo, entonces
  queda anotado S/ 650 y el siguiente mes recuerda otra vez S/ 600.
- Dado que no lo confirma, entonces no cuenta como gasto, y el recordatorio
  sigue a la vista hasta que lo confirme o lo descarte.
- Dado un gasto que se repite el 31, cuando el mes tiene 30 días, entonces lo
  recuerda el último día del mes.
