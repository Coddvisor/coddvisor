# Entró y salió: anotar la plata sin cargar productos

Autor: FA
Fecha: 2026-12-12
Cumple: RF-VEN-13, RF-VEN-14, RF-VEN-05, RF-VEN-07, RF-VEN-08, RF-VEN-11, RF-CAJ-11, RF-CAJ-12, RF-CAJ-13, RF-VEN-01, RF-CAJ-03, RF-CAJ-06, RF-REP-06, RF-REP-07, RF-REP-09, RF-NEG-05, RF-REG-01, RF-DAT-01, RNF-REN-01, RNF-INT-01, RNF-DIS-02, RNF-CFG-01, RNF-USA-01, RNF-POR-03
Aprobó: FA, 2026-12-12

## Para qué

En el Perú, 3 de cada 4 negocios chicos no anotan sus cuentas en ningún lado
(brújula, sección 1). Hoy, para anotar una venta en Coddvisor hay que elegir
un producto (RF-VEN-01). La bodega que vende 80 cosas chicas al día, el puesto
del mercado y la señora del menú no van a cargar 300 productos para empezar:
se quedan con el cuaderno, o con nada.

Esta función es el primer paso para ellos: dos botones, «Entró» y «Salió», y
un monto. Lo que anoten sirve desde el primer día. Al cerrar, el resumen dice
cuánta plata le quedó en efectivo y en cada billetera, quién le debe y cuánto
puso o sacó para la casa. La reunión del 12-dic-2026 lo pidió así: empezar
por el apunte de lo que entra y sale, y crecer desde ahí. La especificación de
Productos ya lo había nombrado, «Solo mis ventas y gastos», como lo siguiente
por escribir (`../2026-12-11-productos/especificacion.md`).

Lo central es que **no es un libro aparte**. Cada botón guarda lo mismo que
su camino de siempre: una venta, un pago de lo fiado, un gasto o una compra.
El negocio que empieza con dos botones y un día carga sus productos no pasa
nada de un lado a otro: ya está todo donde tiene que estar.

Trae cuatro cosas que no existían:

- **La venta solo con el monto** (RF-VEN-13), para una venta o para el total
  del día, en todo negocio.
- **Lo que ya le debían antes de empezar** (RF-VEN-14). Los fiados del
  cuaderno pasan a Coddvisor sin contarse como ventas de hoy.
- **La plata que pone o saca el dueño** (RF-CAJ-12). Quien mezcla la plata de
  la casa con la del negocio ya no la ve como venta ni como gasto.
- **«No sé todavía»** (RF-CAJ-13). Nadie deja de anotar por no saber en qué
  categoría va algo: lo clasifica después, con un toque.

Lo que toca la plata no admite errores: cada anotación ocurre entera o no
ocurre (RNF-INT-01) y se guarda una sola vez aunque suba dos veces o se toque
dos veces (RNF-DIS-02).

Las trece preguntas de la brújula (`../../brujula/20-como-usar-brujula-construir.md`):

1. **¿A qué ventaja suma?** A la 1, el historial comprobado, y a la 6, llegar
   primero a quien nadie atiende. Cada día anotado empieza el historial de un
   negocio que hoy no tiene ninguno.
2. **¿Ayuda a saber cuánto gana?** Es el primer escalón: dice cuánta plata le
   quedó, separando la que puso de su bolsillo de la que vendió y la que se
   llevó a la casa de la que gastó. Sin esa separación, ninguna ganancia que
   venga después es cierta. Nunca dice «ganó» sin el costo (RF-REP-09).
3. **¿Cuánto cuesta en el plan Básico?** Guardar montos y notas cortas no
   tiene un costo por uso [HIPÓTESIS: menos de S/ 0.05 al mes por negocio; se
   mide en el piloto]. No usa inteligencia artificial ni mensajes.
4. **¿Se entiende sin nadie que explique?** Dos botones, una opción ya elegida
   y un monto. Se comprueba con 5 personas sin contexto técnico, sin RUC y sin
   productos cargados: al menos 4 anotan una venta, un gasto y lo que sacaron
   para la casa, y dicen cuánto les quedó en efectivo, sin ayuda.
5. **¿Qué le enseña, cuando puede actuar?** Al anotar, nada: no interrumpe. En
   el resumen del día, cuánto le quedó en cada medio y cuánto le deben. Si
   tiene cosas sin clasificar, el mes se lo dice, con el camino para
   ordenarlas.
6. **¿Premia anotar más o menos?** No. El total del día no suma en el número
   de ventas, para que anotar venta por venta no valga más que anotar el
   total. No hay metas ni reconocimientos por cuántas anotaciones hizo.
