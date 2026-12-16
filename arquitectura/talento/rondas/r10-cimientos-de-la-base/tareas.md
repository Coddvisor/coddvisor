# R10 Los cimientos de la base, antes de migrar: las tareas

Autor: FE
Fecha: 2026-12-09

Siete solicitudes, una tras otra, sin apilarse. Ninguna pide nada a un
administrador, salvo aprobar RF-NEG-03 en la solicitud 4. La solicitud 4 de R9
espera a que estén unidas la 1, 2, 3, 4 y 6; la 5 y la 7 pueden ir antes o
después (el plan, «Con R8 y R9»). La 7 no toca la base y puede abrirse junto
con la 1. Cada tarea empieza por su prueba, y un commit ordena o cambia lo
que hace, nunca los dos. Cada migración pasa por `revisor-de-base`, toma la
fecha que sigue a la última de `main` y rehace la foto. Lo que una tarea
averigua (las cinco de «Lo que se sabe solo al construir») lo dice la
descripción de su solicitud, y el plan lo recoge después, en su propia
solicitud, como hizo R9 con su solicitud 1.

## Solicitud 1: la foto y un solo lugar para la base de prueba

- [x] T1 Un solo lugar crea la base de prueba: el rol que migra y la PGlite,
  con btree_gist cargado; las carreras y la prueba de aislamiento lo toman de
  ahí (ordenar). Cumple: RNF-SEG-01. Hecho cuando: `pnpm verificar` pasa
  igual, `create role prueba_migrador` aparece en un solo lugar, y la
  solicitud dice si la copia guardada de PGlite abre sin cargar btree_gist. (hecha por FE, 2026-12-09)
- [x] T2 La prueba de la foto, que falla porque no hay foto. Cumple: BD-15.
  Hecho cuando: «BD-15: la foto del esquema dice lo mismo que las
  migraciones» falla por la razón esperada. (hecha por FE, 2026-12-09)
- [x] T3 La foto: `foto.ts`, `fotografiar.ts`, `pnpm foto`, los archivos de
  `paquetes/base/foto/` y su lugar en `pnpm verificar`; un párrafo en BD-15,
  una línea en la skill `base-de-datos` y en 06. Necesita: T1, T2. Cumple:
  BD-15. Hecho cuando: T2 pasa, y editar una línea de la foto la hace fallar. (hecha por FE, 2026-12-09)

## Solicitud 2: las puertas con el dueño de su área (migración 1)

- [x] T4 La prueba de control de RNF-SEG-01: con el rol que migra como el
  `postgres` de Supabase, una puerta sin filtro cuyo dueño es ese rol deja
  ver otro negocio, y con el rol de su área no. Necesita: T3. Cumple:
  RNF-SEG-01. Hecho cuando: falla porque los roles de área no existen, y la
  solicitud dice cuántas pruebas fallan si el rol que migra se salta la
  seguridad por fila antes del cambio de dueño. (hecha por FE, 2026-12-09)
- [x] T5 Los tres roles de puertas, `grant … to current_user` y
  `nucleo.preparar_puerta`, con CV028 si un rol ya existe con más permisos.
  Necesita: T4. Cumple: BD-14, RNF-SEG-01. Hecho cuando: T4 pasa. (hecha por FE, 2026-12-09)
- [x] T6 Las puertas del núcleo y del portero pasan a
  `coddvisor_puertas_nucleo`, con sus permisos tabla por tabla. Necesita: T5.
  Cumple: BD-14, RNF-SEG-01. Hecho cuando: `pnpm verificar` pasa. (hecha por FE, 2026-12-09)
- [x] T7 Las puertas de cuentas pasan a `coddvisor_puertas_identidad`, y
  `identidad.vaciar_invitaciones_vencidas` pasa a ser puerta (`-- reemplaza:`).
  Necesita: T6. Cumple: BD-14, RNF-SEG-01. Hecho cuando: `pnpm verificar`
  pasa. (hecha por FE, 2026-12-09)
