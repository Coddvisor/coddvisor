# RF-CST La constancia de registrar

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.
El porqué de estos requerimientos, con su evidencia, está en
`../reports/Gamificación para registrar ventas.md`. Se escribieron el
10-dic-2026, se aclararon el 11-dic-2026 y los aprueba un administrador del
repositorio. Son para todos los planes: no son un derecho del plan (RF-PLA-02).

## RF-CST-01 El resumen al cerrar la caja

Ola: 3

**La regla.** Al cerrar la caja, la persona ve en una sola pantalla lo que su
registro le devuelve: lo cobrado frente al mismo día de la semana pasada
(RF-REP-04), cuánto le falta para la meta del mes si la tiene (RF-REP-05), lo
que se está acabando (RF-CAT-11), cuántas ventas registró hoy frente al mismo
día de la semana pasada, como información y sin premio («Hoy registró 23
ventas, 4 más que el martes pasado»), y cómo va la semana de su sede
(RF-CST-03). Es la base de todo lo demás de este módulo: si el dueño apaga los
reconocimientos (RF-CST-07), el resumen sigue. Cada parte lleva texto e ícono y
nunca depende solo del color. Cada rol ve en el resumen lo que ya puede ver
según RF-NEG-05. Si el negocio no lleva la caja (RF-CAJ-07), no hay cierre: el
mismo resumen se ve en el resumen del día (RF-REP-07), en cualquier momento.

**De fábrica.** Encendido. Lo que ve cada rol sigue lo que ya ve en los
reportes del día (RF-REP-02): un vendedor ve solo lo suyo, y no ve la meta del
mes salvo que el dueño se lo permita.

**Casos que cubre su prueba:**

- Dado S/ 1,284.50 cobrados hoy, 23 ventas hoy y 19 el martes pasado, cuando
  el encargado cierra la caja, entonces el resumen dice lo cobrado con su
  comparación y que hoy registró 23 ventas, 4 más que el martes pasado.
- Dado un negocio sin meta del mes, entonces el resumen no muestra la meta.
- Dado que el martes pasado la caja no se abrió, entonces en vez de comparar
  las ventas dice que todavía no hay con qué comparar, nunca un porcentaje.
- Dado que el dueño apagó los reconocimientos, entonces el resumen sigue
  apareciendo, sin la semana del negocio.
- Dado un vendedor que cierra su turno, entonces el resumen muestra solo lo que
  cobró y vendió él.
- Dado un vendedor y la regla de fábrica, entonces su resumen no muestra la
  meta del mes; si el dueño se lo permite, sí.
- Dado un negocio que no lleva la caja, cuando abre el resumen del día,
  entonces ve lo cobrado con su comparación y cómo va la semana de su sede.

## RF-CST-02 Qué hace que un día cuente

Ola: 3

**La regla.** Un día de una sede cuenta como día completo cuando cada caja que
se abrió ese día se cerró, y cada cierre con una diferencia fuera de la
tolerancia (RF-CAJ-04) tiene su explicación. Que el cierre cuadre no hace
falta: decir la verdad sobre una diferencia nunca hace perder el día. Cuadrar
es una marca aparte, que ve el dueño. Un día no depende de cuántas ventas tuvo:
un día flojo, con la caja abierta y cerrada, cuenta igual. En un negocio que
no lleva la caja (RF-CAJ-07) no hay apertura ni cierre: un día cuenta si se
registró al menos una venta ese día, en la hora de la sede, y lo hecho sin
conexión lo repara con la misma ventana. Si la caja se prende o se apaga a
mitad del día, ese día cuenta si cumple cualquiera de las dos reglas. La jornada va de la
apertura al cierre de la caja y es del día en que se abrió, en la hora de la
sede, así una tienda que cierra pasada la medianoche no parte su día en dos.
Si una caja queda abierta de un día para otro, el día de su apertura cuenta
cuando se cierra, y el día siguiente cuenta si tuvo ventas en esa caja
después de la hora de corte de la sede y la caja se cerró ese mismo día. Lo
vendido antes de la hora de corte es todavía de la jornada anterior: un bar
que vende a las 0:30 y cierra a la 1:00 cuenta un solo día. El encargado
puede cerrar la caja de otra persona de su sede, contando el efectivo, y el
cierre queda a su nombre. Lo que se hizo sin conexión y sube tarde
(RF-VEN-09) repara su día solo, si lleva la hora del equipo dentro de la
jornada, esa hora no pasa en más que el desfase tolerado a la hora en que
llegó al servidor, y llega dentro de la ventana de reparación, que se cuenta
desde el fin del día de su jornada. Lo que no cumple se guarda
igual, porque es una venta real, pero no cambia si el día contó y queda
marcado. Un mismo cierre que sube dos veces cuenta una sola vez (RNF-DIS-02).
El teléfono puede mostrar el día como cerrado al momento; el día cuenta cuando
el servidor recibe el cierre, porque solo él ve todas las cajas de la sede. Si
el dueño cambia la hora de la sede, el cambio rige desde el día siguiente y no
vuelve a contar los días pasados.

