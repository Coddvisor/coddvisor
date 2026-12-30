# Primer alcance: las olas

Qué se construye primero y en qué orden. Lo ordenan las olas. Lo que pide cada
ola, requerimiento por requerimiento, está en `../requerimientos/`, que manda
sobre el documento privado «Requerimientos de Coddvisor» para las olas que ya
tiene. Como toda regla, esta página la aprueba un administrador del
repositorio. (Cambio del 4-dic-2026: antes, esta página remitía al documento
privado y decía que lo necesario para construir estaba en ella.)

(Cambio del 3-dic-2026: antes, esta página ordenaba el primer alcance en cinco
entregas para cualquier rubro: vender y cobrar al contado, crédito y fiado,
comprar y pagar, cuadrar bancos, y lo que necesita su contador. Ahora lo
ordenan las olas, con la tienda de ropa y calzado como primer rubro. La versión
anterior está en la historia del repositorio:
`git show 4015459:arquitectura/bases/07-primer-alcance.md`. Las propuestas que
citan sus secciones «Módulos y tablas» o «El orden» hablan de esa versión.)

## La regla del orden

1. **Cada ola atraviesa todas las capas.** Las fases F0 a F6 del stack
   (cimientos, núcleo, servidor y datos, sincronización, app, web, publicar y
   crecer) son capas, no el calendario. Cada ola toma de cada capa lo que
   necesita: vender todo el día toca a la vez el núcleo, la base, la
   sincronización, la app y la web.
2. **Una ola se termina completa antes de empezar la siguiente.** Está
   terminada cuando cumple su prueba de salida, la columna «Pasa a la
   siguiente cuando». La siguiente empieza cuando la anterior cumple esa
   prueba, no en una fecha. (Cambio del 6-dic-2026: la ola 5, Talento, corre
   con la ola 0 abierta. Usa de la ola 0 solo lo que necesita, y esos
   requerimientos se cumplen y cuentan en la ola 0. La ola 1 empieza cuando la
   ola 0 y la ola 5 cumplen su prueba y están hechos los habilitadores de la
   ola 1. Antes: ninguna ola empezaba con otra abierta. Cambio del
   11-dic-2026: antes, la ola 1 no esperaba a sus habilitadores. Cambio del
   15-dic-2026, propuesto con R16 de Talento y aprobado por la fundadora (lo
   confirmó DR el 23-dic-2026; antes decía «a aprobar por la fundadora»): la
   ola 7, Talento en el teléfono, corre al lado de las demás. Empieza cuando
   están hechos los cimientos de la app (HAB-07), con las olas 0 y 5 abiertas
   o cerradas, no frena a ninguna y ninguna la espera. Cambio del 23-dic-2026,
   al retomar R16 (`../talento/rondas/r16-entrar-en-la-app/`): de su primera
   ronda se adelanta lo que no dibuja nada en el teléfono, que es el taller,
   el servidor, la base y, de la app, sus paquetes sin pantalla y su
   esqueleto, sobre lo ya hecho de esos cimientos. Sus pantallas esperan a los
   componentes del teléfono, que son parte de HAB-07. Como con HAB-09, no saca
   nada de la ola 7 ni la abre: RF-TAL-28 sigue en ella, que lo comprueba con
   sus pantallas, y `../requerimientos/olas.json` la sigue anotando
   pendiente.)
3. **Ninguna ola tiene fecha comprometida ni límite.** Sus fechas son
   estimaciones (abajo, «Las fechas»). No se corta nada para llegar a una
   fecha: lo que entra en una ola no sale de ella para llegar antes. Sí puede
   cambiar el alcance de una ola que todavía no empieza, por decisión de la
   fundadora y en una solicitud que lo diga, y lo que sale va a otra ola con
   nombre. (Cambio del 10-dic-2026: así salió de la ola 1 lo que hoy es la
   ola 6. Antes, nada salía de una ola.)
4. **Cada pieza se entrega completa**, de la pantalla a la base, con sus
   pruebas. Cuándo está terminada lo dice RNF-PRO-08
   (`../requerimientos/RNF-PRO.md`), y qué requerimientos tienen prueba lo
   muestra `pnpm verificar`, ola por ola (`../requerimientos/LEEME.md`).
5. **Dentro de una ola**, primero va lo que otras piezas necesitan, después lo
   más riesgoso y al final lo que más valor da.

El número de una ola la nombra, no la ordena. El orden es el de la tabla «Las
olas» y el de `../requerimientos/olas.json`. La ola 5 va después de la 0 y
antes de la 1; la ola 7 va después de la 5 y corre al lado de las demás; y la
ola 6 va después de la 1 y antes de la 2. (Cambio del 6-dic-2026, del
10-dic-2026 para la ola 6 y del 15-dic-2026 para la ola 7.)

