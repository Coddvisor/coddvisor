# R13 El panel del equipo de Coddvisor: las tareas

Autor: FE
Fecha: 2026-12-11

Cinco solicitudes de código (la 4 se partió en 4a y 4b el 14-dic-2026), que salen de `main` cuando esta solicitud del
plan esté unida (el plan, «Las solicitudes»). Cada migración es un solo
archivo, con la fecha que sigue a la última de `main`, y crece tarea por
tarea dentro de su rama: se edita hasta que se une, nunca después. Cada tarea
que la toca rehace la foto con `pnpm foto`, y cada commit deja
`pnpm verificar` en verde. Cada tarea empieza por su prueba, y un commit
ordena o cambia lo que hace, nunca los dos.

## Solicitud 1: los roles y lo anotado

- [x] T1 Las pruebas de los roles, que fallan, en
  `paquetes/base/pruebas/roles-del-equipo.test.ts`: solo cifras no recibe la
  cola ni los negocios aunque llame la puerta; quien revisa no recibe quién
  ve el panel y quien administra sí; una cuenta sin el segundo paso de esta
  sesión no recibe nada. Cumple: RF-TAL-25, RF-TAL-24. Hecho cuando: fallan
  porque hoy todo rol del equipo pasa, y el resto de `pnpm verificar` pasa. (hecha por FE, 2026-12-11)
- [x] T2 El catálogo de roles: `control.rol_del_equipo` y
  `control.parte_del_rol_del_equipo`, de clase control y en la lista de
  control de BD-16, con fecha, y sembrados con solo cifras, revisa y
  administra (el plan, decisión 3). `rol_del_equipo` de
  `control.equipo_coddvisor` pasa a ser una clave foránea hacia el catálogo
  (`-- reemplaza:`), y las filas `revisor` siguen valiendo. Necesita: T1.
  Cumple: RF-TAL-25. Hecho cuando: la migración aplica sobre la foto de
  `main` y una fila `revisor` de antes sigue entrando a la cola. (hecha por FE, 2026-12-11)
- [x] T3 `identidad.equipo_puede(parte)` y `empleo.revisar_equipo(parte)`, que
  reemplaza a la de hoy. La cola, el caso y resolver piden la parte «cola».
  Necesita: T2. Cumple: RF-TAL-25, RF-TAL-06, RF-TAL-14, RF-TAL-17. Hecho
  cuando: las pruebas de T1 pasan. (hecha por FE, 2026-12-11)
- [x] T4 Las pruebas de lo anotado, que fallan, en
  `paquetes/base/pruebas/lo-anotado.test.ts`: aprobar deja quién, cuándo y
  qué, y nadie lo cambia ni lo borra; abrir un caso y la lista de negocios
  quedan anotados; mirar las cifras no anota nada; con la política en 0
  años, lo anotado y el caso dicen qué y cuándo, sin quién. Necesita: T3.
  Cumple: RF-TAL-25, RF-TAL-06. Hecho cuando: fallan por lo que falta (la
  puerta `decision`, el vaciado), y el resto pasa. (hecha por FE, 2026-12-11)
- [x] T5 `control.lectura_del_equipo` suma las puertas `negocios` y
  `decision`, su cuenta puede quedar vacía, y el disparador nuevo solo deja
  vaciar la cuenta. `resolver_revision` anota `decision` solo cuando de
  verdad resuelve. `02-base-de-datos.md` dice que este libro solo vacía su
  cuenta. Necesita: T4. Cumple: RF-TAL-25, RF-TAL-06. Hecho cuando: las
  pruebas de lo anotado, salvo la de los 2 años, pasan. (hecha por FE, 2026-12-11)
- [x] T6 La política `talento.anios_con_nombre_en_lo_anotado = 2` y la fase
  nueva de `empleo.trabajo_anonimizar_vencidos`: vacía la cuenta de lo
  anotado y `resuelto_por` de los casos pasados los años de la política, sin
  borrar filas, y repetirla no cambia nada. `aplicaciones/servidor/src/trabajos.ts`
  la corre con las demás. Necesita: T5. Cumple: RF-TAL-25. Hecho cuando: la
  prueba de los 2 años pasa, y una corrida repetida no anota nada. (hecha por FE, 2026-12-11)
- [x] T7 La carrera `aplicaciones/servidor/pruebas/carreras/decidir-a-la-vez.test.ts`:
  dos personas deciden el mismo caso; vale la primera, la otra recibe 409 y
  queda una sola anotación de decisión. Necesita: T5. Cumple: RF-TAL-06,
  RF-TAL-25. Hecho cuando: pasa en PostgreSQL de verdad. (hecha por FE, 2026-12-11)
- [x] T8 Si la tarea T40 de R9 ya está en `main`: preparar la base suma el rol
  de cada persona del equipo, con su prueba. Si no, esta tarea se cierra
  diciendo que lo hará T40. Necesita: T2. Cumple: RF-TAL-25. Hecho cuando: la
  prueba de preparar la base pasa con un rol de cada tipo, o la nota queda en
  la solicitud. (hecha por FE, 2026-12-11)
