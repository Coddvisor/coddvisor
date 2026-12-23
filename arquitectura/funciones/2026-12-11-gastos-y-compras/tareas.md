# Gastos y compras

Autor: FE
Fecha: 2026-12-11

Antes de T12 tienen que estar en `main` los medios de cobro
(`2026-12-11-medios-de-cobro`). Antes de T29 tienen que estar la entrada nueva
de app.coddvisor.com (la función de la entrada nueva de app.coddvisor.com (Google, y después correo y clave), que prepara otra sesión del equipo; su plan todavía no está en `main`) y «La web arranca». T1 a T11, T21 y T25 a T28 no esperan a nadie. Cada tarea empieza por
la prueba que falla.

Las migraciones van en `paquetes/base/migraciones-gestion/`, la base del ERP,
salvo los seis permisos y lo que las puertas de tesorería leen de las cuentas y del
país (T12), que van en `migraciones-comun/`. El plan lo dice en «En qué base vive».
Antes de T20, y con ella T24, tiene que estar la T9 de la caja
(`../2026-12-12-abrir-y-cerrar-la-caja/tareas.md`), que pasa las pruebas del servidor a la
base del ERP.

- [x] T1 Las páginas de `tesoreria`, `contabilidad` y `terceros` en `arquitectura/modulos/`, y la fila de tesorería en 05 con «nucleo, identidad, terceros, contabilidad». Cumple: RF-CAJ-08, RF-CON-01, RNF-PRI-01.
  Hecho cuando: las tres páginas dicen sus tablas, su puerta y de quién dependen, y `pnpm verificar` pasa. (hecha por FE, 2026-12-12)
- [x] T2 La prueba de fronteras de la base: compara la tabla de 05 con quién ejecuta las puertas de cada esquema y con las claves foráneas entre esquemas. Necesita: T1. Cumple: RF-CON-01.
  Hecho cuando: `fronteras-de-modulos.test.ts` frena un permiso o una clave foránea que 05 no deja, con un caso que lo demuestra. (hecha por FE, 2026-12-12)
- [x] T3 Las pruebas del libro contable, que fallan: «un asiento descuadrado no se confirma», «una línea no se edita ni se borra», «un hecho, un asiento», «un solo reverso» y «la aplicación no ejecuta contabilizar». Cumple: RF-CON-01, RNF-INT-01.
  Hecho cuando: las cinco fallan por lo que falta, no por un error de la prueba. (hecha por FE, 2026-12-12)
- [ ] T4 La migración de la contabilidad básica: los dos libros, los tres catálogos por país con vigencia, el disparador que exige el cuadre y la versión del ERP de `nucleo.rol_de_puertas`, con los roles nuevos en `ROLES` de `destinos.ts` y en la regla 6 de BD-15, y la prueba de `deriva.test.ts` que compara solo los esquemas que comparten las dos versiones. Necesita: T3. Cumple: RF-CON-01, RNF-INT-03.
  Hecho cuando: T3 pasa, el verificador no tiene faltas, y el candado y la foto están rehechos.
- [ ] T5 Las puertas `contabilizar` y `revertir`. Necesita: T4. Cumple: RF-CON-01, RNF-DIS-02.
  Hecho cuando: pasan «S/ 6.00 en efectivo deja dos líneas que cuadran», «el inverso queda enlazado», «una regla nueva con fecha no cambia lo anterior» y «sin regla del país no queda nada».
- [ ] T6 Las semillas del Perú: las cuentas mínimas, la regla de asiento de un pago y de su anulación, la moneda de curso legal y el primer día de la semana. Las dos últimas van en `sembrarComunPeru`; las demás, en `semillas-de-gestion.ts`. Necesita: T4. Cumple: RNF-CFG-01, RNF-INT-03.
  Hecho cuando: sembrar dos veces no cambia nada, cada clave de la regla tiene su cuenta, y está la constancia del contador asesor.
