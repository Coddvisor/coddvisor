# Abrir la caja, mover dinero y cerrarla

Autor: DN
Fecha: 2026-12-12
Aprobó: DN, 2026-12-12

Lo escribió la sesión después de leer las bases, los planes vecinos y el código
de hoy. El 12-dic-2026 lo revisaron el subagente `arquitecto` y cinco
revisores, y DN decidió lo que quedaba abierto. Quien une la solicitud confirma
los requerimientos y la base que cambian.

## Antes de empezar

- **La entrega 1 es un habilitador (HAB-08).** Se construye con la ola 0
  abierta. La ola 0 ya pide el asiento básico (RF-CON-01), las reglas como datos
  (RF-REG-01) y la sede con su caja (RF-NEG-03); solo RF-CAJ-02 a RF-CAJ-07 son
  de la ola 1.
- **La contabilidad básica va antes de las puertas que mueven dinero.** Son T3 a
  T6 de «Gastos y compras» (`../2026-12-11-gastos-y-compras/tareas.md`), que no
  esperan a nadie y nadie ha empezado. Quien llegue primero las hace, con ese
  plan, y marca esas tareas. T6 espera la constancia del contador asesor, que
  además confirma las cuentas de la caja: el aporte, la diferencia y lo
  guardado (D6).
- **Dos piezas de Gastos que la caja también usa:** la tabla `tesoreria.nota`
  (su T12) y los nombres de los integrantes (su T14). Quien llegue primero las
  crea para las dos.
- **La entrega 2 espera** a la entrada nueva, a «La web arranca» y a los
  componentes de Gastos (sus T25 a T27). Las tiendas la ven cuando exista Vender.

## En qué base vive

La caja es del ERP, que desde el 20-dic-2026 tiene su propia base,
`coddvisor-gestion`. Los negocios y sus sedes nacen en la otra, la pública
`coddvisor-talento-comunidad`, que es el registro de las cuentas
(`../../propuestas/bases-por-producto.md`). El ERP trabaja con una copia numerada
de cada negocio, la ficha. (Cambio del 22-dic-2026, paso 8: antes este plan
suponía una sola base.)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| El libro de reglas y la traba (B y C), con las puertas `configuracion.regla_vigente` y `configuracion.anotar_regla`, las dos que cuelgan y retiran una traba, e `identidad.cambiar_regla` | La del ERP | `migraciones-gestion/`. Las tablas ya tienen su dueño en `paquetes/base/destinos.ts`; las cinco puertas, y toda función nueva de `configuracion`, se suman ahí en `FUNCIONES`, y a la regla 6 de BD-15, en la solicitud que las crea |
| La traba dentro de `identidad.encender_modulo` (C) | La del ERP | `migraciones-gestion/`: ahí nacen sus próximas versiones |
| Todo lo de la caja (D a N), también `tesoreria.nota` | La del ERP | `migraciones-gestion/` |
| La clase de los saldos en `nucleo.preparar_tabla` (T11) | Las dos: es la forma de toda tabla | `migraciones-comun/`, sin nombrar ninguna tabla de la caja |
| Los seis permisos (O) | Las dos: el registro los lee para dar accesos | `migraciones-comun/`. Escritos en `migraciones-gestion/` son una falta |
| Lo que `coddvisor_puertas_tesoreria` y `coddvisor_puertas_configuracion` necesitan leer de las cuentas, como la sede y la empresa (`nucleo.establecimiento`, `nucleo.empresa`) | Las dos: esos roles están en las dos, y un permiso dado en una sola la hace distinta de la otra | `migraciones-comun/`, antes de la migración que lo usa |
| Quitarle a la aplicación la lectura directa de `tesoreria.operacion` (D5, T12) | Las dos, porque es una de las 9 tablas. No cambia su forma | `migraciones-comun/` |
| Las reglas de fábrica y los motivos del Perú (B e I) | La del ERP | Semilla: `paquetes/paises/pe/semillas-de-gestion.ts`, nunca `sembrarPeru` |

**Lo que ya no cabe en una transacción.** Agregar una sede escribe en el
registro, y su caja nace en la base del ERP. Lo resuelve D13.