- [x] T9 La revisión de esta solicitud: `revisor-de-base` sobre la migración y
  `/revision-adversaria` (permisos y datos personales). Necesita: T6, T7, T8.
  Cumple: RF-TAL-25. Hecho cuando: cada hallazgo que se reproduce tiene su
  prueba y su arreglo, y los descartados dicen por qué en la solicitud. (hecha por FE, 2026-12-11)

## Solicitud 2: el contador y las cifras

- [x] T10 Las pruebas del contador, que fallan, en
  `paquetes/base/pruebas/contador.test.ts`: tres visitas a la lista de avisos
  dan tres en esa hora y esa página, sin datos de nadie; dos visitas a dos
  avisos de dos negocios dan «Un aviso» con 2 y ningún nombre; un día sin
  visitas da cero; un navegador de la lista de robots no se cuenta. Necesita:
  T9. Cumple: RF-TAL-24. Hecho cuando: fallan porque no hay contador, y el
  resto pasa. (hecha por FE, 2026-12-11)
- [x] T11 La zona horaria como dato del país: `pais.zona_horaria` en
  `nucleo.parametro_legal`, de tipo texto, sembrada para el Perú en
  `paquetes/paises/pe/semillas.ts`. Necesita: T10. Cumple: RF-TAL-24. Hecho
  cuando: su prueba lee `America/Lima` para el Perú con la fecha de hoy. (hecha por FE, 2026-12-11)
- [x] T12 Los catálogos de `empleo`: `tipo_de_pagina`, `origen_de_visita` y
  `patron_de_robot`, con fecha y sembrados. Necesita: T10. Cumple: RF-TAL-24.
  Hecho cuando: la migración aplica y el revisor de la base los acepta. (hecha por FE, 2026-12-11)
- [x] T13 `control.visita_por_hora` en la lista de control de BD-16, a la
  vista, y `empleo.anotar_visita`, que suma en su fila en una transacción
  corta. Necesita: T11, T12. Cumple: RF-TAL-24. Hecho cuando: las pruebas de
  T10 sobre contar pasan. (hecha por FE, 2026-12-11)
- [x] T14 Las pruebas de las cifras, que fallan: postulaciones y respondidas a
  tiempo por hora y por día en la zona del país, negocios verificados y
  avisos abiertos y pausados, sin un nombre. Necesita: T13. Cumple:
  RF-TAL-24. Hecho cuando: fallan porque no hay cifras. (hecha por FE, 2026-12-11)
- [x] T15 `empleo.cifras_de_talento`, el índice sobre
  `empleo.postulacion (enviada_en)` y su lugar en `APERTURAS_SIN_NEGOCIO`, con
  su porqué. Necesita: T14. Cumple: RF-TAL-24. Hecho cuando: las pruebas de
  T14 pasan y el revisor acepta la apertura nueva. (hecha por FE, 2026-12-11)
- [x] T16 La ruta `POST /api/talento/visitas`: solo el origen de la web real,
  que sale del entorno; los patrones de robot; un freno por dirección en la
  memoria, sin guardarla ni anotarla; responde 204 aunque no cuente. Primero
  sus pruebas. Necesita: T13. Cumple: RF-TAL-24. Hecho cuando: sus pruebas
  pasan, también la de la base caída. (hecha por FE, 2026-12-11)
- [x] T17 La revisión de esta solicitud: `revisor-de-base` y
  `/revision-adversaria` (una ruta pública que escribe). Necesita: T15, T16.
  Cumple: RF-TAL-24. Hecho cuando: cada hallazgo que se reproduce tiene su
  prueba y su arreglo. (hecha por FE, 2026-12-11)

## Solicitud 3: las rutas del equipo

- [x] T18 Las pruebas de las rutas, que fallan, en
  `aplicaciones/servidor/pruebas/panel-del-equipo.test.ts`: cada ruta según
  el rol, y 404 a lo que no ve; ninguna ruta suma a alguien al equipo; la
  lista de negocios dice si el RUC figura activo y habido y desde cuándo; un
  caso de cada tipo se decide con su motivo cuando corresponde. Necesita:
  T17. Cumple: RF-TAL-25, RF-TAL-24, RF-TAL-04, RF-TAL-06, RF-TAL-14,
  RF-TAL-17. Hecho cuando: fallan porque no hay rutas. (hecha por FE, 2026-12-11)
- [x] T19 `empleo.negocios_del_equipo(cursor, limite)`, que anota `negocios`,
  `empleo.quienes_ven_el_panel()` y `empleo.lo_anotado(cursor)`, con sus
  pruebas en la base. Necesita: T18. Cumple: RF-TAL-25, RF-TAL-04. Hecho
  cuando: sus pruebas pasan y la lista se pagina por cursor. (hecha por FE, 2026-12-12)
