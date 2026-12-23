# Entró y salió: el plan

Autor: FA
Fecha: 2026-12-12
Aprobó: FA, 2026-12-20

Lo escribió la sesión con el subagente `arquitecto`, que leyó la
especificación, sus requerimientos, los planes vecinos y el código de hoy. FA
decidió el 12-dic-2026 las cuatro preguntas de estructura (D1, D9, D10 y D12).
Tres revisores independientes intentaron romper el plan y las tareas, y un
verificador confirmó 41 de 43 hallazgos; de ahí salen D16 a D19 y los
cambios de A a J, D6, D9, D11, D14 y D15.
Quien aprueba el plan aprueba también las demás decisiones de abajo.

## Antes de empezar

- **La venta no existe todavía.** Ninguna especificación ni ningún plan
  construye RF-VEN-01, 05, 07, 08 u 11, y `modulos/` tiene solo `constancia`,
  `empleo`, `identidad` y `tesoreria`. Este plan hace nacer el módulo `ventas`
  en su forma más simple, la venta por monto (D1). Vender con prendas le suma
  después sus líneas, sin otra tabla de venta.
- **Lo que usa y todavía no existe**, con su plan ya aprobado:
  - de «Gastos y compras» (`../2026-12-11-gastos-y-compras/tareas.md`, 3 de 35
    tareas hechas): la contabilidad básica (T3 a T6, con la constancia del
    contador asesor), `terceros` (T7), `tesoreria.pago` y `tesoreria.nota`
    (T12);
  - de «Abrir y cerrar la caja» (`../2026-12-12-abrir-y-cerrar-la-caja/tareas.md`,
    0 de 40): el libro de reglas (B), el turno (E), la clase de los saldos (G),
    los motivos (I) y `anotar_en_caja` (N).
  Quien llegue primero a una pieza la hace con el plan de su función y marca
  su tarea. Este plan no las vuelve a planear.
- **Tres correcciones a esos planes van antes de su código, cada una en su
  propia solicitud y con su autor** (D12):
  1. Caja, parte I: los motivos suman su clase, y los de la plata del dueño y
     «Sin clasificar» no entran por `anotar_entrada` ni `anotar_salida` (D4).
  2. Gastos, T12: `tesoreria.pago` suma el tipo «sin clasificar» (D5).
  3. Gastos, T7: un cliente no es único por su nombre (D10).
  Este plan no se une a `main` hasta que esas tres estén unidas.
- **La ola 1 está pendiente.** Los requerimientos nuevos son de la ola 1, que
  no se abre sin sus habilitadores (`../../bases/07-primer-alcance.md`). El
  código de las entregas 1 y 2 espera a que se abra, o a HAB-09, el habilitador
  que desde el 20-dic-2026 adelanta su primer corte web (solo la parte
  recortada, sin fiado, plata del dueño ni lo sin clasificar;
  `../../propuestas/primer-corte-web-de-la-ola-1.md`), como se hizo con la caja
  (HAB-08).
- **El contador asesor confirma los asientos** (D13). Sin su constancia, las
  tareas de los asientos no se cierran.

## En qué base vive

En `coddvisor-gestion`, la base del ERP, como respondió la propuesta que separó
las bases (`../../propuestas/bases-por-producto.md`, «El primer corte web y sus
pilotos»). Las cuentas, los negocios y los accesos viven en la otra, la pública
`coddvisor-talento-comunidad`, que es el registro. (Cambio del 22-dic-2026, paso
8: antes este plan no decía en qué base vivían sus tablas.)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| Las tablas y las puertas de `ventas`, `tesoreria`, `terceros` y `contabilidad` (B a I, O y P) | La del ERP | `migraciones-gestion/` |
| `configuracion.opcion_para_anotar` y su puerta (L) | La del ERP | `migraciones-gestion/`. La tabla ya tiene su dueño en `paquetes/base/destinos.ts`; su lectura se suma ahí en `FUNCIONES` y a la regla 6 de BD-15. `configuracion` no puede usar a identidad (05): entrega la lista entera, y la puerta `opciones_para_anotar`, que la filtra por los permisos de quien la pide, es de `identidad`, sumada ahí como del ERP |
| `nucleo.rol_de_puertas` con el rol de ventas (A) | La del ERP. Cada base tiene la suya (BD-14) | `migraciones-gestion/`, nunca una común. `coddvisor_puertas_ventas` se suma a `ROLES` de `destinos.ts`, como rol del ERP, y a la regla 6 de BD-15 |
| Un esquema `reportes`, si las lecturas de P lo necesitan | La del ERP | `migraciones-gestion/`, con su dueño en `DESTINOS`, su rol de puertas en `ROLES` y los dos en la regla 6 de BD-15, en la misma solicitud |
| Las cuatro filas de permisos y la columna `regla_clave` (J) | Las dos: el registro las lee para dar accesos | `migraciones-comun/` |
| `identidad.tiene_permiso`, `tiene_permiso_en_todo` y `mis_permisos` (J), que son las que leen `permiso_de_rol` | Las dos, con el mismo texto | `migraciones-comun/` |
| Lo que la aplicación deja de leer directo (D18) | La del ERP lo de `ventas` y lo nuevo de `tesoreria`; las dos, si es una de las 9 tablas | `migraciones-gestion/`, y `migraciones-comun/` para una de las 9 |
| `identidad.regla_prendida`, la pieza que lee la regla (D7) | Cada base tiene la suya | Una versión en `migraciones-talento-comunidad/` y otra en `migraciones-gestion/` |
| Las reglas, las opciones, los motivos, las cuentas y los asientos del Perú (K, L y M) | La del ERP | Semilla: `paquetes/paises/pe/semillas-de-gestion.ts`, nunca `sembrarPeru` |
| La fila `inicio` del menú (S) | La del ERP, junto con el catálogo del menú | `migraciones-gestion/`, donde nace ese catálogo con la T5 de «La web arranca» |

**Ninguna operación cruza las dos bases.** La venta, su cobro, lo fiado, la caja,
la clienta y el asiento viven todos en la del ERP: D6 sigue igual, cada puerta en
una sola transacción.