- [x] T8 Las puertas de empleo pasan a `coddvisor_puertas_empleo`, con los
  permisos de ejecutar que pide a las otras áreas. Necesita: T7. Cumple:
  BD-14, RNF-SEG-01. Hecho cuando: `pnpm verificar` pasa y ninguna puerta
  queda del rol que migra. (hecha por FE, 2026-12-09)
- [x] T9 El rol que migra en las pruebas se salta la seguridad por fila, en
  PGlite, en la imagen de Supabase y en Testcontainers. Necesita: T8.
  Cumple: RNF-SEG-01. Hecho cuando: la suite entera pasa, también las
  carreras, y la solicitud dice si las carreras entran con el `postgres` de
  la imagen. (hecha por FE, 2026-12-09)
- [x] T10 Las cuatro pruebas de BD-14 en el revisor, y después sus reglas en
  `verificador.ts`. Necesita: T8. Cumple: BD-14. Hecho cuando: pasan, y la
  base migrada no tiene faltas. (hecha por FE, 2026-12-09)
- [x] T11 Los textos: BD-14 en 02, la frase de la skill `base-de-datos` sobre
  el `postgres` de Supabase, `empleo.md` e `identidad.md`. Necesita: T10.
  Cumple: BD-14. Hecho cuando: el texto dice lo que hace el código. (hecha por FE, 2026-12-09)

## Solicitud 3: la base rechaza lo imposible y no deja marcas (migración 2)

- [x] T12 Las dos reglas del aviso, con sus pruebas primero. Necesita: T11.
  Cumple: RF-TAL-06, RF-TAL-07. Hecho cuando: pasan y ninguna prueba de una
  puerta se rompe. (hecha por FE, 2026-12-10)
- [x] T13 Se quitan las seis claves que delatan un reporte
  (`-- contraer:`), y BD-03 suma su regla y su lista cerrada, con la prueba
  de la marca de escritura y la del revisor primero. Necesita: T11. Cumple:
  RF-TAL-17, BD-03. Hecho cuando: pasan, y siguen pasando las de
  `anotar_reporte` (22023 y CV043). (hecha por FE, 2026-12-10)
- [x] T14 La exclusión de tramos del plan: btree_gist en `extensions`, su
  lista en el revisor, y se quita `plan_del_negocio_uno_abierto`
  (`-- contraer:`). Pruebas primero: las tres de RF-TAL-05 y la de carreras.
  Necesita: T11. Cumple: RF-TAL-05. Hecho cuando: pasan en PGlite y en la
  imagen de Supabase, y la solicitud dice si `coddvisor_app` necesita
  permiso sobre `extensions`. (hecha por FE, 2026-12-11)
- [x] T15 El índice de `empleo.mensaje.cuenta_id`, y la prueba de índices
  alcanza a las tablas de persona. Necesita: T11. Cumple: BD-11. Hecho
  cuando: la prueba falla con `empleo.mensaje.cuenta_id` y pasa con el
  índice. (hecha por FE, 2026-12-10)
- [x] T16 La marca de dato personal y sin estadísticas en las dos cuentas de
  quien reporta. Necesita: T11. Cumple: BD-13. Hecho cuando: la prueba de
  datos personales pasa, y la solicitud dice si pide la marca en otras
  columnas `cuenta_id`. (hecha por FE, 2026-12-10)

## Solicitud 4: un RUC, un negocio (migración 3)

- [x] T17 Un RUC de prueba distinto por negocio: un generador de RUC válido
  por llamada, y la consulta falsa reconoce los estados especiales por
  familia (ordenar). Necesita: T16. Cumple: RF-TAL-02. Hecho cuando: `pnpm
  verificar` pasa igual. (hecha por FE, 2026-12-12)
- [x] T18 La regla en la base: el índice único por país, CV095 en
  `identidad.abrir_negocio` (`-- reemplaza:`) y la excepción en BD-11, con
  sus pruebas primero. Necesita: T17. Cumple: RF-TAL-02, RF-NEG-03, BD-11.
  Hecho cuando: pasan las de la base y la de carreras. (hecha por FE, 2026-12-12)
- [x] T19 La ruta responde 409 con
  `identidad.errores.identificador_con_otro_negocio`, con su respuesta en
  OpenAPI y su texto revisado con `textos`. Necesita: T18. Cumple:
  RF-TAL-02. Hecho cuando: la prueba de la ruta pasa, y la solicitud pide a un
  administrador aprobar RF-NEG-03. (hecha por FE, 2026-12-12)

