# R48 Revisar avisos entrando solo con Google: las tareas

Autor: FA
Fecha: 2026-12-23

Van en dos solicitudes de código, en este orden. Cada tarea empieza por su prueba, que
falla. La fecha de la migración se pone al construir, después de la última de `main`.

## Solicitud 1: la base

- [ ] T1 `control.entrada_sin_codigo`, con sus reglas, sus comentarios y sin filas. Cumple:
  RF-TAL-06, RF-TAL-25. Hecho cuando: pasan «los accesos, otro sistema, 0 y 25 horas y dos
  reglas abiertas no se pueden anotar» y «la aplicación no la lee ni la escribe».
- [ ] T2 El portero firma las partes que abre, todavía solo con el código: ordenar, sin cambiar
  lo que hace. Necesita: T1. Cumple: RF-TAL-25. Hecho cuando: pasan sin tocarlas las pruebas de
  hoy del equipo, y «una firma cambiada a mano no abre ninguna parte».
- [ ] T3 El verificador frena una función que mira a la persona del equipo y no pregunta la
  parte. Necesita: T2. Cumple: RF-TAL-25. Hecho cuando: frena la de prueba y no señala ninguna
  de hoy.
- [ ] T4 Una entrada reciente abre las partes de la tabla. Necesita: T2. Cumple: RF-TAL-06,
  RF-TAL-24, RF-TAL-14. Hecho cuando: pasan los casos de 11, 12 y 13 horas, la sesión renovada,
  vencida, cerrada, de otra persona y de otro sistema, y quien perdió su lugar.
- [ ] T5 La parte `mensajes`: abrir un mensaje y marcarlo como respondido piden el código. Necesita:
  T4. Cumple: RF-TAL-47. Hecho cuando: sin el código no se abre ni se marca y no queda ninguna
  lectura anotada; con él, sí.
- [ ] T6 `identidad.mis_partes_sin_codigo()`. Necesita: T4. Cumple: RF-TAL-25, EX-04. Hecho
  cuando: a quien administra le dice `cifras` y `cola`; con la regla cerrada, nada.
- [ ] T7 Las dos filas de Talento, los cinco casos que cambian a la vista, `DERIVA_PERMITIDA`, los
  sellos y las fotos, y `identidad.md` y `empleo.md` al día. Los comentarios de la base que dicen
  «nadie entra sin segundo paso» también. Necesita: T3, T5, T6. Cumple: RF-TAL-06, RF-TAL-14,
  RF-TAL-24, RF-TAL-25, RF-TAL-47. Hecho cuando: pasa toda la base, la foto del sistema de gestión
  no cambió y la revisión adversaria no deja nada abierto.
- [ ] T8 Aplicarla en la base real. Lo hace un administrador del repositorio, por el flujo revisado.
  Necesita: T7. Cumple: RF-TAL-06. Hecho cuando: una persona del equipo entra con Google y ve la
  revisión de avisos sin escribir un código.

## Solicitud 2: la página

- [ ] T9 `partesSinCodigo` en `GET /api/equipo/segundo-paso`. Necesita: T8. Cumple: RF-TAL-25. Hecho
  cuando: pasa por el servidor, y a quien no es del equipo le sigue respondiendo 403.
- [ ] T10 Volver a la revisión después de entrar con Google, también si falla. Necesita: T9. Cumple:
  RF-TAL-06, EX-04. Hecho cuando: `regreso.test.ts` prueba las dos direcciones, y ninguna otra
  se acepta.
- [ ] T11 «Entre otra vez con Google» y «Prefiero usar mi app de códigos». Necesita: T10. Cumple:
  RF-TAL-06, RNF-USA-01, EX-04. Hecho cuando: de punta a punta, con una entrada de hace 13 horas,
  las dos opciones llevan a la revisión, y con la regla cerrada se ve la página de hoy.
- [ ] T12 Con qué cuenta entró, y «Entrar con otra cuenta». Necesita: T10. Cumple: RF-TAL-06,
  RNF-USA-01, EX-04. Hecho cuando: de punta a punta, un Google sin lugar lee su correo y cambia de
  cuenta.
- [ ] T13 Si la pantalla de mensajes de R39 ya está en `main`, pide el código al abrir uno. Si no,
  queda anotado en las tareas de R39. Necesita: T11. Cumple: RF-TAL-47. Hecho cuando: una de las dos
  cosas es cierta y la solicitud dice cuál.
- [ ] T14 Mirarla en 375 y 1280, clara y oscura, con teclado y lector de pantalla, comparada con la
  maqueta; la guía del administrador recomienda la verificación en dos pasos de Google; y la
  revisión adversaria. Necesita: T11, T12, T13. Cumple: RNF-USA-01, EX-04. Hecho cuando: no queda
  nada abierto y pasa `pnpm verificar`.

## Antes de abrir Talento

- [ ] T15 Cerrar la regla: la migración que le pone fin a las dos filas, y cada persona del equipo con
  su app lista. La pide un administrador del repositorio cuando se cumpla el resto de «La lista para
  abrir». Necesita: T14. Cumple: RF-TAL-06, RF-TAL-25. Hecho cuando: en la base real, una entrada
  recién hecha con Google y sin código no abre ninguna parte del panel.