**Qué espera.** Las tareas que crean tablas esperaban a que una migración pudiera
decir su base (paso 7), y eso ya está hecho. Ninguna espera a la ficha para
construirse: todo se prueba con la base de pruebas del ERP, también las rutas (las pruebas
del servidor del sistema corren ahí desde la solicitud 690, del 23-dic-2026). Llegar a una base real
espera al paso 11, y el primer piloto, a la ficha (pasos 12 y 13).

## Lo que se construye

Cuatro entregas. La 1 y la 2 se construyen con lo que dejen listo Gastos y la
Caja. La 3 espera a la sincronización y a la app. La 4 espera a Productos y a
Vender con prendas.

### Entrega 1: la base, las puertas y las rutas

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | La página nueva `arquitectura/modulos/ventas.md`, escrita pensando ya en las líneas de producto, y la página nueva `reportes.md` (D2). Al día: `tesoreria.md`, `terceros.md`, `contabilidad.md` y `configuracion.md`. En `05-modulos.md`: `ventas` usa `nucleo`, `configuracion`, `identidad`, `terceros`, `tesoreria` y `contabilidad`; nace la fila de `reportes`. `nucleo.rol_de_puertas` se reemplaza (`-- reemplaza:`) para que el rol de puertas de ventas ejecute `contabilidad.contabilizar`, `terceros.anotar_cliente` y `tesoreria.registrar_cobros` Además, la migración `-- reemplaza:` de `nucleo.rol_de_puertas`, con su prueba: el rol de ventas ejecuta esas tres puertas y la aplicación no. | `arquitectura/`, migración del ERP | RF-VEN-13, RF-CAJ-11 |
| B | `ventas.venta` (libro): id UUIDv7 que crea el cliente, sede, fecha de la venta, `forma` (`check forma in ('por_monto', 'total_del_dia')`; Vender suma `con_productos` con `-- reemplaza:`), importe con su moneda y sus decimales (BD-07), hora del aparato, hora de llegada, el turno si cayó en uno, y `vendido_visto` (solo en un total que dice que incluye las sueltas, `check`). `unique (tenant_id, id, forma)` para las claves compuestas. La nota va aparte, en `ventas.nota` (custodia, `[personal]`, con su largo máximo como dato) Un disparador diferido exige que la venta cuadre: su importe es lo cobrado menos el vuelto más lo fiado, leídos por las puertas públicas de `tesoreria` y de `ventas`, y que tenga su asiento (D16). | migración de ventas, `modulos/ventas/` | RF-VEN-01, RF-VEN-13 |
| C | `ventas.anulacion_de_venta` (libro, una por venta, `unique`). Un disparador rechaza anular una venta fiada con pagos aplicados vigentes (D8) Anular una venta anula en la misma transacción su cobro, su cuenta por cobrar y, con el turno abierto, su movimiento de caja; con el turno cerrado, la corrección entra al turno siguiente (D17). | la misma | RF-VEN-08, RF-VEN-13, RNF-INT-01 |
| D | `ventas.cuenta_por_cobrar` (libro): `origen` (`venta` o `antes`), clave compuesta `(tenant_id, venta_id, forma)` hacia la venta con `check (forma <> 'total_del_dia')` (un total del día nunca se fía; una venta con prendas sí), el tercero, el importe, el «desde» y la promesa de pago, opcionales, y `check (num_nonnulls(venta_id) = (origen = 'venta')::int)`. `ventas.anulacion_de_cuenta` (libro) y `ventas.saldo_de_cuenta` (clase saldo, la que hace nacer la caja), con `check (pendiente >= 0 and pendiente <= importe)` La puerta `terceros.anotar_cliente`, con el cliente que no es único por su nombre y su nota para distinguirlo (D10), va en la migración de `terceros`. | la misma | RF-VEN-07, RF-VEN-13, RF-VEN-14, RF-DAT-01 |
| E | `ventas.pago_de_saldo` (libro): quién pagó, lo recibido, lo aplicado y el sobrante; el vuelto vive solo en su cobro. `ventas.aplicacion_de_pago` (libro, importe mayor que cero), con el tercero en dos claves compuestas, hacia el pago y hacia la cuenta, y un disparador diferido que exige que lo aplicado más el vuelto más el sobrante sumen lo recibido, que un sobrante mayor que cero tenga su caso, y que no se aplique a una cuenta anulada. `ventas.caso_por_resolver` (libro, con su tipo de una lista cerrada: `pago_sobrante` o `total_que_puede_repetir`) y `ventas.caso_resuelto` (libro) `caso_resuelto` lleva `unique` por caso, y `caso_por_resolver`, `unique` por su origen. La puerta `ventas.resolver_caso` (autor, motivo y `op_id`) es la única que resuelve (D19). | la misma | RF-CAJ-11, RF-VEN-11, RF-VEN-14 |
| F | `tesoreria.cobro` (libro): el documento de origen (tipo e id), el medio con su foto (como `tesoreria.operacion`), el importe, el vuelto y el turno. Un `check` permite vuelto solo si la foto del medio dice que lo da. Puerta `tesoreria.registrar_cobros(documento, líneas, turno_visto)`, que solo ejecuta el rol de ventas; llama a `marcar_medio_usado` y, con turno, a `anotar_en_caja` Que la foto diga la verdad sobre el vuelto lo cuida un disparador, que la compara con el medio al guardar (D20). `tesoreria.anulacion_de_cobro` (libro, una por cobro). | migración de tesorería | RF-VEN-05, RF-VEN-13, RF-CAJ-11, RNF-INT-01 |
| G | `tesoreria.plata_del_dueno` (libro): `sentido` (`pone` o `saca`), el motivo con clave compuesta `(tenant_id, motivo_id, clase)` y un `check` que ata el sentido a la clase, la versión del nombre del motivo (D10 de la caja), el medio con su foto, la fecha y el turno. `tesoreria.anulacion_de_plata_del_dueno` (libro, una por documento) | la misma | RF-CAJ-12 |
| H | Lo sin clasificar: `tesoreria.pago` con el tipo `sin_clasificar` (corrección 2), `check ((tipo = 'sin_clasificar') = (categoria_id is null))`. `tesoreria.clasificacion_de_pago` (libro): clave compuesta al pago con `check (tipo = 'sin_clasificar')`, `numero`, `unique (tenant_id, pago_id, numero)`, el destino (`gasto`, `compra` o `casa`) con su categoría o su motivo y un `check` de esa combinación. `tesoreria.anulacion_de_clasificacion` (libro, una por clasificación). Un disparador exige que la número n > 1 tenga anulada la n − 1, y que solo se anule la última (D5) Un disparador rechaza clasificar un pago anulado y anular un pago con una clasificación vigente: primero se anula la clasificación. Las dos puertas traban la fila del pago. La categoría y el motivo del destino van con clave compuesta con su tipo y su clase, como en la fila G. | la misma | RF-CAJ-13 |
| I | Los motivos con su clase (corrección 1): `pone_dueno`, `saca_dueno`, `sin_clasificar` u `otra`, con `check (clase = 'otra' or siempre_esta)` El movimiento de caja lleva la clase de su motivo con clave compuesta, y un `check` exige un documento de origen cuando la clase es de la plata del dueño o sin clasificar. | migración de la caja | RF-CAJ-03, RF-CAJ-12, RF-CAJ-13 |
| J | Los permisos como filas: `ventas.vender`, `ventas.vender_por_monto`, `ventas.ver_lo_que_le_deben` (también anota el saldo de antes) y `tesoreria.anotar_plata_del_dueno`. `identidad.permiso_de_rol` suma `regla_clave`, que puede ser nula: la fila vale solo si esa regla del negocio está prendida. `identidad.tiene_permiso`, `tiene_permiso_en_todo` e `identidad.mis_permisos()` se reemplazan para leerla, por medio de `identidad.regla_prendida` (D7). Los libros y los saldos de `ventas`, el cobro y la plata del dueño entran en la lista de lo que sale solo por puertas, la que amplía la D5 de la caja: la aplicación no los lee directo (D18). | migración común, y una de cada base para `regla_prendida` | RF-NEG-05, RF-REG-01, RNF-INT-01 |
| K | Las reglas, en el libro de reglas de la caja: `tesoreria.encargado_anota_plata_del_dueno` (no), `ventas.vendedor_vende_por_monto` (sí), `ventas.dias_para_anotar_despues` (7, sin puerta para el negocio: la cambia Coddvisor) y `ventas.largo_de_la_nota` | `paquetes/paises/pe/semillas-de-gestion.ts` | RF-REG-01, RNF-CFG-01 |
| L | `configuracion.opcion_para_anotar` (catálogo): país, sentido (`entro` o `salio`), un código de una lista cerrada que entiende el programa, su orden, si nace elegida, el permiso que pide (texto que valida una prueba, sin clave foránea entre módulos) y desde cuándo rige. Su lectura entrega la lista entera; la puerta `identidad.opciones_para_anotar()` la filtra por permiso, porque configuración no puede usar a identidad | migración de configuración, semillas | RF-CAJ-11, RNF-CFG-01 |
| M | Las semillas del Perú: las opciones y su orden; los motivos con su clase; «Sin clasificar»; las cuentas y las reglas de asiento de la venta, del pago de lo fiado, del saldo de antes, del aporte, del retiro, de lo sin clasificar y de la clasificación, todas por confirmar con el contador (D13) | `paquetes/paises/pe/semillas-de-gestion.ts` | RNF-CFG-01 |
| N | Las reglas puras, que corren igual en el servidor y en el teléfono. En `ventas/dominio`: `revisarVentaPorMonto`, `diferenciaDelTotal`, `aplicarPagoDelMasAntiguo`, `vuelto` y `fechaPermitida` (los 7 días y la marca de anotado después). En `reportes/dominio`: `resumenDelDia` y `cifraDelMes`, con su marca de incompleta | `modulos/ventas/dominio/`, `modulos/reportes/dominio/` | RF-VEN-13, RF-VEN-14, RF-CAJ-11, RF-REP-06, RF-REP-07, RF-REP-09 |
| O | Las puertas que escriben, cada una en una sola transacción y con `op_id` (D6) | migraciones | RNF-INT-01, RNF-DIS-02 |
| P | Las lecturas: `resumen_del_dia(sede, fecha)`, `mes(mes)`, `lo_que_le_deben` (por cursor), `buscar_quien_debe(empieza)` (los nombres, sin saldo), `ventas` (el historial, por cursor), `por_clasificar`, `por_resolver` (que suma los saldos con la fecha de pago vencida, calculados al leer) y `vendido_sin_producto(desde, hasta)` | migraciones | RF-REP-06, RF-REP-07, RF-REP-09, RF-VEN-11, RF-NEG-05 |
| Q | Los contratos (Zod, el importe como texto) y las rutas (Hono): `/api/ventas/por-monto`, `/api/ventas/{id}/anulacion`, `/api/ventas/pagos-de-saldo`, `/api/ventas/saldos-de-antes`, `/api/tesoreria/plata-del-dueno`, `/api/tesoreria/pagos` (con el tipo sin clasificar), `/api/tesoreria/pagos/{id}/clasificacion` y su `/anulacion`, `/api/ventas/pagos-de-saldo/{id}/anulacion`, `/api/ventas/saldos-de-antes/{id}/anulacion`, `/api/tesoreria/plata-del-dueno/{id}/anulacion`, `/api/ventas/casos/{id}/resolucion`, `/api/anotar/opciones`, `/api/reportes/dia` y `/api/reportes/mes`. Los errores son problem+json con su clave de texto, y ninguno lleva un monto | `modulos/*/contratos`, `modulos/*/servidor` | RNF-DIS-02, RNF-USA-01 |
| R | Los textos de `ventas` y `reportes`, y los que suma `tesoreria`, de usted. Una prueba revisa que no digan «ingreso», «egreso», «utilidad», «nivel», «racha» ni «puntos», y que «ganó» solo salga en la rama con costo | `paquetes/textos/` | RNF-USA-01 |

