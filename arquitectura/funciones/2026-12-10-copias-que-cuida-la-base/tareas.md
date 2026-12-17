# Tareas: Copias que cuida la base

Autor: FE
Fecha: 2026-12-10

Las tareas siguen las solicitudes S1 a S7 del plan. La S0 es esta. Cada tarea
empieza por su prueba que falla.

## S1: la regla y su revisión

- [x] T1 Prueba de la etiqueta de clase: una copia sin declarar, con clave, mismo nombre y tipo, hace fallar la revisión. Cumple: BD-13.
  Hecho cuando: la prueba falla antes del código y pasa después, con su control con etiqueta. (hecha por FE, 2026-12-16)
- [x] T2 Revisar que la etiqueta esté bien escrita y su origen exista. Necesita: T1. Cumple: BD-13.
  Hecho cuando: una etiqueta mal escrita o con origen inexistente hace fallar la revisión. (hecha por FE, 2026-12-16)
- [x] T3 Revisar copias amarradas por clave y por disparador. Necesita: T2. Cumple: BD-03.
  Hecho cuando: una clave ausente, sin validar o que apunta a otra columna, y un disparador ausente o apagado, hacen fallar la revisión. (hecha por FE, 2026-12-16)
- [x] T4 Revisar la copia para mostrar y la palabra «copia de» sin etiqueta. Necesita: T2. Cumple: BD-13.
  Hecho cuando: una copia para mostrar en un índice, un check, una política o una clave falla, y «copia de» sin etiqueta falla. (hecha por FE, 2026-12-16)
- [x] T5 Lista cerrada de copias pendientes, que falla si una entrada ya cumple. Necesita: T3, T4. Cumple: BD-03.
  Hecho cuando: la prueba de una entrada ya resuelta falla la revisión y la base recién migrada pasa con la lista. (hecha por FE, 2026-12-16)
- [x] T6 Lista cerrada de suscripciones a otro módulo, con el cambio de `05-modulos.md`. Necesita: T3. Cumple: BD-03.
  Hecho cuando: un disparador de una tabla del núcleo que ejecuta una función de otro módulo fuera de la lista hace fallar la revisión, y 05 dice la excepción. (hecha por FE, 2026-12-16)
- [x] T7 Migración `copias_regla` con la clase de cada copia en su comentario. Necesita: T5. Cumple: BD-13.
  Hecho cuando: la prueba «la explicación de cada copia de la base dice su clase» pasa. (hecha por FE, 2026-12-16)
- [x] T8 Poner la regla en `02-base-de-datos.md`, la pregunta en `06` y los recuentos de «diecinueve» (`CLAUDE.md`, `bases/LEEME.md`). Necesita: T7. Cumple: BD-13.
  Hecho cuando: `pnpm verificar` y `npm run verificar` pasan y la revisión de funciones acepta la regla. (hecha por FE, 2026-12-16)

## S2: la hora de cierre

- [ ] T9 Prueba: cambiar una cara cerrada no atrasa su anonimización. Cumple: RF-TAL-20.
  Hecho cuando: la prueba falla antes de la migración.
- [ ] T10 Migración `lo_publico_cerrado_en`: columna, relleno, anonimización e índice. Necesita: T9. Cumple: RF-TAL-20.
  Hecho cuando: la prueba pasa y las pruebas de anonimización de hoy pasan sin cambios.

## S3: la cara pública al instante

- [ ] T11 Pruebas de situación: cerrar, pausar y retirar con un `UPDATE` directo, y la cara visible a mano con aviso cerrado. Cumple: RF-TAL-23, RF-TAL-04.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T12 Función `situacion_publica`, disparador del aviso y comprobación diferida. Necesita: T11. Cumple: RF-TAL-23.
  Hecho cuando: las pruebas de T11 pasan y una prueba recorre todos los valores del `check` de situación.
- [ ] T13 Pruebas de datos copiados: puesto, tareas, opciones, distrito del local publicado y borrador distinto. Necesita: T10. Cumple: RF-TAL-07.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T14 Columna `establecimiento_id`, `lo_publico_de` y el disparador que pone los datos copiados. Necesita: T13. Cumple: RF-TAL-07.
  Hecho cuando: las pruebas de T13 pasan y las de publicar de hoy pasan sin cambios.
