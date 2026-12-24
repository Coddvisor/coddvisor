# R48 La persona elige la hora de su entrevista: las tareas

Autor: FA
Fecha: 2026-12-23

Van en tres solicitudes: S1, la base (T1 a T11); S2, el servidor (T12 a T15); S3, las
pantallas (T16 a T23). Cada una espera a que la anterior esté unida.

## S1: la base

- [x] T1 La prueba de la migración con entrevistas de antes: una propuesta a hora fija y
  dos aceptadas que ya se cruzan en el mismo local. Cumple: RF-TAL-56. Hecho cuando:
  falla porque las columnas no existen. (hecha por FA, 2026-12-24)
- [x] T2 Las cinco columnas de `empleo.entrevista`, sus revisiones y la restricción
  `entrevista_sin_cruces`. Necesita: T1. Cumple: RF-TAL-56, RF-TAL-14, RF-TAL-16. Hecho
  cuando: la prueba de T1 pasa; una de 15:20 por 20 minutos choca con 15:00 y con 15:30
  por 30, y no con 15:40; una aceptada nueva sin decir cuándo termina se rechaza; y se
  puede olvidar a quien dijo que ninguna le acomodaba. (hecha por FA, 2026-12-24)
- [ ] T3 Los minutos que se pueden ofrecer y el de fábrica, como datos con fecha y por
  país. Necesita: T2. Cumple: RF-TAL-56, EX-13. Hecho cuando: una prueba dice que el de
  fábrica está en la lista y que un cambio con fecha no toca lo ya ofrecido.
- [x] T4 `empleo.horas_de_la_entrevista`: qué horas quedan, sin las pasadas, las ocupadas
  ni las que se cruzan. Necesita: T2, T3. Cumple: RF-TAL-56. Hecho cuando: de 15:00 a
  18:00 cada 20 minutos da 9, de 15:00 a 17:50 termina en 17:20, otro local del negocio no
  las tapa, una cancelada vuelve, y una de las 23:50 tapa las 00:00. (hecha por FA, 2026-12-24)
- [ ] T5 La envoltura con que la persona lee sus horas libres. Necesita: T4. Cumple:
  RF-TAL-56. Hecho cuando: como `coddvisor_app`, Carlos no recibe la hora que tomó Ana ni
  nada de ella, y el contexto queda como estaba.
- [ ] T6 Proponer con un rango o con una sola hora. Necesita: T4. Cumple: RF-TAL-56,
  RF-TAL-14. Hecho cuando: con todas las horas ocupadas no se propone, con algunas sí; una
  vigente sin horas la cierra la nueva, sin que nadie lea que el negocio la canceló; y una
  llamada como la de hoy propone una sola hora.
- [ ] T7 Aceptar con la hora elegida, con la traba del local. Necesita: T5. Cumple:
  RF-TAL-56, RF-TAL-14, RF-TAL-11. Hecho cuando: una no ofrecida, una pasada y una ocupada
  se rechazan en ese orden, sin decir de quién es; una propuesta de antes se acepta como
  una sola hora y recibe sus minutos; y el celular sale al elegir y se cuenta desde esa
  hora.
- [ ] T8 `empleo.ninguna_me_acomoda`. Necesita: T6. Cumple: RF-TAL-56. Hecho cuando: la
  invitación termina, ninguna cancelación se cuenta y se puede ofrecer otra.
- [ ] T9 Lo que lee la persona: `mi_entrevista`, `mi_postulacion` y `mis_postulaciones`,
  con sus horas libres, su otra cita y cómo terminó. Necesita: T7, T8. Cumple: RF-TAL-56,
  RF-TAL-09. Hecho cuando: Mis postulaciones marca una invitación mientras le quede una
  hora y deja de marcarla sin ninguna.
- [ ] T10 Lo que lee el negocio: `seguimiento_de_postulacion` y `postulaciones_del_aviso`,
  con qué ofreció, cuántas quedan y cómo terminó. Necesita: T7, T8. Cumple: RF-TAL-56,
  RF-TAL-14. Hecho cuando: ninguna de las dos trae la otra cita de la persona.
- [ ] T11 Bloquear, retirar y olvidar sueltan la hora; los errores nuevos traducidos en el
  servidor; los sellos, la foto y la revisión adversaria de la base. Necesita: T9, T10.
  Cumple: RF-TAL-56, RF-TAL-14, RF-TAL-16, EX-04. Hecho cuando: las pruebas de la base
  pasan, ningún error nuevo sale sin explicación y cada hallazgo está corregido o anotado
  con su motivo.

