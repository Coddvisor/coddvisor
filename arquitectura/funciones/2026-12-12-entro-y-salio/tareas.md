# Entró y salió: las tareas

Autor: FA
Fecha: 2026-12-12

Lo que esperan de afuera:

- **Antes de T2:** la ola 1 abierta, o marcada como habilitador por un
  administrador (como HAB-08 con la caja). T1 no espera a nadie.
- **Antes de T12:** las T3 a T5 de Gastos (la contabilidad básica) y su T7
  (`terceros`), con la corrección 3 ya unida; y la T11 de la caja (la clase de
  los saldos).
- **Antes de T17:** la T23 de la caja (`anotar_en_caja`).
- **Antes de T18:** la corrección 1 y la T13 de la caja (los motivos con su
  clase).
- **Antes de T19:** la corrección 2 y la T12 de Gastos (`tesoreria.pago` y
  `tesoreria.nota`).
- **Antes de T20:** la T5 de la caja (el libro de reglas) y su T12 (la lista
  de lo que sale solo por una puerta).
- **Antes de T23:** la T6 de Gastos, con la constancia del contador asesor
  (D13 del plan).
- **Antes de T34:** las T15 a T17 de Gastos (registrar y anular un pago).
- **T40, T41 y T42** ya no esperan a la T9 de la caja: las pruebas del servidor del sistema
  corren sobre la base del ERP desde el 23-dic-2026 (solicitud 690).
- **Antes de T45:** las T25 a T27 de Gastos (sus componentes).
- **Antes de T48:** la entrada nueva y «La web arranca».
- **Antes de T60:** la sincronización y la app.
- **Antes de T64:** Productos y Vender con prendas.

Cada tarea empieza por la prueba que falla, y cada prueba nombra su código.

Las migraciones van en `paquetes/base/migraciones-gestion/`, la base del ERP, y
las semillas en `semillas-de-gestion.ts`. La excepción es T20, que reparte lo suyo
en tres carpetas. El plan lo dice en «En qué base vive».

Entrega 1, la venta y la plata por dentro:

- [ ] T1 Las páginas `ventas.md` (pensada ya con las líneas de producto) y `reportes.md` en `arquitectura/modulos/`; al día `tesoreria.md`, `terceros.md`, `contabilidad.md` y `configuracion.md`; y en `05-modulos.md` las dependencias de `ventas` y la fila de `reportes`. Cumple: RF-VEN-13, RF-CAJ-11.
  Hecho cuando: las páginas dicen sus tablas, sus puertas y de quién dependen, y `pnpm verificar` pasa.
- [ ] T2 Los módulos `ventas` y `reportes`, vacíos, con la skill `modulo`: su paquete, `publico.ts`, `registro.ts` y su lugar en la prueba de fronteras. Necesita: T1. Cumple: RF-VEN-13, RF-REP-07.
  Hecho cuando: pasan «reportes puede usar ventas» y «ventas no puede usar reportes» en `herramientas/fronteras-de-modulos.test.ts`.
- [ ] T3 Las reglas puras de la venta por monto, `revisarVentaPorMonto` y `vuelto`: el cero y el negativo se rechazan, los medios suman el total, el total del día no se fía y solo da vuelto un medio que lo da. Necesita: T2. Cumple: RF-VEN-13, RF-VEN-05.
  Hecho cuando: pasan «RF-VEN-13: el cero o un negativo se rechazan», «RF-VEN-13: el total no se fía» y «RF-VEN-05: solo el efectivo da vuelto».
- [ ] T4 La regla pura `diferenciaDelTotal`, con más de un total en el día (D14). Necesita: T2. Cumple: RF-VEN-13.
  Hecho cuando: pasan «RF-VEN-13: 300 sueltas y un total de 380 que las incluye guarda 80», «RF-VEN-13: un total de 250 se rechaza» y «RF-VEN-13: un segundo total guarda su diferencia».
- [ ] T5 La regla pura `aplicarPagoDelMasAntiguo`, con su vuelto y su sobrante. Necesita: T2. Cumple: RF-CAJ-11, RF-VEN-07, RF-VEN-14.
  Hecho cuando: pasan «RF-CAJ-11: 50 en efectivo de una deuda de 30 da vuelto de 20», «RF-CAJ-11: por Yape no pasa del saldo», «RF-CAJ-11: sin red, lo que pasa del saldo es sobrante» y «RF-VEN-07: se descuenta del saldo más antiguo».
