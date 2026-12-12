# Plan al registrarse, medios de cobro y módulos que se apagan: las tareas

Autor: DN
Fecha: 2026-12-11

Todo el código va en `sistema/`. Son cinco solicitudes de código, una por una
a `main`, después de que esta solicitud del plan esté unida. La primera solo
cierra el candado sobre `sistema/`: va sola porque una solicitud que toca el
candado no lleva código de la función (`../LEEME.md`, «El candado»).

Cada tarea empieza por su prueba, que nombra su código y su caso. Una prueba
que se escribe antes que su código entra marcada como pendiente (`todo` de
`node:test`), y la tarea que la cumple le quita la marca. Cada commit deja
`npm run verificar` y `pnpm verificar` en verde. Un commit ordena o cambia lo
que hace, nunca los dos.

## Solicitud 1: el candado cierra `sistema/`

- [ ] T1 Sumar `sistema/aplicaciones/`, `sistema/modulos/`, `sistema/paquetes/`
  y `sistema/base-de-datos/migraciones/` a las carpetas cerradas del gancho y
  de la revisión de GitHub, con su prueba primero: un cambio en
  `sistema/modulos/` sin plan se frena y con `Plan:` pasa. Cumple: RF-CAJ-01.
  Hecho cuando: la prueba del gancho y la de `plan-en-la-solicitud` pasan.

## Solicitud 2: el dominio

- [ ] T2 Las pruebas del dominio de tesorería: `nombreComparable` («yape»,
  «Yápe» y «Y ape» son el mismo nombre), el medio que siempre está no se
  apaga, no se elimina ni cambia de destino aunque se llame «Contado»,
  `mediosAlCobrar` da solo los prendidos en su orden, y `esperadoEnCaja` y
  `resumenPorMedio` sobre fotos de cobros (Yape en una cuenta no suma, «Vales»
  suma S/ 30, Plin apagado sigue en el cierre con S/ 30, un renombre o un
  cambio de destino no cambia un cierre hecho, un cobro sin red con Plin
  apagado se acepta). Necesita: T1. Cumple: RF-CAJ-01, RNF-CFG-02. Hecho
  cuando: corren y quedan pendientes.
- [ ] T3 El dominio de tesorería en `sistema/modulos/tesoreria/dominio/`, puro,
  con Dinero exacto, y la página `arquitectura/modulos/tesoreria.md` con la
  fila y el árbol de `../../bases/05-modulos.md`. Necesita: T2. Cumple:
  RF-CAJ-01. Hecho cuando: las pruebas de T2 pasan sin marca y la guardia de
  módulos acepta a `tesoreria`.
- [ ] T4 Las pruebas del dominio de planes y módulos: `modulosVisibles` (un
  módulo apagado no sale, uno que no se puede apagar no ofrece el
  interruptor) y `opcionesDelRegistro` (el Básico disponible, los demás
  planes deshabilitados; en el Básico, sin RUC disponible, Nuevo RUS y con
  RUC deshabilitados). Necesita: T1. Cumple: RF-REG-03, RF-PLA-03. Hecho
  cuando: corren y quedan pendientes.
- [ ] T5 `modulosVisibles` y `opcionesDelRegistro`, puras, en
  `sistema/modulos/configuracion/dominio/`, leyendo solo datos. Necesita: T4.
  Cumple: RF-REG-03, RF-PLA-03, RNF-CFG-01. Hecho cuando: las pruebas de T4
  pasan sin marca.

## Solicitud 3: la base

- [ ] T6 Las pruebas de la base de planes y módulos: el Básico con «sin RUC»
  disponible y lo demás próximamente; tesorería encendida de fábrica en el
  Básico; un módulo que no se puede apagar no se apaga; cambiar los módulos
  de fábrica de un plan cambia los negocios nuevos y no los de antes; el
  encargado y el vendedor no encienden ni apagan; el rol `encargado` existe.
  Necesita: T5. Cumple: RF-PLA-01, RF-PLA-03, RF-REG-03, RF-NEG-05. Hecho
  cuando: corren y quedan pendientes.