**Qué espera.** Las tareas que crean tablas esperaban a que una migración pudiera
decir su base (paso 7), y eso ya está hecho. Ninguna tarea espera a que exista
`coddvisor-gestion`: se construye y se prueba con la base de pruebas del ERP. Las
pruebas del servidor del sistema todavía corren sobre la pública: T9 las pasa antes de
sumar la caja, y de eso dependen también las rutas de gastos y de ventas.
Llegar a una base real espera al paso 11. Lo único que espera a la ficha (pasos 9
y 12) es sembrar la caja en el momento en que llega una sede nueva, y mientras
tanto nace al entrar (D13).

## Lo que se construye

Entrega 1, en cuatro solicitudes:

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Las reglas puras: qué pasa de la tolerancia (solo en los medios que dan vuelto), la cuenta por medio, cuánto se deja y cuánto se guarda, si una salida alcanza en su medio, qué se puede anular y quién ve lo que debe haber. Usan `esperadoEnCaja` y `fotoDeCobro`, que ya existen. Manda la puerta de la base; el dominio la repite, y una prueba compara las dos | `modulos/tesoreria/dominio/` | RF-CAJ-03, RF-CAJ-04, RF-CAJ-05 |
| B | El libro de reglas, uno para todas las funciones: `configuracion.regla_de_tienda` (catálogo: clave, tipo, módulo, la puerta que la cambia y sus topes), `regla_de_tienda_de_fabrica` (catálogo, por país y fecha) y `regla_de_tienda_del_negocio` (custodia, por tramos con fecha, como `modulo_del_negocio`). El valor va en una columna por tipo: un importe con su moneda (`nucleo.importe`, BD-07), sí o no, o un número, y un `check` exige la del tipo. Hoy sus niveles son el país y el negocio; la sede, el rubro y el plan se suman cuando una regla los pida. Puertas `regla_vigente(clave, en)`, con una sola firma y la fecha opcional (sin fecha lee el tramo abierto, no `now()`), como `plan_vigente`; y `anotar_regla`, que rechaza una fecha futura y la clave que cambia otra puerta. `identidad.cambiar_regla` revisa el permiso | Migración nueva, `modulos/identidad/servidor/` | RF-REG-01, RNF-CFG-01, RNF-CFG-02 |
| C | `configuracion.traba` (custodia), la tarjeta de D4: qué regla o qué módulo traba, quién la puso y por qué fila. Se cuelga y se retira por dos puertas de `configuracion`, que tesorería llama: nadie escribe la tabla de otro módulo (05). `anotar_regla` y `encender_modulo` se niegan si hay una, y dicen de qué es | La misma migración | RF-CAJ-07, RF-REG-03 |
| D | `tesoreria.caja` (custodia): una por sede, con su número. La siembra `tesoreria.sembrar_cajas()`, que se repite sin daño, al entrar al negocio (`darLoDeFabrica`) y, cuando exista la ficha, al llegar una sede nueva. Ver D13 | Migración de la caja, `aplicaciones/servidor/src/gestion.ts` | RF-NEG-03, RF-CAJ-05 |
| E | `tesoreria.turno` (custodia): su caja y su sede (clave compuesta con la caja), su `situacion`, su `fecha_jornada` y su `zona_horaria`. Quién y cuándo abrió y cerró lo pone la base (BD-09). Ver D12 | La misma migración | RF-CAJ-02, RF-CAJ-04, RF-CAJ-05 |
| F | `tesoreria.movimiento_de_caja` (libro): su turno y su caja (clave compuesta con el turno), su medio con la copia de su destino y de si da vuelto, su tipo, su motivo y la versión de su nombre (D10), su importe con signo y moneda, a cuál revierte, de qué documento viene (tipo e id), su asiento y la hora del aparato y la de llegada | La misma migración | RF-CAJ-03, RNF-CFG-02 |
| G | `tesoreria.saldo_de_turno` (saldo, la clase nueva de 02): lo que debe haber por turno y medio, con su versión, y lo que trajo del cierre anterior y de qué conteo (D1, D6) | La misma migración | RF-CAJ-03, RF-CAJ-04, RNF-INT-05 |
| H | `tesoreria.conteo` (libro): cada vez que se contó, por medio y momento (apertura, cierre o de nuevo), con lo contado, lo que debía haber, la diferencia, la tolerancia de ese día, lo que se deja, lo que se guarda y si es el del cierre | La misma migración | RF-CAJ-04, RNF-CFG-02 |
| I | `tesoreria.motivo_de_fabrica` (catálogo, por país: nombre, sentido, `siempre_esta`, `pide_detalle` y su concepto contable), `motivo_de_caja` (custodia) y `nombre_de_motivo` (custodia, `[personal]`: cada nombre que tuvo, D10). Sus puertas para agregar, renombrar, prender, apagar y eliminar uno sin usar. Las semillas del Perú, con el concepto de los motivos que agrega la dueña | La misma migración, `paquetes/paises/pe/semillas-de-gestion.ts` | RF-CAJ-03, RF-REG-01, RNF-CFG-01, RNF-PRI-01 |
| J | `tesoreria.aviso_de_diferencia` (custodia): el id del conteo, sin montos, por ver o visto | La misma migración | RF-CAJ-02, RF-CAJ-04 |
| K | `tesoreria.nota` (`[personal]`, con `SET STATISTICS 0`, BD-17): la explicación, el detalle de «Otro» y por qué se anuló | La misma migración, si Gastos no la creó antes | RNF-PRI-01 |
| L | Las puertas de quien usa la caja: `abrir_turno`, `anotar_entrada`, `anotar_salida`, `anular_movimiento`, `contar`, `cerrar_turno`, `llevar_la_caja` y `marcar_diferencia_vista`. Todas con `op_id` y con su asiento en la misma transacción. `abrir_turno` manda el último cierre que vio; las demás, el turno que vieron. Ver D2, D3 y D5 | La misma migración | RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-07, RF-CON-01, RNF-INT-01, RNF-DIS-02 |
| M | Las puertas para leer, con el alcance de cada quien: la caja de hoy, las anteriores por cursor, una cerrada, las diferencias por ver y el día de la sede. Aceptan la membresía automática del barrido de la semana | La misma migración | RF-CAJ-04, RF-CAJ-05, RF-NEG-05 |
| N | Lo que usan otras funciones: `caja_para_cobrar(sede)`, que no traba nada y con una sede sin caja responde que no hay; `anotar_en_caja(turno_visto, líneas)`, que traba el turno y decide el candado una sola vez; `hubo_turno_en_la_jornada(sede, fecha)` y `hay_turno_abierto(sede)`, para la futura baja de un local. Toman el negocio de `tenant_actual`. La aplicación no ejecuta `anotar_en_caja`: cada puerta que cobra o paga recibe ese permiso, como con `marcar_medio_usado` | La misma migración | RF-CAJ-02, RF-CAJ-03, RF-CAJ-05 |
| O | Seis permisos como filas: abrir y anotar, cerrar la de otra persona, ver las anteriores, ver lo que debe haber, ver y marcar las diferencias, y cambiar las reglas | Una migración común, aparte de la de la caja | RF-NEG-05 |
| P | Los contratos y las rutas bajo `/api/tesoreria/caja` y `/api/reglas`. El importe viaja como texto | `modulos/tesoreria/`, `modulos/identidad/servidor/` | RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-07, RF-REG-01 |
| Q | Los textos de la caja, de usted. «Lo que debe haber» o «lo esperado»: se elige uno con la skill `textos` | `paquetes/textos/` | RNF-USA-01 |
| R | Las páginas de tesorería y configuración en `arquitectura/modulos/`, y la fila de tesorería en 05 | `arquitectura/` | RF-CON-01 |