Los habilitadores no son una ola. Los de la fila «Habilitadores» frenan el
cierre de la ola 0; los de «Habilitadores de la ola 1» se hacen con la ola 0
abierta, no la frenan, y frenan solo la apertura de la ola 1. Adelantar una
prueba, como HAB-02, no cambia el alcance de la ola 1: no saca ningún
requerimiento, solo lo ensaya antes. Por eso no es un cambio de la regla 3.
(Cambio del 11-dic-2026, decisión 1 de `../propuestas/la-app-del-telefono.md`,
aprobada por DR.) Con HAB-08 pasa lo mismo: adelanta cómo se construye la caja,
y RF-CAJ-02 a RF-CAJ-07 siguen en la ola 1, que los comprueba con sus pantallas.
(Cambio del 12-dic-2026, a pedido de DN, y lo confirma el administrador que une
la solicitud del plan de la caja: antes, la caja esperaba a que se abriera la
ola 1.)
Con HAB-09 se adelanta más, y por eso se dice a la vista: se construye, no solo
se ensaya, el primer corte web de la ola 1, lo mínimo de «Entró y salió» para
anotar lo que entra y lo que sale y ver el día, solo en la web y con conexión
(`../propuestas/primer-corte-web-de-la-ola-1.md`, variante A). Se hace con la
ola 0 abierta y no la frena. No saca nada de la ola 1: la regla 3 queda en pie,
y RF-VEN-05, 07, 08, 11, 13 y 14 y RF-CAJ-11 siguen en la ola 1, que los
comprueba enteros. Tampoco la abre: lo de la ola 1 que el corte no trae sigue
sin construirse hasta abrirla. (Cambio del 20-dic-2026, decisión D1 de esa
propuesta, unida con la solicitud 555 y a confirmar por el administrador que
une esta: antes, el código de «Entró y salió» esperaba a que se abriera la
ola 1.)

La ola 0 se llama «Cimientos», como la capa F0, pero no son lo mismo. F0 es el
taller del repositorio: herramientas, revisiones y entrega. La ola 0 es lo
primero que usa un negocio: entrar, crear su empresa y cargar su catálogo.

Esta regla responde una pregunta que el documento dejaba abierta: si manda
esta página o mandan las olas. Manda esta página, y esta página son las olas.

## Las olas

