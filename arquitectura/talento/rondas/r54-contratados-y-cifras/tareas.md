# Tareas de R54 Contratados y las cifras del aviso

Autor: FA
Fecha: 2026-12-29

Cuatro solicitudes, en orden: S1, contar las vistas (T1 a T6); S2, contratar en la base
y el servidor (T7 a T14); S3, la cuenta y las cifras (T15 a T19), y S4, la web (T20 a
T27). S1, S2 y S3 no cambian nada a la vista. S4 espera a que el diseño nuevo de R41
esté en `main`. Cada tarea empieza por su prueba.

- [x] T1 La tabla de las vistas, su sello con el día y sus registros, con los avisos de
  hoy sembrados. Cumple: RF-TAL-61, RF-TAL-24. Hecho cuando: el verificador la acepta, y
  `vistas-del-aviso` comprueba que ninguna columna guarda una hora ni una cuenta. (hecha por FA, 2026-12-30)
- [x] T2 La puerta que anota una vista. Necesita: T1. Cumple: RF-TAL-61, RF-TAL-24. Hecho
  cuando: pasan el cambio de día, el robot y el aviso que no está a la vista. (hecha por FA, 2026-12-30)
- [x] T3 El derecho, el mínimo y la puerta que lee las vistas de hasta 200 avisos.
  Necesita: T2. Cumple: RF-TAL-61, RF-TAL-18. Hecho cuando: con 25 hasta ayer y 5 hoy no
  entrega ni 25 ni 30, sino 20 o más; con 9, menos de 10; y otro local no recibe nada. (hecha por FA, 2026-12-30)
- [x] T4 La ruta que recibe la vista, con su freno. Necesita: T2. Cumple: RF-TAL-61,
  RF-TAL-24. Hecho cuando: responde 204 siempre, también con la base caída o un aviso que
  no existe. (hecha por FA, 2026-12-30)
- [x] T5 El contador manda la vista al abrir un aviso, desde su página o al lado de la
  lista. Necesita: T4. Cumple: RF-TAL-61. Hecho cuando: una recarga o quien está del lado
  de un negocio no mandan nada, y `contador-privado` comprueba que no viaja la sesión. (hecha por FA, 2026-12-30)
- [x] T6 La revisión adversaria de la S1 y `empleo.md` al día. Necesita: T3, T5. Cumple:
  RF-TAL-61, RF-TAL-24. Hecho cuando: cada hallazgo está corregido o anotado. (hecha por FA, 2026-12-30)
- [ ] T7 La situación contratada, sus pasos y su índice. Cumple: RF-TAL-61, RF-TAL-12.
  Hecho cuando: el catálogo acepta los cuatro pasos y rechaza los demás.
- [ ] T8 `responder` contrata y corrige. Necesita: T7. Cumple: RF-TAL-61, RF-TAL-12. Hecho
  cuando: pasan los casos de cada situación, el aviso cerrado, la que nadie abrió, la
  propia y el pedido repetido.
- [ ] T9 La entrevista al contratar y al corregir. Necesita: T8. Cumple: RF-TAL-61,
  RF-TAL-11. Hecho cuando: la aceptada sigue y deja ver el celular, y la propuesta se
  cancela sin contar en contra del negocio.
- [ ] T10 La etapa «contratados» en la lista y sus cantidades. Necesita: T7. Cumple:
  RF-TAL-49, RF-TAL-21. Hecho cuando: cada situación está en una sola etapa y juntas suman
  la lista.
- [ ] T11 La conversación sigue con la persona contratada, y cuenta quién escribió último.
  Necesita: T8. Cumple: RF-TAL-13, RF-TAL-61. Hecho cuando: los dos lados escriben, y Mis
  avisos lo cuenta.
- [ ] T12 Retirarse, bloquear, olvidar y volver a olvidar a una persona contratada.
  Necesita: T8. Cumple: RF-TAL-61, RF-TAL-10. Hecho cuando: en cada caso sale de la lista,
  y no queda nada suyo.