**De fábrica.** La tolerancia es la del cierre de caja (RF-CAJ-04). La ventana
de reparación es de 72 horas, como la venta sin conexión (RNF-DIS-01), y el
desfase tolerado del reloj del equipo es de 5 minutos; los dos los cambia
Coddvisor, no la tienda. La hora de corte es las 5:00; el dueño la cambia por
sede en el panel de reglas (RF-REG-01). La hora de la sede es la de su país; la
cambia solo el dueño y el cambio queda anotado.

**Casos que cubre su prueba:**

- Dado una caja abierta a las 9:00 y cerrada a las 20:00 con S/ 539.70
  contados de S/ 540 esperados, entonces el día cuenta y queda marcado como
  cuadrado.
- Dado un cierre con S/ 520 contados de S/ 540 esperados y su explicación,
  entonces el día cuenta y no queda marcado como cuadrado.
- Dado una sede con dos cajas abiertas el martes y solo una cerrada, entonces
  el martes no cuenta hasta que se cierra la segunda.
- Dado una caja abierta el sábado a las 18:00 y cerrada el domingo a la 1:00,
  entonces cuenta el sábado y el domingo queda sin jornada.
- Dado una caja abierta el lunes, con ventas el martes y cerrada el martes a
  las 20:00, entonces cuentan el lunes y el martes.
- Dado una caja abierta el lunes y cerrada el martes a las 10:00 sin ventas el
  martes, entonces cuenta el lunes y el martes queda sin jornada.
- Dado una caja abierta el sábado a las 18:00, con una venta a las 0:30 y
  cerrada el domingo a la 1:00, entonces cuenta el sábado y el domingo queda
  sin jornada, porque la venta fue antes de la hora de corte.
- Dado un cajero que se fue sin cerrar, cuando el encargado cuenta y cierra su
  caja, entonces el cierre queda a nombre del encargado y el día cuenta.
- Dado un cierre hecho sin conexión el lunes que sube el martes, entonces el
  lunes cuenta.
- Dado un cierre que sube cuatro días después, fuera de la ventana de
  reparación, entonces se guarda y el día no cambia.
- Dado un cierre cuya hora del equipo pasa en 20 minutos a la hora en que
  llegó al servidor, entonces se guarda, queda marcado y no repara su día.
- Dado un cierre sin conexión cuya hora del equipo pasa en 3 minutos a la hora
  en que llegó al servidor, entonces repara su día.
- Dado el mismo cierre subido dos veces desde el teléfono, entonces cuenta una
  sola vez.
- Dado una caja abierta y cerrada sin ninguna venta, entonces el día cuenta.
- Dado un negocio que no lleva la caja y una venta registrada el jueves,
  entonces el jueves cuenta.
- Dado un negocio que no lleva la caja y un jueves sin ventas, entonces el
  jueves queda sin jornada.
- Dado un negocio que no lleva la caja y una venta sin conexión del lunes que
  sube el martes, entonces el lunes cuenta.
- Dado que el dueño cambia la hora de la sede el miércoles, entonces el lunes
  y el martes siguen contando como contaban.

## RF-CST-03 La semana del negocio

Ola: 3