| Ola | Qué entra | Para quién | Pasa a la siguiente cuando |
|---|---|---|---|
| Habilitadores | Lo que otras piezas necesitan antes, en el monorepo nuevo. Lo que la caja sube sin red tiene su forma y su versión en el núcleo compartido, un `op_id` que la hace única y reglas escritas para aceptarla, marcarla para revisión o rechazarla; una caja es de una sola sede (HAB-03). Cada importe es exacto, de cuatro decimales y con su moneda, en el núcleo y en la base, y la base rechaza una fracción que la moneda no tiene (RNF-INT-03, HAB-05). El conector de IA de la base queda en solo lectura antes de la primera migración a la base real (RNF-SEG-05, HAB-01). Una herramienta del monorepo aplica las migraciones a la base real, y nadie lo hace a mano; antes de la primera tienda real están escritos la región (São Paulo) y el inventario de datos personales (RNF-PRO-05, RNF-PRI-04, RNF-PRI-06, HAB-06) | El equipo | Se hacen antes y durante la ola 0, y la ola 0 no termina sin ellos |
| 0. Cimientos | Entrar al sistema, la empresa con su sede y su caja, dueños y roles, situación tributaria, catálogo con ejes (talla y color), carga por hoja de cálculo, panel de reglas, medios de cobro que el dueño prende, apaga y ordena (RF-CAJ-01, desde el 11-dic-2026), y asiento básico | Nadie vende todavía | El catálogo real de una tienda queda cargado desde su hoja de cálculo sin tocar código, dos negocios de prueba no se ven entre sí y la restauración de una copia está ensayada |
| 5. Talento: publicar y postular | Coddvisor Talento (talento.coddvisor.com) de verdad, sobre lo compartido de la ola 0. Entrar con Google, con la misma cuenta de todo Coddvisor. El negocio nace al publicar su primer aviso, con su empresa, su local y su dueño principal. Solo publica un negocio con RUC activo y habido, y el equipo de Coddvisor lee su primer aviso. Cada aviso tiene opciones, cada una con su sueldo y su unidad, nunca bajo el mínimo vigente. Las publicaciones salen del plan. La lista pública se ve sin cuenta. Perfil rápido y postular, solo con la edad mínima. Mis postulaciones y retirar. El negocio ve la copia de lo enviado, nunca el perfil de hoy, y cada lectura queda anotada y descuenta el cupo del día. Me interesa, Para la próxima y Esta vez no. La conversación, que se abre desde Me interesa. La entrevista libera el celular y la dirección. El cupo se libera a los 10 días. Olvidarme. Reportar un aviso. Lo que vence se anonimiza (RF-TAL-20). Integrantes con roles que publican y revisan (RF-TAL) | Negocios con RUC de cualquier rubro y personas mayores de 18. Primero en el celular, en el navegador | En la base de Talento, con una apertura cerrada por el mismo camino que producción, 5 dueños y 5 personas hacen solos el recorrido publicar, postular, revisar y entrevista, en el aparato de referencia, y lo terminan al menos 4 de 5 de cada lado. Son personas reales con sus propias cuentas, y el ensayo empieza cuando el abogado entregó el aviso de privacidad y el consentimiento, y el banco de datos de postulantes está inscrito (cambio del 10-dic-2026: antes se podía hacer con cuentas de prueba y datos inventados, en un entorno de prueba aparte). Antes de la primera persona de fuera del equipo van además la primera entrega de R21 y la copia de cada noche con el plan Team de GitHub (cambio del 22-dic-2026, papel al día: lo decidido el 17 y el 21-dic-2026 en `../talento/propuestas/talento.md`). Además corren y pasan como pruebas automáticas: dos negocios no ven nada del otro ni a quien no les postuló; ninguna lectura de una postulación sale sin su vista anotada; olvidar a una persona deja vacío lo suyo en todas las tablas del banco y en las operaciones guardadas; y cada RF-TAL tiene su prueba |
| 7. Talento en el teléfono | La app de Talento para Android 10 o superior y para iPhone, que se baja de las tiendas, aparte de la app del ERP y con sus mismos cimientos (HAB-07). Tiene lo de la ola 5, ronda por ronda, salvo vender: los planes se contratan solo en la web. Entrar con Google o con el correo y un código, y en el iPhone también con Apple, con una sola cuenta por persona. Ver avisos sin entrar. Olvidarme desde la app. Las notificaciones, con su permiso. Lo de hoy en esta ola sale de la línea «Ola:» de cada RF-TAL (cambio del 15-dic-2026, propuesto con R16 y aprobado por la fundadora, como confirmó DR el 23-dic-2026; ese día se sumó el correo y el código) | Las mismas personas y negocios de la ola 5, en su teléfono | 5 dueños y 5 personas hacen solos en la app el recorrido de la ola 5, publicar, postular, revisar y entrevista, en el aparato de referencia y en un iPhone, y lo terminan al menos 4 de 5 de cada lado; cada requerimiento de la ola tiene su prueba en la app, y la app pasó la revisión de las dos tiendas |
| Habilitadores de la ola 1 | Lo que la ola 1 necesita antes, en el monorepo nuevo, y que se puede hacer con la ola 0 abierta. Los cimientos de la app del teléfono (HAB-07): que abra en Android y en iPhone, con sus pruebas en GitHub (las del iPhone, en una Mac del equipo) y los importes y las fechas en un solo formateador con la web (`../funciones/2026-12-11-la-app-arranca/`); su tema y sus primeros componentes, a la vez en la web y en la app (`../funciones/2026-12-11-tema-y-componentes-de-la-app/`); y la sincronización en la app (`../funciones/2026-12-11-sincronizacion-en-la-app/`). La caja por dentro (HAB-08): sus datos, sus reglas y lo que le piden Vender y Gastos y compras, sin ninguna pantalla (`../funciones/2026-12-12-abrir-y-cerrar-la-caja/`). Y la prueba HAB-02: en un iPhone y en el aparato de referencia, sin red, las 40 ventas de 3 horas de RF-VEN-09 y las 300 de 72 horas de RNF-DIS-01, con un cierre a la fuerza en medio de una venta, el aparato apagado y prendido y un interruptor de RF-REG-02 cambiado sin red; al volver la red, también con el permiso vencido, todo sube una sola vez. Su resultado decide si el iPhone vende sin conexión. Y el primer corte web de la ola 1 (HAB-09): entrar con Google, invitar, anotar «Entró» (la venta por monto y el total del día) y «Salió» (que abre el formulario de Gastos), el resumen del día, la tarjeta del mes sin costo y los medios de cobro, solo en la web y con conexión, con lo que le piden «Gastos y compras», «Entrar con Google», «Dar acceso por invitación», «La web arranca» y «La web se publica sola» (`../propuestas/primer-corte-web-de-la-ola-1.md`, variante A; `../funciones/2026-12-12-entro-y-salio/`, sus entregas 1 y 2 en su parte recortada). También son parte de HAB-09 que cada migración diga para qué base es (hecho el 20-dic-2026: `../funciones/2026-12-20-cada-migracion-dice-su-base/`) y la ficha con que se sigue vendiendo aunque Talento esté caído (RNF-DIS-04; `../propuestas/bases-por-producto.md`, pasos 7 a 13; cambio del 20-dic-2026, decisión D4). No trae la caja con cierre, lo fiado, los productos, la ganancia, la app ni vender sin conexión, y se publica con la entrada cerrada (abajo, «Construir no es abrir») | El equipo | Se hacen con la ola 0 abierta y no la frenan. La ola 1 no se abre sin ellos |
| 1. Vender sin complicarse | El sistema mínimo para dejar el cuaderno, y es el plan Básico, que es gratis. Vender en el mostrador con descuento simple, cobrar con varios medios, fiado, anular, devolver y cambiar con conexión, vender sin conexión, y el historial de ventas. Productos con nombre y precio. Gastos con categoría y los que se repiten, y compras de mercadería aparte. Los reportes del día con su semana, cuánta plata le quedó hoy, lo más vendido, la meta del mes y exportar. El medidor del régimen y la guía para sacar el RUC. La dueña y sus ayudantes, cada uno en su celular. Se enciende solo lo que se usa, y viene apagado: la caja con su cierre (RF-CAJ-07), el stock con su ingreso de mercadería y su aviso de lo que se acaba, el costo con la ganancia del día y del mes, y la talla y el color (RF-REG-02). Lo de hoy en esta ola sale de `../requerimientos/olas.json` y de la línea «Ola:» de cada requerimiento | Negocios sin RUC, que son a quienes se diseña, y negocios del Nuevo RUS (Nuevo Régimen Único Simplificado) con talonario, que lo usan igual. Los negocios con RUC en otro régimen solo se registran y cargan su catálogo. En Android, en iPhone sin imprimir y en la computadora | Cada requerimiento de la ola tiene su prueba automática que pasa, primero en la web y después en la app (RNF-POR-03, cambio del 11-dic-2026), o su constancia si es de los que la piden. Y 5 personas sin RUC que nunca usaron un sistema hacen solas, en su celular, el recorrido crear su negocio, cargar 5 productos, vender, anotar un gasto y ver el día, y lo terminan al menos 4 de 5 sin ayuda |
| 6. Vender todo el día | Lo que la ola 1 tenía hasta el 10-dic-2026 y salió del sistema mínimo: el tope de descuento por rol y las autorizaciones (RF-VEN-03 y RF-VEN-04), el cobro por Yape o Plin por confirmar y su número de operación (RF-VEN-06), anotar para después sin conexión (RF-VEN-10), las reglas de devolución de cada tienda (RF-REV-04), varias cajas en una sede (RF-CAJ-05), el equipo de piso (RF-NEG-09) y el permiso para recibir mensajes (RF-DAT-02). Es de los planes pagados | Los mismos negocios de la ola 1, cuando venden con equipo | Cinco días seguidos con todas las ventas registradas, cada cierre cuadra al céntimo, ninguna venta se pierde ni se duplica, y la venta simple toma 10 segundos y 3 toques |
| 2. Emitir | Boleta, factura, nota de crédito y guía de remisión electrónicas, y las tiqueteras probadas | Nuevo RUS con boleta electrónica y negocios con RUC en otro régimen | Dos semanas con menos de 1 % de rechazos y nada pendiente de envío al cierre |
| 3. Tienda de ropa completa | Separación con adelanto, vale, cámara y etiquetas, promociones, precio por mayor, comisiones, roles a medida, conteo por partes y reposición por modelo y color | Altas de 5 en 5 tiendas | 6 de cada 10 tiendas siguen registrando 3 días o más por semana en su cuarta semana |
| 4. Canales y abastecimiento | WhatsApp e Instagram, ferias, tienda en línea, importación, confección, consignación, traslados y pagos a proveedores | Según lo pidan las tiendas | Por definir. Se define antes de empezarla: sin prueba, una ola no se puede dar por terminada |

