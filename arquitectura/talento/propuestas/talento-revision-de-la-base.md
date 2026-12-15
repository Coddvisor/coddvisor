# La base de Talento, revisada contra sus requerimientos (9-dic-2026)

Esta revisión responde una pregunta de la fundadora: si la base de Talento
cumple lo que piden sus requerimientos y lo que se va a construir. La hizo una
sesión de trabajo el 9-dic-2026, antes de escribir el código de R8, y nadie
cambió todavía ninguna tabla por ella.

## Qué se revisó y cómo

- **Las 22 migraciones de `paquetes/base/migraciones/`**, unas 13 000 líneas
  con 173 funciones. 38 funciones se redefinen en migraciones posteriores,
  algunas hasta cinco veces, y siempre vale la última.
- **Tres revisiones a la vez**, cada una sin ver las conclusiones de las
  otras:
  1. las reglas de la base (`../../bases/02-base-de-datos.md`), con las
     migraciones aplicadas a una base de prueba de PostgreSQL 17 y
     consultando el catálogo;
  2. cada requerimiento de `../RF-TAL.md` frente a sus tablas, sus funciones
     y sus pruebas;
  3. el plan de R8 frente a la última versión de cada función.
- **Cada hallazgo que se cuenta aquí se comprobó en el código**, con su
  archivo y su línea. Lo que no se pudo comprobar quedó afuera o va marcado
  como dudoso.

## El veredicto

La base protege bien lo que se escribió hasta el 7-dic. Hay tres cosas que
importan más que el resto:

- **El plan de R8 abría dos caminos para que el celular de quien postuló
  llegara a un negocio que no debía recibirlo.** Ya está corregido en el plan,
  antes de escribir el código.
- **Las pruebas corren la base distinto de como correrá en la base real.**
  Una consulta que olvida su filtro pasa la prueba y en la base real muestra
  filas ajenas. Es el hallazgo más grave fuera de R8.
- **Ninguna migración llegó todavía a una base real.** La primera será la base
  de Talento, en R9 (hasta el 10-dic-2026, la del entorno de prueba): su
  solicitud 4 la migra, y guarda datos de personas reales
  (`../rondas/r9-entorno-de-prueba/`). Lo que se arregla antes cuesta una
  migración nueva. Después, una reparación con esos datos adentro.

## Lo que está bien y no se toca

- Toda tabla y toda columna tiene comentario. Toda columna con datos de una
  persona lleva su marca y no guarda estadísticas.
- Toda clave foránea es `on delete restrict`, y toda función definer fija su
  `search_path` y tiene una sola firma.
- Las nueve tablas de la clase persona tienen exactamente la política que les
  pone `preparar_tabla`.
- Las trece puertas que abren la puerta firmada la cierran en todo camino de
  salida.
- Olvidar a una persona tiene un solo núcleo, que usan la persona y el
  trabajo, con su candado y sin esperar a nadie.
- Los libros (`aviso_version`, `publicacion_usada`, `verificacion_negocio`,
  `olvido`, `lectura_del_equipo`) no se editan, no se borran y no se vacían,
  tampoco como dueño de la base.
- Las pruebas de salida de la ola 5 leen el catálogo: una tabla o una puerta
  nueva entra sola en ellas.

## Lo que corrigió el plan de R8