- [ ] T6 La regla pura `fechaPermitida`: hasta los días que dice la regla, contra la hora de llegada con red y contra la del aparato sin red, y anotado después calculado, no guardado (D15). Necesita: T2. Cumple: RF-CAJ-11.
  Hecho cuando: pasan «RF-CAJ-11: la venta de ayer queda anotada después», «RF-CAJ-11: 8 días atrás no se puede», «RF-CAJ-11: una venta sin red de ayer subida hoy no es anotada después» y «RF-CAJ-11: con red, el reloj del aparato no decide».
- [ ] T7 La regla pura `resumenDelDia`: la plata del dueño, lo sin clasificar y los demás motivos de la caja, cada uno en su línea y nunca en lo cobrado; un medio en negativo dicho en palabras; y lo anotado que todavía no sube, que recibe como dato. Necesita: T2. Cumple: RF-REP-07.
  Hecho cuando: pasan «RF-REP-07: en efectivo le quedaron 800 con lo cobrado en 400», «RF-REP-07: los 60 por clasificar restan en su línea», «RF-REP-07: el depósito de 300 va en su línea», «RF-REP-07: el negativo se dice en palabras» y «RF-REP-07: las anotaciones por subir se avisan».
- [ ] T8 La regla pura `cifraDelMes`: sin costo nunca dice «ganó»; sale incompleta con algo sin clasificar o con ventas por monto en un negocio con costo; muestra lo comprado sin costo; no cuenta la plata del dueño; y frente a un mes con pérdida dice cuánto ganó o perdió, sin porcentaje. Necesita: T2. Cumple: RF-REP-09, RF-REP-06.
  Hecho cuando: pasan «RF-REP-09: sin costo nunca dice ganó», «RF-REP-09: 90 sin clasificar la dejan incompleta y sin porcentaje», «RF-REP-09: sacar 300 para la casa no la cambia», «RF-REP-09: con un mes en pérdida dice cuánto ganó o perdió» y «RF-REP-06: S/ 120 por monto con costo la dejan incompleta».
- [ ] T9 La versión del ERP de `nucleo.rol_de_puertas` (`-- reemplaza:`, en `migraciones-gestion/`, nunca en una común), con el rol de ventas sumado a `ROLES` de `destinos.ts` y a la regla 6 de BD-15 (si llega antes que la T4 de Gastos, corrige también la prueba de `deriva.test.ts` que esa tarea nombra), para que el rol de puertas de ventas ejecute `contabilidad.contabilizar`, `terceros.anotar_cliente` y `tesoreria.registrar_cobros`. Necesita: T2. Cumple: RNF-INT-01, RF-VEN-13.
  Hecho cuando: pasa «RNF-INT-01: el rol de ventas ejecuta sus tres puertas y la aplicación no» y la migración está sellada.
- [ ] T10 Las pruebas del esquema de ventas, que fallan: la forma, el total del día que no se fía, el origen de la cuenta, el saldo entre cero y el importe, la aplicación atada a su tercero, los libros que no se editan ni se borran, la nota `[personal]` y que otro negocio no ve nada. Necesita: T2. Cumple: RF-VEN-01, RF-VEN-07, RF-VEN-08, RF-VEN-13, RF-VEN-14.
  Hecho cuando: las pruebas existen, nombran su código y fallan por lo que falta.
- [ ] T11 La migración de ventas: `ventas.venta`, `ventas.nota` y `ventas.anulacion_de_venta`, con sus `check`, su clave compuesta con la forma y sus índices por negocio, sede y fecha. Necesita: T10. Cumple: RF-VEN-01, RF-VEN-08, RF-VEN-13.
  Hecho cuando: pasan las pruebas de T10 de la venta y la migración está sellada.
- [ ] T12 La puerta `terceros.anotar_cliente`: el cliente que no es único por nombre, su nota para distinguirlo y la sugerencia de los que ya hay (D10). Necesita: T9. Cumple: RF-DAT-01.
  Hecho cuando: pasan «RF-DAT-01: se fía con solo el nombre» y «RF-DAT-01: Otra persona crea una segunda Rosa con su nota».