**La regla.** La constancia se cuenta por semana, nunca en días seguidos, y
por sede. Cada sede ve cuántos días completos lleva en la semana frente a los
días que atiende («4 de 6 esta semana») y si ya cumplió la semana. El dueño ve
cada sede y la proporción de todas («9 de 12 días completos entre sus dos
sedes»). La semana se cumple al llegar a su umbral, que deja días de reserva:
faltar un día no la pierde. Los días que la sede no atiende, los feriados del
país, los feriados de la región de la sede y los días que el dueño declara
cerrados no cuentan ni restan. Un día que la sede no atiende pero en que abrió
y cerró la caja suma como día completo, y puede servir de reserva. Un día
cerrado se declara antes o hasta el día siguiente, y la marca hecha después
queda anotada; un día en que ya se abrió la caja no se puede declarar
cerrado. Declarar un día cerrado pide conexión, y el dueño puede retirar la
marca en el mismo plazo. La semana empieza el día que fija el país (RF-REP-04)
y cada semana empieza de cero. Una sede nueva cuenta solo los días desde su
alta, que es el día de su primera venta o de su primera caja, y una semana con menos días
de atención que el mínimo se muestra en el calendario pero no se cumple ni se
falla. Se muestran el calendario del mes, con cada día
completo, y el total de semanas cumplidas desde el inicio, que solo crece. No
hay contador de semanas seguidas, ninguna ruptura se destaca, y ningún texto
habla de perder ni usa «racha», «puntos» ni «nivel». Cuando la semana ya no se
puede cumplir, lo dice sin reproche y recuerda cuándo empieza otra. Cumplir la
semana se celebra con una frase corta y un ícono; la animación queda para los
hitos que pasan pocas veces, viene dentro de la app, funciona sin conexión y
respeta «reducir movimiento». Se ve en la app y en la web (RNF-POR-03).
(Cambio del 11-dic-2026: antes, un caso decía que la semana de un alta en
jueves, con 3 días de atención, no se evaluaba, y eso contradecía el mínimo
de 3 días.)

**De fábrica.** La sede atiende de lunes a sábado. El umbral es un día menos
que los que la sede atiende esa semana, y nunca menos de 1. Una semana con
menos de 3 días de atención no se evalúa. Los feriados son los del país, con su
fecha de vigencia, y la sede no tiene feriados regionales. El dueño cambia los
días de atención, el umbral, los feriados regionales de cada sede y los días
cerrados en el panel de reglas (RF-REG-01). El mínimo de días para evaluar una
semana lo cambia Coddvisor, no la tienda.

**Casos que cubre su prueba:**

- Dado una sede que atiende de lunes a sábado y 5 días completos hasta el
  sábado, entonces la semana se cumple con un día de reserva.
- Dado una semana con un feriado el jueves, entonces la sede atiende 5 días, el
  umbral es 4 y el jueves no cuenta ni resta.
- Dado una sede que no atiende los domingos y que abre y cierra la caja un
  domingo de campaña, entonces ese domingo suma como día completo.
- Dado que el dueño declara cerrado el miércoles el jueves por la mañana,
  entonces el miércoles no resta y la marca queda anotada como hecha después.
- Dado que el dueño intenta declarar cerrado un día de hace una semana,
  entonces el sistema no lo deja.
- Dado que el dueño intenta declarar cerrado un día en que ya se abrió la
  caja, entonces el sistema no lo deja.
- Dado un negocio que se da de alta un viernes, entonces su primera semana
  tiene 2 días de atención, se muestra en el calendario y no se cumple ni se
  falla.
- Dado un negocio que se da de alta un jueves, entonces su primera semana
  tiene 3 días de atención, se evalúa y se cumple con 2 días completos.
- Dado una sede de provincia con un feriado regional el lunes, entonces ese
  lunes no cuenta ni resta en esa sede, y sí cuenta en la sede de Lima.
- Dado 2 días completos el viernes y un umbral de 5, entonces la pantalla dice
  que esta semana ya no se cumple, que el lunes empieza otra, y no usa ninguna
  palabra de pérdida.
- Dado 7 semanas cumplidas y una semana sin cumplir, entonces el total sigue
  diciendo 7 y no aparece ningún contador que vuelva a cero.
- Dado dos sedes con 5 y 4 días completos de 6, entonces el dueño ve cada sede
  y que lleva 9 de 12 días completos entre las dos.
- Dado «reducir movimiento» encendido, cuando se cumple la semana, entonces se
  celebra con su frase y su ícono, sin animación.
- Dado la misma sede en la web y en la app, entonces las dos dicen lo mismo de
  la semana.

## RF-CST-04 Los primeros pasos

Ola: 3

**La regla.** Un negocio nuevo ve una lista corta de primeros pasos, cada uno
de una sola vez, con el primero ya marcado al crear la cuenta. Termina en el
primer cierre que no pidió explicar su diferencia o que la explicó, y en la
primera semana cumplida. Los pasos son del negocio, no de cada persona: «la primera venta» es
la del negocio. Incluye dos hitos bajos de cantidad, las primeras 10 y las
primeras 100 ventas, que cuentan las ventas sin las anuladas ni las devueltas
del todo, ni las de un día que quedó en las medidas de alerta (RF-CST-08). Se
reconocen al terminar el día de la sede, para que una ráfaga de ventas falsas
no alcance a darlos. No hay más hitos de cantidad después: ninguna escalera. Un paso ya reconocido no se
retira, aunque después se anulen ventas o el criterio cambie. Al terminar la
lista, deja de verse. En un negocio que no lleva la caja (RF-CAJ-07), los pasos
de la caja no aparecen; si la prende después, aparecen. Un negocio que ya
existía cuando se lanza la función ve su lista con los pasos que ya hizo
marcados.

