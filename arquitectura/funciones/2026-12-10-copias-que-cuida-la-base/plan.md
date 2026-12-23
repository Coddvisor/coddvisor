# Plan: Copias que cuida la base

Autor: FE
Fecha: 2026-12-10
Aprobó: FE, 2026-12-10

Cómo se construye lo de `especificacion.md`. Las cifras salen de leer la foto de
`main` (`paquetes/base/foto/*.sql`), no de la base viva: el verificador nuevo
dará la lista exacta. Casi todo es de `empleo` y su plano `control`; `identidad`
solo recibe una clave. `nucleo` no cambia ni sus tablas ni sus funciones. No hay
tablas nuevas ni pantallas, y nada baja al teléfono.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| La regla nueva (BD-19) y su revisión, con la lista cerrada de copias pendientes y la de suscripciones | `02-base-de-datos.md`, `06-antes-de-unir.md`, `05-modulos.md`, `paquetes/base/verificador.ts` | BD-13 |
| Clase de cada copia en la explicación de su columna | migración `copias_regla` | BD-13 |
| Columna `cerrado_en` (foto) en `empleo.aviso_publicado`, y la anonimización que la usa | migración `lo_publico_cerrado_en` | RF-TAL-20 |
| Columna `establecimiento_id`, disparadores de situación, datos copiados, opciones y comprobación diferida de la cara pública | migración `lo_publico_al_instante` | RF-TAL-04, RF-TAL-07, RF-TAL-23 |
| Disparadores de `nucleo.tenant` y `nucleo.establecimiento`, escritos por `empleo` | misma migración | RF-TAL-04, RF-TAL-07 |
| Negocio y hora de la cancelación, amarrados a su entrevista | migración `cancelacion_del_negocio_amarrada` | BD-03, RF-TAL-14 |
| Reporte amarrado a su caso | migración `reportes_en_su_caso` | BD-03, RF-TAL-17 |
| Gravedad calculada al leer: `gravedad_del_caso`, `cola_del_equipo`, `reportar_aviso` | migración `gravedad_que_se_calcula` | RF-TAL-06, RF-TAL-17 |
| Cuenta de la invitación aceptada, y las cuatro copias sumadas (silencio, lectura, segundo paso, aviso de la postulación) | migración `copias_de_acceso` | BD-03 |
| Oficios del perfil revisados por la base | migración `oficios_del_perfil` | RF-TAL-08, RF-TAL-10 |
| Quitar la columna `gravedad` y su índice | migración aparte, con `-- contraer:` | RF-TAL-06 |

## Decisiones

1. **La cara pública se escribe sola desde el aviso.**
   - Se decidió: un disparador en `empleo.aviso` refleja la situación en la
     cara; otro, antes de escribir la cara, pone los datos copiados (nombre,
     distrito, país, puesto, tareas, oficio, experiencia, fechas) desde sus
     orígenes, como R11 con la postulación. Una comprobación diferida rechaza,
     al confirmar, una situación de la cara que no corresponde a la del aviso.
     La tabla de estados vive en `empleo.situacion_publica`.
   - Se descartó: una vista sobre tablas del negocio (la cara es común, BD-03);
     una clave a `aviso` (BD-03); corregir solo las cinco funciones (la próxima
     olvida); rechazar los datos copiados que manda quien escribe (se siguió a
     R11: la base los pone).
   - Se rompe si: nace un estado de aviso que `situacion_publica` no conoce
     (una prueba recorre los valores del `check`); una función corre con los
     disparadores apagados (el candado lo prohíbe); la transacción es de
     lectura repetible.
2. **La comprobación de situación es diferida.** `anotar_verificacion_de`
   escribe la cara antes que el aviso; una guardia inmediata la rompería.
   - Se descartó: reordenar esa función, que es cambiar lo que hace.
   - Se rompe si: alguien declara la comprobación inmediata.
