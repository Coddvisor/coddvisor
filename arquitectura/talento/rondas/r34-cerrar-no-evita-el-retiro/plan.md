# R34 Cerrar no evita el retiro: el plan

Autor: FA
Fecha: 2026-12-22
Aprobó: FA, 2026-12-23

Dos solicitudes de código. Se planeó con las respuestas recomendadas de las
tres dudas de la especificación: el negocio reportado sigue como hoy hasta que
el equipo decida, el equipo lee en esta ronda el texto reportado y el que
aceptó quien postuló, y R34 entra en «La lista para abrir».

Lo de abajo se leyó en el código de `main` del 22-dic-2026
(`paquetes/base/foto/empleo.sql` y `control.sql`), después de R28:

- **Un solo `if` causa la laguna.** `empleo.resolver_revision`, al retirar,
  exige que `empleo.aviso.situacion` sea `publicado` o `pausado`; si no, CV054.
  Todo lo demás (la versión retirada, las entrevistas) ya sirve para un aviso
  cerrado: su cara pública, `empleo.aviso_publicado`, sigue en la tabla con el
  número de su última versión.
- **Ya hay un candado común.** `resolver_revision`, `cerrar_aviso`,
  `publicar_aviso` y `anotar_verificacion_de` toman primero
  `empleo.publicaciones|<negocio>`, y `anotar_reporte` lo toma antes de tocar
  el caso. `guardar_aviso` no lo toma: traba solo su `op_id` y la fila del
  aviso.
- **`cerrar_aviso` escribe `cerrado` sin mirar cómo está el aviso.** Por eso
  pisa un retiro.
- **La fecha de vaciar sale de `actualizado_en`.**
  `empleo.trabajo_anonimizar_vencidos` cuenta desde el último cambio de la cara
  pública cerrada. La corre un retiro, y también **cerrar otra vez un aviso ya
  cerrado**, que hoy se puede repetir con otro `op_id`.
- **Un aviso sigue retirado mientras su cara pública tenga la versión que se
  retiró.** Solo `empleo.exponer_aviso` le pone una versión nueva, y después de
  un retiro solo se llega ahí con la aprobación del equipo. Así,
  `empleo.retirada_por_el_equipo(negocio, aviso, versión de la cara pública)`,
  de R28, ya responde «¿está retirado ahora?».
- **`empleo.exponer_aviso_hasta` no existe todavía.** Es de R8 (su T28), igual
  que cerrar con motivo (T20). La columna `corregir_hasta` sí está en `main`,
  pero ninguna función la llena.

## Lo que se construye

**Solicitud 1: retirar lo cerrado.** Cierra la laguna.

