# R8 Cerrar un aviso le responde a quien esperaba: las tareas

Autor: FE
Fecha: 2026-12-08

Cinco solicitudes a `main`, una a la vez, en el orden del plan (decisión 11).
Cada tarea empieza por la prueba que falla y cabe en un commit. T12 y T23
nacieron el 9-dic-2026 con la revisión de la base; las que siguen corrieron
su número.

La solicitud 1 no toca la base y puede ir cuando quiera. Las solicitudes 2 a
5 empiezan cuando las solicitudes 1 a 6 de R10 estén en `main`, y parten de
lo que dejan (decisión 14 del plan).

## Solicitud 1: la maqueta y el prototipo (talento.coddvisor.com)

- [x] T1 Maqueta, cerrar desde el negocio (`prototipos/talento-rediseno/negocio.js`):
  el diálogo pregunta el motivo con dos respuestas, cuenta solo a quienes
  siguen sin respuesta, dice que Me interesa sigue, y en el modo corregir dice
  que nadie recibe nada, hasta qué día tiene y que no le cuesta. Sin
  «Deshacer». Cumple: RF-TAL-23.
  Hecho cuando: la maqueta muestra el diálogo en los dos motivos, con los
  textos de la especificación, y ningún «Deshacer» al cerrar. (hecha por FE, 2026-12-09)
- [x] T2 Maqueta, Mis avisos y Me interesa: «Venció el {fecha}», «Lo está
  corrigiendo: publíquelo antes del {fecha} y no gasta», «Ya no lo voy a
  publicar», «{n} siguen esperando su respuesta», y Para la próxima y Esta vez
  no después de Me interesa. Necesita: T1. Cumple: RF-TAL-23, RF-TAL-12, RF-TAL-05.
  Hecho cuando: cada línea se ve en un aviso de muestra de cada caso. (hecha por FE, 2026-12-09)
- [x] T3 Maqueta, lado de la persona (`prototipos/talento-rediseno/persona.js`):
  «El negocio cerró este aviso», «Este aviso terminó su plazo», «El negocio
  está corrigiendo este aviso», lo aceptado frente a lo de ahora, avisos
  parecidos, retirar también lo cerrado y postular otra vez.
  Cumple: RF-TAL-23, RF-TAL-08.
  Hecho cuando: cada lectura se ve en una postulación de muestra. (hecha por FE, 2026-12-09)
- [x] T4 Prototipo, la lectura por la hora (`prototipos/talento/almacen.js`):
  la postulación sin respuesta de un aviso vencido o fuera del plazo para
  corregir se lee terminada y no ocupa cupo, sin nada que corra.
  `D.parametros.diasParaCorregir: 10`. Cumple: RF-TAL-23.
  Hecho cuando: con el reloj movido, la red de pantallas visita una
  postulación «terminó su plazo» y el cupo de esa persona baja. (hecha por FE, 2026-12-09)
- [x] T5 Prototipo, cerrar y volver a publicar (`almacen.js`): cerrar por
  motivo, terminar lo que se corrige, volver a publicar gratis dentro del
  plazo conservando sus fechas, renovar fuera de él fijando lo que se leía, y
  volver a postular. Necesita: T4. Cumple: RF-TAL-23, RF-TAL-05, RF-TAL-08.
  Hecho cuando: una visita nueva de la red recorre cerrar para corregir,
  volver a publicar sin gastar y postular otra vez tras un cierre. (hecha por FE, 2026-12-09)
- [x] T6 Prototipo, la salida de Me interesa (`almacen.js`): Para la próxima y
  Esta vez no después de Me interesa, con su motivo, cancelando la entrevista
  vigente igual que la cancela el negocio. Necesita: T4. Cumple: RF-TAL-12.
  Hecho cuando: una visita de la red responde Esta vez no a alguien en Me
  interesa y su entrevista queda cancelada. (hecha por FE, 2026-12-09)
