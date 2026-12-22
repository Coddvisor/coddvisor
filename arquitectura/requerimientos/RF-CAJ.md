# RF-CAJ Caja

Cada sol que entra o sale de una caja tiene motivo y responsable, y turno si
el negocio lleva su caja. Llevarla es una decisión de cada negocio
(RF-CAJ-07). (Cambio del 10-dic-2026: antes, todo negocio que vendía abría y
cerraba su caja.)

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-CAJ-01 Medios de cobro y dónde cae el dinero

Ola: 0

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

Todo es de la ola 0, también la pantalla del dueño, el orden al cobrar y el
vuelto.

(Cambio del 10-dic-2026: antes, la tienda registraba sus medios y dónde caía
su dinero, el documento no decía con qué medios nacía, y el dueño podía
agregar medios, pero no apagarlos ni ordenarlos.)
(Cambio del 11-dic-2026, a pedido de DN: antes, los medios de fábrica eran
solo un dato del país, no se decía cuándo nacían, y la pantalla del dueño
era de la ola 1. Hoy son un dato del país y del plan, nacen al abrir el
negocio y todo es de la ola 0.)
(Cambio del 22-dic-2026: las cuentas y el sistema viven en dos bases, y los medios
nacen cuando el negocio entra por primera vez al sistema, con lo de fábrica de ese
día. Antes: al abrir el negocio.)

**De fábrica.** Los medios de fábrica son un dato del país y del plan, y
nacen cuando el negocio entra por primera vez al sistema. Coddvisor agrega o quita medios de fábrica a cada
plan, también al Básico, el gratuito, sin tocar el programa; lo ya nacido no
cambia. En el Perú, en el Básico, la tienda nace con tres, prendidos y en este orden: efectivo, que cae en la caja;
Yape y Plin, que caen en la cuenta del dueño, piden el número de operación y
quedan por confirmar desde S/ 200 (RF-VEN-06). Eso último es de la ola 6: en
la ola 1, Yape y Plin quedan cobrados al registrar, sin número de operación.
(Cambio del 10-dic-2026, decisión de la fundadora: el número de operación y el cobro por confirmar eran de la ola 1.) La transferencia, la tarjeta u
otro medio los agrega el dueño. Una plantilla de rubro puede sumar los suyos.
El orden está propuesto.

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
- Dado que Coddvisor agrega «Transferencia» a los medios de fábrica del plan
  del RUC, cuando se abre un negocio con ese plan, entonces nace con
  efectivo, Yape, Plin y Transferencia, y los negocios de antes no cambian.

## RF-CAJ-02 Abrir la caja con su fondo

Ola: 1

**La regla.** En un negocio que lleva la caja (RF-CAJ-07), cada caja se abre con su
fondo y con un responsable. Nunca hay dos turnos abiertos en la misma caja. Un
negocio que no usa caja vende sin abrirla, y sabe cuánta plata le quedó con el
resumen del día (RF-REP-07). (Cambio del 10-dic-2026, decisión de la
fundadora: antes, toda tienda abría su caja.)