| Qué | Dónde | Cubre |
|---|---|---|
| **Retirar no mira cómo está el aviso.** `empleo.resolver_revision` pierde el `if` de `publicado` o `pausado`. Si el aviso esperaba al equipo por otro caso (`primer_aviso` o `aviso_retirado`), ese caso termina `rechazada`, con el mismo motivo y anotado como decisión. Si tenía abierto el plazo para corregir, termina | Migración 1, `-- reemplaza: empleo.resolver_revision` | RF-TAL-17, RF-TAL-23 |
| **Cerrar no pisa un retiro.** `empleo.cerrar_aviso`: si el aviso está `rechazado` y su cara pública sigue retirada, no escribe nada, no anota la operación y responde `rechazado`. En todo otro caso, igual que hoy, con reporte pendiente o sin él | Migración 1, `-- reemplaza: empleo.cerrar_aviso` | RF-TAL-23, RF-TAL-17 |
| **Un reporte a lo retirado se suma al caso que lo retiró.** `empleo.anotar_reporte` busca, después del pendiente, el caso que retiró la versión de la cara pública, y recién después el último desestimado. Esa versión se lee otra vez con el candado del negocio ya tomado: hoy se lee antes (decisión 4). El reporte sigue anotando la que leyó la persona | Migración 1, `-- reemplaza: empleo.anotar_reporte` | RF-TAL-17 |
| **Lo imposible, en la tabla:** el índice único `revision_del_equipo_un_retiro_por_version` sobre `(negocio_id, aviso_id, numero_de_version_retirada)`, y los disparadores `retiro_sin_pendientes` (en `control.revision_del_equipo`) y `retirado_no_vuelve` (en `empleo.aviso_publicado`). Decisión 4 | Migración 1 | RF-TAL-17, RF-TAL-23 |
| **Cuándo se cerró:** la columna `empleo.aviso_publicado.cerrado_en`, que pone un disparador al pasar a `cerrado` y no cambia mientras siga cerrado. `trabajo_anonimizar_vencidos` cuenta desde ella, con el índice `aviso_publicado_cerrado` hecho otra vez sobre ella (la migración lleva su `-- contraer:`, como `20261225090000`). Las filas cerradas de hoy la toman de `actualizado_en`. Decisión 5 | Migración 1, `-- reemplaza: empleo.trabajo_anonimizar_vencidos` | RF-TAL-20 |
| **El servidor dice cómo quedó:** la ruta de cerrar responde la situación que da la base, no `cerrado` fijo. `SituacionDelAviso` ya incluye `rechazado` | `rutaCerrar`, en `modulos/empleo/servidor/rutas.ts` | RF-TAL-23 |
| **El negocio lee el hecho:** «Nuestro equipo retiró este aviso. Ya no hace falta cerrarlo.» (`talento.editor.ya_retirado`) | `cerrar`, en `aplicaciones/talento/src/rutas/editar-aviso.tsx`, y `talento.json` | RF-TAL-23 |

**Solicitud 2: el equipo lee lo que se reportó.**

| Qué | Dónde | Cubre |
|---|---|---|
| **Qué versiones tocó cada caso:** la tabla `control.version_del_caso` (caso, número de versión, y `papel`: `publicada` o `aceptada`), de clase `control`, sin la cuenta ni la hora de quien reportó: sus sellos guardan solo el día. Su única clave foránea es hacia el caso, no hacia `empleo.aviso_version` (decisión 6). Solo se anexa. Se llena con las versiones de los reportes que ya existen | Migración 2; la lista cerrada `TABLAS_DE_CONTROL` de `paquetes/base/verificador.ts` y su porqué en `02-base-de-datos.md` (BD-16, lo aprueba un administrador); y `paquetes/base/destinos.ts` con la regla 6 de la misma página | RF-TAL-17 |
| **Reportar anota las versiones,** también pasado el tope del día. `empleo.reportar_desde_postulacion` pasa además la versión que aceptó la persona (`postulacion.numero_de_version_del_aviso`) | Migración 2, `-- reemplaza:` de `empleo.anotar_reporte`, `empleo.reportar_aviso` y `empleo.reportar_desde_postulacion`. `anotar_reporte` suma un parámetro: la firma vieja se elimina en la misma migración, con su `-- contraer:`; si no, quedarían dos funciones con el mismo nombre | RF-TAL-17 |
| **El caso entrega los textos.** `empleo.leer_caso` suma, solo en un caso de reporte, `avisoHoy` y `textos`. Lo que ya entregaba sigue igual: es el texto de hoy. Decisión 6 | Migración 2, `-- reemplaza: empleo.leer_caso` | RF-TAL-17 |
| **El contrato y la ruta:** `avisoHoy` y `textos` son optativos en `Caso`, y los sueldos salen con los decimales de su moneda, como los de hoy | `modulos/empleo/contratos/equipo.ts`, `rutaCaso` en `rutas.ts` | RF-TAL-17 |
| **La pantalla del caso:** los textos reportados primero, cómo está el aviso hoy, y botones y resultados que no prometen «sigue a la vista» si no lo está. Con los componentes de hoy | `CasoDelEquipo`, en `aplicaciones/talento/src/rutas/equipo.tsx`; `talento.json`; y la maqueta (`prototipos/talento-rediseno/equipo.js` y `datos.js`) | RF-TAL-17 |