- [ ] T15 Pruebas de nombre: cambiarlo cambia todos los avisos, abiertos y cerrados; la persona natural queda sin nombre. Necesita: T14. Cumple: RF-TAL-04, RF-TAL-07.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T16 Disparadores de `nucleo.tenant` y `nucleo.establecimiento` con el candado por negocio. Necesita: T15, T6. Cumple: RF-TAL-04, RF-TAL-07.
  Hecho cuando: las pruebas de T15 pasan y la lista de suscripciones los trae.
- [ ] T17 Prueba de carrera en el motor real: nombre y cierre a la vez, en los dos órdenes, con su control sin candado. Necesita: T16. Cumple: RF-TAL-04.
  Hecho cuando: la cara queda con el nombre nuevo y cerrada en los dos órdenes, y el control sin candado falla.
- [ ] T18 Prueba de carrera: cambiar el local mientras se publica de nuevo. Necesita: T16. Cumple: RF-TAL-07.
  Hecho cuando: la cara queda con el distrito nuevo.
- [ ] T19 Prueba de disparadores encendidos siempre y funciones sin ejecución para la aplicación. Necesita: T16. Cumple: BD-14.
  Hecho cuando: la prueba pasa. Se corre `/revision-adversaria` y sus hallazgos reproducibles se corrigen.

## S4: la cancelación del negocio

- [ ] T20 Pruebas: cancelación a nombre de otro negocio se rechaza; una sola hora; el orden por reloj de la cola se mantiene. Cumple: RF-TAL-14, BD-03.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T21 Migración `cancelacion_del_negocio_amarrada`: inventario, clave, disparador y `clock_timestamp()` en la entrevista. Necesita: T20. Cumple: RF-TAL-14.
  Hecho cuando: las pruebas pasan, la migración con filas sucias falla con la cuenta y un ejemplo, y la carrera de cancelaciones de hoy pasa. Se corre `/revision-adversaria`.

## S5: reportes en su caso y gravedad

- [ ] T22 Pruebas: un reporte no entra al caso de otro aviso ni de otro negocio, en `reporte_de_aviso` y `reportes_del_dia`. Cumple: RF-TAL-17, BD-03.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T23 Migración `reportes_en_su_caso`: inventario y claves compuestas. Necesita: T22. Cumple: RF-TAL-17.
  Hecho cuando: las pruebas de T22 pasan.
- [ ] T24 Pruebas: la cola ordena con la gravedad de hoy de cada motivo, y con basura en la columna nada cambia. Necesita: T23. Cumple: RF-TAL-06, RF-TAL-17.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T25 Función `gravedad_del_caso`, y `cola_del_equipo` y `reportar_aviso` que la usan. Necesita: T24. Cumple: RF-TAL-06.
  Hecho cuando: las pruebas de T24 pasan y `reportar.test.ts` lee la gravedad calculada, dicho en su comentario.
- [ ] T26 Medir la cola con 5 000 casos y 600 reportes cada uno. Necesita: T25. Cumple: RF-TAL-06.
  Hecho cuando: el tiempo medido está en la solicitud y cabe en lo que dice el plan, o se decide el plan B. Se corre `/revision-adversaria`.

## S6: acceso y oficios

- [ ] T27 Pruebas: invitación con otra cuenta se rechaza y con la misma responde igual; silencio, lectura de la postulación, segundo paso y aviso de la postulación rechazan lo ajeno. Cumple: BD-03, RNF-SEG-01.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T28 Migración `copias_de_acceso`: inventario, claves compuestas y disparador de silencio. Necesita: T27. Cumple: RNF-SEG-01.
  Hecho cuando: las pruebas de T27 pasan y la lista de pendientes queda vacía.
- [ ] T29 Pruebas de oficios: un oficio nuevo no activo se rechaza y un perfil con oficio retirado se guarda. Cumple: RF-TAL-08, RF-TAL-10.
  Hecho cuando: las pruebas fallan antes del código.
- [ ] T30 Migración `oficios_del_perfil` y la nota en la skill `sin-conexion`. Necesita: T29. Cumple: RF-TAL-10.
  Hecho cuando: las pruebas pasan y `pnpm verificar` y `npm run verificar` pasan. Se corre `/revision-adversaria`.

## S7: quitar la columna vieja

- [ ] T31 Quitar `gravedad` y su índice, con `-- contraer:`. Necesita: T26. Cumple: RF-TAL-06.
  Hecho cuando: una versión corrió sin leerla ni escribirla, la prueba de basura se retiró con la columna y `pnpm verificar` pasa.
