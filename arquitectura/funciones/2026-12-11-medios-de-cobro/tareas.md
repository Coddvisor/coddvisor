# Plan al registrarse, medios de cobro y módulos que se apagan: las tareas

Autor: DN
Fecha: 2026-12-11

Todo el código va en el programa nuevo. La entrega 1 (T1 a T15) no espera a
nadie. La entrega 2 (T16 a T22) espera a que estén en `main` la entrada nueva de
app.coddvisor.com y «La web arranca» (`plan.md`, «Antes de empezar»).

Cada tarea empieza por su prueba, que nombra su código y su caso. Cada commit
deja `pnpm verificar` en verde: una prueba que espera a su código entra marcada
como pendiente, y la tarea que la cumple le quita la marca.

## Entrega 1, solicitud 1: las reglas

- [x] T1 La página `arquitectura/modulos/tesoreria.md`, la fila de tesorería en
  `../../bases/05-modulos.md` y el paquete `modulos/tesoreria` vacío. Cumple:
  RF-CAJ-01. Hecho cuando: la página dice sus tablas, su puerta y de quién
  depende, y la prueba de fronteras pasa. (hecha por DN, 2026-12-12)
- [x] T2 `nombreComparable` y las reglas del medio que siempre está: «yape»,
  «Yápe» y «Y ape» son el mismo nombre; «Contado», que era el efectivo, sigue
  sin apagarse, eliminarse ni moverse. Necesita: T1. Cumple: RF-CAJ-01. Hecho
  cuando: sus pruebas fallaron primero y pasan. (hecha por DN, 2026-12-12)
- [x] T3 `mediosAlCobrar`, `esperadoEnCaja` y `resumenPorMedio` sobre fotos de
  cobros, con Dinero exacto: Yape en una cuenta no suma, «Vales» suma S/ 30,
  Plin apagado sigue en el cierre con S/ 30, renombrar o mover no cambia un
  cierre hecho y un cobro sin red con Plin apagado se acepta. Necesita: T2.
  Cumple: RF-CAJ-01, RNF-CFG-02. Hecho cuando: pasan los cinco casos. (hecha por DN, 2026-12-12)

## Entrega 1, solicitud 2: la base

- [x] T4 Las pruebas del esquema de tesorería, pendientes: un plan sin un medio
  que dé vuelto y caiga en la caja no se guarda, dos medios no se llaman igual,
  el efectivo no se apaga ni se mueve, la aplicación no escribe los medios y un
  negocio no ve los de otro. Necesita: T3. Cumple: RF-CAJ-01, RNF-CFG-01. Hecho
  cuando: corren y quedan pendientes. (hecha por DN, 2026-12-12)
- [x] T5 La migración de tesorería: el esquema, el rol
  `coddvisor_puertas_tesoreria` con el reemplazo de `nucleo.rol_de_puertas`, las
  cinco tablas, el nombre comparable en SQL y el permiso
  `tesoreria.medios_de_cobro`. Necesita: T4. Cumple: RF-CAJ-01, RF-NEG-05. Hecho
  cuando: T4 pasa, el nombre comparable da lo mismo en SQL y en TypeScript, y el
  candado y la foto están rehechos. (hecha por DN, 2026-12-12)
- [x] T6 Los medios de fábrica del Perú en las semillas, y la puerta
  `sembrar_medios`: efectivo, Yape y Plin en orden, repetirla no duplica, otro
  país siembra los suyos y «Transferencia» agregada a un plan llega solo a los
  negocios nuevos. Necesita: T5. Cumple: RF-CAJ-01, RNF-CFG-01. Hecho cuando:
  pasan los cuatro casos. (hecha por DN, 2026-12-12)
- [x] T7 Las puertas para leer: `medios()`, `medio(id)` y `marcar_medio_usado`,
  que entrega la copia del nombre y del destino. Necesita: T6. Cumple:
  RF-CAJ-01. Hecho cuando: un medio apagado sale por su id, uno eliminado no, y
  lo que piden «Gastos y compras» (su D9) está en la respuesta. (hecha por DN, 2026-12-12)
- [x] T8 Las puertas para agregar, renombrar, prender, apagar y mover, con la
  versión, el `op_id` y el libro de cambios. Necesita: T7. Cumple: RF-CAJ-01,
  RF-NEG-05, RNF-CFG-02. Hecho cuando: pasan «yape» repetido, el efectivo
  intacto, el encargado, el vendedor y el contador sin cambiar, la misma
  operación dos veces y la fecha a cada lado de un renombre. (hecha por DN, 2026-12-12)
- [x] T9 Las puertas para eliminar y ordenar. Necesita: T8. Cumple: RF-CAJ-01.
  Hecho cuando: Plin usado no se elimina, uno sin usar pasa a eliminado sin
  borrar la fila y Yape primero sale primero. (hecha por DN, 2026-12-12)
- [x] T10 La migración de los módulos del negocio, con el rol
  `coddvisor_puertas_configuracion`, sus tres tablas, el permiso
  `configuracion.modulos` y las puertas `configuracion.anotar_modulo` e
  `identidad.encender_modulo`. Necesita: T5. Cumple: RF-REG-03, RF-NEG-05,
  RNF-CFG-02. Hecho cuando: pasan los casos de la base de RF-REG-03, y la
  aplicación no ejecuta `anotar_modulo`. (hecha por DN, 2026-12-12)

