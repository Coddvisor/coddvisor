# Tareas de R41 Postulantes por etapa

Autor: FA
Fecha: 2026-12-23

Tres solicitudes, en orden: S1, la base (T1 a T5); S2, el servidor (T6 a T9), y
S3, la web (T10 a T17). La S1 y la S2 no cambian nada a la vista. La S3 espera a
que la solicitud 715 esté en `main`. Cada tarea empieza por su prueba.

El cambio del 30-dic-2026 suma dos: S4, los datos de la tarjeta (T18 y T19), y S5,
la pantalla como el modelo (T20 a T25).

- [x] T1 La etapa de cada postulación y las filas que el negocio ve, en
  `postulantes-por-etapa.test.ts`. Cumple: RF-TAL-49, RF-TAL-21. Hecho cuando:
  cada situación del catálogo está en una sola etapa, y pasan los casos de la
  entrevista cancelada y del aviso cerrado o vencido. (hecha por FA, 2026-12-23)
- [x] T2 La lista con su etapa, el nombre de lo ya abierto y el rechazo a seguir
  desde otro aviso. Necesita: T1. Cumple: RF-TAL-10, RF-TAL-49. Hecho cuando: sin
  abrir no trae nombre, abierta lo trae para otro integrante sin otra vista, y
  `salida-vista-anotada` acepta solo eso. (hecha por FA, 2026-12-23)
- [x] T3 Las primeras de cada etapa y cuántas son. Necesita: T2. Cumple:
  RF-TAL-49, RF-TAL-21. Hecho cuando: las cantidades suman la lista, ninguna se
  repite ni falta al pasar de página, y retirarse o bloquear baja la cantidad. (hecha por FA, 2026-12-23)
- [x] T4 El seguimiento trae los toques posibles y sus motivos. Cumple:
  RF-TAL-12, RF-TAL-49. Hecho cuando: leerlo no gasta lecturas, y una que nadie
  abrió no trae ninguno. (hecha por FA, 2026-12-23)
- [x] T5 La medida con 10,000 postulaciones en un aviso y un millón en la tabla, y
  la revisión adversaria de la S1. Necesita: T3, T4. Cumple: RF-TAL-49,
  RF-TAL-10. Hecho cuando: la solicitud dice el tiempo, bajo 200 ms, y cada
  hallazgo está corregido o anotado. (hecha por FA, 2026-12-24)
- [x] T6 Los contratos y la ruta de la lista por etapa. Necesita: T3. Cumple:
  RF-TAL-49, RF-TAL-10, RF-TAL-21. Hecho cuando: `nada-automatico` recorre las
  etapas, y el pedido de la web de hoy responde igual que antes. (hecha por FA, 2026-12-24)
- [x] T7 El seguimiento ampliado y la carrera de dos respuestas. Necesita: T4.
  Cumple: RF-TAL-12, RF-TAL-49. Hecho cuando: la segunda recibe 409 y lee la
  etapa en que quedó. (hecha por FA, 2026-12-24)
- [x] T8 La ruta que dice a qué aviso lleva el menú. Necesita: T3. Cumple:
  RF-TAL-49. Hecho cuando: pasan los casos del que más espera, el empate, ninguno
  y el integrante de un solo local. (hecha por FA, 2026-12-24)
- [x] T9 La revisión adversaria de la S2 y `empleo.md` al día. Necesita: T5, T6,
  T7, T8. Cumple: RF-TAL-10, RF-TAL-49. Hecho cuando: cada hallazgo está
  corregido o anotado, y la página del módulo nombra las rutas. (hecha por FA, 2026-12-24)
- [x] T10 La maqueta aprobada con las seis etapas, el nombre después de abrir y
  «Responder». Cumple: RF-TAL-49, EX-22. Hecho cuando: su prueba en `sistema/`
  pasa, y la maqueta dice lo mismo que RF-TAL-10 y RF-TAL-49. (hecha por FA, 2026-12-28)
- [x] T11 La pantalla de Postulantes baja aparte, sin cambiar lo que hace, y se
  mide. Cumple: EX-08, RF-TAL-49. Hecho cuando: sus pruebas de hoy pasan igual, y
  la solicitud dice cuánto peso quedó libre. (hecha por FA, 2026-12-28)
