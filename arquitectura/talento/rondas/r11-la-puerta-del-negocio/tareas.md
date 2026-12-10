# R11 La puerta del negocio solo abre lo suyo: las tareas

Autor: FE
Fecha: 2026-12-09

Una sola solicitud de código, que sale de `main` cuando esta solicitud del
plan esté unida. No pide nada a un administrador, salvo aprobar los cambios de
02, del revisor y de la skill que trae. La migración es un solo archivo
(`paquetes/base/migraciones/<fecha>_puerta_del_negocio.sql`, con la fecha que
sigue a la última de `main`), y crece tarea por tarea dentro de la rama: se
edita hasta que se une, nunca después. Cada tarea que la toca rehace la foto,
y cada commit deja `pnpm verificar` en verde. Cada tarea empieza por su
prueba, y un commit ordena o cambia lo que hace, nunca los dos.

Si R8 o las solicitudes 5 o 6 de R10 se unieron antes, el cuerpo de
`retirar_postulacion` (R8 le cambia la firma) y el de
`trabajo_anonimizar_vencidos` se copian de la foto de `main`, no de este plan
(el plan, «Con R8 y R10»).

- [x] T1 Las pruebas de lectura de la puerta del negocio, en
  `paquetes/base/pruebas/puerta-del-negocio.test.ts`, que fallan: una puerta
  de A sin filtro lee de `postulacion`, `mensaje`, `entrevista`,
  `postulacion_evento` y `celular_visto` solo lo de A, con una postulación
  olvidada de A a la vista; Rosa, integrante de A que postuló a B, no ve su
  postulación a B ni su conversación; la puerta de A no ve perfiles,
  silencios, operaciones ni el bloqueo a B, y sí el bloqueo a A. Cumple:
  RF-TAL-10, RNF-SEG-01. Hecho cuando: las pruebas corren y fallan porque
  la puerta de A ve lo de B, y el resto de `pnpm verificar` pasa. (hecha por FE, 2026-12-09)
- [x] T2 Las pruebas de la apertura, que fallan: con la puerta de A abierta
  se firma B y no ve nada; otra apertura con B ve solo lo de B; sin negocio y
  después con A, solo lo de A; abrir sin negocio firmado da CV098 y no deja
  nada abierto; no abren el texto de otra transacción, el contexto puesto
  como puerta ni el formato de antes; una puerta que no se cierra no le deja
  ver nada a la aplicación en una lectura directa; solo
  `coddvisor_puertas_empleo` ejecuta `abrir_puerta_sin_negocio`,
  `puerta_sin_negocio` y `negocio_de_la_puerta`, y la aplicación solo
  `hay_puerta`. Cumple: BD-14, RNF-SEG-01. Hecho cuando: fallan por la razón
  esperada (CV098 no existe, la puerta sigue viendo todo), y el resto pasa. (hecha por FE, 2026-12-09)
- [x] T3 El negocio en la fila: primero sus pruebas (la base rechaza una
  postulación con un negocio que no es el dueño del aviso y una hija con un
  negocio distinto del de su postulación; el disparador pone el negocio
  aunque la puerta mande otro; cambiar `negocio_id` da CV001). Después, en la
  migración: `negocio_id` con su comentario en las cinco tablas, el relleno,
  `not null`, la regla única de `aviso_publicado_de` y de `postulacion`, las
  claves hacia el dueño del aviso y hacia la postulación, el disparador
  `negocio` y el disparador `identidad` con `negocio_id`, después del
  relleno. Rehace la foto. Necesita: T1, T2. Cumple: RNF-SEG-01. Hecho
  cuando: estas pruebas pasan, T1 y T2 siguen fallando igual, y las de hoy
  pasan sin cambios. (hecha por FE, 2026-12-09)
- [x] T4 La cuenta de cada hija es la de su postulación. Primero sus pruebas:
  el disparador pone en cada hija la cuenta de su postulación aunque la
  puerta mande otra; cambiarla da CV001 y vaciarla se puede; olvidar a una
  persona deja todo vacío, como hoy. Después, en la migración: el disparador
  de T3 copia también `cuenta_id` en las cuatro hijas, y la migración se
  detiene si una hija que ya existe tiene otra cuenta que su postulación.
  Rehace la foto. Necesita: T3. Cumple: RNF-SEG-01. Hecho cuando: estas
  pruebas pasan, y `olvidar` y `trabajos` pasan sin cambios. (hecha por FE, 2026-12-09)