Entrega 2:

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| S | La caja de hoy: abrirla, su cuenta, anotar, anular, contar y cerrar, con lo escrito a salvo sin internet | `aplicaciones/web` | RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RNF-USA-01 |
| T | Las cajas anteriores en una tabla, su ficha y las diferencias por ver en el inicio de la dueña | `aplicaciones/web` | RF-CAJ-04, RF-CAJ-05 |
| U | Ajustes, reglas de la tienda: llevar la caja, la tolerancia, quién ve lo que debe haber y los motivos | `aplicaciones/web` | RF-CAJ-07, RF-REG-01 |

## Decisiones

**D1. Lo que debe haber se guarda.** DN, 12-dic-2026.
- Se decidió: un saldo por turno y medio, que la misma transacción del
  movimiento cambia, como pide la pregunta 3 de 02. Una salida cambia el saldo
  solo si alcanza (`update … where` el saldo menos la salida no baja de cero):
  si no alcanza, no cambia ninguna fila y se rechaza. Así dos salidas a la vez
  no sacan más de lo que hay. El saldo se reconstruye sumando el libro, y la
  prueba nocturna los compara (RNF-INT-05).
- Se descartó: sumar los movimientos cada vez, que recomendaba el arquitecto
  para que dos cobros no esperen la misma fila. DN prefirió seguir 02.
