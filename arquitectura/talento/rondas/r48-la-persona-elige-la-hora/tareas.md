# R48 La persona elige la hora de su entrevista: las tareas

Autor: FA
Fecha: 2026-12-23

Van en tres solicitudes: S1, la base (T1 a T9); S2, el servidor (T10 a T13); S3, las
pantallas (T14 a T20). Cada una espera a que la anterior esté unida.

## S1: la base

- [ ] T1 La prueba de la migración con entrevistas de antes: una propuesta a hora
  fija y dos aceptadas que ya se cruzan en el mismo local. Cumple: RF-TAL-56. Hecho
  cuando: falla porque las columnas no existen.
- [ ] T2 Las cinco columnas de `empleo.entrevista`, sus revisiones y la restricción
  `entrevista_sin_cruces`. Necesita: T1. Cumple: RF-TAL-56, RF-TAL-14. Hecho cuando: la
  prueba de T1 pasa, 15:30 choca con 15:20 por 20 minutos y 15:40 no.
- [ ] T3 Los minutos que se pueden ofrecer y el de fábrica, como datos con fecha.
  Necesita: T2. Cumple: RF-TAL-56, EX-13. Hecho cuando: una prueba dice que el de
  fábrica está en la lista y que un cambio con fecha no toca lo ya ofrecido.
- [ ] T4 `empleo.horas_de_la_entrevista`: qué horas quedan, sin las pasadas, las
  ocupadas ni las que se cruzan, y su envoltura para la persona. Necesita: T2, T3.
  Cumple: RF-TAL-56. Hecho cuando: de 15:00 a 18:00 cada 20 minutos da 9; otro local
  del negocio no las tapa; una cancelada vuelve; y la persona no recibe de quién es
  ninguna.
- [ ] T5 Proponer con un rango o con una sola hora. Necesita: T4. Cumple: RF-TAL-56,
  RF-TAL-14. Hecho cuando: con todas las horas ocupadas no se propone, con algunas sí,
  una vigente sin horas la cierra la nueva, y una llamada como la de hoy propone una
  sola hora.
- [ ] T6 Aceptar con la hora elegida, con la traba del local. Necesita: T4. Cumple:
  RF-TAL-56, RF-TAL-14, RF-TAL-11. Hecho cuando: una hora no ofrecida, pasada u
  ocupada se rechaza cada una con su error, sin decir de quién es; y el celular sale al
  elegir y se cuenta desde esa hora.
- [ ] T7 `empleo.ninguna_me_acomoda`. Necesita: T5. Cumple: RF-TAL-56. Hecho cuando: la
  invitación termina, ninguna cancelación se cuenta y se puede ofrecer otra.
- [ ] T8 Las cinco lecturas dicen qué se ofreció, qué queda, cómo terminó y, solo a la
  persona, si ya tiene otra entrevista a esa hora. Necesita: T6, T7. Cumple: RF-TAL-56,
  RF-TAL-14. Hecho cuando: Mis postulaciones no esconde una invitación mientras le
  quede una hora, y ninguna lectura del negocio trae la otra cita.
- [ ] T9 Olvidar, bloquear y retirar sueltan la hora; los sellos, la foto y la revisión
  adversaria de la base. Necesita: T8. Cumple: RF-TAL-56, RF-TAL-14. Hecho cuando: las
  pruebas de la base pasan y cada hallazgo está corregido o anotado con su motivo.

## S2: el servidor

- [ ] T10 Los contratos, `horasOfrecidas()` y proponer con un rango. Necesita: T9.
  Cumple: RF-TAL-56, RF-TAL-14. Hecho cuando: los mismos casos dan las mismas horas en
  `horasOfrecidas()` y en la base, y el pedido de la web de hoy sigue valiendo.
- [ ] T11 Elegir la hora y «Ninguna me acomoda», con sus errores en palabras de quien
  los lee. Necesita: T10. Cumple: RF-TAL-56, RF-TAL-11, EX-04. Hecho cuando: el mismo
  número de operación da lo mismo, y aceptar sin decir la hora, como la web de hoy,
  elige la primera.
- [ ] T12 Las carreras: dos personas por la misma hora, y el negocio que cancela
  mientras ella elige. Necesita: T11. Cumple: RF-TAL-56, RF-TAL-14. Hecho cuando: en la
  imagen de Supabase gana una sola, y la otra lee que se ocupó y ve las que quedan.
- [ ] T13 La revisión adversaria y la de privacidad del servidor. Necesita: T12. Cumple:
  RF-TAL-56, RF-TAL-11. Hecho cuando: cada hallazgo está corregido o anotado con su
  motivo.

## S3: las pantallas

- [ ] T14 La maqueta aprobada y los textos: ofrecer horas, elegir una, «Ninguna me
  acomoda» y sus avisos. Necesita: T13. Cumple: RF-TAL-56, EX-04. Hecho cuando: la
  maqueta los dibuja y las pruebas de los textos pasan.
- [ ] T15 La pantalla de la postulación de la persona baja en su propio archivo, sin
  cambiar lo que hace. Necesita: T13. Cumple: RF-TAL-56. Hecho cuando: sus pruebas pasan
  sin tocarlas, sin red dice qué hacer, y `peso.e2e.ts` queda con aire para lo que
  sigue.
- [ ] T16 El diálogo de invitar ofrece un rango o una sola hora, y dice cuántas son.
  Necesita: T14. Cumple: RF-TAL-56, EX-13, EX-18. Hecho cuando: abre con valores puestos,
  dice «9 horas», y si todas están ocupadas lo dice ahí mismo sin borrar lo escrito.
- [ ] T17 La persona ve las horas, elige una y la acepta. Necesita: T14, T15. Cumple:
  RF-TAL-56, RF-TAL-11, EX-18. Hecho cuando: se hace entero con el teclado; si la hora se
  acaba de ocupar, lo lee y ve las que quedan; y con otra cita a esa hora, se le avisa.
- [ ] T18 «Ninguna me acomoda», que pregunta antes de enviarse, en lugar de «Cancelar
  la entrevista» hasta que elija. Necesita: T17. Cumple: RF-TAL-56, EX-11. Hecho cuando:
  su postulación sigue en Me interesa y la línea de tiempo lo dice con esas palabras.
- [ ] T19 El negocio ve qué ofreció, cuántas quedan, que ninguna le acomodó o que se
  acabaron, y «Ofrecer otras horas». Necesita: T16, T18. Cumple: RF-TAL-56, RF-TAL-14.
  Hecho cuando: la ficha, la lista y la línea de tiempo dicen lo mismo.
- [ ] T20 El recorrido de Rosa, Ana, Carlos y Luis de «Terminado cuando», el peso, la
  revisión de pantallas y `arquitectura/modulos/empleo.md`. Necesita: T19. Cumple:
  RF-TAL-56, EX-04, EX-11, EX-13, EX-18. Hecho cuando: el recorrido pasa a 375 y a 1280
  px, en claro y en oscuro.