Las dos migraciones van en `paquetes/base/migraciones-talento-comunidad/`, con
fecha posterior a la última de las tres carpetas que llegan a la base pública
(`migraciones/`, `migraciones-comun/` y `migraciones-talento-comunidad/`). Hoy
la última es `20270107090000`, la solicitud #667 trae `20270107120000` y R30, que
se construye a la vez, hasta `20270108100000`: se proponen
`20270109090000_cerrar_no_evita_el_retiro.sql` y
`20270109100000_el_caso_dice_lo_que_se_reporto.sql`, y la fecha se vuelve a
mirar al rebasar. Cada `-- reemplaza:` nombra el archivo que dejó la versión
vigente ese día. Después, `pnpm candado` y `pnpm foto`.

## Decisiones

1. **Retirar no pregunta cómo está el aviso.**
   - Se decidió: borrar la condición. Un reporte solo existe si el aviso tuvo
     cara pública, así que todo caso de reporte pendiente se puede retirar.
     CV054 queda para lo que dice su texto: el caso ya no está pendiente.
   - Se descartó: sumar `cerrado` a la lista de situaciones. El negocio que
     cierra y corrige deja el aviso en `borrador`, y uno no aprobado al volver
     queda `rechazado`: la laguna seguiría abierta por esos dos caminos, y cada
     situación nueva abriría otro.
   - Se rompe si: algún día se reporta algo que nunca salió al público, como un
     borrador. No habría versión que retirar, y la lectura estricta de la cara
     pública frena con un error en vez de cortar a medias.

2. **El candado del negocio ordena cerrar y retirar; gana el retiro porque
   cerrar lo respeta.**
   - Se decidió: usar el candado que las dos ya toman primero. Si cerrar entró
     antes, retirar encuentra lo cerrado y lo retira. Si retirar entró antes,
     cerrar lee, con la fila ya trabada, que está retirado y no hace nada. Los
     dos órdenes terminan en `rechazado` con su motivo, la cara pública
     `cerrado` y la misma versión retirada. El orden al retirar es:
     1. el candado `empleo.publicaciones|<negocio>`;
     2. los casos de la cola, trabados con `for update`: el reporte y el que
        espera;
     3. la fila de `empleo.aviso`;
     4. la fila de `empleo.aviso_publicado`, y recién ahí el caso pasa a
        retirado (decisión 4);
     5. las postulaciones, por id;
     6. sus entrevistas.

     Es el de R8 (su decisión 9) con los casos en su lugar. `cerrar_aviso`
     toca el aviso antes que el caso, y no se cruza porque las dos ya tienen el
     candado 1.
   - Se descartó: que cerrar falle si hay un reporte pendiente. El negocio
     sabría que lo reportaron. También trabar primero la fila del aviso, sin el
     candado: `anotar_reporte` toca el caso y no el aviso, así que un reporte y
     un retiro a la vez no se verían.
   - Se rompe si: una puerta nueva traba postulaciones y después pide el
     candado del negocio. Por ejemplo, si proponer una entrevista lo pidiera
     al final, las dos se esperarían con un retiro en curso.

3. **Contra corregir y publicar no hace falta un candado más.**
   - Se decidió: dejar `guardar_aviso` y `publicar_aviso` como están.
     - *Guardar llega primero:* retirar espera la fila del aviso y después lo
       deja `rechazado`.
     - *Retirar llega antes que guardar:* guardar espera la fila, lee que su
       versión cambió y responde CV057, «el aviso cambió». Como no pide el
       candado del negocio, no hay espera en círculo.
     - *Publicar llega primero:* sale la versión nueva, y retirar corta esa y
       las anteriores. La publicación queda gastada.
     - *Retirar llega antes que publicar:* `publicar_aviso` ve que el aviso ya
       no está como lo vio la persona (`p_desde`) y no publica ni gasta.

     R8 sumará el candado del negocio a `guardar_aviso` (su T31), antes que la
     fila: sigue siendo el mismo orden. Su `exponer_aviso_hasta` corre dentro
     de `publicar_aviso` o de `resolver_revision`, con el candado ya tomado.
   - Se descartó: adelantar aquí el candado de `guardar_aviso`. Dos rondas
     reemplazarían la misma función para un caso que ya sale bien.
   - Se rompe si: R8 toma la fila del aviso antes que el candado del negocio.
     Las carreras de esta ronda quedan en `main`, corren también cuando llegue
     R8 y lo detectan.

