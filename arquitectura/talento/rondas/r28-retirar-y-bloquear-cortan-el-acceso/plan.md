# R28 Retirar y bloquear cortan el acceso: el plan

Autor: FA
Fecha: 2026-12-20

> Aprobó: pendiente. Falta aprobar primero la especificación. El plan sigue
> la opción recomendada de cada duda; si se elige otra, cambia lo que dice
> esa duda y nada más.

Una sola solicitud de código. Cada hallazgo se comprobó en el código de
`main` del 20-dic-2026, en la foto de la base (`paquetes/base/foto/empleo.sql`
y `control.sql`):

- `empleo.resolver_revision`, al retirar, deja el aviso `rechazado`, cierra
  su cara pública y cancela sus entrevistas vigentes, con las postulaciones
  del aviso trabadas (`for update`). Nada más. El caso guarda cuándo se
  resolvió (`resuelto_en`, la hora en que empezó su transacción), pero no qué
  versión del aviso se retiró.
- `empleo.postular` no traba la cara pública del aviso: una postulación que
  leyó el aviso visible antes de que el retiro confirme entra después, y el
  retiro no la trabó porque todavía no existía.
- `empleo.trabar_postulacion_del_negocio`, que usan responder, escribir y
  leer mensajes, proponer, cancelar una entrevista y el contacto, solo mira la
  situación de la postulación, nunca la del aviso ni si hubo un retiro.
  `empleo.dia_de_cada_postulacion` (la que usa `leer_postulaciones`),
  `empleo.postulaciones_del_aviso` y `empleo.seguimiento_de_postulacion`
  tampoco.
- `empleo.escribir_mi_mensaje` (la persona escribe) mira el bloqueo y la
  situación de la postulación, pero no el retiro (duda 4).
- `empleo.postular` revisa edad, perfil, integrante, versión, repetida y
  cupo, pero nunca `empleo.negocio_bloqueado`. Las lecturas del negocio
  tampoco lo miran: solo las puertas que escriben (CV080).