- [x] T7 Prototipo, pantallas del negocio (`app.js`, `datos.js`):
  `confirmarCierre` pide el motivo, `siguenEnElAviso` cuenta solo a quienes no
  tienen respuesta, el aviso sale sin «Deshacer», y Mis avisos muestra las
  líneas de T2. Necesita: T2, T5, T6. Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: las capturas lado a lado de `comparar-talento.mjs` coinciden
  con la maqueta en el diálogo y en Mis avisos. (hecha por FE, 2026-12-09)
- [x] T8 Prototipo, pantallas de la persona (`app.js`, `datos.js`): las tres
  lecturas, lo aceptado frente a lo de ahora, avisos parecidos y quitar de su
  lista lo cerrado sin perder volver a postular. Necesita: T3, T5.
  Cumple: RF-TAL-23, RF-TAL-08.
  Hecho cuando: las capturas lado a lado coinciden con la maqueta en Mis
  postulaciones. (hecha por FE, 2026-12-09)
- [x] T9 Prototipo, la revisión entera: la red de pantallas anotada de nuevo,
  las palabras, el ámbar y `prototipos/talento/rediseno-que-falta.md` al día.
  Necesita: T7, T8. Cumple: RF-TAL-23.
  Hecho cuando: `npm run verificar` en `sistema/` y `pnpm verificar` en la raíz
  pasan. (hecha por FE, 2026-12-09)

## Solicitud 2: la base, lo que se lee y la salida de Me interesa

- [x] T10 El plazo para corregir: la columna `aviso_publicado.corregir_hasta`
  con sus tres reglas y la política `talento.dias_para_corregir` (10, todo
  país, con fecha). Prueba primero: `avisos-estados-imposibles.test.ts` suma
  un plazo en un aviso visible y un plazo después del vencimiento.
  Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas nuevas pasan y `revisor-de-base` no deja
  hallazgos abiertos. (hecha por FA, 2026-12-22)
- [x] T11 Las situaciones `aviso_cerrado` y `aviso_vencido`, sus
  transiciones (`quien = 'aviso'`, que `transicion_quien_valido` admite desde
  ahora) y `empleo.postulacion_a_la_vista`, que deja fuera lo `eliminado`
  (lo vaciado y lo olvidado, desde R10). Prueba primero:
  `cupo-al-terminar.test.ts`, «vence solo: se lee terminó su plazo, sin
  trabajo». Necesita: T10. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa. (hecha por FA, 2026-12-20)
- [x] T12 La base hace cumplir los pasos (decisión 12): el disparador
  `before update of situacion` sobre `empleo.postulacion`, encendido siempre,
  que exige el par en `empleo.transicion` y el motivo cuando el paso lo pide;
  los pasos hacia `olvidada` en el catálogo, y `desde` y `hacia` revisados
  contra la lista de situaciones. Prueba primero:
  `postulaciones-estados-imposibles.test.ts`, «de Esta vez no a enviada se
  rechaza en la tabla» y «Esta vez no sin motivo se rechaza». Necesita: T11.
  Cumple: RF-TAL-12, RF-TAL-23.
  Hecho cuando: las dos pruebas pasan y todas las de RF-TAL-08 a RF-TAL-16
  siguen pasando. (hecha por FA, 2026-12-22)
- [x] T13 El cupo con el fin del aviso: `cupo_ocupado` y `se_libera_en`.
  Prueba primero: `cupo-al-terminar.test.ts`, «vence solo libera el cupo» y
  «fuera del plazo para corregir libera el cupo». Necesita: T11.
  Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas pasan y las de RF-TAL-15 siguen pasando. (hecha por FA, 2026-12-20)
- [x] T14 Lo que lee la persona: `mis_postulaciones` y `mi_postulacion`
  devuelven la lectura a la vista y hasta cuándo se corrige, y calculan si
  ocupa cupo con `postulacion_a_la_vista`. Prueba primero:
  `cerrar-un-aviso.test.ts`, «la persona ve que el negocio lo está
  corrigiendo». Necesita: T11. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa. (hecha por FA, 2026-12-20)