## Las fechas

Ninguna ola tiene fecha comprometida ni límite. Cada ola empieza cuando la
anterior cumple su prueba de salida. Las fechas de esta tabla son
estimaciones: cada una dice el día en que se calculó, y se recalcula según
avanza la ola. (Cambio del 4-dic-2026: antes, cada ola tenía una fecha del
plan y un límite, y la fecha firme de la ola 1 se iba a fijar al cerrar la
ola 0.)

| Ola | Estimación | Calculada el |
|---|---|---|
| Habilitadores | Sin fecha propia: la ola 0 no cumple su prueba sin ellos | No aplica |
| 0. Cimientos | Entre el martes 5-ene-2027 y el martes 26-ene-2027, sin contar lo que espera afuera. El cálculo está abajo, en «La ola 0, al 12-dic-2026», con lo que sumaron R21 el 21-dic-2026 y RF-NEG-15 el 23-dic-2026 | 23-dic-2026 (el conteo de lo demás es del 12-dic-2026) |
| 5. Talento: publicar y postular | Sin estimar. El equipo la estima requerimiento por requerimiento en la solicitud que la abre. Corre antes de la ola 1 y mueve su estimación, que se recalcula. El 11-dic-2026 sale RF-TAL-26, la Ficha RUC obligatoria, y entra RNF-SEG-07, que no obliga a nada todavía: la ola sigue sin estimar. El 16-dic-2026 entran RF-TAL-29, el CV a toques (R17), y RF-TAL-30, los requisitos del aviso: la ola sigue sin estimar. El 20-dic-2026 entra RF-TAL-38, el dueño real de un RUC pide que le pasen su negocio (R27, a aprobar por la fundadora), y RF-TAL-40, buscar avisos por oficio y distrito y ver todos los propios (R31, aprobado por FA el 22-dic-2026): la ola sigue sin estimar. El 22-dic-2026 entran RF-TAL-44, quien viene a publicar vuelve a «Publicar un aviso» después de entrar, y RF-TAL-45, Talento y www.coddvisor.com se enlazan (R38, aprobado por FA el 23-dic-2026): la ola sigue sin estimar. El 28-dic-2026 entran RF-TAL-58, el Inicio del negocio (R51), y RF-TAL-59, el menú de cada lado (R52), aprobados por FA ese día: la ola sigue sin estimar. El 30-dic-2026 entra RF-TAL-62, la página de los planes (R55), aprobado por FA ese día: la ola sigue sin estimar | 30-dic-2026 |
| 7. Talento en el teléfono | Sin estimar. Se estima ronda por ronda, empezando por R16, cuando estén hechos los cimientos de la app. Corre al lado de las demás y no las frena, aunque el mismo equipo reparte su tiempo entre ellas. Con el cambio del 23-dic-2026, R16 se retoma y adelanta lo que no dibuja nada en el teléfono: sigue sin estimar | 23-dic-2026 |
| Habilitadores de la ola 1 | Sin fecha propia: la ola 1 no se abre sin ellos. Salvo HAB-09, el primer corte web: unas 150 tareas, 9 días hábiles a 16 tareas por día, el ritmo de los últimos días (sábado 2-ene-2027), y entre 6 y 12 días a 26 o a 13 (del lunes 28-dic-2026 al martes 5-ene-2027), con el equipo dedicado y sin el 25-dic ni el 1-ene. Con la mitad del equipo, el doble. Es solo construcción del corte, sin la ficha (RNF-DIS-04), que no está estimada: la apertura la fijan ella, lo legal y las llaves, que no tienen plazo. Las migraciones por base, que tampoco estaban estimadas, se hicieron el 20-dic-2026 | 20-dic-2026 para HAB-09; los demás, no aplica |
| 1. Vender sin complicarse | Sin estimar. El alcance cambió el 10-dic-2026, y la estimación del 3-dic-2026 era de lo que hoy son las olas 1 y 6 juntas, con la web como segunda pantalla. Se estima requerimiento por requerimiento antes de abrirla. La ola 5 va antes y la mueve. También la mueven sus habilitadores: HAB-02 espera la compra del aparato de referencia y de un iPhone de prueba. El 12-dic-2026 entra RF-NEG-14, de dónde llega cada negocio, y el 20-dic-2026 RNF-DIS-04, que la tienda siga si Talento se cae: se estiman con lo demás | 20-dic-2026 |
| 6. Vender todo el día | Sin estimar. Se estima junto con la ola 1 | 10-dic-2026 |
| 2. Emitir | La primera boleta real el 15-mar-2027. Es anterior al recálculo de la ola 1 y falta recalcularla | 23-nov-2026 |
| 3. Tienda de ropa completa | Abril y mayo de 2027. Es anterior al recálculo de la ola 1 y falta recalcularla | 23-nov-2026 |
| 4. Canales y abastecimiento | Junio a setiembre de 2027. Es anterior al recálculo de la ola 1 y falta recalcularla | 23-nov-2026 |