### Entrega 2: las pantallas en la web

Con conexión, y con un borrador que guarda su `op_id`, como Gastos.

| # | Qué | Patrón | Cumple |
|---|---|---|---|
| S | La pantalla de quien vende, en su versión mínima: lo cobrado hoy, «Entró» (el único ámbar) y «Salió», y la tarjeta de lo que le deben para quien puede verla. Trae la fila `inicio` del catálogo del menú de «La web arranca», sembrada por una migración de esta función: sin módulo, `permisos` `{ventas.vender, ventas.vender_por_monto}` (alguno de), `orden` 10, la primera; ícono `inicio`; no es del pie; `esta_en_la_barra` sí; su `clave_de_texto` en `menu.json`, nombrada en `menu: [...]` del `registro.ts` de `identidad` (las filas sin módulo van ahí); la ruta declara `pantalla: "inicio"` | panel | RF-CAJ-06, RNF-REN-01, RNF-POR-03 |
| T | La hoja de anotar: la opción ya elegida, el monto, el medio con el primero ya elegido, «Me debe», la nota, el día (hasta 7 atrás), el reparto entre medios y la pregunta de si el total incluye las sueltas | documento | RF-CAJ-11, RF-VEN-05, RF-VEN-07, RF-VEN-13, RF-VEN-14, RF-CAJ-12, RF-CAJ-13 |
| U | El resumen del día, una idea por línea | ficha | RF-REP-07 |
| V | La tarjeta del mes en su rama sin costo: lo vendido, lo gastado, lo comprado y lo que falta clasificar, con su camino. Nunca dice «ganó» | panel | RF-REP-09 |
| W | Por clasificar (lista) y clasificar (documento); Por resolver (lista mínima, solo lo que nace aquí) La acción de anular una venta, un pago de lo fiado y la plata del dueño, con el texto de D8; y resolver un caso. | lista y documento | RF-CAJ-13, RF-VEN-11 |

