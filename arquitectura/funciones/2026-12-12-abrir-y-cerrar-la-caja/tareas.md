# Abrir la caja, mover dinero y cerrarla

Autor: DN
Fecha: 2026-12-12

Lo que esperan de afuera, de `../2026-12-11-gastos-y-compras/tareas.md`: antes
de T14, sus T3 a T5 (la contabilidad básica) en `main`; antes de T18, su T6,
con la constancia del contador que confirma también las cuentas de la caja;
antes de T28, su T12. Antes de T33 tienen que estar la entrada nueva, «La web
arranca» y sus T25 a T27. T1 a T13 no esperan a nadie. Cada tarea empieza por
la prueba que falla.

Las migraciones van en `paquetes/base/migraciones-gestion/`, la base del ERP, con
estas excepciones, que van en `migraciones-comun/`: la clase de los saldos (T11), los
seis permisos (T7 y T16), lo que las puertas de tesorería y de configuración necesitan leer
de las cuentas (T5 y T9), y quitar la lectura directa de `tesoreria.operacion` (T12).
El plan lo dice en «En qué base vive».

Entrega 1, la caja por dentro:

- [ ] T1 Las páginas de `tesoreria` y `configuracion` en `arquitectura/modulos/`, y la fila de tesorería en 05 con configuración y contabilidad. Si Gastos ya hizo la de tesorería, se le suma la caja. Cumple: RF-CON-01.
  Hecho cuando: las páginas dicen sus tablas, sus puertas y de quién dependen, y `pnpm verificar` pasa.
- [ ] T2 Las reglas puras de la cuenta: la cuenta por medio, la tolerancia solo en los medios que dan vuelto, cuánto se deja y cuánto se guarda, y si una salida alcanza en su medio. Cumple: RF-CAJ-03, RF-CAJ-04.
  Hecho cuando: pasan «RF-CAJ-04: S/ 539.70 cierra sin explicar», «RF-CAJ-04: S/ 520 pide explicación», «RF-CAJ-04: deja S/ 100 y guarda S/ 34.70» y «RF-CAJ-03: S/ 150 con S/ 120 no alcanza».
- [ ] T3 Las reglas puras de qué se puede anular y de quién ve lo que debe haber. Necesita: T2. Cumple: RF-CAJ-03, RF-CAJ-04, RF-NEG-05.
  Hecho cuando: pasan «RF-CAJ-03: no se anula una anulación ni un cobro», «RF-CAJ-03: una entrada ya gastada no se anula» y «RF-CAJ-04: el cajero ve lo que debe haber de fábrica».
- [ ] T4 Las pruebas del libro de reglas, que fallan: una regla nueva entra como fila, un día a cada lado de un cambio, la tolerancia es un importe con su moneda, otro país trae los suyos, sin fecha se lee el tramo abierto, una fecha futura se rechaza y la clave de otra puerta también. Cumple: RF-REG-01, RNF-CFG-01, RNF-CFG-02.
  Hecho cuando: las pruebas existen, nombran su código y fallan por lo que falta.
- [ ] T5 La migración del libro de reglas: `regla_de_tienda`, `regla_de_tienda_de_fabrica` y `regla_de_tienda_del_negocio`, con una columna por tipo, y las puertas `regla_vigente`, de una sola firma, y `anotar_regla`, sumadas a `FUNCIONES` de `paquetes/base/destinos.ts` y a la regla 6 de BD-15, como del ERP. Necesita: T4. Cumple: RF-REG-01, RNF-CFG-01, RNF-CFG-02.
  Hecho cuando: las pruebas de T4 pasan y la migración está sellada.
- [ ] T6 La tarjeta: `configuracion.traba`, con las puertas que la cuelgan y la retiran, y que `anotar_regla` y `encender_modulo` se nieguen mientras haya una. Necesita: T5. Cumple: RF-CAJ-07, RF-REG-03.
  Hecho cuando: pasan «RF-REG-03: con una traba, tesorería no se apaga y dice quién la puso» y «RF-CAJ-07: con una traba, la caja no se apaga».
