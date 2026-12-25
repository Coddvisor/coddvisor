# R30 Enterarse a tiempo: las tareas

Autor: FA
Fecha: 2026-12-20

Dos solicitudes: la primera, la base, el servidor y el regreso al aviso; la
segunda, las pantallas. Antes de la T1, si R8 ya construyó su T36, la T1
amplía esa función en vez de crear otra (plan, decisión 3).

## Solicitud 1: la base, el servidor y volver al aviso

- [x] T1 La puerta `empleo.lo_que_espera_al_negocio(uuid[])`, con su
  migración y sus comentarios: la condición de la lista escrita una sola vez
  (plan, decisión 6), `nucleo.preparar_puerta`, la puerta firmada abierta y
  cerrada, y el permiso de cada tabla nueva para el rol de puertas de empleo.
  Antes, revisar si R28 (#585) ya cambió `postulaciones_del_aviso`. Prueba
  primero, con el rol de la aplicación: «tres sin respuesta dan 3 y no baja
  el cupo de lecturas», más retirar, olvidar, el último mensaje, el silencio,
  «el número es igual a las filas de la lista», el local sin permiso y quien
  solo publica. Cumple: RF-TAL-39.
  Hecho cuando: esas pruebas de base pasan. (hecha por FA, 2026-12-22)
- [x] T2 `empleo.mis_postulaciones` con la entrevista vigente y el último
  mensaje, vacío si está silenciada o si bloqueó al negocio, en la misma
  migración: se elimina la vieja y se crea la nueva con
  `nucleo.preparar_puerta`, porque cambia lo que devuelve. Prueba primero:
  «la propuesta y la aceptada se ven con su huso; la cancelada y la de hora
  pasada no; con entrevista y mensaje, dice la entrevista».
  Necesita: T1. Cumple: RF-TAL-09.
  Hecho cuando: esa prueba de base pasa y la anterior de `mis_postulaciones`
  sigue pasando. (hecha por FA, 2026-12-22)
- [x] T3 Contratos y rutas: `Aviso` con `esperanRespuesta` y `leEscribieron`
  en `GET /api/talento/avisos`; `MiPostulacionEnLista` con `entrevista` y
  `ultimoMensajeDe` en `GET /api/talento/mis-postulaciones`.
  Necesita: T1, T2. Cumple: RF-TAL-39, RF-TAL-09.
  Hecho cuando: las pruebas de las dos rutas pasan con los campos nuevos. (hecha por FA, 2026-12-22)
- [x] T4 La entrada con `aviso`: dice el puesto, acepta solo un número de
  aviso y arma el regreso a `/trabajos/<número>?postular=1`; la ficha con
  `postular=1` corre el mismo paso que el botón, salvo si ya postuló o el
  aviso ya no recibe; el perfil vuelve también con `postular=1`; Postular y
  la sesión vencida al enviar mandan a la entrada con el aviso. Antes, mirar
  si R12 S4a (#526) ya movió la ficha a `src/piezas/aviso.tsx`. Prueba
  primero: «con otra cosa que un número de aviso, el regreso es `/cuenta`».
  Cumple: RF-TAL-08, RF-TAL-01.
  Hecho cuando: esa prueba y la de punta a punta «sin cuenta, Postular,
  entrar, la hoja abierta» pasan. (hecha por FA, 2026-12-22)
- [ ] T5 La revisión adversaria de esta solicitud y «Lo que se decidió en
  R30» en `arquitectura/modulos/empleo.md`. Necesita: T1, T2, T3, T4.
  Cumple: RF-TAL-39.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa.

## Solicitud 2: las pantallas

- [x] T6 (La hace R43 en su T8, cambio del 23-dic-2026, FA: los números van en
  la columna «Postulantes», no en la nota. R43 la marca.) Mis avisos dice los dos números en la nota de cada fila, con enlace
  a quienes postulan, y nada si son cero; los textos en `talento.json`.
  Necesita: T3. Cumple: RF-TAL-39.
  Hecho cuando: la prueba de punta a punta «ve 3, responde, ve 2» pasa. (hecha por FA, 2026-12-23)
- [x] T7 Mis postulaciones dice la entrevista por responder, la aceptada y
  «El negocio le escribió», con el día y la hora como en la postulación
  abierta. Necesita: T3. Cumple: RF-TAL-09, EX-19.
  Hecho cuando: la prueba de punta a punta «Rosa ve su entrevista en la
  lista» pasa. (hecha por FA, 2026-12-25)
- [ ] T8 Datos al límite y la maqueta: el puesto más largo con los números y
  con la entrevista, a 375 px; la maqueta al día si dibujaba otra cosa.
  Necesita: T6, T7. Cumple: RF-TAL-39, RF-TAL-09.
  Hecho cuando: `datos-al-limite.e2e.ts` pasa con las filas nuevas.
- [ ] T9 La revisión de pantallas a 375 px en claro y en oscuro, y la prueba
  con una persona sin ayuda. Necesita: T8. Cumple: RF-TAL-39, RF-TAL-09,
  RF-TAL-08.
  Hecho cuando: `revisor-de-pantallas` no deja hallazgos abiertos y
  `pnpm verificar` pasa.