3. **Un candado por negocio en todos los caminos.** Aviso, nombre y local toman
   `empleo.publicaciones|negocio`, el mismo de publicar y cerrar. Dos cambios a
   la vez se ponen en fila y los dos quedan. Las funciones internas que leen
   son volátiles, nunca estables, y leen el padre `for share` (lección de R11).
   - Se descartó: confiar en el orden de las operaciones.
   - Se rompe si: un camino nuevo escribe la cara sin el candado (lo prueba la
     carrera del motor real).
4. **El distrito sale del local de la versión publicada.** La cara guarda
   `establecimiento_id`, porque el contenido de la versión no guarda el local.
   (Nota del 23-dic-2026: cuando se una la solicitud 4 de R8, sí lo guardará.
   La columna de la cara sigue haciendo falta: las versiones de antes no lo tienen, y los
   disparadores buscan por ella.)
   - Se descartó: leer el local del borrador (cambiaría lo que ve el público).
   - Se rompe si: publicar de nuevo no actualiza el local de la cara.
5. **El núcleo no conoce a `empleo`.** Los disparadores de `nucleo.tenant`
   (`update of nombre`) y `nucleo.establecimiento` (`update of distrito,
   division_territorial`) los declaran y escriben funciones de `empleo`. Se
   cambia `05-modulos.md`: un módulo puede suscribirse al cambio de una tabla de
   un módulo del que depende, solo para escribir sus tablas. El verificador
   guarda la lista cerrada `SUSCRIPCIONES_A_OTRO_MODULO`, con su porqué por
   entrada y falla si falta o sobra una.
   - Se descartó: un registro dinámico en el núcleo (despacho con `EXECUTE` y
     permisos de dueño para un solo usuario); una cola de eventos (FE pidió
     «al instante»).
   - Se rompe si: otro módulo también quiere el nombre y la lista crece mucho;
     ahí conviene el registro.
6. **`cerrado_en` antes de reescribir caras cerradas.** La anonimización usa
   hoy `aviso_publicado.actualizado_en` como hora de cierre. El sello lo mueve
   en cada cambio, así que reescribir una cara cerrada atrasaría su retención
   (RF-TAL-20). Se agrega `cerrado_en` (foto), se rellena con el valor actual y
   la anonimización y su índice pasan a usarla, en una migración sin cambio de
   comportamiento y unida antes que la de la cara.
   - Se descartó: congelar `actualizado_en` (rompe el sello).
   - Se rompe si: algo reescribe `cerrado_en` después de cerrar.
7. **Cancelación: el negocio y la hora salen de la entrevista.** Clave
   compuesta `(entrevista_id, negocio_id)` y un disparador que pone la hora. La
   entrevista pasa a guardar `clock_timestamp()`, la misma hora de la fila de
   control; el sello de `resolver_revision` depende de ese reloj. Las columnas
   viejas se quedan.
   - Se descartó: clave sobre la hora (choca con filas viejas, inmutables);
     bajar la cancelación a `now()` (rompe el orden de la cola); quitar
     `cancelada_en`.
   - Se rompe si: hay cancelaciones viejas con horas distintas. La promesa rige
     desde la migración; el inventario solo avisa de ellas.
8. **Reporte en su caso.** Claves compuestas de `reporte_de_aviso`
   `(revision_id, negocio_id, aviso_publicado_id)` y de `reportes_del_dia`
   `(revision_id, aviso_publicado_id)` hacia `revision_del_equipo`.
   - Se descartó: un `check` sobre el motivo del caso (la especificación no lo
     promete).
   - Se rompe si: un caso de otra clase recibe reportes; ninguna clave lo ve y
     queda para quien aprueba.
9. **La gravedad se calcula al leer.** `empleo.gravedad_del_caso` toma la mayor
   gravedad del catálogo de motivos entre los que tiene el caso. `cola_del_equipo`
   y `reportar_aviso` (que decide si abre caso nuevo) la usan. La columna queda
   sin leerse ni escribirse, con su comentario cambiado, y se quita aparte.
   - Se descartó: guardar el código del motivo más grave (sigue siendo copia);
     un `check (gravedad = 0)` (rompería `resolver_revision` en casos viejos).
   - Se rompe si: la cola con miles de casos pendientes pasa de lo medido (ver
     Riesgos).
