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
  su cara pública y cancela sus entrevistas vigentes. Nada más.
- `empleo.trabar_postulacion_del_negocio`, que usan responder, escribir y
  leer mensajes, proponer, cancelar y el contacto, solo mira la situación de
  la postulación, nunca la del aviso ni si hubo un retiro.
  `empleo.dia_de_cada_postulacion` (la que usa `leer_postulaciones`),
  `empleo.postulaciones_del_aviso` y `empleo.seguimiento_de_postulacion`
  tampoco.
- `empleo.postular` revisa edad, perfil, integrante, versión, repetida y
  cupo, pero nunca `empleo.negocio_bloqueado`. Las lecturas del negocio
  tampoco lo miran: solo las puertas que escriben (CV080).
- `empleo.postulacion` no tiene un disparador sobre `situacion` ni
  `motivo_codigo`. El catálogo `empleo.transicion` lo consultan solo
  `responder` y `retirar`. El catálogo no trae «Me interesa» → «Para la
  próxima» ni → «Esta vez no».

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| **Una sola pregunta para el retiro:** `empleo.retirada_por_el_equipo(p_negocio, p_aviso, p_enviada_en)` dice si el equipo retiró ese aviso por un reporte después de que llegó esa postulación. Lee `control.revision_del_equipo` (motivo de entrada `reporte`, situación `retirada_por_el_equipo`, `resuelto_en` posterior a `enviada_en`), con el índice que ya existe sobre `(negocio_id, aviso_id)`. No suma columnas: el caso resuelto ya guarda cuándo se retiró (Dudas, 1) | Una migración nueva en `paquetes/base/migraciones/`, con fecha posterior a la última de `main` al rebasar | RF-TAL-17 |
| **Retirar corta:** `trabar_postulacion_del_negocio` frena con un código nuevo («aviso retirado por el equipo») cuando la postulación es de antes del retiro. Esa revisión va en una sentencia aparte, después de trabar la fila, para que vea el retiro que la hizo esperar. `dia_de_cada_postulacion`, `seguimiento_de_postulacion` y `postulaciones_del_aviso` usan la misma pregunta y frenan con el mismo código | La misma migración, con `-- reemplaza:` de cada función | RF-TAL-17, RF-TAL-10 |
| **Bloquear frena postular:** `postular` frena con un código nuevo («la persona bloqueó a este negocio») si `negocio_bloqueado(cuenta, negocio del aviso)`, antes de tocar el cupo | La misma migración, `-- reemplaza: empleo.postular` | RF-TAL-13 |
| **Bloquear esconde lo enviado:** `postulaciones_del_aviso` no lista las postulaciones de una cuenta que bloqueó al negocio; `dia_de_cada_postulacion` (leer la copia), `seguimiento_de_postulacion`, `mensajes_del_negocio` y `responder` responden CV064, como a una retirada. Las puertas que escriben (`escribir_mensaje_del_negocio`, `proponer_entrevista`) siguen con CV080, como hoy | La misma migración | RF-TAL-13, RF-TAL-10 |
| **La base cuida el ciclo:** un disparador `ciclo` antes de insertar o cambiar `situacion` o `motivo_codigo` de `empleo.postulacion`. Al nacer: `enviada` y sin motivo. Al cambiar: el par (antes, después) existe activo en `empleo.transicion`; si el paso pide motivo, lo trae (CV066); si no lo pide, el motivo no cambia. La única excepción es pasar a `olvidada`, que hace olvidar desde cualquier situación. Fuera de eso, CV065, el mismo código que ya usan responder y retirar | La misma migración | RF-TAL-12 |
| **El servidor dice el hecho:** los dos códigos nuevos en `problema.ts`, con 409, y su respuesta descrita en las rutas que los pueden dar | `modulos/empleo/servidor/problema.ts`, `rutas-de-postulaciones.ts` | RF-TAL-13, RF-TAL-17 |
| **Los dos textos:** `talento.errores.aviso_retirado_por_el_equipo`: «Nuestro equipo retiró este aviso. Sus postulaciones ya no se pueden abrir.» y `talento.errores.usted_bloqueo_al_negocio`: «Usted bloqueó a este negocio. No puede postular a sus avisos.» | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-13, RF-TAL-17 |
| **Las pantallas** muestran esos textos con el mensaje de error que ya tienen; no se dibuja nada nuevo | `aplicaciones/talento/src/rutas/` (postular y las postulaciones del negocio) | RF-TAL-13, RF-TAL-17 |
| **Los requerimientos:** RF-TAL-12, RF-TAL-13 y RF-TAL-17 con su regla y sus casos nuevos, en su propio commit | `arquitectura/talento/RF-TAL.md` | — |
| **La foto de la base** | `pnpm candado` y `pnpm foto` | — |

## Decisiones

1. **El retiro se lee del caso del equipo, no de una columna nueva.**
   - Se decidió: preguntar a `control.revision_del_equipo` si hay un retiro
     resuelto después de que llegó la postulación.
   - Se descartó: mirar solo `empleo.aviso.situacion = 'rechazado'`. Es lo
     más simple, pero el corte duraría lo que tarda el negocio en volver a
     publicar (Dudas, 1, opción b). Y una columna `retirado_en` en
     `empleo.aviso`: guardaría dos veces lo que el caso ya dice.
   - Se rompe si: otro camino retira un aviso sin dejar su caso, por ejemplo
     el pase de un negocio de R27 («Cambió el dueño del negocio»). R27 lo
     tiene que hacer con un caso resuelto, o sumar su motivo de entrada a esta
     pregunta. La prueba «retirar por cualquier camino corta» se escribe con
     la función de hoy y la usa R27.
