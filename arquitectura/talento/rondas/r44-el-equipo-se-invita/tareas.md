# Tareas de R44 El equipo se invita desde el panel

Autor: FA
Fecha: 2026-12-23

Van en cuatro solicitudes de código, en este orden. Cada tarea empieza por su
prueba, que falla.

**Lo que toca `.github/workflows/` va en su propia solicitud,** porque la revisión
«Plan antes del código» no deja unirlo con código: T19 después de la solicitud 1; el
número de tareas del reloj, que hoy el ensayo tiene escrito, antes de T27; y los dos
valores de Resend de T33. (Cambio del 23-dic-2026, al planear «Estrenar el segundo
paso».)

**Lo que R49 pide a esta ronda** (nota del 23-dic-2026, al planear
`../r49-que-puede-cada-rol/`): su historial anotará también el cambio de un permiso, que
es de un rol y no de una persona. Por eso, en T2 «a quién» puede ir vacío, y en T12, T29 y
T39 el tipo de cambio no se cierra a los de hoy. En T38, más adelante, quien tenga el
permiso «Ver el equipo» verá una lista corta, sin correos; hasta entonces, nada cambia.

## Solicitud 1: la base y el primer administrador

- [x] T1 Lo que existe en las dos bases: el origen `panel`, sus dos columnas,
  `es_ofrecible_al_invitar`, nadie se mueve a sí mismo, y `sumar_al_equipo` no va
  en un rol que se da por pedido. Cumple: RF-TAL-52, RF-TAL-25, RF-TAL-06.
  Hecho cuando: pasan «con una cuenta abierta nadie cambia su fila ni el piso,
  aunque escriba directo» y las pruebas de hoy del equipo. (hecha por FA, 2026-12-23)
- [x] T2 Las cuatro tablas, sus sellos sin quién (excepción a BD-09, como la de
  `control.lectura_del_equipo`) y el inventario. Necesita: T1. Cumple: RF-TAL-52,
  RNF-PRI-06. Hecho cuando: pasan «la aplicación no lee ni escribe ninguna» y «el
  correo y el nombre solo viven mientras espera», y el verificador no da faltas. (hecha por FA, 2026-12-23)
- [x] T3 Los valores, los roles que se ofrecen (revisa y administra) y la parte
  sin rol. Necesita: T2. Cumple: RF-TAL-52. Hecho cuando: pasa «nace apagada:
  ningún rol tiene sumar_al_equipo». (hecha por FA, 2026-12-28)
- [x] T4 El acceso del panel es coherente con su invitación o su fila anterior, y
  sumar a alguien por otro camino deja sin efecto su invitación. Necesita: T2.
  Cumple: RF-TAL-52. Hecho cuando: pasan los dos casos, con el flujo y con un
  pedido. (hecha por FA, 2026-12-28)
- [x] T5 El código de la app en un solo lugar y el enlace calculado. Necesita: T3.
  Cumple: RF-TAL-52. Hecho cuando: un código repetido se rechaza y el mismo envío
  da el mismo enlace. (hecha por FA, 2026-12-28)
- [x] T6 Invitar, y permitir que nazca la cuenta de ese correo mientras la
  invitación vale (`control.alta_permitida`). Necesita: T4, T5. Cumple: RF-TAL-52.
  Hecho cuando: una persona sin cuenta entra con su Google, y pasan apagada, sin código, pendiente, ya es del equipo, sin acceso, tope, rol que no
  se ofrece y el mismo pedido dos veces. (hecha por FA, 2026-12-28)
- [x] T7 Enviar otra vez y cancelar, sobre el envío visto. Necesita: T6. Cumple:
  RF-TAL-52. Hecho cuando: el enlace anterior no sirve, cancelar no pide código y
  quita el permiso de crear la cuenta, y con un envío viejo responde que ya cambió. (hecha por FA, 2026-12-28)
