# R8 Cerrar un aviso le responde a quien esperaba: las tareas

Autor: FE
Fecha: 2026-12-08

Cinco solicitudes a `main`, una a la vez, en el orden del plan (decisión 11).
Cada tarea empieza por la prueba que falla y cabe en un commit.

## Solicitud 1: la maqueta y el prototipo (talento.coddvisor.com)

- [ ] T1 Maqueta, cerrar desde el negocio (`prototipos/talento-rediseno/negocio.js`):
  el diálogo pregunta el motivo con dos respuestas, cuenta solo a quienes
  siguen sin respuesta, dice que Me interesa sigue, y en el modo corregir dice
  que nadie recibe nada, hasta qué día tiene y que no le cuesta. Sin
  «Deshacer». Cumple: RF-TAL-23.
  Hecho cuando: la maqueta muestra el diálogo en los dos motivos, con los
  textos de la especificación, y ningún «Deshacer» al cerrar.
- [ ] T2 Maqueta, Mis avisos y Me interesa: «Venció el {fecha}», «Lo está
  corrigiendo: publíquelo antes del {fecha} y no gasta», «Ya no lo voy a
  publicar», «{n} siguen esperando su respuesta», y Para la próxima y Esta vez
  no después de Me interesa. Necesita: T1. Cumple: RF-TAL-23, RF-TAL-12, RF-TAL-05.
  Hecho cuando: cada línea se ve en un aviso de muestra de cada caso.
- [ ] T3 Maqueta, lado de la persona (`prototipos/talento-rediseno/persona.js`):
  «El negocio cerró este aviso», «Este aviso terminó su plazo», «El negocio
  está corrigiendo este aviso», lo aceptado frente a lo de ahora, avisos
  parecidos, retirar también lo cerrado y postular otra vez.
  Cumple: RF-TAL-23, RF-TAL-08.
  Hecho cuando: cada lectura se ve en una postulación de muestra.
- [ ] T4 Prototipo, la lectura por la hora (`prototipos/talento/almacen.js`):
  la postulación sin respuesta de un aviso vencido o fuera del plazo para
  corregir se lee terminada y no ocupa cupo, sin nada que corra.
  `D.parametros.diasParaCorregir: 10`. Cumple: RF-TAL-23.
  Hecho cuando: con el reloj movido, la red de pantallas visita una
  postulación «terminó su plazo» y el cupo de esa persona baja.
- [ ] T5 Prototipo, cerrar y volver a publicar (`almacen.js`): cerrar por
  motivo, terminar lo que se corrige, volver a publicar gratis dentro del
  plazo conservando sus fechas, renovar fuera de él fijando lo que se leía, y
  volver a postular. Necesita: T4. Cumple: RF-TAL-23, RF-TAL-05, RF-TAL-08.
  Hecho cuando: una visita nueva de la red recorre cerrar para corregir,
  volver a publicar sin gastar y postular otra vez tras un cierre.
- [ ] T6 Prototipo, la salida de Me interesa (`almacen.js`): Para la próxima y
  Esta vez no después de Me interesa, con su motivo, cancelando la entrevista
  vigente. Necesita: T4. Cumple: RF-TAL-12.
  Hecho cuando: una visita de la red responde Esta vez no a alguien en Me
  interesa y su entrevista queda cancelada.
- [ ] T7 Prototipo, pantallas del negocio (`app.js`, `datos.js`):
  `confirmarCierre` pide el motivo, `siguenEnElAviso` cuenta solo a quienes no
  tienen respuesta, el aviso sale sin «Deshacer», y Mis avisos muestra las
  líneas de T2. Necesita: T2, T5, T6. Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: las capturas lado a lado de `comparar-talento.mjs` coinciden
  con la maqueta en el diálogo y en Mis avisos.