4. **Lo imposible lo rechaza la tabla.**
   - Se decidió:
     - *Dos retiros sin una vuelta aprobada:* el índice único. Mientras no
       vuelva a la vista, la versión es la misma y el segundo choca.
     - *Un reporte pendiente de un aviso retirado, o un retirado que todavía
       espera por un caso de antes:* el disparador `retiro_sin_pendientes`,
       al nacer un caso o cambiar su `situacion` o su `estado`. Rechaza un
       reporte `pendiente` y `activo` si la cara pública sigue retirada, y
       rechaza pasar a `retirada_por_el_equipo` si queda otro caso pendiente
       y activo del mismo aviso (`reporte`, `primer_aviso` o
       `aviso_retirado`). Antes de mirar toma el candado del negocio, que las
       puertas de hoy ya tienen.
     - *Un caso retirado con el aviso todavía a la vista o con su plazo:* el
       mismo disparador rechaza pasar a retirado si la cara pública no está ya
       `cerrado` y sin un `corregir_hasta` por venir. Así, un camino nuevo
       que retira escribiendo solo el caso falla en vez de dejar el aviso
       publicado.
     - *Un retirado que vuelve a la vista o conserva su plazo:* el disparador
       `retirado_no_vuelve`. Con la versión retirada, la cara pública solo
       puede estar `cerrado` y sin un `corregir_hasta` por venir.

     Los dos rechazan con 23514, como `empleo.resolver_dice_quien`.
     `resolver_revision` termina primero la espera, después cierra el aviso y
     su cara pública, y al final retira el caso: así cada paso ya encuentra
     cumplido el anterior.

     Tres cuidados al escribirlos:
     - *`anotar_reporte` lee la cara pública antes del candado.* Alguien
       reporta y lee la versión 1; mientras espera, el negocio publica la 2 y
       el equipo la retira. Con la lectura vieja no encontraría ese retiro,
       abriría otro caso, el disparador lo rechazaría y la persona leería un
       error. Por eso la versión se vuelve a leer con el candado tomado.
     - *`retirado_no_vuelve` no toma ningún candado, y `retiro_sin_pendientes`
       no se dispara por otras columnas.* `trabajo_anonimizar_vencidos`
       escribe `vaciado_en` y `resuelto_por` con postulaciones ya trabadas:
       si ahí esperara el candado del negocio, se cruzaría con un retiro.
     - *Al cambiar corren siempre (`enable always`); al nacer, solo en
       sesiones normales,* como `nace_enviada` de la #667. Restaurar una copia
       mete las filas en cualquier orden: el retiro de la versión 1 puede
       entrar después del reporte pendiente de la 2, que es válido, y la copia
       no se podría restaurar. El disparador de `cerrado_en` tampoco corre
       ahí, para no cambiar la fecha copiada.

     Los casos de cancelaciones quedan fuera del disparador, con su
     `when`: `empleo.revisar_cancelaciones` los crea con una postulación ya
     trabada, y pedir ahí el candado del negocio se cruzaría con un retiro.
   - Se descartó: un índice único entre el reporte pendiente y el retiro. El
     caso pendiente puede haber nacido en la versión 1 y el retiro ser de la
     2: no chocarían. También dejarlo solo en las funciones: el pase de R27
     será otro camino que retira, y nada le avisaría que olvidó un reporte.
     Tampoco se vigila en la tabla que no quede una entrevista por ocurrir:
     el disparador tendría que leer lo de cada persona, con su puerta firmada
     abierta. Eso lo siguen cuidando `resolver_revision`, que las cancela con
     las postulaciones trabadas, y CV174, que no deja proponer otra.
   - Se rompe si: alguien apaga los disparadores para una carga, o un camino
     nuevo retira bien el caso y el aviso y se olvida de las entrevistas. Lo
     segundo lo cubre una prueba por cada camino que retire, no la tabla.