Componentes que faltan en el catálogo, además de los que ya planea Gastos
(píldoras, campo de monto, campo de fecha, campo con sugerencias y aviso
flotante): el reparto entre medios, con su vuelto; el buscador de quien debe,
que muestra o no el saldo y ofrece «Otra persona»; la línea de resumen; la
marca de anotado después; y el selector de día acotado. Pasan por
`sistema-de-diseno` antes de dibujarse.

### Entrega 3: sin conexión y en la app

| # | Qué | Cumple |
|---|---|---|
| X | Lo que baja al teléfono y lo que sube (D11), en `aplicaciones/movil` | RF-VEN-13, RF-VEN-14, RF-CAJ-11, RF-CAJ-12, RNF-DIS-02, RNF-POR-03 |

### Entrega 4: con productos

| # | Qué | Cumple |
|---|---|---|
| Y | «Entró» abre la pantalla de vender; el aviso de que la venta por monto no descontó stock; la regla del vendedor en una tienda con stock; «Mercadería» con stock y costo, que abre el formulario de la compra; la ganancia del día incompleta con su monto sin producto, y el mes que dice «ganó» | RF-VEN-01, RF-VEN-13, RF-REP-06, RF-REP-09, RF-CAJ-11, RF-CAJ-13 |

## Decisiones

**D1. La venta nace aquí, en su forma mínima.** (FA, 2026-12-12)
- Se decidió: este plan hace nacer `ventas` con la venta por monto y el total
  del día, su cobro, lo fiado, el saldo de antes, el pago de lo fiado, la
  anulación y un «Por resolver» con lo que nace aquí. La especificación suma
  RF-VEN-05, 07, 08 y 11 a lo que cumple, en su parte por monto. Vender con
  prendas agrega la forma `con_productos` y sus líneas, con clave compuesta y
  `check (forma = 'con_productos')`: la base sigue impidiendo una venta por
  monto con líneas.
- Se descartó: especificar antes «Vender: la venta y su cobro». Son otras
  siete fases antes de los dos botones, para una función que hoy no tiene
  dueño. También se descartó guardar la venta por monto como un cobro suelto
  de tesorería: sería un libro aparte, lo que la especificación prohíbe.
- Se rompe si: Vender se diseña después con otra tabla de venta. Por eso
  `ventas.md` se escribe pensando ya en las líneas.

**D2. El resumen del día y el del mes viven en un módulo `reportes`.**
- Se decidió: `reportes` está arriba de todo. Usa `nucleo`, `configuracion`,
  `identidad`, `ventas`, `tesoreria` y después `catalogo`, y nadie lo usa. Su
  dominio puro calcula el resumen con los hechos, en el servidor y en el
  teléfono sin red, como pide RF-REP-07.
- Se descartó: ponerlo en `tesoreria`, que no puede leer lo fiado de `ventas`
  sin un círculo; y en `constancia`, que mezcla la constancia con los reportes
  y cuyo plan ya lo descartó.
- Se rompe si: `ventas` o `tesoreria` empiezan a pedirle algo a `reportes`.
  La prueba de fronteras lo frena.

**D3. La plata del dueño es un documento de tesorería; la caja es una
consecuencia.**
- Se decidió: un libro `plata_del_dueno`, con un solo asiento. Con la caja
  abierta y en efectivo suma un movimiento de caja que nombra al documento,
  como la caja ya hace con el cobro (su D6). El resumen cuenta la plata del
  dueño por su documento, y no vuelve a contar el movimiento que la nombra.
- Se descartó: un tipo más de `pago`, que solo guarda salidas; y solo un
  movimiento de caja, que sin turno no tendría dónde guardarse.
- Se rompe si: la caja deja anotar «Dinero de la casa» por su propia puerta.
  Por eso D4.

**D4. Un camino por hecho.**
- Se decidió: los motivos de clase dueño o sin clasificar no entran por
  `anotar_entrada` ni por `anotar_salida`. La pantalla de la caja, al
  elegirlos, llama a la puerta del documento (corrección 1).
