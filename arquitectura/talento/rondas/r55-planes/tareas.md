# R55 Planes: las tareas

Autor: FA
Fecha: 2026-12-30

## Solicitud 1: la base y la ruta

- [x] T1 `configuracion.planes_del_negocio`, con sus permisos, y su lugar en
  `configuracion.md` y en la regla 6 de BD-15. Cumple: RF-TAL-62, RF-PLA-02.
  Hecho cuando: pasan las pruebas de base «sin plan propio, el de fábrica», «dos
  tramos seguidos dicen el último fin», «uno inactivo sale solo si es el suyo» y
  «otro negocio no lo ve». (hecha por FA, 2026-12-30)
- [x] T2 La columna `se_elige` y los catálogos con `asuntosAparte`; la cola del
  equipo busca el nombre en las dos listas. Cumple: RF-TAL-47.
  Hecho cuando: pasa la prueba de servidor «un asunto aparte no sale en Escríbanos». (hecha por FA, 2026-12-30)
- [x] T3 `GET /api/talento/negocio/planes`. Necesita: T1. Cumple: RF-TAL-62,
  RF-TAL-18, RF-PLA-02.
  Hecho cuando: pasan las pruebas de servidor «un derecho cambiado sale nuevo», «nunca
  llega un precio», «quien solo revisa no lo recibe» y «sin negocio, 404». (hecha por FA, 2026-12-30)
- [x] T4 La revisión adversaria de la solicitud 1 y «Lo que se decidió en R55» en
  `empleo.md`. Necesita: T2, T3. Cumple: RF-TAL-62.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa. (hecha por FA, 2026-12-30)

## Solicitud 2: la página, el pedido y el menú

Espera a que esté en `main` la solicitud 2 de R43, que dice cuántas publicaciones se
usaron.

- [x] T5 Las variantes del catálogo: `Tarjeta` oscura y `Rejilla` de tres columnas,
  con sus historias. Cumple: EX-08, EX-18.
  Hecho cuando: pasan sus pruebas de navegador a 375 y a 1280 px, en claro y en
  oscuro, sin faltas de axe. (hecha por FA, 2026-12-31)
- [x] T6 `Marco` y `Menu` con una fila de un solo ancho, y la marca de cada barra.
  Cumple: EX-22, EX-26.
  Hecho cuando: pasa la prueba «hay una sola marca arriba y una sola abajo». (hecha por FA, 2026-12-31)
- [x] T7 La página `/negocio/planes`: su plan, los planes, la tabla y lo que ninguno
  cobra. Necesita: T3, T5. Cumple: RF-TAL-62, RF-TAL-05, RF-TAL-51, RF-PLA-02,
  EX-04, EX-08, EX-10, EX-18, EX-19.
  Hecho cuando: pasan las pruebas de navegador «lee su plan y lo mismo que dice Mis
  avisos», «ningún precio», «sin red lo dice y deja reintentar» y «quien solo revisa no
  entra». (hecha por FA, 2026-12-31)
- [x] T8 «Planes» en el menú, solo para quien publica. Necesita: T6, T7. Cumple:
  RF-TAL-59, RF-TAL-18, EX-22, EX-26.
  Hecho cuando: `menu.test.ts` pasa con los dos anchos y los dos papeles. (hecha por FA, 2026-12-31)
- [x] T9 El asunto `otro_plan` y el diálogo «Me interesa este plan». Necesita: T2, T7.
  Cumple: RF-TAL-62, RF-TAL-47, EX-04.
  Hecho cuando: pasan «el equipo lee el nombre del plan y el plan no cambia»,
  «repetirlo guarda uno» y «con el tope del día, lo dice y no pierde lo escrito». (hecha por FA, 2026-12-31)
- [ ] T10 `prototipos/talento-rediseno/` igual a la página, el peso medido y las
  capturas de la maqueta y la pantalla, lado a lado, a 1440 y a 375 px. Necesita: T8,
  T9. Cumple: RF-TAL-62, EX-08.
  Hecho cuando: `peso.e2e.ts` pasa sin subir el techo y FA dio su visto bueno.
- [x] T11 Las revisiones de la solicitud 2. Necesita: T10. Cumple: RF-TAL-62, EX-18.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa. (hecha por FA, 2026-12-31)

## Solicitud 3: «Ver planes»

- [x] T12 «Ver planes» en Mis avisos, junto a la frase de R43. Necesita: T7. Cumple:
  RF-TAL-62, RF-TAL-51.
  Hecho cuando: pasan «lleva a Planes» y «si el dato falla, la lista se ve sin la
  frase ni el botón». (hecha por FA, 2026-12-31)
- [x] T13 Lo mismo en Postulantes, con las postulaciones que se abren por día.
  Necesita: T7. Cumple: RF-TAL-62, RF-TAL-18.
  Hecho cuando: pasan las mismas dos pruebas en Postulantes y «quien solo revisa no lo
  ve». (hecha por FA, 2026-12-31)
- [x] T14 Lo mismo en Inicio, cuando su pantalla (T17 y T18 de R51) esté en `main`.
  Necesita: T7. Cumple: RF-TAL-62.
  Hecho cuando: pasan las mismas dos pruebas en Inicio. (hecha por FA, 2026-12-31)
- [ ] T15 Las capturas lado a lado para FA y las revisiones de la solicitud 3.
  Necesita: T12, T13. Cumple: RF-TAL-62, RF-TAL-51, EX-08.
  Hecho cuando: FA dio su visto bueno, no quedan hallazgos abiertos y
  `pnpm verificar` pasa.