5. **La fecha de cierre es un dato propio.**
   - Se decidió: `cerrado_en`, con la regla «está si y solo si la cara pública
     está cerrada». La pone la base, así ningún camino la olvida. El vaciado
     cuenta desde la menor entre `vence_en` y `cerrado_en`. Un aviso cerrado
     el 3 de marzo y retirado el 10 se vacía contando desde el 3.
   - Se descartó: no tocar la fila al retirar si ya está cerrada. Sirve hoy,
     pero deja de servir cuando R8 llene `corregir_hasta`: terminar ese plazo
     toca la fila y corre la fecha. Tampoco arregla que cerrar dos veces la
     corra hoy.
   - Se rompe si: una carga copia filas cerradas sin esa fecha con los
     disparadores apagados. La regla de la tabla la rechaza, y la carga tiene
     que traerla.

6. **El caso guarda números de versión, y el texto sale del libro.**
   - Se decidió: `empleo.aviso_version` ya guarda cada texto tal como salió, y
     no se edita. El caso solo anota cuáles. `textos` trae, por versión, el
     puesto, las tareas, el oficio, si pide experiencia y las opciones,
     nombrados uno por uno: cuando R8 sume a la versión cuál local, ese id no
     saldrá solo (cambio del 23-dic-2026: antes decía «el distrito», que R8 ya
     no guarda). Dice también si es igual al de hoy, sin mirar el local ni los
     ids de las opciones (guardar los cambia), y con el sueldo como importe:
     1300 y 1300.00 son iguales. `avisoHoy` dice una palabra: `a_la_vista`, `pausado`, `vencido`, `cerrado`,
     `corrigiendose`, `esperando_al_equipo`, `no_aprobado` o `retirado`.
     Nunca va cuántos reportes tuvo cada versión ni cuándo. Si la aceptada es
     la misma que la publicada, sale una sola vez, como publicada.
   - Dos marcas que la tabla nueva no puede dejar:
     - *Quién reportó.* Lo que pasa el tope guarda la cuenta y la hora en
       `control.reporte_contado_de_cuenta`, a propósito sin el aviso. Con los
       sellos de siempre, la fila nueva tendría la misma hora exacta y las dos
       se podrían juntar. Sus sellos guardan solo el día y nunca una cuenta,
       como los de `control.entrada_por_dia`.
     - *Que hay un reporte.* Una clave hacia `empleo.aviso_version` marcaría
       esa fila (`xmax`), que el negocio sí puede leer. No la lleva, como las
       otras tablas de reportes (`reporte-sin-marcas.test.ts`).
   - Se descartó: copiar el texto al caso, que son dos verdades de lo mismo.
     Sumar la versión a la clave de `control.reportes_del_dia`: cambia la clave
     de una tabla en uso y no sirve para la versión aceptada. Guardar la
     aceptada en `control.reporte_de_aviso`: quedaría al lado de la cuenta de
     quien reportó, y los que pasan el tope no tienen fila ahí.
   - Se rompe si: una versión la aceptó una sola persona. El equipo sabe que
     reportó alguien que postuló a esa versión, pero no quién: el caso nunca
     muestra postulaciones. Es lo que pide la especificación.

7. **Terminar el plazo para corregir no revive lo cerrado.**
   - Se decidió: retirar vacía `corregir_hasta` solo si todavía no llegó, con
     la hora de después de los candados (`clock_timestamp()`, como en
     `responder`): con la del inicio, un plazo que se cumplió mientras
     esperaba se borraría. Si ya pasó, se queda: quien esperaba ya lee «El
     aviso se cerró», y esa lectura sale de ahí (`empleo.postulacion_a_la_vista`).
   - Se descartó: vaciarlo siempre. Rosa leyó «El aviso se cerró» el lunes, el
     equipo retira el martes, y volvería a leer «Esperando respuesta», con su
     cupo ocupado otra vez.
   - Se rompe si: R8 cambia de dónde sale esa lectura. Lo vigila la prueba de
     esta ronda, que escribe `corregir_hasta` en la tabla porque R8 todavía no
     lo llena.