- [ ] T8 Prototipo, pantallas de la persona (`app.js`, `datos.js`): las tres
  lecturas, lo aceptado frente a lo de ahora, avisos parecidos y retirar lo
  cerrado. Necesita: T3, T5. Cumple: RF-TAL-23, RF-TAL-08.
  Hecho cuando: las capturas lado a lado coinciden con la maqueta en Mis
  postulaciones.
- [ ] T9 Prototipo, la revisión entera: la red de pantallas anotada de nuevo,
  las palabras, el ámbar y `prototipos/talento/rediseno-que-falta.md` al día.
  Necesita: T7, T8. Cumple: RF-TAL-23.
  Hecho cuando: `npm run verificar` en `sistema/` y `pnpm verificar` en la raíz
  pasan.

## Solicitud 2: la base, lo que se lee y la salida de Me interesa

- [ ] T10 El plazo para corregir: la columna `aviso_publicado.corregir_hasta`
  con sus tres reglas y la política `talento.dias_para_corregir` (10, todo
  país, con fecha). Prueba primero: `avisos-estados-imposibles.test.ts` suma
  un plazo en un aviso visible y un plazo después del vencimiento.
  Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas nuevas pasan y `revisor-de-base` no deja
  hallazgos abiertos.
- [ ] T11 Las situaciones `aviso_cerrado` y `aviso_vencido`, sus
  transiciones (`quien = 'aviso'`, y la persona hacia `retirada`) y
  `empleo.postulacion_a_la_vista`. Prueba primero: `cupo-al-terminar.test.ts`,
  «vence solo: se lee terminó su plazo, sin trabajo». Necesita: T10.
  Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T12 El cupo con el fin del aviso: `cupo_ocupado` y `se_libera_en`.
  Prueba primero: `cupo-al-terminar.test.ts`, «vence solo libera el cupo» y
  «fuera del plazo para corregir libera el cupo». Necesita: T11.
  Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas pasan y las de RF-TAL-15 siguen pasando.
- [ ] T13 Lo que lee la persona: `mis_postulaciones` y `mi_postulacion`
  devuelven la lectura a la vista y hasta cuándo se corrige. Prueba primero:
  `cerrar-un-aviso.test.ts`, «la persona ve que el negocio lo está
  corrigiendo». Necesita: T11. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T14 El negocio no le responde a lo que ya se lee cerrado:
  `responder` da CV094 y `leer_postulaciones` no ofrece toques sobre eso.
  Prueba primero: `cerrar-un-aviso.test.ts`, «lo que ya se lee cerrado no
  recibe respuesta». Necesita: T11. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T15 La salida de Me interesa: `me_interesa → para_la_proxima` y
  `me_interesa → esta_vez_no` para el negocio, con su motivo, y la entrevista
  vigente cancelada en la misma operación. Prueba primero:
  `salida-de-me-interesa.test.ts`. Necesita: T14. Cumple: RF-TAL-12.
  Hecho cuando: esa prueba pasa, y el celular deja de entregarse.
- [ ] T16 Retirar con lo que vio la persona: `retirar_postulacion(op_id, id,
  desde)`, también lo cerrado, y su ruta. Prueba primero: «se retira una
  postulación cerrada» y «si ya cambió, responde cómo está». Necesita: T11.
  Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas pasan.
- [ ] T17 `arquitectura/modulos/empleo.md` al día con las columnas, las
  transiciones y las puertas de esta solicitud. Necesita: T12, T13, T15, T16.
  Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: `pnpm verificar` pasa.

## Solicitud 3: la base, cerrar con motivo y corregir

- [ ] T18 Una sola cuenta para la confirmación: `empleo.vista_del_cierre`
  con el predicado de `postulacion_a_la_vista`. Prueba primero:
  `cerrar-un-aviso.test.ts`, «la confirmación dice cinco». Necesita: T17.
  Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T19 `empleo.cerrar_aviso(op_id, aviso, motivo, desde)`: si terminó, las
  enviadas pasan a `aviso_cerrado`; si se corrige, fija `corregir_hasta`
  (nunca después del vencimiento). Permiso, después `op_id`, después `desde`.
  Prueba primero: «cinco pasan y dos siguen», «cerrar para corregir no cambia
  ninguna» y «el mismo op_id cierra una vez». Necesita: T18.
  Cumple: RF-TAL-23.
  Hecho cuando: las tres pruebas pasan.