**De fábrica.** Los pasos son: crear la cuenta (ya marcado), cargar el
catálogo con 5 productos, registrar la primera venta, cerrar la primera caja,
el primer cierre que no pidió explicar su diferencia o que la explicó, las
primeras 10 ventas, las primeras 100 ventas y la primera semana cumplida. La lista es un dato por país y rubro,
con su versión; la cambia Coddvisor, no la tienda.

**Casos que cubre su prueba:**

- Dado un negocio recién creado, entonces ve la lista con «crear la cuenta» ya
  marcado.
- Dado un primer cierre con S/ 20 de diferencia y su explicación, entonces el
  paso del primer cierre queda reconocido.
- Dado un primer cierre con S/ 0.30 de diferencia, dentro de la tolerancia y
  sin explicación que pedir, entonces el paso del primer cierre queda
  reconocido.
- Dado un negocio con 10 ventas y 1 anulada, entonces el hito de las primeras
  10 ventas todavía no está.
- Dado la décima venta a las 15:00, entonces el hito de las primeras 10 ventas
  se reconoce al terminar el día de la sede, no a las 15:00.
- Dado un negocio que ya existía y ya cerró su caja cuando se lanza la
  función, entonces ve su lista con ese paso marcado.
- Dado el hito de las primeras 100 ventas reconocido y 3 ventas anuladas al día
  siguiente, entonces el hito sigue reconocido.
- Dado dos vendedores que registran la primera venta casi a la vez, entonces el
  paso se reconoce una sola vez, para el negocio.
- Dado un paso ya reconocido y una versión nueva de la lista que lo pide más
  difícil, entonces el paso sigue reconocido.
- Dado que el negocio completó todos los pasos, entonces la lista deja de
  verse.
- Dado el mismo paso reconocido desde dos teléfonos que suben a la vez,
  entonces queda una sola vez (RNF-DIS-02).

## RF-CST-05 La meta de constancia del dueño

Ola: 3

**La regla.** Además de la meta del mes en soles (RF-REP-05), el dueño puede
ponerse una meta de constancia para el mes, con días de reserva: «cerrar la
caja cada día que abro este mes, con 3 días de reserva» o, sin caja,
«registrar cada día que abro». La meta sigue puesta mes tras mes hasta que el
dueño la cambie o la quite. Cuenta los días completos de RF-CST-02 sumados
entre todas sus sedes, frente a sus días de atención, sin los que no atienden.
Una sede nueva entra con los días desde su alta. La pantalla de quien vende (RF-CAJ-06) la muestra en su propia tarjeta,
primero el texto («Le quedan 2 días de reserva este mes») y después la barra.
Cuando la cumple, lo dice con texto. Es del negocio, nunca de una persona, y
la ven los roles que ven la meta del mes (RF-NEG-05).

**De fábrica.** Sin meta: la tarjeta no aparece. El dueño la pone, la cambia o
la quita en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado una meta de 3 días de reserva en un mes de 26 días de atención y 2 días
  sin completar, entonces la tarjeta dice que le queda 1 día de reserva.
- Dado dos sedes con 26 días de atención cada una y una meta de 3 días de
  reserva, entonces la tarjeta cuenta los 52 días de las dos.
- Dado una sede que se abre el día 15, entonces entra a la meta con sus días
  de atención desde el 15.
- Dado un negocio sin meta de constancia, entonces la tarjeta no aparece.
- Dado una meta puesta en diciembre, entonces en enero sigue puesta, con sus
  días de enero.
- Dado que el dueño cambia la meta a mitad de mes, entonces la tarjeta usa la
  nueva desde ese momento (RNF-CFG-02).
- Dado que se acabaron los días de reserva, entonces la tarjeta lo dice sin
  palabras de pérdida y sigue mostrando los días completos del mes.

## RF-CST-06 El aviso suave

Ola: 3