Va en la misma solicitud que el plan (la #309), en la sección «Cambios del
9-dic-2026» del plan. Lo más grave:

- **Un aviso pausado por el RUC, si el negocio lo cerraba, volvía a entregar
  el celular.** El plan dejaba proponer entrevistas en un aviso cerrado, y
  cerrar uno pausado lo deja cerrado. Además, el trabajo que revisa el RUC
  solo mira avisos a la vista, así que nunca lo volvía a revisar.
- **Un aviso retirado por el equipo, con solo guardarlo, volvía a entregar el
  celular.** Guardar deja en borrador un aviso retirado, y el plan dejaba
  proponer en un borrador. Pasaba también con un aviso retirado por posible
  trata.

Las dos se arreglan con una sola regla, `empleo.el_proceso_sigue`, que mira el
RUC y el retiro por el equipo, no solo la situación del aviso. La situación
pierde su historia: por eso no alcanzaba.

La fundadora decidió cuatro puntos, que están en `talento.md`. Además se
corrigieron, sin cambiar ninguna decisión:

- el cierre guarda la huella y la respuesta de su número de operación;
- las cuatro funciones nuevas abren la puerta firmada;
- tres reglas de candados que faltaban;
- la entrevista recuerda su local;
- lo público ya no guarda la cuenta de quien publica;
- cuatro lecturas que miraban la situación guardada;
- la lista de avisos parecidos tiene un tope de días, para no recorrer toda la
  historia.

## Lo que la base tiene que arreglar antes de la primera base real

Ordenado por consecuencia. Ninguno es de R8. Se propone juntarlos en una
ronda de cimientos que se una antes de la solicitud 4 de R9, la que migra la
base de Talento (decisión 3, abajo). Las solicitudes 1 a 3 de R9
no migran ninguna base real y pueden seguir.

### 1. Las puertas se saltan la seguridad por fila en la base real

- **Qué pasa.** Las 66 funciones definer de `empleo` e `identidad`
  pertenecen a quien aplica las migraciones. En la base real es el rol
  `postgres` de Supabase, que se salta la seguridad por fila. En las pruebas,
  `pruebas/apoyo.ts` crea ese rol sin poder saltarla.
- **Por qué importa.** Dentro de una puerta, en la base real, la única
  barrera es el `where` de cada consulta, y las pruebas no lo pueden ver
  porque ahí la política sigue filtrando. Si un cambio futuro de
  `mis_postulaciones` pierde `cuenta_id = la cuenta`, la prueba pasa y en la
  base real la persona ve las postulaciones de todos. Lo pide BD-14 («una
  función que corre con los permisos de su dueño pertenece a un rol que no
  puede saltarse la seguridad por fila»), y `../../modulos/empleo.md` lo
  promete.
- **La corrección.**
  - Un rol propio para las puertas, sin entrada y sin poder saltar la
    seguridad por fila, dueño de cada función definer, con sus permisos
    tabla por tabla.
  - Una regla nueva en el verificador.
  - Pruebas con un migrador que sí se la salta, como el de la base real.
- **Alcance.** Toca los dos productos, porque `identidad` es de los dos. R9
  pasa las carreras a la imagen de Supabase, pero su migrador de prueba
  sigue creándose sin poder saltar la seguridad por fila
  (`aplicaciones/servidor/pruebas/carreras/supabase.ts`): no lo arregla.

### 2. La base acepta avisos imposibles

`empleo.aviso` acepta:

- un aviso rechazado sin motivo;
- uno publicado o pausado sin fecha de publicación ni de vencimiento.

Lo cuidan las puertas, pero no la tabla. **La corrección:** dos reglas en la
tabla. Los pasos de la postulación ya entran en R8 (decisión 12 del plan).

### 3. Un reporte se nota en el aviso

- **Qué pasa.** Tres tablas de control apuntan con clave foránea a tablas que
  lee la aplicación:
  - `control.reporte_de_aviso` y `control.reportes_del_dia` apuntan a
    `empleo.aviso`, a `empleo.aviso_publicado` y al catálogo de motivos;
  - `control.revision_del_equipo` apunta a `empleo.aviso`.
- **Por qué importa.** Al escribir, la clave traba la fila a la que apunta, y
  Postgres anota en ella qué transacción la trabó. Se comprobó: después de un
  reporte, la fila del aviso, la de su cara pública y la del motivo «posible
  trata» quedan con el mismo número. Quien lee esas filas sabe que hubo un
  reporte, cuándo y por qué motivo. Si el negocio rechazó a alguien un minuto
  antes, sabe quién fue. BD-03 lo prohíbe por esa razón.
- **La corrección.** Quitar esas claves en una migración que lo declare
  (`-- contraer:`). La puerta que escribe ya comprueba lo mismo. Y una regla
  en el verificador.

### 4. Lo vencido sigue «visible» y las consultas lo arrastran

- **Qué pasa.** Un aviso vencido sigue `visible` en la tabla, porque el
  vencimiento se lee con la hora y no lo escribe ningún trabajo. Eso está
  bien. Pero el índice del listado público incluye todo lo visible, y el
  filtro de la hora se aplica después.
- **Los números.** 100 000 negocios con un aviso al mes son unos 3,6 millones
  de avisos en tres años, más del 95 % vencidos.
  - La última página del listado, o cualquier filtro poco común, los recorre
    todos.
  - El trabajo que anonimiza (RF-TAL-20) también los prueba a todos en cada
    lote.
- **La corrección.**
  - Acotar el listado a lo publicado dentro de los días de publicación más
    largos de la política. Avisos parecidos ya lo trae en R8.
  - Darle al trabajo un índice parcial sobre lo que todavía no vació.

### 5. Los tramos del plan se pueden cruzar

`configuracion.plan_del_negocio` solo impide dos tramos abiertos a la vez. Un
tramo de enero y otro del 15 de enero al 15 de febrero pueden convivir, y
`derecho_del_negocio` elige uno sin avisar. Lo cobrado dejaría de coincidir
con lo que la base deja publicar.

**La corrección:** una restricción de exclusión por negocio y vigencia, como
pide la skill `base-de-datos`, paso 10. Toca los dos productos.

### 6. Menores

- `empleo.mensaje.cuenta_id` es la única clave foránea de la clase persona sin
  índice. Además, la prueba de índices no revisa esa clase.
- `control.reporte_de_aviso.cuenta_id` une a una persona con un reporte y no
  lleva la marca de dato personal.
- Nombres que no siguen BD-08:
  - sí o no sin su prefijo: `pide_experiencia`, `cumple_la_edad`,
    `silenciada`, `ruc_activo_y_habido`, `persona_natural` y `gasta_cupo`;
  - fechas sin `fecha_`: `mes` y `dia`;
  - `entrevista.cancelada_por`, que es texto, cuando `_por` es una cuenta.

  Cambiarlos hoy es mecánico. Con datos, cada cambio de nombre pide dos
  migraciones.
- `control.postulacion_vista` solo crece: unos 550 millones de filas en tres
  años, con cinco lecturas al día por negocio. `preparar_tabla` todavía no
  acepta tablas particionadas (CV032), así que hay que planear esa tabla
  antes de que pese.
- Una persona olvidada queda escrita de dos maneras:
  - su postulación sigue con `estado` activo;
  - sus entrevistas y mensajes pasan a `eliminado`.

  Una de las dos está mal. Hay que elegir una.

## Requerimientos y base: lo que no está atado

### Lo que RF-TAL ya pide y la base todavía no hace

Los cambios del 8-dic a RF-TAL-05, 08, 12 y 15 los cumple R8. Hasta que su
código se una, la base hace lo contrario:

| Requerimiento | Lo que pide | Lo que hace la base |
|---|---|---|
| RF-TAL-05 | Corregir dentro del plazo no gasta una publicación | Gasta siempre |
| RF-TAL-08 | Volver a postular a un aviso que terminó sin respuesta | El índice único lo impide |
| RF-TAL-12 | Una salida después de Me interesa | No la hay |
| RF-TAL-15 | El cupo se libera cuando el aviso termina | Solo se libera a los 10 días |

Es lo esperado: el requerimiento se escribe antes que el código.

### Lo que la base hace y RF-TAL no escribe

El principio 1 de Talento pide que cada regla tenga su requerimiento y su
prueba. La base hace cumplir reglas que se decidieron el 7-dic en las
propuestas, pero que RF-TAL-11, 13 y 14 no escriben como casos:

- la modalidad de la entrevista, en el local o por llamada;
- el celular se ve hasta 24 horas después de la entrevista, una política con
  su valor de fábrica, aunque RF-TAL-11 dice «De fábrica: nada»;
- el registro de cada vez que el negocio ve un celular;
- el tope de mensajes por día;
- silenciar y bloquear;
- tres cancelaciones de entrevistas aceptadas llevan al negocio a la cola del
  equipo.

Hoy las pruebas existen, pero el caso que comprueban no está escrito. Quien
lea solo RF-TAL no sabe que esas reglas existen. **La corrección:** escribir
esos casos en RF-TAL, en la ronda de cimientos.

### Sin prueba

- RF-TAL-21, nada automático ordena, filtra ni esconde a quien postula.
- RF-TAL-22, a quien busca trabajo no se le cobra.
- RF-TAL-23, que tendrá las suyas con R8.

`pnpm verificar` lo dice: «20 de 23 con prueba». La guía del ensayo de salida
(`talento-ensayo-de-salida.md`) todavía dice «22 de 22».

### Nombres y medidas que contradicen al requerimiento

- **La cola del equipo usa sus palabras al revés.**
  - En un caso de reporte, «desestimar» se guarda como `aprobada` y
    «retirar el aviso» como `rechazada`.
  - `retirada` quiere decir que el negocio cerró su aviso.

  Quien escriba un reporte de «avisos retirados» contará los que cerró el
  negocio.
- **«Al día» se mide de dos formas.** El tope de reportes por cuenta cuenta
  las últimas 24 horas, y el tope por aviso, el día UTC, que en el Perú
  empieza a las 7 de la noche. RF-TAL-17 dice «al día» para los dos.
- **Los motivos para retirar no cubren dos reportes.** Al retirar un aviso,
  el equipo elige entre cuatro motivos, y ninguno es «posible trata» ni «pide
  datos que no debe pedir», dos de los seis motivos de reporte. RF-TAL-17 no
  dice que tengan que coincidir, pero hoy el caso más grave se retira con el
  nombre de otro.
- **RF-TAL-06 dice que el equipo ve las postulaciones de un aviso reportado.**
  No hay ninguna puerta para eso: hoy no las ve nunca. Es más estricto que el
  requerimiento. Llegará cuando el equipo las necesite.

## La reestructura

Hay tres caminos:

| | Ganas | Pagas |
|---|---|---|
| **A. Seguir como hasta hoy**: cada arreglo entra con la ronda que lo toque | Nada cambia en el proceso | Los arreglos 1 a 5 llegan cuando alguna ronda pase cerca, quizá después de abrir. La versión vigente de cada función sigue sin leerse en un solo lugar |
| **B. Una ronda de cimientos antes de la solicitud 4 de R9, más una foto del esquema** (recomendada) | Los arreglos cuestan una migración hoy, no una reparación con datos. Cada función se lee en su versión vigente, y cada solicitud muestra qué cambió de verdad | Una ronda de unas diez tareas antes de abrir, y un script con su prueba |
| **C. Juntar las 22 migraciones en una sola**, ya que ninguna llegó a una base real | El esquema más limpio de leer | Rompe «una migración unida no se edita» (BD-15) y su candado, pierde el porqué de cada cambio y pide cambiar una regla. La foto da casi lo mismo sin romper nada |

La foto del esquema sería un archivo generado en `paquetes/base/`:

- **Qué guarda.** Cada tabla con sus reglas y cada función en su versión
  vigente, leído del catálogo de la base después de migrar.
- **Cómo se mantiene.** Una prueba lo compara con lo que dejan las
  migraciones y falla si alguien lo edita a mano o se olvida de
  regenerarlo.
- **Qué cuesta.** No suma ninguna dependencia: lo lee del catálogo con
  consultas.
- **Para qué sirve.** Hoy, para saber qué hace `publicar_aviso`, hay que
  encontrar la última de sus cinco versiones. Esta misma revisión tuvo que
  hacerlo para cada función.

- **Se decide:** B, la ronda de cimientos antes de la solicitud 4 de R9, con
  la foto del esquema.
- **Se descarta:** C, juntar las migraciones, porque rompe la regla que
  protege lo ya unido, y la foto da la misma lectura sin tocar la historia.
- **Se rompe si:** la solicitud 4 de R9 migra la base de Talento antes de esa
  ronda. Desde ese día, los arreglos 1 y 3 piden reparar una base con datos
  de personas, y el 1 deja a las pruebas sin ver una fuga.

**Una coincidencia que cuidar.** R8 suma negocios al trabajo que revisa el
RUC (su tarea T22), y R9 mueve ese trabajo a la cola nueva y al padrón. La
que se una segunda parte de lo que dejó la otra.

## Lo que decide la fundadora

Cada punto trae una recomendación. Si no hay respuesta, nada de esto se toca
hasta la ronda de cimientos, y R8 sigue como está.

1. **¿Un RUC, un negocio?** Hoy el mismo RUC puede abrir varios negocios. Así
   se multiplican las publicaciones del plan (RF-TAL-05), y un negocio con un
   aviso retirado puede empezar de cero con otro. **Recomendación: sí**, un
   solo negocio activo por RUC y país. Quien llegue con un RUC ya usado lee
   que pida a su dueño que lo invite (RF-TAL-18). Toca los dos productos.
   **Decidido el 9-dic-2026 por la fundadora: sí** (R10, `talento.md`).
2. **¿Qué lee el negocio cuando el equipo retira su aviso por posible trata?**
   **Recomendación:** sumar «pide datos que no debe pedir» a los motivos del
   equipo, porque el negocio puede corregirlo. Para posible trata, no decirle
   el motivo a quien podría ser el tratante: un motivo neutro, y lo demás
   fuera del sistema. Es una pregunta para la lista del abogado.
3. **¿La ronda de cimientos va antes de la solicitud 4 de R9?**
   **Recomendación: sí**, con los arreglos 1 a 6, la foto del esquema, los
   nombres de la cola y los casos que faltan en RF-TAL. R8 y las solicitudes
   1 a 3 de R9 no esperan.
   **Decidido el 9-dic-2026 por la fundadora: sí** (`talento.md`, «los
   cimientos antes de migrar»).
4. **¿El «día» de los reportes es el del calendario del país?**
   **Recomendación: sí**, para los dos topes, como ya cuentan las lecturas.
   **Decidido el 9-dic-2026 por la fundadora: sí** (R10, `talento.md`).
