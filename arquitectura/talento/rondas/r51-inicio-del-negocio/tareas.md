# R51 Inicio del negocio: las tareas

Autor: FA
Fecha: 2026-12-28

Van en tres solicitudes. Cada tarea empieza por su prueba, que falla. S1 y S2 no
se necesitan entre sí. S3 necesita las dos.

## Solicitud 1: la base y la ruta

- [x] T1 Las pruebas de fugas reconocen un primer nombre recortado. Cumple:
  RF-TAL-10. Hecho cuando: una puerta de prueba que entrega solo la primera
  palabra del nombre hace fallar la revisión, y las de hoy siguen pasando. (hecha por FA, 2026-12-28)
- [x] T2 `empleo.cuentas_de_avisos`, y `empleo.lo_que_espera_al_negocio` la usa
  con su misma firma y su tope. Cumple: RF-TAL-39. Hecho cuando: las pruebas de
  Mis avisos y de Postulantes pasan sin cambiarlas. (hecha por FA, 2026-12-28)
- [x] T3 `empleo.pendientes_del_negocio`, con la fecha de la primera que espera y
  cuándo termina el aviso. Necesita: T2. Cumple: RF-TAL-58, RF-TAL-39, RF-TAL-18.
  Hecho cuando: pasan las pruebas de base de la suma con más de 200 avisos, las
  tres fechas, la de más de 10 días, el retiro, el bloqueo, el olvido y el
  encargado de un solo local. (hecha por FA, 2026-12-28)
- [x] T4 La política de los días de entrevistas, de fábrica 7, y el índice de las
  aceptadas. Cumple: RF-TAL-58. Hecho cuando: un valor de cero se rechaza, y la
  consulta usa el índice en PostgreSQL. (hecha por FA, 2026-12-28)
- [x] T5 `empleo.proxima_entrevista_del_negocio`, con el primer nombre. Necesita:
  T1, T4. Cumple: RF-TAL-58, RF-TAL-10, RF-TAL-18. Hecho cuando: pasan las pruebas
  de base de siete y ocho días, propuesta, cancelada y pasada, la postulación
  propia, la que nadie abrió, el retiro, el bloqueo y el olvido. (hecha por FA, 2026-12-28)
- [x] T6 La medida con 300 avisos y 20,000 postulaciones en PostgreSQL. Necesita:
  T3, T5. Cumple: RF-TAL-58. Hecho cuando: queda anotado cuánto tarda cada puerta
  y, si pasa de 200 ms, se corrige antes de seguir. (hecha por FA, 2026-12-28)
- [x] T7 El contrato y `GET /api/talento/negocio/inicio`, con los avisos abiertos,
  lo de quien revisa y a qué aviso lleva «Revisar postulantes». Necesita: T3, T5.
  Cumple: RF-TAL-58, RF-TAL-18. Hecho cuando: pasan las pruebas de servidor de los
  2 y 4 que esperan, de quien solo publica, de quien solo revisa y de otro local. (hecha por FA, 2026-12-28)
- [x] T8 «Por resolver» en la ruta: el orden, cinco filas y el total. Necesita:
  T7. Cumple: RF-TAL-58, EX-15. Hecho cuando: pasan las pruebas de servidor del
  orden, de siete cosas que dan cinco y un total de 7, y de no gastar lecturas. (hecha por FA, 2026-12-28)
- [x] T9 La revisión adversaria de S1, «Lo que se decidió en R51» en `empleo.md` y
  el inventario de datos personales. Necesita: T6, T8. Cumple: RF-TAL-58,
  RF-TAL-10. Hecho cuando: cada hallazgo está corregido o anotado con su motivo, y
  `pnpm verificar` pasa. (hecha por FA, 2026-12-30)

## Solicitud 2: las piezas y la maqueta