- [ ] T7 `identidad.cambiar_regla`, con el permiso de cambiar las reglas (el primero de los seis, en `migraciones-comun/`), y la ruta `/api/reglas`. La puerta se suma a `FUNCIONES` y a la regla 6, como del ERP. Necesita: T5. Cumple: RF-REG-01, RF-NEG-05.
  Hecho cuando: pasa «RF-REG-01: solo el dueño cambia una regla» en la base y en la ruta.
- [ ] T8 Las pruebas del esquema de la caja, que fallan: la sede tiene su caja al entrar al negocio, la base pública no tiene ninguna, un solo turno abierto por caja, un turno cerrado no cambia, a un turno cerrado no entra nada, las claves compuestas, ningún libro con `[personal]` y otro negocio no lo ve. Cumple: RF-CAJ-02, RF-CAJ-04, RF-CAJ-05, RF-NEG-03, RNF-PRI-01.
  Hecho cuando: las pruebas existen, nombran su código y fallan por lo que falta.
- [ ] T9 `tesoreria.caja`, `sembrar_cajas()` y su llamada al entrar al negocio, en `darLoDeFabrica` (D13). Antes, en su propio commit, las pruebas del servidor del sistema (`aplicaciones/servidor/pruebas/sistema-apoyo.ts`) pasan a correr sobre `baseMigrada("gestion")`, sembrada con `sembrarGestionPeru` y con un negocio puesto como lo dejaría la ficha: hoy corren sobre la base pública, que no va a tener `sembrar_cajas()`. Llamarla cuando llega una sede nueva es del paso 12 de `../../propuestas/bases-por-producto.md`, con la ficha. Necesita: T8. Cumple: RF-NEG-03, RF-CAJ-05.
  Hecho cuando: pasan «RF-NEG-03: la sede tiene su caja al entrar al negocio», «RF-NEG-03: una sede agregada después recibe su caja al volver a entrar» y «RF-NEG-03: entrar dos veces a la vez no crea dos cajas».
- [ ] T10 `tesoreria.turno`, con lo que pone la base, sus `check`, su índice único y sus índices por sede y jornada y por quien abrió. Necesita: T9. Cumple: RF-CAJ-02, RF-CAJ-04, RF-CAJ-05.
  Hecho cuando: pasan las pruebas de T8 del turno.
- [ ] T11 La clase de los saldos en la base: `nucleo.preparar_tabla` la acepta, y solo las puertas de su módulo la escriben. Cumple: RNF-INT-05.
  Hecho cuando: pasa «una tabla de saldo no la escribe la aplicación» y 02 dice la clase nueva.
- [ ] T12 La lista de lo que sale solo por una puerta admite libros y saldos, y les quita la escritura directa. Necesita: T11. Cumple: RNF-PRI-01, RF-NEG-05.
  Hecho cuando: pasa «la aplicación no lee ni escribe un libro de la lista» y 02 lo dice en BD-05.
- [ ] T13 Los motivos: `motivo_de_fabrica`, `motivo_de_caja` y `nombre_de_motivo`, sus puertas y las semillas del Perú, en `semillas-de-gestion.ts`. Necesita: T9. Cumple: RF-CAJ-03, RF-REG-01, RNF-CFG-01, RNF-PRI-01.
  Hecho cuando: pasan «RF-CAJ-03: un motivo apagado ya no se ofrece», «RF-CAJ-03: uno usado no se elimina» y «RNF-PRI-01: vaciar un nombre de motivo no toca cifras».
- [ ] T14 `movimiento_de_caja` y `saldo_de_turno`, con sus disparadores (turno abierto, medio que cae en la caja, motivo activo, la anulación) y sus índices. Necesita: T10, T12, T13. Cumple: RF-CAJ-03, RF-CON-01, RNF-INT-05.
  Hecho cuando: pasan «RF-CAJ-03: no se anula dos veces» y «RNF-INT-05: el saldo es el fondo más la suma».
