# R18 Tareas: indispensable, suma o se enseña aquí

Autor: FA
Fecha: 2026-12-16

(Cambio del 20-dic-2026, sin aprobar todavía: falta la aprobación de la
fundadora. Se reescribieron T2, T3, T4, T7, T9, T11 a T15, T17 y T18 y se sumó
T19; ninguna tarea estaba hecha.)

Primera solicitud: T1 a T16. Comprobar la publicación: T17. Segunda
solicitud: T18. Revisión del abogado: T19, que no es de una solicitud.

**Antes de empezar T3:** R26 unida a `main` (su foto por versión es donde
viajan los requisitos aceptados) y, por el peso, R23 unida o decidida. Antes de
T4 se compara con `main` y con las solicitudes abiertas quién más redefine
`guardar_aviso`, `publicar_aviso`, `exponer_aviso`, `leer_caso` o
`mi_postulacion`, y que CV184 a CV187 sigan libres.

**La lista la comparte con R45** (cambio del 23-dic-2026, FA). Mi perfil ofrece
«Lo que sabe hacer» con esta misma lista (`../r45-mi-perfil-como-la-maqueta/`), y
la construye la ronda que llegue primero. Si es R45, trae las tablas
`empleo.requisito` y `empleo.requisito_de_oficio`, la siembra del Perú y la ruta
que las sirve: T4, T8 y T10 no las repiten. El nombre de cada requisito va en su
tabla, no en el catálogo de textos, y cada uno dice si va en un perfil. En T2, «Lo que ya tiene» no sale de la maqueta: R45 la cambia por «Lo que
sabe hacer».

- [x] T1 Llevar a la maqueta el editor y la ficha con los tres grupos y «No
  pido nada en especial». Cumple: RF-TAL-30. Hecho cuando: las pruebas de la
  maqueta (`sistema/herramientas/maqueta-y-requerimientos.test.mjs`) pasan y
  las dos pantallas muestran lo del plan a 375 píxeles. (hecha por FA, 2026-12-21)
- [ ] T2 Quitar de la maqueta las marcas de la persona, para que no muestre lo
  que RF-TAL-21 no permite. Las líneas, hoy, en
  `prototipos/talento-rediseno/`: `persona.js:109-116` (la función
  `requisitos(a)`: el botón «Ya lo tengo», «Ya lo tiene» y «Ya completó N de M»
  de los requisitos del aviso, que se reemplaza por los tres grupos de T1);
  `persona.js:256` (la fila «Requisitos» de «Así le verá el negocio»);
  `persona.js:696` (la acción `tengo`); y `negocio.js:162` (la fila
  «Requisitos» de la ficha de quien postuló, con «por confirmar»). No se toca
  «Ya completó 4 de 5» del perfil (`persona.js:447` y `persona.js:569`): es la
  cuenta del perfil, no la de los requisitos. Lo que depende de esas marcas
  también se quita, por defecto: el motivo «Un requisito publicado en el
  aviso» (`datos.js:335`, `negocio.js:151` y `negocio.js:230-251`) y «Lo que ya
  tiene» del perfil (`persona.js:508`, `persona.js:514`, `persona.js:542-543`,
  `persona.js:567` y `persona.js:913`), porque la especificación los deja fuera
  de alcance y volver a ponerlos cuesta menos que mantener algo que producción
  no tiene; la fundadora lo confirma al aprobar. Necesita: T1. Cumple:
  RF-TAL-21. Hecho cuando: ninguna pantalla del negocio muestra requisitos de
  una persona, las pruebas de la maqueta pasan y la solicitud dice qué se quitó
  de lo de arriba.
- [ ] T3 Escribir las pruebas de base de los requisitos y el país de ensayo de
  las pruebas, incluida la que comprueba que la persona lee lo aceptado desde
  la foto de R26 y que otra persona recibe CV043. Antes: R26 unida. Cumple:
  RF-TAL-30. Hecho cuando: `requisitos-del-aviso.test.ts` falla porque faltan
  las tablas.
- [ ] T4 Crear en una migración el catálogo, la política del tope y las tablas
  y columnas de lo marcado, con la clase de cada tabla (`empleo.requisito` y
  `empleo.requisito_de_oficio`: `catalogo`; `empleo.aviso_requisito`:
  `custodia`; retirado es `estado = inactivo`) y la columna `requisitos` de
  `empleo.version_publicada`. Parte de las definiciones vigentes en `main`.
  Necesita: T3. Cumple: RF-TAL-30. Hecho cuando: el verificador de la base
  pasa con las tablas nuevas y `pnpm candado` no frena.
- [ ] T5 Guardar los requisitos con la puerta nueva y dejar la firma de hoy.
  Necesita: T4. Cumple: RF-TAL-30. Hecho cuando: pasan las pruebas de tope,
  catálogo, grupo, repetido, firma vieja y mismo número de operación.