- [x] T15 El negocio no le responde a lo que ya se lee cerrado:
  `responder` da CV094, y `leer_postulaciones`, `postulaciones_del_aviso` y
  `seguimiento_de_postulacion` leen `postulacion_a_la_vista` y no ofrecen
  toques sobre eso.
  Prueba primero: `cerrar-un-aviso.test.ts`, «lo que ya se lee cerrado no
  recibe respuesta». Necesita: T11. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa. (hecha por FA, 2026-12-20)
- [x] T16 La salida de Me interesa: `me_interesa → para_la_proxima` y
  `me_interesa → esta_vez_no` para el negocio, con su motivo, y la entrevista
  vigente cancelada en la misma operación con el núcleo de cancelar: una
  aceptada que todavía no ocurre se anota en `control.cancelacion_del_negocio`
  y pasa por `revisar_cancelaciones`, con el candado `empleo.cancelaciones`.
  Prueba primero: `salida-de-me-interesa.test.ts`, también «Esta vez no
  sobre una entrevista aceptada cuenta como cancelación; con las de la
  política, el negocio va a la cola». Necesita: T15, T12.
  Cumple: RF-TAL-12, RF-TAL-14.
  Hecho cuando: esas pruebas pasan, y el celular deja de entregarse. (hecha por FA, 2026-12-20)
- [x] T17 Retirar con lo que vio la persona: `retirar_postulacion(op_id, id,
  desde)`, con la firma vieja eliminada en la misma migración (BD-14), y su
  ruta. Lo que ya se lee cerrado conserva su situación: retirarlo vacía la
  copia y el celular y anota `quitada_en` (columna nueva, nula, con la regla
  «con `quitada_en`, copia y celular vacíos»), y Mis postulaciones no lo
  muestra. Prueba primero: «se quita de la lista una postulación cerrada y
  conserva su situación» y «si ya cambió, responde cómo está».
  Necesita: T11, T12. Cumple: RF-TAL-23, RF-TAL-08.
  Hecho cuando: las dos pruebas pasan. (hecha por FA, 2026-12-20)
- [x] T18 `arquitectura/modulos/empleo.md` al día con las columnas, las
  transiciones y las puertas de esta solicitud. Necesita: T13, T14, T16, T17.
  Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: `pnpm verificar` pasa. (hecha por FA, 2026-12-22)

## Solicitud 3: la base, cerrar con motivo y corregir

- [x] T19 Una sola cuenta para la confirmación: `empleo.vista_del_cierre`
  con el predicado de `postulacion_a_la_vista`, que abre y cierra la puerta
  firmada. Prueba primero:
  `cerrar-un-aviso.test.ts`, «la confirmación dice cinco» y «una
  postulación eliminada no se cuenta». Necesita: T18. Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas pasan. (hecha por FA, 2026-12-22)
- [x] T20 `empleo.cerrar_aviso(op_id, aviso, motivo, desde)`: si terminó, las
  enviadas pasan a `aviso_cerrado`; si se corrige, fija `corregir_hasta`
  (nunca después del vencimiento). Permiso, después `op_id`, después `desde`.
  El `op_id` con `operacion_del_negocio_hecha` y su huella {aviso, motivo,
  desde}, y la respuesta {situacion, avisadas}; la firma vieja se elimina en
  la misma migración; abre y cierra la puerta firmada. Parte del
  `cerrar_aviso` que deja R10, que cierra el caso de la cola del equipo con
  `cerrada_por_el_negocio`; la firma nueva es una puerta nueva y llama a
  `nucleo.preparar_puerta`. Prueba primero:
  «cinco pasan y dos siguen», «cerrar para corregir no cambia ninguna», «el
  mismo op_id cierra una vez y devuelve el mismo número» y «el mismo op_id
  con otro motivo da CV051». Necesita: T19. Cumple: RF-TAL-23.
  Hecho cuando: las cuatro pruebas pasan y las de la cola del equipo de R10
  siguen pasando. (hecha por FA, 2026-12-22)