2. **Bloquear esconde en lo que lee el negocio, no en lo que escribe.**
   - Se decidió: las lecturas y responder ven la postulación como retirada
     (CV064); escribir y proponer siguen con CV080.
   - Se descartó: ponerlo en `trabar_postulacion_del_negocio`, que lo
     cubriría todo de una vez. Cambiaría CV080 por CV064 en escribir y
     proponer, y con eso los casos de RF-TAL-13 que ya pasan y la prueba de
     carrera `bloquear-y-proponer-a-la-vez`.
   - Se rompe si: una puerta nueva del negocio lee la postulación sin pasar
     por estas cuatro. La prueba de la revisión adversaria recorre todas las
     puertas del negocio con un bloqueo y un retiro.
3. **Postular a un negocio bloqueado se rechaza antes del cupo.** Así no
   gasta cupo ni deja fila. Si postular y bloquear llegan a la vez y la
   postulación entra, la decisión 2 la esconde igual: no hay fuga, solo un
   cupo ocupado hasta vencer.
4. **El ciclo lo cuida un disparador que lee el catálogo, no una regla
   escrita.** Una regla `check` con los nombres de las situaciones fijaría en
   la tabla lo que hoy es un dato del catálogo, y sumar un paso pediría otra
   migración. El disparador lee `empleo.transicion`: cuando el catálogo sume
   «Me interesa» → «Para la próxima», el paso queda permitido solo.
   - Se rompe si: una migración futura apaga el disparador o cambia
     `situacion` como dueña de la tabla. La prueba del ciclo corre sobre la
     base ya migrada, así que lo detecta en la solicitud que lo haga.

## Pruebas

Primero cada prueba, que falla; después el código.

| Capa | Archivo | Casos |
|---|---|---|
| Base | `paquetes/base/pruebas/retirar-corta-el-acceso.test.ts` (nuevo) | RF-TAL-17: retirado un aviso con una postulación en «Me interesa», el negocio recibe el código nuevo al leer la copia, responder, escribir, leer mensajes y ver el seguimiento, y su lista del aviso también; vuelto a publicar y aprobado, lo de antes sigue cerrado y una postulación nueva se lee; un caso desestimado no corta nada. Retirar y escribir a la vez: el mensaje entra antes o no entra |
| Base | `paquetes/base/pruebas/bloqueo-y-su-postulacion.test.ts` | RF-TAL-13: bloqueado el negocio, postular a otro aviso suyo se rechaza con el código nuevo y el cupo no cambia; la otra postulación que ya tenía no sale en la lista del negocio ni se lee (CV064); escribir y proponer siguen con CV080 |
| Base | `paquetes/base/pruebas/ciclo-de-la-postulacion.test.ts` (nuevo) | RF-TAL-12: con permiso de la puerta, pasar una retirada a «Me interesa» se rechaza (CV065); poner un motivo en «Me interesa», también; «Esta vez no» sin motivo, CV066; un paso del catálogo pasa; olvidar desde cualquier situación pasa; responder, retirar y olvidar siguen como hoy |
| Servidor | `aplicaciones/servidor/pruebas/postulaciones.test.ts` | Los dos códigos llegan como 409 con su clave de texto y cumplen el contrato |
| Revisión adversaria | `paquetes/base/pruebas/` | Toda puerta del negocio que recibe un id de postulación frena con un retiro y con un bloqueo |

## Riesgos

- **Dos personas a la vez:** retirar traba las postulaciones del aviso
  (`for update`) y `trabar_postulacion_del_negocio` también, así que retirar
  y escribir no se cruzan; la revisión del retiro va en una sentencia aparte
  para leer lo que ya se confirmó. Leer la copia no traba: una lectura que
  empezó antes del retiro termina antes de él, y eso se acepta.
- **Sin internet o con la base lenta:** no cambia nada; los pasos siguen
  siendo una operación entera con su `op_id`.
- **Una persona sin ayuda:** Rosa lee por qué no puede postular y el
  negocio por qué ya no abre las postulaciones; ningún mensaje dice
  «algo falló».
- **Lo que ya existe:** el disparador no revisa las filas de hoy. Antes de
  unir, la prueba de la migración comprueba con datos sembrados que ninguna
  postulación de hoy queda en un estado que el disparador no deje salir.
- **Cuántas filas:** un caso de retiro por aviso, unos pocos en toda la vida
  de un aviso; la pregunta lee el índice `(negocio_id, aviso_id)`. Ni con un
  millón de postulaciones pesa.

## Qué no cambia

- Lo que ve la persona en Mis postulaciones y en una postulación.
- Reportar, también desde una postulación con el negocio bloqueado.
- Cerrar un aviso (RF-TAL-23) y pausar un negocio (RF-TAL-35).
- El cupo y sus 10 días (RF-TAL-15).
- Los códigos CV080 y CV081.
- La lista pública de avisos.

## Skills y revisores

- `base-de-datos` para la migración, el disparador y la foto; `ruta-de-api`
  para los dos códigos; `textos` para los dos mensajes.
- `/revision-adversaria` antes de marcar lista la solicitud de código: toca
  privacidad.