- [x] T8 Ver la invitación. Necesita: T6. Cumple: RF-TAL-52. Hecho cuando: sin
  sesión dice solo cómo está, y con otra cuenta no dice el correo. (hecha por FA, 2026-12-28)
- [x] T9 Aceptar. Necesita: T8. Cumple: RF-TAL-52. Hecho cuando: pasan con app
  nueva, con app de antes, vencida, repetida, y si quien invitó ya no puede sumar. (hecha por FA, 2026-12-28)
- [x] T10 Corregir un nombre, y que se vea en las lecturas de hoy. Necesita: T2.
  Cumple: RF-TAL-52, RF-TAL-25. Hecho cuando: alguien del piso corrige el suyo y
  lo anotado lo muestra. (hecha por FA, 2026-12-28)
- [x] T11 Cambiar el rol, quitar y devolver. Necesita: T9. Cumple: RF-TAL-52.
  Hecho cuando: con la parte apagada solo se puede quitar, el pedido siguiente ya no pasa, vuelve con su rol, y la segunda
  persona lee que ya cambió. (hecha por FA, 2026-12-28)
- [x] T12 Las tres listas, por cursor. Necesita: T7, T11. Cumple: RF-TAL-52,
  RF-TAL-25. Hecho cuando: solo las recibe quien administra, y una invitación
  cerrada no dice a quién. (hecha por FA, 2026-12-28)
- [x] T13 Vencer, vaciar y quitar los nombres a los 2 años. Necesita: T7, T12.
  Cumple: RF-TAL-52, RNF-PRI-06. Hecho cuando: pasan los tres casos, el permiso de
  crear la cuenta también queda sin el correo, y repetirla no cambia nada. (hecha por FA, 2026-12-28)
- [x] T14 Olvidar una cuenta vacía sus nombres y las invitaciones a su correo.
  Necesita: T10. Cumple: RF-TAL-52, RF-TAL-16. Hecho cuando: pasan las pruebas de
  olvidar y ninguna columna personal queda llena. (hecha por FA, 2026-12-28)
- [x] T15 Al restaurar una copia, las invitaciones pendientes al equipo quedan
  canceladas: la función que llama el flujo de R21. Necesita: T7. Cumple:
  RF-TAL-52, RF-TAL-16. Hecho cuando: una pendiente en la copia no se puede aceptar
  después de restaurar. (hecha por FA, 2026-12-28)
- [x] T16 Carreras: aceptar y cancelar, aceptar y vencer, dos invitan al mismo
  correo, dos cambian a la misma persona. Necesita: T11. Cumple: RF-TAL-52. Hecho
  cuando: cada una queda en una sola situación, repetida cien veces. (hecha por FA, 2026-12-28)
- [x] T17 Carreras: el tope, invitar mientras el flujo suma, aceptar mientras se
  olvida. Necesita: T14, T16. Cumple: RF-TAL-52. Hecho cuando: no se pasa el tope y
  ningún par se traba. (hecha por FA, 2026-12-28)
- [x] T18 «Preparar la base de Talento» nombra a quien administra. Necesita: T1,
  T2. Cumple: RF-TAL-06, RF-TAL-52. Hecho cuando: sube de revisar a administrar,
  repetirlo no cambia nada, queda anotado y ningún correo sale en el registro. (hecha por FA, 2026-12-24)
- [x] T19 El flujo, su ensayo y la guía, con el secreto nuevo. Necesita: T18.
  Cumple: RF-TAL-06. Hecho cuando: el ensayo pasa dos veces en la imagen de
  Supabase. (hecha por FA, 2026-12-30)
- [x] T20 La página `identidad.md` y la revisión adversaria de la base. Necesita:
  T13, T17, T18. Cumple: RF-TAL-52. Hecho cuando: cada hallazgo que se reproduce
  tiene su prueba y su arreglo. (hecha por FA, 2026-12-28)

## Solicitud 2: el correo y las rutas

- [x] T21 `paquetes/correo`: el puerto, Resend, el falso y el apagado. Cumple:
  RF-TAL-52. Hecho cuando: manda la llave que evita el repetido, y sin respuesta a
  tiempo lo dice. (hecha por FA, 2026-12-30)
