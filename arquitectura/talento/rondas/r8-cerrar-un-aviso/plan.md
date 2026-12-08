# R8 Cerrar un aviso le responde a quien esperaba: el plan

Autor: FE
Fecha: 2026-12-08
Aprobó: FE, 2026-12-08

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

## Lo que se construye

Todo vive en el módulo `empleo`. No se suma ninguna dependencia entre
módulos, y la tabla de `../../../bases/05-modulos.md` no cambia.

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Dos situaciones nuevas de la postulación, `aviso_cerrado` y `aviso_vencido`, con sus transiciones de `quien = 'aviso'`, la salida de la persona (`→ retirada`) y una sola regla de lectura, `empleo.postulacion_a_la_vista` | migración nueva en `paquetes/base/migraciones/`, después de `20261214090000` | RF-TAL-23 |
| B | El cupo cuenta solo lo que se lee como enviado; `se_libera_en` toma el fin del aviso | `empleo.cupo_ocupado` | RF-TAL-23 |
| C | La salida de Me interesa: `me_interesa → para_la_proxima` y `me_interesa → esta_vez_no` para el negocio, con su motivo; cancela la entrevista vigente en la misma operación | `empleo.transicion`, `empleo.responder` | RF-TAL-12 |
| D | El negocio no le responde a lo que ya se lee cerrado (error nuevo CV094, «La postulación ya terminó»), y `leer_postulaciones` no ofrece toques sobre eso | `empleo.responder`, `empleo.leer_postulaciones` | RF-TAL-23 |
| E | Retirar con lo que vio la persona (`p_desde`), también lo cerrado | `empleo.retirar_postulacion` y su ruta | RF-TAL-23 |
| F | La política `talento.dias_para_corregir` (10, todo país, con fecha) y la columna `aviso_publicado.corregir_hasta` con sus reglas | `empleo.politica`, `empleo.aviso_publicado` | RF-TAL-23 |
| G | La vista previa y el cierre con motivo: `empleo.vista_del_cierre` y `empleo.cerrar_aviso(op_id, aviso, motivo, desde)`, que también termina un aviso que se corrige | base, y `GET /api/talento/avisos/{id}/cierre`, `POST /api/talento/avisos/{id}/cerrar` en `modulos/empleo/servidor/rutas.ts` | RF-TAL-23 |
| H | Me interesa sigue con el aviso cerrado o vencido: proponer y aceptar una entrevista, entregar el celular y conversar | `empleo.proponer_entrevista`, `empleo.aceptar_entrevista`, `empleo.contacto_de_postulacion` | RF-TAL-23 |
| I | `postular` traba el aviso público para leerlo (`for share`), y el índice único deja volver a postular a quien recibió el cierre sin respuesta | `empleo.postular`, índice `postulacion_una_por_aviso` | RF-TAL-08, RF-TAL-23 |
| J | Volver a publicar dentro del plazo no gasta y conserva sus fechas; fuera de él, es una renovación que fija lo que se leía cerrado | `empleo.publicar_aviso`, `empleo.exponer_aviso_hasta`, `empleo.fijar_lo_que_se_leia` | RF-TAL-05, RF-TAL-23 |
| K | Lo aceptado frente a lo de ahora: cada opción lleva su `linaje_id`, el editor manda de qué opción viene cada una, y la versión guarda también el lugar | `empleo.aviso_opcion`, `empleo.opcion_publicada`, `empleo.guardar_aviso`, `empleo.aviso_version`, `empleo.mi_postulacion` | RF-TAL-23 |
| L | Cuántas siguen esperando, por aviso, para Mis avisos | `empleo.quienes_esperan` | RF-TAL-12, RF-TAL-23 |
| M | Las lecturas de la persona en Mis postulaciones y avisos parecidos (mismo oficio, mismo país) | `empleo.mis_postulaciones`, `empleo.mi_postulacion`, `GET /api/talento/publico/avisos?oficio=` | RF-TAL-23 |
| N | Los contratos y la web: cerrar con motivo y confirmación, Mis avisos, Mis postulaciones, la lista del negocio y los textos | `modulos/empleo/contratos/`, `aplicaciones/talento/src/rutas/` (`editar-aviso.tsx`, `avisos.tsx`, `mis-postulaciones.tsx`), `aplicaciones/talento/src/postulaciones.ts`, `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-23, RF-TAL-12 |
| O | La maqueta y el prototipo, que es lo que publica talento.coddvisor.com | `prototipos/talento-rediseno/` (`negocio.js`, `persona.js`), `prototipos/talento/` (`app.js`, `almacen.js`, `datos.js`) | RF-TAL-23, RF-TAL-12, RF-TAL-05, RF-TAL-08 |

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
- Se descartó: un número de «vuelta» en la clave. Pide numerar las
  publicaciones y cambiar todas las lecturas.
- Se rompe si: el aviso se muestra sin `exponer_aviso_hasta`, igual que en
  la decisión 1.

**6. Me interesa sigue, y tiene salida.**

- Se decidió: `proponer_entrevista` y `contacto_de_postulacion` aceptan el
  aviso del negocio publicado, cerrado o en borrador (el que se corrige), y
  lo rechazan pausado por el RUC, rechazado o en revisión, como hoy.
  `aceptar_entrevista` acepta la cara pública visible o cerrada. La
  conversación no tenía bloqueo y sigue igual. El catálogo suma
  `me_interesa → para_la_proxima` y `me_interesa → esta_vez_no` para el
  negocio; responder así cancela la entrevista vigente en la misma
  operación, y con ella deja de entregarse el celular (RF-TAL-11).
- Se descartó: dejar Me interesa sin salida y mostrar igual «siguen
  esperando». Sería un número que el negocio nunca puede bajar, y quienes no
  quedaron esperarían para siempre.
- Se rompe si: una puerta futura cierra la cara pública sin cancelar las
  entrevistas, como hoy hace bien el retiro por el equipo.

**7. Lo aceptado se compara por versión y por linaje.**

- Se decidió: lo aceptado es la versión que la persona aceptó
  (`numero_de_version_del_aviso` en `aviso_version`, que es un libro); lo de
  ahora, la última versión. Se comparan el puesto, las tareas, el lugar y su
  opción. Cada opción lleva un `linaje_id` que no cambia al corregir: el
  editor manda de qué opción viene cada una (`vieneDe`), y las filas que ya
  existen toman su propio id. Desde R8 la versión guarda también el lugar
  (oficio y distrito). El sueldo se compara como importe con su moneda, nunca
  como texto. Si su opción ya no está, se le dice.
- Se descartó: emparejar las opciones por su orden. Si el negocio borra la
  primera opción, quien eligió la primera vería el sueldo de otra: una
  mentira sobre el sueldo. Se descartó también copiar la opción a la
  postulación, que duplica un importe fuera del libro del negocio.
- Se rompe si: el editor no manda `vieneDe`. La persona leería «su opción ya
  no está» sin que sea cierto. La prueba de la web lo cubre.

**8. Una sola consulta cuenta para la confirmación y para el cierre.**

- Se decidió: el mismo predicado, `postulacion_a_la_vista(...) = 'enviada'`,
  sirve a `vista_del_cierre` para contar y a `cerrar_aviso` para trabar y
  actualizar. `avisadas` es el número de filas que cambió la actualización:
  va en el mensaje final y se guarda con el `op_id`.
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
  apilar.
- Se descartó: empezar por la base. La gente seguiría leyendo «Esperando
  respuesta» en el sitio hasta la última solicitud.
- Se rompe si: una etapa del rediseño (3b a 3e) toca `prototipos/talento/app.js`
  al mismo tiempo. Se ordenan: R8 va antes de 3b.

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

Además:

- `paquetes/base/pruebas/avisos-estados-imposibles.test.ts` suma: un plazo
  para corregir en un aviso visible, un plazo que pasa del vencimiento, dos
  linajes activos iguales en un aviso, y un aviso que vuelve a la vista sin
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
- **El rediseño en camino.** Las etapas 3b a 3e tocan el mismo `app.js`.
  Esta ronda va antes, y la etapa siguiente parte de lo que deje.

## Qué no cambia

- No se avisa por correo ni por WhatsApp.
- El retiro de un aviso por el equipo no le responde a nadie al retirar; sus
  postulaciones se leen «terminó su plazo» cuando el aviso vence, como
  cualquiera. Queda para una ronda propia.
- El aviso pausado por el RUC sigue igual: no se propone entrevista, no se
  acepta y no se entrega el celular.
- No nace una situación «contratada».
- El reloj del anonimizado (RF-TAL-20) sigue igual.
- `empleo.aviso` no cambia, ni los tipos de `publicacion_usada`.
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