**La ola 0, al 12-dic-2026.** Se estima por tareas, porque cada plan ya está
partido en tareas de unos 30 minutos. Para cerrarla falta esto:

| Qué falta | Tareas | Cómo se contó |
|---|---|---|
| Lo planeado de la ola 0: «Entrar con Google» (32), «Dar acceso por invitación» (42), «Correo y contraseña» (37), «La web se publica sola» (15) y «Medios de cobro» (6: su T17 a su T22; su T16 la trae la T5 de «Dar acceso») | 132 | Sus tareas sin marcar en `main` |
| Lo de la ola 0 en planes de otras olas: R9 (20), el asiento básico en «Gastos y compras» (4: T4, T5, T15 y T17) y la caja con que nace la sede en «Abrir y cerrar la caja» (2: T8 y T9) | 26 | En R9, sus tareas sin marcar que nombran un código de la ola 0 (HAB-01, HAB-06, la base real y la copia). En los otros dos, las que nombran RF-CON-01 y RF-NEG-03 |
| Lo que todavía no tiene tareas: el catálogo y su carga por hoja de cálculo (2 funciones), «La web arranca» (1), la clave de caja y los aparatos (1), el acceso de soporte (1), el RUC y su régimen (1), y media función para cada uno de estos: el stock, HAB-03 y las reglas del taller que no tienen prueba | 218 | 7,5 funciones a 29 tareas, el promedio de las 9 funciones que tenían tareas antes de estas dos: «Acceso entre sistemas» (21), «Semana del negocio» (32), «Gastos y compras» (35), «La app arranca» (31), «Medios de cobro» (22), «Primeros pasos y avisos» (33), «Abrir y cerrar la caja» (40), «Entrar con Google» (32) y «La web se publica sola» (15), 261 en total |
| Lo de la ola 0 en R21, la apertura de Talento: las tareas de su primera entrega que nombran RNF-PRI-06, RNF-PRI-03 o RNF-PRO-05 (T1 a T9, T11 a T15, T53, T59, T61, T64, T68, T70 a T72 y T76) | 23 | Como en R9: sus tareas sin marcar que nombran un código de la ola 0. Se suman el 21-dic-2026, cuando entra RNF-PRI-06 |
| «Estrenar el segundo paso» (RF-NEG-15), su primera entrega | 65 | Las de su plan, del 23-dic-2026 |
| **Total** | **464** | |

Los supuestos son los del cálculo de la ola 1, que siguen abajo: 4 personas de lunes
a sábado, libres solo el 25-dic y el 1-ene, y 4 jornadas por día hábil. El ritmo se
midió: del 8 al 12-dic-2026, el equipo marcó 130 tareas hechas en `main`, 26 por día
hábil, unas 6,5 por jornada. Con ese ritmo, 464 tareas son unas 71 jornadas, y los
días se cuentan desde el lunes 14-dic:

- si todo el equipo trabajara solo en la ola 0, son 18 días hábiles, y queda
  completa el martes 5-ene-2027;
- si la ola 0 recibe la mitad, porque el mismo equipo sigue con Talento (ola 5)
  y con los habilitadores de la ola 1, y siete funciones todavía pasan por sus
  fases antes del código, son 36 días hábiles: el martes 26-ene-2027.

