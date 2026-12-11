# Plan: acceso entre sistemas del equipo de Coddvisor

Autor: FE
Fecha: 2026-12-11
Aprobó: FE, 2026-12-11

Sale de la especificación de esta carpeta y del informe del subagente
`arquitecto`. Todo lo que dice «hay que confirmar» está en «Riesgos».

## Lo que se construye

Todo es del módulo `identidad`. No nace un módulo nuevo. `empleo` cambia una
sola puerta.

| Qué | Dónde | Cubre |
|---|---|---|
| Una migración nueva, `20261217090000_acceso_entre_sistemas.sql` (después de la última, `20261216090000`), con `migraciones.candado.json` y `foto/*.sql` al día | `paquetes/base/migraciones/` | RF-NEG-12, RF-TAL-06 |
| `control.equipo_coddvisor` gana `sistema`, `origen` (`piso` o `pedido`) y `pedido_id`, con índice único parcial `(cuenta_id, sistema)` de lo activo. Lo que existe hoy queda como `origen = piso` y `sistema = talento`. Un disparador rechaza todo cambio de una fila del piso y todo alta de piso con una cuenta abierta | `paquetes/base/` | RF-TAL-06, RF-NEG-12 |
| Catálogos `identidad.sistema_del_equipo`, `identidad.rol_del_equipo` (con `ofrecible_por_pedido`) y `identidad.permiso_de_rol_del_equipo`, y el permiso grave `identidad.administrar_equipo_de_coddvisor` para pedir, decidir y suspender | `paquetes/base/`, `modulos/identidad/` | RF-NEG-12 |
| `control.pedido_de_acceso`: su ciclo de vida va en `situacion`, no en `estado` (pendiente del destino, pendiente de la persona, aceptado, rechazado por el destino, rechazado por la persona, vencido, cerrado) | `paquetes/base/` | RF-NEG-12 |
| `control.anotacion_del_equipo` (libro: solo se anexa, solo identificadores) y `control.operacion_del_equipo` (el número de operación de cada pedido) | `paquetes/base/` | RF-NEG-12 |
| Reglas como datos en `identidad.regla`: vencimiento (7 días), tope por día y sistema (10), espera tras rechazo (24 horas), retención (2 años) | `paquetes/base/` | RF-NEG-12 |
| Puertas de identidad: `pedir_acceso`, `decidir_pedido`, `suspender_en_todos`, `responder_pedido`, y las lecturas `pedidos_del_equipo`, `accesos_de`, `personas_del_equipo`, `mis_accesos` | `paquetes/base/`, `modulos/identidad/` | RF-NEG-12, RNF-SEG-01 |
| `portero.abrir_equipo_de(llave, cuenta, sesion, sistema)`: función nueva, la de tres parámetros se queda. El sistema lo pone la aplicación que monta identidad, nunca la solicitud | `paquetes/base/`, `modulos/identidad/servidor/` | RF-NEG-12 |
| `empleo.revisar_equipo` pide un acceso vigente al sistema `talento` | `modulos/empleo/` | RF-TAL-06 |
| Fase nueva de `anonimizar_vencidos` para la retención: pedidos a `eliminado` y sin rol de origen; las anotaciones quedan solo con números | `modulos/empleo/`, `modulos/identidad/` | RF-NEG-12 |
| Ocho rutas bajo `/api/equipo/accesos` y `/api/cuenta/accesos`, con contratos públicos versionados; el cuerpo de pedir es estricto y no tiene campo de origen | `modulos/identidad/servidor/`, `aplicaciones/servidor/` | RF-NEG-12 |
| Pantallas Solicitudes y Mis accesos, con «Suspender en todos» dentro de la ficha de cada persona. Solo componentes del catálogo | `aplicaciones/talento/src/rutas/` | RF-NEG-12 |
| Textos con claves `identidad.equipo.accesos.*` y `identidad.errores.*` | `paquetes/textos/catalogo/es-PE/` | RF-NEG-12 |
| Los requerimientos: RF-NEG-12 ya corregido y RF-TAL-06 con su piso. La página `identidad.md` suma su apartado nuevo | `arquitectura/` | RF-NEG-12, RF-TAL-06 |

## Decisiones

1. **Todo vive en `identidad`.**
   - Se decidió: la generalidad («cualquier sistema») sale de datos (los catálogos de sistemas y de roles), no de un módulo.
   - Se descartó: un módulo «acceso». Tendría que leer tablas de identidad, lo que prohíbe la regla 1 de `05-modulos.md`.
   - Se rompe si: aparece un tercer producto con su propio dueño de cuentas. Entonces las cuentas dejan de ser compartidas y esto se rehace.