- [ ] T15 `conteo`, `aviso_de_diferencia` y `nota` (si Gastos no la creó), con sus `check` y el disparador diferido del cierre. Necesita: T14. Cumple: RF-CAJ-04, RNF-PRI-01.
  Hecho cuando: pasan «RF-CAJ-04: no se deja más de lo contado» y «RF-CAJ-04: una diferencia sobre la tolerancia lleva nota y aviso».
- [ ] T16 Los otros cinco permisos de la caja como filas de identidad, en una migración común. Necesita: T7. Cumple: RF-NEG-05.
  Hecho cuando: pasa «RF-NEG-05: cada fila de la tabla, por rol y por sede» en la base.
- [ ] T17 Las pruebas de las puertas, que fallan, con un cobro y un pago de prueba. Necesita: T15, T16. Cumple: RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-07.
  Hecho cuando: las pruebas existen, nombran su código y fallan por lo que falta.
- [ ] T18 `abrir_turno`: la traba, la regla leída después del candado, lo propuesto, el aporte con su asiento, lo que pasa sin asiento y CV057 si otro abrió y cerró. Necesita: T6, T17. Cumple: RF-CAJ-02, RF-CAJ-07, RF-CON-01.
  Hecho cuando: pasan los casos de RF-CAJ-02 en la base.
- [ ] T19 `anotar_entrada` y `anotar_salida`, con el saldo que cambia solo si alcanza. Necesita: T18. Cumple: RF-CAJ-03, RF-CON-01, RNF-DIS-02.
  Hecho cuando: pasan «RF-CAJ-03: la salida de S/ 15 con su motivo» y «RF-CAJ-03: S/ 150 con S/ 120 no se guarda».
- [ ] T20 `anular_movimiento`. Necesita: T19. Cumple: RF-CAJ-03, RF-CON-01.
  Hecho cuando: pasa «RF-CAJ-03: anular deja los dos registros».
- [ ] T21 `contar` y `cerrar_turno`: las versiones, CV057, el conteo del cierre, la diferencia y lo guardado con su asiento, el aviso y la tarjeta que se retira. Necesita: T19. Cumple: RF-CAJ-04, RF-CON-01, RNF-INT-01.
  Hecho cuando: pasan los casos de RF-CAJ-04 en la base.
- [ ] T22 `llevar_la_caja` y `marcar_diferencia_vista`. Necesita: T21. Cumple: RF-CAJ-07, RF-CAJ-04.
  Hecho cuando: pasan «RF-CAJ-07: apagada de fábrica» y «RF-CAJ-07: prenderla a media jornada no toca lo de antes».
- [ ] T23 Lo que usan otras funciones: `caja_para_cobrar`, `anotar_en_caja`, `hubo_turno_en_la_jornada` y `hay_turno_abierto`. Necesita: T21. Cumple: RF-CAJ-02, RF-CAJ-03, RF-CAJ-05.
  Hecho cuando: pasan «RF-CAJ-05: un cobro con la caja cerrada pide abrir la siguiente» y «RF-CAJ-07: apagada, un gasto en efectivo no toca ninguna caja».
- [ ] T24 Las puertas para leer, con el alcance de cada quien y la membresía automática. Necesita: T21. Cumple: RF-CAJ-04, RF-CAJ-05, RF-NEG-05.
  Hecho cuando: pasan «RF-NEG-05: fuera de su alcance no la ve» y «RF-CAJ-05: sin cerrar, el día sale incompleto».
- [ ] T25 Lo oculto y el `op_id`: la repetición solo para quien la hizo, la huella firmada y ningún monto en un error. Necesita: T23, T24. Cumple: RF-CAJ-04, RNF-DIS-02, RNF-PRI-01.
  Hecho cuando: pasan «RF-CAJ-04: oculto, no lo recibe en ninguna respuesta ni error» y «RNF-DIS-02: el `op_id` de otra persona no responde nada».
- [ ] T26 Las carreras en PostgreSQL real: dos aperturas, dos salidas de S/ 80 con S/ 120, cobrar mientras se cierra, apagar mientras se abre y el mismo `op_id` a la vez. Necesita: T25. Cumple: RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-07, RNF-DIS-02.
  Hecho cuando: las pruebas C pasan sin bloqueos mutuos.
