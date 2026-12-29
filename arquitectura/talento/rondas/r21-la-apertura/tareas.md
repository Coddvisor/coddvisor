# R21 La apertura de Talento: las tareas

Autor: FA
Fecha: 2026-12-21

Primera entrega de la ronda: los puntos 1 a 4 de «Lo que hace» de
`especificacion.md`. Son once solicitudes y una más para la segunda parte del
plan (T108). La 11 se sumó el 29-dic-2026 y va entre la 4 y la 5: sus tareas
llevan los números que siguen, para no cambiar los de las demás. Los números de fila son los de «Lo que se construye» de
`plan.md`, y el orden de las solicitudes es el de su «El orden de la ronda».
Cada tarea empieza por su prueba, que falla.

| Solicitud | Filas del plan | Tareas | Espera |
|---|---|---|---|
| 1. El inventario | 13 a 19, y el paso 2 de la guía del administrador (fila 27) | T1 a T15 | Ninguna, pero se cruza con #578: la segunda de las dos en unirse pone al día la columna de bases del inventario (T5) |
| 2. La base de los términos | 4 a 6, 8 y 9, y la función del freno sin que nadie la llame (fila 7) | T16 a T28 | #616 y #588 |
| 3. El local olvidado | 20 (el tipo), 28 a 32, 34 (el servidor) y 35 | T29 a T48 | #615 y, si se puede, #594 |
| 4. Volver a olvidar en la base | 21, 22, 24, 37 y 38 | T49 a T63 | La solicitud 3 |
| 11. Lo que el equipo quitó: avisos y direcciones | 39 a 41 | T109 a T120 | La solicitud 4. Va antes de la 5 |
| 5. Los flujos, las copias y las guías | 23, 25, 26 y 27 (lo que no vive en `aplicaciones/`) | T64 a T74 | Las solicitudes 4 y 11 |
| 6. La lista ya vive afuera | 20 (el comentario), 27 (la fila «Supabase no responde») y 13 (lo que se enciende) | T75 y T76 | A2, A3 y la primera corrida del flujo de T68 |
| 7. Las páginas legales | 1 (el registro y el convertidor) y 2 | T77 a T85 | Nada |
| 8. La maqueta | 12 | T86 a T88 | #600 |
| 9. Las pantallas | 10, 33 y 34 (la pantalla) | T89 a T95 | La maqueta aprobada, #526, R12 (T42, T43 y T64 a T66), y #592, #593, #595 y #598 |
| 10. Los textos del abogado | 1 (los documentos), 3, 7 (el freno encendido) y 11 | T96 a T107 | A1, y las solicitudes 2, 7 y 9 |
| La segunda parte del plan | 36 | T108 | Nada |

Para todas:

- Cada solicitud sale de `main` al día (hallazgo 1). La que cambia código de
  `aplicaciones/`, `paquetes/` o `modulos/` dice en su descripción
  `Plan: arquitectura/talento/rondas/r21-la-apertura` y marca sus tareas.