- Se descartó: dos caminos para el mismo hecho, con un reporte que tendría que
  conocer las dos formas para siempre.
- Se rompe si: alguien construye la parte I de la caja antes de que se una la
  corrección 1. Hoy cuesta editar texto; mañana, una migración sobre un libro.

**D5. «No sé todavía» es un pago de tipo `sin_clasificar`, y clasificarlo es
un libro numerado.**
- Se decidió: la salida reusa `pago`, con su lista, su anulación, su asiento y
  la foto del medio. La clasificación vigente es la última sin anular; dos
  vigentes son imposibles por el `unique (pago, numero)` y el disparador. Si
  dos personas clasifican a la vez, las dos piden el número 1: una gana y la
  otra ve «ya estaba clasificado». El asiento de la clasificación pasa de
  «salidas por clasificar» a la cuenta del destino, con la fecha de la salida.
- Se descartó: separar el concepto de toda salida (salida más clasificación
  también para el gasto común), que rehace el plan de Gastos y escribe dos
  filas por gasto; y que clasificar cree un gasto nuevo sin dinero, un caso
  especial en cada suma que puede contar dos veces.
- Se rompe si: un reporte suma `pago.tipo` sin mirar la clasificación
  vigente. Esa lectura vive en una sola vista de la puerta.

**D6. Las transacciones y el `op_id`.** Los candados siempre en el mismo
orden: `op_id`, documento, turno, `saldo_de_turno`, `saldo_de_cuenta`. El pago
de lo fiado y la anulación de una venta fiada toman el turno antes de trabar las
cuentas, para que un pago y una anulación de la misma clienta no se traben.
La marca de sin conexión la pone solo el canal de la sincronización; la ruta
en línea no la acepta.
- `ventas.registrar_por_monto(op_id, venta, cobros, fiado, turno_visto)`
  guarda juntos la venta, el cliente (`terceros`), los cobros con su caja, la
  cuenta por cobrar con su saldo, el asiento, la nota y la operación.
- `ventas.registrar_pago_de_saldo(op_id, tercero, medio, recibido,
  sin_conexion)` traba las cuentas de esa persona con `for no key update`, en
  orden de fecha e id, aplica de la más antigua a la más nueva con
  `update … where pendiente >= x`, y guarda el cobro, el asiento y la
  operación. Lo que pasa del saldo: en efectivo es vuelto; por otro medio y con
  conexión se rechaza; si llegó con la marca de la sincronización, se guarda
  entero y el resto va a «Por resolver».
- `ventas.registrar_saldo_de_antes(op_id, tercero, importe, pago)` guarda
  juntos el saldo de antes y, si lo hay, su primer pago.
- `tesoreria.anotar_plata_del_dueno`, `registrar_pago` (con el tipo sin
  clasificar), `clasificar` y `anular_clasificacion` (las dos últimas solo con
  conexión), y la anulación de cada documento.
- Se descartó: guardar en pasos separados desde el programa, que con un corte
  deja una venta sin cobro o un cobro sin asiento.
- Se rompe si: la pantalla crea un `op_id` por cada toque y no por cada
  operación. La prueba del doble toque lo cuida.

**D7. Una regla que prende o apaga un permiso es un dato.**
- Se decidió: `permiso_de_rol.regla_clave`. «El encargado anota la plata del
  dueño» y «el vendedor vende solo con el monto» son filas, igual que el
  pendiente «el vendedor ve costo y ganancia» (RF-NEG-05).
- Con dos bases (cambio del 22-dic-2026): los permisos son comunes y las reglas de
  la tienda viven solo en la del ERP, así que las funciones que leen esos permisos
  (`tiene_permiso`, `tiene_permiso_en_todo` y `mis_permisos`; `exigir_permiso` llama a
  las dos primeras y no cambia) no pueden nombrar el libro de reglas. Le preguntan a
  `identidad.regla_prendida(clave)`, una función pequeña que cada base escribe a
  su manera, como `nucleo.rol_de_puertas`. La del ERP lee
  `configuracion.regla_vigente`. La del registro responde siempre que no: ahí no
  hay reglas de tienda, y un permiso condicionado no abre nada. Las dos versiones
  van antes, por su fecha, que la común que las usa, y la del ERP después de la que
  crea `regla_vigente` (la T5 de la caja). La función es de
  `coddvisor_puertas_identidad`, `security definer`, y la ejecuta la aplicación,
  porque `mis_permisos` corre como ella; en el ERP, ese rol recibe además el permiso
  de ejecutar `configuracion.regla_vigente`. Entra en `DE_CADA_BASE`
  (`paquetes/base/destinos.ts`), en la regla 6 de BD-15 y en `DERIVA_PERMITIDA`
  (`paquetes/base/deriva.ts`, con la lista de su prueba). Dos pruebas más: la misma
  firma en las dos bases, y que en la del ERP cada `regla_clave` exista y sea de sí o
  no, porque la columna es común y no puede apuntar al catálogo de reglas.
- Se descartó: un `if` con el nombre del rol en la puerta, que fija un rol en
  el código; y roles propios de cada negocio, mucho más grande y sin ola que
  lo pida. También que el ERP tenga su propia versión de las funciones de
  permisos: son la cerradura de todo el sistema, y dos copias se separan con el
  primer arreglo que llegue a una sola.
- Se rompe si: una regla prende un permiso que el rol no tiene en el catálogo.
  La regla solo quita lo que el catálogo condiciona. También si una lectura
  sigue mirando `permiso_de_rol` sin la regla: `identidad.mis_permisos()`, que
  la pantalla usa para esconder lo que no puede, se reemplaza junto con
  `tiene_permiso`, y una prueba compara las dos con cada regla prendida y
  apagada. El menú de «La web arranca» usa `tiene_permiso` y la hereda solo.

**D8. Una venta fiada con pagos aplicados no se anula.**
- Se decidió: primero se anula el pago y después la venta. Lo cuida un
  disparador, y el texto dice qué hacer primero (EX-12).