**La regla.** El teléfono avisa solo cuando falta algo, nunca todos los días
por costumbre. El aviso de cierre suena si la caja sigue abierta a la hora de
cierre más un margen, y le llega a quien abrió esa caja. Dice qué falta, en
palabras del dueño («Hoy todavía no cerró la caja de la sede Centro»), nombra
su negocio y su sede, y nunca habla de perder. Funciona sin conexión. Si la
caja se cerró en otro equipo, el aviso se cancela al sincronizar. La hora es
la que elige el dueño para cada sede; mientras no elija, la que se aprende de
sus cierres. El aviso de la semana suena el último día de atención de la
semana, solo si con ese día se cumple («Hoy cumple su semana si cierra la
caja»). El de primeros pasos suena si pasan unos días sin avanzar, y nombra el
paso siguiente. Cada tipo de aviso (el cierre, la semana, los primeros pasos)
se apaga con un toque. El aviso de cierre tiene su propio tope por día, y los
demás comparten un tope por semana. Los avisos se programan en el teléfono y
sus topes se cuentan ahí: lo que suena no sube al servidor. El permiso para
avisar se pide en cada teléfono después del primer cierre de caja del
negocio, diciendo qué se va a avisar, nunca al instalar. En
iPhone se empieza con el permiso que entrega en silencio, sin preguntar. Si la
persona niega el permiso, todo sigue igual sin avisos, y la pantalla de la
semana le ofrece activarlos una sola vez más. Estos avisos son del servicio:
las novedades de Coddvisor van por otro canal, apagado de fábrica y con su
propio permiso. En un negocio que no lleva la caja (RF-CAJ-07) no hay aviso de
cierre, y el permiso se pide después de la primera venta. Solo en la app.

**De fábrica.** Aviso de cierre encendido, con un margen de 30 minutos y un
tope de 1 por día. Avisos de la semana y de primeros pasos encendidos, con un
tope de 2 por semana entre los dos; el de primeros pasos, después de 3 días
sin avanzar. Cada persona los apaga para sí; el dueño,
para todo el negocio, en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado una hora de cierre de 20:00 y la caja abierta a las 20:30, entonces le
  llega a quien la abrió el aviso de que todavía no cerró la caja, con el
  nombre de su sede.
- Dado la caja cerrada a las 19:50, entonces a las 20:30 no suena nada.
- Dado la caja cerrada desde otro teléfono, cuando este sincroniza, entonces
  su aviso pendiente se cancela.
- Dado una caja olvidada abierta cuatro días, entonces el aviso de cierre suena
  una vez cada uno de esos días.
- Dado 2 avisos de la semana y de primeros pasos esta semana, entonces el
  tercero no suena, y el aviso de cierre sí.
- Dado una instalación nueva, entonces el permiso para avisar no se pide hasta
  el primer cierre de caja.
- Dado que la persona negó el permiso, entonces la pantalla de la semana le
  ofrece activarlo una sola vez, y después no vuelve a ofrecerlo.
- Dado una persona que trabaja en dos negocios, entonces cada aviso nombra el
  negocio y la sede de su caja.
- Dado que la persona apaga el aviso de la semana, entonces el de cierre sigue.
- Dado 4 días completos de 6 y el sábado como último día de atención, entonces
  el sábado suena el aviso de que hoy cumple su semana si cierra la caja; con
  la semana ya cumplida, o si ya no se puede cumplir, no suena.
- Dado un negocio nuevo que no avanza en sus primeros pasos en 3 días, entonces
  suena un aviso que nombra el paso siguiente.
- Dado cualquier aviso, entonces su texto no dice «perder», «racha» ni
  «última oportunidad».

## RF-CST-07 Quién ve qué, y cómo se apaga

Ola: 3

**La regla.** La constancia es de cada sede y del negocio, no de las personas.
El dueño ve todas sus sedes. El encargado y el vendedor ven la semana de su
sede, sin nombres. El contador ve la semana y el calendario de cada sede, sin
detalle por persona. El detalle por persona viene apagado; el dueño lo prende,
y al prenderlo el sistema le pide confirmar que avisó a su equipo. Encendido,
muestra por cada persona los días en que abrió y cerró una caja y sus cierres
con una diferencia explicada; nunca sus ventas. Nunca hay un puesto ni una
comparación entre vendedores, ni puntos, ni premios con valor, ni sorteos. El dueño apaga los reconocimientos (la semana, los primeros pasos y la
meta de constancia) para todo el negocio, y cada persona los oculta para sí.
Apagarlos no borra nada: al prenderlos vuelven con su historia.