- [ ] T13 `ventas.cuenta_por_cobrar`, `ventas.anulacion_de_cuenta` y `ventas.saldo_de_cuenta`, con `check (forma <> 'total_del_dia')`. Necesita: T11, T12. Cumple: RF-VEN-07, RF-VEN-14, RF-DAT-01.
  Hecho cuando: pasan «RF-VEN-13: un total del día no tiene cuenta por cobrar», «RF-VEN-14: un saldo de antes no tiene venta» y «RF-VEN-07: el saldo no baja de cero».
- [ ] T14 `ventas.pago_de_saldo` y `ventas.aplicacion_de_pago`, con el tercero en sus dos claves compuestas y el disparador diferido: lo aplicado más el vuelto más el sobrante suman lo recibido, un sobrante tiene su caso y nada se aplica a una cuenta anulada. Necesita: T13. Cumple: RF-CAJ-11, RF-VEN-07.
  Hecho cuando: pasan «RF-CAJ-11: lo aplicado, el vuelto y el sobrante suman lo recibido», «RF-VEN-07: no se aplica a una cuenta anulada» y «RF-VEN-07: el pago de una Rosa no va a la cuenta de la otra».
- [ ] T15 `ventas.caso_por_resolver`, `ventas.caso_resuelto` y la puerta `ventas.resolver_caso`, con `unique` por caso y por origen (D19). Necesita: T14. Cumple: RF-VEN-11.
  Hecho cuando: pasan «RF-VEN-11: resolver un caso deja los dos registros», «RF-VEN-11: un caso no se resuelve dos veces» y «RF-VEN-11: un pago no abre dos casos».
- [ ] T16 Las pruebas del esquema de tesorería, que fallan: el vuelto solo con un medio que lo da (un disparador lo compara con el medio, D20), la anulación de un cobro, el sentido de la plata del dueño atado a la clase de su motivo, el pago sin clasificar sin categoría, la clasificación numerada y el destino atado a su tipo. Necesita: T2. Cumple: RF-VEN-05, RF-CAJ-12, RF-CAJ-13.
  Hecho cuando: las pruebas existen, nombran su código y fallan por lo que falta.
- [ ] T17 `tesoreria.cobro`, `tesoreria.anulacion_de_cobro` y la puerta `registrar_cobros`, que solo ejecuta el rol de ventas, marca el medio usado y, con turno, anota en la caja. Necesita: T9, T16. Cumple: RF-VEN-05, RF-CAJ-11, RNF-INT-01.
  Hecho cuando: pasan las pruebas de T16 del cobro y «RF-VEN-05: la aplicación no ejecuta registrar_cobros».
- [ ] T18 `tesoreria.plata_del_dueno` y su anulación. Necesita: T16. Cumple: RF-CAJ-12, RF-CAJ-03.
  Hecho cuando: pasan las pruebas de T16 de la plata del dueño, «RF-CAJ-12: el motivo renombrado sigue contando» y «RF-CAJ-03: un motivo de la plata del dueño no se apaga ni entra por la caja».
- [ ] T19 El tipo sin clasificar de `tesoreria.pago`, `tesoreria.clasificacion_de_pago`, su anulación y sus disparadores: la numeración, no clasificar un pago anulado y no anular un pago con una clasificación vigente (D5, D17). Necesita: T16. Cumple: RF-CAJ-13, RF-CAJ-03.
  Hecho cuando: pasan las pruebas de T16 de lo sin clasificar, «RF-CAJ-13: no hay dos clasificaciones vigentes», «RF-CAJ-13: solo se anula la última», «RF-CAJ-13: un pago clasificado no se anula» y «RF-CAJ-03: Sin clasificar no se apaga».