- [ ] T6 Publicar y exponer lo marcado en la versión, en lo público y en la
  foto de R26. Necesita: T5. Cumple: RF-TAL-30. Hecho cuando: pasan las
  pruebas de versión nueva, publicado antes, retirado y pausado.
- [ ] T7 Entregar lo marcado al equipo (`leer_caso`) y lo aceptado a la persona
  (`mi_postulacion`, sin puerta nueva), con sus permisos y sello. Necesita: T6.
  Cumple: RF-TAL-30. Hecho cuando: pasan las pruebas de lo aceptado y de
  aislamiento entre negocios.
- [ ] T8 Sembrar el catálogo del Perú, sus textos y las rutas del flujo de
  migraciones. Necesita: T4. Cumple: RF-TAL-30. Hecho cuando: pasa
  `paises/pe/pruebas/requisitos.test.ts`.
- [ ] T9 Escribir los contratos y las pruebas, todas como falla esperada:
  las del servidor (`requisitos.test.ts`, y `nada-automatico.test.ts` que
  comprueba la lista con requisitos), el esqueleto de `requisitos.e2e.ts` con
  sus casos y la prueba del equipo. Los códigos de error son CV184 a CV187 en
  `modulos/empleo/servidor/problema.ts`, con su prueba de `problema.test.ts`.
  Necesita: T5. Cumple: RF-TAL-30, RF-TAL-21. Hecho cuando: esos archivos
  existen y fallan por las rutas y las pantallas que faltan.
- [ ] T10 Servir el catálogo, guardar, ficha, postulación, equipo y errores.
  Necesita: T7, T9. Cumple: RF-TAL-30, RF-TAL-21. Hecho cuando: pasan las
  pruebas del servidor de T9.
- [ ] T11 Marcar los requisitos en el editor, con a quién deja fuera. Necesita:
  T1, T8, T10. Cumple: RF-TAL-30. Hecho cuando: los casos de marcar, guardar y
  volver a ver lo marcado de `requisitos.e2e.ts` pasan.
- [ ] T12 Poner en el editor el tope, «No pido», el cambio de oficio y los
  errores. Necesita: T11. Cumple: RF-TAL-30. Hecho cuando: esos casos de
  `requisitos.e2e.ts` pasan.
- [ ] T13 Mostrar los requisitos en la ficha, al postular y en el detalle de
  la postulación. Necesita: T10. Cumple: RF-TAL-30. Hecho cuando: los casos
  de ficha y postular sin tener un indispensable de `requisitos.e2e.ts` pasan.
- [ ] T14 Mostrar los requisitos en el caso del equipo. Necesita: T10. Cumple:
  RF-TAL-30. Hecho cuando: la prueba de la pantalla del equipo, escrita en T9,
  pasa.
- [ ] T15 Responder los requisitos en las pruebas que hoy publican, escribir
  `modulos/empleo.md` y medir el peso de la web (`peso.e2e.ts`), con la cifra
  escrita en la solicitud. Necesita: T12, T13, T14. Cumple: RF-TAL-30. Hecho
  cuando: `pnpm verificar` y `npm run verificar` en `sistema/` pasan.
- [ ] T16 Pasar la revisión adversaria, corregir y abrir la primera solicitud.
  Necesita: T2, T15. Cumple: RF-TAL-30, RF-TAL-21. Hecho cuando: la solicitud
  dice qué revisaron los revisores y sus hallazgos están corregidos.
- [ ] T17 Comprobar la publicación automática de la primera solicitud, ya unida
  (lo hace una persona; no se publica a mano): la corrida «Desplegar Talento
  real» de esa versión terminó en verde y no en gris, y si quedó en gris se
  mira la que la reemplazó; y la ficha de un aviso de prueba, en
  talento.coddvisor.com, muestra los requisitos. Necesita: T16. Cumple:
  RF-TAL-30. Hecho cuando: la solicitud de T18 dice la corrida y el aviso de
  prueba que se miró.
- [ ] T18 Exigir en la base la respuesta al publicar, en la segunda solicitud,
  con el código CV184. Necesita: T17. Cumple: RF-TAL-30. Hecho cuando: la
  prueba «publicar sin responder se rechaza» pasa.
- [ ] T19 La revisión del abogado de **toda la lista de requisitos** del plan,
  con las dos filas marcadas «(abogado)» (`fines_de_semana` y
  `carne_de_sanidad`) como las de mayor atención: la hace una persona con el
  abogado, y cada fila cambia con una solicitud si él lo pide. No frena T1 a
  T18; sí frena abrir al público (R21). Necesita: T8. Cumple: RF-TAL-30. Hecho cuando:
  la solicitud dice qué dijo el abogado de cada fila de la lista (no solo de
  las dos marcadas) y los textos quedan como los dejó.