- Se descartó: deshacer en cascada, que deja plata cobrada sin documento.
- Se rompe si: la dueña no entiende por qué no puede anular. Lo prueba la
  pantalla con alguien sin ayuda.

**D9. El vuelto se muestra, aunque revele el saldo.** (FA, 2026-12-12)
- Se decidió: si Rosa debe S/ 30 y paga con S/ 50 en efectivo, el vendedor ve
  el vuelto de S/ 20 aunque no pueda ver lo que le deben. Solo revela el saldo
  de quien está pagando, que ya lo sabe. Se escribe en RF-CAJ-11.
- Se descartó: anotar lo recibido sin vuelto y mandar el sobrante a «Por
  resolver». No revela nada, pero Rosa se va sin su vuelto.
- Se rompe si: el vendedor anota pagos falsos de S/ 1 000 para leer el saldo
  de una clienta, o prueba pagos por Yape hasta que uno se rechaza. El riesgo
  queda a la vista, como en la D5 de la caja: el rechazo no dice el monto, y
  el pago que se guarda dice quién lo anotó. Queda registrado quién anotó cada pago y se anula con su
  rastro; si pasa, la regla se cambia a la vista.

**D10. Dos clientas con el mismo nombre no comparten deuda.** (FA,
2026-12-12)
- Se decidió: para un cliente, el tercero no es único por su nombre. Al fiar,
  la pantalla sugiere los que ya hay con ese nombre y ofrece «Otra persona»,
  con una nota corta para distinguirla. El proveedor sigue único por nombre.
  Cambia la regla de `terceros` (corrección 3).
- Se descartó: dejar uno por nombre y que la dueña los distinga escribiendo
  «Rosa del 2° piso». Si no lo hace, le cobra a una lo que debe la otra.
- Se rompe si: la dueña elige «Otra persona» por error y la misma Rosa queda
  con dos deudas. Hace falta juntar dos terceros, que queda para después; la
  lista de lo que le deben muestra los dos con su nota.

**D11. Qué baja al teléfono y qué sube (entrega 3).**
- **Baja:** los medios, los motivos con la versión de su nombre, las
  categorías, las opciones, la configuración que rige (reglas y permisos), el
  turno abierto, las ventas y los pagos del día según el alcance de cada
  quien, y los nombres de quienes deben. Los saldos bajan solo con
  `ver_lo_que_le_deben`, como la D5 de la caja.
- **Sube:** la venta por monto, el total del día, el pago de lo fiado, el
  saldo de antes, la plata del dueño sin turno y lo sin clasificar sin turno.
- **Pide conexión:** clasificar y anular una clasificación (RF-CAJ-13), toda
  anulación (RF-VEN-10 en la ola 1), lo que toca una caja abierta (plan de la
  caja), «Mercadería» con stock, y en la web de la ola 1, todo.
- Se descartó: bajar los saldos a todo aparato y esconderlos en la pantalla:
  quedarían en el teléfono del vendedor.
- Efectivo sin turno que llega cuando la sede tenía un turno abierto en esa
  jornada (la dueña anotó «Para la casa» sin red con la caja abierta) se
  guarda y abre un caso «salió plata de la caja fuera del turno».
- Se rompe si: un pago sin red se calcula contra un saldo viejo. Por eso el
  sobrante va a «Por resolver» y nunca deja un saldo negativo.

**D12. Las correcciones a los planes de la Caja y de Gastos van en sus propias
solicitudes.** (FA, 2026-12-12)
- Se decidió: las correcciones 1, 2 y 3 van en el modo cambio de cada función,
  con su autor, y este plan depende de ellas.
- Se descartó: corregirlas de paso en esta solicitud. Es una sola revisión,
  pero quienes llevan esos planes pueden no verlo.
- Se rompe si: alguien construye esas partes con el texto viejo mientras tanto.
  Las solicitudes de corrección se abren el mismo día que esta.

**D13. Los asientos esperan al contador.** Las cuentas de lo sin clasificar,
del aporte y del retiro del dueño, la contrapartida del saldo de antes y si
la venta por monto lleva el IGV separado según el régimen son semillas «por
confirmar» (`../../modulos/contabilidad.md`, «Pendiente»).
- Se descartó: elegirlas sin el contador, que deja asientos que después no se
  corrigen hacia atrás.
- Se rompe si: el contador cambia una cuenta después de la primera venta real.
  Rige desde una fecha, como todo parámetro, y lo anterior no cambia.

**D14. El total del día.**
- Se decidió: puede haber más de uno en el mismo día; cada uno guarda la
  diferencia contra todo lo ya anotado ese día. Si el total incluye las
  sueltas, los medios que se piden son los de la diferencia, y la pantalla lo
  dice («Faltan S/ 80.00: ¿cómo se los pagaron?»).
- Se descartó: pedir los medios del total entero y restar los de las sueltas
  por medio, que puede dar un medio en negativo y confunde.
- Con red, `registrar_por_monto` toma un candado por negocio, sede y fecha
  antes de sumar lo del día, y compara `vendido_visto` con lo que hay: si
  difiere, guarda y abre el caso `total_que_puede_repetir`.
- Se rompe si: dos aparatos anotan un total que incluye las sueltas al mismo
  tiempo sin red. El segundo se guarda (es plata real) y abre un caso «puede
  contar dos veces S/ X» en «Por resolver».

**D15. «Anotado después» se calcula, no se guarda.**
- Se decidió: se compara la fecha de la venta con la fecha local de la hora
  del aparato, en la zona de la sede. Una venta hecha sin red ayer y subida hoy
  no es anotada después. Los 7 días se cuentan contra la hora del aparato, no
  contra la llegada cuando la anotación sube sin red; con red, contra la hora de
llegada, porque el reloj de un aparato en línea no decide nada. Lo anotado
después queda siempre sin turno.
- Se descartó: una columna con la marca, que sería una segunda verdad.
- Se rompe si: un teléfono pasa días sin red con el reloj mal puesto. Lo
  anotado sube con su hora de llegada al lado, y quien revisa la ve.