- [ ] T20 Los permisos con su regla: `identidad.regla_prendida`, con su versión en `migraciones-talento-comunidad/` (responde que no) y en `migraciones-gestion/` (lee el libro de reglas); después, en `migraciones-comun/`, `permiso_de_rol.regla_clave`, y `tiene_permiso`, `tiene_permiso_en_todo` y `mis_permisos` que la usan (D7), con las cuatro filas de permisos nuevos; y los libros y saldos de ventas, el cobro y la plata del dueño en la lista de lo que sale solo por puertas (D18). Necesita: T13, T14, T17, T18. Cumple: RF-NEG-05, RF-REG-01, RNF-INT-01.
  Hecho cuando: pasan «RF-NEG-05: el vendedor no anota la plata del dueño», «RF-REG-01: el encargado la anota con la regla prendida», «RF-REG-01: el vendedor sin la regla no vende por monto», un día a cada lado del cambio, «RF-NEG-05: la aplicación no lee directo saldo_de_cuenta ni cuenta_por_cobrar», y «RF-REG-01: mis_permisos y tiene_permiso dicen lo mismo con cada regla prendida y apagada», «RF-NEG-05: en la base pública, un permiso con regla no abre nada», «con un rol en todo el negocio y otro en su local, la regla apagada no lo deja pasar en todo» y «regla_prendida tiene la misma firma en las dos bases».
- [ ] T21 Las cuatro reglas como semillas del Perú, con los 7 días sin puerta para el negocio y el largo de la nota. Necesita: T20. Cumple: RF-REG-01, RNF-CFG-01.
  Hecho cuando: pasan «RNF-CFG-01: los 7 días son una fila», «RNF-CFG-01: el negocio no cambia los 7 días» y «RNF-CFG-01: el largo de la nota es una fila».
- [ ] T22 `configuracion.opcion_para_anotar` con su lectura, la puerta `identidad.opciones_para_anotar()`, que la filtra por permiso, las dos en `FUNCIONES` de `destinos.ts` y en la regla 6 de BD-15, como del ERP, y las opciones del Perú en `semillas-de-gestion.ts`. Necesita: T20. Cumple: RF-CAJ-11, RNF-CFG-01.
  Hecho cuando: pasan «RF-CAJ-11: el vendedor no ve Mercadería, Puse plata ni Para la casa», «RF-CAJ-11: Una venta nace elegida» y «RNF-CFG-01: otro país trae sus opciones».
- [ ] T23 Las cuentas y las reglas de asiento de la venta, del pago de lo fiado, del saldo de antes, del aporte, del retiro, de lo sin clasificar y de la clasificación, con la constancia del contador asesor. Cumple: RNF-CFG-01, RF-VEN-13.
  Hecho cuando: la constancia está enlazada en `contabilidad.md` y pasa «RNF-CFG-01: cada asiento sale de su regla del país», llamando a `contabilizar` con cada regla sembrada.
- [ ] T24 El disparador que exige que una venta cuadre con su cobro, lo fiado y su asiento (D16). Necesita: T13, T17, T23. Cumple: RNF-INT-01, RF-VEN-13.
  Hecho cuando: pasan «RNF-INT-01: una venta sin su cobro no se guarda», «RNF-INT-01: un total del día de 380 con 300 cobrados no se guarda» y «RNF-INT-01: una venta sin asiento no se guarda».
- [ ] T25 La puerta `ventas.registrar_por_monto` para una venta pagada: la venta, los cobros con su caja, el asiento, la nota y la operación, en una transacción (D6). Necesita: T3, T6, T21, T24. Cumple: RF-VEN-13, RNF-INT-01, RNF-DIS-02.
  Hecho cuando: pasan «RF-VEN-13: S/ 25 en efectivo y el número de ventas sube 1», «RF-VEN-13: se anula y no se edita» y «RNF-DIS-02: el mismo op_id dos veces guarda una venta».
- [ ] T26 La misma puerta con lo fiado: el cliente, la cuenta por cobrar y su saldo. Necesita: T25. Cumple: RF-VEN-13, RF-VEN-07, RF-DAT-01.
  Hecho cuando: pasan «RF-VEN-13: fiado de 40 con 10 pagados» y «RF-DAT-01: se fía con solo el nombre».
- [ ] T27 La misma puerta con el total del día: su diferencia, su candado por negocio, sede y fecha, y el caso cuando lo visto no coincide (D14). Necesita: T4, T15, T25. Cumple: RF-VEN-13, RF-VEN-11.
  Hecho cuando: pasan «RF-VEN-13: el total no suma en el número», «RF-VEN-13: 300 sueltas y 380 que las incluye guarda 80», «RF-VEN-13: un total del día solo hace que el día cuente» y «RF-VEN-11: un total que no vio las sueltas abre un caso».