## Solicitud 5: lo vencido no pesa (migración 4)

- [x] T20 La lista pública se acota por los días más largos, con
  `empleo.dias_de_publicacion_mas_largos()` y la consulta exportada.
  Pruebas primero: las dos de RF-TAL-07. Necesita: T3. Cumple: RF-TAL-07.
  Hecho cuando: pasan. (hecha por FE, 2026-12-13)
- [x] T21 `vaciado_en`: los dos índices del vaciado pasan a parciales
  (`-- contraer:` y su creación), y se reemplazan la fase 1 y el upsert de
  `publicar_aviso` (`-- reemplaza:`). Pruebas primero: las tres de
  RF-TAL-20. Necesita: T20. Cumple: RF-TAL-20. Hecho cuando: pasan, también
  la de carreras. (hecha por FE, 2026-12-14)

## Solicitud 6: nombres, palabras, el día y el olvido (migración 5)

- [x] T22 La regla BD-08 en el revisor, y BD-08 acepta `_desde` y `_hasta` en
  el instante que abre o cierra un periodo. Necesita: T19. Cumple: BD-08.
  Hecho cuando: la prueba pasa y la base lista exactamente las 32 columnas
  (las 18 de la decisión 11 y las 14 de sus cambios del 12 y el 14-dic-2026). (hecha por FE, 2026-12-14)
- [x] T23 Los 32 nombres cambian (`-- contraer:`), y cada función que los usa
  se reemplaza en la misma migración; cambian también el código y las
  pruebas que los nombran (ordenar). Necesita: T22. Cumple: BD-08. Hecho
  cuando: el revisor no da faltas y la suite pasa. (hecha por FE, 2026-12-14)
- [x] T24 Las palabras de la cola, con la regla que las ata a su motivo de
  entrada, en `anotar_reporte`, `resolver_revision`, `cerrar_aviso`, la
  lectura de la cola, el contrato, la ruta y la pantalla del equipo. Pruebas
  primero: las de RF-TAL-17 sobre las palabras. Necesita: T23. Cumple:
  RF-TAL-17. Hecho cuando: pasan. (hecha por FE, 2026-12-14)
- [x] T25 El día de los dos topes en la zona del local, con la medianoche en
  CV082 y lo contado por cuenta vaciado a los dos días. Pruebas primero: las
  de Lima. Necesita: T23. Cumple: RF-TAL-17. Hecho cuando: pasan, y la de
  carreras del tope del aviso sigue pasando. (hecha por FE, 2026-12-14)
- [x] T26 Lo vaciado y lo olvidado quedan `eliminado` en
  `empleo.vaciar_postulacion`, y los conteos del aviso no los cuentan.
  Pruebas primero: la de RF-TAL-16 y la de RF-TAL-20. Necesita: T23. Cumple:
  RF-TAL-16, RF-TAL-20. Hecho cuando: pasan. (hecha por FE, 2026-12-14)

## Solicitud 7: lo que RF-TAL ya dice, con su prueba (sin migración)

- [x] T27 Las pruebas de RF-TAL-21: el orden, la que no responde como el
  negocio querría y la retirada. Cumple: RF-TAL-21. Hecho cuando: pasan. (hecha por FE, 2026-12-12)
- [x] T28 Las pruebas de RF-TAL-22: postular, conversar y aceptar sin plan ni
  pago, y el 409 del cupo lleno. Cumple: RF-TAL-22. Hecho cuando: pasan. (hecha por FE, 2026-12-12)
- [x] T29 La cobertura de RF-TAL-11, 13 y 14 en el informe por ola, y la guía
  del ensayo deja de decir «22 de 22». Necesita: T27, T28. Cumple:
  RF-TAL-11, RF-TAL-13, RF-TAL-14, RF-TAL-21, RF-TAL-22. Hecho cuando: el
  informe por ola dice que los cinco tienen prueba; si muestra un caso sin
  prueba, se escribe. (hecha por FE, 2026-12-14)
