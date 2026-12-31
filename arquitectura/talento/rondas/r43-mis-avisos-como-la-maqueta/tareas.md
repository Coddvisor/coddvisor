# R43 Mis avisos como la maqueta: las tareas

Autor: FA
Fecha: 2026-12-23

Van en dos solicitudes. Cada tarea empieza por su prueba, que falla. T1, T2, T3
y T6 no se necesitan entre sí y pueden ir a la vez.

## Solicitud 1: los filtros y la tabla

- [x] T1 La maqueta del rediseño vuelve a llevar los cuatro filtros con su
  número en Mis avisos, sin la columna «Vistas», con las fechas de EX-19 y
  «Cómo lo ven» en el menú. Cumple: EX-08, EX-19.
  Hecho cuando: la maqueta lo muestra a 375 px y en computadora, y sus pruebas
  en `sistema/` pasan. (hecha por FA, 2026-12-23)
- [x] T2 La política de los días de «Por vencer», de fábrica 5 y para todo
  país, con su comentario y su límite, y el permiso para leerla. Cumple:
  RF-TAL-51.
  Hecho cuando: pasan las pruebas de base «de fábrica son cinco, en cualquier
  país» y «un valor de cero o negativo se rechaza». (hecha por FA, 2026-12-23)
- [x] T3 `empleo.lo_que_espera_al_negocio` dice también cuántas personas
  postularon, con la condición de la lista. Cumple: RF-TAL-39, RF-TAL-18.
  Hecho cuando: pasan las pruebas de base «el total es igual a las filas de la
  lista, también con un retiro, un bloqueo y un olvido» y «sin permiso en el
  local no llega», y queda anotado cuánto tarda con 20 avisos de 500
  postulaciones en PostgreSQL. (hecha por FA, 2026-12-23)
- [x] T4 `GET /api/talento/avisos` acepta el filtro y dice las cuatro cuentas,
  el grupo que muestra, si venció, los días que le quedan y la zona del local.
  Necesita: T2, T3. Cumple: RF-TAL-51, RF-TAL-18.
  Hecho cuando: pasan las pruebas de servidor «un abierto y tres cerrados dan
  1, 0, 3 y 4», «sin abiertos llegan todos», «el borrador con una fecha vieja
  sigue en Abiertos», «el pausado vencido va en Cerrados», «vence hoy y mañana
  a la hora del local» y «el encargado no cuenta los de otro local». (hecha por FA, 2026-12-23)
- [x] T5 Mis avisos por páginas, con el cursor dentro del filtro (es la T5 de
  R31). Necesita: T4. Cumple: RF-TAL-51, RF-TAL-40, RF-TAL-18.
  Hecho cuando: pasan las pruebas de servidor «con más de una página por
  filtro, cada aviso llega una vez», «el encargado solo recibe los de su local
  en cada página» y «un cursor que no vale es 400». (hecha por FA, 2026-12-23)
- [x] T6 La píldora de elegir puede llevar un número al lado, y copiar un
  enlace queda en una función que usa también `CopiarEnlace`. Cumple: EX-08,
  EX-18.
  Hecho cuando: pasan las pruebas de `ui-web` «la píldora dice su nombre y su
  número al lector de pantalla» y las de copiar que ya existen. (hecha por FA, 2026-12-23)
- [x] T7 Los cuatro filtros en Mis avisos, con su texto, su dirección y lo que
  dice un filtro sin avisos. Necesita: T4, T6. Cumple: RF-TAL-51, EX-14.
  Hecho cuando: pasan las pruebas de navegador «el filtro sigue al abrir un
  aviso y volver, y al recargar», «un filtro sin avisos lo dice y deja los
  botones» y «sin avisos, la pantalla de hoy». (hecha por FA, 2026-12-23)