**D16. La venta cuadra en la base, no solo en la puerta.**
- Se decidió: un disparador diferido en `ventas.venta` exige que su importe
  sea lo cobrado menos el vuelto más lo fiado, y que tenga su asiento. Lee el
  cobro y el asiento por las puertas públicas de `tesoreria` y de
  `contabilidad`, sin clave foránea entre módulos (regla 2 de 05).
- Se descartó: confiar en que la puerta lo arme bien. Mañana Vender con
  prendas trae otra puerta, y un total del día de S/ 380 con S/ 300 cobrados y
  sin cuenta quedaría guardado.
- Se rompe si: una puerta pública cambia lo que devuelve sin su prueba. La
  prueba de RNF-INT-01 omite cada pieza y espera el rechazo.

**D17. Anular deshace el hecho entero.**
- Se decidió: anular una venta anula su cobro, su cuenta por cobrar y su
  movimiento de caja en la misma transacción; con el turno cerrado, la
  corrección entra al turno siguiente, como la plata del dueño (RF-CAJ-12).
  Un pago sin clasificar con una clasificación vigente no se anula: primero se
  anula la clasificación, como en D8.
- Se descartó: anular solo la venta y dejar el cobro vigente. La caja seguiría
  esperando los S/ 25 de una venta que ya no existe.
- Se rompe si: alguien anula desde la caja un movimiento que viene de un
  documento. La D12 de la caja ya lo prohíbe.

**D18. Lo fiado sale solo por puertas.**
- Se decidió: los libros y los saldos de `ventas`, el cobro y la plata del
  dueño no se leen directo desde la aplicación; entran en la lista que amplía
  la D5 de la caja.
- Se descartó: confiar en que las rutas filtren por permiso. Cualquier
  consulta nueva le mostraría los saldos al vendedor.
- Se rompe si: una tabla nueva de lo fiado se crea sin entrar a la lista. La
  prueba de RNF-INT-01 recorre las tablas del esquema `ventas`.

**D19. Lo que no se resuelve al guardar va a «Por resolver», y se resuelve una
vez.**
- Se decidió: el pago que sobra sin red, el total que puede repetir y el
  efectivo fuera del turno abren su caso; los saldos con la fecha de pago
  vencida se suman al leer, sin guardarse. Resolver es la puerta
  `resolver_caso`, con autor, motivo y `op_id`, y la base no deja resolver dos
  veces el mismo caso.
- Se descartó: un «Por resolver» que solo se ve. RF-VEN-11 pide que cada caso
  se resuelva con autor y motivo, también cuando se da por perdido.
- Se rompe si: resolver mueve plata y la mueve en otra transacción. Resolver
  solo anota la decisión; lo que mueve plata se anota con su camino de siempre.

**D20. El vuelto se compara con el medio en un disparador.** Cambio del
22-dic-2026.
- Se decidió: `tesoreria.cobro` apunta al medio con `(tenant_id, medio_id)`, y un
  disparador, antes de guardar, rechaza la fila si lo que copió no coincide con
  `medio_de_cobro.permite_vuelto`. No hay carrera: la base no deja cambiar ese dato
  después de sembrar el medio (su `check` y el disparador `lo_que_no_vuelve`).
- Se descartó: la clave compuesta con esa columna, que decía el plan. Pide un
  índice único en `tesoreria.medio_de_cobro`, una de las 9 tablas que no cambian
  de forma hasta el paso 11 (regla 6 de BD-15). Esperarlo pondría a T17, y con ella
  a toda la venta, detrás de crear la base real. La columna, además, ya no se llama
  `da_vuelto`.
- Se rompe si: una puerta nueva deja cambiar si un medio da vuelto. Entonces la
  tarea que la traiga suma el índice y la clave, ya después del paso 11.

## Pruebas

Se escriben antes del código, en este orden: D (reglas puras), B (base, con
PGlite), C (carrera, con PostgreSQL de verdad), R (ruta) y P (pantalla, con
Playwright). Cada `it("…")` nombra su código.