- [ ] T7 `terceros` mínimo: las pruebas, la migración y sus puertas (anotar un proveedor, sugerir hasta 10 nombres y dar nombres por id). Cumple: RNF-PRI-01.
  Hecho cuando: pasan «el nombre es `[personal]` con estadísticas 0», «el mismo nombre con otras tildes o mayúsculas da el mismo proveedor» y «hasta 10 sugerencias, solo del negocio».
- [ ] T8 Leer el monto escrito, con los separadores del idioma. Cumple: EX-13, RNF-INT-03.
  Hecho cuando: se aceptan «35», «35.50», «S/ 35.50», «35,50» y «1,234.50», y se rechazan «35.505», «0» y «abc».
- [ ] T9 Los contratos de Gastos y compras, con el importe como texto. Cumple: RF-CAJ-08, RF-CAJ-10, RNF-INT-03.
  Hecho cuando: Zod rechaza un pago sin monto, sin categoría, con el importe como número o sin op_id.
- [ ] T10 Las reglas puras del formulario y del período: los errores en su orden y con sus textos, la categoría que se quita al cambiar de pestaña, «Otros» con lo especificado, el medio de fábrica y los cinco períodos. Cumple: RF-CAJ-08, EX-13.
  Hecho cuando: pasan «un error a la vez, en orden», «la fecha de pago no puede ser posterior a hoy», «cambiar de pestaña quita la categoría del otro tipo y conserva el monto», «el medio de fábrica cae en la caja» y los cinco períodos, con el primer día de la semana como dato.
- [ ] T11 Las pruebas del esquema de tesorería, que fallan: «un pago no se edita ni se borra», «una anulación por pago», «S/ 35.555 se rechaza», «ningún libro con `[personal]`» y «otro negocio no lo ve». Necesita: T4, T7. Cumple: RF-CAJ-08, RNF-PRI-01, RNF-INT-03.
  Hecho cuando: las cinco fallan por lo que falta.
- [ ] T12 La migración de los pagos: `nota`, las categorías, el libro `pago`, el libro `anulacion_de_pago`, y sus índices; los seis permisos van como filas en una migración común de identidad. `operacion` ya existe y no cambia de forma. Necesita: T11. Cumple: RF-CAJ-08, RF-CAJ-10, RF-NEG-05.
  Hecho cuando: T11 pasa, los seis permisos son filas, y el candado y la foto están rehechos.
- [ ] T13 Las categorías como datos. Necesita: T6, T12. Cumple: RNF-CFG-01, RF-CAJ-08.
  Hecho cuando: pasan «las 7 de gasto y las 4 de compra del rubro ropa y calzado, en su orden», «una puesta como dato sale en el siguiente pago» y «una desactivada no se ofrece y sus pagos la siguen nombrando».
- [ ] T14 La puerta de identidad con los nombres de los integrantes del negocio abierto, del ERP y sumada a `FUNCIONES` de `destinos.ts`. Cumple: RF-NEG-05.
  Hecho cuando: da solo nombres de cuentas del negocio abierto, 50 como mucho, y la aplicación no la ejecuta.
- [ ] T15 Registrar un gasto y una compra. Necesita: T5, T13. Cumple: RF-CAJ-08, RF-CAJ-10, RF-CON-01.
  Hecho cuando: pasan la compra de S/ 650 en Ropa por Yape, el gasto de S/ 6 en Pasajes en efectivo, «Otros» con lo especificado, «una fecha posterior a hoy en la zona de la sede, no» y «cada pago con su asiento».
- [ ] T16 Registrar con permisos, op_id y todo o nada. Necesita: T15. Cumple: RF-NEG-05, RNF-DIS-02, RNF-INT-01.
  Hecho cuando: pasan «el ayudante no registra una compra», «el contador no registra», «el mismo op_id deja un pago y un asiento», «otro pago con el mismo op_id da 409» y «si el asiento falla no queda pago, nota, proveedor ni operación».
- [ ] T17 Anular. Necesita: T16. Cumple: RF-CAJ-08, RF-CON-01, RF-NEG-05, RNF-DIS-02.
  Hecho cuando: pasan «deja de contar y los dos registros quedan, con autor y motivo», «el inverso queda enlazado», «dos anulaciones dejan una», «el ayudante no anula» y «sin motivo, no».