- `empleo.postulacion` no tiene un disparador sobre `situacion` ni
  `motivo_codigo`. Los únicos que cambian la situación son `responder` y
  `retirar_postulacion`, que consultan `empleo.transicion`, y
  `vaciar_postulacion` (olvidar), que la pasa a `olvidada` sin consultarlo y
  conserva el motivo. El catálogo no trae «Me interesa» → «Para la próxima»
  ni → «Esta vez no».

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| **La versión retirada queda en el caso:** una columna nueva `numero_de_version_retirada` en `control.revision_del_equipo`, con su comentario, que `resolver_revision` llena al retirar con la versión que tenía la cara pública del aviso en ese momento. Una regla de la tabla la ata a la situación: llena si y solo si el caso es `retirada_por_el_equipo`. Los casos retirados que ya existan se rellenan en la misma migración con la versión más alta de sus reportes, antes de poner la regla | Una migración nueva, en la carpeta de migraciones de la base de Talento: hoy `paquetes/base/migraciones/`; si el paso 7 (#578) ya se unió, la que ese paso le dé a Talento. Fecha posterior a la última de `main` al rebasar. `-- reemplaza: empleo.resolver_revision` | RF-TAL-17 |
| **Una sola pregunta para el retiro:** `empleo.retirada_por_el_equipo(p_negocio, p_aviso, p_numero_de_version)` dice si el equipo retiró ese aviso en esa versión o en una posterior. Lee `control.revision_del_equipo` con el índice que ya existe sobre `(negocio_id, aviso_id)` | La misma migración | RF-TAL-17 |
| **Retirar corta:** `trabar_postulacion_del_negocio` frena con un código nuevo («aviso retirado por el equipo») cuando la postulación es de una versión retirada. Esa revisión va en una sentencia aparte, después de trabar la fila, para que vea el retiro que la hizo esperar. `seguimiento_de_postulacion` frena con el mismo código. `dia_de_cada_postulacion` deja fuera esas postulaciones, y `leer_postulaciones`, cuando alguna pedida es de una versión retirada, frena con el código nuevo antes de contar. `postulaciones_del_aviso` no las lista | La misma migración, con `-- reemplaza:` de cada función | RF-TAL-17, RF-TAL-10 |
| **La persona tampoco escribe a un aviso retirado** (duda 4, a): `escribir_mi_mensaje` frena con un código nuevo («conversación cerrada por el retiro») | La misma migración | RF-TAL-17 |
| **Bloquear frena postular:** `postular` frena con un código nuevo («la persona bloqueó a este negocio») si `negocio_bloqueado(cuenta, negocio del aviso)`, antes de tocar el cupo | La misma migración, `-- reemplaza: empleo.postular` | RF-TAL-13 |
| **Bloquear esconde lo enviado:** `postulaciones_del_aviso` no lista las postulaciones de una cuenta que bloqueó al negocio; `dia_de_cada_postulacion` (y con ella `leer_postulaciones`), `seguimiento_de_postulacion`, `mensajes_del_negocio` y `responder` responden CV064, como a una retirada. Las puertas que escriben (`escribir_mensaje_del_negocio`, `proponer_entrevista`) siguen con CV080, como hoy (duda 5, a). `contacto_de_postulacion` y `cancelar_entrevista_del_negocio` no cambian: bloquear ya cancela o da por realizada cada entrevista vigente de ella con ese negocio, y sin una aceptada no hay contacto | La misma migración | RF-TAL-13, RF-TAL-10 |
| **La base cuida el ciclo:** un disparador `ciclo` antes de insertar o cambiar `situacion` o `motivo_codigo` de `empleo.postulacion`. Al nacer: `enviada` y sin motivo. Si ni la situación ni el motivo cambian, pasa. Al cambiar: el par (antes, después) existe activo en `empleo.transicion`; si el paso pide motivo, lo trae (CV066); si no lo pide, el motivo no cambia. La única excepción es pasar a `olvidada`, que hace olvidar desde cualquier situación sin tocar el motivo. Fuera de eso, CV065, el mismo código que ya usan responder y retirar | La misma migración | RF-TAL-12 |
| **El servidor dice el hecho:** los tres códigos nuevos en `problema.ts`, con 409, y su respuesta descrita en las rutas que los pueden dar | `modulos/empleo/servidor/problema.ts`, `rutas-de-postulaciones.ts` | RF-TAL-13, RF-TAL-17 |
| **Los tres textos:** `talento.errores.aviso_retirado_por_el_equipo`: «Nuestro equipo retiró este aviso. Sus postulaciones ya no se pueden abrir.»; `talento.errores.conversacion_cerrada_por_retiro`: «Nuestro equipo retiró este aviso: la conversación quedó cerrada.»; y `talento.errores.usted_bloqueo_al_negocio`: «Usted bloqueó a este negocio. No puede postular a sus avisos.» | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-13, RF-TAL-17 |
| **Las pantallas** muestran esos textos con el mensaje de error que ya tienen; no se dibuja nada nuevo | `aplicaciones/talento/src/rutas/` (postular, la conversación de la persona y las postulaciones del negocio) | RF-TAL-13, RF-TAL-17 |
| **Los requerimientos:** RF-TAL-12, RF-TAL-13 y RF-TAL-17 con su regla y sus casos nuevos, en su propio commit | `arquitectura/talento/RF-TAL.md` | — |
| **La foto de la base** | `pnpm candado` y `pnpm foto` | — |

## Decisiones

1. **El retiro se ancla en la versión del aviso, guardada en el caso.**
   - Se decidió: al retirar, el caso guarda qué versión de la cara pública
     se retiró; una postulación queda cortada si es de esa versión o de una
     anterior. Cada vez que el aviso vuelve a publicarse nace una versión
     nueva (`publicar_aviso` suma una), así que lo nuevo se lee y lo de antes
     no.
   - Se descartó: comparar la hora de la postulación con `resuelto_en`, que
     proponía la primera versión de este plan. Falla con una postulación que
     entra mientras el retiro está en curso: su hora es posterior a
     `resuelto_en` (la hora en que empezó la transacción del retiro), el
     retiro no la trabó porque todavía no existía, y quedaría abierta para el
     negocio retirado. También se descartó mirar solo
     `empleo.aviso.situacion = 'rechazado'`: el corte duraría lo que tarda el
     negocio en volver a publicar (dudas, 1, b). Y una tabla aparte de cortes
     por aviso, que también serviría al pase de R27: hoy sumaría una tabla
     para un camino que todavía no está aprobado.
   - Se rompe si: otro camino retira un aviso sin dejar su caso con la
     versión, por ejemplo el pase de un negocio de R27 («Cambió el dueño del
     negocio»), que pide justamente que lo enviado antes del pase no lo lea
     la dueña nueva. R27 tiene que dejar un caso resuelto con su versión, o
     mover la pregunta a una tabla de cortes que usen los dos. La prueba
     «retirar por cualquier camino corta» se escribe con la función de hoy y
     la usa R27.
2. **Bloquear esconde en lo que lee el negocio, no en lo que escribe.**
   - Se decidió: las lecturas y responder ven la postulación como retirada
     (CV064); escribir y proponer siguen con CV080 (duda 5, a).
   - Se descartó: ponerlo en `trabar_postulacion_del_negocio`, que lo
     cubriría todo de una vez. Cambiaría CV080 por CV064 en escribir y
     proponer, y con eso los casos de RF-TAL-13 que ya pasan y la prueba de
     carrera `bloquear-y-proponer-a-la-vez`. Es la opción b de la duda 5.
   - Se rompe si: una puerta nueva del negocio lee la postulación sin pasar
     por estas. La prueba de la revisión adversaria recorre todas las puertas
     del negocio con un bloqueo y un retiro.
3. **Postular a un negocio bloqueado se rechaza antes del cupo.**
   - Se decidió: revisar el bloqueo después de encontrar el aviso y antes de
     contar el cupo. Así no gasta cupo ni deja fila.
   - Se descartó: revisarlo al final, junto a la inserción: daría el mismo
     resultado, pero Rosa leería primero «cupo lleno» cuando la razón real es
     el bloqueo.
   - Se rompe si: postular y bloquear llegan a la vez y la postulación entra
     primero. No hay fuga: la decisión 2 la esconde igual; queda un cupo
     ocupado hasta vencer.
4. **El ciclo lo cuida un disparador que lee el catálogo, no una regla
   escrita.**
   - Se decidió: el disparador lee `empleo.transicion`: cuando el catálogo
     sume «Me interesa» → «Para la próxima», el paso queda permitido solo.
   - Se descartó: una regla `check` con los nombres de las situaciones.
     Fijaría en la tabla lo que hoy es un dato del catálogo, y sumar un paso
     pediría otra migración.
   - Se rompe si: una migración futura apaga el disparador o cambia
     `situacion` como dueña de la tabla. La prueba del ciclo corre sobre la
     base ya migrada, así que lo detecta en la solicitud que lo haga. Tampoco
     sabe quién da el paso (persona o negocio): el catálogo lo dice, pero el
     disparador no lo ve. Eso lo siguen cuidando `responder` y
     `retirar_postulacion`; el disparador cuida el par.

## Pruebas

Primero cada prueba, que falla; después el código.

| Capa | Archivo | Casos |
|---|---|---|
| Base | `paquetes/base/pruebas/retirar-corta-el-acceso.test.ts` (nuevo) | RF-TAL-17: retirado un aviso con una postulación en «Me interesa», el negocio recibe el código nuevo al leer la copia, responder, escribir, leer mensajes y ver el seguimiento, y su lista del aviso ya no la trae; vuelto a publicar y aprobado, lo de antes sigue cerrado y una postulación nueva se lee; un caso desestimado no corta nada; la persona no escribe en la conversación (duda 4, a). Retirar y escribir a la vez: el mensaje entra antes o no entra. Retirar y postular a la vez: la postulación que entra queda cortada. La regla de la tabla rechaza un caso retirado sin versión y uno no retirado con versión |
| Base | `paquetes/base/pruebas/bloqueo-y-su-postulacion.test.ts` | RF-TAL-13: bloqueado el negocio, postular a otro aviso suyo se rechaza con el código nuevo y el cupo no cambia; la otra postulación que ya tenía no sale en la lista del negocio ni se lee (CV064); escribir y proponer siguen con CV080 |
| Base | `paquetes/base/pruebas/ciclo-de-la-postulacion.test.ts` (nuevo) | RF-TAL-12: con permiso de la puerta, pasar una retirada a «Me interesa» se rechaza (CV065); poner un motivo en «Me interesa», también; «Esta vez no» sin motivo, CV066; un paso del catálogo pasa; olvidar desde cualquier situación pasa y conserva el motivo; responder, retirar y olvidar siguen como hoy |
| Servidor | `aplicaciones/servidor/pruebas/postulaciones.test.ts` | Los tres códigos llegan como 409 con su clave de texto y cumplen el contrato |
| Revisión adversaria | `paquetes/base/pruebas/` | Toda puerta del negocio que recibe un id de postulación frena con un retiro y con un bloqueo |

## Riesgos

- **Dos personas a la vez:** retirar traba las postulaciones del aviso
  (`for update`) y `trabar_postulacion_del_negocio` también, así que retirar
  y escribir no se cruzan; la revisión del retiro va en una sentencia aparte
  para leer lo que ya se confirmó. Una postulación que entra mientras el
  retiro está en curso no se traba, pero lleva la versión que se retiró y
  queda cortada (decisión 1). Leer la copia no traba: una lectura que empezó
  antes del retiro termina antes de él, y eso se acepta.
- **Sin internet o con la base lenta:** no cambia nada; los pasos siguen
  siendo una operación entera con su `op_id`.
- **Una persona sin ayuda:** Rosa lee por qué no puede postular y por qué ya
  no puede escribir, y el negocio por qué ya no abre las postulaciones;
  ningún mensaje dice «algo falló». El negocio que vuelve a publicar ve que
  las postulaciones de antes ya no están en la lista: lo leyó al intentar
  abrirlas después del retiro.
- **Lo que ya existe:** el disparador no revisa las filas de hoy. Antes de
  unir, la prueba de la migración comprueba con datos sembrados que ninguna
  postulación de hoy queda en un estado que el disparador no deje salir. El
  relleno de la versión en casos ya retirados usa la versión más alta de sus
  reportes; Talento no está abierto, así que la base real no tiene casos de
  personas reales que dependan de eso.
- **Cuántas filas:** un caso de retiro por aviso, unos pocos en toda la vida
  de un aviso; la pregunta lee el índice `(negocio_id, aviso_id)`. Ni con un
  millón de postulaciones pesa.

## Lo que se cruza con otras rondas

- **R27 (el pase del negocio):** retira cada aviso por un camino sin caso de
  reporte. Ver la decisión 1, «Se rompe si».
- **R30 (enterarse a tiempo, en revisión):** sus números para el negocio
  tienen que dejar fuera, además de lo retirado y lo olvidado, lo cortado por
  un retiro y lo escondido por un bloqueo; si no, la cuenta delata el
  bloqueo. La duda 5 se decide junto con ella.
- **R31 (buscar y ver todo, en revisión):** la página con todos los avisos de
  un negocio sigue mostrándole a Rosa los avisos del negocio que bloqueó;
  con esta ronda, lo sabe al intentar postular (fuera de alcance de la
  especificación).
- **Paso 7 (#576, #578):** decide en qué carpeta vive la migración y cuál es
  su candado y su foto.

## Qué no cambia

- Lo que ve la persona en Mis postulaciones y en una postulación, salvo que
  no puede escribir en la conversación de un aviso retirado (duda 4).
- Reportar, también desde una postulación con el negocio bloqueado.
- Cerrar un aviso (RF-TAL-23) y pausar un negocio (RF-TAL-35).
- El cupo y sus 10 días (RF-TAL-15).
- Los códigos CV080 y CV081.
- La lista pública de avisos.

## Skills y revisores

- `base-de-datos` para la migración, la columna, el disparador y la foto;
  `ruta-de-api` para los tres códigos; `textos` para los tres mensajes.
- `/revision-adversaria` antes de marcar lista la solicitud de código: toca
  privacidad.