- [x] T8 La tabla como la maqueta: la jornada y el pago, «Postulantes» con el
  total, los que esperan y los que escribieron (es la T6 de R30), «Vence» y el
  estado. Necesita: T7. Cumple: RF-TAL-51, RF-TAL-39, RF-TAL-18, EX-18, EX-19.
  Hecho cuando: pasan las pruebas de navegador «ve 3 que esperan, responde una
  y ve 2», «quien solo publica no ve números» y «vence mañana y venció el
  17/01/2027 se leen así». (hecha por FA, 2026-12-23)
- [x] T9 «Ver más avisos» hasta el último de cada filtro (es la T9 de R31).
  Necesita: T5, T7. Cumple: RF-TAL-40, RF-TAL-51.
  Hecho cuando: pasa la prueba de navegador «con más de una página, llega hasta
  el último aviso, y los números de los botones no cambian». (hecha por FA, 2026-12-23)
- [x] T10 «Cómo lo ven» y «Copiar el enlace» en el menú de un aviso a la vista.
  Necesita: T6, T8. Cumple: RF-TAL-51.
  Hecho cuando: pasan las pruebas de navegador «copia la dirección y lo dice»,
  «si el teléfono no deja copiar, muestra el enlace», «el enlace abre sin
  cuenta» y «un borrador no los ofrece». (hecha por FA, 2026-12-23)
- [x] T11 Datos al límite y el peso: el puesto de 120 caracteres con todos sus
  números, a 375 px y en computadora, en claro y en oscuro. Necesita: T8, T9,
  T10. Cumple: EX-08, EX-18, RF-TAL-51.
  Hecho cuando: `datos-al-limite.e2e.ts` y `peso.e2e.ts` pasan, y
  `revisor-de-pantallas` no deja hallazgos abiertos. (hecha por FA, 2026-12-23)
- [x] T12 La revisión adversaria de esta solicitud, «Lo que se decidió en R43»
  en `arquitectura/modulos/empleo.md`, y marcadas como hechas la T5 y la T9 de
  R31 y la T6 de R30. Necesita: T1, T11. Cumple: RF-TAL-51.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa. (hecha por FA, 2026-12-24)

## Solicitud 2: el uso del plan

- [x] T13 `empleo.publicaciones_del_mes`, y `publicar_aviso` decide con ella,
  desde su último cuerpo en `main`. Si la T11 de R40 ya está unida, su ruta
  pasa a usarla. Cumple: RF-TAL-05.
  Hecho cuando: pasan la prueba de base «publicar y la cuenta dan el mismo
  número» y todas las pruebas y carreras de publicar que ya existen, sin
  cambiar ninguna. (hecha por FA, 2026-12-28)
- [x] T14 `GET /api/talento/publicaciones-del-mes`: cuántas usó, cuántas trae
  el plan, su nombre y cuándo vuelven. Necesita: T13. Cumple: RF-TAL-51,
  RF-TAL-05, RF-TAL-18.
  Hecho cuando: pasan las pruebas de servidor «2 de 3, y después de publicar 3
  de 3», «el primer día del mes, 0», «con dos zonas cuenta el mes del que va
  más atrás» y «quien solo revisa no lo recibe». (hecha por FA, 2026-12-28)
- [x] T15 La frase y la barra del plan en Mis avisos. Necesita: T12, T14.
  Cumple: RF-TAL-51, RF-TAL-05, EX-19.
  Hecho cuando: pasan las pruebas de navegador «usó 3 de 3 dice cuándo vuelven»
  y «si el uso del plan falla, la lista se ve sin la frase», a 375 px y en
  computadora. (hecha por FA, 2026-12-28)
- [ ] T16 La revisión adversaria y la de pantallas de esta solicitud,
  `empleo.md` al día, y la prueba con una persona que nunca usó Talento.
  Necesita: T15. Cumple: RF-TAL-51, RF-TAL-05.
  Hecho cuando: no quedan hallazgos abiertos, `pnpm verificar` pasa y la
  solicitud dice qué entendió esa persona de un borrador en «Abiertos».