- [ ] T7 La migración de planes y módulos en `configuracion`: `plan`,
  `situacion_del_plan`, `plan_del_negocio`, `modulo`, `modulo_de_fabrica` y
  `modulo_del_negocio`, con sus comentarios, `nucleo.preparar_tabla` y su
  paquete del Perú; el rol `encargado` y el permiso `configuracion.modulos`.
  Necesita: T6. Cumple: RF-PLA-01, RF-PLA-03, RF-REG-03, RF-NEG-05. Hecho
  cuando: `npm run candado` sella la migración y la parte de tablas de T6
  pasa.
- [ ] T8 Las puertas de planes y módulos: `configuracion.poner_plan_y_modulos`
  (rechaza un plan o una situación deshabilitados) y
  `configuracion.encender_modulo`, que solo ejecuta `coddvisor_identidad`, e
  `identidad.encender_modulo`, que revisa el permiso. Necesita: T7. Cumple:
  RF-PLA-03, RF-REG-03, RNF-CFG-02. Hecho cuando: las pruebas de T6 pasan sin
  marca.
- [ ] T9 Las pruebas de la base de tesorería: el catálogo del Perú en el
  Básico (efectivo, Yape y Plin), un plan sin un medio que dé vuelto y caiga
  en la caja no se guarda, otro país siembra los suyos, «Transferencia»
  agregada a un plan llega solo a los negocios nuevos, la app no escribe los
  medios, un negocio no ve los de otro. Necesita: T3. Cumple: RF-CAJ-01,
  RNF-CFG-01. Hecho cuando: corren y quedan pendientes.
- [ ] T10 La migración de tesorería: esquema, rol `coddvisor_tesoreria` (y
  `verificador/configuracion.mjs`), `medio_de_fabrica`, `medio_de_cobro`,
  `version_de_cobros`, `cambio_de_cobros`, `nombre_comparable` en SQL, el
  permiso `tesoreria.medios_de_cobro` e `identidad.exigir_permiso_de_modulo`;
  y el paquete del Perú con sus medios. Necesita: T9, T7. Cumple: RF-CAJ-01,
  RNF-CFG-01, RNF-CFG-02. Hecho cuando: `npm run candado` la sella y la parte
  de tablas de T9 pasa, y `nombre_comparable` da lo mismo que
  `nombreComparable` en los casos de T2.
- [ ] T11 Las pruebas de las puertas de medios: sembrar (efectivo, Yape y Plin
  prendidos en orden; repetir no duplica), agregar «Vales», «yape» repetido
  no se guarda, renombrar, prender y apagar Plin, mover Yape a la caja,
  eliminar Plin usado ofrece apagarlo y uno sin usar pasa a eliminado,
  ordenar con Yape primero, el efectivo no se apaga, no se elimina ni se
  mueve, el encargado, el vendedor y el contador leen pero no cambian, dos
  dueños a la vez, la misma operación dos veces, el libro con su fecha y
  `foto_del_medio` antes y después de un renombre. Necesita: T10. Cumple:
  RF-CAJ-01, RF-NEG-05, RNF-CFG-02. Hecho cuando: corren y quedan
  pendientes.
- [ ] T12 Las puertas `sembrar_medios`, agregar, renombrar, prender, apagar,
  mover y `foto_del_medio`, con la versión por negocio y la operación.
  Necesita: T11. Cumple: RF-CAJ-01, RNF-CFG-02. Hecho cuando: sus casos de
  T11 pasan sin marca.
- [ ] T13 Las puertas eliminar y `ordenar_medios`. Necesita: T12. Cumple:
  RF-CAJ-01. Hecho cuando: todas las pruebas de T11 pasan sin marca.
- [ ] T14 `sistema/modulos/tesoreria/datos/` y `configuracion/datos/` (leer y
  cambiar), con sus pruebas `*.base.test.ts`. Necesita: T13, T8. Cumple:
  RF-CAJ-01, RF-REG-03. Hecho cuando: sus pruebas pasan.

## Solicitud 4: el servicio