8. **Dos solicitudes, no una.**
   - Se decidió: primero cortar, después mostrar. La primera toca candados,
     reglas de la tabla y el vaciado de datos; la segunda, una tabla nueva, lo
     que lee el equipo y una pantalla. Entre las dos, el equipo ya puede
     retirar, aunque lea el texto de hoy. R34 sale de «La lista para abrir»
     cuando estén las dos.
   - Se descartó: una sola. Quien la revisa tendría que mirar a la vez las
     carreras y la pantalla, y un reparo a un texto frenaría el corte. El costo
     de partir es reemplazar dos veces `empleo.anotar_reporte`.
   - Se rompe si: Talento abre entre la primera y la segunda. Un negocio que
     cierra y borra la frase pasaría por honesto, y el equipo desestimaría.

## Pruebas

Primero cada prueba, que falla; después el código.

| Capa | Archivo | Casos |
|---|---|---|
| Base | `paquetes/base/pruebas/retirar-lo-que-ya-se-cerro.test.ts` (nuevo) | **RF-TAL-17:** con el aviso a la vista, pausado, vencido, cerrado, corrigiéndose, esperando y no aprobado al volver, el reporte pendiente se retira, el negocio recibe CV174 al leer, responder y escribir, no la ve en su lista, y la entrevista queda cancelada por Coddvisor sin contarle una cancelación. Igual si el reporte llega después del cierre, si la persona además bloqueó y si quien reportó pidió que la olviden. Desestimar un cerrado no cambia nada de lo que lee el negocio. Otro reporte a lo retirado se suma a su caso, también si es más grave; vuelto a la vista, abre uno nuevo. Con una sola aprobación vuelve, y lo de antes sigue cortado. **RF-TAL-23:** cerrar después del retiro no cambia el aviso ni su motivo; cerrar uno retirado, corregido y en espera sí lo cierra, como hoy; cerrar responde igual con reporte y sin él; retirar termina el plazo para corregir, y no revive lo que ya se leía cerrado |
| Base | `paquetes/base/pruebas/avisos-estados-imposibles.test.ts` | **RF-TAL-17 y RF-TAL-23:** escribiendo directo en la tabla, se rechazan un reporte pendiente de un retirado, un retiro con otro caso pendiente, dos retiros de la misma versión, un retirado a la vista, uno con plazo por venir, un caso que pasa a retirado con el aviso todavía a la vista, y un pendiente inactivo que se reactiva. Con los disparadores de carga apagados (`session_replication_role`), un retiro viejo entra después de un reporte pendiente de una versión nueva |
| Base | `paquetes/base/pruebas/trabajos.test.ts` | **RF-TAL-20:** cerrado hace 10 días y retirado hoy, o cerrado otra vez hoy, conserva su fecha y se vacía el día que ya tenía; vencido y retirado, desde que venció; vuelto a publicar, `cerrado_en` queda vacía. Las pruebas que envejecían `actualizado_en` envejecen `cerrado_en`, y la que lee el plan de la consulta espera el índice nuevo |
| Base | `paquetes/base/pruebas/reportar.test.ts` | **RF-TAL-17:** «un aviso que ya no está a la vista solo se desestima (CV054 al retirar)» cambia a «se retira igual», con su motivo escrito: lo que fijaba era la laguna |
| Base | `paquetes/base/pruebas/el-caso-dice-lo-que-se-reporto.test.ts` (nuevo, solicitud 2) | **RF-TAL-17:** cerrar y borrar la frase, y el caso la muestra y dice que cambió; vuelto a publicar limpio, quien postuló antes reporta y salen el texto que aceptó y el publicado; lo mismo pasado el tope del día; dos versiones reportadas, las dos; guardar sin cambiar nada no dice «cambió»; un caso de otro motivo no trae textos; nada de lo que entrega dice quién ni cuántos por versión; la fila de la versión no comparte hora con la de la cuenta que pasó el tope; con el local olvidado, los textos no traen distrito ni dirección |
| Base | `paquetes/base/pruebas/reporte-sin-marcas.test.ts` (solicitud 2) | **RF-TAL-17:** con `control.version_del_caso` en su lista, reportar tampoco cambia el `xmax` de la versión del aviso |
| Dos a la vez | `aplicaciones/servidor/pruebas/carreras/cerrar-y-retirar-a-la-vez.test.ts` (nuevo, PostgreSQL 17, dos conexiones, con `transaccionDetenida` de `pausa.ts`) | **RF-TAL-17 y RF-TAL-23,** cada una en los dos órdenes: cerrar y retirar dejan iguales el aviso, el motivo, las postulaciones cortadas y las entrevistas; guardar y retirar; publicar y retirar, con nada a la vista y todo cortado; dos personas del equipo que deciden distinto, donde vale la primera y la otra recibe CV054; reportar y retirar, sin un pendiente de más; reportar mientras se publica y se retira la versión siguiente: se suma al retirado, sin error |
| Dos a la vez | `aplicaciones/servidor/pruebas/carreras/resolver-y-cancelar-a-la-vez.test.ts` | **RF-TAL-17:** se suma el aviso cerrado: cancelar una entrevista mientras el equipo retira no se traba |
| Dos a la vez | `aplicaciones/servidor/pruebas/carreras/anonimizar-y-retirar-a-la-vez.test.ts` | **RF-TAL-20 y RF-TAL-17:** hasta hoy no se retiraba un cerrado mientras el trabajo lo vaciaba. Los dos terminan, sin trabarse |
| Dos a la vez | `aplicaciones/servidor/pruebas/carreras/vaciar-y-volver-a-publicar.test.ts` | **RF-TAL-20:** sigue pasando, con `cerrado_en` |
| Servidor | `aplicaciones/servidor/pruebas/avisos.test.ts` y `reportes.test.ts` | **RF-TAL-23:** cerrar un retirado responde 200 con `rechazado`. **RF-TAL-17:** el caso cumple el contrato con textos y sin ellos, y los sueldos llevan los decimales de su moneda |
| Pantalla | `aplicaciones/talento/pruebas-e2e/editar-aviso.e2e.ts` y `revision-de-avisos.e2e.ts` | **RF-TAL-23:** el negocio lee «Ya no hace falta cerrarlo». **RF-TAL-17:** el equipo abre un caso de un aviso cerrado y cambiado, lee la frase reportada y lo retira; al desestimar uno cerrado no lee «sigue a la vista» |