- [ ] T28 La puerta `ventas.registrar_pago_de_saldo`, con sus candados en el orden de D6, el vuelto aunque quien cobra no vea el saldo (D9) y el sobrante que va a «Por resolver». Necesita: T5, T14, T15, T26. Cumple: RF-CAJ-11, RF-VEN-07, RF-VEN-11.
  Hecho cuando: pasan «RF-CAJ-11: el pago de 10 de Rosa», «RF-CAJ-11: 50 en efectivo con vuelto de 20», «RF-CAJ-11: por Yape no pasa del saldo», «RF-CAJ-11: el vendedor ve el vuelto de 20 y ningún saldo» y «RF-VEN-11: el sobrante sin red va a Por resolver».
- [ ] T29 La puerta `ventas.registrar_saldo_de_antes`, con su primer pago si lo hay. Necesita: T28. Cumple: RF-VEN-14.
  Hecho cuando: pasan «RF-VEN-14: los 30 de octubre no suman en lo vendido», «RF-VEN-14: el pago de 10 por Yape» y «RF-VEN-14: el vendedor sin permiso no lo anota».
- [ ] T30 La puerta que anula una venta: su cobro, su cuenta, su movimiento de caja y, con el turno cerrado, la corrección en el siguiente (D17); y la venta fiada con pagos que no se anula (D8). Necesita: T26, T28. Cumple: RF-VEN-08, RF-VEN-13, RNF-INT-01.
  Hecho cuando: pasan «RF-VEN-08: una venta fiada con un pago no se anula», «RF-VEN-08: anular la venta anula su cobro y su cuenta» y «RF-VEN-08: con el turno cerrado la corrección va al siguiente».
- [ ] T31 Las puertas que anulan un pago de lo fiado y un saldo de antes. Necesita: T29, T30. Cumple: RF-VEN-08, RF-VEN-14.
  Hecho cuando: pasan «RF-VEN-14: la anulación deja los dos registros» y «RF-VEN-08: anulado el pago, la venta se anula».
- [ ] T32 La puerta `tesoreria.anotar_plata_del_dueno`, con la caja abierta y sin turno, y su anulación. Necesita: T18, T20, T23. Cumple: RF-CAJ-12, RNF-INT-01, RNF-DIS-02.
  Hecho cuando: pasan los casos de RF-CAJ-12 de la base: pone 500 sin caja, saca 100 por Yape, 150 con 120 en la caja se rechaza, 50 con la caja abierta suma una entrada, con el turno cerrado se corrige en el siguiente, la anulación sin turno y sube una vez.
- [ ] T33 Lo anotado de un día anterior en las puertas de T25 y T32: queda sin turno y no cambia lo que contó el cierre de ese día. Necesita: T25, T32. Cumple: RF-CAJ-11.
  Hecho cuando: pasan «RF-CAJ-11: la venta de ayer cuenta en lo vendido de ayer» y «RF-CAJ-11: la salida de ayer con el turno cerrado queda sin turno».
- [ ] T34 Las puertas de lo sin clasificar: `registrar_pago` con su tipo, `clasificar`, que pide el permiso del destino, y `anular_clasificacion`. Necesita: T19, T23. Cumple: RF-CAJ-13, RNF-INT-01.
  Hecho cuando: pasan «RF-CAJ-13: 300 en la caja menos 60 deja 240», «RF-CAJ-13: clasificar no cambia los 240», «RF-CAJ-13: la de octubre clasificada en diciembre queda en octubre», «RF-CAJ-13: anular vuelve a sin clasificar» y «RF-CAJ-13: el vendedor no clasifica como mercadería ni como Para la casa».
- [ ] T35 Las pruebas de carrera en PostgreSQL de verdad: dos pagos de Rosa a la vez; un pago y la anulación de su venta a la vez; dos clasificaciones a la vez; clasificar y anular el pago a la vez; el mismo `op_id` a la vez; dos totales del día con red; y dos resoluciones del mismo caso. Necesita: T15, T27, T28, T30, T34. Cumple: RNF-DIS-02, RF-CAJ-11, RF-CAJ-13, RF-VEN-13, RF-VEN-11.
  Hecho cuando: las siete pasan y ninguna deja un saldo negativo, un pago aplicado a una venta anulada ni dos registros del mismo hecho.
- [ ] T36 Cortar a la mitad cada puerta que escribe no deja nada guardado. Necesita: T25, T28, T29, T30, T31, T32, T34. Cumple: RNF-INT-01.
  Hecho cuando: pasa «RNF-INT-01: un corte después del cobro no deja venta» para cada puerta.