2. **Los accesos por pedido son filas de la misma tabla del equipo, con la marca `origen`** (decisión de FE, 2026-12-11).
   - Se decidió: las funciones de hoy (segundo paso, olvidar a una persona) siguen valiendo sin reescribirse.
   - Se descartó: una tabla aparte para lo que entra por pedido. Obliga a reescribir cinco funciones y deja dos fuentes de verdad.
   - Se rompe si: el verificador o BD-15 no aceptan quitar el `check` de los roles. Entonces se usa la tabla aparte, y es lo primero que se comprueba.

3. **El piso fijo lo protege la base, no solo el código.** Un disparador rechaza cambiar una fila del piso y crear una con una cuenta abierta.
   - Se decidió: así ni un error en una puerta puede quitar a la fundadora ni al administrador.
   - Se descartó: confiar en que las puertas no toquen esas filas.
   - Se rompe si: hay que cambiar el piso a mano. Se hace con una migración, que es lo que pide RF-TAL-06.

4. **El origen del pedido lo pone el servidor.** `EntradaDeLaAplicacion` gana un campo `sistema`, constante de la aplicación que monta identidad. La base lo valida contra el catálogo y lo firma como el resto del contexto.
   - Se descartó: aceptar el origen del cuerpo. Cualquiera podría declararse otro sistema.
   - Se rompe si: hay un solo portero con una sola llave y un servidor se compromete: podría declararse otro sistema. El endurecimiento (una llave por sistema) es aditivo y queda anotado, pero hoy no hay separación criptográfica.

5. **Sin cadenas, en dos lugares.** `pedir_acceso` rechaza a quien tiene `origen = pedido`, y los roles que se ofrecen por pedido no llevan el permiso de administrar.
   - Se descartó: una sola barrera. Un error en una dejaría la cadena abierta.

6. **Una tabla propia de pedidos**, no `identidad.invitacion`, porque esa es de un negocio y lleva el correo.

7. **Vence al leer o al escribir, no con un trabajo.** `pedir_acceso` marca como vencidos los pendientes vencidos de esa pareja antes de crear el nuevo. Es el precedente de RF-TAL-15.
   - Se rompe si: se necesita avisar a la persona de un vencimiento. Entonces hace falta un trabajo.

8. **Un solo permiso grave para pedir, decidir y suspender.** Separarlo después obliga a migrar roles.

9. **La persona da el segundo paso al aceptar si ya tiene su app, o la anota si no la tiene** (decisión de FE, 2026-12-11). Sin esto, una cuenta de Google robada podría aceptar un acceso sola.

10. **Retención de 2 años sin borrar** (decisión de FE, 2026-12-11): los pedidos pasan a `eliminado` y sin rol de origen; las anotaciones quedan con números y sin persona. La historia se vuelve anónima pasados 2 años, y lo confirma `revisor-privacidad`.

11. **El tope del día cuenta por sistema de origen, sobre una ventana móvil de 24 horas**, no por día de calendario, para no atarlo a una zona horaria. Se toma bajo el candado del sistema.

12. **Nada baja al teléfono.** Es administración y es en línea. No pasa por la skill `sin-conexion`.

## Pruebas

Cada prueba nombra su código. Primero la de la base, luego las puertas, luego las rutas y al final las pantallas.

| Prueba | Cubre | Dónde |
|---|---|---|
| El origen que ve el destino lo puso el servidor; un cuerpo con origen falso da 400 | RF-NEG-12 | `paquetes/base/pruebas/acceso-entre-sistemas.test.ts`, `aplicaciones/servidor/pruebas/acceso-entre-sistemas.test.ts` |
| Aceptar sin segundo paso no se acepta | RF-NEG-12 | ídem |
| Sin la aceptación de la persona no entra; con su app, da el código; sin app, la anota | RF-NEG-12 | ídem |
| La persona entra con el rol elegido, no con el de origen; un rol que no se ofrece por pedido se rechaza | RF-NEG-12 | ídem |
| Sin cadenas, por la puerta y por el permiso del rol | RF-NEG-12 | ídem |
| El mismo número de operación dos veces deja uno; con otros datos da error | RF-NEG-12 | ídem |
| Tope por día, vencimiento a los 7 días y repetir un vencido de inmediato | RF-NEG-12 | ídem |
| Espera de 24 horas tras un rechazo, y un pedido nuevo después | RF-NEG-12 | ídem |
| «Suspender en todos» cierra todo menos el piso, anota quién y no se aplica a uno mismo | RF-NEG-12, RF-TAL-06 | ídem |
| Un cambio directo a una fila del piso lo rechaza el disparador | RF-TAL-06 | `paquetes/base/pruebas/acceso-entre-sistemas.test.ts` |
| Toda decisión y suspensión queda anotada con quién y cuándo | RF-NEG-12 | ídem |
| Un contexto de negocio no puede pedir ni decidir; no hay ruta de negocio | RF-NEG-12, RNF-SEG-01 | ídem |
| Pedido para una persona sin cuenta o sin acceso en el origen no se acepta | RF-NEG-12 | ídem |
| Retención: pedidos a `eliminado` sin rol de origen; anotaciones solo con números | RF-NEG-12 | ídem |
| Dos aceptaciones a la vez, doble envío y suspender contra aceptar | RF-NEG-12 | `aplicaciones/servidor/pruebas/carreras/acceso-entre-sistemas-a-la-vez.test.ts` |
| La cola de Talento exige un acceso vigente a `talento`; un acceso a otro sistema no la abre; el piso sigue entrando | RF-TAL-06 | `modulos/empleo/pruebas/` |
| El sistema del pedido nunca sale de la solicitud (prueba estática) | RF-NEG-12 | `aplicaciones/servidor/pruebas/` |
| Las pantallas, con textos por clave y sin valores fijos | RF-NEG-12 | `aplicaciones/talento/pruebas/` |