El fondo trae propuesto lo que se dejó al cerrar la última vez (RF-CAJ-04). La
primera vez está vacío, y también la primera después de volver a prender la
caja (RF-CAJ-07): mientras estuvo apagada nadie llevó la cuenta. Si se abre
con otro monto y la diferencia pasa de la tolerancia de RF-CAJ-04, quien abre
dice qué pasó antes de abrir, y el sistema avisa al dueño. (Cambio del
12-dic-2026, a pedido de DN, y lo confirma el administrador que une la
solicitud del plan de la caja: antes, el fondo se escribía cada vez y nadie lo
comparaba con lo que se dejó.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado la caja 1 de una sede, cuando el cajero la abre con S/ 100, entonces el
  turno queda a su nombre con ese fondo.
- Dado un turno abierto en la caja 1, cuando alguien intenta abrir otro,
  entonces la base de datos lo impide.
- Dado un negocio que no usa caja, entonces vende sin abrir caja y ninguna
  pantalla le pide abrirla ni cerrarla.
- Dado una caja que se cerró dejando S/ 100, cuando alguien va a abrirla,
  entonces el fondo propuesto es S/ 100. La primera vez no propone ninguno.
- Dado que la dueña apagó la caja después de dejar S/ 100 y la vuelve a
  prender, cuando alguien la abre, entonces no propone ningún monto.
- Dado que se dejaron S/ 100, cuando se abre con S/ 80, entonces el sistema
  pide decir qué pasó antes de abrir y avisa al dueño.

## RF-CAJ-03 Entradas y salidas de dinero con motivo

Ola: 1

**La regla.** Toda entrada o salida de efectivo de una caja abierta que no sea
una venta lleva su motivo. Un gasto o una compra pagados con el efectivo de la
caja son de estas salidas, y su motivo es su categoría (RF-CAJ-08 y
RF-CAJ-10). (Cambio del 10-dic-2026, decisión de la fundadora: antes, no se
decía que un gasto fuera una salida de la caja.)

Una salida mayor que lo que debe haber en la caja no se guarda: el sistema lo
dice y dice qué hacer. Una entrada o una salida anotada por error se anula
mientras la caja sigue abierta, con su motivo, y los dos registros quedan.
(Cambio del 12-dic-2026, a pedido de DN, y lo
confirma el administrador que une la solicitud del plan de la caja: antes, no
se decía qué pasa si se saca más de lo que hay, cómo se corrige un error ni de
dónde salen los motivos.)

**De fábrica.** Los motivos son datos del país, no del programa. En el Perú,
para lo que entra: sencillo para el vuelto, dinero de la casa y otro. Para lo
que sale: para la casa, depósito al banco y otro. «Otro» pide escribir qué
fue. El dueño agrega, cambia de nombre o apaga los suyos en el panel de reglas
(RF-REG-01). Pagar algo del negocio, como la movilidad, no es uno de estos
motivos: es un gasto, con su categoría (RF-CAJ-08). Los motivos cuya clase es
la plata del dueño («dinero de la casa» y «para la casa») los usa solo quien
puede anotarla (RF-NEG-05), y se les cambia el nombre pero no se apagan
(RF-CAJ-12). «Sin clasificar» es un motivo que pone el sistema y no se apaga
(RF-CAJ-13). (Cambio del 12-dic-2026, propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: antes, todo
el que anotaba en la caja usaba esos motivos, y se podían apagar.)

**Casos que cubre su prueba:**

- Dado que se pagan S/ 15 de movilidad con dinero de la caja, cuando se
  registra, entonces el sistema exige el motivo y resta los S/ 15 de lo
  esperado.
- Dado una salida sin motivo, entonces no se guarda.
- Dado que debe haber S/ 120 en la caja, cuando alguien anota una salida de
  S/ 150, entonces no se guarda y el sistema dice qué hacer.
- Dado una salida anotada por error con la caja abierta, cuando se anula con su
  motivo, entonces lo que debe haber vuelve a subir y los dos registros quedan.
- Dado que el dueño apaga el motivo «Depósito al banco», entonces deja de salir
  al anotar, y lo anotado antes lo sigue nombrando (RNF-CFG-02).

## RF-CAJ-04 Cerrar la caja viendo lo esperado

Ola: 1

**La regla.** En un negocio que lleva la caja (RF-CAJ-07), la caja se cierra
mostrando lo esperado, y la diferencia queda registrada. Un turno cerrado no
se reabre: una corrección cae en el turno siguiente. Después de registrar lo
contado, quien puede ver la ganancia ve la del día (RF-REP-06). (Cambio del
10-dic-2026, decisión de la fundadora: antes, toda tienda cerraba su caja.)

Quien cuenta ve lo esperado: así sabe si le falta anotar algo. El dueño puede
ocultárselo a quien vende, y entonces el sistema solo le dice si cuadra y
guarda cada conteo. Al cerrar se dice cuánto efectivo se deja para la próxima
vez, y el resto queda anotado como guardado. (Cambio del 12-dic-2026, a pedido de DN, y lo confirma el administrador que une
la solicitud del plan de la caja: antes, el cajero contaba sin ver lo esperado,
para que no ajustara la cuenta, y no se decía cuánto se deja.)

**De fábrica.** La tolerancia de diferencia es S/ 0.50 en efectivo. En otro
medio que cae en la caja no hay tolerancia. Quien cuenta ve lo esperado,
también el cajero. El dueño cambia las dos en el panel de reglas (RF-REG-01);
la segunda, para el rol de vendedor o cajero.

**Casos que cubre su prueba:**

- Dado S/ 540 esperados y S/ 539.70 contados con tolerancia de S/ 0.50, entonces
  la caja cierra sin pedir explicación y la diferencia queda registrada.
- Dado S/ 520 contados, entonces el sistema pide una explicación y avisa al
  dueño.
- Dado la regla de fábrica, cuando el cajero cuenta, entonces ve lo esperado,
  igual que el encargado.
- Dado que el dueño se lo oculta a quien vende, cuando el cajero cuenta,
  entonces no ve lo esperado en ninguna parte y el sistema solo le dice si
  cuadra. El dueño y el encargado ven lo esperado y todos los conteos.
- Dado S/ 134.70 contados, cuando el cajero dice que deja S/ 100, entonces
  quedan S/ 34.70 anotados como guardados, y la apertura siguiente propone
  S/ 100 (RF-CAJ-02).
- Dado un turno cerrado, entonces nadie puede reabrirlo. Una corrección cae en
  el turno siguiente.

## RF-CAJ-05 Revisar el día con varias cajas

Ola: 1 y 6

**La regla.** El día de una sede se ve con todas sus cajas: lo esperado, lo
contado y las diferencias. En la ola 1, la pantalla usa una sola caja por
sede, y los ayudantes que venden desde su celular venden en ella; agregar
otra caja desde la pantalla y revisarlas juntas es de la ola 6. La estructura
que admite varias cajas es de la ola 0 (RF-NEG-03). (Cambio del 10-dic-2026, decisión de la fundadora: antes era de la ola 1.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado la ola 1 y una caja abierta, cuando dos ayudantes venden desde sus
  celulares, entonces las dos ventas caen en esa caja, cada una a nombre de
  quien la hizo.
- Dado la ola 1, entonces ninguna pantalla ofrece agregar una segunda caja en
  una sede.
- Dado dos cajas en una sede (ola 6), cuando el encargado revisa el día,
  entonces ve las dos cajas con sus diferencias y el total.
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
«Entró», el único botón ámbar de la pantalla (EX-10), y «Salió» (RF-CAJ-11).
«Entró» lleva a vender y a lo demás que entra; con productos cargados, abre la
pantalla de vender de siempre, sin sumar un toque. «Salió» anota un gasto con
su categoría (RF-CAJ-08) y lo demás que sale; con la caja abierta y pagado en
efectivo, es una salida con motivo (RF-CAJ-03). Debajo, una tarjeta
por tema, cada una con una sola cifra (EX-21): lo que le deben (RF-VEN-07), la
meta del mes (RF-REP-05) y lo que se está acabando (RF-CAT-11), esta última
solo si el negocio controla stock. Los gráficos de la semana quedan un nivel
adentro, en los reportes del día (RF-REP-04). (Cambio del 10-dic-2026,
decisión de la fundadora: antes solo existía con la caja abierta, y
«Registrar gasto» era solo una salida de la caja.) (Cambio del 12-dic-2026,
propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: antes, las dos acciones eran «Vender» y «Registrar
gasto».)

**De fábrica.** Nada propio: la pantalla no tiene reglas suyas. Qué tarjetas
muestra depende del rol (RF-NEG-05), de la meta (RF-REP-05) y del aviso de lo
que se está acabando (RF-CAT-11), que el dueño maneja en el panel de reglas
(RF-REG-01). La de lo que le deben aparece cuando le deben algo.

**Casos que cubre su prueba:**

- Dado una caja abierta con S/ 640 cobrados, entonces la cifra de arriba dice
  S/ 640.00 y debajo están «Entró», el único botón ámbar, y «Salió».
- Dado una caja recién abierta, todavía sin ventas, entonces la cifra dice
  S/ 0.00 y la pantalla explica cómo hacer la primera venta (EX-14).
- Dado un vendedor, entonces la cifra es la de su turno (RF-REP-02).
- Dado que se toca «Salió» y se elige «Un gasto», entonces se piden el monto y
  la categoría antes de guardar (RF-CAJ-08).
- Dado un negocio sin meta y sin nada que se acabe, entonces solo aparece la
  tarjeta de lo que le deben, si le deben algo.
- Dado el dueño, cuando entra sin atender una caja abierta, entonces ve el
  inicio del negocio (EX-07) y no esta pantalla.
- Dado un negocio que no usa caja, cuando un ayudante entra, entonces ve esta
  pantalla con lo que cobró hoy, sin abrir nada.
- Dado un negocio que no controla stock, entonces la tarjeta de lo que se está
  acabando no aparece.

## RF-CAJ-07 Llevar la caja es una decisión de cada negocio

Ola: 1

**La regla.** Abrir la caja con su fondo, anotar sus entradas y salidas y
cerrarla viendo lo esperado (RF-CAJ-02 a RF-CAJ-06) es llevar la caja. Cada
negocio decide si la lleva: el dueño la prende o la apaga en Ajustes, en el
panel de reglas (RF-REG-01), o responde la pregunta de la caja al registrarse
(RF-REG-02). Apagada, se vende sin abrir la caja y quien vende entra directo a
vender, a su pantalla de todos los días (RF-CAJ-06). Cada venta, cada cobro y
cada gasto queda con su fecha, su medio de cobro, su motivo si lo pide y quién
lo hizo, sin turno. No existen la apertura, el cierre ni la caja en el menú, y
lo cobrado se ve por día y por medio de cobro en los reportes del día
(RF-REP-02) y en el resumen del día (RF-REP-07). Prenderla o apagarla rige desde ese momento: lo anterior
conserva su turno o su falta de turno (RNF-CFG-02). Con una caja abierta no se
apaga: primero se cierra. (Cambio del 10-dic-2026: antes, todo negocio que
vendía abría y cerraba su caja.)

**De fábrica.** Apagada: quien vende por primera vez no tiene que abrir nada.
El dueño la prende en el panel de reglas (RF-REG-01) o al registrarse
(RF-REG-02). (Cambio del 10-dic-2026, decisión de la fundadora: antes venía
prendida.)

**Casos que cubre su prueba:**

- Dado un negocio con la caja apagada, cuando vende, entonces la venta se
  cierra sin pedir abrir la caja y queda sin turno, con su fecha, su medio de
  cobro y quién la hizo.
- Dado la caja apagada, entonces no aparecen abrir la caja, cerrarla ni la
  caja en el menú, y los reportes del día muestran lo cobrado por medio de
  cobro.
- Dado una tienda nueva que no respondió la pregunta de la caja, entonces la
  caja está apagada y puede vender en seguida.
- Dado la caja apagada, cuando se paga un gasto en efectivo, entonces queda
  con su motivo y su medio de cobro, sin turno y sin restar de ninguna caja.
- Dado una caja abierta, cuando el dueño intenta apagar la caja, entonces el
  sistema le pide cerrarla primero y no la apaga.
- Dado que el dueño prende la caja a media jornada, cuando se intenta la
  venta siguiente, entonces se pide abrir la caja con su fondo, y las ventas
  de antes siguen sin turno.
- Dado un encargado o un vendedor, entonces ve si la caja está prendida, pero
  no la prende ni la apaga.

## RF-CAJ-08 Anotar un gasto

Ola: 1

**La regla.** El negocio anota lo que gasta: cuánto, en qué (su categoría),
con qué pagó (uno de sus medios de cobro, RF-CAJ-01), el día y, si quiere, una
nota. Las categorías nacen de fábrica y el dueño agrega las suyas.
Un gasto pagado en efectivo con la caja abierta sale de esa caja
(RF-CAJ-03); con la caja prendida pero cerrada, o apagada, queda sin turno.
Lo gastado se resta en el resumen del día (RF-REP-07) y en la ganancia del mes
(RF-REP-09). El gasto, su asiento (RF-CON-01) y su salida de caja, si la hay,
se guardan juntos o no se guarda nada (RNF-INT-01). Un gasto anotado no se
edita: se anula y se anota de nuevo, y los dos quedan registrados. Anotar un
gasto funciona sin conexión, como vender. En la web de la ola 1, que sale
primero (RNF-POR-03), mientras la web todavía no sincroniza, anotar y anular
piden conexión: sin ella, la pantalla lo dice y guarda lo escrito hasta que
vuelva la red (EX-12). (Cambio del 11-dic-2026, a pedido de FE, y lo confirma el administrador que une la solicitud del plan de Gastos y compras: antes, también la primera entrega en la
web anotaba sin conexión.)

**De fábrica.** Las categorías de fábrica son datos de la plantilla del rubro
y del país, no del programa. Para una tienda de ropa en el Perú: alquiler, luz
y agua, internet y teléfono, pasajes, bolsas y empaques, sueldos y otros. La
mercadería no es un gasto: es una compra (RF-CAJ-10). El dueño agrega, cambia de nombre o desactiva las suyas en el
panel de reglas (RF-REG-01), y también agrega una desde el formulario de un
gasto o de una compra, con «Otros». Quién anota gastos sigue los roles
(RF-NEG-05). (Cambio del 11-dic-2026, a pedido de FE, y lo confirma el administrador que une la solicitud del plan de Gastos y compras: antes, el dueño agregaba categorías solo en el panel de reglas.)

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
- Dado la web de la ola 1, que todavía no sincroniza, cuando la dueña toca
  «Guardar» sin conexión, entonces la pantalla dice que falta la conexión, lo
  escrito sigue ahí y, al volver la red, se guarda una sola vez.
- Dado que la dueña toca «Otros» y escribe «Publicidad», cuando guarda el
  gasto, entonces «Publicidad» queda como categoría para los gastos
  siguientes, sin tocar el programa.
- Dado la caja prendida pero cerrada, cuando se anota un gasto pagado en
  efectivo, entonces queda sin turno y no cambia ninguna caja.
- Dado un gasto, entonces su asiento se guarda junto con él, y si uno falla no
  queda ninguno (RNF-INT-01).

## RF-CAJ-09 Gastos que se repiten

Ola: 1

**La regla.** Un gasto que se repite, como el alquiler o la luz, se anota una
vez con cada cuánto se repite y qué día. El sistema lo recuerda ese día, con su
monto en la moneda del negocio, y la dueña lo confirma con un toque o lo cambia si pagó otra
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

## RF-CAJ-10 Anotar una compra

Ola: 1

**La regla.** Una compra de mercadería se anota aparte de los gastos, con a
quién, si quiere, y con qué medio se pagó (RF-CAJ-01). Si el negocio controla
stock o lleva costo y ganancia (RF-REG-02), dice qué se compró: una línea por
prenda con su cantidad y su costo, o el total del lote, que se reparte como en
RF-CAT-09. Si no lleva ninguna de las dos, como viene de fábrica, la compra es
su monto, su categoría de compra (de la plantilla del rubro, como las de los
gastos de RF-CAJ-08) y, si quiere, qué fue, sin líneas por prenda. El nombre de a quién se compró, si es una persona, es un dato
personal y se guarda aparte (RNF-PRI-01).
No es un gasto: la mercadería se convierte en costo recién cuando se vende
(RF-REP-01), por eso una compra no resta en la ganancia del mes (RF-REP-09).
Sí es plata que sale, y se resta en el resumen del día (RF-REP-07) del medio
con que se pagó. Si el negocio controla stock, la compra suma las prendas al
stock con su costo, y es el ingreso de mercadería (RF-CAT-09). Si lleva costo y
ganancia sin controlar stock, el costo por unidad de la compra pasa a ser el
costo vigente de esa prenda. Si no lleva ninguna de las dos, la compra queda
anotada con su monto y no cambia nada más. Una compra anotada no se edita: se
anula y se anota de nuevo. Los reportes muestran las compras en su propia
pestaña, aparte de los gastos. La compra, su asiento (RF-CON-01), su stock y
su salida de caja, si los hay, se guardan juntos o no se guarda nada
(RNF-INT-01). Sin stock, el costo de cada prenda es el de su última compra;
si después se prende el stock, rige el costo del ingreso de cada lote
(RF-CAT-09) desde ese momento, y lo vendido antes conserva su costo congelado. Pagada en efectivo con la caja abierta, sale
de esa caja (RF-CAJ-03).
(Cambio del 11-dic-2026, propuesto en
`../funciones/2026-12-11-gastos-y-compras/especificacion.md` para seguir la
maqueta del Básico sin RUC, y lo confirma el administrador que une la solicitud del plan de Gastos y compras: antes, toda compra pedía sus líneas por prenda o el total del lote, y no
tenía categoría.)

**De fábrica.** Las categorías de compra son datos de la plantilla del rubro y
del país, no del programa. Para una tienda de ropa en el Perú: ropa, calzado,
accesorios y otros productos; están propuestas. El dueño agrega las suyas como
en RF-CAJ-08. Quién anota compras sigue los roles (RF-NEG-05). (Cambio del
11-dic-2026: antes, «Nada: es igual en toda tienda», porque la compra no tenía
categoría.)

**Casos que cubre su prueba:**

- Dado una compra de 30 polos por S/ 450 pagada en efectivo, entonces el
  resumen del día resta S/ 450 del efectivo, y la ganancia del mes no la
  resta.
- Dado un negocio que controla stock, cuando anota esa compra, entonces el
  polo suma 30 al stock con un costo de S/ 15.0000 por unidad (RF-CAT-09).
- Dado un negocio que lleva costo y ganancia sin controlar stock, cuando anota
  esa compra, entonces el costo vigente del polo pasa a ser S/ 15.00, y la
  siguiente venta lo congela.
- Dado un negocio que no controla stock ni lleva costo, cuando anota una
  compra de S/ 650 en «Ropa» por Yape, entonces queda con su monto, su
  categoría y su medio, sin líneas por prenda, y nada más cambia.
- Dado una compra anotada por error, cuando se anula, entonces deja de restar
  y, si había sumado stock, un movimiento la descuenta, con autor y motivo.
- Dado el mes, entonces la pestaña de compras de los reportes muestra lo
  comprado, aparte de los gastos.
- Dado una compra anotada sin conexión en un negocio que no controla stock,
  entonces sube una sola vez cuando vuelve la red (RNF-DIS-02).
- Dado una compra de 10 polos y 5 blusas por S/ 300 en total, entonces el
  total se reparte entre las líneas sin perder céntimos (RNF-INT-03).
- Dado una compra, entonces su asiento se guarda junto con ella y con su stock,
  o no se guarda nada (RNF-INT-01).

## RF-CAJ-11 Anotar lo que entró y lo que salió

Ola: 1

**La regla.** La plata se anota con dos botones, «Entró» y «Salió», que son
las dos acciones de la pantalla de quien vende (RF-CAJ-06). Cada opción pide
el monto, el medio de cobro (RF-CAJ-01), con el primero ya elegido como en
RF-VEN-05, y, si quiere, una nota. Lo anotado es de hoy, o de un día anterior
hasta 7 días atrás. Lo de un día anterior queda marcado como anotado después y
cuenta en su día. Nunca entra en un turno de caja ya cerrado: queda sin turno.
Para que ese día cuente en la semana del negocio, sigue el plazo de RF-CST-02.

«Entró» ofrece:

- «Una venta» (RF-VEN-13): el monto y cómo se cobró, con uno o varios medios
  (RF-VEN-05) o con «Me debe», que la deja fiada (RF-VEN-07). Con productos
  cargados, abre la pantalla de vender de siempre (RF-VEN-01), donde también
  se vende solo con el monto y están las otras opciones: «Entró» no le suma un
  toque a la venta.
- «Lo que vendí hoy, todo junto»: el total del día (RF-VEN-13).
- «Me pagó lo que me debía»: elige a quien paga y cuánto (RF-VEN-07). Si no
  está en la lista, anota lo que ya le debía de antes (RF-VEN-14).
- «Puse plata» (RF-CAJ-12).

«Salió» ofrece:

- «Mercadería»: una compra (RF-CAJ-10), con su categoría de compra. Si el
  negocio controla stock o lleva costo, lleva al formulario completo de la
  compra.
- «Un gasto» (RF-CAJ-08), con su categoría.
- «Para la casa» (RF-CAJ-12).
- «No sé todavía» (RF-CAJ-13).

Un pago de lo que le deben no pasa del saldo de esa persona: en efectivo da
vuelto, y por otro medio no se guarda. El vuelto se muestra aunque quien cobra
no vea lo que le deben: solo revela el saldo de quien está pagando, que ya lo
sabe. Se descuenta de sus saldos del más
antiguo al más nuevo. Un pago anotado sin conexión que, al subir, pasa del
saldo porque otro aparato ya anotó otro pago, no se pierde ni deja un saldo
negativo: va a «Por resolver» (RF-VEN-11).

No es un libro aparte. Cada opción guarda lo mismo que su camino de siempre,
con sus reglas, y se ve en los mismos lugares: una venta anotada con «Entró»
es una venta del historial, y un gasto anotado con «Salió» es un gasto de su
lista. Así, el negocio que empieza con estos dos botones y después carga sus
productos no tiene que pasar nada de un lado a otro. (Requerimiento nuevo del
12-dic-2026, propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`, por la reunión del
12-dic-2026 sobre el primer paso de los negocios sin productos.)

**De fábrica.** Las opciones y su orden son datos del país (RNF-CFG-01). En el
Perú nacen como dice la regla, con «Una venta» ya elegida al tocar «Entró».
Los 7 días hacia atrás son un dato que cambia Coddvisor.
Cada persona ve solo las opciones que su rol le permite (RF-NEG-05): el
vendedor no ve «Mercadería», «Puse plata» ni «Para la casa». «Me pagó lo que
me debía» lo ve todo el que vende; quien no puede ver lo que le deben busca a
quien paga por su nombre y no ve los saldos de los demás.

**Casos que cubre su prueba:**

- Dado una bodega sin productos, cuando la dueña toca «Entró», entonces «Una
  venta» y el efectivo ya están elegidos: con escribir S/ 25 y guardar, queda
  la venta (RNF-REN-01).
- Dado una tienda con productos, cuando toca «Entró», entonces abre la
  pantalla de vender de siempre, y una venta simple sigue cabiendo en 3
  toques (RNF-REN-01).
- Dado que la dueña toca «Entró», escribe S/ 40 y elige «Me debe» con los
  datos de Rosa, entonces quedan S/ 40 por cobrar a Rosa y nada suma al
  efectivo.
- Dado que Rosa debe S/ 30, cuando la dueña anota que le pagó S/ 10 por Yape,
  entonces el saldo de Rosa baja a S/ 20 y los S/ 10 cuentan como cobrados hoy
  por Yape (RF-VEN-07).
- Dado que Rosa debe S/ 30, cuando paga S/ 50 en efectivo, entonces el saldo
  queda en cero y el sistema muestra un vuelto de S/ 20. Por Yape, el pago de
  S/ 50 no se guarda.
- Dado que Rosa debe S/ 30 y dos teléfonos sin conexión anotan un pago de
  S/ 30 cada uno, cuando vuelve la red, entonces el saldo queda en cero y el
  segundo pago va a «Por resolver», sin perderse.
- Dado un vendedor que no ve lo que le deben, cuando anota el pago de Rosa,
  entonces la busca por su nombre y no ve ningún saldo.
- Dado que la dueña se olvidó de una venta de ayer, cuando la anota hoy en el
  día de ayer, entonces cuenta en lo vendido de ayer, marcada como anotada
  después, y lo de hoy no cambia.
- Dado que ayer la caja se abrió y se cerró, cuando se anota una salida de ayer
  en efectivo, entonces queda sin turno y lo que el cierre de ayer contó no
  cambia (RF-CAJ-04).
- Dado una venta de hace 8 días, cuando quiere anotarla en su día, entonces no
  puede, y la pantalla dice hasta cuántos días atrás se anota.
- Dado que la dueña elige «Mercadería» en un negocio que no lleva stock ni
  costo, entonces se piden el monto, el medio y la categoría de compra. Si
  controla stock, se abre el formulario completo de la compra (RF-CAJ-10).
- Dado que la dueña toca «Salió» y anota un gasto de S/ 15 en «Pasajes» por
  Yape, entonces queda el mismo gasto que pide RF-CAJ-08, en su lista de
  gastos.
- Dado un vendedor, cuando toca «Salió», entonces no ve «Mercadería» ni «Para
  la casa», y cuando toca «Entró» no ve «Puse plata».
- Dado cualquier opción, cuando algo falla al guardar, entonces no queda nada
  a medias (RNF-INT-01). Tocar dos veces «Guardar» deja un solo registro
  (RNF-DIS-02).

## RF-CAJ-12 La plata que pone o saca el dueño

Ola: 1

**La regla.** La plata que el dueño pone en el negocio, de su bolsillo o
prestada, y la que saca para la casa no es una venta ni un gasto. Se anota con
su monto, su medio, su día y, si quiere, una nota, y se guarda junto con su
asiento de aporte o de retiro del dueño (RF-CON-01), o no se guarda nada
(RNF-INT-01). No cuenta en lo vendido ni en la ganancia del mes (RF-REP-09),
y no es un gasto. Sí cuenta en la plata del día de ese medio (RF-REP-07): si
puso S/ 500 en efectivo, tiene S/ 500 más en efectivo.

Con la caja abierta y en efectivo, es una entrada o una salida de esa caja
(RF-CAJ-03), con un motivo cuya clase es la plata del dueño. Sigue sus
reglas: no se saca más de lo que debe haber, pide conexión mientras anotar en
la caja la pida, y se anula solo mientras su turno sigue abierto. Después, la
corrección va al turno siguiente (RF-CAJ-04). Sin un turno abierto (la caja
apagada, o prendida pero cerrada) o con otro medio, queda sin turno. En ese
caso se anota sin conexión como un gasto, con su misma excepción de la web
(RF-CAJ-08), y un error se anula con su motivo. En los dos casos, los dos
registros quedan.

La clase de un motivo, plata que pone el dueño o plata que saca el dueño, es
un dato aparte de su nombre. La dueña puede cambiarle el nombre («Préstamo de
mi hermana»), pero no apagarlo, para que esta plata siempre tenga dónde
anotarse. Devolver lo prestado se anota con «Para la casa» y su nota, hasta
que exista la función de las deudas del negocio.
(Requerimiento nuevo del 12-dic-2026, propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: un negocio que
mezcla la plata de la casa con la del negocio no debe verla como venta ni
como gasto.)

**De fábrica.** La anota el dueño. El encargado, solo si el dueño lo permite
en el panel de reglas (RF-REG-01). El vendedor, nunca (RF-NEG-05).

**Casos que cubre su prueba:**

- Dado que la dueña pone S/ 500 en efectivo sin caja, entonces el resumen del
  día dice que puso S/ 500, el efectivo del día sube S/ 500 y lo vendido no
  cambia.
- Dado que la dueña saca S/ 100 por Yape para la casa, entonces lo de Yape del
  día baja S/ 100 y la ganancia del mes no cambia.
- Dado una caja abierta con S/ 120 esperados, cuando saca S/ 150 en efectivo
  para la casa, entonces no se guarda y el sistema dice qué hacer (RF-CAJ-03).
- Dado una caja abierta, cuando pone S/ 50 en efectivo, entonces queda una
  entrada de esa caja con su motivo de plata del dueño, y la caja espera S/ 50
  más.
- Dado una salida para la casa en efectivo de un turno ya cerrado, cuando se
  ve el error, entonces no se anula en ese turno: se corrige en el siguiente
  (RF-CAJ-04).
- Dado una salida para la casa sin turno anotada por error, cuando se anula,
  entonces deja de restar y los dos registros quedan, con autor y motivo.
- Dado una salida para la casa sin turno anotada sin conexión, cuando vuelve
  la red, entonces sube una sola vez (RNF-DIS-02).
- Dado que la dueña le cambia el nombre a «Dinero de la casa» por «Préstamo de
  mi hermana», entonces lo anotado con ese motivo sigue contando como plata
  que puso el dueño, y no puede apagar ese motivo.
- Dado un vendedor, entonces no puede anotar plata que pone o saca el dueño,
  con caja ni sin caja. Dado un encargado, solo puede si el dueño lo permitió.

## RF-CAJ-13 Lo que salió sin saber en qué

Ola: 1

**La regla.** Si la persona no sabe o no quiere decir en qué se fue la plata,
la anota igual con «No sé todavía», con su monto, su medio y su día. Todavía
no es un gasto ni una compra. Se guarda junto con su asiento en una cuenta de
salidas por clasificar (RF-CON-01), o no se guarda nada (RNF-INT-01). Cuenta
en lo que salió ese día en su medio (RF-REP-07). No se resta en la ganancia
del mes, que sale incompleta mientras quede algo sin clasificar (RF-REP-09).
Con la caja abierta y en efectivo, es una salida de esa caja (RF-CAJ-03) con
el motivo «Sin clasificar», que pone el sistema, y sigue sus reglas como la
plata del dueño en RF-CAJ-12.

Después, un toque la pasa a mercadería, a un gasto (con su categoría) o a
«Para la casa». Clasificar es un registro nuevo, enlazado a la salida, con
quién y cuándo; la salida no se toca. El monto, el medio y el día siguen
siendo los de la salida, y desde entonces cuenta como lo que es, con su
asiento. Clasificar nunca crea otra salida de dinero ni de caja: la plata ya
salió, y lo que la caja esperaba no cambia. Clasificar pide el permiso de lo
que llega a ser: quien no anota compras no la pasa a mercadería, y quien no
anota la plata del dueño no la pasa a «Para la casa». Si el negocio controla
stock o lleva costo, pasarla a mercadería pide lo mismo que una compra
(RF-CAJ-10). En ese caso, el dinero sigue en su día, pero el stock y el costo
rigen desde que se clasifica.

Una clasificación equivocada se anula con su motivo, y la salida vuelve a
quedar sin clasificar, en su mismo día; los registros quedan. Clasificar y
anular una clasificación piden conexión, para que dos personas no la
clasifiquen distinto sin saberlo. (Requerimiento nuevo del 12-dic-2026,
propuesto en `../funciones/2026-12-12-entro-y-salio/especificacion.md`:
nadie deja de anotar por no saber en qué categoría va.)

**De fábrica.** La anota quien puede anotar un gasto (RF-NEG-05). El motivo
«Sin clasificar» de la caja no se apaga.

**Casos que cubre su prueba:**

- Dado que la dueña anota S/ 60 en efectivo con «No sé todavía» sin caja,
  entonces el efectivo del día baja S/ 60, y la ganancia del mes no lo resta y
  sale incompleta.
- Dado una caja abierta con S/ 300 esperados, cuando Rosa anota S/ 60 en
  efectivo con «No sé todavía», entonces la caja espera S/ 240.
- Dado esa salida, cuando la dueña la pasa a «Luz y agua» con la caja todavía
  abierta, entonces la caja sigue esperando S/ 240, y los S/ 60 restan como
  gasto en la ganancia del mes.
- Dado S/ 60 sin clasificar de octubre, cuando la dueña los pasa a un gasto en
  diciembre, entonces quedan como un gasto de octubre, y se ve quién lo
  clasificó y cuándo.
- Dado una clasificación equivocada, cuando se anula, entonces la salida vuelve
  a quedar sin clasificar en su mismo día, y los registros quedan.
- Dado un negocio que controla stock, cuando pasa una salida de la semana
  pasada a mercadería, entonces se piden las prendas como en una compra, el
  stock sube desde hoy y la plata sigue en su día.
- Dado un vendedor, cuando quiere pasar algo sin clasificar a mercadería o a
  «Para la casa», entonces no puede.
- Dado que dos personas clasifican lo mismo a la vez, entonces vale la primera
  y la segunda ve que ya estaba clasificado.
- Dado que no hay conexión, cuando la dueña quiere clasificar, entonces la
  pantalla dice que necesita internet para eso, y anotar sigue funcionando.