7. **¿Qué mide y qué nunca mide?** Mide conteos sin persona: cuántas
   anotaciones por opción, cuántas «No sé todavía» se clasifican después y
   cuántas ventas por monto hay en negocios con productos. Nunca mide montos,
   notas ni nombres de quien debe.
8. **¿Qué ve otro negocio?** Nada.
9. **¿Puede cortar una venta?** No. La venta por monto es un camino más para
   vender, siempre disponible, también sin conexión.
10. **¿Qué valor está escrito a mano?** Ninguno. Las opciones de «Entró» y
    «Salió», su orden, las categorías, los medios y el largo de la nota son
    datos con su valor de fábrica.
11. **¿Bonito, cercano y rápido?** La cifra más grande al anotar es el monto
    que se escribe. Usa solo componentes del catálogo, en claro y en oscuro, en
    el teléfono de referencia, y una venta simple cabe en 3 toques
    (RNF-REN-01).
12. **¿Asusta o promete de más?** No. Habla de «entró», «salió» y «le quedó»,
    nunca de «ingresos», «egresos» ni «utilidad», y no menciona impuestos.
13. **¿Trae o retiene negocios?** Trae: abre Coddvisor a los negocios que no
    van a cargar productos, que son la mayoría (sección 4). Retiene: quien
    empieza aquí puede crecer a productos sin perder nada.

## Quién lo usa

- **El dueño** de un negocio chico, con o sin productos cargados, que anota
  de noche el total del día o cada venta al momento, y lo que puso o sacó.
- **El encargado y el vendedor o cajero**, que anotan ventas y gastos según su
  rol (RF-NEG-05). La plata que pone o saca el dueño la anota solo el dueño, y
  el encargado si el dueño lo permite. El vendedor no ve «Mercadería», «Puse
  plata» ni «Para la casa».
- **El contador**, que lee lo anotado como cualquier venta o gasto.

Se usa en la app de Android e iPhone y en la web (RNF-POR-03). Es para todos
los planes.

## Lo que hace

1. **Dos botones: «Entró» y «Salió»** (RF-CAJ-11 y RF-CAJ-06). Son los dos
   botones de la pantalla de quien vende, que hoy se llaman «Vender» y
   «Registrar gasto». «Entró» ofrece «Una venta», ya elegida, «Lo que vendí
   hoy, todo junto», «Me pagó lo que me debía» y «Puse plata». «Salió» ofrece
   «Mercadería», «Un gasto», «Para la casa» y «No sé todavía». Cada opción pide
   el monto y el medio, con el efectivo ya elegido, y si quiere una nota. En la
   tienda con productos, «Entró» abre la pantalla de vender de siempre, con
   las otras opciones a la vista: no le suma un toque a la venta.
2. **Vender solo con el monto** (RF-VEN-13). «S/ 25» de una venta, o «Hoy
   vendí S/ 380», repartido entre efectivo y Yape. Funciona en todo negocio,
   también en el que tiene productos: una tienda de ropa anota «una cosita de
   S/ 5» sin buscarla. Si controla stock, la pantalla avisa que esa venta no
   descontó ningún producto, y el dueño se la puede apagar al vendedor. Una
   venta puede quedar fiada con «Me debe», junto a los medios, con solo el
   nombre de quien debe; el total del día no. El total del día hace que el día
   cuente, pero no suma en el número de ventas. Si ese día ya anotó ventas
   sueltas, el sistema pregunta si el total las incluye y guarda solo la
   diferencia. Con costo, una venta por monto deja la ganancia incompleta,
   como una prenda sin costo.
3. **Lo fiado** (RF-VEN-07 y RF-VEN-14). «Me pagó lo que me debía» baja el
   saldo de quien paga, de lo más antiguo a lo más nuevo, y nunca lo deja en
   negativo: en efectivo da vuelto, y dos pagos anotados sin conexión que
   juntos pasan el saldo llevan el segundo a «Por resolver». Si quien paga no
   está en la lista, la dueña anota lo que ya le debía del cuaderno y el pago,
   en el mismo camino.
   Lo olvidado se anota en su día, hasta 7 días atrás, marcado como anotado
   después, y nunca dentro de un turno de caja ya cerrado. El vendedor que no ve lo que le deben busca a quien paga
   por su nombre, sin ver ningún saldo.