- [ ] T27 La prueba que compara cada saldo con su suma, y el cuadre de cada día. Necesita: T21. Cumple: RNF-INT-05, RF-CON-01, RNF-INT-01.
  Hecho cuando: pasan «RNF-INT-05: el saldo es igual a la suma» y «RF-CON-01: cada día cuadra».
- [ ] T28 `pago`, `anulacion_de_pago` y las líneas del asiento salen solo por puertas. Necesita: T12. Cumple: RF-CAJ-04, RNF-PRI-01.
  Hecho cuando: pasa «la aplicación no lee directo un pago» y Gastos sigue pasando sus pruebas.
- [ ] T29 Los contratos de la caja, con el importe como texto. Cumple: RF-CAJ-02, RF-CAJ-03, RF-CAJ-04.
  Hecho cuando: pasan las pruebas de los contratos.
- [ ] T30 Las rutas bajo `/api/tesoreria/caja`, cada rechazo con qué pasó y qué hacer. Necesita: T25, T29. Cumple: RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-07, RNF-USA-01.
  Hecho cuando: pasan los casos R de la tabla de pruebas del plan.
- [ ] T31 Los textos de la caja en es-PE, de usted, con «lo que debe haber» o «lo esperado» elegido con la skill `textos`. Cumple: RNF-USA-01, RNF-CFG-01.
  Hecho cuando: cada texto de la especificación tiene su clave y `pnpm verificar` pasa.
- [ ] T32 Las bases y el glosario: 02 (el sello, la tabla de cajas y el `op_id`), 05 y el glosario con punto de venta y llevar la caja. Necesita: T30. Cumple: RF-CON-01.
  Hecho cuando: cada cambio tiene su nota y su fecha, y `pnpm verificar` pasa.

Entrega 2, las pantallas:

- [ ] T33 La caja de hoy: abrirla con el monto propuesto y su cuenta a la vista. Necesita: T30, T31. Cumple: RF-CAJ-02, RNF-USA-01.
  Hecho cuando: la pantalla abre la caja y muestra «Debe haber en la caja», en claro y en oscuro.
- [ ] T34 Anotar lo que entra y lo que sale, y anular. Necesita: T33. Cumple: RF-CAJ-03.
  Hecho cuando: la pantalla anota una salida con su motivo y la anula.
- [ ] T35 Contar y cerrar: lo contado, lo que se deja, la explicación y CV057. Necesita: T34. Cumple: RF-CAJ-04.
  Hecho cuando: la pantalla cierra con y sin diferencia, y muestra la cuenta nueva si cambió.
- [ ] T36 Lo escrito a salvo sin internet, con su `op_id`. Necesita: T35. Cumple: RNF-DIS-02, RNF-USA-01.
  Hecho cuando: sin red la pantalla lo dice, y lo escrito sigue ahí y se envía una sola vez.
- [ ] T37 Las cajas anteriores en una tabla y su ficha. Necesita: T35. Cumple: RF-CAJ-04, RF-CAJ-05.
  Hecho cuando: la tabla va por cursor y cada ficha dice quién abrió y cerró, lo contado y la diferencia.
- [ ] T38 Las diferencias por ver en el inicio de la dueña. Necesita: T37. Cumple: RF-CAJ-02, RF-CAJ-04.
  Hecho cuando: una diferencia sale al entrar y deja de salir al marcarla vista.
- [ ] T39 Ajustes, reglas de la tienda: llevar la caja, la tolerancia, quién ve lo que debe haber y los motivos. Necesita: T33. Cumple: RF-CAJ-07, RF-REG-01.
  Hecho cuando: la dueña cambia cada regla y, con la caja apagada, ninguna pantalla la nombra.
- [ ] T40 El recorrido completo: abrir, anotar una salida y cerrar sin ayuda, en la computadora, en claro y en oscuro. Necesita: T36, T38, T39. Cumple: RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RNF-USA-01.
  Hecho cuando: la prueba de pantalla del recorrido pasa.