- [ ] T18 Las lecturas con su alcance: la lista por cursor, las tres cifras y la ficha. Necesita: T14, T16. Cumple: RF-NEG-05, RF-CAJ-10, EX-29.
  Hecho cuando: pasan «el ayudante ve solo lo suyo en la tabla y en las cifras», «el encargado ve su sede», «el contador lee», «12 pagos, sin contar 1 anulado», «la suma de gastos no incluye las compras», «51 a 55 de 55» y «la página donde cae un pago de hace 20 días».
- [ ] T19 Las carreras de los pagos en PostgreSQL real. Necesita: T17. Cumple: RNF-DIS-02.
  Hecho cuando: con Testcontainers pasan «dos Guardar a la vez dejan un pago» y «dos anulaciones a la vez dejan una».
- [ ] T20 Las rutas de los pagos, montadas en el servidor de la web. Necesita: T9, T18. Cumple: RF-CAJ-08, RF-CAJ-10, RF-NEG-05.
  Hecho cuando: pasan 401, 400, 403, el 404 de otro negocio y el de fuera del alcance, y el 409 del op_id, y las respuestas cumplen el contrato.
- [ ] T21 Las reglas puras de los pagos mensuales. Cumple: RF-CAJ-09.
  Hecho cuando: pasan «el del 31 se recuerda el 30» (y en febrero), «el 2 de enero se confirma diciembre y enero no queda pagado», «dos meses pendientes salen los dos», «un cambio rige desde el mes que todavía no venció» y «quitarlo deja de recordar».
- [ ] T22 Las pruebas y la migración de los pagos mensuales. Necesita: T12. Cumple: RF-CAJ-09.
  Hecho cuando: pasan «una versión no se edita», «no hay dos decisiones con el mismo número en un mes» y «un pago es de un solo mes».
- [ ] T23 Las puertas de los pagos mensuales. Necesita: T16, T21, T22. Cumple: RF-CAJ-09, RF-NEG-05, RNF-DIS-02.
  Hecho cuando: pasan los cuatro casos de RF-CAJ-09, «marcar pago mensual deja su mes pagado», «Omitir este mes no registra nada», «anular el gasto de un recordatorio lo vuelve a recordar» y «el ayudante no los ve».
- [ ] T24 La carrera y las rutas de los pagos mensuales. Necesita: T23. Cumple: RF-CAJ-09, RNF-DIS-02.
  Hecho cuando: con Testcontainers pasa «la dueña y el encargado tocan Registrar pago a la vez: un gasto», y las rutas dan sus 403.
- [ ] T25 El componente Tabla del catálogo. Cumple: EX-29.
  Hecho cuando: sus historias y pruebas cubren los encabezados, la primera columna y el monto fijos a 375 px, las páginas, la fila apagada, la fila marcada y el teclado.
- [ ] T26 Los cuadros de categorías, las pestañas de un formulario, las píldoras, el campo de monto, el de fecha y el de sugerencias. Cumple: EX-13, RNF-POR-03.
  Hecho cuando: sus historias pasan en claro y en oscuro, a 375 px y en computadora, y el cuadro elegido no se mueve ni crece.
- [ ] T27 La cifra, el mosaico, el aviso flotante, la ventana, la tarjeta del consejero, el pago pendiente y la pantalla vacía. Cumple: EX-14, RF-CAJ-09.
  Hecho cuando: sus historias pasan, la cifra vacía muestra «—» y el pago pendiente trae sus tres acciones.
- [ ] T28 Los textos de tesorería y de contabilidad en es-PE, formales y de usted, con «(opcional)». Cumple: RNF-CFG-01, EX-14.
  Hecho cuando: cada texto de la especificación es una clave, y una prueba revisa que toda clave usada exista.