(Cambio del 23-dic-2026: entra RF-NEG-15, a aprobar en su solicitud, con 29 tareas
estimadas y una función más por planear. Antes eran 399 tareas, unas 61 jornadas:
del sábado 2-ene-2027 al miércoles 20-ene-2027.)
(Cambio del 23-dic-2026, el mismo día: RF-NEG-15 ya tiene plan, con 65 tareas en vez
de las 29 estimadas. Antes eran 428, unas 66 jornadas: del lunes 4-ene-2027 al viernes
22-ene-2027.)

(Cambio del 21-dic-2026, al planear R21: entra RNF-PRI-06, el inventario de
datos personales al día, y se suman las 23 tareas de R21 que nombran un código
de la ola 0. Antes eran 376 tareas, unas 58 jornadas: del jueves 31-dic-2026 al
lunes 18-ene-2027. Lo demás sigue contado al 12-dic-2026, sin descontar lo hecho
desde entonces.)

No cuenta lo que espera afuera y depende de un administrador: la base real y sus
llaves (R9 y R10), contratar Resend para el sistema, la revisión legal del aviso
de privacidad y las cuatro constancias. Tampoco el ensayo con el catálogo real
de una tienda, que pide la prueba de salida. El ritmo es de cinco días, y dos
tercios de lo medido fue de Talento: se recalcula cuando la ola 0 tenga una semana
de ritmo propio, o cuando las funciones sin tareas tengan las suyas. (Cambio del
12-dic-2026, aprobado por DR al planear «Dar acceso por invitación» y «Correo y
contraseña»: antes, la ola 0 estaba sin estimar.)

Desde el 20-dic-2026, las tablas nuevas del sistema (el catálogo, la contabilidad
básica y la caja, también las de HAB-08) van en la base del ERP, y su migración,
en `paquetes/base/migraciones-gestion/` (`02-base-de-datos.md`, BD-15, regla 6).
Ese trabajo, el paso 7 de `../propuestas/bases-por-producto.md`
(`../funciones/2026-12-20-cada-migracion-dice-su-base/`), se hizo el
20-dic-2026 y no estaba contado arriba: la fecha de la ola 0 se recalcula con
él. (Cambio del 20-dic-2026: antes esas tablas
esperaban a que una migración pudiera decir para qué base es, y el paso 7 no
tenía plan.)

Las tiendas de la tanda A, 1 o 2 acompañadas por el equipo, entran cuando la
ola 1 está completa: si termina antes de lo estimado, entran antes. Después
entran las de la tanda B, de 3 a 5 que trabajan solas. Son los pilotos de la
ola 1, sin RUC o del Nuevo RUS. La primera tienda sin RUC entra recién con la
opinión escrita del tributarista (RF-TRI-03). La ola 6 empieza cuando la ola 1 cumple su
prueba, y la ola 2, cuando la cumple la ola 6. (Cambio del 20-dic-2026, decisión
D2 de `../propuestas/primer-corte-web-de-la-ola-1.md`: de 1 a 3 negocios piloto
pueden entrar antes, solo al primer corte web (HAB-09), con la entrada cerrada y
acompañados por el equipo. La tanda A y la tanda B completas siguen entrando
con la ola 1 completa. Cambio del 10-dic-2026: antes,
la ola 2 empezaba cuando la ola 1 cumplía su prueba. Cambio del 3-dic-2026: antes, la tanda A entraba
la semana del 25-ene-2027 con una parte de la ola 1, la tanda B el
8-feb-2027, y el límite era el 22-feb-2027. La semana del 8-feb-2027, que se
planeó después para la tanda A, tampoco vale: también entraba con una parte
de la ola 1.)

**Cuatro requerimientos entraron a la ola 1 el 6-dic-2026**, por decisión de
la fundadora: la pantalla de la caja abierta (RF-CAJ-06), el día en una cifra
con su semana (RF-REP-04), la meta del mes (RF-REP-05) y el aviso de lo que se
está acabando (RF-CAT-11). Su costo todavía no está medido. Las 293 jornadas y
el rango de abajo son del 3-dic-2026 y no los cuentan: la estimación de la
ola 1 falta recalcularla antes de abrirla. (Cambio del 6-dic-2026: antes, la
ola 1 no tenía estos cuatro requerimientos y su estimación del 3-dic-2026
estaba al día.)

**La ola 1 cambió el 10-dic-2026**, por decisión de la fundadora. Pasó a ser
el sistema mínimo para quien no tiene RUC, que es el plan Básico y es gratis,
y lo que no entra en él formó la ola 6. Entraron once requerimientos nuevos:
el historial de ventas (RF-VEN-12), anotar un gasto, los que se repiten y una
compra (RF-CAJ-08, RF-CAJ-09 y RF-CAJ-10), la ganancia del día y la del mes (RF-REP-06 y RF-REP-09), cuánta
plata le quedó hoy (RF-REP-07), lo más vendido (RF-REP-08), el medidor del
régimen y la guía para sacar el RUC (RF-TRI-07 y RF-TRI-08), y encender solo
lo que se usa (RF-REG-02). La caja, el stock, el costo y la talla y el color
siguen en la ola 1, pero apagados de fábrica. Ese mismo día, antes, ya habían
entrado llevar la caja como decisión de cada negocio (RF-CAJ-07), que ahora
viene apagada, y la pantalla de los medios de cobro (RF-CAJ-01, que pasó a las
olas 0 y 1, y el 11-dic-2026 entera a la ola 0). Las 293 jornadas y el rango de
abajo eran de las dos olas juntas, sin estos requerimientos y con la web como
segunda pantalla: ya no valen para ninguna de las dos, y se quedan escritos
solo como historia. (Cambio del 10-dic-2026: antes, la ola 1 era «Vender todo
el día», para el Nuevo RUS y los negocios sin RUC, con todo encendido.)