**De fábrica.** Reconocimientos encendidos. Detalle por persona apagado. Los
cambia el dueño en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado un vendedor, entonces ve «4 de 6 esta semana» de su sede y ningún
  nombre.
- Dado un contador, entonces ve la semana y el calendario de cada sede, y
  ningún nombre.
- Dado el detalle por persona apagado, entonces ni el dueño ve la constancia de
  cada vendedor.
- Dado que el dueño prende el detalle por persona, entonces el sistema le pide
  confirmar que avisó a su equipo antes de mostrarlo.
- Dado el detalle por persona encendido, entonces el dueño ve los días en que
  cada persona abrió y cerró una caja, y no ve sus ventas ni un orden entre
  ellas.
- Dado que el dueño apaga los reconocimientos y los prende un mes después,
  entonces el total de semanas cumplidas incluye las de ese mes.
- Dado un negocio, entonces nunca ve la constancia ni los datos de otro
  negocio (RNF-SEG-01).

## RF-CST-08 Medir si ayuda

Ola: 3

**La regla.** Coddvisor tiene que poder saber si esto ayuda a registrar, sin
creérselo. Un grupo chico de negocios nuevos, elegido al azar y que no cambia,
no ve la semana, los primeros pasos, la meta de constancia ni los avisos de la
semana y de primeros pasos; sí ve el resumen al cerrar la caja y el aviso de
cierre. Entran al sorteo solo los negocios que recibieron el sistema desde que
empieza la medición, aunque entren por primera vez días después, y el sorteo se
puede repetir para auditarlo. La política de privacidad dice
que Coddvisor prueba sus funciones con grupos de negocios. La medida principal
es la de la prueba de salida de la ola 3, y por dentro, la proporción de días
completos sobre los días de atención, por sede y por semana, mirada también en
las semanas 8 a 12 para separar un hábito de la novedad. Junto a ella se miran
las medidas de alerta: ventas mínimas seguidas en el mismo minuto, anulaciones
después de un hito, diferencias de cierre, avisos apagados por tipo y negocios
que apagan los reconocimientos. Un día con ventas mínimas seguidas queda en las
medidas de alerta y no cuenta para los hitos de cantidad (RF-CST-04). La
medición compara negocios, nunca personas. (Cambio del 22-dic-2026: antes,
entraban «los que empiezan a vender desde que empieza la medición». Con el
sistema en su propia base, nada avisa de eso.)

**De fábrica.** El grupo es el 10 % de los negocios nuevos. Un día queda en
las medidas de alerta con 10 ventas o más de menos de S/ 1 dentro del mismo
minuto en una caja. Los cambia Coddvisor, no la tienda.

**Casos que cubre su prueba:**

- Dado un negocio del grupo de comparación, entonces al cerrar la caja ve el
  resumen y no ve la semana del negocio.
- Dado un negocio del grupo de comparación, entonces sigue en el grupo al mes
  siguiente.
- Dado un negocio que ya existía cuando empieza la medición, entonces no entra
  al sorteo.
- Dado un negocio que recibió el sistema después de que empezó la medición y
  entra por primera vez 5 días después, entonces entra al sorteo.
- Dado un negocio que ya existía, perdió el sistema y lo recuperó después de que
  empezó la medición, entonces no entra al sorteo.
- Dado una semana con 5 días completos de 6, entonces la medida de esa sede y
  esa semana es 5 de 6.
- Dado 12 ventas de S/ 0.10 en el mismo minuto en una caja, entonces ese día
  queda en las medidas de alerta y sus ventas no cuentan para los hitos de
  cantidad.
- Dado 12 ventas de S/ 35 en el mismo minuto, entonces el día no queda en las
  medidas de alerta.

## RF-CST-09 La revisión legal antes de lanzar

Ola: 3

**La regla.** La semana del negocio no se lanza a las tiendas sin que un
abogado peruano haya revisado tres puntos: que un reconocimiento sin valor
económico (una frase, un ícono, la semana cumplida) no es una promoción
comercial; que los avisos del negocio («todavía no cerró la caja») son del
servicio y no comunicación promocional; y qué se puede medir de los
trabajadores con el detalle por persona, y qué hay que avisarles. Lo que diga
la revisión se corrige antes de lanzar. Contratar al abogado lo decide un
administrador del repositorio.

**De fábrica.** Nada: es igual para toda tienda.

**Qué acredita su constancia:**

- La revisión del abogado sobre los tres puntos, con su fecha, y la solicitud
  que corrigió lo que pidió cambiar. La constancia dice en qué parte del
  documento privado está la revisión, no lo que dice.