- [ ] T20 Terminar lo que se corrige: `cerrar_aviso` con «terminó» sobre un
  aviso con el plazo abierto vacía `corregir_hasta` y les avisa a las
  enviadas. Prueba primero: «el negocio decide no publicarlo y el cierre llega
  en ese momento». Necesita: T19. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T21 Me interesa sigue con el aviso cerrado o vencido:
  `proponer_entrevista`, `aceptar_entrevista` y `contacto_de_postulacion`.
  Prueba primero: «con el aviso cerrado, el negocio escribe y propone una
  entrevista, y llega», y «el pausado por el RUC sigue rechazando».
  Necesita: T19. Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas pasan.
- [ ] T22 `postular` lee la cara pública trabada (`for share`). Prueba
  primero: `carreras/postular-y-cerrar-a-la-vez.test.ts`, «la sexta persona
  entra al cierre o recibe que el aviso ya no recibe postulaciones».
  Necesita: T19. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa sobre PostgreSQL 17.
- [ ] T23 Las carreras del cierre: `cerrar-a-la-vez`, `retirar-y-cerrar-a-la-vez`
  y `responder-y-cerrar-a-la-vez`, en `aplicaciones/servidor/pruebas/carreras/`.
  Necesita: T19, T20. Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: las tres pasan sobre PostgreSQL 17.
- [ ] T24 Las rutas: `GET /api/talento/avisos/{id}/cierre` y
  `POST /api/talento/avisos/{id}/cerrar` con motivo y `desde`, y sus contratos.
  Prueba primero: `aplicaciones/servidor/pruebas/cerrar-un-aviso.test.ts`
  (contratos, permiso por local y sin caché). Necesita: T20. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T25 La revisión adversaria de esta solicitud y `empleo.md` al día.
  Necesita: T21, T22, T23, T24. Cumple: RF-TAL-23.
  Hecho cuando: `/revision-adversaria` no deja hallazgos confirmados abiertos
  y `pnpm verificar` pasa.

## Solicitud 4: la base, volver a publicar, volver a postular y lo aceptado

- [ ] T26 `empleo.exponer_aviso_hasta` y `empleo.fijar_lo_que_se_leia`, con
  `exponer_aviso` como envoltorio. Prueba primero:
  `avisos-estados-imposibles.test.ts`, «un aviso no vuelve a la vista sin
  fijar lo que se leía». Necesita: T25. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T27 `publicar_aviso` con el camino gratis: dentro del plazo para corregir
  y sin cola del equipo no gasta y conserva `vence_en` y `publicado_en`; fuera
  de él, renueva y fija lo que se leía. Prueba primero:
  `volver-a-publicar.test.ts`, «corregido dentro del plazo no gasta» y «fuera
  del plazo gasta una renovación». Necesita: T26. Cumple: RF-TAL-05, RF-TAL-23.
  Hecho cuando: las dos pruebas pasan.
- [ ] T28 Volver a postular: el índice único parcial y CV060 en `postular`.
  Prueba primero: `volver-a-publicar.test.ts`, «vuelve a postular quien
  recibió el cierre sin respuesta; a quien le respondieron, no». Necesita: T27.
  Cumple: RF-TAL-08.
  Hecho cuando: esa prueba pasa.