- [ ] T29 La lista `/gastos`: los dos botones con su línea, las tres cifras, el período, la tabla con «Concepto», «Proveedor» y «Medio de pago», lo anulado apagado y la pantalla vacía. Necesita: T20, T25, T27, T28. Cumple: RF-CAJ-08, RF-CAJ-10, EX-14, EX-29, RNF-POR-03.
  Hecho cuando: Playwright cubre Mes de fábrica, las tres cifras, «Registrar compra» que el ayudante no ve, las páginas, la pantalla vacía y que el ayudante ve solo lo suyo, a 375 y 1280 px.
- [ ] T30 El formulario, con el selector «Gasto» y «Compra» en lugar del título y todo a la vista: los cuadros de categorías, «Especifique cuál (opcional)», monto, medio, fecha, proveedor, nota y pago mensual. Necesita: T26, T29. Cumple: RF-CAJ-08, RF-CAJ-10, EX-12, EX-13, RNF-DIS-02.
  Hecho cuando: Playwright cubre un error a la vez con sus textos, cambiar entre «Gasto» y «Compra» sin perder el monto, que la vista no salte al tocar, «Otros» con su campo, que dos toques en «Guardar» dejan un pago, el borrador sin red y que el ayudante no ve «Compra».
- [ ] T31 El consejero al guardar: «Gasto registrado» con las ventas, los gastos y lo que le queda del mes, y «Compra registrada» con las compras del mes; el ayudante, sin cifras. Necesita: T30. Cumple: RF-CAJ-08, RF-CAJ-10, RF-NEG-05.
  Hecho cuando: Playwright cubre los tres casos, y la tarjeta queda a la vista arriba de la lista.
- [ ] T32 La ficha y anular. Necesita: T30. Cumple: RF-CAJ-08, RF-NEG-05.
  Hecho cuando: Playwright cubre el título y la bajada, quién lo registró, «Indique el motivo.», «Anulado. Este pago ya no cuenta en sus cuentas.», que el ayudante no ve el botón y «No encontramos este registro».
- [ ] T33 Los pagos mensuales en la pantalla: la casilla del formulario, la tarjeta «Pagos pendientes» con «Registrar pago», «Registrar otro monto» y «Omitir este mes», y la página «Pagos mensuales». Necesita: T24, T32. Cumple: RF-CAJ-09.
  Hecho cuando: Playwright, con el reloj fijo, cubre el alquiler de S/ 600 que se registra con un toque, que S/ 650 deja S/ 600 el mes siguiente, que el ayudante no lo ve, y cambiar y quitar un pago mensual.
- [ ] T34 Crear una categoría propia: la puerta y la ruta `POST /api/tesoreria/categorias`, y en el formulario el cuadro «Añadir categoría» con su campo, y «Otros» con «Nombre de la nueva categoría (opcional)» y «Guardarla para los próximos pagos», los dos con el cursor adentro. Necesita: T13, T20, T30. Cumple: RF-CAJ-08, RNF-CFG-01, RF-NEG-05.
  Hecho cuando: pasan «al tocar Añadir categoría o Otros, el foco va al nombre», «la añadida queda elegida y el foco pasa al monto», «la nueva sale en los pagos siguientes, antes de Otros», «sin la casilla, el pago queda en Otros con lo escrito», «Ya existe la categoría «Pasajes». Selecciónela arriba.» sin contar mayúsculas ni tildes, «el mismo op_id deja una sola» y «el encargado y el ayudante solo especifican cuál», en la base y en Playwright.
- [ ] T35 La fila `gastos_y_compras` del menú, sembrada en el catálogo de «La web arranca», en `migraciones-gestion/`, como dice el plan, y declarada en el `registro.ts` de tesorería, y el recorrido completo. Necesita: T33, T34. Cumple: RNF-POR-03, RF-NEG-05, EX-29.
  Hecho cuando: pasa «Terminado cuando» de la especificación a 375 y 1280 px, en claro y en oscuro, axe no encuentra faltas AA, la pantalla se ve como el prototipo elegido y pesa unos 300 KiB de JavaScript; `herramientas/menu-de-fabrica.test.ts` pasa con la fila; la prueba de «La web arranca» por fila (el `h1` y el título de la pestaña son el nombre de la fila) pasa en `/gastos`; y el vendedor y el contador ven la fila, cada uno con su único permiso.