4. **La plata del dueño** (RF-CAJ-12). Los S/ 500 que puso de su bolsillo para
   pagar al proveedor no son una venta, y los S/ 100 que se llevó para el
   mercado de la casa no son un gasto. Los dos cuentan en la plata del día,
   nunca en lo vendido ni en la ganancia. Con la caja abierta y en efectivo son
   entradas y salidas de la caja, con sus reglas: no se saca más de lo que hay,
   y un turno cerrado no cambia. Solo el dueño la anota, para que una salida
   del cajón no aparezca como plata que se llevó la dueña. Devolver lo que le
   prestaron se anota con «Para la casa» y su nota, hasta la función de las
   deudas.
5. **«No sé todavía»** (RF-CAJ-13). Salieron S/ 60 y no recuerda en qué: lo
   anota igual. Resta de la plata del día, y la ganancia del mes sale
   incompleta hasta que lo clasifique. Un toque lo pasa a mercadería, gasto o
   casa, en su mismo día, con constancia de quién y cuándo, sin otra salida de
   plata. Una clasificación equivocada se anula y vuelve a «No sé todavía».
6. **Lo que ve después** (RF-REP-07 y RF-REP-09, con su cambio). El resumen
   del día suma lo que puso y resta lo que sacó y lo que no sabe, cada cosa en
   su línea: «En efectivo le quedaron S/ 800.00. Puso S/ 500.00 de su bolsillo
   y sacó S/ 100.00 para la casa». Las demás entradas y salidas de la caja,
   como el depósito al banco, también van cada una en su línea. Si un medio
   queda en negativo, lo dice con palabras. El mes dice «ganó», solo con
   costo, para no confundirse con la plata del día; no cuenta la plata del
   dueño, avisa lo que falta clasificar y, sin costo, muestra también lo
   comprado de mercadería.

Todo lo que se guarda va con su asiento y ocurre entero o no ocurre
(RNF-INT-01). Nada se edita: un error se anula con su motivo, y los dos
registros quedan. Todo lo que puede variar es un dato con su valor de fábrica
(RNF-CFG-01). Los textos tratan de usted y hablan como el dueño de un negocio
(RNF-USA-01).

## Lo que cumple

Cinco requerimientos nuevos de la ola 1, que todavía no se abre. Los aprueba
un administrador del repositorio al unir la solicitud del plan:

- RF-VEN-13 y RF-VEN-14, en `../../requerimientos/RF-VEN.md`.
- RF-CAJ-11, RF-CAJ-12 y RF-CAJ-13, en `../../requerimientos/RF-CAJ.md`.

Cambia nueve que ya existen, con su nota de cambio:

- **RF-VEN-01**: una venta puede ir solo con su monto.
- **RF-CAJ-03**: los motivos de la plata del dueño los usa solo quien puede
  anotarla, y no se apagan; «Sin clasificar» es un motivo del sistema.
- **RF-CAJ-06**: los dos botones pasan a ser «Entró» y «Salió».
- **RF-REP-06**: la ganancia del día sale incompleta con ventas por monto.
- **RF-REP-07**: el resumen del día suma y resta la plata del dueño, lo sin
  clasificar y las demás entradas y salidas de la caja, cada una en su línea,
  y dice con palabras un medio en negativo.
- **RF-REP-09**: el mes dice «ganó» y no «le quedaron»; no cuenta la plata del
  dueño; sale incompleto con algo sin clasificar o con ventas por monto; y, sin
  costo, muestra lo comprado.
- **RF-NEG-05** (ola 0, abierta: lo aprueba un administrador): una fila nueva,
  anotar la plata que pone o saca el dueño.
- **RF-REG-01**: dos reglas nuevas, si el encargado anota la plata del dueño y
  si el vendedor vende solo con el monto.
- **RF-DAT-01**: para fiar basta el nombre; el celular queda opcional.

Y los no funcionales: RNF-REN-01 (3 toques), RNF-INT-01 (todo junto o nada),
RNF-DIS-02 (dos veces da lo mismo que una), RNF-CFG-01, RNF-USA-01 y
RNF-POR-03.

Construye por primera vez, sin cambiar su regla, la parte por monto de cuatro
que todavía no existían en el sistema: RF-VEN-05 (los medios y su orden),
RF-VEN-07 (el fiado), RF-VEN-08 (no se edita) y RF-VEN-11 (por resolver, solo
con lo que nace aquí). Vender con prendas les suma después lo suyo.

Usa, sin cambiarlos: RF-VEN-09 (sin conexión), RF-VEN-12 (el historial), RF-CAJ-04 (un turno cerrado no cambia), RF-CAJ-08
(el gasto), RF-CAJ-10 (la compra), RF-CON-01 (el asiento) y RF-CST-02 (qué
hace que un día cuente).

RF-CAJ-08 no cambia: un gasto sigue pidiendo su categoría. Lo que se anota sin
saber en qué es otra cosa, «No sé todavía», hasta que se clasifica.