| Código | Casos | Nivel |
|---|---|---|
| RF-VEN-13 | Los 14 casos del requerimiento: S/ 25 en efectivo en 3 toques y el número de ventas sube 1; el total de S/ 380 repartido en 300 y 80 no suma en el número; el total hace que el día cuente (lectura para RF-CST-02); fiado de 40 con 10 pagados; el total no se fía; 300 sueltas y un total de 380 que las incluye guarda 80; un total de 250 se rechaza; S/ 120 sin producto con costo; el vendedor con la regla apagada; el cero o un negativo se rechazan; sube una vez; se anula y no se edita; cargar productos después no cambia lo anotado; con stock nada cambia (entrega 4) | D, B, C, R, P |
| RF-VEN-14 | Los 5 casos: los S/ 30 de octubre no suman en lo vendido; el pago de 10 por Yape; el mismo camino desde «Me pagó lo que me debía»; la anulación deja los dos registros; el vendedor sin permiso | B, R, P |
| RF-CAJ-11 | Los 14 casos: la bodega; la tienda con productos (entrega 4); «Me debe» con Rosa; el pago de 10; 50 en efectivo con vuelto de 20, y por Yape se rechaza; dos teléfonos sin red y un caso por resolver (C, entrega 3); el vendedor sin saldos y con el vuelto a la vista (D9); la venta de ayer anotada después; la salida de ayer con el turno cerrado queda sin turno; 8 días atrás no se puede; «Mercadería» sin stock; «Pasajes»; lo que el vendedor no ve; el doble toque | D, B, C, R, P |
| RF-CAJ-12 | Los 9 casos: pone 500 sin caja; saca 100 por Yape; 150 con 120 en la caja se rechaza; 50 con la caja abierta suma una entrada; con el turno cerrado se corrige en el siguiente; la anulación sin turno; sube una vez; el motivo renombrado sigue contando y no se apaga; el vendedor y el encargado con la regla | B, C, R, P |
| RF-CAJ-13 | Los 9 casos: 60 sin caja; 300 en la caja menos 60 deja 240; clasificar no cambia los 240; la de octubre clasificada en diciembre queda en octubre; anular vuelve a sin clasificar; con stock (entrega 4); el vendedor; dos clasificaciones a la vez (C); sin red se avisa | D, B, C, R, P |
| RF-VEN-01 | La venta por monto se guarda sin líneas; la base rechaza líneas en una venta por monto cuando lleguen las líneas | B |
| RF-VEN-05 | Una venta por monto con dos medios; solo salen los medios prendidos, con el primero elegido; el vuelto solo en un medio que lo da | D, B, P |
| RF-VEN-07 | El saldo se cobra en varios pagos; no se aplica a una cuenta anulada; dos Rosa no se cruzan | B, C, R |
| RF-VEN-08 | Una venta cobrada no se edita: `update` y `delete` fallan; se corrige con su anulación | B |
| RF-VEN-11 | El pago sobrante sin red, el total que puede repetir, el efectivo fuera del turno y el saldo vencido llegan a «Por resolver»; resolver uno deja los dos registros; dos resoluciones a la vez dejan una | B, C, P |
| RF-CAJ-03 | Los motivos de clase dueño no se apagan ni entran por la caja; «Sin clasificar» es del sistema | B |
| RF-CAJ-06 | «Entró» es el único ámbar; «Salió» y «Un gasto» piden monto y categoría | P |
| RF-REP-06 | La lectura `vendido_sin_producto` da S/ 120; la tarjeta, en la entrega 4 | B |
| RF-REP-07 | Los casos nuevos: 800 en efectivo con lo cobrado en 400; con la caja abierta, poner 50 suma 50 una sola vez; los 60 por clasificar; el depósito de 300 en su línea; el negativo dicho en palabras y sin color de error; y el cambiado, las anotaciones por subir | D, B, P |
| RF-REP-09 | Sacar 300 para la casa no cambia la cifra; sin costo nunca dice «ganó»; 90 sin clasificar la dejan incompleta y sin porcentaje; las tres líneas sin costo; la rama con costo, en la entrega 4 | D, B, P |
| RF-DAT-01 | Se fía con solo el nombre; dos Rosa con «Otra persona» tienen deudas separadas (D10) | B, R, P |
| RF-NEG-05 y RF-REG-01 | La fila nueva por rol; las dos reglas, un día a cada lado del cambio | B, R |
| RNF-INT-01 | Cortar a la mitad cada puerta no deja nada | B |
| RNF-DIS-02 | El mismo `op_id` dos veces, seguidas y a la vez | B, C |
| RNF-CFG-01 | Las opciones, los 7 días y el largo de la nota son filas; otro país trae las suyas; la guardia de valores fijos | B |
| RNF-REN-01 | 3 toques, cronometrados en el aparato de referencia | P |
| RNF-USA-01 | Cada rechazo dice qué pasó y qué hacer; ninguna palabra prohibida | R, P |
| RNF-POR-03 | Los mismos casos en la web; en la app, en la entrega 3 | P |

## Riesgos

- **Dos personas a la vez.** Dos pagos de Rosa: el `update … where` sobre el
  saldo deja pasar solo lo que alcanza. Dos clasificaciones: el `unique` por
  número. Dos totales del día: D14. Cobrar mientras se cierra la caja: lo
  resuelve el plan de la caja.
- **Sin internet.** Un total que incluye las sueltas, calculado en un teléfono
  que no veía las de otro: se guarda y abre un caso en «Por resolver». Un pago
  que sobra va a «Por resolver». En la web de la ola 1 nada se guarda sin red:
  queda el borrador con su `op_id`, y no pierde lo escrito.
- **Un servicio caído.** No hay servicio de fuera: la contabilidad va en la
  misma transacción. Si la base no responde, la ruta da 503 y el borrador
  queda; nada se guarda a medias.
- **Una persona sin ayuda.** Con «No sé todavía» nunca deja de anotar. Una
  venta fiada que no se puede anular dice qué anular primero (D8). «Otra
  persona» se elige por error (D10).
- **Cien mil negocios.** Unas 6 filas por venta anotada suelta (venta, cobro,
  asiento con 2 o 3 líneas, operación). Con 100 mil bodegas que anotan sobre
  todo el total del día, es del orden de mil millones de filas al año. Todo
  índice empieza por `tenant_id`, el resumen va por `(tenant_id, sede,
  fecha)` y las listas, por cursor. Si el mes pasa su presupuesto de tiempo,
  se suma un total por día en la misma transacción, como dice el plan de
  Gastos.
- **Un segundo país.** Opciones, motivos, cuentas, reglas y días son semillas
  del país. El asiento de la venta con IGV depende del régimen (D13).

## Qué no cambia

- Los medios de cobro y sus puertas.
- RF-CAJ-08: el gasto sigue pidiendo su categoría.
- Los planes de Gastos y de la Caja cambian solo por las correcciones 1, 2 y
  3, en sus propias solicitudes.
- `sistema/`, Talento, el portero y el sello.
- El límite de saldo por cliente de RF-VEN-07 llega con Vender: esta función
  construye lo fiado por monto, sin límite.
- No se construyen las deudas del negocio, el inicio en preguntas, los rubros,
  abrir un negocio sin RUC ni contar el efectivo. Vender con prendas, el
  historial completo (RF-VEN-12) y la sincronización tienen su propia función.

## Skills y revisores

- **Skills:** `modulo` (nacen `ventas` y `reportes`), `base-de-datos`,
  `dinero-y-leyes`, `personalizacion`, `sin-conexion`, `ruta-de-api`,
  `textos`, `pantalla`, `sistema-de-diseno` y `design-taste-frontend`.
- **Revisores:** `revisor-de-base`, `revisor-concurrencia`,
  `revisor-estados-imposibles`, `revisor-privacidad`,
  `revisor-reglas-del-proyecto`, `revisor-de-pantallas` y `verificador`.
- **`/revision-adversaria`** al cerrar la entrega 1, la 2 y la 3: tocan dinero,
  permisos, datos personales, libros y, en la 3, la sincronización.