## Entrega 1, solicitud 3: el servidor

- [x] T11 Los pasos al abrir un negocio y al elegirlo por primera vez, en la
  misma transacción, que siembran los medios y los módulos. Necesita: T9, T10.
  Cumple: RF-CAJ-01, RF-REG-03. Hecho cuando: un negocio nuevo nace con
  efectivo, Yape y Plin y tesorería encendida, si la siembra falla no queda
  negocio, y las pruebas de abrir de Talento siguen pasando. (hecha por DN, 2026-12-12)
- [x] T12 Los contratos y las rutas de `/api/tesoreria/medios`, con sus textos.
  Necesita: T11. Cumple: RF-CAJ-01, RF-REG-01, RF-NEG-05, RNF-USA-01. Hecho
  cuando: pasan 200, 403 sin permiso, 404 en otro negocio, y 409 por versión,
  por nombre repetido y por medio usado, cada uno con su texto. (hecha por DN, 2026-12-12)
- [x] T13 Los contratos y las rutas de `/api/modulos`, con sus textos. Necesita:
  T11. Cumple: RF-REG-03, RF-NEG-05. Hecho cuando: el dueño apaga y enciende
  tesorería, los medios siguen iguales, y el encargado recibe 403. (hecha por DN, 2026-12-12)
- [x] T14 Las carreras: dos dueños a la vez, la misma operación dos veces a la
  vez, y sembrar dos veces a la vez. Necesita: T12, T13. Cumple: RF-CAJ-01,
  RF-REG-03. Hecho cuando: nadie pisa a nadie y no hay medios repetidos. (hecha por DN, 2026-12-12)
- [x] T15 VF-07 con su prueba y su fila en
  `../../bases/03-nada-fijo-en-el-codigo.md`, `/revision-adversaria` de la
  entrega 1 y `pnpm verificar`. Necesita: T14. Cumple: RNF-CFG-01, RF-CAJ-01.
  Hecho cuando: VF-07 atrapa «yape» en una condición, y lo que encontró la
  revisión está resuelto o anotado. (hecha por DN, 2026-12-12)

## Entrega 2, solicitud 4: lo que ve la dueña

- [ ] T16 La migración de los planes y las situaciones que se ofrecen al
  registrarse, y la puerta que los revisa al abrir. La construye la T5 de «Dar
  acceso por invitación», en `migraciones-talento-comunidad/`. Necesita: T15. Cumple:
  RF-PLA-01, RF-PLA-03. Hecho cuando: un pedido con algo deshabilitado no abre
  el negocio, habilitar Nuevo RUS lo deja elegir, y cambiar de régimen no cambia
  el plan.
- [ ] T17 El paso «Su plan» del registro, en la web. Espera a la T28 de «Dar
  acceso por invitación», que espera a los pasos 9 y 12 de
  `../../propuestas/bases-por-producto.md`. Necesita: T16. Cumple:
  RF-PLA-03, RNF-USA-01. Hecho cuando: a 375 px y en escritorio, el Básico sin
  RUC se elige y lo demás sale deshabilitado con «Próximamente».
- [ ] T18 Los componentes `Interruptor` y `ListaOrdenable`, con sus historias.
  Cumple: RF-CAJ-01, RF-REG-03. Hecho cuando: se usan con el teclado y con un
  lector de pantalla, y pasan EX-17 y EX-18.
- [ ] T19 Ajustes, «Medios de cobro», con su fila `ajustes` en el catálogo del
  menú, como dice la fila O del plan, en la carpeta donde nazca ese catálogo
  («En qué base vive»). Necesita: T15, T18. Cumple: RF-CAJ-01,
  RF-REG-01. Hecho cuando: la dueña agrega, renombra, apaga, mueve y ordena, el
  efectivo no muestra lo que no puede, y el encargado solo mira;
  `herramientas/menu-de-fabrica.test.ts` pasa con la fila; y la prueba de «La
  web arranca» por fila (el `h1` y el título de la pestaña son el nombre de la
  fila) pasa en Ajustes.
- [ ] T20 Ajustes, «Módulos»: el interruptor apaga o enciende las filas del
  menú con el filtro de «La web arranca», sin escribir otro. Necesita: T19.
  Cumple: RF-REG-03. Hecho cuando: apagar tesorería la saca de todo menú y
  pantalla, también al abrir su dirección (que responde «no disponible»), y el
  encargado no ve el interruptor.
- [ ] T21 Los casos de punta a punta en el navegador, en claro y en oscuro, a
  375 px y en escritorio. Necesita: T17, T20. Cumple: RF-CAJ-01, RF-REG-01,
  RF-REG-03, RF-PLA-03. Hecho cuando: cada caso marcado P en `plan.md` pasa.
- [ ] T22 `/revision-adversaria` de la entrega 2 y `pnpm verificar`. Necesita:
  T21. Cumple: RF-CAJ-01, RF-REG-03, RF-PLA-03. Hecho cuando: pasa, y lo que
  encontró la revisión está resuelto o anotado.
