# RF-CAJ Caja

Cada sol que entra o sale de una caja tiene motivo y responsable, y turno si
el negocio lleva su caja. Llevarla es una decisión de cada negocio
(RF-CAJ-07). (Cambio del 10-dic-2026: antes, todo negocio que vendía abría y
cerraba su caja.)

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-CAJ-01 Medios de cobro y dónde cae el dinero

Ola: 0 y 1

**La regla.** Los medios de cobro son datos de cada tienda. El dueño los
configura en Ajustes, en el panel de reglas (RF-REG-01). Agrega un medio con su
nombre y elige dónde cae su dinero: la caja, una cuenta o un aplicativo. Dice
también si pide el número de operación y desde qué monto su cobro queda por
confirmar (RF-VEN-06). Prende o apaga cada medio y ordena cómo salen al cobrar.
Al cobrar salen solo los prendidos, en ese orden (RF-VEN-05).

El efectivo siempre está. Es el único medio que no se apaga ni se elimina, su
dinero cae siempre en la caja y es el único que da vuelto: los demás reciben,
como mucho, lo que falta cobrar. Ningún medio está escrito en el programa: que
el efectivo no se apague y que dé vuelto son datos suyos, no dependen de su
nombre.

Dos medios no se llaman igual, sin contar mayúsculas, tildes ni espacios. Un
medio que ya se usó no se elimina: se apaga. Cada cobro guarda el nombre del
medio y dónde cayó su dinero, así que renombrar un medio, apagarlo o cambiar
dónde cae rige para los cobros que empiezan después (RNF-CFG-02): las ventas,
las cajas y los reportes de antes no cambian. Lo ya cobrado se cuenta y se
devuelve también por los medios que hoy están apagados.

Los medios como datos son de la ola 0; la pantalla del dueño, el orden al
cobrar y el vuelto, de la ola 1.

(Cambio del 10-dic-2026: antes, la tienda registraba sus medios y dónde caía
su dinero, el documento no decía con qué medios nacía, y el dueño podía
agregar medios, pero no apagarlos ni ordenarlos.)

**De fábrica.** Los medios de fábrica son un dato del país. En el Perú, la
tienda nace con tres, prendidos y en este orden: efectivo, que cae en la caja;
Yape y Plin, que caen en la cuenta del dueño, piden el número de operación y
quedan por confirmar desde S/ 200 (RF-VEN-06). La transferencia, la tarjeta u
otro medio los agrega el dueño. Una plantilla de rubro puede sumar los suyos.
El orden y el monto de Plin están propuestos.

**Casos que cubre su prueba:**

- Dado una tienda nueva, entonces tiene efectivo, Yape y Plin prendidos, en
  ese orden.
- Dado Yape configurado para caer en la cuenta del dueño, cuando se cobra por
  Yape, entonces ese dinero no suma al efectivo de la caja.
- Dado un medio nuevo, «Vales», que cae en la caja, cuando se cobran S/ 30
  con él, entonces lo esperado en la caja sube S/ 30 (RNF-CFG-01).
- Dado ventas cobradas con Plin, cuando el dueño apaga Plin, entonces Plin
  deja de salir al cobrar, y esas ventas lo siguen nombrando en el historial
  y en los reportes.
- Dado Plin apagado con una caja abierta que ya cobró S/ 30 por Plin, cuando
  se cierra, entonces el cierre muestra Plin con S/ 30 esperados.
- Dado Plin apagado, cuando el dueño lo prende de nuevo, entonces vuelve a
  salir al cobrar en su lugar.
- Dado el efectivo, cuando el dueño abre los medios de cobro en Ajustes,
  entonces no tiene cómo apagarlo, eliminarlo ni cambiar dónde cae su dinero.
- Dado el efectivo renombrado «Contado», entonces sigue sin poder apagarse:
  lo decide su dato, no su nombre.
- Dado ventas por Yape en un turno ya cerrado, cuando el dueño cambia Yape
  para que caiga en la caja, entonces ese cierre no cambia.
- Dado que el dueño renombra Plin como «Plin del negocio», entonces las ventas
  de antes siguen diciendo «Plin».
- Dado Yape, cuando el dueño agrega otro medio llamado «yape», entonces no se
  guarda.
- Dado Plin, que ya se usó, cuando el dueño intenta eliminarlo, entonces el
  sistema le ofrece apagarlo.
- Dado que el dueño pone Yape primero, cuando se cobra, entonces Yape sale
  primero.
- Dado que el dueño apaga Plin mientras otra caja, sin conexión, cobra con
  Plin, cuando esa venta sube, entonces queda cobrada con Plin, tal cual.
- Dado un encargado, entonces ve los medios de cobro, pero no los cambia.

## RF-CAJ-02 Abrir la caja con su fondo

Ola: 1