- [ ] T37 Las lecturas `resumen_del_dia` y `mes`, que usan `resumenDelDia` y `cifraDelMes`, y cuentan la plata del dueño y lo sin clasificar por su documento, una sola vez. Necesita: T7, T8, T27, T32, T34. Cumple: RF-REP-07, RF-REP-09.
  Hecho cuando: pasan en la base los casos de RF-REP-07 y RF-REP-09 de T7 y T8, «RF-REP-07: con la caja abierta, poner 50 suma 50 una sola vez» y «RF-REP-07: con la caja abierta, 60 sin clasificar restan una sola vez».
- [ ] T38 Las lecturas `lo_que_le_deben` y `buscar_quien_debe` (los nombres, sin saldo), por cursor. Necesita: T28, T29. Cumple: RF-NEG-05, RF-CAJ-11, RF-DAT-01.
  Hecho cuando: pasan «RF-CAJ-11: el vendedor busca a Rosa y no ve ningún saldo» y «RF-DAT-01: dos Rosa salen con su nota».
- [ ] T39 Las lecturas `ventas` (el historial), `por_clasificar`, `por_resolver` (con los saldos vencidos) y `vendido_sin_producto`, por cursor. Necesita: T15, T27, T28, T34. Cumple: RF-VEN-11, RF-REP-06, RF-VEN-13, RF-VEN-14.
  Hecho cuando: pasan «RF-REP-06: lo vendido sin producto da S/ 120», «RF-VEN-13: el total del día sale en el historial con su marca» y «RF-VEN-14: un saldo con la fecha de pago vencida sale en Por resolver».
- [ ] T40 Los contratos y las rutas de ventas: por monto, los pagos y los saldos de antes, las tres anulaciones y la resolución de un caso, con problem+json y su clave de texto; la ruta en línea no acepta la marca de sin conexión. Necesita: T27, T28, T29, T30, T31, T38, T39. Cumple: RNF-DIS-02, RNF-USA-01, RF-VEN-13.
  Hecho cuando: pasan las pruebas de ruta de cada una, con «RNF-USA-01: ningún error lleva un monto», «RNF-DIS-02: el reintento devuelve lo mismo» y «RNF-DIS-02: la ruta en línea rechaza la marca de sin conexión».
- [ ] T41 Los contratos y las rutas de tesorería: la plata del dueño y su anulación, los pagos sin clasificar, la clasificación y su anulación. Necesita: T32, T34. Cumple: RF-CAJ-12, RF-CAJ-13, RNF-USA-01.
  Hecho cuando: pasan las pruebas de ruta de cada una, con «RF-CAJ-13: clasificar sin red se avisa».
- [ ] T42 Las rutas `/api/anotar/opciones`, `/api/reportes/dia` y `/api/reportes/mes`. Necesita: T22, T37. Cumple: RF-CAJ-11, RF-REP-07, RF-REP-09.
  Hecho cuando: pasan las pruebas de ruta de cada una, con el alcance de cada rol.
- [ ] T43 Los textos de `ventas` y `reportes`, y los que suma `tesoreria`, de usted, con la skill `textos`, y la prueba de las palabras que no se usan y de «ganó» solo con costo. Cumple: RNF-USA-01, RF-REP-09.
  Hecho cuando: pasa «RNF-USA-01: ningún texto dice ingreso, egreso, utilidad, nivel, racha ni puntos».
- [ ] T44 La revisión adversaria de la entrega 1. Necesita: T35, T36, T40, T41, T42, T43. Cumple: RNF-INT-01, RNF-DIS-02.
  Hecho cuando: lo que encontraron los revisores y el verificador está corregido, o descartado con su motivo, en la solicitud.

Entrega 2, las pantallas en la web:

- [ ] T45 El componente del reparto entre medios, con su vuelto, con la skill `sistema-de-diseno`. Cumple: RF-VEN-05.
  Hecho cuando: su prueba de catálogo pasa en claro y en oscuro a 375 píxeles.
- [ ] T46 El componente del buscador de quien debe, que muestra o no el saldo y ofrece «Otra persona». Cumple: RF-DAT-01, RF-NEG-05.
  Hecho cuando: pasan «RF-DAT-01: ofrece Otra persona» y «RF-NEG-05: sin permiso no muestra el saldo».