- [x] T10 La maqueta del rediseño dibuja este Inicio: claro, dos accesos, tres
  cifras y sus renglones. Cumple: EX-07, EX-31. Hecho cuando: se ve a 375 px y en
  computadora, y sus pruebas en `sistema/` pasan. (hecha por FA, 2026-12-29)
- [x] T11 Los accesos: ícono, nombre y detalle, con uno principal. Cumple: EX-07,
  EX-10, EX-18. Hecho cuando: su historia pasa axe en claro y en oscuro, y se
  maneja con el teclado. (hecha por FA, 2026-12-28)
- [x] T12 La banda de cifras, de una a cuatro, que se reparten el ancho. Cumple:
  EX-07, EX-18. Hecho cuando: su historia pasa a 375 y a 1280 px sin mover la
  página de lado. (hecha por FA, 2026-12-28)
- [x] T13 La fila con ícono, detalle y botón. Cumple: EX-15, EX-18. Hecho cuando:
  con el texto más largo, a 360 px, el botón mide 48 px y no tapa nada. (hecha por FA, 2026-12-28)
- [x] T14 Las horas del saludo en el formato del país. Cumple: RF-TAL-58. Hecho
  cuando: un país con las horas fuera de orden se rechaza. (hecha por FA, 2026-12-29)
- [x] T15 La revisión de pantallas y de reglas de S2. Necesita: T10, T11, T12, T13,
  T14. Cumple: EX-18, EX-10. Hecho cuando: cada hallazgo está corregido o anotado,
  y `pnpm verificar` pasa. (hecha por FA, 2026-12-30)

## Solicitud 3: la pantalla

- [x] T16 El saludo: la hora del negocio y el primer nombre. Necesita: T14. Cumple:
  RF-TAL-58. Hecho cuando: `saludo.test.ts` pasa a las 4:59, 5:00, 12:00 y 19:00,
  con el celular en otra zona, sin nombre y con un país que no dice sus horas. (hecha por FA, 2026-12-30)
- [x] T17 La página `/negocio/inicio`, que baja aparte, con el saludo, los accesos
  y las cifras. Necesita: T7, T11, T12, T16. Cumple: RF-TAL-58,
  RF-TAL-18, EX-19. Hecho cuando: el navegador muestra las cifras de Rosa, y quien
  no publica o no revisa no ve lo que no le toca. (hecha por FA, 2026-12-30)
- [x] T18 «Por resolver», cuántas más hay y cuántas personas postularon. Necesita:
  T8, T13, T17. Cumple: RF-TAL-58, EX-15, EX-31. Hecho cuando: cada tipo de renglón
  lleva a donde se resuelve, y sin ninguno lee que está al día. (hecha por FA, 2026-12-30)
- [x] T19 Sin avisos, sin conexión y sin acceso al negocio. Necesita: T17. Cumple:
  EX-14, EX-04. Hecho cuando: cada caso dice qué pasó y ofrece un paso. (hecha por FA, 2026-12-30)
- [x] T20 La fila «Inicio» en el menú, el botón de Mi cuenta y la invitación. Del
  menú de la cuenta, que es de R52, solo a dónde llevan el logo y «Ir a mi
  negocio». Necesita: T17. Cumple: RF-TAL-58, EX-22, EX-26. Hecho cuando: se marca
  una sola fila, también en el celular a 360 px con letra grande, y volver después
  de entrar sigue igual. (hecha por FA, 2026-12-30)
- [x] T21 El recorrido completo de Rosa y del encargado, el peso y las capturas a
  375 px y en computadora, en claro y en oscuro. Necesita: T18, T19, T20. Cumple:
  RF-TAL-58, EX-18. Hecho cuando: el recorrido pasa y la web no supera su techo. (hecha por FA, 2026-12-30)
- [ ] T22 Las revisiones de S3 y `empleo.md` al día. Necesita: T21. Cumple:
  RF-TAL-58, RF-TAL-10. Hecho cuando: cada hallazgo está corregido o anotado con su
  motivo, y `pnpm verificar` pasa.