- [x] T22 `PlantillaDeCorreo`, con los colores del sistema y su versión en texto.
  Necesita: T21. Cumple: RNF-USA-01. Hecho cuando: no escribe un color, y un nombre
  con marcas HTML sale como texto. (hecha por FA, 2026-12-30)
- [x] T23 Tomar y anotar un envío de la bandeja. Necesita: T20. Cumple: RF-TAL-52.
  Hecho cuando: lo cancelado y lo reemplazado no salen, y dos trabajadores no
  toman el mismo. (hecha por FA, 2026-12-30)
- [x] T24 El correo de la invitación, con sus textos. Necesita: T22, T23. Cumple:
  RF-TAL-52, RNF-USA-01. Hecho cuando: dice quién invita, el rol, hasta qué día y
  un botón, y si Resend vuelve sale una vez. (hecha por FA, 2026-12-30)
- [x] T25 Ordenar: el tipo de un trabajo deja de ser solo de `empleo`. Cumple:
  RF-TAL-52. Hecho cuando: `trabajos.test.ts` pasa sin cambiar lo que comprueba. (hecha por FA, 2026-12-30)
- [x] T26 Los trabajos `enviar_correos` y `cuidar_el_equipo`. Necesita: T24, T25.
  Cumple: RF-TAL-52. Hecho cuando: sin la llave no se cae la función y queda
  anotado. (hecha por FA, 2026-12-30)
- [x] T27 El reloj: encolar solo si hay correos, y despertar cada minuto (hoy, cada
  cinco: `DESPERTAR_CADA`). Necesita: T26.
  Cumple: RF-TAL-52. Hecho cuando: el ensayo cuenta 6 tareas (hoy 4) y repetirlo
  deja lo mismo. (hecha por FA, 2026-12-30)
- [x] T28 Ordenar: revisar el código y reconocer un pedido de otro sitio, en un
  lugar que usen las rutas nuevas. Cumple: RF-TAL-25. Hecho cuando: las pruebas de
  hoy del segundo paso y de `pedido-de-otro-sitio` pasan sin tocarlas. (hecha por FA, 2026-12-30)
- [x] T29 Los contratos y las tres listas. Necesita: T20, T28. Cumple: RF-TAL-52,
  RF-TAL-25. Hecho cuando: responde 404 a quien no las ve, y cambia a la vista la
  prueba «ninguna ruta suma». (hecha por FA, 2026-12-30)
- [x] T30 Las rutas de invitar, enviar otra vez y cancelar. Necesita: T29. Cumple:
  RF-TAL-52, EX-04. Hecho cuando: el código malo cuenta y no invita, el tope dice
  desde cuándo y repetir da lo mismo. (hecha por FA, 2026-12-30)
- [x] T31 Las rutas de nombre, rol, quitar y devolver. Necesita: T29. Cumple:
  RF-TAL-52. Hecho cuando: con el panel abierto, el pedido siguiente de quien salió
  no recibe nada. (hecha por FA, 2026-12-30)
- [x] T32 Las rutas de ver y aceptar, con su freno. Necesita: T28. Cumple:
  RF-TAL-52. Hecho cuando: pasan otra cuenta, vencida, cancelada, usada y sin
  sesión. (hecha por FA, 2026-12-30)
- [x] T33 Resend en la lista de quién recibe datos y en el inventario, y sus dos
  valores en «Preparar la base de Talento». Cumple: RNF-PRI-03, RNF-PRI-06. Hecho
  cuando: las pruebas de las dos listas pasan con Resend y su país. (hecha por FA, 2026-12-30)
- [x] T34 La revisión adversaria y `paquetes/LEEME.md`. Necesita: T27, T30, T31,
  T32, T33. Cumple: RF-TAL-52. Hecho cuando: no queda un hallazgo sin su prueba. (hecha por FA, 2026-12-30)