- [x] T21 Terminar lo que se corrige: `cerrar_aviso` con «terminó» sobre un
  aviso con el plazo abierto vacía `corregir_hasta` y les avisa a las
  enviadas. Prueba primero: «el negocio decide no publicarlo y el cierre llega
  en ese momento». Necesita: T20. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa. (hecha por FA, 2026-12-22)
- [x] T22 Me interesa sigue con el aviso cerrado o vencido: una sola regla,
  `empleo.el_proceso_sigue(negocio, aviso)` (RUC activo y habido en su última
  revisión, sin retiro del equipo pendiente de vuelta y fuera de revisión),
  que usan `proponer_entrevista`, `aceptar_entrevista` y
  `contacto_de_postulacion`; `trabajo_negocios_por_revisar` suma los negocios
  con Me interesa o una entrevista vigente en avisos que ya no se ven.
  Prueba primero: «con el aviso cerrado, el negocio escribe y propone una
  entrevista, y llega», «el pausado por el RUC sigue rechazando», «cerrar un
  aviso pausado no entrega el celular» y «guardar un aviso retirado por el
  equipo no reabre la entrevista». Necesita: T20.
  Cumple: RF-TAL-23, RF-TAL-04, RF-TAL-11.
  Hecho cuando: las cuatro pruebas pasan. (hecha por FA, 2026-12-22)
- [x] T23 La entrevista recuerda su local (decisión 13): `empleo.entrevista`
  guarda el local al proponerse (las que ya existen lo toman del aviso en la
  misma migración), y `mi_entrevista` da la dirección de ese local. Prueba
  primero: `entrevista.test.ts`, «el aviso cambia de local y la entrevista
  sigue en el suyo». Necesita: T22. Cumple: RF-TAL-11, RF-TAL-23.
  Hecho cuando: esa prueba pasa. (hecha por FA, 2026-12-22)
- [x] T24 `postular` lee la cara pública trabada, solo esa fila
  (`for share of`), nunca la opción. Prueba primero: `carreras/postular-y-cerrar-a-la-vez.test.ts`, «la sexta persona
  entra al cierre o recibe que el aviso ya no recibe postulaciones».
  Necesita: T20. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa sobre PostgreSQL 17. (hecha por FA, 2026-12-22)
- [x] T25 Las carreras del cierre: `cerrar-a-la-vez`, `retirar-y-cerrar-a-la-vez`
  y `responder-y-cerrar-a-la-vez`, en `aplicaciones/servidor/pruebas/carreras/`.
  Necesita: T20, T21. Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: las tres pasan sobre PostgreSQL 17. (hecha por FA, 2026-12-22)
- [x] T26 Las rutas: `GET /api/talento/avisos/{id}/cierre` y
  `POST /api/talento/avisos/{id}/cerrar` con motivo y `desde`, y sus contratos.
  Prueba primero: `aplicaciones/servidor/pruebas/cerrar-un-aviso.test.ts`
  (contratos, permiso por local y sin caché). Necesita: T21. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa. (hecha por FA, 2026-12-22)
- [x] T27 La revisión adversaria de esta solicitud y `empleo.md` al día.
  Necesita: T22, T23, T24, T25, T26. Cumple: RF-TAL-23.
  Hecho cuando: `/revision-adversaria` no deja hallazgos confirmados abiertos
  y `pnpm verificar` pasa. (hecha por FA, 2026-12-22)

## Solicitud 4: la base, volver a publicar, volver a postular y lo aceptado

- [ ] T28 `empleo.exponer_aviso_hasta` y `empleo.fijar_lo_que_se_leia`, con
  `exponer_aviso` como envoltorio. Vacía `corregir_hasta` en la misma
  escritura que vuelve visible el aviso, escribe lo público sin la cuenta de
  quien publica, y `fijar_lo_que_se_leia` abre y cierra la puerta firmada.
  Parte del `exponer_aviso` que deja R10: volver a publicar deja vacío
  `vaciado_en`.
  Prueba primero: `avisos-estados-imposibles.test.ts`, «un aviso no vuelve a
  la vista sin fijar lo que se leía», y `aviso-publicado-personal.test.ts`,
  «lo público no guarda la cuenta de quien publica ni la del equipo».
  Necesita: T27. Cumple: RF-TAL-23, RF-TAL-04.
  Hecho cuando: las dos pruebas pasan y las de RF-TAL-20 de R10 siguen
  pasando.