- [ ] T47 Los componentes de la línea de resumen, la marca de anotado después y el selector de día acotado. Cumple: RF-REP-07, RF-CAJ-11.
  Hecho cuando: sus pruebas de catálogo pasan y el selector no ofrece más días que la regla.
- [ ] T48 La pantalla de quien vende: lo cobrado hoy, «Entró», «Salió» y lo que le deben, con su fila `inicio` en el catálogo del menú, como dice la fila S del plan, en `migraciones-gestion/`. Necesita: T47. Cumple: RF-CAJ-06, RNF-POR-03.
  Hecho cuando: pasan «RF-CAJ-06: Entró es el único ámbar» y «RF-CAJ-06: la tarjeta de lo que le deben solo con permiso»; `herramientas/menu-de-fabrica.test.ts` pasa con la fila; y la prueba de «La web arranca» por fila (el `h1` y el título de la pestaña son el nombre de la fila) pasa en la pantalla.
- [ ] T49 La hoja de «Entró» con «Una venta», su borrador y su `op_id`, pagada o fiada. Necesita: T45, T46, T48. Cumple: RF-CAJ-11, RF-VEN-13, RF-VEN-05, RF-VEN-07, RNF-DIS-02.
  Hecho cuando: pasan en Playwright «RF-VEN-13: S/ 25 en efectivo en 3 toques», «RF-VEN-05: solo salen los medios prendidos y el primero elegido», «RF-CAJ-11: Me debe con Rosa» y «RNF-DIS-02: tocar dos veces Guardar deja un solo registro».
- [ ] T50 La hoja de «Entró» con «Lo que vendí hoy, todo junto», que pregunta si incluye las sueltas. Necesita: T49. Cumple: RF-VEN-13.
  Hecho cuando: pasan «RF-VEN-13: el total pregunta si incluye las sueltas» y «RF-VEN-13: pide los medios de los 80 que faltan».
- [ ] T51 La hoja de «Entró» con «Me pagó lo que me debía» y «Puse plata». Necesita: T49. Cumple: RF-CAJ-11, RF-VEN-14, RF-CAJ-12.
  Hecho cuando: pasan «RF-CAJ-11: el vendedor ve el vuelto de 20 y ningún saldo», «RF-VEN-14: Me pagó lo que me debía anota el saldo de antes y el pago en el mismo camino» y «RF-CAJ-12: pone 500 sin caja».
- [ ] T52 La hoja de «Salió»: mercadería, un gasto, para la casa y no sé todavía. Necesita: T48. Cumple: RF-CAJ-11, RF-CAJ-12, RF-CAJ-13, RF-CAJ-06, RNF-DIS-02.
  Hecho cuando: pasan «RF-CAJ-06: Un gasto pide monto y categoría», «RF-CAJ-11: Mercadería sin stock pide monto, medio y categoría de compra», «RF-CAJ-11: Pasajes», «RF-CAJ-13: 60 sin caja» y «RNF-DIS-02: tocar dos veces Guardar deja un solo registro».
- [ ] T53 El resumen del día, una idea por línea. Necesita: T47. Cumple: RF-REP-07.
  Hecho cuando: pasa «RF-REP-07: el negativo se dice en palabras y sin color de error» en la pantalla.
- [ ] T54 La tarjeta del mes sin costo, con lo que falta clasificar y su camino. Cumple: RF-REP-09.
  Hecho cuando: pasa «RF-REP-09: la tarjeta sin costo muestra las tres líneas y no dice ganó».
- [ ] T55 Por clasificar, clasificar, y la lista de «Por resolver» con su acción de resolver. Necesita: T52. Cumple: RF-CAJ-13, RF-VEN-11.
  Hecho cuando: pasan «RF-CAJ-13: clasificar la salida de 60 como Pasajes», «RF-VEN-11: el caso sale en Por resolver» y «RF-VEN-11: resolver pide un motivo».
- [ ] T56 Anular una venta, un pago de lo fiado y la plata del dueño desde su ficha, con el texto de D8. Necesita: T49, T51. Cumple: RF-VEN-08, RNF-USA-01.
  Hecho cuando: pasa «RF-VEN-08: anular una venta fiada con un pago dice que primero se anule el pago».