- [x] T20 Los contratos en `modulos/empleo/contratos/equipo.ts` y las rutas
  `GET /api/equipo/talento/cifras?periodo=`, `/negocios`, `/quienes` y
  `/anotado`, con la skill `ruta-de-api`. Necesita: T15, T19. Cumple:
  RF-TAL-24, RF-TAL-25, RF-TAL-04. Hecho cuando: las pruebas de T18 pasan. (hecha por FE, 2026-12-12)

## Solicitud 4a: el contador del navegador y las piezas

Empieza con la solicitud 3 en `main`: sus tareas solo necesitan las rutas
(T20), no el marco de R12.

- [x] T21 Las pruebas del contador del navegador, que fallan, en
  `aplicaciones/talento/src/contador.test.ts`: una recarga, volver atrás, un
  navegador manejado por un programa y `/equipo` no mandan nada; si mandar
  falla, la página no cambia. Necesita: T20. Cumple: RF-TAL-24. Hecho
  cuando: fallan porque no hay contador. (hecha por FE, 2026-12-14)
- [x] T22 `aplicaciones/talento/src/contador.ts`, que manda la visita después
  de pintar, y su llamada en `rutas/raiz.tsx`. Necesita: T21. Cumple:
  RF-TAL-24. Hecho cuando: las pruebas de T21 pasan. (hecha por FE, 2026-12-14)
- [x] T23 `GraficoDeBarras`, con su texto para quien no ve, y
  `ListaConBarras`, en `paquetes/ui-web/src/`, con sus historias en claro y
  en oscuro (skill `sistema-de-diseno`). Necesita: T20. Cumple: RF-TAL-24.
  Hecho cuando: sus historias y su revisión de accesibilidad pasan. (hecha por FE, 2026-12-14)

## Solicitud 4b: los textos y las pantallas

Empieza cuando está en `main` la solicitud 4a. (Cambio del 20-dic-2026, a aprobar por la fundadora: antes
esperaba también el marco y `equipo.tsx` de R12, sus solicitudes 3 y 6b. El
marco ya está en `main`; las pantallas de cifras esperan `TarjetaDeCifra`, de
la solicitud 4a de R12, y la cola ya no espera a la 6b: la fundadora adelantó
la cola «Revisión de avisos» el 20-dic-2026. La razón de esperar de T24 era
solo que el catálogo no deja claves sin uso.)

- [ ] T24 Los textos del panel en `paquetes/textos/catalogo/es-PE/talento.json`
  (skill `textos`). Necesita: T20. Cumple: RF-TAL-24, RF-TAL-25. Hecho
  cuando: la prueba de palabras de Talento pasa con ellos. (Cambio del
  20-dic-2026, a aprobar por la fundadora: el catálogo no deja una clave sin uso, y las pantallas que las
  usan son T26 a T28. Por eso T24 va en la misma solicitud 4b que ellas y la
  prueba de palabras se mira con la solicitud entera, no tarea por tarea. El
  orden es uno solo: T24, T25, y después T26 a T28, que usan sus claves.)
- [ ] T25 La prueba de punta a punta, que falla, en
  `aplicaciones/talento/pruebas-e2e/panel-del-equipo.e2e.ts`: el menú según
  el rol, a 375 y a 1280 px, en claro y en oscuro, con una persona de solo
  cifras, una que revisa y una que administra (hoy el servidor de la prueba
  solo crea la que revisa). Necesita: T23, T24. Cumple: RF-TAL-25, RF-TAL-24.
  Hecho cuando: falla porque no hay pantallas, y trae el caso de la persona de
  solo cifras que ya dio su segundo paso: llega a la primera parte que su rol
  ve y no vuelve a pedir el código (hoy lo pide sin fin, porque `equipo.tsx`
  decide con el 404 de la cola y no con las partes de su rol).
- [x] T26 La pantalla de cifras, con el período día, semana o mes. Necesita:
  T25. Cumple: RF-TAL-24. Hecho cuando: la parte de cifras de T25 pasa. (hecha por FA, 2026-12-23)
- [ ] T27 La pantalla de negocios y la de quién ve el panel, con lo anotado.
  Necesita: T25. Cumple: RF-TAL-25, RF-TAL-04. Hecho cuando: su parte de
  T25 pasa.
- [ ] T28 La cola en `rutas/equipo/`, partida desde la `equipo.tsx` de hoy, con
  «Ya lo resolvió otra persona» ante un 409. Necesita: T25. Cumple:
  RF-TAL-06, RF-TAL-14, RF-TAL-17. Hecho cuando: su parte de T25 pasa y las
  pruebas de la cola de hoy siguen pasando.
- [ ] T29 La revisión de las pantallas: `revisor-de-pantallas` contra la
  maqueta, en el celular y en la computadora. Si producción resuelve algo
  distinto, la maqueta cambia en la misma solicitud. Necesita: T26, T27,
  T28. Cumple: RF-TAL-24, RF-TAL-25. Hecho cuando: no queda ningún hallazgo
  sin resolver.
