# R28 Retirar y bloquear cortan el acceso: las tareas

Autor: FA
Fecha: 2026-12-20

Una sola solicitud de código. Cada tarea empieza por su prueba, que falla.
T1 a T3 escriben la misma migración y su sello en el candado de la base de
Talento, así que las hace una sola sesión, en tres commits en orden. T4 y T5
pueden ir a la vez después de T2, mientras sigue T3.

- [x] T1 Retirar corta: primero `retirar-corta-el-acceso.test.ts`; después la
  migración con la columna `numero_de_version_retirada` del caso, su relleno
  y su regla, `resolver_revision` que la llena, `empleo.retirada_por_el_equipo`
  y los reemplazos de `trabar_postulacion_del_negocio`,
  `dia_de_cada_postulacion`, `leer_postulaciones`, `seguimiento_de_postulacion`,
  `postulaciones_del_aviso` y `escribir_mi_mensaje`, con los códigos nuevos.
  Cumple: RF-TAL-17, RF-TAL-10. Hecho cuando: la prueba pasa, también los casos
  de volver a publicar, de retirar y escribir a la vez y de retirar y postular
  a la vez, y `pnpm candado` no frena. (hecha por FA, 2026-12-22)
- [x] T2 Bloquear frena postular y esconde lo enviado: primero los casos nuevos
  de `bloqueo-y-su-postulacion.test.ts`; después, en la misma migración,
  `postular` con el código nuevo antes del cupo, y el filtro del bloqueo en la
  lista, la copia, el seguimiento, los mensajes del negocio y responder.
  Necesita: T1. Cumple: RF-TAL-13, RF-TAL-10. Hecho cuando: los casos nuevos
  pasan y los de CV080 siguen pasando sin cambiar. (hecha por FA, 2026-12-22)
- [x] T3 La base cuida el ciclo: primero `ciclo-de-la-postulacion.test.ts`;
  después, en la misma migración, el disparador `ciclo` sobre
  `empleo.postulacion`. Necesita: T2. Cumple: RF-TAL-12. Hecho cuando: la
  prueba pasa, las de responder, retirar y olvidar siguen pasando y `pnpm foto`
  deja la foto al día. (hecha por FA, 2026-12-22)
- [x] T4 El servidor y los textos: los tres códigos en `problema.ts` con 409, su
  respuesta en las rutas y los tres textos en `talento.json`. Necesita: T2.
  Cumple: RF-TAL-13, RF-TAL-17. Hecho cuando: `postulaciones.test.ts` comprueba
  los tres 409 con su clave y el contrato. (hecha por FA, 2026-12-22)
- [x] T5 La revisión adversaria de las puertas: una prueba que recorre toda
  puerta del negocio que recibe un id de postulación y comprueba que frena con
  un retiro y con un bloqueo. Necesita: T2. Cumple: RF-TAL-13, RF-TAL-17.
  Hecho cuando: la prueba pasa y una puerta nueva sin el filtro la haría
  fallar. (hecha por FA, 2026-12-22)
- [x] T6 Las pantallas dicen el hecho: postular, la conversación de la persona
  y las postulaciones del negocio muestran los tres textos con su mensaje de
  error de hoy. Necesita: T4. Cumple: RF-TAL-13, RF-TAL-17. Hecho cuando: una
  prueba de pantalla de cada una muestra su texto, y `pnpm verificar` pasa. (hecha por FA, 2026-12-22)