**La ola 1 no se recorta para llegar a una fecha.** Se sigue hasta completarla.
Lo que sigue es el cálculo del 3-dic-2026, de lo que hoy son las olas 1 y 6
juntas. El trabajo que faltaba para completarla, contado desde el 3-dic-2026, se estimaba
en 293 jornadas. El cálculo usa tres supuestos:

- son 4 personas de lunes a sábado, con libres solo el 25-dic y el 1-ene, y
  cada día hábil rinde 4 jornadas;
- cada función tiene dos pantallas, en la app y en la web, y la segunda cuesta
  el 60 % de la primera;
- la caja en computadora sin internet es una tanda aparte.

Faltan tres datos, y por eso hay un rango y no una fecha. La estimación no está
hecha requerimiento por requerimiento, no dice qué parte de cada una es
pantalla, y la tanda de la caja en computadora todavía no está medida. Con lo
que hay, solo se conocen los dos extremos:

- si la segunda pantalla no costara nada, son 293 jornadas y el trabajo queda
  completo el lunes 1-mar-2027;
- si toda la estimación fuera pantalla, se suman 151 jornadas (el 60 % de 251,
  sin los habilitadores): son 444 jornadas y queda completo el martes
  13-abr-2027.

A cualquiera de las dos se suma la tanda de la caja en computadora: un día
hábil por cada 4 jornadas que mida. La estimación se recalcula según avanza la
ola, por ejemplo cuando las 4 personas corrijan la estimación requerimiento
por requerimiento y separen la parte de pantalla, o cuando el ritmo de trabajo
de la ola 0 esté medido. Cada recálculo cambia la tabla de arriba, con su
fecha.

**Cuatro piezas vuelven a la ola 0.** El documento las pasaba a la tanda B,
porque las primeras tiendas entran con Google, con un solo dueño y con el
equipo presente. Con esta regla se quedan en la ola 0, y la ola 0 se termina
con ellas:

- correo y contraseña con código al correo (RF-NEG-02);
- varios dueños y un dueño principal (RF-NEG-04);
- acceso de soporte con permiso (RF-NEG-11);
- negocio con RUC en otro régimen antes de la ola 2 (RF-TRI-06).

**Lo más riesgoso de la ola 1 va primero.** Lo más riesgoso de vender sin
conexión se ensaya antes de abrir la ola 1, en `bench/`, con HAB-02, uno de
sus habilitadores; RF-VEN-09 se cumple en la ola 1. El resultado de HAB-02
decide si el iPhone vende sin conexión. El primer recorrido completo es abrir caja, armar
una venta, cobrar y ver el resumen del día, con la caja apagada; después,
abrir caja, vender, cobrar y cerrarla, con la caja prendida. La ganancia por prenda se protege desde el
primer día: en un negocio que lleva costo y ganancia, cada línea vendida
guarda congelado su costo. (Cambio del 11-dic-2026: antes, HAB-02 empezaba
en la primera semana de la ola 1.)

## La ola 1 es el plan Básico

Desde el 10-dic-2026, por decisión de la fundadora:

- El plan Básico, que es gratis, trae lo que trae la ola 1, y lo de la ola 6
  en adelante es de los planes pagados. Cada cosa que trae un plan es un derecho del plan, como
  dato (RF-PLA-02): nunca «si el plan es…» en el código.
- Nada de la ola 1 se le niega a un negocio sin RUC. El medidor del régimen
  avisa y explica, pero nunca bloquea una venta (RF-TRI-07).
- Cumplir la prueba de la ola 1 no la abre al público: entra primero un grupo
  de negocios piloto, acompañados por el equipo. Abrirla a todos es otra
  decisión.

## Construir no es abrir

Cumplir la prueba de la ola 5 no abre Coddvisor Talento al público. Mientras
no se cumpla la lista para abrir de `../talento/propuestas/talento.md`, «Lo que se
decidió el 6 de diciembre de 2026: construir Talento de verdad»,
nadie fuera de la lista de invitados crea una cuenta en Talento. (Cambio del
6-dic-2026. Cambio del 14-dic-2026, decisión de la fundadora: antes decía que
talento.coddvisor.com seguía mostrando el prototipo y que `desplegar-talento.yml`
publicaba solo el prototipo. La web real se publicará ahí con R9, con la
entrada cerrada, y la maqueta sale en el mismo cambio; ver `../talento/propuestas/talento.md`,
«Lo que se decidió el 14 de diciembre de 2026».)