- [ ] T57 Los 3 toques cronometrados en el aparato de referencia, y la revisión de pantallas en claro y en oscuro a 375 píxeles. Necesita: T49, T50, T51, T52, T53, T54, T55, T56. Cumple: RNF-REN-01, RNF-POR-03.
  Hecho cuando: pasa «RNF-REN-01: una venta por monto en 3 toques» y `revisor-de-pantallas` no deja nada abierto.
- [ ] T58 La prueba con 5 personas sin contexto técnico y sin productos cargados, con el recorrido de la especificación. Necesita: T57. Cumple: RNF-USA-01.
  Hecho cuando: al menos 4 lo terminan solas, y lo que falló está corregido o anotado en la solicitud.
- [ ] T59 La revisión adversaria de la entrega 2. Necesita: T58. Cumple: RNF-USA-01, RNF-DIS-02.
  Hecho cuando: lo que encontró está corregido, o descartado con su motivo, en la solicitud.

Entrega 3, sin conexión y en la app:

- [ ] T60 Los streams que bajan al teléfono (D11), con los saldos solo para quien tiene el permiso y nada de otro negocio. Cumple: RNF-POR-03, RF-NEG-05.
  Hecho cuando: pasan «RF-NEG-05: el teléfono del vendedor no recibe saldos» y «RF-NEG-05: un teléfono del negocio A no recibe filas del negocio B».
- [ ] T61 Las operaciones que suben: la venta por monto, el total del día, el pago de lo fiado, el saldo de antes, y la plata del dueño y lo sin clasificar sin turno; el efectivo que llega con un turno abierto en esa jornada abre su caso; y el resumen avisa lo que falta subir. Necesita: T60. Cumple: RF-VEN-13, RF-VEN-14, RF-CAJ-12, RF-REP-07, RF-VEN-11, RNF-DIS-02.
  Hecho cuando: pasan «RNF-DIS-02: 72 horas sin red, ni una perdida ni duplicada», «RF-VEN-13: sube una vez», «RF-VEN-11: salió plata de la caja fuera del turno» y «RF-REP-07: las anotaciones por subir se avisan» en el aparato.
- [ ] T62 Dos teléfonos sin red pagan la misma deuda, y dos totales que incluyen las sueltas; los 3 toques en Android y en iPhone; y el mismo día completo da las mismas cifras en la app y en la web. Necesita: T61. Cumple: RF-CAJ-11, RF-VEN-11, RF-VEN-13, RNF-REN-01, RNF-POR-03.
  Hecho cuando: pasan «RF-CAJ-11: dos teléfonos sin red y un caso por resolver», «RF-VEN-13: el segundo total abre un caso», «RNF-REN-01: 3 toques en la app» y «RNF-POR-03: el día completo da lo mismo en la app y en la web».
- [ ] T63 La revisión adversaria de la entrega 3. Necesita: T62. Cumple: RNF-DIS-02, RF-NEG-05.
  Hecho cuando: lo que encontró está corregido, o descartado con su motivo, en la solicitud.

Entrega 4, con productos:

- [ ] T64 «Entró» abre la pantalla de vender, el aviso de que la venta por monto no descontó stock y la regla del vendedor en una tienda con stock. Cumple: RF-VEN-01, RF-VEN-13, RF-CAJ-11.
  Hecho cuando: pasan «RF-CAJ-11: en la tienda con productos Entró abre vender», «RF-VEN-13: con stock nada cambia», «RF-VEN-13: cargar productos después no cambia lo anotado» y «RF-VEN-01: la base rechaza líneas en una venta por monto».
- [ ] T65 «Mercadería» con stock y costo abre el formulario de la compra, y clasificar como mercadería con stock rige desde la clasificación. Cumple: RF-CAJ-11, RF-CAJ-13.
  Hecho cuando: pasan «RF-CAJ-11: Mercadería con stock abre la compra» y «RF-CAJ-13: con stock rige desde la clasificación».
- [ ] T66 La ganancia del día incompleta con lo vendido sin producto, y la tarjeta del mes que dice «ganó» con costo. Cumple: RF-REP-06, RF-REP-09.
  Hecho cuando: pasan «RF-REP-06: la tarjeta dice que S/ 120 se vendieron sin producto» y «RF-REP-09: en diciembre ganó S/ 2,140.00, sube 8 %».