## Solicitud 3: las pantallas

- [x] T35 La maqueta: «Equipo de Coddvisor» y la invitación, en
  `prototipos/talento-rediseno/equipo.js`. Cumple: RF-TAL-52. Hecho cuando: la
  persona la vio en el celular y en la computadora. (hecha por FA, 2026-12-28)
- [x] T36 Ordenar: una sola pieza para preparar la app y dar el código, hoy
  repetida en `equipo.tsx` e `integrantes.tsx`. Cumple: RF-TAL-52. Hecho cuando:
  sus pruebas de punta a punta pasan sin tocarlas. (hecha por FA, 2026-12-28)
- [x] T37 Las pruebas de punta a punta, que fallan, con quien administra y quien
  revisa. Necesita: T34. Cumple: RF-TAL-52. Hecho cuando: fallan por lo que falta. (hecha por FA, 2026-12-30)
- [x] T38 La ruta, la fila del menú y la lista con «Ver más personas». Necesita:
  T35, T37. Cumple: RF-TAL-52, EX-04. Hecho cuando: quien revisa no ve la fila y
  `rutas-por-quien` la conoce. (hecha por FA, 2026-12-30)
- [x] T39 Las invitaciones sin aceptar y el historial. Necesita: T38. Cumple:
  RF-TAL-52. Hecho cuando: se ve si el correo salió, cancelar cambia la fila y el
  historial sigue de 20 en 20. (hecha por FA, 2026-12-30)
- [x] T40 Invitar: la confirmación, el código y el enlace una vez. Necesita: T36,
  T38. Cumple: RF-TAL-52, EX-04. Hecho cuando: pasan sus cuatro respuestas
  (pendiente, ya es, estuvo, tope), y apagado no se ofrece. (hecha por FA, 2026-12-30)
- [x] T41 Una persona: nombre, rol, quitar y devolver. Necesita: T36, T38. Cumple:
  RF-TAL-52. Hecho cuando: el piso y uno mismo dicen por qué no se cambian. (hecha por FA, 2026-12-30)
- [x] T42 `/equipo/invitacion`: entrar, preparar la app y aceptar. Necesita: T36,
  T37. Cumple: RF-TAL-52, EX-04. Hecho cuando: pasan otra cuenta, también un Google
  sin cuenta que vuelve con error, vencida, cancelada y usada. (hecha por FA, 2026-12-30)
- [x] T43 La accesibilidad y `revisor-de-pantallas`. Necesita: T39, T40, T41, T42.
  Cumple: RF-TAL-52, RNF-USA-01. Hecho cuando: axe pasa a 375 y a 1280 px, en claro
  y en oscuro. FA aprobó las pantallas el
  30-dic-2026, y el mismo diseño quedó en la maqueta que manda, `prototipos/talento/equipo.js`, en lugar de «Quién lo
  ve». (hecha por FA, 2026-12-30)

## Solicitud 4: encender

Espera las solicitudes 1 a 5 de «Estrenar el segundo paso» en `main`
(`../../../funciones/2026-12-23-estrenar-el-segundo-paso/tareas.md`, T1 a T48).

- [ ] T44 El recorrido entero, que falla: invita, acepta, no ve nada, otra persona
  confirma y aprueba un aviso; también con el correo apagado. Necesita: T43.
  Cumple: RF-TAL-52. Hecho cuando: falla solo porque está apagado.
- [ ] T45 La fila que da `sumar_al_equipo` a quien administra, y la revisión
  adversaria. Necesita: T44. Cumple: RF-TAL-52, RF-TAL-25. Hecho cuando: T44 pasa y
  la prueba de «nace apagada» cambia a la vista.
- [ ] T46 Un correo de verdad a un buzón del equipo, con el seguimiento de clics
  apagado en Resend. Necesita: T45. Cumple: RF-TAL-52, RNF-PRI-03. Hecho cuando: el
  enlace llega sin envolver y se anota la fecha, sin correos ni nombres.