Lo mismo vale para el primer corte web (HAB-09). Se publica en
`app.coddvisor.com` con la entrada cerrada, y nadie fuera de la lista de
invitados crea una cuenta. Entran de 1 a 3 negocios piloto, acompañados por el
equipo. Antes del primer dato real tienen que estar la copia de la base con su
restauración ensayada, la recuperación al minuto (RNF-SEG-04), el aviso de
privacidad y su consentimiento, el aviso y el trámite de los datos en São Paulo
(RNF-PRI-04) y la constancia del contador sobre los asientos (RF-CON-01): la
lista, con quién hace cada paso, está en
`../propuestas/primer-corte-web-de-la-ola-1.md`. Vive en su propia base,
`coddvisor-gestion`, y antes de que entre el primer piloto tiene que estar
ensayada la ficha, la copia que deja vender aunque Talento esté caído
(RNF-DIS-04; `../propuestas/bases-por-producto.md`, «El primer corte web y sus
pilotos»). La ficha no está en las unas 150 tareas de la estimación de arriba.
Qué negocios entran primero (RF-TRI-03, decisión D3) no lo decide esta página:
lo decide un administrador. (Cambio del 20-dic-2026, decisiones D2 y D4 de esa
propuesta.)

## Lo que la ola 5 toma de la ola 0

Desde el 6-dic-2026. Siguen siendo de la ola 0 y cuentan en la ola 0:

- entrar con Google (RF-NEG-01), que desde Talento crea solo la cuenta;
- la empresa y la sede, que en Talento se llama «local» (RF-NEG-03);
- varios dueños y un solo principal (RF-NEG-04);
- los cuatro roles de fábrica, con los dos permisos de Talento (RF-NEG-05),
  sin el panel de reglas (RF-REG-01 no se adelanta);
- el plan y sus derechos como dato (RF-PLA-01 y RF-PLA-02): las publicaciones
  al mes, las lecturas al día y las opciones por aviso son derechos del plan;
- RNF-CFG-01 y 02, RNF-USA-01, RNF-INT-02, RNF-PRO-05, RNF-SEG-01, RNF-SEG-02,
  RNF-PRI-01 y RNF-PRI-03. RNF-SEG-01 se prueba primero por el servidor sobre
  PostgreSQL 17 en Docker, y no cuenta como cumplido hasta correr en un
  proyecto real, que es condición para abrir;
- el importe exacto con su moneda (HAB-05), para el sueldo.

No se adelantan: correo y contraseña (RF-NEG-02: Talento entra solo con
Google), RF-NEG-07, 08, 09 y 11, el panel de reglas, la situación tributaria
(RF-TRI), el catálogo, la carga por hoja, el asiento, HAB-02 y HAB-03. HAB-02
no se adelanta a la ola 5: es un habilitador de la ola 1.
HAB-01, HAB-06, RNF-SEG-04, RNF-PRI-02 y RNF-PRI-04 son condición para abrir
Talento, no para construirlo. De RNF-SEG-04, para abrir Talento bastan las
copias diarias con la restauración ensayada: la recuperación al minuto llega con
la primera venta real. (Cambio del 17-dic-2026.)

## La caja, igual en la web y en la app

Desde el 3-dic-2026:

- La caja tiene las mismas funciones, reglas y permisos en la web y en la app,
  y las dos venden sin internet.
- En la computadora funciona con Chrome o Edge, una tiquetera USB y un lector
  de códigos USB.
- En el navegador del celular no hay caja: se usa la app.
- Los cálculos viven en el núcleo compartido. La misma lista de casos de la
  caja corre en la app (con Maestro) y en la web (con Playwright).
- En la ola 1, la web sale primero: cada función se publica en la web apenas
  está lista y llega a la app después, con las mismas reglas. Mientras no hay
  app, las pantallas de la web se usan también en el navegador del celular,
  salvo la caja. Desde la ola 6, la web y la app se construyen a la vez, con su
  propia gente, y salen al público juntas (RNF-POR-02 y RNF-POR-03).
  (Cambio del 11-dic-2026, a pedido de FE, y lo confirma el administrador que une la solicitud del plan de Gastos y compras: antes, también en la ola 1 salían juntas. Cambio del
  10-dic-2026.)

Cómo vende sin internet en el navegador, y lo que falta probar, está en el tema
T16 de `../research_notes/investigacion-del-stack-indice.md`.

## Lo que no entra todavía

- **Inteligencia artificial.** Ninguna función con inteligencia artificial se
  muestra en la ola 1.
- **Otros rubros.** Las olas 0 a 4 son para tiendas de ropa y calzado. El
  modelo de datos no impide otros rubros: lo piden la regla 1 de `CLAUDE.md`
  (todo se piensa para crecer) y `03-nada-fijo-en-el-codigo.md`. Coddvisor
  Talento (ola 5) recibe negocios de cualquier rubro, porque no vende: solo
  publica avisos y recibe postulaciones. (Cambio del 6-dic-2026.)
- **Lo diferido**, marcado FUT en el documento, entra después de la ola 4.
- **Fuera de la ola 5**: las notas del negocio, las opiniones, los sellos, la
  relación laboral, el descarte anticipado, el primer día y el CV con su
  escáner.

## Dónde se construye

Las olas se construyen en el monorepo nuevo (`aplicaciones/`, `paquetes/` y
`modulos/` en la raíz). `sistema/` sigue igual hasta que el monorepo nuevo lo
reemplace.