- Se rompe si: muchos cobros a la vez en un turno hacen fila en el mismo saldo.
  En una tienda de dos o tres personas son milésimas de segundo; si una sede
  grande lo siente, el saldo se reparte en varias filas que se suman.

**D2. El orden y la forma de los candados.**
- Se decidió: siempre el mismo orden: `op_id`, el documento de origen, la
  traba de configuración (consultiva, compartida al abrir), el turno y el
  saldo. Un cobro toma `for share` sobre el turno. Abrir, sacar, anular,
  cerrar y llevar la caja toman `for no key update`. Nunca `for update` sobre
  la caja ni el turno: choca con las claves foráneas y da bloqueos mutuos.
  `caja_para_cobrar` no traba nada, y `anotar_en_caja` recibe todas sus líneas
  juntas.
- Se descartó: pasar de un candado compartido a uno exclusivo en la misma
  operación. El revisor de concurrencia lo reprodujo: dos pagos con dinero de
  la caja terminan en un bloqueo mutuo.
- Se rompe si: entran cobros sin parar mientras alguien cierra. El cierre lleva
  su `lock_timeout` y la pantalla lo reintenta; tiene su prueba C.

**D3. Cada quien dice qué vio.**
- Se decidió: el cierre manda la versión de cada saldo que vio; si cambió,
  responde CV057 y la pantalla pide la cuenta nueva. `abrir_turno` manda el
  último cierre que vio, o que no vio ninguno, y responde lo mismo si otro abrió
  y cerró antes. Cada puerta que anota manda el turno que vio, nunca «la caja
  abierta de la sede»: lo escrito para un turno no cae en otro.
- Se descartó: confiar en el orden de llegada.
- Se rompe si: alguien borra un movimiento. La base no lo deja.

**D4. Una tarjeta colgada impide apagar la caja abierta.** DN, 12-dic-2026.
- Se decidió: al abrir un turno, tesorería cuelga una fila en
  `configuracion.traba` que traba la regla de llevar la caja y el módulo de
  tesorería, y la retira al cerrarlo, en la misma transacción. `anotar_regla` y
  `encender_modulo` se niegan mientras haya una, por cualquier camino, y dicen
  quién abrió la caja. Tesorería ya usa configuración, así que no hay círculo
  (05). Qué puerta cambia cada regla es un dato del catálogo, no una clave
  escrita en el código. Sirve después para el conteo de stock.
- Se descartó: revisarlo en la puerta de tesorería y en el servidor. Los
  revisores probaron dos caminos para saltárselo, y una carrera en que la caja
  queda abierta estando apagada.
- Se rompe si: otra función con algo abierto no cuelga su tarjeta.

**D5. Lo oculto tampoco se lee directo.** DN, 12-dic-2026.
- Se decidió: `movimiento_de_caja`, `conteo`, `saldo_de_turno`,
  `aviso_de_diferencia`, `nota` y `operacion` salen solo por sus puertas, que
  aplican el alcance, y solo las puertas de tesorería los escriben. Hoy la
  aplicación lee todo libro (BD-05), y la lista `CUSTODIA_SIN_LECTURA` de
  `paquetes/base/verificador.ts` solo admite custodias: pasa a admitir libros y
  saldos.
- Los otros sumandos también: `pago` y `anulacion_de_pago` de Gastos, las
  líneas del asiento de contabilidad y, cuando exista, el cobro de Vender. Gastos
  ya lee por sus puertas, así que no cambia lo que hace.
- Ningún error lleva un monto: ni su clave, ni su detalle, ni el registro. La
  repetición de un `op_id` vale solo para quien hizo la operación; otra persona
  recibe CV051 sin que se compare nada. La huella va firmada con el secreto,
  como `identidad.huella`, y ninguna lectura devuelve el `op_id`.
- Ocultar vale con internet, que es lo único que hay: abrir, anotar y cerrar lo
  piden. Cuando llegue cerrar sin internet (RNF-DIS-01), se vuelve a decidir si
  se puede ocultar, porque el total tendría que estar en el teléfono.
- Quien prueba salidas hasta que una pase puede deducir la cifra. No se guardan
  esos intentos: DN prefiere que quien vende vea lo que vendió y lo que hay, que
  es lo de fábrica, y ocultar queda como opción de la dueña.