Los textos nuevos del equipo, para el catálogo:

| Cuándo | Texto |
|---|---|
| Cerrado | «El negocio ya cerró este aviso. Lo puede retirar igual.» |
| Pausado, vencido, corrigiéndose, en espera o no aprobado | «Este aviso no está a la vista ahora. Lo puede retirar igual.» |
| Título de un texto publicado | «Lo que se reportó» |
| Título de un texto aceptado, si es otro | «Lo que aceptó quien postuló y lo reportó» |
| El negocio lo cambió | «El negocio cambió el aviso después. Así está hoy.» |
| Botón, si no está a la vista | «Desestimar» |
| Resultado, si no está a la vista | «El reporte se desestimó. El aviso queda como estaba.» |

## Riesgos

- **Dos personas a la vez:** decisiones 2 y 3. Una lectura del negocio que
  empezó antes del retiro termina antes de él, como en R28. Un reporte que
  llega mientras el equipo retira espera el candado y se suma al retirado.
- **Sin internet o con la base lenta:** retirar es una sola transacción: ocurre
  entera o no ocurre. Repetir la misma decisión responde lo mismo. Repetir un
  cierre con su mismo `op_id` responde lo que respondió la primera vez y no
  toca nada. Un cierre que encontró el retiro no se anota: si se perdió la
  respuesta y el mismo pedido llega cuando el aviso ya se corrigió y espera,
  lo cierra, igual que hoy un pedido que llega tarde. Lo termina el `desde` de
  R8 (su T20). No se llama a ningún servicio de fuera.
- **Una persona sin ayuda:** quien revisa lee primero lo que se reportó, no el
  aviso limpio. El negocio que cierra tarde lee que ya no hace falta.