- [ ] T13 Los contratos, y la web que sabe leer lo nuevo sin ofrecerlo todavía. Necesita:
  T10. Cumple: RF-TAL-49, RF-TAL-61. Hecho cuando: la etapa vacía no viaja, y una
  postulación contratada se lee bien en los dos lados.
- [ ] T14 La carrera de dos respuestas y la revisión adversaria de la S2. Necesita: T9,
  T11, T12, T13. Cumple: RF-TAL-12, RF-TAL-61. Hecho cuando: vale la primera, y cada
  hallazgo está corregido o anotado.
- [ ] T15 Desde cuándo se cuentan las contratadas. Necesita: T8. Cumple: RF-TAL-61. Hecho
  cuando: completo y publicado otra vez empieza de cero; incompleto, sigue; y editar de 3
  a 5 se compara con 3.
- [ ] T16 La puerta de las cifras de un aviso. Necesita: T3, T10, T15. Cumple: RF-TAL-61,
  RF-TAL-10, RF-TAL-21. Hecho cuando: cada número es igual al de la lista, no gasta
  lecturas, y sin el derecho no salen las tres.
- [ ] T17 La ruta de las cifras, y las vistas en Mis avisos. Necesita: T16. Cumple:
  RF-TAL-61, RF-TAL-51, RF-TAL-18. Hecho cuando: quien solo publica recibe solo las
  vistas, y otro local, nada.
- [ ] T18 La carrera de contratar y publicar, y la medida con 10,000 postulaciones y 300
  avisos. Necesita: T17. Cumple: RF-TAL-61. Hecho cuando: ninguna contratada se pierde, y
  la solicitud dice el tiempo, bajo 200 ms.
- [ ] T19 La revisión adversaria de la S3, `empleo.md`, y el aviso a R51, R55, R56, R57
  y R58 de qué puerta leer. Necesita: T18. Cumple: RF-TAL-61. Hecho cuando: cada hallazgo está
  corregido o anotado.
- [ ] T20 Contratar y corregir desde la ficha, cada uno con su confirmación. Necesita:
  T14. Cumple: RF-TAL-61, EX-04. Hecho cuando: la confirmación dice qué leerá la persona,
  y no dice que la entrevista se cancela si sigue en pie.
- [ ] T21 Lo mismo desde la tarjeta, y la columna «Contratados». Necesita: T20. Cumple:
  RF-TAL-61, RF-TAL-49, EX-08. Hecho cuando: la tarjeta cambia de columna, se maneja con
  el teclado, y una respuesta que no salió no la mueve.
- [ ] T22 Lo que lee la persona: la noticia, la corrección y su línea de tiempo.
  Necesita: T13. Cumple: RF-TAL-61. Hecho cuando: el recorrido de Ana pasa a 375 px.
- [ ] T23 «Contrató a 1 de 3. Le faltan 2». Necesita: T17, T21. Cumple: RF-TAL-61, EX-18.
  Hecho cuando: se leen bien 1 de 1, 2 de 3, 3 de 3 y 4 de 3.
- [ ] T24 «Cerrar y avisar», con la vista previa. Necesita: T23. Cumple: RF-TAL-23,
  RF-TAL-61. Hecho cuando: quien esperaba recibe el cierre, la contratada no, y quien no
  publica no ve el botón.
- [ ] T25 Las cuatro cifras en Postulantes, con quién las ve. Necesita: T17. Cumple:
  RF-TAL-61, EX-18. Hecho cuando: pasan menos de 10, sin respuestas, desde qué día, sin el
  derecho y un servidor que no las tiene.
- [ ] T26 La columna «Vistas» en Mis avisos. Necesita: T17. Cumple: RF-TAL-51, EX-22.
  Hecho cuando: sale en la computadora, y quien solo publica la ve.
- [ ] T27 Las capturas de la maqueta y la pantalla lado a lado, a 1440 y a 375 px, el
  revisor de pantallas y el visto bueno de FA. Necesita: T20, T21, T22, T23, T24, T25, T26.
  Cumple: RF-TAL-61, EX-08, EX-22. Hecho cuando: FA dice que sí, y su respuesta está en la
  solicitud.