Se actualizan las pruebas que insertan en `control.equipo_coddvisor`: siguen valiendo con los valores por defecto.

## Riesgos

- **Dos aceptaciones a la vez** (dos administradores, o la persona y un administrador): candado por `(cuenta, destino)` y la fila del pedido bloqueada. Una gana; la otra repite o responde que ya se resolvió. Si el candado falla, hay dos accesos para una cuenta.
- **Doble envío:** el número de operación toma su candado antes de leer.
- **Tope del día:** se cuenta bajo el candado del sistema. Sin él, dos pedidos a la vez pasarían el tope.
- **Suspender contra aceptar:** las dos toman el candado de la persona, con el orden de R6.
- **Olvidar contra aceptar:** la aceptación toma el mismo candado que la limpieza. Si no, se podría olvidar a quien se acaba de aceptar.
- **Cuenta robada:** sin la app de códigos, quien robe la cuenta podría aceptar y anotar su propia app. Lo cierra la decisión 9 solo si la persona ya tenía la app; queda anotado para la revisión adversaria.
- **Sin ningún segundo sistema real:** hoy solo existe Talento, y `sistema` no tiene aplicación ni roles. Ningún pedido cruza de verdad en producción hasta que haya otro. Las pruebas usan un sistema de ensayo del catálogo. Hay que confirmar con FE.
- **Cómo entran las filas del piso en una base real:** no hay ningún alta en las migraciones, solo en pruebas y en `aplicaciones/talento/pruebas-e2e/servidor.ts`. Poner correos en un repositorio público no es aceptable. Probable salida: una ceremonia del migrador con el valor en un secreto del entorno. Esto bloquea cambiar RF-TAL-06 y se resuelve en la primera tarea.
- **Quitar una restricción de roles:** hay que confirmar que BD-15 y el verificador lo permiten. Si no, la decisión 2 pasa a la tabla aparte.
- **Una función nueva que pregunta por el permiso del equipo** entra por el verificador con su porqué y la aprobación de un administrador (`02-base-de-datos.md`, «Lo grave»). No se leyó el verificador por dentro: se comprueba al implementar.
- **Una persona que nunca usó un programa de gestión:** ve «Todavía no usa el código de su app» en vez de jerga, y cada rechazo dice qué hacer (por ejemplo, invitarla con el enlace).
- **Sin internet o con un servicio caído:** todo es en línea. Si falla la base, el pedido no se crea ni se acepta; nada queda a medias, porque cada operación ocurre entera o no ocurre.
- **Escala:** crece con las personas del equipo, no con los negocios. Hay índices parciales por `(cuenta_id, sistema)`, por situación abierta y para contar el tope del día.

## Qué no cambia

- Lo que ve el equipo en Talento (D4: no ve postulaciones, salvo las de un aviso reportado).
- `empleo.cola_del_equipo`, `empleo.leer_caso` y `empleo.resolver_revision`. Solo cambia lo que exige `revisar_equipo`.
- El segundo paso: sus rutas, su cifrado y sus intentos.
- Invitar a un integrante de un negocio. El enlace de hoy sigue valiendo para quien no tiene cuenta.
- La tabla de dependencias entre módulos (`05-modulos.md`).
- El sitio público y su panel `/equipo/` (fase B), y los equipos de los negocios clientes.
- Las migraciones aceptadas: solo se agrega una.

## Skills y revisores

- Skills: `base-de-datos` (migración, catálogos, disparadores, puertas), `ruta-de-api`, `personalizacion` (qué es dato y qué no se apaga), `textos`, `pantalla`, `sistema-de-diseno`, `design-taste-frontend`, `modulo` (solo la página de `identidad.md`), `implementar` y `validar`.
- Revisores: `revisor-de-base`, `revisor-concurrencia`, `revisor-estados-imposibles`, `revisor-privacidad`, `revisor-de-pantallas` y `revisor-reglas-del-proyecto`.
- Pide `/revision-adversaria`: toca segundo paso, permisos, datos personales, una tabla nueva y una migración.