- Se descartó: confiar solo en las rutas. Ya pasó con los correos invitados
  (revisión de Talento R6).

**D6. El dinero que pasa de un turno a otro no es nuevo.**
- Se decidió: lo que se dejó al cerrar no es un movimiento. El saldo del turno
  nuevo nace con lo que se dejó, y dice de qué conteo viene: así no hace falta
  un asiento (RF-CON-01). La primera apertura, y la primera después de volver a
  prender la caja, entran como aporte con su asiento. La diferencia al abrir o
  al cerrar, y lo guardado, son movimientos con el suyo. Un cobro o un pago usa
  el asiento de su documento, nunca un segundo asiento.
- Cada motivo lleva por dentro su concepto contable, que es un dato; el de los
  motivos que agrega la dueña viene de la semilla del país. Las cuentas las
  confirma el contador en la constancia de T6 de Gastos.
- Se descartó: un asiento por cada fondo, que sumaría el mismo dinero cada día,
  o un fondo sin asiento la primera vez, que dejaría la cuenta Caja distinta de
  la caja.
- Se rompe si: se cargan cuentas sin la constancia del contador.

**D7. El sello no cambia.** 02 pide decidirlo antes de la primera tabla de la
caja.
- Se decidió: cada movimiento dice su caja y su turno en sus propias columnas,
  y quién lo hizo lo pone el sello, como hoy. El aparato se suma cuando existan
  los aparatos.
- Se descartó: sumar la caja al sello de todas las tablas, que casi ninguna usa.
- Se rompe si: hace falta saber desde qué aparato se hizo algo antes de que
  existan.

**D8. La caja es el punto de venta, y llevarla es abrir turnos.** Son los dos
nombres que pide `../../propuestas/la-app-del-telefono.md`. La tabla `caja`
existe siempre, aunque el negocio no la lleve. Entran al glosario.

**D9. Sin bandeja de salida todavía.**
- Se decidió: el turno guarda lo que pedirán los eventos de «La semana del
  negocio». La bandeja nace con quien primero la escuche, y lee los turnos de
  antes por las puertas.
- Se descartó: construirla ahora, sin nadie que la lea.
- Se rompe si: la semana necesita el aviso antes de que exista la bandeja.

**D10. El nombre de un motivo se guarda aparte.**
- Se decidió: el movimiento guarda el id de su motivo y la versión de su
  nombre. Cada nombre que tuvo un motivo vive en `nombre_de_motivo`, una
  custodia `[personal]` que se puede vaciar: la dueña puede llamar a un motivo
  «Préstamo a Juan». El asiento nunca copia la nota ni ese nombre.
- Se descartó: copiar el nombre en el libro. Un libro no se vacía sin una
  migración por persona (BD-10).
- Se rompe si: un reporte lee el nombre de hoy en vez de la versión.

**D11. Los ids los crea el cliente** (UUIDv7), con su `op_id`, y cada hecho
guarda la hora del aparato y la de llegada. Sin eso, la sincronización obligaría
a cambiar un libro, que no se corrige hacia atrás. Las claves foráneas a esos
ids llevan `tenant_id`, y la puerta revisa el `op_id`, el motivo y el detalle
antes del saldo.

**D12. La base cuida los estados, no solo el programa.**
- Un turno nace abierto, su `estado` es siempre `activo`, y está cerrado si y
  solo si tiene quién y cuándo cerró. Abierto, su caja, su jornada y su zona no
  cambian; cerrado, no cambia nada. Un índice único deja un solo turno abierto
  por caja, y abrirlo exige caja y sede activas.
- Al anexar un movimiento o un conteo, un disparador traba el turno
  (`for share`) y exige que esté abierto, aunque una puerta futura olvide el
  candado. El movimiento exige un medio que cae en la caja y un motivo activo,
  del mismo sentido; «Otro» pide su nota.
- Una anulación: una sola por movimiento (único por `revierte_a`), del mismo
  turno abierto, del mismo medio y por el importe contrario. No anula otra
  anulación, ni un movimiento que viene de un documento (se anula el pago o la
  venta), ni una diferencia o lo guardado.
