# R8 Cerrar un aviso le responde a quien esperaba: el plan

Autor: FE
Fecha: 2026-12-08
Aprobó: FE, 2026-12-08

(Cambio del 20-dic-2026, sin aprobar todavía: falta la aprobación de la
fundadora. La línea «Aprobó» de arriba es de la versión del 8-dic-2026. Lo
cambiado es la decisión 13, al final de «Cambios del 20-dic-2026».)

(Cambio del 23-dic-2026: la decisión 7, el lugar. FA decidió guardar cuál
local; cómo quedó escrito se aprueba al unir su solicitud. Está en «Cambios
del 23-dic-2026».)

La especificación está en `especificacion.md`, junto a este archivo. El
recorrido del código lo hizo el subagente `arquitecto` el 8-dic-2026, y sus
cuatro hallazgos de más peso se comprobaron a mano:

- **talento.coddvisor.com publica el prototipo** (`prototipos/talento/`), no
  la web del monorepo. `.github/workflows/desplegar-talento.yml` empaqueta
  esa carpeta; `aplicaciones/talento` y `aplicaciones/servidor` solo se
  prueban. Lo que la persona ve en el sitio cambia con el prototipo.
- **Las migraciones de `paquetes/base` no llegaron a ninguna base real.**
  `migraciones.yml` solo aplica las de `sistema/`. No hay filas viejas que
  arreglar a mano.
- **Me interesa no tenía salida para el negocio**: desde `me_interesa`, el
  catálogo `empleo.transicion` solo deja que la persona se retire.
- **Guardar un aviso borra sus opciones y las crea con ids nuevos**
  (`empleo.guardar_aviso`). Después de corregir, nada dice cuál era «la
  opción que eligió».

El 9-dic-2026, antes de escribir código, se revisó la base entera contra los
requerimientos y contra este plan
(`../../propuestas/talento-revision-de-la-base.md`). Esa revisión encontró dos
caminos por los que el plan aprobado entregaba el celular a un negocio que no
debía recibirlo, y la fundadora decidió cuatro puntos. El plan ya los trae, y
la sección «Cambios del 9-dic-2026», al final, dice qué cambió y por qué.

Ese mismo día se aprobó R10 (`../r10-cimientos-de-la-base/`), que arregla la
base antes de la primera base real. R10 reemplaza funciones que R8 también
reemplaza y les cambia el nombre a columnas que R8 usa. La decisión 14 dice
cómo R8 parte de lo que deja R10.

## Lo que se construye

