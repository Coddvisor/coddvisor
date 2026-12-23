# Abrir la caja, mover dinero y cerrarla

Autor: DN
Fecha: 2026-12-12
Cumple: RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-05, RF-CAJ-07, RF-REG-01, RF-REG-03, RF-NEG-03, RF-NEG-05, RF-CON-01, RNF-INT-01, RNF-INT-05, RNF-DIS-02, RNF-CFG-01, RNF-CFG-02, RNF-PRI-01, RNF-USA-01
Aprobó: DN, 2026-12-12

## Para qué

Quien cobra en efectivo termina el día con una pregunta: ¿cuadra lo que hay en
la caja? En el cuaderno se responde de memoria: con cuánto se empezó, qué se
vendió, cuánto salió para la casa. Esta función lleva esa cuenta. La caja se
abre con su fondo, lo que entra y lo que sale lleva su motivo, y al cerrar se
ve cuánto debe haber, cuánto hay y qué pasó con la diferencia.

Es la segunda pieza de la caja. La primera, los medios de cobro, ya dice qué
dinero cae en ella (`../2026-12-11-medios-de-cobro/especificacion.md`). La
esperan tres funciones:

- **Vender**, para que cada cobro caiga en su caja. Todavía nadie la planea.
- **Gastos y compras**, en «Con la caja, cuando exista»
  (`../2026-12-11-gastos-y-compras/especificacion.md`).
- **La semana del negocio**, en «Lo que debe existir antes»
  (`../2026-12-10-semana-del-negocio/plan.md`).