- **La migración sobre lo que ya existe:** traba al empezar
  `control.revision_del_equipo` y `empleo.aviso_publicado`, con
  `lock_timeout`. Llena `cerrado_en` antes de crear su disparador. Un reporte
  pendiente de un aviso ya retirado, que hoy puede existir, pasa a
  `estado = 'inactivo'`: sale de la cola, conserva sus reportes y no se le
  inventa una decisión. La cuenta de esos reportes se vacía ahí mismo: el
  trabajo solo la vacía si el caso se resolvió, y ese no se resolverá nunca.
  Talento no está abierto, así que no se espera ninguno.
- **Dos de las siete situaciones casi no pasan.** Un aviso solo espera o queda
  no aprobado *al volver* de un retiro, y ahí un reporte se suma al caso viejo.
  Con las funciones de hoy no se encontró cómo juntar una de las dos con un
  reporte pendiente: la prueba las siembra en la tabla, con un caso
  `primer_aviso` y una cara pública que no esté retirada, porque con
  `aviso_retirado` ya serían el estado que la base rechaza. Se cubren igual
  porque lo pide la especificación y sin eso el disparador frenaría el retiro.
- **Cuántas filas:** un aviso tiene unos pocos casos y unas pocas versiones.
  Las preguntas nuevas leen por `(negocio_id, aviso_id)` y por la clave de la
  cara pública. `control.version_del_caso` suma a lo más dos filas por versión
  y caso, aunque lleguen mil reportes.

## Lo que se cruza con otras rondas

- **R8 (cerrar con motivo, a medio construir):** la que llegue segunda parte
  de lo que dejó la primera. `cerrar_aviso` con motivo conserva la salida por
  retiro, y con ella no avisa a nadie. `exponer_aviso_hasta` pasa por
  `retirado_no_vuelve` sin cambios, porque trae una versión nueva. Su
  `el_proceso_sigue` ya mira los retiros.
- **R21 (olvidar un local, fila 30 de su plan, sin construir):** cierra todo
  aviso que no esté cerrado, también uno `rechazado`, con el mismo núcleo de
  `cerrar_aviso`. Ese núcleo conserva la salida por retiro: el retirado se
  queda `rechazado`, con su motivo y su cara pública ya cerrada, y no se
  cuenta como falla. Un reporte pendiente de un aviso que se cierra así sigue
  en la cola.
- **R27 (el pase del negocio, sin plan):** retira cada aviso, y tiene que dejar
  un caso retirado con su versión. Desde aquí, la base rechaza el pase si queda
  un reporte por resolver: el pase resuelve ese reporte como retirado con el
  motivo «Cambió el dueño del negocio», y si el aviso ya estaba retirado no lo
  retira otra vez. Qué caso crea para un aviso sin reporte lo decide su plan.
- **R28, T3 (#667, en revisión):** cuida la situación y el motivo de la
  postulación. Retirar no los cambia. Solo se cruza en la fecha de la
  migración, el candado y la foto.
- **R30 y R31:** usan la condición de la lista del negocio
  (`empleo.la_ve_el_negocio`), así que lo cortado sale de sus números y listas
  sin tocarlas.

## Qué no cambia

- Qué corta un retiro y para quién: `la_ve_el_negocio`,
  `retirada_por_el_equipo` y `trabar_postulacion_del_negocio` siguen igual.
- Lo que puede hacer el negocio mientras el equipo no decide.
- `guardar_aviso`, `publicar_aviso`, `exponer_aviso` y `bloquear_negocio`.
- Quién reporta, los topes, el orden de la cola y el cupo.
- Lo que lee la persona, y los plazos en días de RF-TAL-20.
- Un aviso cerrado sin reportes: el equipo no lo puede retirar.

## Skills y revisores

- `base-de-datos` para las dos migraciones; `ruta-de-api` para cerrar y el
  caso; `pantalla`, `sistema-de-diseno` y `design-taste-frontend` para la
  pantalla del caso; `textos` para los textos.
- `/revision-adversaria` en las dos solicitudes: permisos, datos personales y
  migraciones. `revisor-de-pantallas` en la segunda.