- Cada migración va a la carpeta que diga `main` al implementar (decisión 22).
  Aquí, «migración común» es la que lleva solo la forma de lo que las dos
  bases comparten (`nucleo` e `identidad`: una columna, una regla, un
  disparador que no llena nada) y no nombra nada de Talento; y «migración de
  Talento», la de `empleo`, las tablas de control de Talento, su rol y las
  funciones de las cuentas que llenan tablas de las cuentas (la puerta y el
  núcleo del local, la que cierra las sesiones), cada una con su línea en
  `DERIVA_PERMITIDA`: #578 frena una común que las llena, también dentro de
  una función (hallazgo 10). Si #578 no está en `main`, todas van a
  `paquetes/base/migraciones/`; si se une a mitad de una solicitud, se mueven
  con `git mv` y se vuelven a sellar. La fecha va después de la última de
  `main`: hoy `20270104090000`, y después de `20270104100000` (#615) y de
  `20270105090000` a `20270105170000` (#594) si se unen antes. Cada migración
  pasa por la skill `base-de-datos` y por `revisor-de-base`, con el modelo
  opus.
- Desde la solicitud 1, una columna nueva marcada `[personal]` o `[sensible]`
  entra al inventario en la misma tarea que la crea. La prueba de T1 lo exige.
- La solicitud 1 y #578 se cruzan: hoy las dos bases reciben la misma carpeta
  (`paquetes/base/bases.ts:20-23`), así que toda columna de `empleo` existe
  también en `coddvisor-gestion`, y con #578 deja de existir ahí. La segunda de
  las dos en unirse pone al día, en el mismo cambio, en qué bases existe cada
  columna del inventario. La solicitud 1 lo avisa en #578 al abrirse.
- RNF-PRI-06 y los cambios de RF-TAL-16, RF-TAL-31, RF-TAL-32 y RF-TAL-34
  entran con el plan, en la misma solicitud que estas tareas. RF-TAL-16 ya
  trae las líneas de lo que este plan hace y no estaba escrito, cada una con
  su caso: borrar la dirección pide haber pedido antes que la olviden; las
  invitaciones pendientes y las citas en el local se cancelan, y las de
  llamada siguen; las palabras del enlace de los avisos del negocio se vacían;
  el local olvidado entra en la lista y se vuelve a olvidar al restaurar;
  volver a olvidar cierra el rol vigente del equipo; restaurar vuelve a
  quitar todo acceso que se quitó después de la copia (bajas, suspensiones y
  cambios de rol de integrantes, roles del equipo, postulaciones retiradas,
  entrevistas canceladas y bloqueos); y restaurar cierra todas las sesiones y
  cancela las invitaciones pendientes. RF-TAL-31 trae la
  excepción de las palabras, con su caso. Si una de esas líneas falta al
  implementar, la tarea que la nombra se detiene.
- Ninguna prueba nombra RNF-PRI-04: se acredita con su constancia, y
  `herramientas/requerimientos.ts` frena la prueba que lo nombra. T9 y T10 lo
  cumplen dejando escrito lo que esa constancia va a citar.
- RF-TAL-27 (el peso) no está en «Cumple» de la especificación. T82 y T85
  cumplen RF-TAL-34 y corren su prueba, `peso.e2e.ts`, sin cambiar el techo.
- Si al construir aparece algo que la especificación no previó, la tarea se
  detiene y se vuelve a `/especificar` en modo cambio (`../LEEME.md`).

## Lo que se puede hacer ya, sin los textos del abogado

Son nueve solicitudes. Las versiones y los documentos viven solo dentro de las
pruebas (decisión 8), así que nada de esto le pide aceptar términos a nadie en
Talento.

### Solicitud 1: el inventario (filas 13 a 19, y el paso 2 de la fila 27)

Va primero y sola: así cada migración que sigue ya pasa por su comprobación.
No espera ninguna solicitud abierta ni pide nada a un administrador, pero se
cruza con #578 («Para todas»): la segunda de las dos en unirse pone al día la
columna de bases del inventario, y esta lo avisa en #578 al abrirse. Lleva el
paso 2 de la guía del administrador, que vive en `aplicaciones/` y el candado
cuenta como código: no puede ir con los flujos. La revisan
`revisor-privacidad` y `revisor-de-base`.

- [x] T1 La prueba que falla de las columnas (fila 14):
  `paquetes/base/pruebas/inventario-de-datos-personales.test.ts` migra cada
  base de `BASES` (`paquetes/base/bases.ts`) y compara en los dos sentidos sus
  columnas marcadas `[personal]` o `[sensible]` con `tablas` de
  `arquitectura/consultas/datos-personales.json`, que nace con `tablas` y
  `lugares` vacías. Lleva los casos de RNF-PRI-06, con inventarios y listas de
  columnas armados en la prueba, que no dependen de la carpeta real de las
  migraciones: una columna sin nombrar; una nombrada que ya no existe o ya no
  está marcada; una de las dos bases, nombrada con las dos; una que vive solo
  en la base de Talento, que no se exige en `coddvisor-gestion`. La falla
  nombra la columna y la base. Cumple: RNF-PRI-06.
  Hecho cuando: la prueba falla porque el comparador no existe. (hecha por FA, 2026-12-22)
- [x] T2 El comparador: lee las marcas de cada base migrada y las compara con
  `tablas`. Necesita: T1. Cumple: RNF-PRI-06.
  Hecho cuando: los casos armados de T1 pasan, y el del inventario real falla
  con la lista de lo que falta. (hecha por FA, 2026-12-22)
- [x] T3 Las filas de `tablas` de `nucleo` e `identidad`. Cada fila dice en
  qué bases existe la columna, de quién es, para qué, cuánto tiempo (una clave
  de la política o una regla escrita) y qué pasa al olvidar. Lo que el
  repositorio no confirma dice «por confirmar». La cabecera del archivo dice
  qué abarca y deja fuera de alcance `sistema/` y el sitio. Necesita: T2.
  Cumple: RNF-PRI-06.
  Hecho cuando: la prueba de T1 ya no nombra ninguna columna de esos dos
  esquemas. (hecha por FA, 2026-12-22)
- [x] T4 Las filas de `tablas` de `control`, como en T3. Necesita: T2.
  Cumple: RNF-PRI-06.
  Hecho cuando: la prueba de T1 ya no nombra ninguna columna de `control`. (hecha por FA, 2026-12-22)
- [x] T5 Las filas de `tablas` de `empleo`, como en T3. En qué bases existe
  cada columna lo dice `main` al implementar: sin #578, las dos; con #578,
  solo la de Talento. Necesita: T2. Cumple: RNF-PRI-06.
  Hecho cuando: la prueba de T1 ya no nombra ninguna columna de `empleo` y,
  con T3 y T4, `inventario-de-datos-personales.test.ts` pasa con las bases
  que `main` tiene ese día. (hecha por FA, 2026-12-22)
- [x] T6 La prueba que falla de los lugares (fila 15):
  `herramientas/inventario-de-datos-personales.test.ts`, con los casos de
  RNF-PRI-06: un lugar sin para qué, plazo, país, empresa o estado (encendido
  o apagado, con su condición); un plazo que cita una política que no está
  sembrada en `empleo.politica`; una región de la base distinta de
  `REGIONES_DE_LOS_DATOS` (`aplicaciones/servidor/src/despliegue/region.ts:24`),
  que la prueba importa y no copia; un flujo de `.github/workflows/` con
  conexión a una base real que el inventario no nombra; el registro del
  servidor (`modulos/identidad/servidor/registro.ts`), que el código nombra
  como destino de su registro, sin lugar en el inventario; una empresa de un
  lugar que no está en `destinatarios.json`, y una de la lista sin lugar; y un
  lugar encendido cuya empresa la lista no nombra. Cumple: RNF-PRI-06.
  Hecho cuando: la prueba falla porque las comprobaciones no existen. (hecha por FA, 2026-12-22)
- [x] T7 Las comprobaciones de los lugares. Necesita: T6. Cumple: RNF-PRI-06.
  Hecho cuando: los casos armados de T6 pasan, y el del inventario real falla
  con los lugares que faltan. (hecha por FA, 2026-12-22)
- [x] T8 `destinatarios.json` al día (fila 16), con la prueba primero en
  `herramientas/destinatarios.test.ts`. Sale Fly.io, también de esa prueba,
  que hoy lo exige. Entran GitHub, con lo que ya recibe hoy: las máquinas de
  sus flujos que ven datos de la base real (`aislamiento-talento.yml`, la
  carga del padrón, las migraciones; decisión 11). La copia de cada noche y la
  lista de afuera se le suman cuando se encienden (T76). Y Zoho, el buzón del
  equipo. Cumple: RNF-PRI-03.
  Hecho cuando: `destinatarios.test.ts` pasa sin Fly.io y con GitHub y Zoho. (hecha por FA, 2026-12-22)
- [x] T9 Las filas de `lugares`, cada una con el archivo que la prueba: la
  base en São Paulo, lo que pasa por Cloudflare, Google, la copia diaria de
  Supabase, la copia de cada noche (apagada hasta el plan Team, decisión 13;
  su plazo, «unos 57 días mientras salgan cada noche», porque las 4 más
  nuevas se quedan siempre), el buzón del equipo, cada flujo con conexión a
  una base real, como `aislamiento-talento.yml`, `preparar-talento.yml` y
  `copias-de-respaldo.yml`, con si ve datos personales, y el registro de esos
  flujos en GitHub. `aislamiento-talento.yml` va con su condición: no se
  lanza contra la base real hasta que un administrador contrate el plan Team
  (la condición del 29-nov-2026; A2). Suma el registro de Supabase (las
  funciones, la base y la pasarela: qué guarda, también la dirección de cada
  pedido, que lleva las palabras del enlace de un aviso, hallazgo 12; cuántos
  días según el plan y el país «por confirmar»; olvidar no llega ahí,
  `modulos/identidad/servidor/registro.ts:1-6`) y el esquema `auth` de
  Supabase Auth, que la copia de cada noche lleva: queda vacío de extraños
  solo con el registro abierto apagado (A3), y esa condición se escribe. Lo
  que sale del país dice adónde va. Necesita: T7, T8.
  Cumple: RNF-PRI-06, RNF-PRI-04.
  Hecho cuando: `herramientas/inventario-de-datos-personales.test.ts` pasa. (hecha por FA, 2026-12-22)
- [x] T10 El paso 2 de la guía del administrador
  (`aplicaciones/servidor/supabase/LEEME.md`, «La copia de cada noche (A7)»)
  dice que A7 no se carga hasta que un administrador contrate el plan Team
  (A2): sin él, el envío a Estados Unidos no tiene la garantía que pide la ley
  (`arquitectura/propuestas/copias-de-respaldo.md:3-11`). Dice también que
  antes de A7 se apaga el registro abierto de Supabase Auth (A3), y en qué
  entorno se carga cada conexión que piden los flujos (A3). Viene de la fila
  27. Necesita: T9. Cumple: RF-TAL-16, RNF-PRI-04.
  Hecho cuando: el paso 2 nombra el plan Team, la decisión 13 y el registro
  apagado, y la fila de la copia de cada noche en `lugares` dice lo mismo. (hecha por FA, 2026-12-22)
- [x] T11 La prueba que falla de la marca por el nombre (fila 17):
  `paquetes/base/pruebas/marca-por-el-nombre.test.ts`. Si el nombre de una
  columna sugiere un dato de una persona (un celular, un correo, una
  dirección) y la columna no lleva `[personal]`, `[sensible]` ni
  `[no personal]`, el verificador la señala. Cumple: RNF-PRI-06.
  Hecho cuando: la prueba falla porque el verificador no tiene la regla. (hecha por FA, 2026-12-22)
- [x] T12 La marca del nombre del local (fila 18, decisión 12). Su fila va
  primero en `tablas`, y la prueba que falla,
  `paquetes/base/pruebas/marcas-sin-resumen.test.ts` (en la imagen
  `supabase/postgres` 17), analiza la tabla con datos, aplica la migración y
  exige que `pg_stats` no tenga fila de la columna. Después, una migración
  común vacía el resumen de `nucleo.establecimiento.nombre` (BD-17; por
  ejemplo, cambiándola a su mismo tipo, que borra su fila de `pg_statistic`, si
  la prueba lo confirma) y pone `[personal]` y estadísticas 0. Necesita: T3.
  Cumple: RNF-PRI-06.
  Hecho cuando: `inventario-de-datos-personales.test.ts` falla con la fila
  nueva y pasa con la migración, en las dos bases, y `marcas-sin-resumen.test.ts`
  pasa. (hecha por FA, 2026-12-22)
- [x] T13 Las marcas que faltan en la base de Talento (fila 18). Las filas de
  las huellas van primero en `tablas`, y `marcas-sin-resumen.test.ts` suma sus
  tres columnas. Después, una migración de Talento vacía el resumen de cada
  una (BD-17, como en T12) y pone `[personal]` y estadísticas 0 en
  `empleo.operacion.huella`, `empleo.operacion_de_persona.huella` y
  `control.olvido.resumen`. El comentario de esta última dice su porqué: es el
  SHA-256 sin secreto del id de la cuenta, y una integrante olvidada conserva
  su cuenta con su nombre y su correo, así que la huella todavía la nombra
  (decisión 12). La prueba de olvidar exceptúa `control.olvido` a la vista,
  con ese porqué. Además, otra migración de Talento, que solo cambia dos
  comentarios y rehace la foto, pone `[no personal]`, sin estadísticas 0, en
  `empleo.aviso_opcion.sueldo` y `empleo.opcion_publicada.sueldo`: es la
  oferta del negocio para el puesto, se publica y no es lo que cobra una
  persona (decisión 12; los señaló la regla de la marca por el nombre).
  `aviso-publicado-personal.test.ts`, que exige a cada columna copiada la
  misma marca que su origen (el distrito, el nombre público y el sueldo), se
  pone al día. Necesita: T4, T5. Cumple: RNF-PRI-06.
  Hecho cuando: `inventario-de-datos-personales.test.ts` falla con las filas
  nuevas y pasa con la migración, `marcas-sin-resumen.test.ts` pasa, la foto
  de la base de Talento muestra las tres marcas, y la foto muestra
  `[no personal]` en los dos sueldos. (hecha por FA, 2026-12-23)
- [x] T14 La regla en `paquetes/base/verificador.ts`, con la lista de nombres
  como dato, igual que en `sistema/`
  (`sistema/base-de-datos/verificador/reglas.mjs:880-886`). Si señala una
  columna que no está en T12 ni en T13, la tarea se detiene y, en modo
  cambio, se amplía T13, a la vista. Necesita: T11, T12, T13.
  Cumple: RNF-PRI-06.
  Hecho cuando: `marca-por-el-nombre.test.ts` pasa y el verificador no señala
  ninguna columna de las bases de hoy. (hecha por FA, 2026-12-23)
- [x] T15 Los papeles (fila 19): la pregunta nueva en
  `arquitectura/bases/06-antes-de-unir.md` («¿guarda o manda un dato personal
  a un lugar nuevo? El inventario lo dice en el mismo cambio»), copiada igual
  en `.github/pull_request_template.md`, que una prueba de `sistema/` exige
  igual a la lista de 06 (`sistema/herramientas/plantilla-de-solicitud.test.mjs`;
  no es un archivo del candado); `empleo.md:239-250` enlaza el inventario;
  `empleo.md:282` («servidor de Fly») y `:286` («secretos de Cloudflare y de
  Fly») dejan de nombrar a Fly. Necesita: T9. Cumple: RNF-PRI-06.
  Hecho cuando: `pnpm verificar` en la raíz y `npm run verificar` en
  `sistema/` pasan, y `empleo.md` enlaza el inventario sin nombrar a Fly. (hecha por FA, 2026-12-23)

### Solicitud 2: la base de los términos (filas 4 a 6, 8 y 9, y la función de la fila 7)

Espera dos solicitudes: #616, que da el molde de la prueba por la base, y
#588, donde se traduce el código nuevo. No enciende ningún freno:
`empleo.exigir_terminos` nace sin que nadie la llame. Pasa por
`/revision-adversaria`, `revisor-concurrencia` y `revisor-estados-imposibles`.

- [x] T16 La prueba que falla de los estados imposibles:
  `paquetes/base/pruebas/terminos-estados-imposibles.test.ts`. Cubre una
  versión 1 que no es de fondo; una versión nueva que rige antes que una
  anterior de su serie; cambiar una versión después de nacer (su fecha, su
  marca de fondo o su huella), que se rechaza salvo su `estado`; una
  aceptación de una versión que no existe o de la otra parte; una aceptación
  anterior a la fecha desde la que rige su versión; una aceptación sin cuenta
  que no está olvidada; y dos aceptaciones de la misma cuenta o del mismo
  negocio para la misma versión. Cumple: RF-TAL-34.
  Hecho cuando: la prueba falla porque las tablas no existen. (hecha por FA, 2026-12-23)
- [x] T17 `empleo.terminos_version` (fila 4), en una migración de Talento. Es
  de clase `catalogo`, como `empleo.consentimiento_version`, y guarda parte,
  país, número, desde cuándo rige, si es de fondo y la huella. Lleva la regla
  «la versión 1 de cada parte y país es de fondo»; un disparador al insertar,
  con un candado por parte y país, que exige que una versión nueva rija
  después de todas las anteriores de su serie (decisión 7); y otro, como el de
  `control.olvido`, que no deja cambiar una versión salvo su `estado`. Nace
  vacía: la siembra llega con los textos (T99). Necesita: T16.
  Cumple: RF-TAL-34.
  Hecho cuando: los casos de versiones de T16 pasan. (hecha por FA, 2026-12-23)
- [x] T18 Las aceptaciones (fila 5): `empleo.terminos_aceptados`, de clase
  `persona` (la cuenta en vez del negocio, clave `(id)`, sellos sin
  `creado_por`), guarda versión, cuándo y `olvidado_en`;
  `empleo.terminos_aceptados_por_negocio`, un libro, guarda negocio, versión
  y cuándo, con quién aceptó en `creado_por`. Hay una sola por cuenta o
  negocio y versión. Cada una apunta a su versión con una llave de tres
  columnas (id, parte y desde cuándo rige), con la parte fija en cada tabla, y
  una regla exige que se aceptó cuando la versión ya regía. Necesita: T17.
  Cumple: RF-TAL-34.
  Hecho cuando: `terminos-estados-imposibles.test.ts` pasa y sus columnas
  marcadas están en el inventario. (hecha por FA, 2026-12-23)
- [x] T19 La prueba que falla de aceptar:
  `paquetes/base/pruebas/terminos.test.ts`. Aceptar una versión que no rige
  se rechaza. Aceptar dos veces, con el mismo `op_id` o con otro, deja una
  fila y responde la misma aceptación. El mismo `op_id`, repetido después de
  que la versión aceptada dejó de regir, responde lo que ya hizo y no el
  rechazo. Un integrante sin `talento.publicar_avisos` no acepta por el
  negocio. Queda quién aceptó, en `creado_por`. Necesita: T18.
  Cumple: RF-TAL-34.
  Hecho cuando: la prueba falla porque las puertas no existen. (hecha por FA, 2026-12-23)
- [x] T20 `empleo.aceptar_terminos_de_persona(op_id, pais, numero)` (fila 6):
  empieza con `empleo.trabar_persona_viva`, como postular (CV058 si la
  olvidaron mientras esperaba); busca el `op_id` antes de revisar si la
  versión rige; y acepta solo la versión que rige de la parte de la persona.
  La carrera va primero:
  `aplicaciones/servidor/pruebas/carreras/aceptar-terminos-y-olvidar-a-la-vez.test.ts`,
  con el molde de `escribir-y-olvidar-a-la-vez.test.ts`, en la imagen
  `supabase/postgres` 17. Necesita: T19. Cumple: RF-TAL-34.
  Hecho cuando: los casos de la persona de T19 y la carrera pasan: ninguna
  aceptación queda activa con la cuenta de una persona olvidada. (hecha por FA, 2026-12-23)
- [x] T21 `empleo.aceptar_terminos_del_negocio(op_id, pais, numero)` (fila 6),
  que pide `talento.publicar_avisos` (decisión 9) y busca el `op_id` antes de
  revisar si la versión rige. Necesita: T19. Cumple: RF-TAL-34.
  Hecho cuando: los casos del negocio de T19 pasan. (hecha por FA, 2026-12-23)
- [x] T22 La carrera
  `aplicaciones/servidor/pruebas/carreras/aceptar-terminos-a-la-vez.test.ts`:
  dos integrantes aceptan a la vez por el negocio, y la misma persona acepta
  dos veces a la vez, en la imagen `supabase/postgres` 17. Necesita: T21.
  Cumple: RF-TAL-34.
  Hecho cuando: la prueba pasa, queda una sola fila en cada caso, y las dos
  respuestas son 200 y nombran la misma aceptación (no un 23505 ni un 500). (hecha por FA, 2026-12-23)
- [x] T23 Olvidar las aceptaciones (fila 8). El caso va primero en
  `olvidar.test.ts`: `empleo.olvidar_persona_de` vacía la cuenta en sus
  aceptaciones, pone `olvidado_en` y las deja `eliminado`. Si R27 ya redefinió
  `empleo.olvidar_persona_de`, se parte de su cuerpo. Necesita: T18.
  Cumple: RF-TAL-34, RF-TAL-16.
  Hecho cuando: el caso nuevo pasa, y `olvidar-ninguna-columna.test.ts`,
  `salida-olvidar.test.ts` y `olvidar-integrantes-y-equipo.test.ts` pasan sin
  cambios. (hecha por FA, 2026-12-23)
- [x] T24 El freno como función, sin que nadie la llame todavía (fila 7):
  `empleo.exigir_terminos(parte, pais)` y su código CV nuevo, con la versión
  vigente en el detalle. Exige una aceptación igual o posterior a la última
  versión de fondo que ya rige, de la propia parte, y lee la hora dentro de la
  transacción (decisión 7). «Rige» y «posterior» se miden por la fecha desde
  la que rige cada versión. Los casos van primero en `terminos.test.ts`: sin
  aceptación, sale el código; con una versión de fondo nueva que ya rige, otra
  vez; con una corrección que no es de fondo, no; con una de fondo que rige en
  una fecha futura, todavía no; una corrección cargada mientras espera un
  cambio de fondo no lo tapa, y aceptarla no cuenta como haber aceptado el de
  fondo; con un cambio de fondo solo en la parte del negocio, la parte de la
  persona no lo pide y la del negocio sí. Postular y publicar la llaman en T101
  y T102. Necesita: T18. Cumple: RF-TAL-34.
  Hecho cuando: esos casos pasan llamando a la función. (hecha por FA, 2026-12-23)
- [x] T25 La prueba que falla de las rutas (fila 9):
  `aplicaciones/servidor/pruebas/terminos.test.ts`. Cubre lo que rige, en los
  catálogos públicos y con caché; la lectura privada, sin caché, de si la
  cuenta o el negocio ya aceptó; aceptar, por la persona y por el negocio; una
  respuesta tipada, 400 con un cuerpo inválido, 403 sin permiso y el mismo
  `op_id` dos veces; y el código del freno, traducido.
  Necesita: T20, T21, T24. Cumple: RF-TAL-34.
  Hecho cuando: la prueba falla porque las rutas no existen. (hecha por FA, 2026-12-23)
- [x] T26 Los contratos en `modulos/empleo/contratos/`: `Catalogos`
  (`aviso.ts:198-210`) suma lo que rige, por parte; la lectura de si ya
  aceptó; aceptar con `op_id`. Necesita: T25. Cumple: RF-TAL-34.
  Hecho cuando: los casos de forma de T25 (respuesta tipada y 400) pasan. (hecha por FA, 2026-12-23)
- [x] T27 Las rutas en `modulos/empleo/servidor/`, con la skill `ruta-de-api`.
  Necesita: T26. Cumple: RF-TAL-34.
  Hecho cuando: la prueba de T25 pasa, salvo el caso del código del freno. (hecha por FA, 2026-12-23)
- [x] T28 El código del freno, traducido donde #588 reúne los errores.
  Necesita: T27. Cumple: RF-TAL-34.
  Hecho cuando: `aplicaciones/servidor/pruebas/terminos.test.ts` pasa entera. (hecha por FA, 2026-12-23)

### Solicitud 3: el local olvidado (filas 20, 28 a 32, 34 y 35)

Espera #615, con el que la aplicación ya no escribe el local, y, si se puede,
#594, el cierre de R8. `empleo.uso_del_local` sigue el contrato que planea
R20, o se usa la de R20 si ya está en `main`. La forma del local olvidado
(su fecha, sus reglas y su disparador) va en una migración común y no nombra
nada de Talento; su puerta y su núcleo, que llenan tablas de las cuentas, van
en una de Talento con su línea en `DERIVA_PERMITIDA`; y lo de `empleo` y de
las tablas de control de Talento (el tipo de `control.olvido`, la fecha y la
huella de `control.direccion_verificada`, las palabras de la dirección de los
avisos) va en migraciones de Talento (decisión 22). Si R20 ya está en
`main`, sus vetos y su traspaso del distrito no actúan sobre un local que se
olvida (decisión 24); si R20 llega después, lo suma ella. Pasa por `/revision-adversaria`, `revisor-privacidad`,
`revisor-concurrencia` y `revisor-estados-imposibles`.

- [x] T29 `control.olvido` suma su tipo, `cuenta` o `local` (fila 20), en una
  migración de Talento. Los casos van primero en `olvidar.test.ts`: una
  persona olvidada queda en la lista con tipo `cuenta`; las filas que ya
  había quedan como `cuenta`; una fila nueva sin tipo, o con otro, se
  rechaza; una fila con `estado` distinto de `activo`, cambiar una, borrarla
  o vaciar la tabla se rechazan. La migración suma la columna con `cuenta`
  por omisión, la deja `not null` y quita el valor por omisión en el mismo
  cambio. En la misma migración la tabla toma la forma de las de control que
  solo se anexan (decisión 25): la regla de `estado` siempre `activo`, y los
  candados `inmutable` (al cambiar o borrar) e `inmutable_al_vaciar`,
  siempre encendidos, en lugar de `inmutable`, `sin_borrar` y `sin_vaciar`;
  su nombre entra a `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN` de
  `paquetes/base/verificador.ts`, con su porqué en BD-16 de
  `arquitectura/bases/02-base-de-datos.md`, que aprueba un administrador. El
  comentario de la tabla pasa a decir «cada cuenta o local olvidado» y deja
  de decir que la lista se guarda también fuera de la base, que hoy no es
  cierto (hallazgo 4): T75 lo vuelve a decir cuando lo sea. `resumen` sigue
  con su marca `[personal]` y estadísticas 0 (T13), y el comentario conserva
  su porqué. Cumple: RF-TAL-16.
  Hecho cuando: los casos pasan en la base de Talento, el verificador pasa, y
  los casos de olvidar de hoy siguen pasando. (hecha por FA, 2026-12-24)
- [x] T30 La prueba que falla de los estados imposibles del local:
  `paquetes/base/pruebas/locales-estados-imposibles.test.ts`. Cubre un local
  olvidado con la calle, el distrito, su código o el nombre llenos, o que no
  está `eliminado`; un local con algo de eso vacío y sin `olvidado_en`;
  quitar la fecha, volver a llenarlo o reactivarlo, también por una puerta de
  `identidad`; y una marca de `control.direccion_verificada` con la huella
  vacía y sin `olvidado_en`, o con `olvidado_en` y la huella llena. Suma
  además un caso que no falla primero, porque ya se cumple: el disparador
  `nucleo.distrito_de_la_lista` de #603 no repone el distrito de un local
  olvidado, porque devuelve la fila sin tocarla cuando el código del distrito
  es nulo. Cumple: RF-TAL-16, RF-TAL-32.
  Hecho cuando: la prueba falla porque `olvidado_en` no existe, y el caso del
  disparador de #603 pasa. (hecha por FA, 2026-12-24)
- [x] T31 El local olvidado en la tabla (fila 28, decisión 20), en una
  migración común: `nucleo.establecimiento` suma `olvidado_en`; el nombre y la
  dirección aceptan vacío solo si el local está olvidado, con `-- contraer:`
  acotada a los dos `not null`, como en
  `20261207170000_distrito_por_nombre.sql:6`; entran las reglas «olvidado:
  calle, distrito, código y nombre vacíos, y `eliminado`» y «vacío solo si
  olvidado», con la forma de `_presente` y `_olvido` de `foto/empleo.sql`; y
  `establecimiento_nombre_presente` y `establecimiento_lugar_presente`
  (`foto/nucleo.sql:99-100`) pasan a valer solo para un local no olvidado.
  `nucleo.distrito_de_la_lista` no cambia. Necesita: T30.
  Cumple: RF-TAL-16, RF-TAL-32.
  Hecho cuando: los casos de forma del local de T30 pasan en las dos bases. (hecha por FA, 2026-12-24)
- [x] T32 El disparador `enable always` que impide quitar la fecha, volver a
  llenar o reactivar un local olvidado, en una migración común. Necesita: T31.
  Cumple: RF-TAL-16, RF-TAL-32.
  Hecho cuando: `locales-estados-imposibles.test.ts` pasa entera en las dos
  bases. (hecha por FA, 2026-12-24)
- [x] T33 La prueba que falla de la puerta:
  `paquetes/base/pruebas/olvidar-locales.test.ts`, con los casos de
  `identidad`. La única persona borra, y la calle, el distrito, su código y el
  nombre de cada local quedan vacíos, y el local, `eliminado` y con su fecha;
  con otra persona activa o suspendida se rechaza y los locales siguen igual;
  una persona de baja no cuenta; las invitaciones pendientes se cancelan; el
  mismo `op_id` dos veces da lo mismo; la membresía, la cuenta y el negocio
  siguen. Se siembra un nombre, una calle y un distrito únicos, y ninguna
  huella de `identidad.operacion` del negocio coincide con la de un pedido que
  lleve alguno de ellos (tampoco la de `corregir_local`, si R20 ya la unió).
  Necesita: T32. Cumple: RF-TAL-16.
  Hecho cuando: la prueba falla porque la puerta no existe. (hecha por FA, 2026-12-24)
- [x] T34 El núcleo `identidad.olvidar_local_de(negocio, local)` (fila 29), en
  una migración de Talento con su línea en `DERIVA_PERMITIDA` (llena tablas de
  las cuentas, hallazgo 10). Vacía el local y lo deja `eliminado` con su
  fecha. Rehace la huella de `agregar_local` en `identidad.operacion` sin el
  nombre, la dirección, el distrito ni su código, como la de invitar deja la
  suya sin el correo (`20261212090000_integrantes.sql:161`), y la de toda
  otra operación de `identidad` que lleve datos del local (`corregir_local`,
  si R20 ya la unió). No anota en `control.olvido` ni nombra nada de Talento:
  eso lo hace el disparador de T39 (decisión 22).
  Necesita: T33. Cumple: RF-TAL-16.
  Hecho cuando: los casos del local de T33 pasan llamando al núcleo. (hecha por FA, 2026-12-24)
- [x] T35 La puerta `identidad.olvidar_locales(op_id)` (fila 29), en una
  migración de Talento con su línea en `DERIVA_PERMITIDA`. Toma el candado
  `identidad.integrantes|negocio` y sigue solo si es la única persona:
  cuentan las membresías activas y suspendidas, no las de baja (decisión 19).
  Cancela las invitaciones pendientes y llama al núcleo por cada local.
  Necesita: T34. Cumple: RF-TAL-16.
  Hecho cuando: los casos de `identidad` de `olvidar-locales.test.ts` pasan. (hecha por FA, 2026-12-24)
- [x] T36 La carrera
  `aplicaciones/servidor/pruebas/carreras/olvidar-locales-e-invitacion.test.ts`:
  la dueña borra mientras otra persona acepta su invitación. Necesita: T35.
  Cumple: RF-TAL-16.
  Hecho cuando: la prueba pasa: o se borra y la invitación ya no vale, o se
  rechaza porque ya no es la única. (hecha por FA, 2026-12-24)
- [x] T37 Los casos de `empleo`, primero, en `olvidar-locales.test.ts`: la
  única persona que no pidió antes que la olviden no borra (el disparador lo
  rechaza y todo sigue igual); los avisos del negocio se cierran, con un caso
  por cada situación que no es cerrado (borrador, en revisión, publicado,
  pausado y rechazado), y salen de la cola del equipo; las citas en el local
  que todavía no pasaron se cancelan por el negocio, cuentan como cualquier
  cancelación (RF-TAL-14) y quien postuló lo lee; las citas por llamada
  siguen; la huella de `control.direccion_verificada` queda vacía, con su
  fecha de olvido; el local queda en `control.olvido` con tipo `local`; quien
  tuvo una entrevista en ese local no ve la dirección; el caso del equipo se
  lee sin nombre ni dirección; se rechazan proponer o aceptar una cita en un
  local olvidado, y verificar su dirección. Con un aviso abierto y una cita
  pendiente en el local, el olvido pasa con R20 en `main` y sin ella
  (decisión 24). Necesita: T29, T35. Cumple: RF-TAL-16.
  Hecho cuando: esos casos fallan porque el disparador y los vetos no existen. (hecha por FA, 2026-12-24)
- [x] T38 El disparador de `empleo` sobre el local olvidado (fila 30), en una
  migración de Talento. Primero rechaza el olvido que pide una cuenta cuya
  huella no está en `control.olvido` con tipo `cuenta` (el sistema, sin
  cuenta, pasa). Después cierra todo aviso del negocio que no esté cerrado y
  cancela por el negocio las citas en el local que no pasaron, con un núcleo
  sin puerta: no pide contexto ni `op_id`, toma el candado
  `empleo.publicaciones|negocio`, cierra el aviso y su cara pública, retira su
  caso de la cola y cancela y cuenta la cita. `empleo.cerrar_aviso`,
  `empleo.cancelar_entrevista_del_negocio` y el cierre de R8 (si #594 se unió)
  pasan a llamar a ese núcleo, con `-- reemplaza:`, y sus pruebas de hoy
  siguen pasando. Necesita: T37. Cumple: RF-TAL-16.
  Hecho cuando: los casos de avisos, citas y olvido previo de T37 pasan con la
  puerta, y el de T51 pasa con el rol del flujo y sin contexto. Con el cierre
  de R8, se vuelven a correr sin cambios. (hecha por FA, 2026-12-24)
- [x] T39 El mismo disparador vacía la huella de
  `control.direccion_verificada` y anota el local en `control.olvido` con tipo
  `local`. Esa tabla no es un libro y su huella no acepta vacío: la migración
  de Talento le suma `olvidado_en`, con la regla «huella vacía si y solo si
  `olvidado_en`», en la forma `_olvido`; lleva su `-- contraer:` acotada al
  `not null` y a la regla de 64 letras; y el disparador de la tabla deja
  vaciar la huella y ponerle la fecha una sola vez, solo si el local tiene
  `olvidado_en`. El párrafo de `control.direccion_verificada` en
  `arquitectura/bases/02-base-de-datos.md` («lo único que cambia es quién
  marcó») y el comentario de la tabla cambian a la vista, con su nota. El
  comentario del disparador del local dice dónde ponen su veto la segunda
  entrega (negocio pausado) y el paso 12 (usa el sistema de gestión), decisión
  21. Con #578 en `main`, su función suma su línea, con su porqué, a
  `DERIVA_PERMITIDA`, como la del disparador de los distritos.
  Necesita: T38. Cumple: RF-TAL-16.
  Hecho cuando: los casos de la huella y de la lista de T37, y los de la marca
  de T30, pasan y, con #578 en `main`, `paquetes/base/pruebas/deriva.test.ts`
  pasa con el local olvidado igual en las dos fotos. (hecha por FA, 2026-12-24)
- [x] T40 Los vetos en lo que ya existe (fila 31), en una migración de Talento
  con `-- reemplaza:`: proponer o aceptar una cita en un local olvidado,
  verificar su dirección, y `empleo.mi_entrevista`, que responde sin
  dirección. Proponer y aceptar toman el mismo candado que el núcleo del
  olvido (el del local de R20 si llegó antes; si no,
  `empleo.publicaciones|negocio`). `empleo.guardar_aviso` lee el local con
  `for share` (hoy lo lee sin candado después de insertar el aviso,
  `foto/empleo.sql:2202-2210`). Las carreras van primero, en la imagen
  `supabase/postgres` 17:
  `aplicaciones/servidor/pruebas/carreras/olvidar-locales-y-proponer.test.ts`
  y `olvidar-locales-y-guardar-aviso.test.ts`. Necesita: T37.
  Cumple: RF-TAL-16.
  Hecho cuando: los casos de vetos y de lectura de T37 pasan; en la primera
  carrera ninguna cita queda pendiente en un local olvidado, y en la segunda
  el aviso se rechaza, o se guarda antes y el olvido lo cierra con las
  palabras de su dirección vacías. (hecha por FA, 2026-12-24)
- [x] T41 El contrato del caso del equipo acepta el nombre y la dirección
  vacíos (`modulos/empleo/contratos/equipo.ts:73-74`, fila 31). El caso va
  primero en `aplicaciones/servidor/pruebas/panel-del-equipo.test.ts`.
  Necesita: T35. Cumple: RF-TAL-16.
  Hecho cuando: el caso del equipo de un local olvidado se lee por la ruta sin
  error. (hecha por FA, 2026-12-24)
- [x] T42 Los avisos de un local olvidado y su enlace (decisión 17; FA,
  2026-12-21). Los casos van primero. En `olvidar-locales.test.ts`: las
  palabras de la dirección de todo aviso del negocio
  (`empleo.direccion_de_aviso.palabras`) quedan vacías; el enlace viejo, con
  sus palabras, sigue abriendo por su código, y la dirección que da el
  servidor sale sin palabras (`concat_ws` con `nullif`,
  `modulos/empleo/servidor/rutas.ts:88-89`); el aviso abre como el de todo
  aviso que dejó de estar a la vista; quien postuló ve el distrito en su
  postulación y el público no. En `locales-estados-imposibles.test.ts`: las
  palabras de una dirección solo cambian a vacío, y el código y el aviso no
  cambian nunca. Después, el disparador de T38 vacía las palabras, y
  `empleo.direccion_de_aviso` suma un disparador que solo deja ese cambio.
  Hoy nadie tiene `UPDATE` sobre ella (`foto/empleo.sql:259-284`): el dueño
  de la función del local olvidado recibe permiso de cambiar solo `palabras`
  (`grant update (palabras)`), no la tabla. El comentario de la tabla deja de
  decir que «nace con el aviso y no cambia», con su nota; el de `palabras`
  («el puesto y el distrito del primer día en que se publicó») suma que se
  vacían cuando se borra la dirección del local. `02-base-de-datos.md` suma
  esta excepción a «Olvidar a una persona es vaciar». El distrito del aviso y
  el de las postulaciones no se vacían. Necesita: T38.
  Cumple: RF-TAL-16, RF-TAL-31.
  Hecho cuando: esos casos pasan, y quien no es el dueño de la función no
  puede cambiar las palabras. (hecha por FA, 2026-12-24)
- [x] T43 `paquetes/base/pruebas/olvidar-locales-sin-rastro.test.ts`: se
  siembra un nombre, una calle y un distrito únicos y, después de borrar, ni
  su texto, ni las palabras de la dirección de los avisos del negocio, ni una
  huella de `identidad.operacion` del negocio que coincida con la de un pedido
  que lleve alguno de ellos quedan en ninguna columna de la base; y `pg_stats`
  no tiene fila del nombre ni de la calle del local. Solo quedan las copias
  del distrito en los avisos cerrados y en las postulaciones (decisión 17),
  que la prueba nombra una por una. Si el nombre, la calle o el distrito
  aparecen en otra columna, la tarea se detiene y se suma otra tarea, a la
  vista. Necesita: T39, T40, T42. Cumple: RF-TAL-16.
  Hecho cuando: la prueba pasa. (hecha por FA, 2026-12-24)
- [x] T44 La prueba que falla de la ruta `POST /api/negocio/locales/olvidar` y
  de lo que cierra (`empleo.uso_del_local`: avisos abiertos y citas
  pendientes), en `aplicaciones/servidor/pruebas/negocio.test.ts`, donde ya se
  prueban `GET /api/negocio` y `POST /api/negocio/locales` (fila 32). Cubre
  una respuesta tipada, 400, 403 a quien no es la única persona, el rechazo a
  quien no pidió antes que la olviden y el mismo `op_id` dos veces.
  Necesita: T35, T38. Cumple: RF-TAL-16.
  Hecho cuando: la prueba falla porque la ruta no existe. (hecha por FA, 2026-12-24)
- [x] T45 `empleo.uso_del_local`, con el contrato que planea R20, o la de R20
  si ya está en `main`. Necesita: T44. Cumple: RF-TAL-16.
  Hecho cuando: los casos de lo que cierra de T44 pasan. (hecha por FA, 2026-12-24)
- [x] T46 La ruta en `modulos/identidad/servidor/`, con la skill
  `ruta-de-api`. Necesita: T45. Cumple: RF-TAL-16.
  Hecho cuando: la prueba de T44 pasa. (hecha por FA, 2026-12-24)
- [x] T47 Un negocio sin locales, del lado del servidor (fila 34). Los casos
  van primero en `olvidar-locales.test.ts` y en
  `aplicaciones/servidor/pruebas/negocio.test.ts`: `GET /api/negocio`
  devuelve la lista vacía; el negocio puede sumar un local; no publica hasta
  tenerlo: publicar, renovar y volver de la pausa del RUC con su local
  olvidado responden un código propio, no cualquier error (ni el 23502 de una
  columna vacía). Después, `empleo.publicar_aviso`, con `-- reemplaza:` en una
  migración de Talento, rechaza con ese código el aviso cuyo local no está
  activo en sus tres caminos; si R20 ya unió su veto, se usa el suyo. Hoy no
  existe quitar un local: el caso «fuera del olvido, quitar el último local
  activo se rechaza» es de R20 y no va aquí. Necesita: T35.
  Cumple: RF-TAL-32.
  Hecho cuando: esos casos pasan y comprueban el código. (hecha por FA, 2026-12-24)
- [x] T48 El contrato para el paso 12 (fila 35), en
  `arquitectura/propuestas/bases-por-producto.md`: un local olvidado viaja en
  la ficha como olvidado; el ERP vacía su copia y nunca lo devuelve; el ERP no
  ofrece borrar la dirección hasta entonces. Cumple: RF-TAL-16.
  Hecho cuando: el paso 12 lo dice y `pnpm verificar` pasa. (hecha por FA, 2026-12-24)

### Solicitud 4: volver a olvidar en la base (filas 21, 22, 24, 37 y 38)

Lo que se construyó distinto de como lo dicen estas tareas está en el plan,
«Lo que cambió al construir la solicitud 4 (28-dic-2026)».

Va después de la solicitud 3, porque la lista lleva también locales. Lleva
además todo acceso que una restauración devuelve: las bajas, suspensiones y
cambios de rol de integrantes, los roles del equipo cerrados, las
postulaciones retiradas, las entrevistas canceladas y los bloqueos después de
la copia, y las invitaciones pendientes (decisión 25; FA, 2026-12-21). Pasa
por `/revision-adversaria`, `revisor-privacidad`, `revisor-concurrencia` y
`revisor-estados-imposibles`. Un administrador aprueba la tabla nueva en la
lista cerrada del plano de control (BD-16, T53).

- [x] T49 La prueba que falla `paquetes/base/pruebas/volver-a-olvidar.test.ts`.
  Simula una copia tomada antes de olvidar y vuelta a cargar después, y cubre:
  una persona olvidada después de la copia queda olvidada otra vez; volver a
  olvidar dos veces, o sobre alguien ya olvidado, no cambia nada; cuenta
  cuántas olvidó, cuántas ya estaban y cuántas no existían; toda entrada de
  la lista que `control.olvido` no tenía queda anotada con su mismo id y el
  día que trae la lista, también la de alguien ya olvidado o que no existía
  (no con el día de hoy); si una persona del equipo tiene su rol vigente en
  la copia (CV072), se cierra el rol y se la olvida (decisión 16); una lista
  con una entrada sin id, sin tipo o con un tipo que no existe, con una huella
  que no tiene 64 letras o con un día que no es fecha se rechaza entera y no
  olvida a nadie; ningún rol de la aplicación ejecuta estas funciones.
  Necesita: T29. Cumple: RF-TAL-16.
  Hecho cuando: la prueba falla porque la función no existe. (hecha por FA, 2026-12-28)
- [x] T50 `empleo.volver_a_olvidar(lista)` para las cuentas (fila 22), en una
  migración de Talento. Primero revisa la forma de toda la lista y la
  rechaza entera si una entrada no la tiene. Por cada huella de tipo
  `cuenta` que `control.olvido` no tiene, busca la cuenta que coincide y la
  olvida con el núcleo de `empleo.olvidar_persona_de`, sin que ese núcleo
  anote: anota ella, con el mismo id y el día de la lista (decisión 14), la
  haya olvidado o no. Devuelve los tres números y se puede repetir. Si #585
  (R28) está en `main`, su disparador sobre `empleo.postulacion` deja pasar
  el olvido, y la prueba lo cubre. Necesita: T49. Cumple: RF-TAL-16.
  Hecho cuando: los casos de cuentas y de forma de la lista de T49 pasan. (hecha por FA, 2026-12-28)
- [x] T51 Los locales en `empleo.volver_a_olvidar`, con su caso primero: un
  local olvidado después de la copia, con avisos abiertos y una cita
  pendiente, vuelve a quedar vacío por `identidad.olvidar_local_de`, y el
  disparador de T38 y T39 vuelve a cerrar sus avisos y a cancelar sus citas,
  con el rol del flujo y sin cuenta ni negocio abiertos por el portero.
  Necesita: T39, T50. Cumple: RF-TAL-16.
  Hecho cuando: ese caso pasa. (hecha por FA, 2026-12-28)
- [x] T52 La prueba que falla de los accesos retirados (fila 37, decisión 25):
  `paquetes/base/pruebas/accesos-retirados.test.ts`. Cada camino que quita
  acceso, por la puerta de hoy, deja en `control.acceso_retirado` una entrada
  con su tipo, el SHA-256 del id de su fila, cómo quedó y el día en UTC:
  dar de baja (`membresia`, `de_baja`) y suspender (`suspendida`) por
  `identidad.cambiar_situacion`; cambiar de rol por `identidad.cambiar_rol`
  (`sin_rol`, con la huella de la membresía); cerrar un rol del equipo
  poniéndole `vigente_hasta` (`equipo`, `cerrado`, con el día de ese
  `vigente_hasta`, también si es futuro) o sacándolo de `activo` (el día de
  hoy); retirar una postulación (`postulacion`, `retirada`); cancelar una
  entrevista por la persona, por el negocio y por el equipo
  (`entrevista`, `cancelada_por_persona`, `cancelada_por_negocio` y
  `cancelada_por_coddvisor`); y bloquear al negocio (`bloqueo`, con la
  huella de la postulación desde la que se bloqueó). Además: volver a
  invitarla, que reusa la misma membresía (`foto/identidad.sql:476-483`), no
  borra la entrada; dos bajas el mismo día dejan dos; una transacción que ya
  anotó la misma entrada (mismo tipo, huella y cómo quedó, con `creado_en`
  igual a `now()`) no la anota otra vez; cambiar otra cosa de un rol ya
  cerrado no deja nada; reactivar, invitar o aceptar no dejan nada. Y los
  estados imposibles: un tipo o un «cómo quedó» fuera de su lista, una
  huella que no tiene 64 letras, un `estado` que no es `activo`, cambiar,
  borrar o vaciar una entrada; `pg_stats` no tiene fila de la huella, y
  ningún rol de la aplicación lee la tabla. Necesita: T49.
  Cumple: RF-TAL-16.
  Hecho cuando: la prueba falla porque la tabla no existe. (hecha por FA, 2026-12-28)
- [x] T53 `control.acceso_retirado` (fila 37), en una migración de Talento,
  de clase `control`: id, tipo, huella (`resumen`, `[personal]` y
  estadísticas 0, con el porqué de la decisión 12), cómo quedó, el día, cuándo
  se anotó y `estado`. Reglas: el tipo y el «cómo quedó» de su lista, por
  tipo; la huella de 64 letras; `estado` siempre `activo`. Los candados
  `inmutable` (al cambiar o borrar) e `inmutable_al_vaciar`, siempre
  encendidos. Su nombre entra a `TABLAS_DE_CONTROL` y a
  `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN` de `paquetes/base/verificador.ts`,
  con su porqué en BD-16 de `arquitectura/bases/02-base-de-datos.md`, que
  aprueba un administrador. Su fila va primero en `tablas` del inventario.
  Con #578 en `main`, la tabla se anota en `DESTINOS` de
  `paquetes/base/destinos.ts` como de Talento, junto a `control.olvido`, y
  la regla 6 de `02-base-de-datos.md` la nombra
  (`herramientas/destinos-en-02.test.ts` lo exige). Necesita: T52.
  Cumple: RF-TAL-16, RNF-PRI-06.
  Hecho cuando: los casos de forma y de estados imposibles de T52 pasan, el
  verificador pasa, e `inventario-de-datos-personales.test.ts` falla con la
  fila nueva antes de la migración y pasa después. (hecha por FA, 2026-12-28)
- [x] T54 Los disparadores de `identidad` y de `control` que anotan (fila 37),
  en una migración de Talento, con sus funciones en su propio módulo, como
  `identidad.copiar_membresia`: uno sobre `identidad.membresia`, cuando su
  situación pasa a `suspendida` o a `de_baja` por cualquier camino; otro
  sobre `identidad.asignacion`, cuando un rol activo se archiva; otro sobre
  `control.equipo_coddvisor`, cuando una fila que daba acceso deja de darlo.
  Ninguno anota si su transacción ya anotó la misma entrada (`creado_en =
  now()`), nunca por una variable de la sesión. Con #578 en `main`, cada
  función suma su línea, con su porqué, a `DERIVA_PERMITIDA`: están sobre
  tablas de las cuentas (decisión 22). Necesita: T53. Cumple: RF-TAL-16.
  Hecho cuando: los casos de integrantes y del equipo de
  `accesos-retirados.test.ts` pasan, y las pruebas de hoy de integrantes y
  del equipo siguen pasando. (hecha por FA, 2026-12-28)
- [x] T55 Los disparadores de `empleo` que anotan (fila 37), en una migración
  de Talento: sobre `empleo.postulacion`, cuando pasa a `retirada`; sobre
  `empleo.entrevista`, cuando pasa a `cancelada`, con el lado de
  `lado_que_cancelo`; y sobre `empleo.bloqueo`, cuando nace, con la huella
  de su postulación. Con la misma regla de T54 para no anotar dos veces.
  Necesita: T54. Cumple: RF-TAL-16.
  Hecho cuando: `accesos-retirados.test.ts` pasa entera, y las pruebas de hoy
  de postular, entrevistas y bloqueos siguen pasando. (hecha por FA, 2026-12-28)
- [x] T56 El núcleo de `membresia` (fila 38). Primero, en
  `paquetes/base/pruebas/integrantes.test.ts`, los casos que dan de baja,
  suspenden y dejan sin rol con el núcleo, con el rol del flujo y sin
  contexto, sesión ni `op_id`, y dejan lo mismo que la puerta: los roles
  archivados, la membresía `de_baja` o `suspendida` y sus invitaciones
  pendientes canceladas y sin correo; al terminar vuelve el contexto de
  quien llamó; sobre el dueño principal no cambia nada y lo dice. Después,
  `identidad.quitar_acceso_de(negocio, membresia, hacia)` sale de
  `identidad.cambiar_situacion` (`20261212090000_integrantes.sql:934-955`;
  en la foto, `foto/identidad.sql:964-985`): firma el negocio con
  `nucleo.firmar_contexto(negocio, null)`, toma el candado
  `identidad.integrantes|negocio`, comprueba cuántas filas cambió y vuelve
  al contexto de quien llamó, como `identidad.olvidar_cuenta`; y
  `cambiar_situacion` lo llama, con `-- reemplaza:`. Este commit ordena: la
  puerta hace lo mismo que hoy. Va en una migración de Talento, con las
  líneas de las dos funciones en `DERIVA_PERMITIDA` (llenan tablas de las
  cuentas, hallazgo 10). Necesita: T49. Cumple: RF-TAL-16.
  Hecho cuando: los casos nuevos y los de hoy de `cambiar_situacion` pasan. (hecha por FA, 2026-12-28)
- [x] T57 Los núcleos de `empleo` (fila 38), en una migración de Talento, con
  sus casos primero en `postular.test.ts`, `entrevista.test.ts` y
  `bloqueo-y-su-postulacion.test.ts`: cada uno, con el rol del flujo y sin
  contexto ni `op_id`, deja lo mismo que su puerta y vuelve al contexto de
  quien llamó. Retirar: lo que hoy hace `empleo.retirar_postulacion`
  después de revisar quién pide (`foto/empleo.sql:4363-4443`). Cancelar una
  entrevista: el núcleo de T38 recibe el lado que cancela (persona, negocio
  o equipo), y `empleo.cancelar_mi_entrevista` y la cancelación del equipo
  de `empleo.resolver_revision` pasan a llamarlo. Bloquear: lo que hoy hace
  `empleo.bloquear_negocio` después de revisar quién pide, con la cuenta de
  la postulación (`:1310-1369`). Cada puerta los llama con `-- reemplaza:`.
  Este commit ordena: las puertas hacen lo mismo que hoy. Necesita: T38, T55.
  Cumple: RF-TAL-16.
  Hecho cuando: los casos nuevos y los de hoy de esas puertas pasan. (hecha por FA, 2026-12-28)
- [x] T58 Volver a aplicar los accesos retirados en `empleo.volver_a_olvidar`
  (decisión 25), antes que los olvidos, con sus casos primero en
  `volver-a-olvidar.test.ts`, todos con el rol del flujo y sin cuenta ni
  negocio abiertos. Después de la copia: una integrante dada de baja queda de
  baja otra vez, sin roles ni invitaciones pendientes, y su sesión ya no lee
  nada del negocio; una suspendida, suspendida; una que cambió de rol, sin
  rol; un rol del equipo cerrado, cerrado, también uno cerrado por una
  migración que la parte 2 vuelve a correr; una postulación retirada, retirada
  y con la copia, el celular y la conversación vacíos; una entrevista
  cancelada, cancelada por el mismo lado; un bloqueo, otra vez puesto. Una
  dada de baja y vuelta a invitar antes de la copia sigue activa, porque la
  copia ya tiene su entrada; una persona del equipo cuyo rol se cerró y que
  después se olvidó, las dos cosas después de la copia, se vuelve a olvidar
  sin CV072; repetir no cambia nada; una fila que la copia no tiene cuenta
  como «no existía»; el dueño principal no cambia y se cuenta aparte. Cada
  entrada que la tabla no tenía queda en `control.acceso_retirado` con su
  mismo id y el día de la lista, la haya aplicado o no, y ninguna queda dos
  veces. La regla es una sola: en el orden de su id, si la fila de la copia
  todavía da más acceso que el que dice la entrada, el núcleo de su tipo.
  Las membresías se buscan por su huella en `control.membresia_de_cuenta`;
  las filas del equipo, en su tabla; las postulaciones, las entrevistas y
  los bloqueos, por la huella de su postulación o entrevista.
  Necesita: T50, T56, T57. Cumple: RF-TAL-16.
  Hecho cuando: esos casos pasan. (hecha por FA, 2026-12-28)
- [x] T59 `empleo.olvidos_pendientes(lista)`, con sus casos primero en
  `volver-a-olvidar.test.ts`. Una cuenta está pendiente si algún dato de
  `empleo` todavía la nombra (perfil, postulaciones, operaciones,
  aceptaciones), no por `control.cuenta`; un local, si no tiene
  `olvidado_en`; y toda entrada de la lista, de cualquier tipo, que su tabla
  no tiene. Casos: con huellas de cuentas o de locales vivos, o con una
  entrada de acceso que la tabla no tiene, la comprobación falla; una
  integrante olvidada, con su cuenta activa, la pasa; una persona sin perfil
  pero con una postulación no la pasa; una integrante vuelta a invitar
  después de su baja, sin restaurar nada, la pasa. Dice además lo que tienen
  `control.olvido` y `control.acceso_retirado` y la lista perdió, y las
  entradas de la lista anotadas, por el tiempo de su id, más de un día antes
  de la última que la copia tiene en su tabla, medida en la copia como
  llegó, antes de migrar, y que esa tabla no tiene: con una, el flujo se
  detiene y no olvida a nadie. Una entrada que dejó una migración vuelta a
  correr no cambia esa medida. Necesita: T50, T58.
  Cumple: RF-TAL-16, RNF-PRO-05.
  Hecho cuando: sus casos pasan. (hecha por FA, 2026-12-28)
- [x] T60 Cerrar todas las sesiones y cancelar todas las invitaciones
  pendientes al restaurar (fila 22, decisiones 16 y 25), con sus casos
  primero en `volver-a-olvidar.test.ts`: una sesión de la copia ya no sirve;
  una invitación pendiente queda cancelada, sin correo, con su correo y el
  de su alta permitida vacíos, y su enlace ya no sirve, también la que se
  aceptó después de la copia y cuya integrante se dio de baja. Una función
  de `identidad` que acorta toda sesión abierta, como
  `identidad.acortar_sesiones_de` con las de una cuenta
  (`20261222100000_tiempos_de_sesion.sql:473`), y
  `identidad.cancelar_invitaciones_pendientes()`, que recorre los negocios
  firmando cada uno con `nucleo.firmar_contexto(negocio, null)` y cancela con
  lo que hoy hace `identidad.cancelar_invitacion` después de revisar quién
  pide; `cancelar_invitacion` pasa a llamar a ese núcleo, con
  `-- reemplaza:`. Van en una migración de Talento con sus líneas en
  `DERIVA_PERMITIDA` (llenan tablas de las cuentas, hallazgo 10), con su
  permiso al rol del flujo (T61). Necesita: T49. Cumple: RF-TAL-16.
  Hecho cuando: esos casos pasan, y los de hoy de `cancelar_invitacion`
  también. (hecha por FA, 2026-12-28)
- [x] T61 El rol del flujo (fila 21), en una migración de Talento: solo
  ejecuta la función que lee `control.olvido` y `control.acceso_retirado`
  (id, tipo, huella, cómo quedó y día), que nace aquí, y volver a olvidar,
  los pendientes, cerrar las sesiones y cancelar las invitaciones (T50, T51,
  T58, T59 y T60). No lee ninguna tabla directo. Con #578 en `main`, se anota
  con su dueño en `ROLES` de `paquetes/base/destinos.ts`. El caso va primero
  en `volver-a-olvidar.test.ts`: el rol lee la lista por la función, con
  los siete tipos, no lee `control.olvido`, `control.acceso_retirado` ni
  otra tabla, y es el único que ejecuta volver a olvidar, los pendientes,
  cerrar las sesiones y cancelar las invitaciones.
  Necesita: T51, T58, T59, T60. Cumple: RF-TAL-16, RNF-PRO-05.
  Hecho cuando: el caso pasa. (hecha por FA, 2026-12-28)
- [x] T62 La prueba que falla de la puerta cerrada (fila 24):
  `aplicaciones/servidor/pruebas/puerta-cerrada.test.ts`. Con el secreto de
  las funciones puesto, `/api` responde 503 con un texto del catálogo; sin
  él, responde como hoy; y una app armada antes de poner el secreto también
  responde 503 en cuanto se pone. Cumple: RF-TAL-16.
  Hecho cuando: la prueba falla porque la puerta no existe. (hecha por FA, 2026-12-28)
- [x] T63 La puerta en `aplicaciones/servidor/`, con su texto en
  `talento.json` (skill `textos`). Lee el secreto en cada pedido, no del
  entorno que `servir.ts` lee al arrancar (`src/edge/servir.ts:47-51` y
  `:86`). Necesita: T62. Cumple: RF-TAL-16.
  Hecho cuando: `puerta-cerrada.test.ts` pasa. (hecha por FA, 2026-12-28)

### Solicitud 5: los flujos, las copias y las guías (filas 23, 25, 26 y 27)

Va después de la solicitud 4 y de la 11, que suma los avisos que el equipo
retiró y las direcciones que dejó de dar por verificadas (T109 a T120; cambio del
29-dic-2026). No lleva nada de `aplicaciones/`,
`paquetes/` ni `modulos/`: `.github/workflows/` está protegido y no va con código
(`herramientas/plan-en-la-solicitud.ts`). Se construye y se ensaya en la base
desechable de las copias, sin A2 ni A3. Encender los flujos espera a que un
administrador contrate el plan Team (A2) y cargue la conexión del rol de T61
(A3): hasta entonces el inventario anota la lista de afuera como apagada, con
su condición. Un ensayo con un proyecto real de Supabase es A5, y lo aprueba
un administrador. Pasa por `/revision-adversaria` y `revisor-privacidad`.

- [ ] T64 La prueba que falla `herramientas/flujos-de-olvido.test.ts`: los
  flujos de exportar y de restaurar no ejecutan SQL suelto, solo llaman
  funciones de la base, y «Preparar la base de Talento» comprueba los olvidos
  pendientes antes de preparar. Cumple: RNF-PRO-05, RF-TAL-16.
  Hecho cuando: la prueba falla porque los flujos no existen.
- [ ] T65 La prueba que falla
  `sistema/herramientas/copias/pruebas/lista-de-olvidados.test.mjs`. Cada
  entrada lleva su id, el tipo, la huella, cómo quedó (en los accesos) y el día.
  La herramienta no copia los tipos: qué entrada está bien formada lo dice la
  base, con `empleo.olvidos_pendientes(lista, null, null)`, que rechaza la lista
  entera (CV420) si una está mal. Con su propia copia de los tipos, el primero
  nuevo detendría la exportación de todos, también la de los olvidos (cambio del
  29-dic-2026: antes la tarea los nombraba uno por uno). Una persona olvidada,
  una integrante dada de baja, una postulación retirada, un aviso que el equipo
  retiró y una dirección que dejó de dar por verificada aparecen en la lista de
  afuera, y la misma integrante
  dada de baja dos veces el mismo día aparece dos veces. Si la lista nueva no
  contiene la anterior, medida por id en los accesos y por huella y tipo en
  los olvidos, o si una entrada no tiene id, tipo, huella de 64 letras, día o
  su «cómo quedó», no se escribe. Dos exportaciones a la vez: ninguna entrada
  se pierde. La prueba dice el tamaño de la lista, para partirla por mes
  antes de 50 MB (decisión 14). Cumple: RF-TAL-16.
  Hecho cuando: la prueba falla porque la herramienta no existe.
- [ ] T66 La herramienta que exporta la lista, en
  `sistema/herramientas/copias/`. Lee por la función del rol de T61, une lo
  nuevo con la lista anterior, se niega si la nueva no contiene la anterior
  (por id en los accesos; por huella y tipo en los olvidos) o si la base la
  rechaza (T65), y escribe en `coddvisor-copias` (decisión 13) solo
  si el archivo sigue en la versión que leyó: la API de contenidos de GitHub
  rechaza si cambió, y un envío sin forzar también. Si cambió, vuelve a leer
  y a unir (decisión 14). Necesita: T61, T65. Cumple: RF-TAL-16.
  Hecho cuando: `lista-de-olvidados.test.mjs` pasa.
- [ ] T67 La copia de cada noche lleva la lista (fila 23). Necesita: T66.
  Cumple: RF-TAL-16.
  Hecho cuando: `copia.test.mjs` encuentra la lista en lo que guarda la copia.
- [ ] T68 El flujo que exporta la lista cada hora (fila 23), con la conexión
  del rol (A3) y un grupo de concurrencia que comparte con la parte 1 de
  restaurar (T71). El inventario lo anota como lugar, apagado hasta A2 y A3.
  Necesita: T64, T66. Cumple: RF-TAL-16, RNF-PRO-05, RNF-PRI-06.
  Hecho cuando: pasan el caso de exportar de `flujos-de-olvido.test.ts` y
  `herramientas/inventario-de-datos-personales.test.ts`.
- [ ] T69 La prueba que falla
  `sistema/herramientas/copias/pruebas/volver-a-olvidar.test.mjs`, en la base
  desechable de las copias. Una persona olvidada después de la copia queda
  olvidada otra vez antes de abrir; una integrante dada de baja después de
  la copia sigue de baja; una postulación retirada después de la copia sigue
  retirada y vacía; un aviso que el equipo retiró después de la copia sigue
  retirado; una dirección que dejó de dar por verificada sigue sin verificar; y una invitación pendiente en la copia queda cancelada.
  Una lista con una entrada que no tiene su forma no aplica nada y Talento
  sigue cerrado. Si la lista de afuera no se puede leer, Talento
  sigue cerrado y la restauración dice por qué. Si quedan olvidos pendientes,
  no abre. Restaurar, volver a olvidar y exportar: la exportación siguiente
  no se niega. Cumple: RF-TAL-16.
  Hecho cuando: la prueba falla porque la parte 2 no existe.
- [ ] T70 La parte 2 de restaurar, en `sistema/herramientas/copias/`, en este
  orden: anota la última entrada de `control.olvido` y de
  `control.acceso_retirado` de la copia como llegó (la medida de lo alterado,
  T59); migra a `main`; lee la lista (si no puede, sigue cerrado y dice por
  qué); vuelve a olvidar (primero los accesos retirados, después los
  olvidos, decisión 25); corre `empleo.trabajo_anonimizar_vencidos` con
  `coddvisor_trabajos`, el único rol que la ejecuta, y la vuelve a llamar con
  el cursor que devolvió hasta que vuelve vacío (devuelve un jsonb con lo que
  vació cada fase y el cursor, `foto/empleo.sql:5081-5090`); cierra las
  sesiones y cancela las invitaciones pendientes (T60); comprueba con
  `empleo.olvidos_pendientes`; y solo si la
  comprobación pasa, quita el secreto de la puerta. Corre en el entorno
  `talento`, donde viven la conexión con la que se toma `coddvisor_trabajos`
  (`BASE_DE_DATOS_URL_TRABAJOS`, como en `preparar-talento.yml:127`) y la del
  rol de T61 (A3). Lo que se aprendió en la solicitud 4 (28-dic-2026):
  - Las dos últimas entradas de la copia se guardan en la primera corrida. Si
    falla después de migrar y se repite, medirlas otra vez daría las de la base
    ya migrada.
  - `empleo.olvidos_pendientes` se llama también antes de volver a olvidar, con
    la lista entera: revisa la forma de todas las entradas y dice las `viejas` y
    las `perdidas` mientras todavía se pueden ver.
  - `empleo.volver_a_olvidar` se llama por partes de hasta 500 entradas, cada
    una en su transacción, en el orden que dice su comentario.
  - En un proyecto nuevo se migra antes de preparar los roles que entran:
    `coddvisor_olvidos` no puede tener miembros cuando su migración corre
    (CV028).
  - R44 prepara `identidad.cancelar_invitaciones_al_equipo`, que cancela las
    invitaciones al equipo de Coddvisor. Si ya está en `main`, el flujo también
    la llama.
  Necesita: T51, T58, T59, T60, T69.
  Cumple: RF-TAL-16, RNF-PRO-05.
  Hecho cuando: `volver-a-olvidar.test.mjs` pasa.
- [ ] T71 El flujo «Restaurar la base de Talento» (fila 25), en dos partes con
  el botón de Supabase en medio. La parte 1 pone el secreto de la puerta,
  vuelve a desplegar la función y no sigue hasta ver varios 503 seguidos,
  porque una copia ya encendida pudo leer el entorno antes (decisión 15);
  exporta la lista, si la base responde, y la exporta otra vez pasado el
  tiempo máximo de un pedido. Comparte el grupo de concurrencia del flujo de
  T68. La parte 2 corre la herramienta de T70, en el entorno `talento`.
  Necesita: T63, T68, T70. Cumple: RF-TAL-16, RNF-PRO-05.
  Hecho cuando: los casos de restaurar de `flujos-de-olvido.test.ts` pasan.
- [ ] T72 «Preparar la base de Talento» se niega mientras queden olvidos
  pendientes (fila 25): `preparar-talento.yml` llama la comprobación de T70
  antes de preparar. Fuera de una restauración, exporta la lista antes de
  comprobar, para que un olvido de la última hora no la frene. Necesita: T71.
  Cumple: RF-TAL-16, RNF-PRO-05.
  Hecho cuando: `flujos-de-olvido.test.ts` pasa entera.
- [ ] T73 El ensayo (fila 26), en el trabajo «ensayo» de
  `copias-de-respaldo.yml`, que corre en cada solicitud que toca las copias o
  las migraciones, con la base desechable: después de copiar, olvidar a B,
  dar de baja a una integrante C, cerrar el rol del equipo de D como hoy se
  cierra, con una migración de prueba que la parte 2 vuelve a correr al
  migrar, que E retire su postulación, que el equipo retire un aviso y que deje de
  dar por verificada una dirección;
  restaurar y volver a olvidar; B queda olvidada, C de baja y sin entrar al
  negocio, el rol de D cerrado, la postulación de E retirada y vacía, el aviso
  retirado, la dirección sin verificar, y la invitación pendiente de la copia
  cancelada. Y una entrada de la lista anotada más de un día antes de la
  última de la copia, que la copia no tiene, detiene el flujo. No corre con
  el reloj: los trabajos de cada noche («cuales» y «copiar») no tocan una
  base desechable.
  Necesita: T67, T70. Cumple: RF-TAL-16.
  Hecho cuando: el trabajo «ensayo» pasa en la solicitud y su corrida queda
  anotada en ella: cuándo, con qué copia y qué contó volver a olvidar, por
  tipo.
- [ ] T74 Las guías de la fila 27 que no viven en `aplicaciones/`: «Si hay
  que restaurar de verdad», en `sistema/herramientas/copias/LEEME.md`, lleva
  al flujo y dice qué se le avisa a cada negocio: lo que dio después de la
  copia (una reactivación, un rol nuevo, una invitación) se perdió y lo
  vuelve a dar, y sus invitaciones pendientes se cancelaron; un aviso que había
  corregido después de un retiro quedó retirado, y lo que había cerrado volvió
  abierto; y si había cambiado la dirección de un local, volvió la de antes y la
  corrige otra vez (cambio del 29-dic-2026);
  `empleo.md:98` y `:250` dicen dónde vive la lista; el paso 4 de
  `bases-por-producto.md`; `talento-primer-lanzamiento.md:91` deja volver a
  olvidar en RF-TAL-16 y no en RNF-SEG-04. Necesita: T71. Cumple: RF-TAL-16.
  Hecho cuando: `pnpm verificar` y `npm run verificar` pasan, y las cuatro
  guías nombran el flujo o la lista de afuera.

### Solicitud 6: cuando la lista ya vive afuera (filas 20, 27 y 13)

Espera a que la lista viva afuera: un administrador contrató el plan Team
(A2) y cargó la conexión del rol (A3), y el flujo de T68 corrió una vez en
verde. Antes, lo que dicen estas dos tareas sería falso. Es código: el
comentario va en una migración de Talento y la guía vive en `aplicaciones/`.

- [ ] T75 La migración de Talento que reescribe el comentario de
  `control.olvido` (fila 20): la lista vive también afuera, en
  `coddvisor-copias`, y la escribe el flujo de T68. Necesita: T68.
  Cumple: RF-TAL-16.
  Hecho cuando: la foto de la base de Talento muestra el comentario con el
  lugar y el flujo, y `pnpm verificar` pasa.
- [ ] T76 La fila «Supabase no responde» de
  `aplicaciones/servidor/supabase/LEEME.md` lleva a «Restaurar la base de
  Talento» (fila 27). El inventario anota encendidas la copia de cada noche y
  la lista de afuera, con el archivo que lo prueba, y `destinatarios.json`
  dice lo mismo de GitHub. Necesita: T10, T71. Cumple: RF-TAL-16, RNF-PRI-06.
  Hecho cuando: `herramientas/inventario-de-datos-personales.test.ts` pasa con
  los dos lugares encendidos y la fila de la guía nombra el flujo.

### Solicitud 7: las páginas legales (filas 1 y 2)

No espera ninguna solicitud abierta. Se construye y se prueba con un documento
que vive solo en las pruebas: hasta los textos (solicitud 10), el registro
está vacío. Pasa por `pantalla`, `sistema-de-diseno`, `textos` y
`revisor-de-pantallas`.

- [x] T77 La prueba que falla
  `paquetes/textos/pruebas/documentos-congelados.test.ts`. Cada documento da
  la huella de su registro, y un texto que cambió sin subir su versión hace
  fallar la prueba. El registro dice documento, país, número, desde cuándo
  rige, si es de fondo, la huella y la clave de «qué cambió». La versión 1 de
  cada serie es de fondo. La huella de la privacidad, que no entra a la base,
  la congela solo esta prueba (decisión 4). Cumple: RF-TAL-34.
  Hecho cuando: la prueba falla porque el registro no existe. (hecha por FA, 2026-12-25)
- [x] T78 El registro `paquetes/textos/documentos/registro.json`, vacío, y su
  lector. Necesita: T77. Cumple: RF-TAL-34.
  Hecho cuando: `documentos-congelados.test.ts` pasa con el documento de
  prueba. (hecha por FA, 2026-12-25)
- [x] T79 El convertidor propio de títulos, párrafos y listas, sin librería
  nueva, que escapa todo lo demás. Su prueba va primero. Cumple: RF-TAL-34.
  Hecho cuando: su prueba pasa con un título, un párrafo, una lista y un
  `<script>`, que sale escrito como texto. (hecha por FA, 2026-12-25)
- [x] T80 La excepción del texto del abogado (decisión 1). Primero cambia la
  base: EX-02 de `arquitectura/bases/04-experiencia.md` («Ninguna pasa de
  veinticinco palabras») suma, con su nota «(Cambio del …: …)», que el texto
  legal que entrega el abogado, en `paquetes/textos/documentos/`, no se
  reescribe y queda fuera del tope. Después, la skill `textos` y su prueba
  repiten lo que dice la base: las reglas de frases cortas no se aplican en
  `documentos/`, y solo en esa carpeta. Cumple: RF-TAL-34.
  Hecho cuando: EX-02 lo dice, y `reglas-del-catalogo.test.ts` y
  `palabras.test.ts` pasan con una frase larga en un documento de prueba y
  fallan con la misma frase en `talento.json`. (hecha por FA, 2026-12-25)
- [x] T81 La prueba que falla
  `aplicaciones/talento/pruebas-e2e/paginas-legales.e2e.ts`. Primero
  comprueba que `MarcoDeEntrada` se pinta al compilar. Después, que
  `/privacidad/` y `/terminos/` se leen sin cuenta, no traen JavaScript y
  dicen su versión y su fecha, y que los términos tienen sus dos secciones,
  persona y negocio, cada una con la suya. Cumple: RF-TAL-34.
  Hecho cuando: la prueba falla porque las páginas no existen. (hecha por FA, 2026-12-25)
- [x] T82 `MarcoDeEntrada`, pintado al compilar (decisión 2). Si necesita el
  navegador, la tarea se detiene: la salida es la entrada aparte con React, y
  ese cambio de plan va en su propia solicitud. Necesita: T81.
  Cumple: RF-TAL-34.
  Hecho cuando: el primer caso de `paginas-legales.e2e.ts` pasa. (hecha por FA, 2026-12-25)
- [x] T83 Las páginas, armadas en `aplicaciones/talento/vite.config.ts` junto
  a `delCatalogo`, a partir del registro y de los documentos. La línea
  «Versión {numero}, rige desde {fecha}» va en `talento.json`, y una versión
  con fecha futura se muestra como «rige desde…» (decisión 7).
  Necesita: T78, T79, T82. Cumple: RF-TAL-34.
  Hecho cuando: `paginas-legales.e2e.ts` pasa con el documento de prueba. (hecha por FA, 2026-12-25)
- [x] T84 El noindex de las páginas legales mientras Talento esté cerrado, con
  su caso en `sistema/herramientas/repartidor/pruebas/talento.test.ts`. El
  Worker ya lo pone en todo (`sistema/aplicaciones/repartidor/repartidor.ts:58-65`).
  Necesita: T83. Cumple: RF-TAL-34.
  Hecho cuando: el caso pasa. (hecha por FA, 2026-12-25)
- [x] T85 El peso: las páginas legales no suman peso a las demás (RF-TAL-27).
  Necesita: T83. Cumple: RF-TAL-34.
  Hecho cuando: `peso.e2e.ts` pasa con las páginas armadas, sin cambiar su
  techo de 570 KiB. (hecha por FA, 2026-12-25)

### Solicitud 8: la maqueta (fila 12)

Espera #600. Pasa por `design-taste-frontend` y `sistema-de-diseno`. Las
pantallas esperan a que la fundadora la apruebe.

- [x] T86 La maqueta del pie y de la entrada. El pie lleva la privacidad y los
  términos. La entrada lleva la privacidad antes del botón de Google y ya no
  dice «Al entrar acepta los Términos…»
  (`prototipos/talento-rediseno/persona.js:675`). Cumple: RF-TAL-34.
  Hecho cuando: `sistema/herramientas/maqueta-y-requerimientos.test.mjs`
  revisa los enlaces y pasa. (hecha por FA, 2026-12-25)
- [x] T87 La maqueta de la casilla: propia y sin marcar, aparte del
  consentimiento, en postular y en los dos caminos de publicar. Ante un cambio
  de fondo, una línea dice qué cambió. Postular dice la versión del
  consentimiento y de los términos que la persona acepta. Necesita: T86.
  Cumple: RF-TAL-34, RF-TAL-08.
  Hecho cuando: `maqueta-y-requerimientos.test.mjs` revisa la casilla y pasa. (hecha por FA, 2026-12-25)
- [ ] T88 La maqueta de la segunda pregunta de olvidar, aparte y solo para la
  única persona, con lo que nombra la fila 33, y la de Mi cuenta de un negocio
  sin locales. Necesita: T86, T87. Cumple: RF-TAL-16, RF-TAL-32.
  Hecho cuando: `maqueta-y-requerimientos.test.mjs` pasa y la fundadora
  aprobó la maqueta (la solicitud lo dice).

### Solicitud 9: las pantallas (filas 10, 33 y 34)

Espera la maqueta aprobada (T88), #526 (la pieza de postular), las tareas de
R12 que rehacen Entrar, Postular y Publicar (sus T42, T43 y T64 a T66), y
#592, #593, #595 y #598, que tocan los mismos archivos. Se prueba con
versiones sembradas en las pruebas (decisión 8). Pasa por `pantalla`,
`sistema-de-diseno`, `textos` y `revisor-de-pantallas`.

- [ ] T89 La prueba que falla
  `aplicaciones/talento/pruebas-e2e/aceptar-terminos.e2e.ts`. Una persona sin
  ayuda acepta y postula. La casilla no viene marcada y va aparte del
  consentimiento. La pantalla manda la versión que pintó. Lo mismo vale en los
  dos caminos de publicar. Ante un cambio de fondo, una línea dice qué cambió.
  Postular dice la versión del consentimiento y de los términos que la
  persona acepta, y su postulación, la que aceptó. Necesita: T28, T88.
  Cumple: RF-TAL-34, RF-TAL-08.
  Hecho cuando: la prueba falla porque la casilla no existe.
- [ ] T90 La casilla en postular (fila 10), en la pieza que deje #526. Sale
  solo si falta aceptar. Manda solo la versión que pintó, sin el `Math.max` de
  `trabajos.tsx:238-239`. Sus textos van en `talento.json`. Necesita: T89.
  Cumple: RF-TAL-34.
  Hecho cuando: los casos de postular de `aceptar-terminos.e2e.ts` pasan.
- [ ] T91 La casilla en los dos caminos de publicar (fila 10): `guardar` y
  `publicarOtraVez` de `editar-aviso.tsx`. Necesita: T89. Cumple: RF-TAL-34.
  Hecho cuando: los casos de publicar de `aceptar-terminos.e2e.ts` pasan.
- [ ] T92 La versión a la vista (fila 10): postular dice la versión del
  consentimiento y de los términos que la persona acepta, y su postulación
  dice la que aceptó. Hoy no la muestra. Necesita: T90.
  Cumple: RF-TAL-08, RF-TAL-34.
  Hecho cuando: los casos de la versión de `aceptar-terminos.e2e.ts` pasan.
- [ ] T93 La prueba que falla
  `aplicaciones/talento/pruebas-e2e/olvidar-locales.e2e.ts`. Después de
  olvidar, solo la única persona ve la segunda pregunta. La pregunta nombra
  los locales, cuántos avisos se cierran y cuántas citas se cancelan, lo que
  queda (el nombre del negocio, su razón social y su RUC; la dirección en las
  copias de cada noche, unos {dias} días mientras las copias salgan cada
  noche y más si dejan de salir, y en lo ya impreso o compartido) y que no se
  deshace. Al confirmar, ninguna pantalla muestra la dirección guardada del
  local. El enlace de un aviso ya cerrado de ese local abre, también el viejo
  con sus palabras, y la dirección que se muestra sale sin palabras; quien
  postuló ve el distrito y el público no. Mi cuenta dice que sume un local
  para publicar. Además, una
  prueba de unidad falla si el valor de `{dias}` no es `LIMITES.diasQueSeGuarda`
  (`sistema/herramientas/copias/configuracion.mjs:154`) más una noche; la e2e
  no escribe el número a mano. Necesita: T46, T47, T88.
  Cumple: RF-TAL-16, RF-TAL-31, RF-TAL-32.
  Hecho cuando: la prueba falla porque la pregunta no existe.
- [ ] T94 La segunda pregunta en `aplicaciones/talento/src/rutas/cuenta.tsx`
  (fila 33), con sus textos en `talento.json`: el número de días es un
  parámetro `{dias}`, con su valor en un solo lugar. Necesita: T93.
  Cumple: RF-TAL-16.
  Hecho cuando: los casos de la pregunta de `olvidar-locales.e2e.ts` y la
  prueba del número pasan.
- [ ] T95 Mi cuenta de un negocio sin locales (fila 34): dice que sume un
  local para publicar, con «sumar local» (`SumarLocal`, `integrantes.tsx:477`),
  y publicar lo pide. «Sumar local» todavía no traduce CV192, el error del
  distrito (nota en #603): si ese arreglo no llegó, se coordina con quien lo
  tenga, sin hacerlo dos veces. Necesita: T93. Cumple: RF-TAL-32.
  Hecho cuando: `olvidar-locales.e2e.ts` pasa entera.

## Lo que espera los textos del abogado

### Solicitud 10: los textos (filas 1, 3, 7 y 11)

Espera A1 (los textos cotejados) y todo lo anterior del punto 1: las
solicitudes 2, 7 y 9 (decisión 8). En la misma solicitud se siembra la
versión 1 de cada serie, se carga el consentimiento como versión 2, se ponen
los enlaces y se enciende el freno: nunca hay freno sin una versión que rija.
T96 conviene hacerla apenas esté T9, porque la vuelta al abogado es lo más
lento de la ronda; con el cotejo van al abogado las preguntas de A4. Si al
invitar la primera tanda hay negocios de fuera del equipo con avisos
publicados, un administrador saca su lista con una consulta y se les piden los
términos fuera del sistema (decisión 9). Pasa por `/revision-adversaria`,
porque enciende el freno en postular y publicar.

- [ ] T96 El cotejo de A1: los textos frente a lo que hace `main` y frente al
  inventario. Que el aviso de privacidad diga que lo olvidado sigue en las
  copias de cada noche hasta que salen (unos 57 días mientras salgan cada
  noche; más si dejan de salir, porque las 4 más nuevas se quedan siempre) y
  que esas copias van a GitHub, en Estados Unidos. Que digan el envío a
  Brasil y a Estados Unidos, quién recibe
  los datos y que se puede borrar la dirección del local, con lo que queda.
  Que el aviso nombre los mensajes de «Escríbanos» (RF-TAL-47): que los lee el
  equipo para responder, que se guardan 180 días después de responder o un año
  si nadie respondió, y que la respuesta sale de `equipo@coddvisor.com`, que
  lleva Zoho, con cuánto se guarda ahí la copia.
  Que no prometan lo que Talento no hace: correo de avisos, puntaje o permisos
  aparte. Que traigan la razón social, el RUC y el domicilio. Que el
  consentimiento de cada postulación quepa en su casilla, una frase de hasta
  25 palabras (decisión 1). Las notas van en un `*.local.md`. La sesión no
  reescribe el texto del abogado. Necesita: T9. Cumple: RF-TAL-34, RF-TAL-08,
  RF-TAL-47.
  Hecho cuando: cada punto dice «calza» o «vuelve al abogado» y un
  administrador lo confirma (A1). Si algo vuelve, las tareas que siguen
  esperan.
- [ ] T97 Los documentos del abogado (fila 1):
  `documentos/es-PE/privacidad/1.md`, `terminos-persona/1.md` y
  `terminos-negocio/1.md`, con su registro y sus huellas.
  Necesita: T78, T83, T96. Cumple: RF-TAL-34.
  Hecho cuando: `documentos-congelados.test.ts` y `paginas-legales.e2e.ts`
  pasan con los documentos reales, `peso.e2e.ts` sigue bajo su techo, y la
  solicitud cita el párrafo de la privacidad que dice lo de las copias de cada
  noche.
- [ ] T98 La prueba que falla
  `modulos/empleo/pruebas/terminos-en-la-base.test.ts`, con el molde de
  `consentimiento-en-la-base.test.ts` (#616). Lee `empleo.terminos_version` en
  la base migrada, con cualquier estado, y exige que cada fila (parte, país y
  número) esté en el registro con la misma huella, la misma fecha desde la
  que rige y la misma marca de fondo, y que su documento dé esa huella; y que
  cada versión de los términos del registro tenga su fila. No
  depende del nombre de un archivo ni de una clave (decisión 4).
  Necesita: T17, T97. Cumple: RF-TAL-34.
  Hecho cuando: la prueba falla porque las versiones del registro no están en
  la base.
- [ ] T99 La siembra de la versión 1 de cada parte de los términos en
  `empleo.terminos_version` (fila 4), con la huella del registro, por una
  migración de Talento que solo agrega. Necesita: T98. Cumple: RF-TAL-34.
  Hecho cuando: `terminos-en-la-base.test.ts` pasa con las versiones reales.
- [ ] T100 La prueba que falla del freno, en
  `paquetes/base/pruebas/terminos.test.ts`: una persona que no aceptó, también
  si ya postuló antes, no postula hasta aceptar, y quedan la versión y la
  fecha; un negocio que no aceptó no publica, tampoco al renovar ni al volver
  de la pausa del RUC, y queda quién aceptó; en un negocio que ya aceptó, otro
  integrante con permiso publica sin que se le pida; ante un cambio de fondo
  solo en la parte del negocio, la persona vuelve a postular sin que se le
  pida y el negocio, al volver a publicar, sí; y el mismo `op_id` de postular
  o de publicar, repetido después de que empieza a regir una versión de fondo,
  responde lo que ya hizo y no el código del freno. Necesita: T24, T99.
  Cumple: RF-TAL-34.
  Hecho cuando: la prueba falla porque postular y publicar no llaman al freno.
- [ ] T101 `empleo.postular` llama a `empleo.exigir_terminos` (fila 7) después
  del candado de la persona y de `operacion_de_persona_hecha` (decisión 6),
  con `-- reemplaza:` sobre el cuerpo que esté en `main` (R8, R20 y R26 lo
  redefinen). Los apoyos de las pruebas de hoy siembran una aceptación.
  Necesita: T100. Cumple: RF-TAL-34.
  Hecho cuando: los casos de la persona de T100 pasan y las pruebas de postular
  de hoy siguen pasando.
- [ ] T102 `empleo.publicar_aviso` llama al freno en todos sus caminos
  (publicar, renovar y volver de la pausa del RUC), después del permiso y del
  `op_id` ya hecho y antes del RUC (decisión 6), con `-- reemplaza:` sobre el
  cuerpo que esté en `main`. Los apoyos de las pruebas de hoy siembran una
  aceptación. Necesita: T100. Cumple: RF-TAL-34.
  Hecho cuando: los casos del negocio de T100 pasan y las pruebas de publicar
  de hoy siguen pasando.
- [ ] T103 La casilla vuelve ante el código del freno, con sus casos primero en
  `aceptar-terminos.e2e.ts`: si postular o publicar responden el código porque
  otra versión empezó a regir, la pantalla vuelve a pintar la casilla con la
  versión vigente; y si aceptar se rechaza porque la versión que se pintó dejó
  de regir, también. Necesita: T90, T91, T101, T102. Cumple: RF-TAL-34.
  Hecho cuando: los dos casos pasan.
- [ ] T104 Los enlaces (fila 3): en el pie de cada página (`raiz.tsx`,
  `enlacesDelPie`), en la entrada antes del botón de Google (`entrar.tsx`) y
  en la `/cv` de R17 si ya existe. Sus textos van en `talento.json`. Los casos
  van primero en `marco-en-todas-las-rutas.e2e.ts` y en
  `paginas-legales.e2e.ts`. Necesita: T97. Cumple: RF-TAL-34.
  Hecho cuando: las dos pruebas pasan.
- [ ] T105 El consentimiento del abogado como versión 3 (fila 11; era la 2, que
  desde el 23-dic-2026 es la de R45): una fila nueva de
  `empleo.consentimiento_version`, su clave en `talento.json` y su huella en
  `paquetes/textos/pruebas/consentimientos-congelados.ts`. La 1 y la 2 no
  cambian, y la fila dice si incluye lo del perfil a toques, como la 2. El caso
  va primero en `paquetes/base/pruebas/postular.test.ts`: con la versión 3
  vigente, una postulación nueva la guarda, y las hechas con la 1 o la 2 siguen
  diciendo la suya.
  Necesita: T96. Cumple: RF-TAL-08, RF-TAL-34.
  Hecho cuando: el caso pasa, y `consentimiento-en-la-base.test.ts` (de #616)
  y `paquetes/textos/pruebas/consentimiento-congelado.test.ts` pasan con la
  versión 3.
- [ ] T106 La pantalla de postular dice la versión 3, con su caso primero en
  `aceptar-terminos.e2e.ts`. Necesita: T92, T105. Cumple: RF-TAL-08.
  Hecho cuando: el caso pasa.
- [ ] T107 El plazo de aviso previo de un cambio de fondo, como un dato con
  fecha, con lo que confirme el abogado (A4, decisión 7). La versión 1 no lo
  necesita. Esta tarea puede ir en una solicitud posterior, siempre antes de la
  primera versión 2 de fondo. Necesita: T99. Cumple: RF-TAL-34.
  Hecho cuando: `terminos-en-la-base.test.ts` falla con una versión 2 de fondo
  que rige antes del plazo, y pasa con una que lo respeta.

## La segunda parte del plan (fila 36)

No es código. Va en su propia solicitud, como un cambio del plan en modo
cambio, antes de sus tareas (decisión 23), y se puede escribir ya: las
decisiones 13, 17 y 25 están tomadas. Sus tareas siguen a las de esta lista.

- [ ] T108 La «Segunda parte» de `plan.md`: pausar un negocio, abrir y cerrar
  Talento, y los buscadores. Parte de lo que deja esta entrega: el freno de
  los términos va después del de negocio pausado, el disparador del local
  olvidado (T39) recibe su veto y la lista de afuera lleva el tipo. Suma
  además las pausas a lo que una restauración vuelve a aplicar, como esta
  entrega hace con las bajas de integrantes y los roles del equipo cerrados
  (decisión 25): su propio tipo en la lista y en `control.acceso_retirado`,
  o lo que esa parte decida con su porqué. El flujo que abre se niega con la
  regla de R50 puesta (RF-TAL-33). Quien la aprueba pone al día la
  única línea «Aprobó:» del plan con sus iniciales y la fecha nueva; no se
  suma una segunda. Cumple: RF-TAL-01, RF-TAL-28, RF-TAL-33, RF-TAL-35.
  Hecho cuando: la segunda parte está en `main`, la línea «Aprobó:» del plan
  dice quién la aprobó y cuándo, y sus tareas siguen a las de esta lista.

## Solicitud 11: lo que el equipo quitó, avisos y direcciones (filas 39 a 41)

Va después de la solicitud 4 y **antes de la 5** (decisiones 26 y 27; FA,
2026-12-29). Se numera al final para no cambiar los números de las demás. Pasa por
`/revision-adversaria`, `revisor-de-base`, `revisor-privacidad`,
`revisor-concurrencia` y `revisor-estados-imposibles`.

Las migraciones van en el orden de las tareas, un archivo por tabla (dos tablas en
uno se cruzarían con `resolver_revision`, que las toma al revés): la regla de
`control.acceso_retirado` y la función que lee la lista (T110, dos archivos); el
núcleo sacado de `resolver_revision` (T111); el motivo y las reglas del caso (T113);
las reglas de la marca y su núcleo (T115); el núcleo sin cuenta y volver a olvidar
(T117); publicar (T118); y al final los dos disparadores, cada uno solo en su
archivo (T119). Si un disparador llegara antes que la regla, todo retiro fallaría
mientras tanto.

- [x] T109 La prueba que falla, en `paquetes/base/pruebas/accesos-retirados.test.ts`
  y `volver-a-olvidar.test.ts`: la tabla y la lista aceptan el tipo `aviso` solo
  con `retirado` y el tipo `direccion` solo con `revocada`, y rechazan las dos lo
  mismo. Necesita: T53, T58. Cumple: RF-TAL-16.
  Hecho cuando: las dos pruebas fallan porque los tipos no existen. (hecha por FA, 2026-12-29)
- [x] T110 Los tipos `aviso` y `direccion` (filas 39 y 41): la regla de `como_quedo` de
  `control.acceso_retirado`, en una migración con `-- contraer:`, y
  `empleo.leer_la_lista_de_olvidados`, con `-- reemplaza:`. Los comentarios de la
  tabla, de `tipo`, de `resumen` y de `como_quedo` dicen que la huella de un aviso
  no lo esconde, porque su id es público, y que la de un local solo lo esconde de
  quien no es de ese negocio ni del equipo, ni tiene la base o una copia.
  Necesita: T109. Cumple: RF-TAL-16.
  Hecho cuando: las pruebas de T109 pasan. (hecha por FA, 2026-12-29)
- [x] T111 El núcleo `empleo.retirar_aviso_de` sale de `empleo.resolver_revision`
  (fila 40), en un commit que solo ordena, con los pasos y los candados en el
  orden de la decisión 26. `resolver_revision` parte del cuerpo que esté en `main`
  ese día, y falla si el núcleo responde que ya estaba. Necesita: T57. Cumple:
  RF-TAL-17.
  Hecho cuando: las pruebas de la cola, las de retirar y las carreras del
  servidor pasan sin cambiar una línea. (hecha por FA, 2026-12-29)
- [x] T112 La prueba que falla `paquetes/base/pruebas/caso-retirado-al-restaurar.test.ts`:
  un caso no se resuelve sin quién salvo con el motivo `retirado_al_restaurar` y
  con una entrada de ese aviso; no nace así; con ese motivo no dice quién; uno ya
  resuelto, también uno vaciado por los años, no toma ese motivo ni lo cambia; el
  vaciado por los años sigue igual; y el equipo no lo puede elegir. Además, en
  `aplicaciones/servidor/pruebas/avisos.test.ts`, el catálogo que lee la pantalla
  no lo ofrece; y en `modulos/empleo/pruebas/`, cada motivo del equipo, también el
  inactivo, tiene su texto. Necesita: T110.
  Cumple: RF-TAL-17.
  Hecho cuando: la prueba falla porque el motivo no existe; la del catálogo y la
  de los textos pasan desde ya, y cuidan lo que trae T113. (hecha por FA, 2026-12-29)
- [x] T113 El motivo `retirado_al_restaurar`, `inactivo`, con su texto en
  `talento.json` (skill `textos`; no nombra los reportes), y las reglas del caso:
  `empleo.resolver_dice_quien`, con `-- reemplaza:`, que lo acepta sin quién solo
  desde `pendiente` y no deja que un caso ya resuelto lo tome ni lo deje; y la
  regla que ata el motivo a no decir quién. El comentario de `resuelto_por` dice cuándo está vacía.
  Necesita: T112. Cumple: RF-TAL-17.
  Hecho cuando: `caso-retirado-al-restaurar.test.ts` pasa, y las del catálogo y
  los textos siguen pasando. (hecha por FA, 2026-12-29)
- [x] T114 La prueba que falla
  `paquetes/base/pruebas/direccion-quitada-al-restaurar.test.ts`: una marca no nace
  sin quién, salvo con la fuente `al_restaurar` y una entrada `direccion` de ese
  local; con esa fuente no verifica ni dice quién; el núcleo anexa una marca que
  dice que no está verificada, también si se verificó el mismo día de la entrada, y
  no anexa nada si la última ya decía que no; y vaciar quién
  pasados los años y vaciar la huella de un local olvidado siguen igual. Necesita:
  T110. Cumple: RF-TAL-14.
  Hecho cuando: la prueba falla porque la fuente no existe. (hecha por FA, 2026-12-29)
- [x] T115 La marca que se quita al restaurar (fila 41): las dos reglas de
  `control.direccion_verificada`, en una migración con `-- contraer:`;
  `empleo.direccion_solo_vacia_quien`, con `-- reemplaza:`; y el núcleo
  `empleo.quitar_la_verificacion_de`. Los comentarios de `esta_verificada`,
  `fuente` y `verificada_por` lo dicen. Necesita: T114. Cumple: RF-TAL-14.
  Hecho cuando: `direccion-quitada-al-restaurar.test.ts` pasa, y las de la primera
  entrevista y las de olvidar locales pasan sin cambiar una línea. (hecha por FA, 2026-12-29)
- [x] T116 La prueba que falla, en `volver-a-olvidar.test.ts`: los casos de la
  tabla de pruebas del plan sobre un aviso retirado después de la copia, en cada
  situación, y sobre uno que esperaba al equipo o era un borrador. El que esperaba
  se arma por las puertas (un negocio nuevo, y uno con su vuelta pendiente), no a
  mano, y el de la vuelta pendiente cuenta una aplicada y ninguna que ya estaba.
  Y los de una dirección quitada después de la copia, y el de la lista que perdió
  un `local`. Las entradas se escriben a mano, porque los disparadores llegan en
  T119; la de la dirección quitada y vuelta a verificar antes de la copia va en la
  copia y en la lista, con el mismo id. Necesita: T111, T113, T115.
  Cumple: RF-TAL-14, RF-TAL-16, RF-TAL-17.
  Hecho cuando: los casos fallan porque nada vuelve a retirar el aviso ni a quitar
  la marca. (hecha por FA, 2026-12-29)
- [x] T117 Volver a quitar (filas 39 a 41), con `-- reemplaza:`: el núcleo sin
  cuenta, que rechaza lo que esperaba y abre un reporte solo si el aviso tiene cara
  pública, su versión no está ya retirada y no hay uno pendiente; y
  `empleo.filas_de_la_lista`, `empleo.volver_a_olvidar` y
  `empleo.olvidos_pendientes` con los tipos `aviso` y `direccion`, en ese orden,
  entre `bloqueo` y `membresia`; `olvidos_pendientes` cuenta los olvidos perdidos
  por tipo y huella. Ninguno trae cuenta: sus ramas van antes de la que
  da por olvidada una postulación sin ella. Necesita: T116. Cumple: RF-TAL-14,
  RF-TAL-16, RF-TAL-17.
  Hecho cuando: pasan los casos de T116, menos el del borrador. (hecha por FA, 2026-12-29)
- [x] T118 `empleo.publicar_aviso`, con `-- reemplaza:`, manda a la cola, como
  `primer_aviso`, un aviso sin cara pública que tiene una entrada `aviso`.
  Necesita: T116. Cumple: RF-TAL-16, RF-TAL-17.
  Hecho cuando: el caso del borrador pasa, y las pruebas de publicar pasan sin
  cambiar una línea. (hecha por FA, 2026-12-29)
- [x] T119 Los dos disparadores que anotan, cada uno solo en su migración, y sus
  casos primero: retirar por la puerta deja una entrada; rechazar, aprobar y
  desestimar, ninguna; dejar de dar por verificada una dirección deja una;
  verificarla o repetirlo, ninguna; volver a olvidar no deja dos. Suma `aviso` y
  `direccion` a los tipos que espera `volver-a-olvidar.test.ts` (los pendientes, el
  orden por partes y la lista entera, que pasa a nueve) sin quitar ninguna
  comprobación. Necesita: T110, T117, T118. Cumple: RF-TAL-14, RF-TAL-16.
  Hecho cuando: `accesos-retirados.test.ts` y `volver-a-olvidar.test.ts` pasan
  enteras y las carreras de retirar siguen en verde. (hecha por FA, 2026-12-29)
- [x] T120 Los papeles: el inventario de datos personales dice que la huella es
  también de un negocio, que puede ser una persona natural, que quien vio el aviso
  la puede calcular y que al olvidar a la persona queda, y que la de una dirección
  es la misma que la de su local en `control.olvido`; BD-16 en
  `../../../bases/02-base-de-datos.md`; y las tablas de `../../../modulos/empleo.md`.
  Necesita: T119. Cumple: RF-TAL-16, RNF-PRI-06.
  Hecho cuando: `pnpm verificar` pasa, con el sello y la foto rehechos. (hecha por FA, 2026-12-29)