10. **Las cuatro copias sumadas por clave.** `control.postulacion_vista
    (postulacion_id, negocio_id)`, `control.segundo_paso_dado (sesion_id,
    cuenta_id)`, `empleo.postulacion (opcion_publicada_id, aviso_publicado_id)`,
    `identidad.invitacion (tenant_id, membresia_id, cuenta_que_acepto)`. La fila
    de `empleo.silencio` toma su cuenta de su postulación por disparador,
    leyéndola `for share`.
    - Se descartó: dejarlas en la lista pendiente (decidirían acceso sin
      amarre).
    - Se rompe si: alguna vez cambia `membresia.cuenta_id`; la clave lo rechaza,
      y es lo que se quiere.
11. **Oficios del perfil.** Un disparador exige que cada oficio que no estaba
    en la fila anterior exista en `empleo.oficio` con estado activo. Los que ya
    estaban se quedan aunque se retiren.
    - Se descartó: una tabla puente con clave (mueve el vaciado de RF-TAL-16 y
      pide cambiar pruebas; la especificación pidió dejar la lista junta).
    - Se rompe si: algún día se busca por oficio; entonces se revisa.
12. **Cómo se declara una copia.** La explicación de la columna (BD-13) lleva
    una etiqueta: `[copia amarrada de x.y.z por clave n]`, `[... por
    disparador t.n]`, `[foto de x.y.z]`, `[copia para mostrar de x.y.z]` o
    `[propio]`. El verificador revisa que la etiqueta esté bien escrita, que el
    origen exista, que la clave sea válida y haga corresponder las columnas, que
    el disparador exista y esté encendido, que una copia para mostrar no esté en
    un `check`, índice, política ni clave, y que no haya copia sin declarar por
    dos redes: la forma (clave hacia otra tabla con columna del mismo nombre y
    tipo, sin contar sellos ni `estado` ni `situacion`) y la palabra («copia
    de/del» sin etiqueta). Lo que no ve lo revisa quien aprueba con una pregunta
    nueva en 06.
    - Se descartó: exigir una sola red (la forma halla 2 de las 5 primeras
      copias; la palabra halla las otras).
    - Se rompe si: una copia con otro nombre, sin clave y sin la palabra. Lo
      mira quien aprueba.
13. **La regla entra con deuda a la vista.** Para no apilar solicitudes, el
    verificador trae `COPIAS_PENDIENTES`, con la solicitud que arregla cada
    entrada. Cada solicitud quita las suyas; la revisión falla si una entrada ya
    cumple. La última la deja vacía.
    - Se descartó: unir la regla con todo arreglado (una solicitud enorme).
    - Se rompe si: una entrada queda sin dueño; la revisión la nombra.
14. **Antes de amarrar, se inventaría.** Cada migración de amarre empieza con un
    bloque que cuenta las filas que ya incumplen y falla con la cuenta y un
    ejemplo; corre entera o no corre. Nadie ejecuta SQL a mano.
    - Se descartó: corregir filas dentro de la migración.
    - Se rompe si: la base real tiene filas sucias; un administrador decide y la
      corrección va en una migración nueva.
15. **«Dieciocho reglas» pasa a diecinueve donde habla de las bases de
    `paquetes/base`** (`CLAUDE.md`, `bases/LEEME.md`, la cabecera de 02, que
    además corrige la lista de lo que revisa el verificador nuevo). Se quedan en
    dieciocho los lugares que hablan del verificador de `sistema/`; en `sistema/`
    BD-19 la revisa quien aprueba.

## Migraciones, en orden

Todas después de la última de `main` (hoy `puerta_del_negocio`), con la fecha
que toque al abrir cada solicitud. Cada `create or replace function` lleva
`-- reemplaza:` y conserva su firma.