- [x] T5 La puerta del negocio, toda junta, porque por partes alguna prueba
  de hoy fallaría. En la migración: `hay_puerta`, `puerta_sin_negocio`,
  `negocio_de_la_puerta`, `abrir_puerta_sin_negocio` y `abrir_puerta`
  reemplazada, por `preparar_puerta` y con sus permisos; las políticas
  `aislamiento` y `puerta_sin_negocio` en las nueve tablas y
  `puerta_del_negocio` en las seis; las tres aperturas sin negocio, con
  `-- reemplaza:`. En `verificador.ts`, el texto de las tres políticas. En
  `puertas-sin-datos-de-mas.test.ts`, `it.fails` pasa a `it`. Rehace la
  foto. Necesita: T4. Cumple: RF-TAL-10, RNF-SEG-01, BD-14. Hecho cuando: T1
  y T2 pasan, y pasan sin cambios las pruebas de hoy que nombra el plan
  («Pruebas», última fila). Se sumó aquí, desde T7, `preparar_tabla`
  reemplazada con su prueba en `clase-persona.test.ts`: el texto nuevo de
  `aislamiento` en el revisor rechaza una tabla de la persona que nace con
  la política de antes, y `sellos-y-candados-de-talento.test.ts` fallaba. (hecha por FE, 2026-12-09)
- [x] T6 `resolver_revision` es una puerta del negocio reportado. Primero su
  prueba: cancela solo entrevistas del negocio reportado, aunque otra
  postulante tenga entrevistas con otro negocio. Su cuerpo no cambia.
  Necesita: T5. Cumple: RNF-SEG-01. Hecho cuando: la prueba pasa, y falla si
  `resolver_revision` abre con `abrir_puerta_sin_negocio`. (hecha por FE, 2026-12-09)
- [x] T7 Una tabla nueva de la persona nace cerrada a las puertas del
  negocio. Primero su prueba en `clase-persona.test.ts`: nace con
  `aislamiento` y `puerta_sin_negocio`; una puerta del negocio no ve sus
  filas, una sin negocio sí. Después, en la migración: `preparar_tabla`
  reemplazada, y `nucleo.puerta_abierta()` se quita, con `-- contraer:`.
  Rehace la foto y el candado. Necesita: T5. Cumple: BD-14. Hecho cuando: la
  prueba pasa y `puerta_abierta` ya no está en la foto. La prueba y
  `preparar_tabla` llegaron en T5; aquí queda quitar `puerta_abierta`. (hecha por FE, 2026-12-09)
- [x] T8 La lista de aperturas sin negocio en el revisor. Primero sus pruebas
  en `adversaria.test.ts`: el revisor señala una cuarta apertura sin negocio,
  un nombre de la lista que ya no abre, una `puerta_del_negocio` para todos o
  con otro texto, otro nombre de política y una `aislamiento` cambiada.
  Después, `APERTURAS_SIN_NEGOCIO` en `verificador.ts`, con tres nombres y un
  comentario cada uno, y sus reglas. Necesita: T7. Cumple: BD-14. Hecho
  cuando: las pruebas pasan y la base de hoy no tiene faltas. (hecha por FE, 2026-12-09)
- [x] T9 La prueba en PostgreSQL 17 de verdad, en
  `aplicaciones/servidor/pruebas/aislamiento.test.ts`: la puerta sin filtro
  de A no entrega lo de B, y la aplicación no recibe 42501 en su lectura de
  siempre. Necesita: T7. Cumple: RNF-SEG-01. Hecho cuando: pasa contra la
  base de prueba con la imagen de Supabase, y fallaba en `main`. (hecha por FE, 2026-12-09)
- [x] T10 Lo que cuesta, medido con la función real antes (`main`) y después,
  en 200 corridas, p50 y p95: las seis lecturas de «Qué se mide al
  construir» y cuántas veces corren `nucleo.firma_del_contexto` y
  `nucleo.marca_de_transaccion` por llamada. Necesita: T8. Cumple:
  RF-TAL-10. Hecho cuando: ningún p95 sube más de 10 % ni de 2 ms, ninguna
  de esas dos funciones corre más veces con más filas, y los números van en
  la descripción de la solicitud. Si no se cumple, se arregla antes de
  seguir. La primera medición encontró una firma más por consulta en la
  puerta del negocio: `negocio_de_la_puerta` volvía a leer el negocio
  firmado. Se arregló firmando la puerta del negocio junto con el contexto
  con que se abrió, con su prueba en `puerta-del-negocio.test.ts`. (hecha por FE, 2026-12-09)
- [x] T11 Lo escrito: en 02, la octava clase y BD-14 dicen las tres
  políticas, el negocio en la fila y las tres aperturas sin negocio; en
  `../../../modulos/empleo.md`, «Las puertas, con dueño de su área» deja de
  nombrar el hueco; una línea en la skill `base-de-datos`. Necesita: T8.
  Cumple: BD-14. Hecho cuando: ninguno de los tres nombra `puerta_abierta`
  ni dice que la puerta firmada ve todo, y `pnpm verificar` pasa. (hecha por FE, 2026-12-09)
- [x] T12 La revisión: `revisor-de-base` sobre la migración, y
  `/revision-adversaria` con `revisor-privacidad`,
  `revisor-estados-imposibles` y `revisor-concurrencia`. Lo confirmado se
  corrige con su prueba permanente. Necesita: T9, T10, T11. Cumple:
  RNF-SEG-01, BD-14. Hecho cuando: la descripción de la solicitud tiene su
  sección «Revisión adversaria» con los hallazgos por revisor, los
  confirmados y los corregidos. (hecha por FE, 2026-12-09)