## Fuera de alcance

Lo que pidió la reunión del 12-dic-2026 y va en sus propias funciones:

- **El inicio en preguntas**: «¿Cómo va hoy?», «¿Quién me debe?», «¿Cómo me fue
  esta semana?», que se encienden con los datos. Cambia EX-07.
- **El resumen de la semana** desde los 5 días anotados.
- **El cierre del mes** «Entró X, salió Y», con la pregunta de cuánta
  mercadería le sobró para decir cuánto ganó.
- **Los tres rubros desde el registro** (ropa y calzado, bodega o puesto de
  mercado, menú o comida al paso) y sus categorías de fábrica. Hasta entonces,
  las categorías son las de la plantilla que ya existe.
- **Abrir un negocio sin RUC.** Hoy la base pide el RUC al crear el negocio.
  Esta función sirve a quien ya tiene su negocio creado; el piloto sin RUC
  necesita esa otra función.

Y lo que no se hace:

- **Las deudas del negocio.** «Puse plata» anota que entró un préstamo; lo
  que el negocio debe a un banco o a un familiar, y sus cuotas, son otra
  función. Mientras tanto, devolver lo prestado se anota con «Para la casa» y
  su nota.
- **Cargar con una foto** el cuaderno o la boleta.
- **Contar el efectivo.** Eso es el cierre de la caja (RF-CAJ-04), apagada de
  fábrica.

## Terminado cuando

- En la app, en Android y en iPhone, y en la web, una persona anota una venta
  de S/ 25 en efectivo con «Entró» en 3 toques o menos, y aparece en el
  historial como cualquier venta.
- En la tienda con productos, una venta simple desde «Entró» sigue cabiendo en
  3 toques.
- Un día con ventas por monto, un total del día, un fiado de antes y su pago,
  S/ 500 que puso, S/ 100 que sacó para la casa, un gasto y S/ 60 sin
  clasificar da en el resumen del día y en el mes las cifras que dicen
  RF-REP-07 y RF-REP-09, igual en la app y en la web.
- Con la caja abierta, la plata del dueño y «No sé todavía» en efectivo
  cambian lo que la caja espera una sola vez, también al clasificar.
- Una tienda con stock vende por monto y ningún stock cambia, con su aviso.
- Lo anotado sin conexión sube una sola vez, y tocar dos veces «Guardar» deja
  un solo registro.
- Cada caso de RF-VEN-13, RF-VEN-14, RF-CAJ-11, RF-CAJ-12 y RF-CAJ-13, y los
  casos nuevos o cambiados de RF-CAJ-06, RF-REP-07 y RF-REP-09, tienen su
  prueba, que corrió y pasó.
- 5 personas sin contexto técnico y sin productos cargados prueban el
  recorrido, y al menos 4 lo terminan solas.
- Ningún texto de la función dice «ingreso», «egreso», «utilidad», «nivel»,
  «racha» ni «puntos».

## Dudas

Ninguna: las resolvió la aclaración del 12-dic-2026.

## Aclaraciones

- ¿Qué parte del apunte se especifica primero? Solo anotar lo que entró y lo
  que salió; el inicio en preguntas, los rubros y el negocio sin RUC van en
  sus propias funciones. (FA, 2026-12-12)
- ¿Cada venta o el total del día? Los dos. (FA, 2026-12-12)
- ¿Quién puede vender solo con el monto? Todo negocio, tenga o no productos.
  (FA, 2026-12-12)
- ¿Qué ofrece «Salió»? Mercadería, un gasto, para la casa y «No sé todavía».
  (FA, 2026-12-12)
- ¿Qué ofrece «Entró»? Una venta, «Me pagó lo que me debía» y «Puse plata».
  (FA, 2026-12-12)
- ¿Lo que salió sin saber en qué se clasifica después? Sí, con constancia de
  quién y cuándo, sin cambiar el monto ni el día. (FA, 2026-12-12)
- ¿Cómo conviven «Entró» y «Salió» con «Vender» y «Registrar gasto»? Los
  mismos dos botones cambian de nombre; con productos, «Entró» abre la
  pantalla de vender sin sumar un toque. (FA, 2026-12-12)
- ¿Quién anota «Puse plata» y «Para la casa»? Solo el dueño; el encargado, si
  el dueño lo permite; el vendedor, nunca. (FA, 2026-12-12)
- ¿Los fiados del cuaderno pasan a Coddvisor? Sí, en esta función, sin contar
  como ventas de hoy (RF-VEN-14). (FA, 2026-12-12)