- [ ] T29 `publicar_aviso` con el camino gratis: dentro del plazo para corregir
  y sin cola del equipo no gasta y conserva `vence_en` y `publicado_en`; fuera
  de él, renueva y fija lo que se leía. Su `op_id` guarda la huella, como las
  demás puertas. Prueba primero: `volver-a-publicar.test.ts`, «corregido
  dentro del plazo no gasta», «fuera del plazo gasta una renovación» y «el
  mismo op_id con otro aviso da CV051». Si R40 ya entró, cambia también la frase
  del último paso del editor, que dice que publicar gasta una. Necesita: T28.
  Cumple: RF-TAL-05, RF-TAL-23.
  Hecho cuando: las tres pruebas pasan.
- [ ] T30 Volver a postular: el índice único parcial y CV060 en `postular`.
  Prueba primero: `volver-a-publicar.test.ts`, «vuelve a postular quien
  recibió el cierre sin respuesta, también si lo quitó de su lista; a quien
  le respondieron, no». Necesita: T29, T17. Cumple: RF-TAL-08.
  Hecho cuando: esa prueba pasa.
- [ ] T31 Cada opción conserva su id (decisión 7): `guardar_aviso` actualiza
  por id la opción que se queda, marca `eliminado` las que faltan y crea las
  nuevas, apartando primero todas para cuidar el índice del orden. Toma el
  candado del negocio antes que el aviso y guarda la huella de su `op_id`.
  Prueba primero: `avisos-estados-imposibles.test.ts`, «una opción corregida
  conserva su id», y «el mismo op_id con otro sueldo da CV051».
  Necesita: T27. Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas pasan.
- [ ] T32 La versión guarda también cuál local (el oficio ya va), nunca su
  distrito: `contenido` sigue sin ser un dato personal, y su comentario lo
  dice. Cambian la ruta y el contrato de guardar: cada opción que se queda
  viaja con su id, que entrega `GET /api/talento/avisos` y manda el editor de
  avisos desde esta tarea, para que guardar no se rompa entre dos solicitudes.
  Prueba primero: «la versión guarda cuál local y ningún dato del local».
  Y en `editor-de-avisos.e2e.ts`: «cada opción que se queda viaja con su id, y
  la nueva, sin él». Necesita: T31. Cumple: RF-TAL-23, RNF-PRI-01.
  Hecho cuando: las dos pruebas pasan.
- [ ] T33 Lo aceptado frente a lo de ahora en `mi_postulacion`: el puesto, las
  tareas, el lugar y su opción por id, el sueldo como importe con su
  moneda, y «su opción ya no está». Prueba primero: `lo-que-acepto.test.ts`
  (sueldo cambiado, tareas cambiadas, opción borrada y opciones reordenadas).
  Y el lugar: «a un local de otro distrito lo ve, también si el de antes ya se
  quitó; a otro del mismo distrito no se anuncia, por código o por nombre, con
  tildes o sin ellas, ni con “Miraflores” frente al código de “Miraflores,
  Lima”; dos códigos que se leen igual, tampoco; con una versión que no guarda
  el local, tampoco; si solo cambió el sueldo, no viaja ningún distrito; el id
  del local no sale en la respuesta». El local olvidado se prueba quitando la
  regla `establecimiento_lugar_presente` dentro de la transacción de la prueba,
  como lo hará R21. La migración le da a `coddvisor_puertas_empleo` permiso de
  leer `nucleo.division_territorial`, que hoy no tiene.
  Necesita: T32. Cumple: RF-TAL-23.
  Hecho cuando: esas pruebas pasan.