**La regla.** Cada caja se abre con su fondo y con un responsable. Nunca hay dos
turnos abiertos en la misma caja.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado la caja 1 de una sede, cuando el cajero la abre con S/ 100, entonces el
  turno queda a su nombre con ese fondo.
- Dado un turno abierto en la caja 1, cuando alguien intenta abrir otro,
  entonces la base de datos lo impide.

## RF-CAJ-03 Entradas y salidas de dinero con motivo

Ola: 1

**La regla.** Toda entrada o salida de efectivo que no sea una venta lleva su
motivo.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado que se pagan S/ 15 de movilidad con dinero de la caja, cuando se
  registra, entonces el sistema exige el motivo y resta los S/ 15 de lo
  esperado.
- Dado una salida sin motivo, entonces no se guarda.

## RF-CAJ-04 Cerrar la caja viendo lo esperado

Ola: 1

**La regla.** La caja se cierra mostrando lo esperado, y la diferencia queda
registrada. Un turno cerrado no se reabre: una corrección cae en el turno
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

Ola: 1

**La regla.** El día de una sede se ve con todas sus cajas: lo esperado, lo
contado y las diferencias.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado dos cajas en una sede, cuando el encargado revisa el día, entonces ve las
  dos cajas con sus diferencias y el total.
- Dado una caja sin cerrar, entonces el día aparece como incompleto.

## RF-CAJ-06 El inicio de la caja

Ola: 1

**La regla.** Es la pantalla de quien atiende la caja mientras está abierta.
No es el inicio del negocio: el inicio del dueño sigue lo que pide EX-07, tres
o cuatro acciones y las tres cifras (cuánto tiene, cuánto le deben y cuánto
debe). Arriba va lo cobrado hoy en esa caja, en una sola cifra grande. Debajo,
dos acciones en una sola fila que ocupa todo el ancho: «Vender», el único botón ámbar de la pantalla
(EX-10), y «Registrar gasto», que es una salida con motivo (RF-CAJ-03).
Debajo, una tarjeta por tema, cada una con una sola cifra (EX-21): lo que le
deben (RF-VEN-07), la meta del mes (RF-REP-05) y lo que se está acabando
(RF-CAT-11). Los gráficos de la semana quedan un nivel adentro, en los
reportes del día (RF-REP-04).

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
- Dado que se toca «Registrar gasto», entonces se pide el motivo antes de
  guardar (RF-CAJ-03).
- Dado un negocio sin meta y sin nada que se acabe, entonces solo aparece la
  tarjeta de lo que le deben, si le deben algo.
- Dado el dueño, cuando entra sin atender una caja abierta, entonces ve el
  inicio del negocio (EX-07) y no esta pantalla.

## RF-CAJ-07 Llevar la caja es una decisión de cada negocio

Ola: 1

**La regla.** Abrir la caja con su fondo, anotar sus entradas y salidas y
cerrarla viendo lo esperado (RF-CAJ-02 a RF-CAJ-06) es llevar la caja. Cada
negocio decide si la lleva: el dueño la prende o la apaga en Ajustes, en el
panel de reglas (RF-REG-01). Apagada, se vende sin abrir la caja y quien vende
entra directo a vender. Cada venta, cada cobro y cada gasto queda con su
fecha, su medio de cobro, su motivo si lo pide y quién lo hizo, sin turno. No
existen la apertura, el cierre, la pantalla de la caja abierta ni la caja en
el menú, y lo cobrado se ve por día y por medio de cobro en los reportes del
día (RF-REP-02). Prenderla o apagarla rige desde ese momento: lo anterior
conserva su turno o su falta de turno (RNF-CFG-02). Con una caja abierta no se
apaga: primero se cierra. (Cambio del 10-dic-2026: antes, todo negocio que
vendía abría y cerraba su caja.)

**De fábrica.** Prendida. El dueño la apaga en el panel de reglas
(RF-REG-01).

**Casos que cubre su prueba:**

- Dado un negocio con la caja apagada, cuando vende, entonces la venta se
  cierra sin pedir abrir la caja y queda sin turno, con su fecha, su medio de
  cobro y quién la hizo.
- Dado la caja apagada, entonces no aparecen abrir la caja, cerrarla, la
  pantalla de la caja abierta ni la caja en el menú, y los reportes del día
  muestran lo cobrado por medio de cobro.
- Dado la caja apagada, cuando se paga un gasto en efectivo, entonces queda
  con su motivo y su medio de cobro, sin turno y sin restar de ninguna caja.
- Dado una caja abierta, cuando el dueño intenta apagar la caja, entonces el
  sistema le pide cerrarla primero y no la apaga.
- Dado que el dueño prende la caja a media jornada, cuando se intenta la
  venta siguiente, entonces se pide abrir la caja con su fondo, y las ventas
  de antes siguen sin turno.
- Dado un encargado o un vendedor, entonces ve si la caja está prendida, pero
  no la prende ni la apaga.