- La revisión independiente del 12-dic-2026 encontró 28 puntos. La sesión
  corrigió los que responden las reglas que ya existen. Con la caja abierta, la
  plata del dueño y «No sé todavía» siguen las reglas de la caja (RF-CAJ-03 y
  RF-CAJ-04). Todo va con su asiento (RF-CON-01). Clasificar es un registro
  nuevo y no otra salida, y su corrección no cambia el día. Un pago no pasa
  del saldo, y su exceso sin conexión va a «Por resolver» (RF-VEN-11). El
  total del día lleva su marca y cuenta para el día (RF-CST-02). «Mercadería»
  pide lo que pide una compra (RF-CAJ-10). El mes con algo sin clasificar sale
  incompleto, como en RF-REP-06. Lo que no responde ninguna regla quedó en
  «Dudas». Lo decidió la sesión. (FA, 2026-12-12)
- Si el mismo día hay ventas sueltas por S/ 300 y después se
  anota el total del día por S/ 380, ¿qué pasa? El sistema pregunta si el
  total las incluye y guarda solo la diferencia, S/ 80; un total menor que lo
  ya anotado no se guarda. (FA, 2026-12-12)
- ¿Cómo cuenta una venta por monto en la ganancia de un negocio con costo? La
  ganancia del día y la del mes salen incompletas y dicen cuánto se vendió sin
  producto, como con una prenda sin costo. (FA, 2026-12-12)
- ¿El dueño puede impedir que el vendedor venda solo con el monto? Sí, con la
  regla «El vendedor vende solo con el monto», prendida de fábrica, en el panel
  de reglas. (FA, 2026-12-12)
- ¿Se puede anotar algo de un día anterior? Sí, hasta 7 días atrás (un dato de
  Coddvisor), marcado como anotado después, nunca dentro de un turno de caja
  cerrado, y para la semana del negocio sigue el plazo de RF-CST-02.
  (FA, 2026-12-12)
- ¿Cómo se anota la devolución de la plata prestada? Con «Para la casa» y su
  nota, hasta que exista la función de las deudas del negocio. (FA, 2026-12-12)
- La plata del día y la ganancia del mes decían las dos «le quedaron». ¿Cambia
  alguna? El mes dice «ganó», y solo con el costo; el día sigue con «le
  quedaron». (FA, 2026-12-12)
- ¿Cómo cuentan en el resumen del día el sencillo para el vuelto, el depósito
  al banco y «Otro»? Suman o restan en el efectivo, cada uno en su línea, y
  nunca en lo cobrado. (FA, 2026-12-12)
- Para fiar, ¿el celular es obligatorio? No: basta el nombre, y el celular
  queda opcional (cambia RF-DAT-01). (FA, 2026-12-12)
- Al planear apareció que la venta todavía no existe en el sistema nuevo ni
  tiene quien la planee. ¿Dónde nace? Aquí, en su forma más simple, la venta
  por monto; la especificación suma RF-VEN-05, 07, 08 y 11 a lo que cumple, en
  esa parte. (FA, 2026-12-12)
- Rosa debe S/ 30 y paga con S/ 50 en efectivo; el vendedor no ve lo que le
  deben. ¿Ve el vuelto de S/ 20? Sí: solo revela el saldo de quien está
  pagando, que ya lo sabe (se escribe en RF-CAJ-11). (FA, 2026-12-12)
- ¿Dos clientas que se llaman Rosa comparten su deuda? No: al fiar, la
  pantalla sugiere las que ya hay y ofrece «Otra persona». (FA, 2026-12-12)
- Los planes de la caja y de los gastos tienen que corregirse para que la
  plata del dueño tenga un solo camino. ¿Dónde? En sus propias solicitudes, con
  su autor; el plan de esta función depende de ellas. (FA, 2026-12-12)
- ¿Qué cambia por «La web arranca» (`../2026-12-11-la-web-arranca/`)? Dos
  cosas del plan. D7 reemplaza también `identidad.mis_permisos()`, que lee
  `permiso_de_rol` directo: sin eso, la pantalla mostraría algo que una regla
  apagó. Y la pantalla de quien vende trae la fila `inicio` del menú, que se
  siembra con ella. Lo que hace la función no cambia. FA, 2026-12-20 (modo
  cambio).
- ¿En qué base viven la venta, la plata del dueño y lo demás, ahora que el ERP
  tiene la suya (`../../propuestas/bases-por-producto.md`)? En la del ERP,
  `coddvisor-gestion`, y ninguna operación cruza a la otra. Cambian dos piezas del
  plan: cómo un permiso lee la regla que lo prende (D7) y cómo se cuida el vuelto
  (D20). Lo que hace la función no cambia. FA, 2026-12-22 (modo cambio).
