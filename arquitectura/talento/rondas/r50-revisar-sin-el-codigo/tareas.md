# R50 Revisar avisos entrando solo con Google: las tareas

Autor: FA
Fecha: 2026-12-23

Van en dos solicitudes de código, en este orden. Cada tarea empieza por su prueba, que
falla. Las fechas de las migraciones se ponen al construir, después de la última de `main`.

## Solicitud 1: la base

- [x] T1 El portero firma las partes que abre, todavía solo con el código, y
  `identidad.partes_de_la_entrada` no devuelve ninguna. Va en lo común, y ordena sin cambiar lo que
  hace. Cumple: RF-TAL-25. Hecho cuando: pasan sin tocarlas las pruebas de hoy del equipo, y «una
  firma cambiada a mano no abre ninguna parte». (hecha por FA, 2026-12-23)
- [x] T2 El verificador frena una función que mira a la persona del equipo sin preguntar la parte, y
  una que pide `cola` o `cifras` fuera de la lista cerrada. Necesita: T1. Cumple: RF-TAL-25. Hecho
  cuando: frena las dos de prueba, una de ellas con `empleo.revisar_equipo()`, y no señala ninguna de
  hoy. (hecha por FA, 2026-12-23)
- [x] T3 `control.entrada_sin_codigo`, con sus reglas, sus comentarios y sin filas, en
  `TABLAS_DE_CONTROL` y con su porqué en BD-16. Necesita: T1. Cumple: RF-TAL-06, RF-TAL-25. Hecho
  cuando: pasan «los accesos, otro sistema, 0 y 25 horas y dos reglas abiertas no se pueden anotar» y
  «la aplicación no la lee ni la escribe». (hecha por FA, 2026-12-23)
- [x] T4 En Talento, una entrada reciente abre las partes de la tabla. Necesita: T3. Cumple:
  RF-TAL-06, RF-TAL-24, RF-TAL-14. Hecho cuando: pasan los casos de 11, 12 y 13 horas, la sesión
  renovada, vencida, cerrada, de otra persona y de otro sistema, y quien perdió su lugar. (hecha por FA, 2026-12-23)
- [x] T5 La parte `mensajes`: abrir un mensaje, marcarlo y leer a quién se responde piden el código.
  Necesita: T4. Cumple: RF-TAL-47. Hecho cuando: sin el código, las tres se rechazan y no queda
  ninguna lectura anotada; con él, no. (hecha por FA, 2026-12-23)
- [x] T6 `identidad.mis_partes_sin_codigo()`. Necesita: T4. Cumple: RF-TAL-25, EX-04. Hecho cuando: a
  quien administra le dice `cifras` y `cola`; con la regla cerrada, nada. (hecha por FA, 2026-12-23)
- [x] T7 La última vez de cada persona cuenta también la entrada con Google. Necesita: T1. Cumple:
  RF-TAL-25. Hecho cuando: quien entró solo con Google sale con la hora en que entró. (hecha por FA, 2026-12-23)
- [x] T8 Las dos filas de Talento, las pruebas que cambian a la vista, `DERIVA_PERMITIDA`, los sellos,
  las dos fotos, y `identidad.md` y `empleo.md` al día. Los comentarios de la base que dicen «nadie
  entra sin segundo paso» se cambian en lo común. Necesita: T2, T5, T6, T7. Cumple: RF-TAL-06,
  RF-TAL-14, RF-TAL-24, RF-TAL-25, RF-TAL-47, RF-TAL-54. Hecho cuando: pasa `pnpm verificar` entero,
  en la base del sistema de gestión una entrada reciente no abre nada y la revisión adversaria no deja
  nada abierto. (hecha por FA, 2026-12-23)
- [ ] T9 Aplicarla en la base real. Lo hace un administrador del repositorio, por el flujo revisado.
  Necesita: T8. Cumple: RF-TAL-06. Hecho cuando: una persona del equipo entra con Google y ve la
  revisión de avisos sin escribir un código, y la solicitud dice si alguien que administra no tiene
  su app lista.

## Solicitud 2: la página

- [ ] T10 `partesSinCodigo` en `GET /api/equipo/segundo-paso`. Necesita: T9. Cumple: RF-TAL-25. Hecho
  cuando: pasa por el servidor, y a quien no es del equipo le sigue respondiendo 403.
- [ ] T11 Volver a la revisión después de entrar con Google, también si falla. Necesita: T10. Cumple:
  RF-TAL-06, EX-04. Hecho cuando: `regreso.test.ts` prueba las dos direcciones, y ninguna otra se
  acepta.
- [ ] T12 «Entre otra vez con Google» y «Prefiero usar mi app de códigos». Necesita: T11. Cumple:
  RF-TAL-06, RNF-USA-01, EX-04. Hecho cuando: de punta a punta, con una entrada de hace 13 horas, las
  dos opciones llevan a la revisión, y con la regla cerrada se ve la página de hoy.
- [ ] T13 Con qué cuenta entró, y «Entrar con otra cuenta». Necesita: T11. Cumple: RF-TAL-06,
  RNF-USA-01, EX-04. Hecho cuando: de punta a punta, un Google sin lugar lee su correo y cambia de
  cuenta; ese botón le pide a Google que deje elegir, y la entrada de siempre no.
- [ ] T14 Si la pantalla de mensajes de R39 ya está en `main`, pide el código al abrir uno. Si no, ya
  está en su T12. Necesita: T12. Cumple: RF-TAL-47. Hecho cuando: la solicitud dice cuál de las dos es.
- [ ] T15 Mirarla en 375 y 1280, clara y oscura, con teclado y lector de pantalla, comparada con la
  maqueta; la guía del administrador recomienda la verificación en dos pasos de Google; y la revisión
  adversaria. Necesita: T12, T13, T14. Cumple: RNF-USA-01, EX-04. Hecho cuando: no queda nada abierto
  y pasa `pnpm verificar`.

## Antes de abrir Talento

- [ ] T16 Cerrar la regla: la migración que le pone fin a las dos filas, y cada persona del equipo con
  su app lista. La pide un administrador del repositorio cuando se cumpla el resto de «La lista para
  abrir». Necesita: T15. Cumple: RF-TAL-06, RF-TAL-25. Hecho cuando: en la base real, una entrada
  recién hecha con Google y sin código no abre ninguna parte del panel, y no hay ninguna fila que
  empiece después.
