# R34 Cerrar no evita el retiro: las tareas

Autor: FA
Fecha: 2026-12-22

Dos solicitudes de código, una después de la otra. Cada tarea empieza por su
prueba, que falla. T1 a T4 escriben la misma migración, y T8 a T10 la segunda:
cada grupo lo hace una sola sesión, en orden. Antes de T1 y de T8, se mira la
última fecha de las tres carpetas de la base pública y si R8 ya reemplazó
alguna función (plan, «Lo que se cruza con otras rondas»).

## Solicitud 1: retirar lo cerrado

- [ ] T1 Cuándo se cerró: primero, en `trabajos.test.ts`, «cerrado hace 10 días
  y retirado o cerrado otra vez hoy conserva su fecha»; después la migración 1
  con `cerrado_en`, su relleno, su regla, su disparador y su índice, y
  `trabajo_anonimizar_vencidos` que cuenta desde ella. Cumple: RF-TAL-20.
  Hecho cuando: la prueba pasa al cerrar dos veces, las que envejecían
  `actualizado_en` pasan con `cerrado_en`, y `vaciar-y-volver-a-publicar`
  sigue pasando.
- [ ] T2 Retirar esté como esté: primero `retirar-lo-que-ya-se-cerro.test.ts`
  con cada situación del aviso, y la prueba vieja de CV054 en
  `reportar.test.ts` cambiada con su motivo; después `resolver_revision` sin la
  condición, que termina la espera por otro caso y el plazo para corregir que
  no llegó. Necesita: T1. Cumple: RF-TAL-17, RF-TAL-23, RF-TAL-20.
  Hecho cuando: las siete situaciones se retiran con el mismo corte, el retiro
  de un cerrado conserva su fecha, y lo que ya se leía «El aviso se cerró» se
  sigue leyendo así.
- [ ] T3 Cerrar y reportar respetan el retiro: primero «cerrar después del
  retiro no cambia nada» y «otro reporte a lo retirado se suma a su caso»;
  después `cerrar_aviso` y `anotar_reporte`, en la misma migración.
  Necesita: T2. Cumple: RF-TAL-23, RF-TAL-17.
  Hecho cuando: las dos pruebas pasan, cerrar responde lo mismo con un reporte
  pendiente que sin él, y un aviso que volvió a la vista abre un caso nuevo.
- [ ] T4 Lo imposible en la tabla: primero los cinco casos de
  `avisos-estados-imposibles.test.ts`; después el índice único, los
  disparadores `retiro_sin_pendientes` y `retirado_no_vuelve`, y los reportes
  pendientes de un retirado que ya existan pasados a `inactivo`. Necesita: T3.
  Cumple: RF-TAL-17, RF-TAL-23.
  Hecho cuando: los cinco se rechazan con su código, todas las pruebas de
  RF-TAL-17 siguen pasando, y `pnpm candado` y `pnpm foto` quedan al día.
- [ ] T5 Las carreras: `cerrar-y-retirar-a-la-vez.test.ts` con cerrar, guardar,
  publicar, reportar y otra persona del equipo contra el retiro, en los dos
  órdenes, y el aviso cerrado en `resolver-y-cancelar-a-la-vez.test.ts`.
  Necesita: T4. Cumple: RF-TAL-17, RF-TAL-23.
  Hecho cuando: pasan sobre PostgreSQL 17 con dos conexiones, sin
  interbloqueos, y cerrar y retirar dejan lo mismo en los dos órdenes.
- [ ] T6 El negocio lee el hecho: primero, en `avisos.test.ts`, «cerrar un
  retirado responde rechazado», y en `editar-aviso.e2e.ts` su texto; después
  `rutaCerrar`, `editar-aviso.tsx` y `talento.editor.ya_retirado`.
  Necesita: T3. Cumple: RF-TAL-23.
  Hecho cuando: las dos pruebas pasan y cerrar un aviso sin retirar sigue
  respondiendo `cerrado`.
- [ ] T7 La `/revision-adversaria` de esta solicitud y
  `arquitectura/modulos/empleo.md` al día (el retiro, `cerrado_en`, el orden de
  los candados). Necesita: T5, T6. Cumple: RF-TAL-17, RF-TAL-23, RF-TAL-20.
  Hecho cuando: no quedan hallazgos confirmados abiertos y `pnpm verificar`
  pasa.

## Solicitud 2: el equipo lee lo que se reportó

- [ ] T8 Qué versiones tocó el caso: primero, en
  `el-caso-dice-lo-que-se-reporto.test.ts`, «los reportes de antes tienen su
  versión, y la tabla no guarda ninguna cuenta»; después la migración 2 con
  `control.version_del_caso`, su fila en `destinos.ts` y su relleno.
  Necesita: T7. Cumple: RF-TAL-17.
  Hecho cuando: esa prueba pasa y el verificador de la base acepta la tabla,
  con sus comentarios y permisos.
- [ ] T9 Reportar las anota: primero «se anota la versión publicada y la
  aceptada, también pasado el tope del día»; después `anotar_reporte`,
  `reportar_aviso` y `reportar_desde_postulacion`, en la misma migración.
  Necesita: T8. Cumple: RF-TAL-17.
  Hecho cuando: esa prueba pasa, y las de los topes y del mismo `op_id` siguen
  pasando sin cambiar.
- [ ] T10 El caso entrega los textos: primero «cerró y borró la frase, y el caso
  la muestra», «volvió a publicar limpio, y salen el aceptado y el publicado»,
  «guardar sin cambiar nada no dice que cambió» y «nada dice quién reportó»;
  después `leer_caso`, en la misma migración. Necesita: T9. Cumple: RF-TAL-17.
  Hecho cuando: las cuatro pasan, los textos de un local olvidado no traen su
  distrito, y `pnpm candado` y `pnpm foto` quedan al día.
- [ ] T11 El contrato y la ruta: primero, en `reportes.test.ts`, el caso con
  textos y sin ellos; después `avisoHoy` y `textos` en `equipo.ts` y en
  `rutaCaso`. Necesita: T10. Cumple: RF-TAL-17.
  Hecho cuando: la prueba pasa y los sueldos de cada texto llevan los decimales
  de su moneda.
- [ ] T12 La pantalla del caso y la maqueta: primero, en
  `revision-de-avisos.e2e.ts`, «lee la frase reportada de un aviso cerrado y lo
  retira» y «desestimar uno cerrado no dice que sigue a la vista»; después
  `equipo.tsx`, los textos del plan en `talento.json` y la maqueta.
  Necesita: T11. Cumple: RF-TAL-17.
  Hecho cuando: las dos pruebas pasan y `revisor-de-pantallas` no deja
  hallazgos a 375 px, en claro y en oscuro.
- [ ] T13 La `/revision-adversaria` de esta solicitud, con lo que el caso podría
  dejar deducir de quien reportó, y `arquitectura/modulos/empleo.md` al día.
  Necesita: T12. Cumple: RF-TAL-17.
  Hecho cuando: no quedan hallazgos confirmados abiertos y `pnpm verificar`
  pasa.