## S2: el servidor

- [ ] T12 Los contratos, `horasOfrecidas()` y proponer con un rango. Necesita: T11.
  Cumple: RF-TAL-56, RF-TAL-14. Hecho cuando: los mismos casos, también con un cambio de
  reloj, dan las mismas horas en `horasOfrecidas()` y en la base, y el pedido de la web de
  hoy sigue valiendo.
- [ ] T13 Elegir la hora y «Ninguna me acomoda», con sus errores en palabras de quien los
  lee. Necesita: T12. Cumple: RF-TAL-56, RF-TAL-11, EX-04. Hecho cuando: el mismo número de
  operación da lo mismo, y aceptar sin decir la hora, como la web de hoy, elige la primera.
- [ ] T14 Las carreras: dos personas por la misma hora, el negocio que cancela mientras
  ella elige, y una hora que pasa mientras la aceptación espera. Necesita: T13. Cumple:
  RF-TAL-56, RF-TAL-14. Hecho cuando: en la imagen de Supabase gana una sola, la otra lee
  que se ocupó y ve las que quedan, y nada se traba.
- [ ] T15 La revisión adversaria y la de privacidad del servidor. Necesita: T14. Cumple:
  RF-TAL-56, RF-TAL-11. Hecho cuando: cada hallazgo está corregido o anotado con su motivo.

## S3: las pantallas

- [ ] T16 La pantalla de la postulación de la persona baja en su propio archivo, sin
  cambiar lo que hace. Necesita: T15. Cumple: RF-TAL-56. Hecho cuando: sus pruebas pasan
  sin tocarlas, sin red dice qué hacer, y `peso.e2e.ts` queda con aire para lo que sigue.
- [ ] T17 La maqueta aprobada y los textos: ofrecer horas, elegir una, «Ninguna me
  acomoda» y sus avisos. Necesita: T16. Cumple: RF-TAL-56, EX-04. Hecho cuando: la maqueta
  los dibuja, las pruebas de los textos pasan y ningún texto le pide cancelar a quien
  todavía no eligió.
- [ ] T18 El diálogo de invitar ofrece un rango o una sola hora, y dice cuántas son.
  Necesita: T17. Cumple: RF-TAL-56, EX-13, EX-18. Hecho cuando: abre con valores puestos,
  dice «9 horas», y si no cabe ninguna o todas están ocupadas lo dice ahí mismo sin borrar
  lo escrito.
- [ ] T19 La persona ve las horas, elige una y la acepta. Necesita: T17. Cumple: RF-TAL-56,
  RF-TAL-11, EX-18. Hecho cuando: se hace entero con el teclado; si la hora se ocupó o la
  invitación cambió, lo lee y ve lo que hay ahora; con otra cita que se cruza, se le avisa;
  y si la dirección dejó de estar revisada, no ve horas y lee por qué.
- [ ] T20 «Ninguna me acomoda», que pregunta antes de enviarse, en lugar de «Cancelar la
  entrevista» hasta que elija. Necesita: T19. Cumple: RF-TAL-56, EX-11. Hecho cuando: su
  postulación sigue en Me interesa y la línea de tiempo lo dice con esas palabras.
- [ ] T21 La fila de Mis postulaciones pide elegir una hora. Necesita: T19. Cumple:
  RF-TAL-09. Hecho cuando: dice el día y no nombra una hora, y sin horas libres no se marca.
- [ ] T22 El negocio ve qué ofreció, cuántas quedan, que ninguna le acomodó o que se
  acabaron, y «Ofrecer otras horas». Necesita: T18, T20. Cumple: RF-TAL-56, RF-TAL-14.
  Hecho cuando: la ficha, la lista y la línea de tiempo dicen lo mismo, también al volver
  de la ficha a la lista.
- [ ] T23 El recorrido de Rosa, Ana, Carlos y Luis de «Terminado cuando», el peso, la
  revisión de pantallas, `arquitectura/modulos/empleo.md` y lo que R20 y R21 deben mirar.
  Necesita: T21, T22. Cumple: RF-TAL-56, RF-TAL-32, EX-04, EX-11, EX-13, EX-18. Hecho
  cuando: el recorrido pasa a 375 y a 1280 px, en claro y en oscuro.