La pantalla de Caja de la maqueta del Básico sin RUC sirve de guía
(https://claude.ai/artifact/NHjbSFvSf84rQR4mbxE8RC#caja). Mandan los
requerimientos.

Las trece preguntas de la brújula (`../../brujula/20-como-usar-brujula-construir.md`):

1. **¿A qué ventaja suma?** A la 1, el historial comprobado. Cada cierre dice
   si el efectivo cuadra, y no se puede cambiar después.
2. **¿Ayuda a saber cuánto gana?** Sí. Separa lo que salió para la casa de lo
   que gastó el negocio, y dice cuánto falta o sobra. La ganancia del día es de
   otra función (RF-REP-06).
3. **¿Cuánto cuesta en el plan Básico?** Menos de S/ 0.10 al mes por negocio
   [HIPÓTESIS: unas 600 filas pequeñas al mes, sin IA, mensajes ni fotos; se
   mide en el piloto].
4. **¿Se entiende sin nadie que explique?** Abrir pide un monto. Cerrar pide
   dos: cuánto contó y cuánto deja. Se comprueba con 5 personas sin contexto
   técnico: al menos 4 abren, anotan una salida y cierran solas.
5. **¿Qué le enseña, cuando puede actuar?** Al cerrar, cuánto falta o sobra,
   cuando todavía puede volver a contar. Al sacar dinero para la casa, que eso
   no es un gasto del negocio.
6. **¿Premia anotar más o menos?** No. Un cierre con su diferencia explicada
   vale igual que uno exacto.
7. **¿Qué mide y qué nunca mide?** Conteos sin persona: cajas abiertas,
   cerradas, con diferencia y sin ella. Nunca montos, motivos ni explicaciones.
8. **¿Qué ve otro negocio?** Nada.
9. **¿Puede cortar una venta?** No. Con la caja prendida y cerrada, la venta
   pide abrirla, con el monto ya propuesto, y sigue donde estaba. Una caja que
   quedó abierta desde ayer no frena nada.
10. **¿Qué valor está escrito a mano?** Ninguno. La tolerancia, los motivos,
    quién ve lo esperado y si se lleva la caja son datos con su fecha.
11. **¿Bonito, cercano y rápido?** La cifra más grande es lo que debe haber en
    la caja. Usa solo componentes del catálogo. Se comprueba en la entrega 2.
12. **¿Asusta o promete de más?** No. Dice «Faltan S/ 20.00» y pregunta qué
    pasó, sin culpar a nadie.
13. **¿Trae o retiene negocios?** Retiene: quien cierra sabiendo que cuadra
    vuelve mañana (15.2).

## Quién lo usa

- **La dueña:** prende o apaga la caja, cambia sus reglas y sus motivos, abre y
  cierra cualquier caja, y ve las cajas anteriores y las que no cuadraron.
- **El encargado:** abre, anota y cierra cualquier caja de su sede, y ve sus
  cajas anteriores. Las reglas las ve, pero no las cambia.
- **Quien vende (vendedor o cajero):** abre la caja, anota lo que entra y lo
  que sale, cierra la que abrió y ve las suyas.
- **El contador:** ve las cajas anteriores. No abre, no anota ni cierra.

## Lo que hace

Ejemplo: una tienda de ropa con una sola sede. Rosa atiende y cobra, y la dueña
pasa en la noche. Un **turno** es una caja desde que se abre hasta que se
cierra.

1. **La dueña decide si lleva la caja** (RF-CAJ-07). Viene apagada. La prende en
   Ajustes, en las reglas de la tienda, y desde ese momento vender pide abrirla.
   Lo vendido antes sigue sin caja. Para apagarla no puede haber una caja
   abierta: el sistema dice quién la abrió y pide cerrarla. Apagada, ninguna
   pantalla habla de la caja ni de sus reglas. Lo guardado queda, y vuelve a
   verse al prenderla. La primera caja después de prenderla de nuevo se abre
   como la primera vez, sin monto propuesto: mientras estuvo apagada nadie
   llevó la cuenta. Apagar el módulo de tesorería entero (RF-REG-03) la
   esconde igual, y pide lo mismo: que no haya una caja abierta.
2. **Se abre con su fondo** (RF-CAJ-02). Rosa dice con cuánto efectivo empieza.
   La primera vez, y la primera después de volver a prender la caja, el campo
   está vacío: el sistema no inventa un monto. Después
   trae lo que se dejó al cerrar la última vez, y Rosa lo confirma o escribe lo
   que hay. Si se dejaron S/ 100.00 y encuentra S/ 80.00, dice qué pasó antes de
   abrir, y la dueña lo encuentra al entrar. Si sobra, es igual. Una diferencia
   que no pasa de la tolerancia no se explica. Se puede empezar con S/ 0.00. La
   caja queda a nombre de Rosa, con su fecha y su hora. Una caja no tiene dos
   turnos abiertos: si el encargado intenta abrirla a la vez, queda uno solo, y
   el otro ve quién la abrió.
3. **Lo que entra y lo que sale lleva su motivo** (RF-CAJ-03).
   - Rosa anota que entran S/ 50.00 de «Sencillo para el vuelto». La dueña
     anota que salen S/ 80.00 «Para la casa». Sin motivo no se guarda, y con
     «Otro» se escribe qué fue.
   - **No sale más de lo que debe haber.** Si debe haber S/ 120.00 y Rosa anota
     una salida de S/ 150.00, no se guarda. La pantalla dice cuánto debe haber y
     qué hacer: revisar el monto, o anotar primero lo que falta. Vale para todo
     lo que sale: también un gasto, una compra o una devolución pagados con la
     caja.
   - **Pagar algo del negocio es un gasto.** La movilidad o las bolsas se anotan
     en Gastos y compras, y si se pagan con dinero de la caja, bajan de lo que
     debe haber, con su categoría como motivo (RF-CAJ-08). Así cuentan en la
     ganancia del mes. Por eso «Movilidad» no viene entre los motivos.
   - **Un error se anula, no se borra.** Mientras la caja sigue abierta, lo
     anula quien lo anotó, o quien puede cerrar cualquier caja, y dice por qué.
     Quedan los dos registros. Una entrada no se anula si ese dinero ya salió.
4. **La cuenta de la caja está siempre a la vista:** con cuánto empezó, lo que
   entró, lo que salió y, al pie, «Debe haber en la caja». Solo suma el dinero
   que cae en ella: lo cobrado por Yape, no (RF-CAJ-01). Si otro medio también
   cae en la caja, como «Vales», lleva su propia cuenta.
5. **Se cierra viendo lo que debe haber** (RF-CAJ-04).
   - La pantalla dice lo que debe haber: S/ 540.00. Rosa escribe lo que contó.
   - Si la diferencia no pasa de la tolerancia, sigue. Con S/ 539.70 no se
     explica nada, y los S/ 0.30 quedan anotados. Con S/ 520.00, el sistema dice
     que faltan S/ 20.00 y pregunta qué pasó. Si sobra, es igual.
   - Pregunta cuánto efectivo se deja para la próxima vez, y propone el fondo de
     hoy, o lo contado si es menos. Si Rosa deja S/ 100.00, el resto queda
     anotado como guardado: no es un gasto ni una pérdida. No se puede dejar más
     de lo contado.
   - La tolerancia es solo para el efectivo. En otro medio que cae en la caja y
     no da vuelto, toda diferencia pide una explicación, y al cerrar se guarda
     entero.
   - Cierra quien la abrió. El encargado, en su sede, y la dueña cierran también
     la de otra persona, contando el dinero, y el cierre queda a nombre de quien
     cierra (EX-24).
6. **La dueña puede ocultar lo que debe haber.** De fábrica lo ve todo el que
   cuenta: lo necesita para saber si le falta anotar algo. Si la dueña prefiere
   que quien vende cuente sin verlo, lo cambia en las reglas. Entonces esa
   persona no lo ve en ninguna parte: ni al abrir, ni en la cuenta, ni al
   cerrar, ni al anotar un gasto, ni cuando una salida no se guarda. Al contar,
   el sistema solo le dice si cuadra. Puede contar de nuevo, y la dueña y el
   encargado ven todos los conteos.
7. **Un turno cerrado no cambia.** Nadie lo reabre: un error que aparece después
   se corrige en la caja siguiente, como una entrada o una salida con su motivo.
   Las cajas anteriores salen en una tabla, por fecha. Cada una dice quién la
   abrió y quién la cerró, con cuánto empezó, cuánto debía haber, cuánto se
   contó, la diferencia con su explicación, cuánto quedó y cuánto se guardó.
8. **La dueña se entera de lo que no cuadró.** Cuando una caja se abre o se
   cierra con una diferencia que pidió explicación, la dueña lo encuentra al
   entrar: quién fue, cuánto faltó o sobró y qué explicó. Deja de salir cuando
   lo marca como visto. No sale ningún mensaje fuera del sistema.
9. **Una caja que quedó abierta no traba nada.** Si Rosa se va sin cerrar, la
   caja sigue abierta al día siguiente, y la pantalla dice desde cuándo. El día
   en que se abrió sale «incompleto» hasta que alguien la cierre (RF-CAJ-05). El
   día de una caja es el de la sede cuando se abrió, y no cambia.
10. **Las reglas y los motivos son datos** (RF-REG-01). Nacen con su valor de
    fábrica, que trae cada país, y solo la dueña los cambia. Cada cambio rige
    desde su fecha: un cierre de antes conserva la tolerancia con que se cerró y
    el nombre que tenía cada motivo.

    | Qué | De fábrica en el Perú |
    |---|---|
    | Llevar la caja | Apagada |
    | Tolerancia de diferencia, en efectivo | S/ 0.50 |
    | Quien vende ve lo que debe haber antes de contar | Sí |
    | Motivos de lo que entra | Sencillo para el vuelto, Dinero de la casa y Otro |
    | Motivos de lo que sale | Para la casa, Depósito al banco y Otro |

    La dueña agrega, renombra y apaga los motivos, como los medios de cobro. Uno
    ya usado no se elimina: se apaga. «Otro» siempre está.
11. **Queda lista para las otras funciones.** Cada una se conecta cuando exista:
    - **Vender:** cada cobro que cae en la caja sube lo que debe haber, y cada
      devolución lo baja, a nombre de quien lo hizo y desde cualquier aparato de
      la sede.
    - **Gastos y compras:** lo que ya pide su especificación. Un pago de hoy
      hecho con dinero de la caja baja lo que debe haber, y anularlo lo
      devuelve.
    - **La semana del negocio:** recibe cada apertura y cada cierre, con su día.
12. **Todo junto, una sola vez y aunque sean dos personas.** Un cierre guarda a
    la vez lo contado, lo que se deja y lo guardado, o no guarda nada. Dos
    salidas a la vez no sacan más de lo que hay. Si mientras Rosa cuenta entra
    un cobro, el cierre no se guarda con la cuenta vieja: muestra la nueva, y
    Rosa decide. Un cobro que llega cuando la caja ya cerró no se pierde: pide
    abrir la siguiente. Lo que se envía dos veces por una falla de la red se
    anota una sola vez (RNF-DIS-02).
13. **Sin internet, todavía no.** Mientras la web no sincronice, abrir, anotar y
    cerrar piden conexión, como en Gastos y compras. Sin ella, la pantalla lo
    dice, conserva lo escrito y lo envía una sola vez cuando vuelve (EX-12).
14. **Lo que se escribe a mano puede nombrar a una persona.** Qué pasó, qué fue
    o por qué se anula se guarda aparte de las cuentas, para poder vaciarlo si
    la ley lo pide sin tocar ninguna cifra (RNF-PRI-01).

### Dos entregas

- **Entrega 1, la caja por dentro:** sus datos, sus reglas y lo que piden las
  otras funciones. Nadie la ve todavía. Se construye apenas se apruebe el plan,
  con la ola 0 abierta: Vender y Gastos la necesitan. Por eso es un habilitador
  de la ola 1 (HAB-08 en `../../bases/07-primer-alcance.md`).
- **Entrega 2, las pantallas:** la caja, su cierre, las cajas anteriores y sus
  reglas en Ajustes. Espera a la entrada nueva y a «La web arranca». Son para la
  computadora: en el navegador del celular la caja no se usa (RNF-POR-02).

Las tiendas la ven cuando ya puedan vender con Coddvisor. Antes, la cuenta
saldría mal: faltarían las ventas, y cada cierre diría que sobra dinero.

## Lo que cumple

- **RF-CAJ-02, RF-CAJ-03 y RF-CAJ-04:** abrir, mover dinero y cerrar. De
  RF-CAJ-04 queda fuera ver la ganancia del día al cerrar.
- **RF-CAJ-05**, lo de la ola 1: una sola caja por sede, donde cae lo de todos,
  y el día incompleto.
- **RF-CAJ-07:** cada negocio decide si lleva la caja. La pregunta al
  registrarse es de RF-REG-02.
- **RF-REG-01:** las reglas de la caja son datos con fecha, en un solo lugar
  para las reglas de todas las funciones.
- **RF-REG-03:** tesorería no se apaga con una caja abierta.
- **RF-NEG-03:** la sede tiene su caja desde que alguien entra al negocio, aunque
  nadie la haya nombrado.
- **RF-NEG-05:** quién abre, anota, cierra y ve lo que debe haber.
- **RF-CON-01 y RNF-INT-01:** cada movimiento de la caja lleva su asiento, y se
  guardan juntos o no se guarda nada.
- **RNF-INT-05:** lo que debe haber sale siempre de sumar los movimientos.
- **RNF-DIS-02:** repetir no duplica.
- **RNF-CFG-01 y RNF-CFG-02:** todo lo que varía es un dato con su fecha.
- **RNF-PRI-01:** lo que puede nombrar a una persona va aparte.
- **RNF-USA-01:** trato de usted, en palabras de quien atiende.

Cambia seis requerimientos, a pedido de DN y con su nota del 12-dic-2026. Lo
confirma el administrador que une esta solicitud:

- **RF-CAJ-02:** el fondo trae lo que se dejó al cerrar, y otro monto se
  explica antes de abrir.
- **RF-CAJ-03:** una salida no pasa de lo que debe haber, y un error se anula.
- **RF-CAJ-04:** de fábrica, quien cuenta ve lo que debe haber, también el
  cajero. Antes contaba sin verlo. Y al cerrar se pregunta cuánto se deja.
- **RF-REG-01:** lo mismo en su tabla, que suma los motivos.
- **RF-REG-03:** apagar tesorería pide cerrar antes la caja abierta.
- **RF-NEG-05:** la tabla suma quién anota lo que entra y lo que sale, quién
  cierra la caja de otra persona y quién ve las anteriores.

Y una base, `../../bases/07-primer-alcance.md`: la caja por dentro entra a los
habilitadores de la ola 1.

Avanza, sin cumplirlos: RF-REG-02 (encender solo lo que usa), RF-CST-02 (qué
hace que un día cuente) y RNF-DIS-01 (cerrar sin conexión).

## Fuera de alcance

- **Vender y cobrar**, y el inicio de quien vende (RF-CAJ-06): son de la función
  de Vender.
- **Agregar una segunda caja** en una sede y revisarlas juntas (RF-CAJ-05, ola
  6). La estructura la admite, y ninguna pantalla la ofrece.
- **La ganancia del día al cerrar** (RF-REP-06): pide ventas y costo.
- **Cuánto cobró cada persona** en el cierre (RF-NEG-09) y **lo cobrado por
  Yape o Plin** en él: llegan con Vender.
- **Abrir, vender y cerrar sin internet** (RNF-DIS-01): llega con la
  sincronización.
- **Dónde está el dinero guardado** (la casa, el banco, una cuenta con nombre):
  es de las cuentas del negocio.
- **Contar billete por billete.** Se escribe el total.
- **Avisar por WhatsApp o por correo.** El aviso sale dentro del sistema.
- **La pregunta de la caja al registrarse** (RF-REG-02).
- **El PIN para cambiar quién vende** (RF-NEG-07).

## Terminado cuando

Entrega 1:

- Cada caso de RF-CAJ-02, RF-CAJ-03, RF-CAJ-04 y RF-CAJ-07, y los de la ola 1 de
  RF-CAJ-05, tiene su prueba, que nombra el código, y pasa. Los que piden una
  venta o un gasto se prueban con un cobro y un pago de prueba, y la solicitud
  dice cuáles faltan repetir con los de verdad.
- Rosa abre con S/ 100.00, anota S/ 50.00 que entran y S/ 15.00 que salen, y
  debe haber S/ 135.00. Cuenta S/ 134.70, deja S/ 100.00 y cierra sin explicar.
  La caja siguiente propone S/ 100.00.
- Si cuenta S/ 115.00, no cierra hasta decir qué pasó, y la dueña lo encuentra
  al entrar. Si se dejaron S/ 100.00 y se abre con S/ 80.00, es igual.
- Con S/ 120.00 en la caja, dos personas que sacan S/ 80.00 a la vez dejan una
  sola salida.
- Dos personas que abren a la vez dejan un solo turno, y un pedido que llega dos
  veces deja un solo registro.
- Si la dueña oculta lo que debe haber, quien vende no lo recibe por ningún
  camino.
- Cambiar la tolerancia o un motivo no cambia ningún cierre de antes.
- El debe y el haber de cada día cuadran al céntimo, y lo que debe haber es
  igual a la suma de los movimientos.
- Un negocio no ve la caja de otro.
- `pnpm verificar` pasa.

Entrega 2:

- En la computadora, en claro y en oscuro, una persona que nunca usó un sistema
  abre la caja, anota una salida y la cierra sin ayuda.
- Con la caja apagada, ninguna pantalla la nombra.
- Sin internet, la pantalla lo dice y lo escrito sigue ahí cuando vuelve.

## Dudas

Ninguna: las resolvió `/aclarar` el 12-dic-2026.

## Aclaraciones

- ¿Qué pasa si alguien anota una salida mayor que lo que debe haber? No se
  guarda, como ya dice Gastos y compras. DN, 2026-12-12.
- ¿El cajero cuenta sin ver lo que debe haber? No: lo ve, porque si no, no tiene
  en qué basarse. Cambia RF-CAJ-04, que de fábrica decía lo contrario. La dueña
  puede ocultarlo. DN, 2026-12-12.
- ¿Al cerrar se pregunta cuánto se deja para la próxima vez? Sí, y el resto
  queda anotado como guardado. DN, 2026-12-12.
- ¿Y si al abrir hay otro monto que el que se dejó? Se explica qué pasó antes de
  abrir. DN, 2026-12-12.
- ¿Cuándo se construye la entrega 1, si la caja es de la ola 1 y esa ola no está
  abierta? Apenas se apruebe el plan, como habilitador. Lo confirma el
  administrador que une esta solicitud. DN, 2026-12-12.
- ¿Al volver a prender la caja, la primera apertura propone lo que se dejó? No:
  va como la primera vez, sin monto, porque mientras estuvo apagada nadie llevó
  la cuenta. DN, 2026-12-12.
- ¿Se puede apagar tesorería con una caja abierta? No: igual que al apagar la
  caja, el sistema dice quién la abrió y pide cerrarla. Cambia RF-REG-03. DN,
  2026-12-12.
- ¿Lo que debe haber queda oculto también sin internet? Esta función pide
  internet para abrir, anotar y cerrar, así que el total oculto queda oculto.
  Cuando llegue cerrar sin internet, se vuelve a decidir. DN, 2026-12-12.
- ¿Se guardan las salidas rechazadas, para que nadie adivine el total oculto
  probando montos? No: lo ideal es que quien vende vea lo que vendió y lo que
  hay, que es lo de fábrica. Ocultar queda como opción de la dueña. DN,
  2026-12-12.

Lo que sigue lo resolvió la sesión con lo que ya dicen las reglas, sin preguntar:

- ¿La tolerancia vale también al abrir? Sí: la misma regla para las dos veces que
  se cuenta (RF-CAJ-04).
- ¿S/ 0.50 exactos piden explicación? No: se explica lo que pasa de la
  tolerancia.
- ¿Un gasto, una compra o una devolución pueden sacar más de lo que hay? No: es la
  misma regla para todo lo que sale. Gastos y compras ya lo dice.
- ¿Qué pasa si se apaga el módulo de tesorería con una caja abierta? Lo mismo que
  al apagar la caja: primero se cierra (RF-CAJ-07, RF-REG-03).
- ¿Quién anula una entrada o una salida mal anotada? Quien la anotó, o quien puede
  cerrar cualquier caja. No espera a otra persona (EX-27), y quedan los dos
  registros (RNF-INT-02).
- ¿La movilidad es una salida o un gasto? Un gasto: como salida no contaría en la
  ganancia del mes (brújula, 7.1; RF-CAJ-08).
- ¿A quién le toca cerrar la caja de una persona que se fue? Al encargado de la
  sede o a la dueña, a su propio nombre (EX-24).
- ¿Qué día es el de una caja que pasa la medianoche? El día en que se abrió, en la
  hora de su sede, como pide la semana del negocio.
- ¿Cuándo nace la caja de una sede, ahora que las sedes se crean en el registro y
  la caja vive en la base del ERP (`../../propuestas/bases-por-producto.md`)? Al
  entrar al negocio, y cuando exista la ficha, junto con la sede que llega. Son
  dos transacciones, y la siembra se puede repetir (D13 del plan). Toda sede sigue
  teniendo su caja, aunque la dueña no la nombre. **Esto cambia un punto de lo que
  hace la función:** una sede que se agrega recibe su caja la próxima vez que alguien
  entra al negocio, y no en el mismo momento. FA, 2026-12-22 (modo cambio; lo escribió
  DN, que ya no está en el equipo).