- Un conteo: diferencia igual a lo contado menos lo que debía haber; lo que se
  deja entre cero y lo contado; lo guardado, el resto; nada se deja en un medio
  sin vuelto; y si la diferencia pasa de la tolerancia, lleva su nota y su
  aviso. Un solo conteo de cierre por turno y medio. Al cerrar, un disparador
  diferido exige uno por cada medio con saldo, y que el saldo final sea lo que
  se deja.
- Un aviso solo pasa de por ver a visto.

**D13. La caja de una sede nace en el ERP, no con la sede.** Cambio del
22-dic-2026: antes, identidad sumaba `alAgregarLocal` y la caja nacía en la misma
transacción que la sede. Con dos bases, esa transacción no existe.
- Se decidió: `sembrar_cajas()` crea la caja de toda sede activa del negocio que
  no tenga una, y se puede repetir. Corre al entrar al negocio, como los medios.
  Cuando exista la ficha, la llama también el servidor que la recibe, en la misma
  transacción en que se escribe la sede nueva en el ERP: así la sede y su caja
  llegan juntas. La llama el servidor y no la puerta de la ficha, que es de
  identidad: tesorería ya usa a identidad, y sería un círculo (05). Por eso
  `sembrar_cajas()` pide un negocio abierto y no una membresía. Qué autor queda en la
  fila cuando no hay nadie adentro lo dice el paso 12, con la ficha. Hasta entonces, una
  sede agregada recibe la suya la próxima vez que alguien entra al negocio. Si alguien llega antes, `caja_para_cobrar`
  responde que no hay caja (parte N).
- Se descartó: que el registro escriba la caja en la base del ERP al crear la
  sede. Talento no puede tener ninguna llave del ERP, y con el ERP caído no se
  podría agregar una sede. También sembrarla al abrir el primer turno: dos
  aperturas a la vez en una sede nueva competirían por crearla, y la sede podría
  verse sin caja en las listas.
- Se rompe si: `sembrar_cajas()` deja de poder repetirse, o si dos entradas a la
  vez crean dos cajas para una sede. Lo impide que la sede tenga una sola caja, en
  la base y no en el programa, y lo prueba T9.

## Pruebas

Niveles: D, reglas puras; B, base; R, ruta; C, carrera con PostgreSQL real; P,
pantalla (entrega 2). Cada prueba nombra su código. Los casos de una venta o de
un gasto van con un cobro y un pago de prueba.

| Código | Casos | Nivel |
|---|---|---|
| RF-CAJ-02 | El fondo y el responsable; no hay dos turnos; propone lo que se dejó; la primera vez, vacío, y también al prenderla de nuevo; con S/ 80 en vez de S/ 100 pide explicar y avisa; si otro abrió y cerró mientras tanto, CV057; sin caja, nada la pide | D, B, R, C, P |
| RF-CAJ-03 | La salida de S/ 15 con su motivo; sin motivo no; S/ 150 con S/ 120 no se guarda; con S/ 120, dos salidas de S/ 80 a la vez dejan una; la salida se compara con su medio; anular deja los dos registros; no se anula dos veces, ni una anulación, ni un cobro; una entrada ya gastada no se anula; un motivo apagado sigue en lo anotado y no se usa más | D, B, R, C, P |
| RF-CAJ-04 | S/ 539.70 cierra sin explicar; S/ 520 pide explicación y avisa; el cajero ve lo que debe haber; oculto, no lo recibe en ninguna respuesta ni error; se cuenta de nuevo y la dueña y el encargado ven todos los conteos; deja S/ 100 y guarda S/ 34.70; no deja más de lo contado; un cobro mientras se cierra da CV057; a un turno cerrado no entra nada; no se reabre | D, B, R, C, P |
| RF-CAJ-05 | Dos ayudantes, una sola caja; ninguna ruta agrega otra; una sede nueva tiene su caja la próxima vez que se entra; un cobro que llega con la caja ya cerrada pide abrir la siguiente; sin cerrar, el día sale incompleto | B, R, P |
| RF-CAJ-07 | Apagada de fábrica; con la tarjeta colgada no se apaga, tampoco si se abre a la vez; apagada, un gasto en efectivo no toca ninguna caja; prenderla a media jornada no toca lo de antes; solo la dueña | B, R, C, P |
| RF-REG-03 | Con una caja abierta, tesorería no se apaga, por ningún camino, y dice quién la abrió | B, R, C |
| RF-REG-01, RNF-CFG-01 y RNF-CFG-02 | Una regla nueva entra como fila; un día a cada lado de un cambio; la tolerancia es un importe con su moneda; otro país trae los suyos | B |
| RF-NEG-03 | La primera sede tiene su caja al entrar al negocio; una agregada después, la recibe al volver a entrar; entrar dos veces a la vez no crea dos; un negocio de Talento no tiene caja en el registro | B, R, C |
| RF-NEG-05 | Cada fila de la tabla, por rol y por sede; fuera de su alcance, 404 | B, R, P |
| RF-CON-01 y RNF-INT-01 | Cada movimiento con su asiento, o nada; lo que pasa de un turno a otro no lleva asiento; cada día cuadra | B |
| RNF-INT-05 | El saldo es igual al fondo que trajo más la suma de sus movimientos | B |
| RNF-DIS-02 | La misma operación dos veces, seguidas y a la vez; el `op_id` de otra persona no responde nada | B, C |
| RNF-PRI-01 | Ningún libro de la caja tiene una columna personal; vaciar una nota o un nombre de motivo no toca cifras; una nota de una sede no sale en otra; la aplicación no lee directo ninguna tabla de D5 | B |
| RNF-USA-01 | Cada rechazo dice qué pasó y qué hacer | R, P |

