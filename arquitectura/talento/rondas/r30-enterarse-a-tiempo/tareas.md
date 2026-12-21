# R30 Enterarse a tiempo: las tareas

Autor: FA
Fecha: 2026-12-20

Dos solicitudes: la primera, la base, el servidor y el regreso al aviso; la
segunda, las pantallas. Antes de la T1, si R8 ya construyó su T36, la T1
amplía esa función en vez de crear otra (plan, decisión 3).

## Solicitud 1: la base, el servidor y volver al aviso

- [ ] T1 La función `empleo.lo_que_espera_al_negocio()`, con su migración y
  sus comentarios. Prueba primero: «tres sin respuesta dan 3 y no baja el
  cupo de lecturas», más retirar, olvidar, el último mensaje, el silencio, el
  bloqueo y el local sin permiso. Cumple: RF-TAL-39.
  Hecho cuando: esas pruebas de base pasan.
- [ ] T2 `empleo.mis_postulaciones` con la entrevista vigente y el último
  mensaje, vacío si está silenciada, en la misma migración. Prueba primero:
  «la propuesta y la aceptada se ven con su huso; la cancelada no».
  Necesita: T1. Cumple: RF-TAL-09.
  Hecho cuando: esa prueba de base pasa y la anterior de `mis_postulaciones`
  sigue pasando.
- [ ] T3 Contratos y rutas: `Aviso` con `esperanRespuesta` y `leEscribieron`
  en `GET /api/talento/avisos`; `MiPostulacionEnLista` con `entrevista` y
  `ultimoMensajeDe` en `GET /api/talento/mis-postulaciones`.
  Necesita: T1, T2. Cumple: RF-TAL-39, RF-TAL-09.
  Hecho cuando: las pruebas de las dos rutas pasan con los campos nuevos.
- [ ] T4 La entrada con `aviso`: dice el puesto, acepta solo un número de
  aviso y arma el regreso a `/trabajos/<número>?postular=1`; la ficha con
  `postular=1` corre el mismo paso que el botón; Postular y la sesión vencida
  al enviar mandan a la entrada con el aviso. Prueba primero: «con otra cosa
  que un número de aviso, el regreso es `/cuenta`». Cumple: RF-TAL-08,
  RF-TAL-01.
  Hecho cuando: esa prueba y la de punta a punta «sin cuenta, Postular,
  entrar, la hoja abierta» pasan.
- [ ] T5 La revisión adversaria de esta solicitud y «Lo que se decidió en
  R30» en `arquitectura/modulos/empleo.md`. Necesita: T1, T2, T3, T4.
  Cumple: RF-TAL-39.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa.

## Solicitud 2: las pantallas

- [ ] T6 Mis avisos dice los dos números en la nota de cada fila, con enlace
  a quienes postulan, y nada si son cero; los textos en `talento.json`.
  Necesita: T3. Cumple: RF-TAL-39.
  Hecho cuando: la prueba de punta a punta «ve 3, responde, ve 2» pasa.
- [ ] T7 Mis postulaciones dice la entrevista por responder, la aceptada y
  «El negocio le escribió», con el día y la hora como en la postulación
  abierta. Necesita: T3. Cumple: RF-TAL-09, EX-19.
  Hecho cuando: la prueba de punta a punta «Rosa ve su entrevista en la
  lista» pasa.
- [ ] T8 Datos al límite y la maqueta: el puesto más largo con los números y
  con la entrevista, a 375 px; la maqueta al día si dibujaba otra cosa.
  Necesita: T6, T7. Cumple: RF-TAL-39, RF-TAL-09.
  Hecho cuando: `datos-al-limite.e2e.ts` pasa con las filas nuevas.
- [ ] T9 La revisión de pantallas a 375 px en claro y en oscuro, y la prueba
  con una persona sin ayuda. Necesita: T8. Cumple: RF-TAL-39, RF-TAL-09,
  RF-TAL-08.
  Hecho cuando: `revisor-de-pantallas` no deja hallazgos abiertos y
  `pnpm verificar` pasa.