- [ ] T34 La carrera `publicar-corregido-a-la-vez`. Necesita: T29.
  Cumple: RF-TAL-05, RF-TAL-23.
  Hecho cuando: pasa sobre PostgreSQL 17, con una sola versión nueva y ninguna
  publicación gastada.
- [ ] T35 La revisión adversaria de esta solicitud y `empleo.md` al día.
  Necesita: T30, T33, T34. Cumple: RF-TAL-23, RF-TAL-05, RF-TAL-08.
  Hecho cuando: `/revision-adversaria` no deja hallazgos confirmados abiertos
  y `pnpm verificar` pasa.

## Solicitud 5: el servidor y la web

- [ ] T36 Cuántas siguen esperando: `empleo.quienes_esperan` (hasta 50
  avisos, con la puerta firmada abierta y cerrada, sin contar lo
  `eliminado`) y `GET /api/talento/avisos` con `corregirHasta` y `quienesEsperan` (el id
  de cada opción ya va desde T32). Prueba primero: «el número baja cuando el negocio responde a
  Me interesa». Necesita: T35. Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: esa prueba pasa.
- [ ] T37 Avisos parecidos: `GET /api/talento/publico/avisos?oficio=`, del
  mismo oficio en el mismo país, con su copia en el borde por oficio. Parte
  de la consulta acotada que exporta R10 (solicitud 5), con
  `empleo.dias_de_publicacion_mas_largos()`: lo vencido sigue `visible` en la
  tabla, y sin ese tope un oficio poco común recorre toda la historia (unos
  3,6 millones de avisos en tres años). Prueba primero: «filtra por oficio y
  no cruza de país». Necesita: T35. Cumple: RF-TAL-23.
  Hecho cuando: esa prueba pasa y el plan de la consulta usa el tope.
- [ ] T38 Web, cerrar (`editar-aviso.tsx`): el motivo, la vista previa que
  dice a cuántas y qué leen, el botón que dice lo que hace y el número real
  al terminar, sin «Deshacer»; los textos en `talento.json`. Prueba primero:
  `pruebas-e2e/cerrar-un-aviso.e2e.ts`. Necesita: T36. Cumple: RF-TAL-23.
  Hecho cuando: la prueba de punta a punta pasa: una persona sin ayuda cierra
  para corregir y lee que nadie recibe nada y que no le cuesta.
- [ ] T39 Web, Mis avisos (`avisos.tsx`): vencido, corrigiendo hasta,
  «Ya no lo voy a publicar» y siguen esperando; las postulaciones se ven si el
  aviso tiene cara pública, también en borrador. Con el motivo ya preguntado,
  el que se corrige pasa del filtro «Cerrados» a «Abiertos»; el vencido y los
  filtros los trae R43 (cambio del 23-dic-2026, FA). Necesita: T38.
  Cumple: RF-TAL-23, RF-TAL-12.
  Hecho cuando: su prueba de pantalla muestra cada línea.
- [ ] T40 Web, la lista del negocio (`postulaciones.tsx`, `postulaciones.ts`):
  las dos situaciones nuevas sin toques, y Para la próxima y Esta vez no
  después de Me interesa. Necesita: T36. Cumple: RF-TAL-12, RF-TAL-23.
  Hecho cuando: su prueba de pantalla responde a alguien en Me interesa.
- [ ] T41 Web, Mis postulaciones (`mis-postulaciones.tsx`): las tres lecturas,
  avisos parecidos, lo aceptado frente a lo de ahora, retirar con lo que vio
  y quitar de la lista lo cerrado.
  Necesita: T37. Cumple: RF-TAL-23, RF-TAL-08.
  Hecho cuando: su prueba de pantalla muestra cada lectura y lo aceptado.
- [ ] T42 La revisión de pantallas a 375 px en claro y en oscuro, y la sección
  «Lo que se decidió en R8» en `empleo.md`. Necesita: T39, T40, T41.
  Cumple: RF-TAL-23.
  Hecho cuando: `revisor-de-pantallas` no deja hallazgos abiertos y
  `pnpm verificar` pasa.