- [ ] T15 Las pruebas de abrir: `GET /api/abrir/opciones` con los planes y sus
  situaciones; `POST /api/abrir` con el Básico sin RUC abre el negocio con su
  plan, tesorería encendida y efectivo, Yape y Plin; con algo deshabilitado
  no abre; una cuenta con su app y un pase de un solo paso recibe «faltan dos
  pasos» antes de crear nada; si la siembra falla, no queda negocio.
  Necesita: T14. Cumple: RF-PLA-03, RF-CAJ-01, RF-REG-03. Hecho cuando:
  corren y quedan pendientes.
- [ ] T16 `abrir.ts` y sus rutas: el plan, los módulos y los medios en el
  mismo `prestar`. Necesita: T15. Cumple: RF-PLA-03, RF-CAJ-01, RF-REG-03.
  Hecho cuando: las pruebas de T15 pasan sin marca.
- [ ] T17 Las pruebas y el código de `GET` y `POST /api/cobros`: 200, 403 para
  quien no es dueño, 409 por versión (con el estado nuevo), por nombre
  repetido y por medio usado, y la misma operación dos veces. Necesita: T14.
  Cumple: RF-CAJ-01, RF-REG-01, RF-NEG-05. Hecho cuando: las pruebas pasan.
- [ ] T18 Las pruebas y el código de `GET` y `POST /api/modulos`, y «Poner los
  de fábrica» para un negocio sin plan ni medios, que se puede repetir.
  Necesita: T14. Cumple: RF-REG-03, RF-CAJ-01. Hecho cuando: las pruebas
  pasan.

## Solicitud 5: las páginas y el cierre

- [ ] T19 Los textos con la skill `textos` (plan, «Próximamente», medios,
  módulos, cada rechazo con qué pasó y qué hacer), y `CLAVE` y `FAMILIAS` de
  `paginas.test.ts`. Necesita: T16. Cumple: RNF-USA-01. Hecho cuando:
  `paginas.test.ts` pasa con las claves nuevas.
- [ ] T20 `entrar/planes.js` (puro) con su prueba primero, y el paso «Su plan»
  en `abrir.html` y `abrir.js`, con lo deshabilitado visible y sin poder
  elegirse. Necesita: T19. Cumple: RF-PLA-03. Hecho cuando: su prueba y
  `paginas.test.ts` pasan, y la captura a 375 px muestra el Básico y lo
  demás deshabilitado.
- [ ] T21 El interruptor y la fila con acciones en `oficina.css`, con la skill
  `sistema-de-diseno`, y `ajustes/medios.js` (puro: orden, el efectivo sin
  acciones, solo lectura sin permiso) con su prueba primero. Necesita: T19.
  Cumple: RF-CAJ-01, RF-REG-01. Hecho cuando: su prueba pasa y EX-18 (48 px,
  contraste) pasa en claro y oscuro.
- [ ] T22 Ajustes, «Medios de cobro» y «Módulos», y su enlace desde el
  inicio; el menú y el inicio esconden lo apagado. Necesita: T21, T17, T18.
  Cumple: RF-CAJ-01, RF-REG-01, RF-REG-03. Hecho cuando: `paginas.test.ts`
  pasa y las capturas en celular y escritorio, claro y oscuro, muestran los
  casos de la dueña y del encargado.
- [ ] T23 VF-07 con su caso en la prueba de la guardia y su fila en
  `../../bases/03-nada-fijo-en-el-codigo.md`; la siembra en los negocios de
  ejemplo de `npm run probar:entrar`; y el reportero que deja los resultados
  de `sistema/` en `.resultados/` para el informe por ola. Necesita: T22.
  Cumple: RNF-CFG-01, RF-CAJ-01. Hecho cuando: VF-07 atrapa «yape» en una
  condición, y `pnpm verificar` cuenta RF-CAJ-01, RF-REG-03 y RF-PLA-03 como
  probados.
- [ ] T24 `/revision-adversaria` y los revisores del plan, `npm run verificar`
  y `pnpm verificar`, y la «Revisión independiente» en la solicitud.
  Necesita: T23. Cumple: RF-CAJ-01, RF-REG-03, RF-PLA-03. Hecho cuando: las
  dos verificaciones pasan y lo que encontró la revisión está resuelto o
  anotado.