1. `copias_regla`: comentarios de columna con su clase. Sin cambio de esquema.
2. `lo_publico_cerrado_en`.
3. `lo_publico_al_instante`.
4. `cancelacion_del_negocio_amarrada`.
5. `reportes_en_su_caso`.
6. `gravedad_que_se_calcula`.
7. `copias_de_acceso`.
8. `oficios_del_perfil`.
9. Aparte, mucho después, con `-- contraer:`: quitar `gravedad` y su índice.
   Antes, la prueba de «basura en la columna» pasa y al menos una versión corrió
   en producción sin leerla ni escribirla.

## Pruebas

Cada prueba nombra su código. Primero la que falla, después el código mínimo.

| Archivo | Qué prueba | Código |
|---|---|---|
| `paquetes/base/pruebas/reglas.test.ts` | Cada caso de la regla hace fallar la revisión y su control pasa: copia sin declarar, clave ausente o sin validar, disparador ausente o apagado, copia para mostrar en un índice, «copia de» sin etiqueta, entrada pendiente que ya cumple; y toda copia de la base dice su clase | BD-13, BD-03 |
| `paquetes/base/pruebas/lo-publico-al-instante.test.ts` | Cerrar, pausar o retirar con un `UPDATE` directo deja la cara correcta; poner la cara visible a mano con el aviso cerrado se rechaza al confirmar; cambiar el nombre cambia todos los avisos, abiertos y cerrados; persona natural sigue sin nombre; mudar el local cambia el distrito de la versión publicada y no el de un borrador; puesto, tareas y opciones son los de la versión publicada; cambiar el nombre no atrasa la anonimización; toda situación del aviso tiene su situación pública; los disparadores están encendidos y la aplicación no ejecuta sus funciones | RF-TAL-04, RF-TAL-07, RF-TAL-20, RF-TAL-23, BD-14 |
| `paquetes/base/pruebas/cancelacion-del-negocio.test.ts` | Una cancelación a nombre de otro negocio se rechaza; la hora es la de la entrevista; el orden por reloj de la cola se mantiene | RF-TAL-14, BD-03 |
| `paquetes/base/pruebas/reportes-en-su-caso.test.ts` y ajuste de `reportar.test.ts` | Un reporte no entra al caso de otro aviso ni de otro negocio; la cola ordena con la gravedad de hoy; con basura puesta en `gravedad`, la cola y `reportar_aviso` no cambian; la lectura de la gravedad en `reportar.test.ts` pasa por la función calculada (la misma promesa, otra puerta) | RF-TAL-06, RF-TAL-17 |
| `paquetes/base/pruebas/copias-de-acceso.test.ts` | Aceptar otra vez con otra cuenta se rechaza y con la misma se responde igual; silencio toma la cuenta de su postulación; las tres claves sumadas rechazan lo ajeno | BD-03, RNF-SEG-01 |
| `paquetes/base/pruebas/oficios-del-perfil.test.ts` | La base rechaza un oficio nuevo no activo aunque lo mande otra función; un perfil con oficio retirado se sigue guardando | RF-TAL-08, RF-TAL-10 |
| `paquetes/base/pruebas/copias-migracion.test.ts` | Cada migración de amarre falla con la cuenta y un ejemplo si hay filas sucias, y no cambia nada | BD-03 |
| `aplicaciones/servidor/pruebas/carreras/copias-de-lo-publico-a-la-vez.test.ts` | Motor real: el negocio cambia su nombre mientras el equipo cierra el aviso, en los dos órdenes, y la cara queda con el nombre nuevo y cerrada; control sin el candado deja el nombre viejo; cambiar el local mientras se publica de nuevo deja el distrito nuevo; dos reportes y una resolución a la vez dejan cada reporte en su caso | RF-TAL-04, RF-TAL-07, RF-TAL-17 |

«Las pruebas de hoy pasan sin cambios» tiene una excepción dicha a la vista:
`reportar.test.ts` leía la columna `gravedad` y pasa a leer la gravedad
calculada. Es la misma promesa, no una prueba debilitada.

## Riesgos