Todo vive en el módulo `empleo`. No se suma ninguna dependencia entre
módulos, y la tabla de `../../../bases/05-modulos.md` no cambia.

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Dos situaciones nuevas de la postulación, `aviso_cerrado` y `aviso_vencido`, con sus transiciones de `quien = 'aviso'` (la regla `transicion_quien_valido` suma `aviso`), la salida de la persona y una sola regla de lectura, `empleo.postulacion_a_la_vista`. La tabla rechaza todo cambio de situación que el catálogo no permite (decisión 12) | migración nueva en `paquetes/base/migraciones/`, después de la última de R10 (decisión 14) | RF-TAL-23, RF-TAL-12 |
| B | El cupo cuenta solo lo que se lee como enviado; `se_libera_en` toma el fin del aviso | `empleo.cupo_ocupado` | RF-TAL-23 |
| C | La salida de Me interesa: `me_interesa → para_la_proxima` y `me_interesa → esta_vez_no` para el negocio, con su motivo; cancela la entrevista vigente en la misma operación, con el mismo núcleo que cancelarla: una aceptada que todavía no ocurre cuenta como cancelación del negocio (decisión 6) | `empleo.transicion`, `empleo.responder` | RF-TAL-12, RF-TAL-14 |
| D | El negocio no le responde a lo que ya se lee cerrado (error nuevo CV094, «La postulación ya terminó»), y ninguna lectura del negocio ofrece toques sobre eso | `empleo.responder`, `empleo.leer_postulaciones`, `empleo.postulaciones_del_aviso`, `empleo.seguimiento_de_postulacion` | RF-TAL-23 |
| E | Retirar con lo que vio la persona (`p_desde`). Lo que ya se lee cerrado conserva su situación: retirarlo vacía la copia y el celular y lo quita de su lista (`quitada_en`), y puede volver a postular (decisión 5) | `empleo.retirar_postulacion` y su ruta, columna `empleo.postulacion.quitada_en` | RF-TAL-23, RF-TAL-08 |
| F | La política `talento.dias_para_corregir` (10, todo país, con fecha) y la columna `aviso_publicado.corregir_hasta` con sus reglas | `empleo.politica`, `empleo.aviso_publicado` | RF-TAL-23 |
| G | La vista previa y el cierre con motivo: `empleo.vista_del_cierre` y `empleo.cerrar_aviso(op_id, aviso, motivo, desde)`, que también termina un aviso que se corrige. El `op_id` guarda su huella y su respuesta (decisión 8) | base, y `GET /api/talento/avisos/{id}/cierre`, `POST /api/talento/avisos/{id}/cerrar` en `modulos/empleo/servidor/rutas.ts` | RF-TAL-23 |
| H | Me interesa sigue con el aviso cerrado o vencido: proponer y aceptar una entrevista, entregar el celular y conversar. Lo decide una sola regla, `empleo.el_proceso_sigue`, que mira el RUC y el retiro por el equipo, no solo la situación del aviso (decisión 6). El trabajo que revisa el RUC suma los negocios con Me interesa o una entrevista vigente en avisos que ya no se ven | `empleo.el_proceso_sigue`, `empleo.proponer_entrevista`, `empleo.aceptar_entrevista`, `empleo.contacto_de_postulacion`, `empleo.trabajo_negocios_por_revisar` | RF-TAL-23, RF-TAL-04, RF-TAL-11 |
| I | `postular` traba solo la fila del aviso público para leerlo (`for share of`), y el índice único deja volver a postular a quien recibió el cierre sin respuesta | `empleo.postular`, índice `postulacion_una_por_aviso` | RF-TAL-08, RF-TAL-23 |
| J | Volver a publicar dentro del plazo no gasta y conserva sus fechas; fuera de él, es una renovación que fija lo que se leía cerrado. Lo público se escribe sin la cuenta de quien publica, y `publicar_aviso` guarda la huella de su `op_id` | `empleo.publicar_aviso`, `empleo.exponer_aviso_hasta`, `empleo.fijar_lo_que_se_leia` | RF-TAL-05, RF-TAL-23, RF-TAL-04 |
| K | Lo aceptado frente a lo de ahora: cada opción conserva su id al corregir, y la versión guarda también cuál local (el oficio ya va), nunca su distrito. `guardar_aviso` toma el candado del negocio antes que el aviso y guarda la huella de su `op_id` (decisiones 7 y 9) | `empleo.guardar_aviso`, `empleo.publicar_aviso`, `empleo.aviso_version`, `empleo.lo_que_cambio`, `empleo.mi_postulacion` | RF-TAL-23, RNF-PRI-01 |
| L | Cuántas siguen esperando, por aviso, para Mis avisos | `empleo.quienes_esperan` | RF-TAL-12, RF-TAL-23 |
| M | Las lecturas de la persona en Mis postulaciones y avisos parecidos (mismo oficio, mismo país). Si ocupa cupo se calcula con `postulacion_a_la_vista`, y lo quitado de su lista no se muestra | `empleo.mis_postulaciones`, `empleo.mi_postulacion`, `GET /api/talento/publico/avisos?oficio=` | RF-TAL-23 |
| N | Los contratos y la web: cerrar con motivo y confirmación, Mis avisos, Mis postulaciones, la lista del negocio y los textos | `modulos/empleo/contratos/`, `aplicaciones/talento/src/rutas/` (`editar-aviso.tsx`, `avisos.tsx`, `mis-postulaciones.tsx`), `aplicaciones/talento/src/postulaciones.ts`, `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-23, RF-TAL-12 |
| O | La maqueta y el prototipo, que es lo que publica talento.coddvisor.com | `prototipos/talento-rediseno/` (`negocio.js`, `persona.js`), `prototipos/talento/` (`app.js`, `almacen.js`, `datos.js`) | RF-TAL-23, RF-TAL-12, RF-TAL-05, RF-TAL-08 |
| P | La entrevista recuerda su local: lo guarda al proponerse, y la dirección que recibe la persona sale de ahí, no del local que el aviso tenga ahora | `empleo.entrevista`, `empleo.proponer_entrevista`, `empleo.mi_entrevista` | RF-TAL-11, RF-TAL-23 |

Al teléfono no baja nada: los streams de empleo siguen vacíos. El negocio no
personaliza nada de esta ronda: el plazo para corregir es una política de
Coddvisor, con fecha y por país, y los dos motivos son una lista cerrada del
contrato, porque deciden a quién se avisa.

## Decisiones

**1. «El aviso se cerró» es una situación guardada, más una regla de
lectura.**

- Se decidió: dos situaciones, `aviso_cerrado` y `aviso_vencido`. La base las
  escribe en dos momentos: al cerrar porque terminó (a las que siguen
  enviadas), y cuando el aviso vuelve a mostrarse con un plazo nuevo (a las
  que ya se leían terminadas). El vencimiento y el plazo vencido para corregir
  no escriben nada: los lee `postulacion_a_la_vista` con la hora, sin ningún
  trabajo programado. «Se está corrigiendo» es del aviso, no de la
  postulación, que sigue `enviada`.
- Se descartó: una sola situación con el texto sacado del último evento. Al
  volver a publicar, «terminó su plazo» pasaría a decir «el negocio cerró»,
  que es falso, y la lista tendría que leer los eventos. Se descartó también
  escribir el vencimiento con un trabajo: si el trabajo se cae, la persona
  lee «Esperando respuesta» de un aviso muerto.
- Se rompe si: una puerta nueva vuelve a mostrar un aviso sin pasar por
  `exponer_aviso_hasta`. Lo cerrado «reviviría». La prueba de estados
  imposibles lo vigila.

**2. El motivo no se guarda: se guarda el plazo.**

- Se decidió: solo `aviso_publicado.corregir_hasta`, que vale
  `least(now() + días de la política, vence_en)` cuando se cierra para
  corregir, y queda vacío en cualquier otro caso. Vive en la cara pública
  porque la persona la lee sin abrir el negocio, y porque un aviso que se
  corrige pasa a `borrador` del lado del negocio mientras su cara pública
  sigue `cerrado`. Reglas: `corregir_hasta` solo con la cara pública
  cerrada, nunca después de `vence_en` y siempre después de `publicado_en`.
- Se descartó: columnas en `empleo.aviso`. La persona no puede leer esa
  tabla: haría falta una copia en lo público, y serían dos verdades que
  limpiar al guardar y al publicar.
- Se rompe si: alguna ruta pública devuelve la fila pública entera. Hoy las
  rutas nombran sus columnas, y una prueba revisa que `corregir_hasta` no
  salga.

**3. El cupo mira el fin del aviso, al leer.**

- Se decidió: `cupo_ocupado` cuenta las postulaciones enviadas, no vencidas
  y cuya lectura es `enviada`; `se_libera_en` es el menor de
  `least(p.vence_en, a.vence_en, a.corregir_hasta)`. El índice
  `postulacion_cupo (cuenta_id, situacion, vence_en)` no cambia.
- Los números: 10 000 negocios por 5 avisos al mes por 20 postulaciones son
  un millón de postulaciones al mes y unos 36 millones en tres años. Por
  persona, el índice recorre como mucho unas 24 filas (las del cupo, más las
  de avisos que terminaron y no cumplen sus 10 días), cada una con una
  lectura por clave del aviso público: menos de un milisegundo, tenga la
  tabla 36 millones o 360.
- Se descartó: copiar el fin del aviso a cada postulación para meterlo al
  índice. Obligaría a escribirlas al vencer, y eso es un trabajo programado.
- Se rompe si: una persona junta miles de postulaciones enviadas y vigentes.
  El cupo lo impide.

**4. Corregir no escribe en el libro de publicaciones.**

- Se decidió: volver a publicar dentro del plazo para corregir no anexa
  ninguna fila a `publicacion_usada`; queda anotado como una versión nueva en
  `aviso_version`, con quién y cuándo. Conserva `vence_en` y también
  `publicado_en`: si no, la corrección subiría el aviso al primer lugar de la
  lista pública sin pagar. El camino gratis vale solo si el aviso se mostraría
  sin pasar por la cola del equipo. Si `vence_en` ya pasó, el plazo ya estaba
  cerrado por su tope y publicar es una renovación que gasta.
- Se descartó: una fila de tipo `correccion` que no cuenta. Todo lector
  futuro del libro, empezando por la facturación, tendría que acordarse de
  excluirla, y un filtro olvidado cobraría una corrección.
- Se rompe si: el equipo llega a aprobar un aviso con el plazo abierto. Hoy no
  pasa: el aviso corregido de un negocio ya aprobado se muestra directo. La
  prueba lo deja escrito.

**5. Volver a postular con un índice único parcial.**

- Se decidió: `postulacion_una_por_aviso` se vuelve a crear con
  `situacion not in ('aviso_cerrado', 'aviso_vencido')`, y la revisión de
  CV060 en `postular` dice lo mismo. Me interesa, Para la próxima, Esta vez
  no y lo retirado siguen bloqueando (R3, decisión 3). Fijar lo que se leía
  ocurre en la misma transacción que vuelve visible el aviso: cuando
  `postular` lo ve visible, lo anterior ya está escrito.
- Retirar lo que ya se lee cerrado no lo vuelve `retirada` (FE, 9-dic-2026).
  Cómo terminó el proceso y si la persona lo guarda en su lista son dos
  hechos distintos. Retirar vacía la copia y el celular, anota
  `quitada_en` y conserva `aviso_cerrado` o `aviso_vencido`; Mis
  postulaciones no muestra lo quitado. La regla de la tabla:
  con `quitada_en`, la copia y el celular están vacíos. Lo que se lee
  cerrado por la hora (todavía `enviada`) se escribe primero como
  `aviso_vencido` o `aviso_cerrado` y después se quita, en la misma
  operación.
- Se descartó: un número de «vuelta» en la clave. Pide numerar las
  publicaciones y cambiar todas las lecturas. Se descartó también que
  retirar lo cerrado fuera `retirada`: Ana perdería volver a postular
  (RF-TAL-08) solo por limpiar su lista.
- Se rompe si: el aviso se muestra sin `exponer_aviso_hasta`, igual que en
  la decisión 1, o una lectura de la persona olvida filtrar `quitada_en`.

**6. Me interesa sigue, y tiene salida.**

- Se decidió: una sola regla, `empleo.el_proceso_sigue(negocio, aviso)`,
  decide si el negocio puede proponer, si la persona puede aceptar y si sale
  el celular. Pide tres cosas: que la última revisión del RUC diga activo y
  habido, que el aviso no esté retirado por el equipo (la misma cuenta que
  hoy hace `publicar_aviso`: retiros contra vueltas aprobadas) y que no esté
  en revisión. La usan `proponer_entrevista`, `aceptar_entrevista` y
  `contacto_de_postulacion`. El trabajo que revisa el RUC suma los negocios
  con Me interesa o con una entrevista vigente en avisos que ya no se ven:
  si no, el RUC de un aviso cerrado no se volvería a revisar. La
  conversación no tenía bloqueo y sigue igual.
- El catálogo suma `me_interesa → para_la_proxima` y
  `me_interesa → esta_vez_no` para el negocio. Responder así cancela la
  entrevista vigente con el mismo núcleo que cancelarla, y con ella deja de
  entregarse el celular (RF-TAL-11). Una entrevista aceptada que todavía no
  ocurre cuenta como cancelación del negocio, y con las de la política lleva
  al negocio a la cola del equipo (RF-TAL-14; FE, 9-dic-2026). Una aceptada
  cuya hora ya pasó queda `realizada`, no cancelada, como hoy.
- Se descartó: mirar solo la situación del aviso, como decía este plan el
  8-dic. La situación pierde su historia: cerrar un aviso pausado por el RUC
  lo deja `cerrado`, y guardar uno retirado por el equipo lo deja en
  `borrador`. Con esa regla, el negocio de un aviso retirado por posible
  trata recibía el celular con solo guardarlo. Se descartó también dejar Me
  interesa sin salida y mostrar igual «siguen esperando»: sería un número
  que el negocio nunca puede bajar.
- Se rompe si: una puerta futura entrega el celular sin
  `el_proceso_sigue` (la dirección de una cita ya aceptada sí la conserva la
  persona: es del negocio, no suya; precisado el 22-dic-2026), o cierra la cara pública sin cancelar las entrevistas,
  como hoy hace bien el retiro por el equipo.

**7. Lo aceptado se compara por versión y por el id de la opción.**

- Se decidió: lo aceptado es la versión que la persona aceptó
  (`numero_de_version_del_aviso` en `aviso_version`, que es un libro); lo de
  ahora, la última versión. Se comparan el puesto, las tareas, el lugar y su
  opción. Cada opción conserva su id al corregir (FE, 9-dic-2026): el editor
  manda el id de cada opción que se queda, `guardar_aviso` la actualiza por
  ese id, marca `eliminado` las que faltan y crea las nuevas. Una opción que
  vuelve de `eliminado` vuelve con su id, como ya hace `exponer_aviso`. El
  índice único del orden se cuida como hoy: primero se apartan todas y
  después se escriben en su orden. El oficio ya iba en la versión. El sueldo
  se compara como importe con su moneda, nunca como texto. Si su opción ya no
  está, se le dice.
- El lugar (cambiado el 23-dic-2026, lo decidió FA): la versión guarda el id
  del local, `establecimientoId`, y nunca su distrito. `lo_que_cambio` lee del
  local lo mismo que muestra lo público, el distrito o, si no hay, su código,
  como ya hace `empleo.lugar_de_la_entrevista`. Lo lee también de un local que
  el negocio ya quitó.
  - Se anuncia solo si el aviso pasó a otro local **y** es otro distrito: el
    distrito es lo único del lugar que lee quien postula. Es otro si el país es
    otro. En el mismo país, si los dos locales tienen código, se comparan los
    códigos; si no, los nombres, sin mirar mayúsculas, tildes ni espacios de
    más. Si solo uno tiene código y está en la lista (también retirado), el
    nombre escrito en el otro vale como igual si es su `nombre` o su
    `nombre_a_la_vista`: «Miraflores» y «Miraflores, Lima» son el mismo. Nunca
    se anuncia si los dos se leen igual.
  - Límite aceptado: un distrito escrito sin provincia ni código se toma como
    el del otro local si el nombre coincide, aunque haya otro igual en otra
    provincia. Y dos escritos a mano, uno con provincia y otro sin ella, se
    anuncian. Se acaba cuando el código sea obligatorio (R20, T20).
  - No se anuncia si una de las dos versiones no guarda el local (las de antes
    de la solicitud 4) ni si uno de los dos quedó sin distrito y sin código,
    que solo pasa al olvidar a una persona.
  - Los dos distritos van en la respuesta solo si «distrito» está entre los
    cambios; si no, van vacíos, aunque haya cambiado otra cosa. El id del local
    no sale nunca.
- Se descartó: un `linaje_id` aparte, como decía este plan el 8-dic. Eran
  dos números para lo mismo, dos columnas, un índice y una tarea, y dos
  verdades que mantener iguales. Se descartó también emparejar las opciones
  por su orden: si el negocio borra la primera, quien eligió la primera
  vería el sueldo de otra, una mentira sobre el sueldo. Y copiar la opción a
  la postulación, que duplica un importe fuera del libro del negocio.
- Se descartó también guardar el distrito en la versión, como decía este plan
  hasta el 23-dic-2026. Es un dato personal
  (`nucleo.establecimiento.distrito`: el local de una microempresa suele ser
  la casa de la persona), y BD-10 y RNF-PRI-01 no dejan poner en un libro nuevo
  un dato que se pueda tener que olvidar. Vaciarlo borraría además la versión
  entera, porque va dentro de `contenido`.
- Se rompe si: el editor no manda el id de una opción que se queda. La
  persona leería «su opción ya no está» sin que sea cierto. La prueba de la
  web lo cubre.
- Se rompe también si: el negocio corrige el distrito de un local después de
  que alguien postuló. Lo leído del local ya no es lo que esa persona leyó: si
  aceptó Comas, el aviso pasó a Ate y Comas se corrigió a Surco, leería que
  aceptó Surco. Hoy no puede pasar, porque ninguna puerta corrige un local. La
  abre R20 en su T9, y ninguna ruta la usa antes de su T13, que trae el
  arreglo: el lado «aceptado» sale del distrito de antes, que guarda la
  postulación de quien aceptó ese local.
- Límite aceptado: pasar a otro local del mismo distrito no se anuncia. Quien
  está en Me interesa con una entrevista ya leyó el nombre de su local y, si la
  aceptó, la dirección. Su cita sigue en ese local (decisión 13), pero nada le
  dice que el puesto ahora es en otro.

**8. Una sola consulta cuenta para la confirmación y para el cierre.**

- Se decidió: el mismo predicado, `postulacion_a_la_vista(...) = 'enviada'`,
  sirve a `vista_del_cierre` para contar y a `cerrar_aviso` para trabar y
  actualizar. `avisadas` es el número de filas que cambió la actualización:
  va en el mensaje final y se guarda con el `op_id`. Para eso `cerrar_aviso`
  deja `operacion_hecha` y usa `operacion_del_negocio_hecha` y
  `anotar_operacion_del_negocio`, con la huella {aviso, motivo, desde} y la
  respuesta {situacion, avisadas}: el reintento devuelve el mismo número, y
  el mismo `op_id` con otro motivo da CV051. La firma vieja,
  `cerrar_aviso(uuid, uuid)`, se elimina en la misma migración (BD-14).
- Las cuatro funciones que leen o escriben postulaciones del lado del
  negocio (`vista_del_cierre`, `cerrar_aviso`, `quienes_esperan` y
  `fijar_lo_que_se_leia`) abren y cierran la puerta firmada
  (`nucleo.abrir_puerta`), como las otras trece que ya lo hacen. Sin ella,
  la seguridad por fila de la clase persona les muestra cero filas sin dar
  error: el cierre no avisaría a nadie.
- Se descartó: mandar el número que vio el negocio y rechazar el cierre si no
  coincide. Una sexta persona que postula en esos segundos haría fallar el
  cierre, y lo correcto es avisarle a ella también.
- Se rompe si: alguien cambia la condición en una sola de las dos funciones.
  Por eso es una sola.

**9. Un solo orden de candados.**

- Se decidió:
  1. el candado del negocio (`empleo.publicaciones|negocio`);
  2. la fila de `empleo.aviso`;
  3. el `op_id`;
  4. la fila de `empleo.aviso_publicado`;
  5. las postulaciones, por id;
  6. las entrevistas.

  Del lado de la persona: su candado, la fila pública `for share` (solo al
  postular) y su postulación. `cerrar_aviso` revisa primero el permiso,
  después el `op_id` y después lo que vio el negocio (`desde`), el orden que
  R6 ya puso en las demás puertas.
- Tres reglas que la revisión de la base encontró sin escribir:
  - Quien toma la fila del aviso o la cara pública, tomó antes el candado
    del negocio. `guardar_aviso` hoy toma el `op_id` y después el aviso sin
    ese candado; desde R8 lo toma primero. `anotar_verificacion_de` toma la
    cara pública antes que el aviso, y no se traba porque ya tiene el
    candado del negocio.
  - `postular` traba solo la fila del aviso público (`for share of`), nunca
    la opción: `exponer_aviso` escribe el aviso y después las opciones, y
    trabarlas al revés en `postular` se cruza con publicar.
  - `responder`, `proponer_entrevista` y `contacto_de_postulacion` leen el
    aviso sin trabarlo después de trabar la postulación. Si lo trabaran,
    chocarían con `cerrar_aviso`, que traba primero la cara pública.
- Cada carrera:
  - Dos cierres a la vez quedan en fila. El segundo encuentra el aviso
    cerrado y responde `yaEstaba`; además la actualización solo toca las
    enviadas.
  - Retirar y cerrar: gana lo que llegó primero, y lo otro responde cómo
    está.
  - Me interesa y cerrar: si Me interesa llegó antes, el cierre no la toca;
    si el cierre llegó antes, `responder` da CV094.
  - Postular y cerrar: la persona entra al cierre o recibe «el aviso ya no
    recibe postulaciones».
- Se descartó: trabar las postulaciones antes que el aviso público. Abre un
  interbloqueo con `postular`.
- Se rompe si: una puerta futura traba postulaciones antes que el aviso
  público.

**10. Terminar lo que se corrige es el mismo cierre, con otro motivo.**

- Se decidió: «Ya no lo voy a publicar» llama a `cerrar_aviso` con el motivo
  «terminó» sobre un aviso cuya cara pública tiene el plazo abierto. Vacía
  `corregir_hasta` y escribe `aviso_cerrado` en las enviadas, en la misma
  transacción. No nace otra puerta.
- Se descartó: una función aparte. Serían dos caminos para la misma regla de
  a quién se avisa.
- Se rompe si: el aviso que se corrige se publicó otra vez mientras tanto.
  `desde` lo detecta y no hace nada.

**11. Primero el sitio, después el sistema.**

- Se decidió: la primera solicitud de código cambia la maqueta y el prototipo
  juntos, porque el prototipo es lo que ve la gente en talento.coddvisor.com
  y la maqueta es el diseño del que parte toda pantalla. Después, la base en
  tres partes y al final el servidor y la web. Una solicitud a la vez, sin
  apilar. (Cambio del 23-dic-2026: la tercera parte de la base, la solicitud
  4, lleva también la ruta y el editor del id de cada opción.)
- Se descartó: empezar por la base. La gente seguiría leyendo «Esperando
  respuesta» en el sitio hasta la última solicitud.
- Se rompe si: una etapa del rediseño (3b a 3e) toca `prototipos/talento/app.js`
  al mismo tiempo. Se ordenan: R8 va antes de 3b.

**12. La base hace cumplir los pasos de la postulación.**

- Se decidió (FE, 9-dic-2026): un disparador `before update of situacion`
  sobre `empleo.postulacion`, encendido siempre, rechaza todo cambio cuyo
  par (de, hacia) no esté en `empleo.transicion`, y el paso que pide motivo
  sin motivo. Pasar a `olvidada` sigue siendo de la puerta de olvidar, y el
  catálogo suma esos pasos para que también pasen por la regla. `desde` y `hacia` del catálogo se revisan contra la
  lista de situaciones, y `transicion_quien_valido` suma `aviso`. Va en la
  primera migración de R8, antes de cualquier puerta nueva.
- Los números: hoy 19 sentencias en 8 archivos cambian la situación de una
  postulación, y solo `responder` y `retirar_postulacion` la comparan con el
  catálogo. R8 suma cuatro puertas que la escriben. El disparador lee una
  fila de un catálogo de unas 20 filas por cada cambio: no se nota ni con un
  aviso de 5 000 postulaciones.
- Se descartó: que cada puerta lo revise, como hasta hoy. Cada puerta nueva
  sería otro lugar donde puede nacer un estado imposible, como pasar de Esta
  vez no a Esperando respuesta, y ninguna prueba de la tabla lo vería.
- Se rompe si: alguien apaga el disparador para una carga «rápida». Está
  encendido siempre, y la prueba de estados imposibles intenta el paso
  prohibido directo en la tabla.

**13. La entrevista recuerda su local.**

- Se decidió: `empleo.entrevista` guarda el local al proponerse, y
  `mi_entrevista` da la dirección de ese local, no la del que el aviso tenga
  ahora. Las entrevistas que ya existen lo toman del aviso en la misma
  migración.
- Se descartó: impedir que guardar cambie el local mientras haya una
  entrevista vigente. Ataría corregir el aviso a cada cita, y R8 vuelve
  normal corregir con entrevistas en curso.
- Se rompe si: una puerta futura lee el lugar de la entrevista desde el
  aviso. Ana iría a la dirección nueva sin que nadie le avise. O si falta el
  veto de R20: sin él, el local de la entrevista cambia de dirección debajo de
  una cita ya aceptada, y la entrevista que recuerda su local mostraría una
  dirección que la persona nunca aceptó.
- Con R20 (20-dic-2026, por defecto, hasta que la fundadora lo confirme): corregir un aviso puede moverlo
  a otro local aunque tenga entrevistas en curso, y la entrevista sigue en el
  suyo. El único veto es cambiar la dirección de un local con una cita
  pendiente en él (RF-TAL-32). Antes, R20 y RF-TAL-32 vetaban mover el aviso
  mientras hubiera una cita; ya no lo vetan, y así quedan de acuerdo con esta
  decisión, que no cambia.

**14. R8 parte de lo que deja R10** (decidió FE, 2026-12-09).

- Se decidió: la solicitud 1 (la maqueta y el prototipo) no toca la base y
  puede ir cuando quiera. Las solicitudes 2 a 5 empiezan cuando las
  solicitudes 1 a 6 de R10 estén en `main`, y parten de lo que dejan:
  - **Las funciones.** Cada función que R8 reemplaza parte de la versión que
    deja R10: su solicitud 6 reemplaza toda función que usa un nombre viejo.
    Dos cambios de R10 tienen que seguir en pie. `cerrar_aviso` cierra el
    caso de la cola del equipo con `cerrada_por_el_negocio`, y una regla ata
    esa palabra a su motivo de entrada (R10, solicitud 6). Y la escritura de
    la cara pública, hoy en `exponer_aviso` y desde T28 en
    `exponer_aviso_hasta`, deja vacío `vaciado_en` al volver a publicar
    (R10, solicitud 5).
  - **Los nombres.** R8 usa los nuevos: `lado_que_cancelo` al cancelar con
    Esta vez no; `requiere_experiencia` y `tiene_ruc_activo_y_habido` en lo
    público; `fecha_del_mes` al gastar una renovación.
  - **Lo eliminado no cuenta.** Desde R10, lo vaciado y lo olvidado quedan
    `eliminado`. `postulacion_a_la_vista`, la vista del cierre, el cierre, el
    cupo y `quienes_esperan` lo dejan fuera, como los conteos del aviso.
  - **Las reglas del aviso.** La base rechaza un aviso publicado o pausado
    sin sus dos fechas, y uno rechazado sin motivo (R10, solicitud 3).
    Cerrar, corregir y volver a publicar nunca dejan un aviso así.
  - **Las puertas.** Cada puerta nueva llama a `nucleo.preparar_puerta` en su
    migración. Lo es también la que cambia de firma (`cerrar_aviso`,
    `retirar_postulacion`), porque la vieja se elimina. Si una puerta de R8
    lee o escribe una tabla que ninguna puerta de empleo usaba, su migración
    le da ese permiso al rol de puertas de empleo, tabla por tabla (R10,
    solicitud 2).
  - **La lista acotada.** Avisos parecidos usa
    `empleo.dias_de_publicacion_mas_largos()` y la consulta que exporta R10
    (solicitud 5).
  - **Los códigos.** R8 tiene CV094; R10, CV095 a CV097.
  - **La foto del esquema.** Cada migración de R8 la rehace (`pnpm foto`), y
    su solicitud muestra la diferencia.
- Se descartó: hacer R8 antes y que R10 rehaga lo que deje, como permitía el
  plan de R10. Las dos rondas reescribirían las mismas funciones dos veces.
  Además, R10 es la que espera la primera base real (la solicitud 4 de R9):
  cada cambio de R8 unido antes la atrasaría.
- Se rompe si: R10 se traba antes de su solicitud 6, y R8 queda parado con
  ella. La salida es lo que se descartó, y se decide en ese momento. Con
  este orden, además, la solicitud 4 de R9 puede migrar la base de Talento
  antes que R8. Entonces el hallazgo de arriba («no llegaron a ninguna base
  real») deja de valer: las migraciones de R8 corren sobre datos reales
  y, una vez aplicadas, ya no se corrigen (BD-15).

## Pruebas

Cada prueba nombra el código y el caso que cubre. Las de la base corren sobre
PGlite; las carreras, sobre PostgreSQL 17.

| Código | Caso | Prueba |
|---|---|---|
| RF-TAL-23 | Cinco sin respuesta y dos en Me interesa: las cinco pasan, las dos siguen | `paquetes/base/pruebas/cerrar-un-aviso.test.ts` |
| RF-TAL-23 | La confirmación dice cinco; una sexta que postula antes de confirmar entra y el mensaje dice seis | `cerrar-un-aviso.test.ts` y `aplicaciones/servidor/pruebas/carreras/postular-y-cerrar-a-la-vez.test.ts` |
| RF-TAL-23 | Con el aviso cerrado, el negocio escribe y propone una entrevista a Me interesa, y llega | `cerrar-un-aviso.test.ts` |
| RF-TAL-23 | Cerrar para corregir no cambia ninguna postulación, y la persona lee que se corrige | `cerrar-un-aviso.test.ts` |
| RF-TAL-23 | Corregido y publicado dentro del plazo: no gasta, conserva sus fechas y siguen esperando | `paquetes/base/pruebas/volver-a-publicar.test.ts` |
| RF-TAL-23 | Cambió el sueldo de una opción: ve lo que aceptó y lo de ahora | `paquetes/base/pruebas/lo-que-acepto.test.ts` |
| RF-TAL-23 | Cambiaron las tareas, se borró su opción o se reordenaron: lo ve, y compara con la suya | `lo-que-acepto.test.ts` |
| RF-TAL-23 | El aviso pasó a un local de otro distrito: lo ve, y el id del local no sale. A otro del mismo distrito, no se anuncia | `lo-que-acepto.test.ts` |
| RNF-PRI-01 | La versión guarda cuál local y ningún dato del local | `lo-que-acepto.test.ts` |
| RF-TAL-23 | El negocio decide no publicarlo: el cierre llega en ese momento | `cerrar-un-aviso.test.ts` |
| RF-TAL-23 | Lo que ya se lee cerrado no recibe respuesta (CV094); Me interesa sí | `cerrar-un-aviso.test.ts` |
| RF-TAL-23 | Sin volver dentro del plazo: se lee cerrado y libera el cupo, sin trabajo | `cerrar-un-aviso.test.ts` y `paquetes/base/pruebas/cupo-al-terminar.test.ts` |
| RF-TAL-23 | Vence solo: se lee «terminó su plazo» y libera el cupo, sin trabajo; Me interesa sigue | `cupo-al-terminar.test.ts` |
| RF-TAL-23 | Vencido o fuera de plazo y publicado otra vez: gasta, lo cerrado sigue cerrado, vuelve a postular | `volver-a-publicar.test.ts` |
| RF-TAL-23 | Dos cierres a la vez o el mismo `op_id`: un cierre, un aviso por persona | `aplicaciones/servidor/pruebas/carreras/cerrar-a-la-vez.test.ts` y `cerrar-un-aviso.test.ts` |
| RF-TAL-23 | Se retira en el mismo instante en que cierra: vale lo primero | `aplicaciones/servidor/pruebas/carreras/retirar-y-cerrar-a-la-vez.test.ts` |
| RF-TAL-05 | Corregido dentro del plazo no gasta; fuera de él, gasta una renovación | `volver-a-publicar.test.ts` |
| RF-TAL-08 | Vuelve a postular quien recibió el cierre sin respuesta; a quien le respondieron, no | `volver-a-publicar.test.ts` |
| RF-TAL-12 | Me interesa pasa a Para la próxima o Esta vez no, con su motivo, y su entrevista vigente se cancela | `paquetes/base/pruebas/salida-de-me-interesa.test.ts` y `aplicaciones/servidor/pruebas/carreras/responder-y-cerrar-a-la-vez.test.ts` |
| RF-TAL-14 | Esta vez no sobre una entrevista aceptada que todavía no ocurre cuenta como cancelación; con las de la política, el negocio va a la cola | `salida-de-me-interesa.test.ts` |
| RF-TAL-12 | Un paso que el catálogo no permite, o Esta vez no sin motivo, se rechaza escrito directo en la tabla | `paquetes/base/pruebas/postulaciones-estados-imposibles.test.ts` |
| RF-TAL-11 | Cerrar un aviso pausado por el RUC no entrega el celular; guardar uno retirado por el equipo no reabre la entrevista | `cerrar-un-aviso.test.ts` |
| RF-TAL-11 | El aviso cambia de local y la entrevista sigue en el suyo | `paquetes/base/pruebas/entrevista.test.ts` |
| RF-TAL-08 | Quien quitó de su lista lo que se leía cerrado vuelve a postular si el aviso vuelve | `volver-a-publicar.test.ts` |
| RF-TAL-23 | El mismo `op_id` del cierre devuelve el mismo número de avisadas; con otro motivo, CV051 | `cerrar-un-aviso.test.ts` |
| RF-TAL-04 | Lo público no guarda la cuenta de quien publica ni la del equipo que aprobó | `paquetes/base/pruebas/aviso-publicado-personal.test.ts` |

Además:

- `paquetes/base/pruebas/avisos-estados-imposibles.test.ts` suma: un plazo
  para corregir en un aviso visible, un plazo que pasa del vencimiento, una
  opción corregida que pierde su id, y un aviso que vuelve a la vista sin
  fijar lo que se leía.
- `aplicaciones/servidor/pruebas/cerrar-un-aviso.test.ts`: los contratos de
  la vista previa y del cierre, el permiso por local (RF-TAL-18), que la
  respuesta no se guarde en caché y que `corregir_hasta` no salga en lo
  público.
- `aplicaciones/talento/pruebas-e2e/cerrar-un-aviso.e2e.ts`: una persona sin
  ayuda cierra para corregir y entiende, antes de confirmar, que nadie recibe
  nada y que volver a publicar no le cuesta.
- El prototipo: `sistema/herramientas/pantallas-de-talento.test.mjs` (con
  `ANOTAR=1` si cambian las visitas), `palabras-de-talento.test.mjs` y
  `ambar-de-talento.test.mjs`, más las capturas lado a lado de
  `comparar-talento.mjs`.
- Para mover el reloj, las pruebas ponen `vence_en` o `corregir_hasta` en el
  pasado con el dueño de la base, con la misma ayuda que ya usan las pruebas
  de RF-TAL-15.

## Riesgos

- **Dos a la vez.** Cubierto en la decisión 9. Queda un borde aceptado: quien
  lee su postulación en el mismo milisegundo en que vence el plazo para
  corregir y el negocio publica puede ver «cerró» un instante y después
  «esperando». La lectura siguiente dice la verdad.
- **Un servicio caído.** No hay servicio de fuera ni trabajo programado: todo
  pasa al leer o dentro de una transacción. Si la base no responde, el cierre
  no ocurre y se reintenta con el mismo `op_id`, sin avisar dos veces. En el
  prototipo, todo vive en el navegador.
- **Una persona sin ayuda.** El botón dice lo que hace («Cerrar y avisar» o
  «Cerrar para corregir»), la confirmación muestra el texto exacto que leerán,
  el modo corregir dice que nadie recibe nada, hasta qué día tiene y que no le
  cuesta, y nada se deshace en silencio. Del lado de la persona, cada lectura
  trae un paso que puede tocar: avisos parecidos o retirar.
- **Escala.** Un aviso muy concurrido, de 5 000 postulaciones, se cierra en
  cerca de un segundo dentro de una transacción; con más de 20 000 habría que
  repensarlo. Con 100 000 negocios, `empleo.postulacion` va a pedir partición:
  es deuda de antes de R8, y el cupo no la siente. Mis avisos no tiene tope
  hoy; `quienes_esperan` recibe como mucho 50 avisos.
- **Un segundo país.** Solo suma una fila de política. Avisos parecidos
  filtra dentro del país del aviso.
- **Las puertas en la base real.** Desde R10 (solicitud 2, #321), cada
  puerta es de un rol de su área que no se salta la seguridad por fila, y
  las pruebas migran con un rol como el de la base real. Una consulta que
  olvida su `where` falla en las pruebas, salvo sobre las tablas de control,
  que no tienen seguridad por fila (`../../propuestas/talento.md`, R10,
  punto 4). Por eso cada consulta de R8 sigue filtrando por negocio y por
  cuenta en su `where`, además de abrir la puerta, y la revisión adversaria
  revisa cada `where`.
- **El rediseño en camino.** Las etapas 3b a 3e tocan el mismo `app.js`.
  Esta ronda va antes, y la etapa siguiente parte de lo que deje.

## Qué no cambia

- No se avisa por correo ni por WhatsApp.
- El retiro de un aviso por el equipo no le responde a nadie al retirar; sus
  postulaciones se leen «terminó su plazo» cuando el aviso vence, como
  cualquiera. Queda para una ronda propia.
- El aviso pausado por el RUC sigue igual: no se propone entrevista, no se
  acepta y no se entrega el celular, aunque después se cierre
  (`el_proceso_sigue`).
- No nace una situación «contratada».
- El reloj del anonimizado (RF-TAL-20) sigue igual.
- R8 no cambia `empleo.aviso` ni los tipos de `publicacion_usada`: usa los
  nombres que les deja R10.
- `empleo.resolver_revision` no se toca: `exponer_aviso` queda como envoltorio
  de `exponer_aviso_hasta`.
- Nada baja al teléfono.

## Skills y revisores

- Skills: `base-de-datos` (cada migración), `ruta-de-api` (las dos rutas
  nuevas y las que cambian), `textos` (cada texto nuevo, en el catálogo),
  `pantalla` y `sistema-de-diseno` (la web), `design-taste-frontend` junto a
  `sistema-de-diseno` (la maqueta) y `dinero-y-leyes` (comparar sueldos como
  importe).
- Subagentes: `revisor-de-base` en cada migración y `revisor-de-pantallas`
  en la web.
- `/revision-adversaria` en la solicitud del cierre y en la de volver a
  publicar: tocan tablas, permisos, datos personales y carreras.

## Cambios del 9-dic-2026

La revisión de la base (`../../propuestas/talento-revision-de-la-base.md`)
se hizo antes de escribir código. Cambió el plan así:

- **Decisión 6, cerrado el hueco del celular.** El plan del 8-dic miraba solo
  la situación del aviso. Cerrar un aviso pausado por el RUC y guardar uno
  retirado por el equipo le devolvían el celular al negocio. Ahora decide
  `el_proceso_sigue`, y el trabajo del RUC sigue revisando esos negocios.
- **Decisión 6, Esta vez no sobre una entrevista aceptada** cuenta como
  cancelación del negocio. Lo decidió FE.
- **Decisión 5, retirar lo que se lee cerrado** lo quita de la lista y
  conserva su situación, para que la persona pueda volver a postular. Lo
  decidió FE.
- **Decisión 7, la opción conserva su id.** Se quita `linaje_id`, con su
  columna en dos tablas, su índice y su tarea. Lo decidió FE.
- **Decisión 12, nueva.** La base hace cumplir los pasos del catálogo. Lo
  decidió FE.
- **Decisión 13, nueva.** La entrevista recuerda su local.
- **Decisión 8.** El cierre guarda la huella y la respuesta de su `op_id`, y
  las cuatro funciones nuevas abren la puerta firmada.
- **Decisión 9.** Se suman tres reglas de candados.
- **Filas J y K.** Lo público se escribe sin la cuenta de quien publica, y
  `publicar_aviso` y `guardar_aviso` guardan la huella de su `op_id`, como
  las demás puertas.
- **Filas D y M.** Las lecturas que la revisión encontró mirando la
  situación guardada pasan por `postulacion_a_la_vista`.

Después, con R10 aprobada:

- **Decisión 14, nueva.** R8 parte de lo que deja R10: sus solicitudes 2 a 5
  esperan a las solicitudes 1 a 6 de R10. Lo decidió FE. El plan de R10 ya
  anotaba lo que toca a R8; aquí queda del lado de quien escribe R8.
- **Riesgos, las puertas en la base real.** R10 ya les dio dueño (#321). Se
  queda el filtro en cada `where`, por las tablas de control.
- **Fila A.** La migración va después de la última de R10.

## Cambios del 20-dic-2026

- **Decisión 13, la entrevista recuerda su local y el aviso se mueve.** Solo
  se veta cambiar la dirección de un local con una cita pendiente en él
  (RF-TAL-32 y el plan de R20, cambiados a la vez). T23 sigue igual; R20
  necesita que esté hecha, porque sin ella mover un aviso movería la cita.
  Por defecto, hasta que la fundadora lo confirme: la pregunta está abierta y
  su respuesta no consta por escrito.

## Cambios del 23-dic-2026

- **Decisión 7, la versión guarda cuál local y no su distrito.** Lo encontró
  la revisión adversaria de la solicitud 4: el plan pedía copiar un dato
  personal en un libro que no se corrige. Lo decidió FA. Cambian la fila K, las
  pruebas, la T32 y la T33. La solicitud 4 no se había unido, así que ninguna
  base guarda el distrito en una versión.
- **RF-TAL-23** dice qué es «el lugar», con su caso.
- **El id de cada opción se adelanta de la T36 a la T32:** el editor no puede
  mandarlo si `GET /api/talento/avisos` no se lo entrega.
- **Otros planes que contaban con la forma vieja,** corregidos a la vez: R20
  (el orden de la ronda, «Antes y ahora, en la postulación», T13 y T15) con
  RF-TAL-32, R26 (decisión 1), R34 (decisión 6) y «Copias que cuida la base»
  (decisión 4).