## Riesgos

- **Dos personas a la vez.** Abrir, sacar, anular, cerrar, cobrar mientras se
  cierra y apagar mientras se abre: cada par tiene su carrera, y tres se
  reprodujeron en la revisión (D2, D4).
- **Sin internet o con la base caída.** No se guarda a medias. Lo escrito queda
  en la pantalla con su `op_id`.
- **Una persona sin ayuda.** Abrir pide un monto y cerrar pide dos.
- **Cien mil negocios, otro país y un millón de filas.** Los índices empiezan por
  `tenant_id`: uno por cada clave foránea, el saldo por turno y medio, los
  turnos por sede y jornada y por quien abrió, y los avisos por ver. Las listas
  van por cursor, y los motivos, las reglas y las cuentas son semillas de cada
  país.

## Qué no cambia

- Los medios de cobro y sus puertas.
- Agregar una sede: la ruta y la puerta de identidad quedan como hoy (D13).
- Lo que hacen Gastos y compras. Su plan solo cambia en que sus libros salen por
  puertas (D5), como ya los lee. La casilla «Lo pagué con dinero de la caja»
  llega cuando existan los dos.
- Talento, `sistema/`, el portero y el sello.

## Fuera de alcance

- El cupo de cajas a la vez de cada plan (RF-PLA-02): llega con los planes
  pagados.
- Abrir, anotar y cerrar sin internet (RNF-DIS-01), y con eso si se puede
  ocultar lo que debe haber en el teléfono (D5).

## Reglas que cambian

Las aprueba un administrador, a la vista:

1. Los requerimientos (RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-REG-01, RF-REG-03 y
   RF-NEG-05) y `../../bases/07-primer-alcance.md`, con su nota del
   12-dic-2026. Van en esta solicitud.
2. `../../bases/02-base-de-datos.md`, con el código: nace la clase de los saldos
   (su fila en «Lo que todavía no existe», D1); la lista de lo que sale solo por
   una puerta admite libros y saldos (BD-05, D5); se decide el sello y la tabla
   de cajas (su fila, D7); y el `op_id` existe en las tablas de la caja (su
   fila, D11).
3. `../../bases/05-modulos.md`, con el código: tesorería usa configuración (las
   reglas y la traba) y contabilidad (el asiento).
4. El plan de Gastos y compras, con el código: `pago`, `anulacion_de_pago` y las
   líneas del asiento salen solo por puertas (D5).
5. `../../brujula/22-glosario.md`: punto de venta y llevar la caja (D8).

## Skills y revisores

- Skills: `base-de-datos`, `personalizacion`, `dinero-y-leyes`, `ruta-de-api`,
  `sin-conexion`, `textos` y `modulo`; en la entrega 2, `pantalla`,
  `sistema-de-diseno` y `design-taste-frontend`.
- El 12-dic-2026 revisaron este plan el `arquitecto`, `revisor-de-base`,
  `revisor-concurrencia`, `revisor-estados-imposibles`, `revisor-privacidad` y
  `revisor-reglas-del-proyecto`. Lo que encontraron está en D1 a D12, en las
  tablas y en las pruebas.
- Pide `/revision-adversaria` al cerrar cada entrega: toca dinero, permisos,
  tablas y migraciones.