- **Dos personas a la vez.** El candado por negocio pone en fila los cambios de
  la cara; la carrera de nombre y cierre está en las pruebas. Un bloqueo mutuo
  fuera del candado lo corta PostgreSQL y el cambio falla cerrado.
- **Costo de reescribir caras.** Un negocio tiene unas 36 caras en tres años
  (1 aviso al mes) o unas 360 con 10 al mes. Cambiar un nombre es unas 2 000
  sondas por índice, decenas de milisegundos, a lo sumo una vez al año por
  negocio. Mientras dura, cerrar o publicar un aviso de ese negocio espera.
- **Filas en tres años** (100 000 negocios, 1 aviso al mes): `aviso_publicado`
  3,6 millones; `aviso_version` y `opcion_publicada` unas 7 millones cada una;
  reportes y cancelaciones, miles a decenas de miles. Ninguna lista nueva sale
  sin límite.
- **La cola.** Calcular la gravedad recorre los motivos (unos diez) por caso
  pendiente: con 5 000 casos pendientes son unas 100 000 sondas, estimación que
  se mide con 5 000 casos y 600 reportes cada uno antes de unir S5. Si no
  alcanza, plan B: guardar el código del motivo más grave como copia amarrada
  por disparador.
- **Filas viejas.** Hoy la base de Talento no existe; amarrar antes cuesta
  menos. El inventario cuida el resto.
- **Datos sucios que frenan el despliegue.** Una migración de amarre que falla
  deja sin aplicar a las que dependan de ella; por eso cada solicitud es
  independiente en datos y solo se ordena por fecha.
- **Sin internet.** Nada baja al teléfono hoy. Para el futuro, BD-19 vale
  también ahí: el teléfono escribe el original, la base pone la copia al subir
  y rechaza la amarrada que no cuadre. Se anota en la skill `sin-conexion`.
- **Una persona sin ayuda.** Los errores nuevos de la base llevan su código y
  su mensaje en español de usted en el catálogo de textos.
- **Un segundo país.** Nada fijo: que el RUC sea de persona natural sale de
  `control.verificacion_negocio`, y los plazos de `empleo.politica`.

## Qué no cambia

- Ninguna pantalla, ruta ni firma pública de una función.
- `nucleo`: ni sus tablas ni sus funciones.
- Lo que ya está amarrado (decimales de importes, hijos de la postulación de
  R11, índice de accesos) y las fotos de la especificación.
- Lo que aceptó quien ya postuló.
- Nada se vuelve configurable: la clase de una copia es una regla de la base y
  la tabla de estados del aviso es la de un documento. Siguen siendo datos la
  gravedad de cada motivo, los topes de reportes y los plazos de anonimizar.
- La base de `sistema/` (64 tablas): la regla la revisa quien aprueba.

## Skills y revisores

Skills: `base-de-datos` (cada migración), `sin-conexion` (solo la nota),
`textos` (los errores nuevos) y `personalizacion` (para confirmar que nada
nuevo es del negocio). Subagente `revisor-de-base` con cada migración y
`/revision-adversaria` en S3, S4, S5 y S6, que tocan tablas, permisos y
migraciones.

## Solicitudes, sin apilar

Cada una sale de `main` con la anterior unida; el plan va primero.

- **S0:** el plan (especificación, plan y tareas).
- **S1:** BD-19 y su revisión, con `COPIAS_PENDIENTES` y la lista de
  suscripciones, el cambio de `05`, `06`, 02 y los recuentos, y la migración 1.
- **S2:** `cerrado_en`.
- **S3:** la cara al instante, con nombre y distrito. Si el revisor lo pide, se
  parte en «situación» y «nombre y distrito».
- **S4:** la cancelación del negocio.
- **S5:** reportes en su caso y gravedad calculada.
- **S6:** copias de acceso y oficios.
- **S7:** quitar la columna `gravedad`, aparte y con `-- contraer:`.

Cada una corre `pnpm verificar` en la raíz y `npm run verificar` en `sistema/`.