- [ ] T29 El linaje de cada opción: `linaje_id` en `aviso_opcion` y en
  `opcion_publicada`, con su propio id en las filas que existen. Prueba
  primero: `avisos-estados-imposibles.test.ts`, «dos linajes activos iguales
  en un aviso». Necesita: T25. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T30 `guardar_aviso` recibe de qué opción viene cada una (`vieneDe`), la
  versión guarda también el oficio y el distrito, y cambian la ruta y el
  contrato de guardar. Prueba primero: «una opción corregida conserva su
  linaje». Necesita: T29. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T31 Lo aceptado frente a lo de ahora en `mi_postulacion`: el puesto, las
  tareas, el lugar y su opción por linaje, el sueldo como importe con su
  moneda, y «su opción ya no está». Prueba primero: `lo-que-acepto.test.ts`
  (sueldo cambiado, tareas cambiadas, opción borrada y opciones reordenadas).
  Necesita: T30. Cumple: RF-TAL-23.
  Hecho cuando: las cuatro pruebas pasan.
- [ ] T32 La carrera `publicar-corregido-a-la-vez`. Necesita: T27.
  Cumple: RF-TAL-05, RF-TAL-23.
  Hecho cuando: pasa sobre PostgreSQL 17, con una sola versión nueva y ninguna
  publicación gastada.
- [ ] T33 La revisión adversaria de esta solicitud y `empleo.md` al día.
  Necesita: T28, T31, T32. Cumple: RF-TAL-23, RF-TAL-05, RF-TAL-08.
  Hecho cuando: `/revision-adversaria` no deja hallazgos confirmados abiertos
  y `pnpm verificar` pasa.

## Solicitud 5: el servidor y la web

- [ ] T34 Cuántas siguen esperando: `empleo.quienes_esperan` (hasta 50 avisos)
  y `GET /api/talento/avisos` con `corregirHasta`, `quienesEsperan` y el id de
  cada opción. Prueba primero: «el número baja cuando el negocio responde a
  Me interesa». Necesita: T33. Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: esa prueba pasa.
- [ ] T35 Avisos parecidos: `GET /api/talento/publico/avisos?oficio=`, del
  mismo oficio en el mismo país, con su copia en el borde por oficio. Prueba
  primero: «filtra por oficio y no cruza de país». Necesita: T33.
  Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa.
- [ ] T36 Web, cerrar (`editar-aviso.tsx`): el motivo, la vista previa que
  dice a cuántas y qué leen, el botón que dice lo que hace y el número real
  al terminar, sin «Deshacer»; los textos en `talento.json`. Prueba primero:
  `pruebas-e2e/cerrar-un-aviso.e2e.ts`. Necesita: T34. Cumple: RF-TAL-23.
  Hecho cuando: la prueba de punta a punta pasa: una persona sin ayuda cierra
  para corregir y lee que nadie recibe nada y que no le cuesta.
- [ ] T37 Web, Mis avisos (`avisos.tsx`): vencido, corrigiendo hasta,
  «Ya no lo voy a publicar» y siguen esperando; las postulaciones se ven si el
  aviso tiene cara pública, también en borrador. Necesita: T36.
  Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: su prueba de pantalla muestra cada línea.
- [ ] T38 Web, la lista del negocio (`postulaciones.tsx`, `postulaciones.ts`):
  las dos situaciones nuevas sin toques, y Para la próxima y Esta vez no
  después de Me interesa. Necesita: T34. Cumple: RF-TAL-12, RF-TAL-23.
  Hecho cuando: su prueba de pantalla responde a alguien en Me interesa.
- [ ] T39 Web, Mis postulaciones (`mis-postulaciones.tsx`): las tres lecturas,
  avisos parecidos, lo aceptado frente a lo de ahora y retirar con lo que vio.
  Necesita: T35. Cumple: RF-TAL-23, RF-TAL-08.
  Hecho cuando: su prueba de pantalla muestra cada lectura y lo aceptado.
- [ ] T40 La revisión de pantallas a 375 px en claro y en oscuro, y la sección
  «Lo que se decidió en R8» en `empleo.md`. Necesita: T37, T38, T39.
  Cumple: RF-TAL-23.
  Hecho cuando: `revisor-de-pantallas` no deja hallazgos abiertos y
  `pnpm verificar` pasa.