- [x] T12 `Pestanas` y `Tablero`, con sus historias en claro y en oscuro.
  Necesita: T10. Cumple: EX-08, EX-18. Hecho cuando: se manejan con el teclado, y
  axe pasa a 375 y a 1280 px. (hecha por FA, 2026-12-28)
- [x] T13 La lista por etapa, con sus cantidades y el nombre en la tarjeta.
  Necesita: T6, T11, T12. Cumple: RF-TAL-49, RF-TAL-10, EX-04. Hecho cuando: el
  recorrido en el celular pasa, y al cambiar de cuenta no queda ningún nombre. (hecha por FA, 2026-12-28)
- [x] T14 Las columnas en la computadora, la ficha en un panel y recordar la
  elección. Necesita: T13. Cumple: RF-TAL-49, EX-08. Hecho cuando: pasan los
  casos a 1280 y a 1024 px, y volver a entrar abre la misma vista. (hecha por FA, 2026-12-28)
- [x] T15 «Responder» desde la tarjeta. Necesita: T7, T13. Cumple: RF-TAL-12,
  RF-TAL-49, EX-04. Hecho cuando: responder otro día no gasta lecturas, la
  tarjeta cambia de etapa, y una respuesta que no salió no la mueve. (hecha por FA, 2026-12-28)
- [x] T16 «Postulantes» en el menú, su página y el cambio de aviso. Necesita: T8,
  T13. Cumple: RF-TAL-49, EX-22. Hecho cuando: lleva al aviso que más espera, no
  se ve sin permiso, y el título dice lo mismo que el menú. (hecha por FA, 2026-12-28)
- [x] T17 El recorrido completo de Rosa, el peso y la revisión de pantallas.
  Necesita: T14, T15, T16. Cumple: RF-TAL-49, EX-08, EX-18. Hecho cuando: el
  recorrido pasa, la web no supera su techo, y cada hallazgo está corregido o
  anotado con su motivo. (hecha por FA, 2026-12-28)
- [x] T18 La lista dice los toques posibles y, de lo ya abierto, el distrito y la
  experiencia. Necesita: T3. Cumple: RF-TAL-10, RF-TAL-12, RF-TAL-49. Hecho
  cuando: los toques son los de la ficha en cada situación, y sin abrir, retirada,
  bloqueada u olvidada no trae ningún dato de la persona. (hecha por FA, 2026-12-30)
- [x] T19 El contrato, la ruta y la revisión adversaria de la S4. Necesita: T18.
  Cumple: RF-TAL-10, RF-TAL-49. Hecho cuando: la web publicada sigue igual con el
  servidor nuevo, y cada hallazgo está corregido o anotado. (hecha por FA, 2026-12-30)
- [ ] T20 La maqueta del rediseño muestra Postulantes como el modelo. Cumple:
  RF-TAL-49. Hecho cuando: su prueba en `sistema/` pasa.
- [x] T21 `Tablero` con el color de cada columna, en claro y en oscuro. Cumple:
  EX-08, EX-18. Hecho cuando: sus historias pasan axe a 375 y a 1280 px, y el color
  nunca es lo único que distingue una etapa. (hecha por FA, 2026-12-30)
- [x] T22 El encabezado del aviso, con su sueldo, compartir y cerrar. Cumple:
  RF-TAL-49, EX-22, EX-04. Hecho cuando: pasan los casos publicado, cerrado y sin
  permiso, y la pestaña del navegador dice «Postulantes». (hecha por FA, 2026-12-30)
- [x] T23 Las tarjetas con iniciales, datos y un botón por respuesta, y abrir en
  columnas. Necesita: T19, T21. Cumple: RF-TAL-12, RF-TAL-49, EX-04. Hecho cuando:
  cada botón mueve la tarjeta y sus cantidades, y una sin abrir lleva solo «Abrir». (hecha por FA, 2026-12-30)
- [x] T24 El celular: las etapas arriba, las mismas tarjetas, y abre en Nuevos.
  Necesita: T23. Cumple: RF-TAL-49, EX-18. Hecho cuando: el recorrido pasa a 375 px
  y con la letra agrandada. (hecha por FA, 2026-12-30)
- [x] T25 Modelo y pantalla lado a lado, el peso y la revisión de pantallas.
  Necesita: T20, T22, T24. Cumple: RF-TAL-49, EX-08, EX-18. Hecho cuando: FA dio su
  visto bueno a las capturas, y la web no supera su techo. (hecha por FA, 2026-12-30)
