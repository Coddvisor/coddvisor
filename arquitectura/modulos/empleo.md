# Módulo `empleo`: Coddvisor Talento

Estado: **página antes del código** (6-dic-2026), como pide la skill `modulo`
y `../bases/05-modulos.md`, «Cuándo nace un módulo nuevo». Es la propuesta
`../talento/propuestas/talento-modulo-empleo.md` traducida al monorepo nuevo y
recortada a la ola 5, con las correcciones del plan del 6-dic-2026
(`../talento/propuestas/talento.md`, «Lo que se decidió el 6 de diciembre de 2026:
construir Talento de verdad»). Donde las dos digan distinto, vale esta página
para el monorepo nuevo.

El módulo se llama `empleo`, el término del negocio. «Talento» es un texto de
la marca, y si cambia, el módulo no cambia. Lo que pide está en
`../talento/RF-TAL.md`.

## Qué resuelve

Que un negocio con RUC publique un aviso de trabajo con el sueldo a la vista,
que una persona postule desde su celular y que los dos sepan siempre en qué va
la postulación. Tiene tres lados:

- **Quien busca trabajo**: su perfil rápido, sus postulaciones, su
  conversación, su entrevista y olvidarse.
- **Quien busca gente**: sus avisos y sus opciones, a quienes le postulan y los
  tres toques (Me interesa, Para la próxima y Esta vez no).
- **El equipo de Coddvisor**: la cola con el primer aviso de cada negocio y
  los avisos reportados (decisión D4).

## De quién depende y quién depende de él

| Usa a | Para qué |
|---|---|
| `nucleo` | La empresa y el local (de ahí sale la dirección del aviso), el sueldo mínimo y su regla de conversión (`nucleo.parametro_legal`, leído con la fecha de publicar), el distrito (`nucleo.division_territorial`), el importe y la cuenta |
| `identidad` | Abrir el negocio al publicar por primera vez, saber qué integrante actúa y con qué permiso, y el equipo de Coddvisor |
| `configuracion` | Los derechos del plan: publicaciones al mes, lecturas al día y opciones por aviso |

**Nadie usa a `empleo`.** `identidad` y `configuracion` no saben que existe.
Fila nueva en la tabla de `../bases/05-modulos.md` (6-dic-2026):

| Módulo | Qué resuelve | Usa a |
|---|---|---|
| `empleo` | Avisos, postulaciones y la cola del equipo de Coddvisor Talento | nucleo, identidad, configuracion |

Lo que es de un país (el sueldo mínimo y su conversión por hora, día o
semana, la edad mínima de ley, el ubigeo, los oficios, las unidades de pago y
si un RUC está activo y habido) llega de `paquetes/paises/pe` y de catálogos
con vigencia. `empleo` no importa el paquete del país: el puerto
`ConsultaDeIdentificadorTributario` lo conecta `aplicaciones/servidor`, y
dependency-cruiser lo revisa.

## Sus tablas en la ola 5

Lo del negocio vive dentro del negocio. Lo de la persona es de la clase
`persona` (`../bases/02-base-de-datos.md`, cambio del 6-dic-2026): seguridad
por fila forzada por `nucleo.cuenta_actual()`, con sellos y `version`. Lo
público se lee sin entrar a ningún negocio.

Del negocio:

| Tabla | Clase | Qué guarda |
|---|---|---|
| `empleo.aviso` | `negocio` | El aviso: el puesto, las tareas, el local (con clave foránea), el oficio, su `version` y `vence_en`, que reemplaza al trabajo de cierre |
| `empleo.aviso_opcion` | `negocio` | Cada opción: el sueldo bruto (`nucleo.importe` con su moneda), la unidad de pago y el oficio con clave foránea, las horas y los días por semana (las horas caben en los días) y cuántas personas busca |
| `empleo.aviso_version` | `libro` | Cada versión publicada del aviso: lo que aceptó la persona al postular |
| `empleo.pregunta_del_aviso` | `negocio` | Las preguntas del aviso, solo del catálogo de preguntas permitidas |
| `empleo.publicacion_usada` | `libro` | Una fila por publicación o renovación, con su fecha y su plan |
| `empleo.lectura_del_dia` | `negocio` | El cupo de lecturas: única por negocio y día, y es la fila que se traba al leer |
| `empleo.terminos_aceptados_por_negocio` | `libro` | La parte de los términos que aceptó el negocio, con quién y cuándo: una por versión, y vale para todos sus integrantes (desde R21) |

De la persona (clase `persona`):

| Tabla | Qué guarda |
|---|---|
| `empleo.perfil_postulante` | El perfil: lo que la persona escribe y, desde R45, lo que elige de las listas de su país (abajo, «El perfil a toques»). Ningún negocio lo lee |
| `empleo.postulacion` | Una por aviso público y cuenta: la copia de lo enviado, las versiones del aviso y del consentimiento, su `situacion` de un catálogo, su `version` y `vence_en`. Apunta al aviso público, no al aviso del negocio |
| `empleo.postulacion_evento` | Cada paso, por una transición del catálogo. No es libro: se vacía al olvidar |
| `empleo.mensaje` | La conversación, desde Me interesa (decisión D2). No es libro: se vacía al olvidar |
| `empleo.entrevista` | Las citas, en el local o por llamada. Una vigente por postulación, con un índice único parcial |
| `empleo.celular_visto` | Cada vez que el negocio vio el celular: la persona lo ve en Mis postulaciones (decisión del 7-dic-2026) |
| `empleo.silencio` | Si la persona silenció una conversación. El negocio no lo sabe |
| `empleo.bloqueo` | El negocio que la persona bloqueó: ya no le escribe, no le propone entrevistas ni ve sus postulaciones, y ella no postula a sus avisos (desde R28) |
| `empleo.postulacion_vista` | Quién leyó cada postulación, cuándo y por qué puerta. La escribe la puerta de lectura antes de entregar |
| `empleo.terminos_aceptados` | La parte de los términos que aceptó cada persona, y cuándo: una por versión. Al olvidarla queda sin su cuenta y eliminada (desde R21) |
| `empleo.operacion_de_persona` | Las operaciones ya hechas por la persona, con su `op_id` y solo el identificador del resultado. Al olvidarla queda el `op_id` sin su cuenta, para no volver a hacer un pedido de antes |

Del plano de control:

| Tabla | Qué guarda |
|---|---|
| `control.verificacion_negocio` | Cómo se verificó el RUC del negocio y cuándo. Sin DNI |
| `control.revision_del_equipo` | La cola del equipo: el primer aviso de cada negocio, el negocio que cancela demasiadas entrevistas aceptadas, los reportes y el aviso retirado que se vuelve a publicar, con su resolución, su gravedad (la del motivo más grave de sus reportes, para ordenar la cola) y su segundo paso. Un aviso retirado guarda además qué versión se retiró (desde R28). El que se vuelve a retirar al restaurar una copia lleva el motivo `retirado_al_restaurar`, que el equipo no puede elegir, y no dice quién (R21) |
| `control.direccion_verificada` | La marca del equipo de Coddvisor sobre la dirección de un local: revisada o revocada, con quién y cuándo, y la huella de la dirección que vio, firmada con el secreto de la base. Solo se anexa. La que se vuelve a quitar al restaurar una copia dice que sale de ahí (`al_restaurar`), y es la única que nace sin quién; vale la última, y solo si la dirección no cambió ni una consulta del RUC posterior la dejó sin valor. Quién marcó se vacía con el plazo de lo anotado, y la huella, al borrar la dirección del local. Sin ella, la primera entrevista es por llamada |
| `control.cancelacion_del_negocio` | Cada entrevista aceptada que un negocio canceló, sin datos de la persona: cuenta las cancelaciones de la política sin recorrer postulaciones, que son de la persona |
| `control.reporte_de_aviso` | Los reportes, con su motivo de una lista cerrada (`empleo.motivo_de_reporte`) y el caso de la cola al que se sumaron. Sin IP ni texto libre; la cuenta de quien reportó solo cuenta su tope y se vacía al olvidarla. El equipo nunca la ve |
| `control.version_del_caso` | Qué versiones del aviso tocaron los reportes de un caso (R34): la que estaba a la vista y, si reportó quien postuló, la que aceptó. Solo se anexa. Sin quién, sin cuántos y con el día, nunca la hora |
| `control.mensaje_a_coddvisor` | Lo que alguien con cuenta le escribió a Coddvisor desde «Mi cuenta» (R39): su asunto, de una lista cerrada (`empleo.asunto_de_mensaje`), y su texto. El texto no cambia; solo se responde o se vacía. La cuenta y el texto se vacían al olvidarla y a su plazo |
| `control.reportes_del_dia` | Los reportes de un aviso pasado el tope del día (`talento.reportes_por_aviso_al_dia`): solo se cuentan por motivo, sin fila propia, para que una avalancha no llene la base; su motivo sube igual la prioridad del caso |
| `control.visita_por_hora` | Cuántas visitas tuvo Talento en cada hora del día del país, por tipo de página, origen y equipo (R13): solo suma, sin guardar a quién, qué aviso ni el instante de una visita |
| `control.reporte_contado_de_cuenta` | De lo que solo se contó pasado el tope del aviso, si vino de una cuenta: la cuenta y la hora, para que cuente en el tope de la cuenta (`talento.reportes_por_cuenta_al_dia`), y el `op_id`, para no contarlo otra vez si se repite. Sin aviso, motivo ni IP; la cuenta se vacía al olvidarla y, pasado el día, con el trabajo `anonimizar_vencidos` |
| `control.intento_de_revisar_ruc` | Cuándo el trabajo `revisar_ruc` planeó por última vez consultar el RUC de cada negocio: uno cuyo país no tiene consulta, o cuya consulta no responde, va al final de la fila y no tapa a los demás |
| `control.respuesta_del_negocio` | Cómo responde cada negocio (RF-TAL-65): el porcentaje, los días y si es «Responde rápido», una fila por negocio. La cifra la pone solo el trabajo `medir_respuestas`; borrar la dirección la vacía. No guarda cuántas personas. La aplicación no la lee: con un RUC de persona, el número es de su dueño |
| `control.padron_bloque` | El padrón de la SUNAT: 2 bits por número de RUC (no existe, activo y habido, no habido, de baja), en bloques de 8 KB. Ni nombres ni direcciones. De ningún negocio; lo escribe solo la carga de cada día |
| `control.padron_carga` | Cada carga del padrón: de qué fecha es, hasta cuándo vale, su huella y cuántas filas trajo |
| `control.olvido` | Solo el identificador resumido de cada cuenta o local olvidado y cuál de los dos es, para volver a olvidarlo después de restaurar una copia. Solo se anexa. Hoy vive solo dentro de la base: guardarla también fuera llega con el resto de R21 |
| `control.acceso_retirado` | Cada vez que alguien dejó de poder leer lo de quienes postulan, o de escribirles (R21): una membresía suspendida, de baja o sin rol, un lugar del equipo cerrado, una postulación retirada, una entrevista cancelada, un bloqueo, un aviso que el equipo retiró o una dirección que dejó de dar por verificada. Solo el identificador resumido, cómo quedó y el día, para volver a quitarlo después de restaurar una copia. De un aviso no dice por qué se retiró: su id es público. Lo anotan disparadores de `identidad`, `control` y `empleo`, y solo se anexa |

Lo público (clase `comun`, con un rol de solo lectura):

| Tabla | Qué guarda |
|---|---|
| `empleo.aviso_publicado` | La cara pública: sin la dirección exacta y sin el negocio. Con su país, su distrito, su oficio, su fecha y un índice de texto en español sin tildes |

Catálogos: `empleo.transicion`, `empleo.motivo` (lista cerrada),
`empleo.asunto_de_mensaje` (lista cerrada),
`empleo.unidad_de_pago`, `empleo.oficio`, `empleo.pregunta_permitida`,
`empleo.consentimiento_version` (el texto, con vigencia, y si deja enviar lo que
se elige de las listas),
`empleo.terminos_version` (los términos, por parte y por país, con vigencia),
`empleo.opcion_de_perfil` (las seis listas del perfil, por país) y
`empleo.requisito` con `empleo.requisito_de_oficio` (lo que un aviso puede pedir
y una persona puede decir que sabe hacer, por país, y en qué oficios sale).

Quedan fuera de la ola: las notas del negocio, las opiniones, los sellos, la
relación laboral, el descarte anticipado, el primer día y el CV.

## Las políticas

- Lo del negocio, por `nucleo.tenant_actual()`. Lo de la persona, por
  `nucleo.cuenta_actual()`.
- El rol del servidor no tiene `SELECT` sobre `empleo.postulacion` para el
  negocio. Lo revisa el verificador del catálogo.
- Nada baja al teléfono: el registro del módulo declara sus streams vacíos.
- Deuda con señal: el camino para particionar `empleo.postulacion_vista` (hoy
  CV032 lo rechaza) se hace antes de 20 millones de filas. (Cambio del
  17-dic-2026: antes iba antes de abrir.)

## Su puerta pública

| Puerta | Quién la llama | Qué hace |
|---|---|---|
| `empleo.publicar_aviso`, `empleo.renovar_aviso`, `empleo.cerrar_aviso` y `empleo.vista_del_cierre` (cerrar, con su motivo: «Cerrar con motivo», abajo) | Un integrante con permiso para publicar, con su negocio abierto | En una sola transacción: revisa el RUC, el sueldo de cada opción contra el mínimo vigente y la publicación del plan (trabando y contando), anexa la publicación usada y escribe `empleo.aviso_publicado` con una función definer. El primer aviso del negocio queda en la cola del equipo; también uno que nunca salió y que el equipo ya había retirado antes de restaurar una copia (R21) |
| `empleo.corregir_identificador_tributario` | La dueña principal, con su negocio abierto (R29) | Con el candado de publicaciones del negocio: quien corrige dice qué RUC vio y, si el del negocio abierto ya no es ese, CV116 y no cambia nada, antes de mirar lo demás. Si nunca envió un aviso a publicar (`empleo.publicacion_usada`, que solo se anexa; CV114), llama a la de identidad y anota la operación. Repetida con su `op_id` se compara con lo que pidió esa vez (CV051). Desde ahí, publicar, anotar una consulta y saber si es persona jurídica solo creen en una consulta del RUC posterior a la corrección |
| `empleo.leer_postulaciones` | Un integrante con permiso para revisar | Definer, con un rol propio sin BYPASSRLS y `search_path = pg_catalog, pg_temp` (BD-14). En la misma transacción revisa el permiso, traba `empleo.lectura_del_dia`, descuenta, anota la vista y entrega la copia con el número de la postulación, nunca el de la cuenta, y «cumple la edad», nunca la fecha de nacimiento |
| `empleo.postular`, `empleo.retirar_postulacion` | La persona, con `portero.abrir_persona` | Revisa la edad mínima, el cupo y que el aviso siga público; guarda la copia y sus versiones. Retirar recibe lo que la persona vio (desde R8): si ya cambió, responde cómo está |
| `empleo.responder` | Un integrante con permiso para revisar | Los tres toques, solo por las transiciones del catálogo y con un motivo que el aviso respalda. Desde Me interesa, cancela la entrevista vigente en la misma operación (desde R8), y solo la que vio quien responde: manda su id y su versión, o que no vio ninguna, y si cambió, CV076 (RF-TAL-14, 23-dic-2026). Lo que ya se lee cerrado no recibe respuesta (CV094) |
| `empleo.celular_de_postulacion` (hasta el 23-dic-2026, `empleo.contacto_de_postulacion`, que queda solo para el servidor publicado y se quita en otra migración) | Un integrante con permiso para revisar | La que entrega el celular, con la entrevista aceptada y hasta las horas de la política. Dice hasta cuándo se puede ver y la hora en que lo entregó, para que la pantalla deje de mostrarlo a tiempo (RF-TAL-11, 23-dic-2026) |
| `empleo.escribir_mensaje` | La persona o un integrante | Desde Me interesa, con el aviso de no escribir datos sensibles |
| `empleo.proponer_entrevista`, `empleo.aceptar_entrevista`, `empleo.cancelar_entrevista` | El negocio y la persona | Una cita vigente por postulación. Al aceptar se liberan el celular y la dirección. La primera es por llamada, salvo el local verificado de una persona jurídica (CV170, CV171); se mira otra vez al aceptar, y si la marca dejó de valer, la persona no ve la dirección (`direccionPorRevisar`) |
| `empleo.verificar_direccion_del_local` | El equipo de Coddvisor, con la parte «cola» abierta | Marca o revoca la dirección de un local de una persona jurídica (CV172 si es persona natural). Verificar pide la huella que el caso entregó (CV173 si la dirección cambió). Repetir lo mismo no anexa |
| `empleo.olvidar_persona` | La persona, o el equipo al descubrir a un menor | Vacía todo lo suyo en las tablas de la persona y en las operaciones guardadas, y el navegador de sus sesiones y sus códigos para entrar con el correo (RF-TAL-55); cierra las de la app del teléfono; deja el identificador resumido en `control.olvido` y no toca los libros. Se puede repetir; si guardó algo después, con otro `op_id`. Ver «Olvidarme: integrantes y equipo», abajo |
| `empleo.reportar_aviso` | Cualquiera | Deja el caso en la cola del equipo |
| `empleo.resolver_revision` | Una persona de `control.equipo_coddvisor`, con la parte «cola» abierta | Aprueba o rechaza, con su motivo. Retira un aviso reportado esté como esté (R34). Cada lectura queda anotada. No ve postulaciones |

### Olvidarme: integrantes y equipo

Se decidió en la revisión de base de R3 (RF-TAL-08 y RF-TAL-16):

- **Quien es o fue integrante de un negocio** (membresía `activa`,
  `suspendida` o `de_baja`; una invitación que no aceptó no cuenta) olvida todo lo de Talento: su perfil, la copia y el celular de sus
  postulaciones, sus eventos, sus operaciones guardadas, las vistas de los
  negocios y el navegador de sus sesiones. Conserva el nombre y el correo de su
  cuenta, porque los libros del negocio la nombran. Sus sesiones de la web
  siguen abiertas; las de la app del teléfono se cierran siempre, porque duran
  meses (RF-TAL-28). (Cambio del 24-dic-2026: antes no se cerraba ninguna.)
- **Quien nunca fue integrante** olvida, además, su identidad: su nombre, su
  correo, su imagen, su identificador en el proveedor y el correo de su alta
  permitida (que pasa a `olvidado:<id>` y queda `eliminado`), y se cierran
  todas sus sesiones, las de la web y las de la app.
- **Olvidar sella como el sistema.** Mientras olvida, el contexto se firma sin
  cuenta: ninguna fila que toca (las vistas de los negocios, sus sesiones, su
  cuenta, su alta) queda con la cuenta olvidada en `actualizado_por`.
- **Un pedido de antes de olvidar no se hace otra vez.** Quien es o fue
  integrante conserva su cuenta activa, así que CV058 no la frena. Si llega el
  reintento de un pedido viejo, `empleo.operacion_de_persona_hecha` reconoce su
  `op_id`, que quedó guardado sin la cuenta, y responde CV051, igual que con
  otros datos. Un pedido nuevo trae otro y funciona. Vale también para una
  postulación que vació el trabajo de cada noche, aunque la persona no se haya
  olvidado. Toda puerta de la persona que anota su operación la busca antes con
  esa función (`paquetes/base/pruebas/olvidar-y-reintentar.test.ts`). Los
  límites: un pedido que nunca llegó a hacerse antes de olvidar llega como
  nuevo; y quien lee la base entera puede juntar la fila vaciada con su cuenta
  por la hora en que se olvidó, como en las demás tablas que se vacían a la vez.
  (Cambio del 23-dic-2026: antes el reintento lo hacía otra vez y lo olvidado
  volvía.)
- **Olvidar repetido da lo mismo que uno.** `empleo.olvidar_persona` anota su
  `op_id` en `empleo.operacion_de_persona`, sin la cuenta. Repetido sin nada
  nuevo, la olvida igual. Si la persona guardó algo después, responde CV051 y no
  toca nada: cuando responde sin error, siempre la olvidó. La web reusa el
  número si se perdió la respuesta; ante ese 409, y porque la persona lo acaba
  de confirmar, lo pide otra vez con uno nuevo. Una invitación que otro negocio
  mandó después no cuenta como algo que ella guardó: el repetido la vence, como
  todo olvido. (Cambio del 23-dic-2026: antes no guardaba el `op_id`, y el
  reintento borraba el perfil nuevo.)
- **Postular se le niega a un integrante activo o suspendido** del negocio del
  aviso (CV071): membresía `activa` o `suspendida` y fila `activo`. Quien fue
  integrante y está de baja postula como cualquier persona.
- **Una membresía no nace para una cuenta olvidada o eliminada** (CV073): el
  disparador que la copia, con el candado de la persona tomado, vuelve a leer
  la cuenta. Guardar el perfil, postular y retirar, con el candado tomado,
  revisan que la cuenta siga activa (CV058).
- **Una cuenta del equipo de Coddvisor con su rol vigente** (o por empezar) no
  se olvida: `empleo.olvidar_persona` responde CV072 y no toca nada, porque lo
  que revisó la nombra. Primero se cierra su rol en `control.equipo_coddvisor`.
- Olvidar, postular y el disparador que copia cada membresía en
  `control.membresia_de_cuenta` toman el mismo candado de la persona. Olvidar y
  `empleo.leer_postulaciones` traban las postulaciones en orden de id antes de
  tocarlas: una vista nunca queda apuntando a una persona ya olvidada.

### Borrar la dirección (R21, RF-TAL-16)

La única persona de un negocio, que ya pidió que la olviden, puede borrar además
la dirección de sus locales. La puerta es de identidad
(`identidad.olvidar_locales`), que no lee `empleo`. Lo de Talento lo hace
`empleo.al_olvidar_un_local`, un disparador sobre el local que se olvida, en la
misma transacción:

- Si la cuenta que lo pide no está en `control.olvido`, lo rechaza (CV196) y todo
  sigue igual. El sistema, que vuelve a olvidar sin cuenta después de restaurar
  una copia, pasa.
- Cierra todo aviso del negocio que no esté cerrado, en cualquier situación, como
  quien cierra porque terminó: quien esperaba respuesta lo lee, y su caso sale de
  la cola del equipo. También termina el que se cerró para corregir y sigue en su
  plazo. Uno que el equipo retiró sigue retirado, con su motivo (RF-TAL-17).
- Cancela por el negocio las citas en ese local que no pasaron, y las cuenta
  (RF-TAL-14). Las de llamada siguen.
- Vacía la huella de la dirección verificada y las palabras del enlace de todo
  aviso del negocio, y anota el local en `control.olvido` con tipo `local`.

Queda el distrito de cada aviso (`empleo.aviso_publicado.distrito`), que lee solo
quien postuló. Lo comprueba `olvidar-locales-sin-rastro.test.ts`, columna por
columna.

Cerrar y cancelar tienen un solo núcleo, sin permiso ni `op_id`
(`empleo.cerrar_aviso_trabado` y `empleo.cancelar_entrevista_trabada`), que usan
las puertas de siempre y este disparador. Proponer y aceptar una cita toman el
candado del negocio (`empleo.publicaciones`), y guardar un aviso traba el local:
nada queda pendiente en un local vacío. En un local olvidado no se cita (CV197)
ni se publica, renueva o vuelve de la pausa (CV198). `empleo.uso_del_local` dice
antes qué se cierra, y no cuenta borradores ni rechazados, que nadie ve.

### Volver a olvidar después de restaurar una copia (R21, RF-TAL-16)

Una copia de la base devuelve lo que se borró y el acceso que se quitó después de
tomarla. Lo deshace una lista que vive fuera de la base, con las huellas de
`control.olvido` y `control.acceso_retirado`. La base ya tiene su parte; los
flujos que guardan la lista afuera y que restauran llegan con la solicitud 5 de
R21. Todo lo ejecuta un solo rol, `coddvisor_olvidos`, que no lee ninguna tabla:

| Función | Qué hace |
|---|---|
| `empleo.lista_de_olvidados` | Lee la lista entera, para guardarla afuera |
| `empleo.volver_a_olvidar` | Recibe la lista y la rechaza entera si está mal (CV420). Lo que la copia ya tenía anotado no se toca: si después volvió a entrar, sigue. De lo demás, primero quita cada acceso (entrevistas, postulaciones, bloqueos, avisos, direcciones, membresías y equipo, en ese orden) y después olvida cada cuenta y cada local. Anota cada entrada con su mismo id y su día. Repetirla no cambia nada. Una lista larga se pasa por partes de hasta 500 entradas, en ese mismo orden: los candados de cada una duran hasta confirmar |
| `empleo.olvidos_pendientes` | Dice, por tipo, cuántas faltan, cuántas perdió la lista y cuántas trae que la copia tendría que tener (una lista alterada). Con una pendiente, no se abre |
| `identidad.cerrar_todas_las_sesiones` | La copia devuelve sesiones que ya se habían cerrado: cada persona vuelve a entrar. Las vencidas no se tocan, para no alargar el plazo de un perfil sin uso (RF-TAL-20) |
| `identidad.cancelar_invitaciones_pendientes` | La copia devuelve pendientes que ya se aceptaron o cancelaron: el dueño vuelve a invitar. No manda correos |

Quitar cada acceso tiene un solo lugar, su núcleo, que usan la puerta de siempre
y volver a olvidar: `identidad.quitar_acceso_de`,
`identidad.cerrar_lugar_del_equipo_de`, `empleo.retirar_postulacion_de`,
`empleo.cancelar_entrevista_de`, `empleo.bloquear_negocio_de` y
`empleo.retirar_aviso_de`. No revisan quién lo pide, y ningún rol que entra los
ejecuta. Una tabla nueva de Talento con la cuenta de una persona se suma a
`empleo.queda_algo_de`: lo exige `volver-a-olvidar.test.ts`.

Lo que el equipo de Coddvisor le quitó a un negocio también se vuelve a quitar
(decisiones 26 y 27 de R21, 29-dic-2026). Quién lo quitó se perdió con la copia, y
la base no lo inventa:

- **Un aviso retirado.** Queda retirado por el mismo camino que la puerta, sin
  quién y con el motivo `retirado_al_restaurar`; el negocio lee que ya se había
  retirado. Lo que en la copia esperaba al equipo queda rechazado. Uno que en la
  copia era un borrador no se puede encontrar por su huella: va a la cola cuando el
  negocio lo publica. `control.acceso_ya_retirado` dice si una fila tiene su entrada. Al
  publicar solo cuenta una de después de que nació ese aviso: así, otro negocio que
  use el id de uno ajeno no averigua si se retiró.
- **Una dirección que dejó de darse por verificada.** `empleo.quitar_la_verificacion_de`
  anexa otra marca que dice que no. No es el núcleo de la puerta: esa compara la
  dirección que el equipo vio con la de hoy, y al restaurar nadie vio ninguna.

Mientras se restaura, el secreto `TALENTO_CERRADO` de las funciones cierra `/api`:
responde 503 y dice que Talento está cerrado por ahora. También cierra la función
`trabajos`: lo que había en la cola espera a que se abra. Se lee en cada pedido
(`aplicaciones/servidor/src/puerta.ts`), con cualquier valor cierra y se abre
quitándolo.

La cola de la base (el esquema `cola`, encima de pgmq) queda solo para
`revisar_ruc`, `anonimizar_vencidos` y `medir_respuestas` (R58), con argumentos
que son solo identificadores. Hasta el 14-dic-2026 los llevaba pg-boss (R9, T18).

**Los trabajos, en la base (R9, 14-dic-2026).** El reloj de la base (pg_cron,
`aplicaciones/servidor/src/programar-trabajos.ts`) encola cada hora
`planear_revision_de_ruc` y `anonimizar_vencidos`, cada día
`medir_respuestas`, y cada minuto, solo si
hay pendientes, despierta la función `trabajos` (pg_net), con su propio
secreto. (Cambio del 30-dic-2026, R44: antes, cada 5 minutos. Encola también los
dos de identidad, `cuidar_el_equipo` cada hora y `enviar_correos` cada minuto,
este solo si hay un correo por mandar; y, desde R47, `limpiar_codigos` cada
hora.) La función corre una corrida de 100 s: toma un mensaje a la vez,
oculto 180 s, lo corre y lo termina. Lo que un trabajo encola mientras corre
entra al terminarlo, en la misma transacción que borra su mensaje. Un trabajo
con clave fija corre uno a la vez: mientras corre no se encola otro, y lo que
falta lo encola él mismo al terminar (`anonimizar_vencidos` y
`medir_respuestas` siguen así desde su cursor, una vuelta por mensaje). Si un trabajo falla, se reintenta; al
tercer intento, se abandona y su clave queda libre. El id que recibe cada
trabajo sale del número de su mensaje: es el mismo en cada reintento, así
`revisar_ruc` no anota dos veces. Nada de esto cambia el puerto
`ColaDeTrabajos`.

## Lo que la web importa de sus contratos

La web no baja Zod (RF-TAL-27), así que de sus contratos toma así:

- Los límites, las formas y las listas, de
  `@coddvisor/empleo/contratos/valores`. Ese archivo no importa nada, y los
  esquemas del servidor leen de ahí: cada valor se escribe en un solo lugar.
- Las frases de una opción, de `@coddvisor/empleo/contratos/frases`.
- De `@coddvisor/empleo/contratos`, solo tipos, con `import type { … }`.

Si algo vuelve a traer Zod, `aplicaciones/talento/src/sin-zod.test.ts` falla y
dice por dónde entró.

## Las rutas

Reglas de todas las rutas:

- La sesión de Better Auth y el negocio activo salen de la sesión. Si todavía
  no tiene negocio, el pedido usa el único de la persona (`identidad.md`,
  «leer la cuenta elige el negocio»).
- Una ruta de negocio responde 409, sin guardar nada, si la pestaña dice que
  está en otro negocio o que es de otra persona ([`identidad.md`](identidad.md),
  «La pestaña»; R24).
- El portero se abre en cada pedido.
- Todo pasa en una transacción, y toda escritura lleva `op_id`, también el PUT,
  olvidarme y leer una postulación (que gasta una lectura del día: es un POST,
  nunca un GET). El mismo `op_id` repetido responde lo mismo que la primera
  vez (la base guarda la huella de lo pedido y lo que respondió); con otros
  datos, CV051. Tres casos se apartan (23-dic-2026): un pedido de antes de
  olvidarse es CV051 aunque lleve los mismos datos; olvidarme repetido es CV051
  si la persona guardó algo después; y un reporte con cuenta que solo se contó
  responde lo mismo sin comparar los datos, que no se guardan.
- Olvidarme dice siempre de qué cuenta es, con el encabezado de la pestaña: si en
  la computadora ya entró otra persona, responde 409 y no olvida a nadie. No se
  deshace, y la web lo pide dos veces cuando se perdió la primera respuesta.
- Los errores van como problem+json con una clave de texto.
- Lo ajeno responde 404, nunca 403.
- Todo lo que no es `/publico` responde `Cache-Control: private, no-store`.
- Todo pedido que cambia algo exige el origen de Talento.
- La cookie es `__Host-coddvisor-talento`.

Avisos: `POST /api/talento/avisos`, `PUT /api/talento/avisos/{id}`,
`POST /api/talento/avisos/{id}/publicar`, `/renovar` y `/cerrar`, y
`GET /api/talento/avisos`. La lista y `GET /api/talento/avisos/{id}`
muestran solo los avisos de los locales donde la cuenta publica o revisa hoy
(`identidad.locales_con_permiso`): un vendedor no ve ninguno, ni los
borradores, y un encargado, los de su local (R6).

`GET /api/talento/para-publicar` dice lo que hay que saber antes de publicar
(R40, abajo). `GET /api/talento/publicaciones-del-mes` dice cuántas publicaciones
usó el negocio este mes, cuántas trae su plan y cuándo vuelven (R43, abajo).

`GET /api/talento/negocio/inicio` dice lo que le falta hacer al negocio (R51,
abajo): sus números, su próxima entrevista y «Por resolver», según los locales
donde la cuenta publica o revisa.

Público: `GET /api/talento/publico/avisos` (por cursor; la función la marca
para guardarse 60 segundos, pero hoy la puerta no la guarda en el borde: vea
«La puerta de Cloudflare», punto 5), `GET /api/talento/publico/avisos/{id}` (acepta también la dirección),
`GET /api/talento/publico/cabeceras/{referencia}` (lo que se lee al compartir
el enlace, ver «La dirección») y
`POST /api/talento/publico/avisos/{id}/reportes` (con sesión o sin ella,
sin caché; un freno por IP en la memoria del servidor, sin guardarla). La
persona reporta también desde su postulación:
`POST /api/talento/mis-postulaciones/{id}/reportar`.

Las listas de un país, sin sesión y con caché (R20 y R45):
`GET /api/talento/publico/paises/{pais}/distritos`, `…/perfil` (las opciones del
perfil y cuánto se puede elegir) y `…/requisitos`. Un país sin listas responde
vacío.

Persona: `GET` y `PUT /api/talento/perfil`, `POST /api/talento/postulaciones`,
`GET /api/talento/mis-postulaciones`, `GET /api/talento/mis-postulaciones/{id}`,
`POST /api/talento/mis-postulaciones/{id}/retirar` y
`POST /api/talento/olvidarme`.

Términos (R21): `GET /api/talento/terminos?pais=` y
`POST /api/talento/terminos/aceptar`, de la persona; lo mismo bajo
`/api/talento/negocio/terminos`, de quien puede publicar por el negocio
abierto. Qué versión rige se lee sin cuenta en los catálogos públicos
(`terminos`).

Los locales (R21): `GET /api/talento/negocio/locales/{id}/uso`, con
`identidad.administrar`: si su dirección está revisada, sus avisos abiertos, sus
citas en el local y sus postulaciones en curso. Solo números.

Negocio que revisa: `GET /api/talento/negocio/avisos/{id}/postulaciones`,
`POST /api/talento/negocio/postulaciones/{id}/leer` (con `op_id`; anota la vista),
`POST /api/talento/negocio/postulaciones/{id}/toques`, `GET` y
`POST /api/talento/negocio/postulaciones/{id}/mensajes`,
`POST /api/talento/negocio/postulaciones/{id}/entrevistas` y
`POST /api/talento/entrevistas/{id}/aceptar` y `/cancelar`.

Postulantes, por etapa (R41, RF-TAL-49), son tres `GET` que no gastan
lecturas ni anotan vistas:

- `GET /api/talento/negocio/avisos/{id}/postulaciones?por=etapa` trae siempre
  las seis etapas, en su orden: las primeras de cada una, cuántas tiene en total
  y por dónde sigue. Lo que sigue se pide con `?etapa=nuevos&cursor=`. Sin nada,
  la misma ruta da todas, como antes de R41. Pedir las dos cosas a la vez, una
  etapa que no existe o seguir desde una postulación de otro aviso es 400.
- `GET /api/talento/negocio/postulaciones/{id}/seguimiento` dice además si ya se
  abrió, los toques y los motivos, para responder desde la lista. Se responde
  con esa versión y esa entrevista: si otra persona respondió antes, 409, y se
  vuelve a leer dónde quedó.
- `GET /api/talento/negocio/postulantes` da los avisos de los locales donde la
  cuenta revisa hoy, hasta los 200 publicados más recientemente. El primero es a
  donde lleva «Postulantes» del menú: el que más personas tiene esperando y, si
  empatan, el publicado más recientemente. En un empate, uno que hoy no está
  publicado, pausado ni cerrado va después: el equipo pudo retirarlo. A quien no
  revisa, la lista vacía.

Negocio: `GET` y `POST /api/negocio/identificador` (R29): dice si la dueña
principal todavía puede corregir su RUC, y lo corrige diciendo cuál vio
(`visto`). Vive en empleo porque la regla mira los avisos.

Equipo: `GET /api/equipo/talento/revisiones`,
`POST /api/equipo/talento/revisiones/{id}/resolver` y
`POST /api/equipo/talento/negocios/{negocio}/locales/{local}/direccion`
(marca o revoca la dirección del local, `{verificada}`).

El caso del primer aviso de una empresa trae `empresa` (R29): su RUC, su razón
social y cuándo la miró la carga del padrón. Hasta que la mire, aprobar
responde 409 (`talento.errores.falta_razon_social`, CV115); no publicar no
espera. De una persona natural, `empresa` es siempre null.

## El padrón en el inventario de datos personales (R9, 16-dic-2026)

Un RUC que empieza con 10 lleva el DNI de su dueño, así que lo guardado del
padrón es un dato personal (RNF-PRI-04).

Desde R29 (22-dic-2026) la carga guarda además la razón social de las empresas
que tienen negocio en Talento. Antes de leer el archivo pide esos RUC
(`empleo.padron_identificadores_con_negocio`) y al final escribe lo que leyó
(`empleo.padron_anotar_razones_sociales`), solo si el RUC sigue siendo el del
negocio. En la misma transacción, `empleo.padron_publicar_razones_sociales`
la pone en los avisos a la vista o pausados, que la copian también al
publicarse; los cerrados no se tocan. La de una persona natural es su nombre:
su RUC no sale de la base y su nombre no se lee. Tampoco sale uno que nunca
existió en ninguna consulta (puede ser un documento mal puesto), ni se guarda
el nombre de una línea cuyo estado no se entiende. El que existió y ya no está
sí sale: queda mirado y sin razón social, y el equipo puede resolver su aviso.

Las tres puertas de la carga viven en empleo, que conoce las consultas del RUC.
La empresa la escribe el núcleo (`nucleo.anotar_razon_social`), que no sabe de
esas consultas.

La carga toma solo las filas que cambian y las suelta con su commit. Salta la
empresa que alguien está corrigiendo en ese momento, que se mira en la carga
siguiente: esperarla con otras filas ya tomadas podía trabar las dos y perder
el padrón del día. Los avisos los busca sin trabarlos y toma solo los que
cambian, al final: quien postula no espera a que recorra los demás negocios.
Los toma en orden de id, igual que `empleo.anotar_verificacion_de` al pausarlos
(`pruebas/carreras/carga-y-negocios-a-la-vez.test.ts` y
`razon-social-y-pausa-a-la-vez.test.ts`).

Esta tabla es la parte del padrón. Todo dato personal de las dos bases y todo
lugar fuera de ellas que los guarda o los ve está en el inventario de datos
personales, [`datos-personales.json`](../consultas/datos-personales.json)
(RNF-PRI-06, R21), y una prueba lo compara con cada base. Si los dos dicen
distinto, manda el inventario y esta tabla se corrige.

| Dónde queda | Qué | Para qué | Cuánto |
|---|---|---|---|
| `control.padron_bloque.bits` (marcada `[personal]`) | Si el número existe, y si está activo y habido | Revisar el RUC antes de publicar (RF-TAL-04) | Se reemplaza con cada carga |
| `nucleo.empresa.razon_social` y su copia `empleo.aviso_publicado.razon_social` (marcadas `[personal]`) | La razón social de una empresa, nunca la de una persona natural | Que la gente y el equipo la comparen con el nombre escrito (RF-TAL-04, RF-TAL-06) | Se reemplaza cuando la SUNAT la cambia y se vacía al corregir el RUC |
| La memoria de la corrida de GitHub que carga | El archivo público de la SUNAT, leído en flujo; no se escribe en disco | Armar el mapa | Lo que dura la corrida |
| Los registros de la carga y de la vigía | Solo cuentas y fechas: ningún RUC ni nombre | Saber si cargó | Lo que GitHub guarda sus registros |
| La copia diaria de Supabase (plan Pro) | Las dos tablas del padrón, con el resto de la base | Restaurar la base | 7 días |
| La copia propia de cada noche (T44, por construir) | Nada: debe ir sin los datos del padrón ni de su carga (R9, decisión 10), y su prueba lo tiene que fijar | | |

## La dirección (R19, RF-TAL-31)

Cada aviso publicado tiene `talento.coddvisor.com/aviso/<palabras>-<código>`.
La guarda `empleo.direccion_de_aviso`, que llena la base cuando el aviso se
publica por primera vez; no cambia al cerrarlo, corregirlo ni volver a
publicarlo. Solo pierde sus palabras, cuando se borra la dirección del local
(R21). Se busca solo por el código (6 letras y cifras); las palabras son
el puesto y el distrito de ese día y son para leerla.

Lo que sale de Talento lo decide `empleo.puede_viajar`: un puesto con un
celular, un documento, un correo o un enlace sale como el oficio, y un
distrito así no sale.

## La puerta (R19)

La puerta de Talento (`sistema/aplicaciones/repartidor`) atiende `/aviso/*` y
`/trabajos/{id}`: pide la cabecera a la función, la guarda 60 segundos por
código y la pega en `index.html` entre las marcas `<!-- cabecera -->`. No arma
texto: eso lo hace el servidor, que escapa todo.

- A la vista: 200, o una redirección a la dirección vigente, con su consulta.
- No está o no existe: 404 con la misma página y sin ningún dato.
- La función no responde o el freno corta: la web sin cabecera.

## La puerta de Cloudflare: el diseño escrito

Está construida desde R9 (T37, T38 y T42) y publica la web real desde el
16-dic-2026. (Cambio del 22-dic-2026, R9 T50: antes decía que se escribía
ahora, por la crítica C6, y se construiría más adelante, con el servidor en
otro proveedor, lo público guardado en el borde, el origen revisado también en
la puerta y el secreto cambiado sin corte.)

`coddvisor-talento` es un Worker de Cloudflare delante de
talento.coddvisor.com. Sirve la web de `aplicaciones/talento` y pasa `/api` a
la función «talento» de Supabase, en São Paulo (sa-east-1): «Desplegar
Talento real» se niega a publicar fuera de esa región (RNF-PRI-04).

1. **El secreto compartido.** La puerta agrega a cada pedido que pasa a la
   función una cabecera con un secreto que solo conocen ella y la función, y
   otra con la IP de la persona. Vive en los secretos de Cloudflare y de la
   función, nunca en el repositorio (RNF-SEG-02). Es siempre el mismo:
   `TALENTO_REPARTIDOR_SECRETO`, del entorno «talento» de GitHub, que genera y
   guarda un administrador; cada publicación lo escribe en los dos lados.
   Desde el 22-dic-2026: antes nacía uno nuevo en cada publicación, `/api`
   respondía 403 de 18 a 31 segundos en cada una y, si fallaba después de
   guardarlo, hasta la siguiente (el 17-dic unos 15 minutos y el 22-dic, 21).
   La puerta acepta un solo valor, así que el día que se cambie (por una fuga,
   por ejemplo) `/api` responde 403 entre que se guarda y se publica el Worker.
   Se cambia poniendo el nuevo en GitHub y corriendo «Desplegar Talento real»;
   si no se corre, lo aplica la siguiente unión que publique, y si la corrida
   no llega a publicar (main en rojo, por ejemplo), sigue valiendo el
   anterior. El costo de que no cambie solo: uno filtrado vale hasta que
   alguien lo cambie, y quien lo tenga puede llamar a la función diciendo la IP
   que quiera.
   Cambiarlo sin corte, con dos valores vigentes a la vez, sigue en la lista
   para abrir con su señal: antes de ponerle una fecha fija de cambio
   (`../talento/propuestas/talento.md`, lo decidido el 17-dic-2026 sobre la
   apertura, punto 9).
2. **La función rechaza lo que no trae la puerta.** Todo pedido a `/api` sin
   el secreto, o con uno que no coincide, responde 403 antes de abrir la base
   (`aplicaciones/servidor/src/puerta.ts`), como el servicio del sistema (R9,
   decisión 2). Así nadie llega a la función por su dirección pública de
   Supabase saltándose la puerta y sus frenos.
3. **La cookie.** `__Host-coddvisor-talento`: HttpOnly, Secure, SameSite=Lax,
   `Path=/` y sin `Domain`, así queda atada a talento.coddvisor.com y ningún
   otro subdominio de Coddvisor la recibe ni la pisa. La puerta no la lee ni la
   cambia: pasa.
4. **El origen revisado.** Todo pedido que cambia algo (POST, PUT, PATCH,
   DELETE) trae `Origin` igual al de Talento, o la función lo rechaza con 403
   (`aplicaciones/servidor/src/app.ts`). La puerta no lo revisa: lo pasa tal
   cual. Revisarlo también en la puerta quedó fuera de R21, porque ya lo hace
   la función (`../talento/rondas/r21-la-apertura/especificacion.md`, «Fuera
   de alcance»). El regreso de Google solo vuelve a ese origen.
5. **La caché.** Hoy la puerta no guarda en el borde nada de lo que se pide a
   `/api`, y a todo lo que sale de ahí le pone `private, no-store`, también a
   lo público. La función responde `public, max-age=60, s-maxage=60` a lo
   público que salió bien, y `private, no-store` a todo lo privado y a todo
   error. La puerta solo guarda 60 segundos la cabecera de un aviso
   compartido, que pide ella misma para armar la página (arriba). Guardar
   `/api/talento/publico/*` en el borde salió de la lista para abrir con su
   señal: cuando las llamadas del mes pasen de la mitad de lo que incluye el
   plan (el mismo punto 9 del 17-dic-2026).
6. **Lo que la puerta no guarda.** No anota cuerpos de pedidos, cookies ni
   cabeceras de autorización en sus registros. Cloudflare está en la lista de
   quién recibe datos (RNF-PRI-03). El inventario de dónde quedan datos de una
   persona todavía no existe: lo trae la primera entrega de R21 (RNF-PRI-06), y
   la puerta entra en él.

## Lo que se decidió al construir R2 (7-dic-2026)

- **Renovar es publicar otra vez.** No hay `empleo.renovar_aviso` ni ruta
  `/renovar`: un aviso cerrado (o rechazado) se corrige y se vuelve a publicar
  con `POST /api/talento/avisos/{id}/publicar`, y la base anota la
  publicación usada como `renovacion`. Así rige el mínimo vigente al renovar
  (RF-TAL-03) sin una segunda puerta que mantener.
- **Lo público son dos tablas.** `empleo.aviso_publicado` y
  `empleo.opcion_publicada` (clase `comun`), escritas solo por
  `empleo.exponer_aviso`. La lista no trae el negocio; la ficha trae su
  nombre público, vacío en un RUC 10, y la insignia. El índice de texto en
  español llega con la búsqueda, después de R2.
- **La consulta del RUC es un puerto.** `empleo` declara
  `ConsultaDeIdentificadorTributario` en sus contratos; el paquete del país
  (`paquetes/paises/pe`) trae la de verdad y la falsa de las pruebas, y el
  servidor las conecta por país. La consulta del Perú es real desde R9
  (16-dic-2026): lee el padrón de la SUNAT que la base guarda como un mapa de
  2 bits por RUC (`control.padron_bloque`). Sin un padrón de los últimos 3
  días (dato del país, `padron.dias_de_vigencia`) no responde: publicar dice
  que no está disponible y la revisión no pausa nada. Publicar hace tres
  transacciones cortas: leer el RUC, anotar lo que dijo la consulta (si dejó
  de estar activo y habido, pausa los avisos aunque no publique) y publicar.
  La consulta corre fuera de toda transacción.
- **El sueldo mínimo y su conversión son datos del país.**
  `nucleo.parametro_legal` guarda el mínimo mensual y una fracción por unidad
  (día 1/30, hora 1/240, semana 7/30), cada uno con su norma y su fecha; los
  siembra el paquete del país, nunca una migración. La base compara exacto:
  sueldo × denominador ≥ mínimo × numerador. Con un promedio de 4 horas o más
  al día compara además el mes: sueldo × cantidad × (D + descanso) × 30 ≥
  mínimo × 7 × D, donde cantidad son las horas o los días según
  `empleo.unidad_de_pago.escala_con`, D la semana laboral (los días de la
  opción, entre 5 y 6) y descanso las jornadas de descanso pagadas. El umbral,
  la semana laboral y el descanso también son parámetros del país; la semana
  se lleva al mes con la misma fracción del pago por semana, para que la misma
  paga semanal no pase cobrada por semana y quede debajo cobrada por hora. La
  conversión la confirma el abogado antes de abrir. (Cambio del 8-dic-2026:
  antes, solo se comparaba por unidad.) Hueco conocido: la aprobación del
  equipo y la reanudación de un aviso pausado no vuelven a mirar el mínimo de
  ese día; su prueba está marcada «fails» en
  `paquetes/base/pruebas/minimo-con-dias-migracion.test.ts`.
- **Los derechos del plan son filas.** `configuracion.plan`,
  `configuracion.derecho` y `configuracion.plan_del_negocio`: publicaciones al
  mes, opciones por aviso, lecturas al día y días publicado. Un negocio sin
  plan anotado usa el de fábrica.
- **Dos publicaciones a la vez** se ordenan con un candado por negocio
  (`pg_advisory_xact_lock`) antes de contar las del mes. La prueba de carrera
  corre sobre PostgreSQL 17 (`pruebas/carreras/publicar-a-la-vez.test.ts`).
- **Se publica desde lo que vio la persona.** Publicar hace una cosa según
  cómo esté el aviso: un borrador se publica, uno pausado vuelve sin gastar y
  uno publicado se renueva. Por eso el pedido dice `desde`, la situación en
  que la persona vio el aviso, y `empleo.publicar_aviso(op, aviso, desde)` no
  hace nada si ya cambió: responde cómo está. Sin `desde`, la ruta usa la
  situación que lee al recibir el pedido, antes de consultar el RUC. Así un
  segundo «Publicar otra vez» no renueva un aviso que otro ya volvió a
  mostrar (RF-TAL-04; carrera en
  `pruebas/carreras/publicar-otra-vez-a-la-vez.test.ts`). (Cambio del
  8-dic-2026.)
- **El equipo de Coddvisor entra con Google y un código de app (TOTP).** Lo
  decidió la fundadora el 7-dic-2026. El secreto se guarda cifrado
  (AES-256-GCM, atado a la cuenta, con `SEGUNDO_PASO_LLAVE`); el servidor
  revisa el código y la base anota el paso usado, para que no valga dos
  veces, y el segundo paso dado por sesión, que vence según la fila del
  equipo. Desde R50 (23-dic-2026), revisar avisos y ver las cifras se abre
  también con una entrada con Google de hace menos de 12 horas, sin el código,
  hasta que Talento abra (`identidad.md`, «Qué se abre sin el código»). Lo que
  no es revisar pide su propia parte, nunca `empleo.revisar_equipo()`. La cola y
  cada caso se leen por funciones que abren el negocio solo
  dentro de la llamada, y cada lectura queda en `control.lectura_del_equipo`.
- **Lo que la gente le escribe a Coddvisor (R39, 23-dic-2026).**
  `empleo.escribir_a_coddvisor` guarda el mensaje de quien entró en
  `control.mensaje_a_coddvisor`, con un tope por día. El equipo lo ve por tres
  puertas: `empleo.mensajes_del_equipo` da la lista sin decir quién ni qué,
  `empleo.leer_mensaje_a_coddvisor` lo da entero, con el nombre y el correo de
  quien escribió, y `empleo.responder_mensaje_a_coddvisor` lo marca. La lista va
  con la parte «cola»; leer y marcar, con la parte «mensajes»
  (`empleo.revisar_mensajes`), que pide siempre el código (R50). Leer y
  marcar quedan en `control.lectura_del_equipo`. La respuesta va por correo,
  fuera de Talento. El texto y la cuenta se vacían al olvidar a la persona y a
  su plazo (RF-TAL-47).
- **El panel del equipo lee por tres puertas (R13, 12-dic-2026).**
  `empleo.negocios_del_equipo` da cada negocio que consultó su RUC, con su
  nombre, cómo figura su RUC y desde cuándo, y lo que espera una revisión
  arriba; se pagina por cursor, pide la parte «cola» y anota la puerta
  `negocios`. `empleo.quienes_ven_el_panel` (quién tiene un rol vigente en
  Talento, su rol y su última vez) y `empleo.lo_anotado` (lo leído y lo
  decidido, de lo más nuevo a lo más viejo) piden la parte «quienes» y no
  anotan nada. Las puertas de empleo siguen sin leer el nombre de una cuenta:
  lo pide la puerta a `identidad.nombres_del_equipo`, que solo da el de quien
  es o fue del equipo del sistema abierto, y quién ve el panel lo da
  `identidad.vigentes_del_equipo()`, que cuenta el rol del catálogo y sus
  partes vigentes. Las dos piden, como las puertas, una persona del equipo
  abierta con la parte «quienes». Un negocio eliminado no sale en la lista, y
  los dos grupos de una página salen de una misma foto. El servidor llama a
  `empleo.equipo_ve(parte)` antes de revisar el pedido: a quien no ve la parte,
  un pedido mal hecho también responde que no existe (decisión 6). Sin el país
  o su zona horaria, las cifras y la lista responden que el panel no está listo.

- **Lo que dejó la revisión de base de R2.** El revisor encontró que otro
  negocio podía cerrar o reescribir un aviso público ajeno con su id, y que la
  aplicación podía cambiar un aviso en revisión. Ahora `empleo.aviso`,
  `empleo.aviso_opcion` y `empleo.operacion` son de clase `custodia`: la
  aplicación solo lee y escribe por `empleo.guardar_aviso`, que no toca un
  aviso en revisión ni publicado. `control.aviso_publicado_de` dice de qué
  negocio es cada aviso público, sin ponerlo en la fila pública, y toda puerta
  que cambia lo público pasa por ella. Un aviso cuyo RUC ya no está activo y
  habido sale pausado aunque el equipo lo apruebe; solo quien puede publicar
  anota la consulta del RUC; publicar, anotar el RUC y resolver la revisión
  toman el mismo candado por negocio. Las pruebas están en
  `paquetes/base/pruebas/avisos-entre-negocios.test.ts`.
- **Los sellos de autor en lo público.** `empleo.aviso_publicado` y
  `empleo.opcion_publicada` llevan quién y cuándo creó y cambió cada fila,
  como toda tabla que se edita (BD-09). Las rutas públicas no los devuelven:
  la lista y la ficha arman su respuesta con columnas nombradas, nunca con la
  fila entera.
- **Queda para después.** Las puertas `security definer` filtran por negocio
  de forma explícita, como segunda barrera. Desde R10 (9-dic-2026) su dueño
  ya no se salta la seguridad por fila: ver «Las puertas, con dueño de su
  área», abajo. También queda la lista pública por país
  (hoy hay uno). No hay un trabajo que cierre los avisos vencidos: se ocultan
  al leer, sin un trabajo que pueda fallar (decisión D9 del plan de R5). En R5
  llegan, con la cola de la base (hasta el 14-dic-2026, con pg-boss), dos trabajos: `revisar_ruc` (RF-TAL-04) y
  `anonimizar_vencidos` (RF-TAL-20). Desde R6, `anonimizar_vencidos` tiene
  una quinta fase: el correo de las invitaciones vencidas, por la puerta de
  identidad `identidad.vaciar_invitaciones_vencidas` (empleo no escribe las
  tablas de identidad), y la vuelta lo cuenta en `invitaciones`. (Cambio del
  8-dic-2026: antes, cuatro fases.)
- **Lo que dejó la revisión adversaria de R2.**
  - Un aviso **pausado no se cambia**, como uno publicado: volver a
    publicarlo saca lo que ya estaba publicado, con el nombre público según la
    última consulta del RUC.
  - **Cambiar un aviso lleva su versión.** Si otra persona lo cambió desde que
    se abrió, la base responde CV057 y la pantalla pide volver a abrirlo.
  - **Cerrar un aviso en revisión retira su caso** (`situacion = 'cerrada_por_el_negocio'`).
    Cerrar y resolver toman el mismo candado del negocio; resolver un caso
    cuyo aviso ya no espera responde CV054
    (`pruebas/carreras/cerrar-y-aprobar-a-la-vez.test.ts`). El caso de un
    aviso reportado no se retira al cerrar: ver «Cerrar no evita el retiro».
  - **La consulta del RUC se ordena por cuándo se hizo** (`consultado_en`).
    Una respuesta tardía y más vieja se guarda, pero no pausa nada.
    `empleo.anotar_verificacion` rechaza un RUC que no es el del negocio, y
    lo compara con el candado de publicaciones ya tomado: una corrección que
    confirma en medio no se queda con la consulta del RUC anterior (R29,
    `pruebas/carreras/consulta-del-ruc-anterior.test.ts`).
  - Sin datos del país o del plan, publicar responde que **no está
    disponible** (503), en vez de un error del servidor.
  - Un caso pendiente por aviso, con índice único.

## Los integrantes en las puertas de empleo (R6, 8-dic-2026)

- **La membresía primero.** `empleo.revisar_permiso` mira antes que nada que
  la membresía de quien actúa siga activa en ese momento
  (`identidad.membresia_vigente`): si la suspendieron o la dieron de baja,
  CV042 (404), como a un negocio ajeno. Después el permiso (CV044, 403) y el
  local (CV043, 404).
- **Otra vez después de cada espera.** Ninguna puerta traba la membresía: cada
  una revisa el permiso después de su última espera. Se buscó con grep qué
  puertas esperaban un candado después de su última revisión: eran dos.
  `leer_postulaciones` revisa otra vez con el candado de las lecturas del día
  tomado, antes de anotar la vista, y `cancelar_entrevista_del_negocio`, tras
  el candado de las cancelaciones. Las demás (`responder`,
  `proponer_entrevista`, `escribir_mensaje_del_negocio`, `contacto`,
  `mensajes_del_negocio`, `seguimiento`, `postulaciones_del_aviso`,
  `publicar_aviso`, `cerrar_aviso`, `guardar_aviso`) ya revisaban después de
  su espera. Las prueban `pruebas/carreras/integrantes-a-la-vez.test.ts`.
- **`guardar_aviso` y `publicar_aviso` revisan el permiso antes del
  `op_id`**: repetir una operación ya no responde a quien perdió el permiso.
  `publicar_aviso` lo hace desde el 8-dic-2026
  (`paquetes/base/pruebas/publicar-desde-lo-que-vio.test.ts`).
- **La postulación propia.** Quien postuló y después se sumó al negocio no la
  lee ni la toca: `leer_postulaciones`, `responder`, `proponer_entrevista`,
  `cancelar_entrevista_del_negocio`, `celular_de_postulacion`,
  `escribir_mensaje_del_negocio`, `mensajes_del_negocio` y
  `seguimiento_de_postulacion` responden CV093 (403,
  `talento.errores.postulacion_propia`) sin gastar una lectura (decisión 6 de
  R6). Las que traban la postulación lo revisan en
  `trabar_postulacion_del_negocio`. La lista del aviso
  (`postulaciones_del_aviso`, `esSuya` en el contrato `PostulacionEnLista`)
  marca la de quien mira, y nunca dice de quién es otra. (Cambio del
  8-dic-2026: antes, solo `leer_postulaciones` la frenaba y la lista no la
  marcaba.)

## Postulantes, por etapa (R41, 23-dic-2026)

- **La etapa se calcula en un solo lugar**, `empleo.etapa_de_postulacion`, por
  cómo se lee hoy la postulación y su última entrevista: `nuevos`,
  `me_interesan`, `entrevista`, `para_la_proxima`, `esta_vez_no` o `cerradas`
  (RF-TAL-49). No se guarda: un aviso vence sin que nada escriba. Una situación
  que no conoce falla, en vez de esconder a alguien.
- **Dos puertas la entregan**, con las mismas filas y las mismas reglas
  (`empleo.postulaciones_con_etapa`): `postulantes_por_etapa` da las primeras de
  cada etapa y cuántas son; `postulaciones_del_aviso`, la lista, toda o de una
  etapa, por páginas. Ninguna gasta lecturas ni anota vistas.
- **De la persona dicen solo el nombre, y solo si el negocio ya la abrió** por
  `leer_postulaciones` (RF-TAL-10). Hasta R41 la lista no decía ninguno.
- **La última entrevista es la vigente, si hay una**; si no, la que se propuso
  más tarde (`empleo.ultima_entrevista`).
- **`seguimiento_de_postulacion` trae con qué se responde** (los toques y los
  motivos) si ya se abrió, para responder desde la lista otro día sin gastar
  otra lectura.
- Medido en PostgreSQL 17 con 10,000 postulaciones en un aviso y un millón en la
  tabla, con y sin entrevistas: una página, bajo 50 ms; todas las etapas con sus
  cantidades, de 160 a 280 ms. Casi todo es preguntar por cada una si el negocio
  la ve (`empleo.la_ve_el_negocio`). No se copió esa regla para ganar tiempo.
- **La web no calcula etapas** (28-dic-2026): después de responder, o si la
  ficha trae algo que pudo cambiarla, lee otra vez la lista
  (`aplicaciones/talento/src/etapas.ts`). La pantalla baja en su archivo
  (`rutas/pantalla-de-postulantes.tsx`), y la lista no queda en la memoria al salir, porque
  trae nombres. Las respuestas son una sola pieza, `respuestas.tsx`, en la ficha
  y en «Responder» de la tarjeta. Con un servidor sin etapas se ve la lista de
  siempre.

## Las puertas, con dueño de su área (R10, 9-dic-2026)

- **Su dueño es `coddvisor_puertas_empleo`** (BD-14). Hasta R10 las 41
  puertas de empleo eran del rol que migra, que en Supabase es `postgres` y
  se salta la seguridad por fila: una puerta que olvidara filtrar por negocio
  habría dejado ver lo de otro. Ahora el dueño no se la salta: en una tabla
  con seguridad por fila, una puerta que olvida el filtro no recibe lo de
  otro negocio. Cada puerta nueva pasa por `nucleo.preparar_puerta` en la
  migración que la crea.
- **Lo que esa red no cubre**, y cuida el filtro de cada puerta con sus
  pruebas: las tablas de `control`, que no tienen seguridad por fila.
- **La puerta firmada lleva su negocio (R11, 9-dic-2026).** Las catorce funciones
  que leen lo de la persona como negocio (`leer_postulaciones`,
  `postulaciones_del_aviso`, `postulantes_por_etapa` (R41), `lo_que_espera_al_negocio` (R30),
  `pendientes_del_negocio` y `proxima_entrevista_del_negocio` (R51),
  `celular_de_postulacion`, `responder`,
  `mensajes_del_negocio`, `escribir_mensaje_del_negocio`,
  `proponer_entrevista`, `cancelar_entrevista_de` (R21, el núcleo que usa
  `cancelar_entrevista_del_negocio`),
  `seguimiento_de_postulacion` y `retirar_aviso_de` (R21, el núcleo con que
  `resolver_revision` retira el aviso reportado)) abren la puerta del negocio
  (`nucleo.abrir_puerta`): la base les deja ver solo las filas de su negocio, que cada fila guarda en
  `negocio_id`, y hacer solo lo que hacen ellas: leen las seis tablas,
  anotan mensajes, entrevistas, pasos y celulares vistos, y cambian
  postulaciones y entrevistas. Ninguna levanta un bloqueo ni crea una
  postulación. Solo nueve abren la puerta sin negocio
  (`nucleo.abrir_puerta_sin_negocio`): `retirar_postulacion_de`, el núcleo de
  retirar, `olvidar_persona`, que reconoce su pedido repetido (RF-TAL-16),
  `olvidar_persona_de`, `volver_a_olvidar` y `olvidos_pendientes`, que solo
  cuentan (R21), `trabajo_anonimizar_vencidos`,
  `trabajo_negocios_por_revisar`, que solo devuelve ids de negocios (R8),
  `cifras_de_talento`, que solo suma (R13), y `operacion_de_persona_hecha`,
  que solo mira si un `op_id` es de un pedido ya olvidado (RF-TAL-16), la lista
  `APERTURAS_SIN_NEGOCIO` del verificador. Una puerta de la persona empieza
  sin nada escrito en la puerta (CV099): olvidar o retirar con una puerta
  abierta y no cerrada no queda a medias. Lo prueban
  `paquetes/base/pruebas/puerta-del-negocio.test.ts` y, en la imagen de
  Supabase, `aplicaciones/servidor/pruebas/aislamiento.test.ts`.
- **Lo que su rol toca.** Escribe avisos, postulaciones, mensajes,
  entrevistas, bloqueos, silencios y lo que revisa el equipo; los dos libros
  (`empleo.aviso_version` y `empleo.publicacion_usada`) solo los anexa; no
  borra nada. De cuentas y negocios solo lee: `identidad.membresia`,
  `control.membresia_de_cuenta`, de `control.cuenta` solo `id` y `estado`
  (nunca el nombre, el correo ni la imagen), el plan del negocio y
  `nucleo.empresa`, `establecimiento`, `tenant`, `moneda` y
  `parametro_legal`. La lista exacta, tabla por tabla, está en la foto
  (`paquetes/base/foto/empleo.sql` y las demás).
- **Lo de identidad, por sus puertas.** Empleo no lee los permisos ni las
  sesiones: ejecuta `identidad.tiene_permiso`, `es_integrante`,
  `membresia_vigente`, `ultima_entrada_antes_de`,
  `vaciar_invitaciones_vencidas`, `olvidar_cuenta`, desde el 24-dic-2026
  `olvidar_codigos_de` (R47) y, para volver a olvidar (R21), `quitar_acceso_de`,
  `cerrar_lugar_del_equipo_de` y `olvidar_local_de`, que son puertas de identidad.
- **Medido antes del cambio:** con el rol que migra saltándose la seguridad
  por fila y las puertas todavía a su nombre, ninguna prueba existente
  fallaba (472 de la base y 282 del servidor). Las puertas ya filtraban por
  negocio; la seguridad por fila detrás de ellas no era, hasta R10, una
  segunda red. La prueba que lo muestra está en
  `paquetes/base/pruebas/salida-aislamiento-controles.test.ts`.

## Cuando un aviso termina (R8, 20-dic-2026)

Plan: `../talento/rondas/r8-cerrar-un-aviso/`. Primero, lo que suma la
solicitud 2; después, «Cerrar con motivo», lo de la solicitud 3.

- **Una sola regla de lectura.** `empleo.postulacion_a_la_vista(situacion,
  estado, vence_en del aviso, corregir_hasta)` dice cómo se lee una
  postulación: una `enviada` se lee `aviso_cerrado` si pasó el plazo para
  corregir, `aviso_vencido` si el aviso venció, y si no, como está. Las dos
  se escriben solo cuando alguien vuelve a tocarla (al retirarla), con su
  paso dado por `aviso` a la hora en que terminó. La leen el cupo
  (`cupo_ocupado`, que ya no cuenta lo terminado y se libera en lo primero
  que pase: su plazo, el del aviso o el de corregir), lo de la persona
  (`mis_postulaciones` y `mi_postulacion`, con `situacion_a_la_vista` y
  `corregir_hasta`) y lo del negocio (`leer_postulaciones`,
  `postulaciones_del_aviso`, `postulantes_por_etapa` y
  `seguimiento_de_postulacion`, con `situacion_a_la_vista`; lo terminado no
  ofrece pasos). Lee con la hora de
  la transacción; una puerta que decide después de esperar una fila le pasa
  la hora de después de la espera (`p_ahora`, `clock_timestamp()`):
  `responder` lo hace, para no escribirle a quien ya leyó «terminó su plazo».
  Solo la ejecutan las puertas, como `situacion_a_la_vista`.
- **Columnas nuevas.** `empleo.aviso_publicado.corregir_hasta`: hasta cuándo
  el negocio corrige un aviso cerrado para corregirlo, solo con el aviso
  `cerrado`, después de publicado y no más allá de su vencimiento. Los días
  vienen de la política `talento.dias_para_corregir` (10, desde uno).
  `empleo.postulacion.quitada_en`: cuándo la persona quitó de su lista lo que
  ya se leía cerrado; con ella, la copia y el celular están vacíos.
- **Situaciones y transiciones.** `empleo.postulacion` suma `aviso_cerrado` y
  `aviso_vencido`; `empleo.transicion` suma quien `aviso` (`enviada` a esas
  dos), el negocio desde `me_interesa` a `para_la_proxima` y a
  `esta_vez_no` (con motivo), y de cada situación a `olvidada`. La tabla lo
  hace cumplir: el disparador `pasos_del_catalogo`
  (`empleo.revisar_paso_de_postulacion`, siempre activo) rechaza un cambio
  de situación que el catálogo no tiene, o sin el motivo que pide.
  Desde R28 (T3), además, rechaza cambiar el motivo sin un paso que lo pida:
  acompaña solo a `esta_vez_no` y se conserva al retirarse y al olvidar. Al
  nacer, `nace_enviada` (la misma función) pide `enviada` y sin motivo; está
  activo solo en sesiones normales, para que una copia de respaldo se pueda
  restaurar. Todo sale con 23514: si salta, una puerta tiene un error.
- **Puertas.** `responder` rechaza lo que ya se lee cerrado (CV094, «La
  postulación ya terminó») y, desde Me interesa, cancela la entrevista
  vigente que vio quien responde (CV076 si cambió) con `empleo.cancelar_entrevista_por_el_negocio`, la misma
  función que usa `cancelar_entrevista_del_negocio`: una aceptada que todavía no ocurre
  cuenta como cancelación del negocio y puede llevarlo a la cola; una cuya
  hora pasó queda realizada. `retirar_postulacion(op_id, id, desde)`
  reemplaza la firma sin `desde` (BD-14): si la postulación ya no está como
  la vio, no hace nada y responde cómo está; lo que se lee cerrado conserva
  su situación y se quita de la lista con `quitada_en`.

### Cerrar con motivo (R8, solicitud 3, 22-dic-2026)

- **Una sola consulta cuenta y cierra.** `empleo.esperan_respuesta(negocio,
  aviso, ahora)` dice quiénes siguen esperando. La usan
  `empleo.vista_del_cierre(aviso)`, lo que se muestra antes de confirmar, y
  `empleo.cerrar_aviso(op_id, aviso, motivo, desde)`. Mis
  avisos e Inicio cuentan lo mismo con `empleo.cuentas_de_avisos` (R51). El número cuenta solo a
  quienes el negocio ve: contar a quien lo bloqueó delataría el bloqueo. El
  cierre les llega a todas, menos a las que cortó un retiro del equipo: esas
  no las cierra el negocio (RF-TAL-17).
- **Dos motivos.** `termino`: cada enviada pasa a `aviso_cerrado` con su paso
  dado por `aviso`, y deja libre su cupo. `corregir`: nadie recibe nada y se
  fija `corregir_hasta` (`empleo.plazo_para_corregir`, nunca después del
  vencimiento). `termino` sobre uno que se corrige lo termina. Si el aviso ya
  no está como se vio, lo retiró el equipo o ya había terminado, no hace nada
  y responde `yaEstaba`. Ese pedido también se anota: repetido con el mismo
  `op_id`, responde lo mismo. La firma vieja, sin motivo, se eliminó (BD-14).
- **El orden de los candados.** `cerrar_aviso` toma el del negocio, el aviso,
  el `op_id`, la cara pública y después las postulaciones, por id. `postular`
  traba la cara pública con `for share of p`, nunca la opción. El cierre la
  traba con `for no key update`, no con `for update`: escribir dos veces una
  postulación, como hace quien quita de su lista una ya cerrada, revisa su
  clave hacia la cara pública, y con `for update` los dos se trabarían. `responder` mira si ya se lee cerrada antes de comparar
  la versión, para no decir que respondió otra persona.
- **Me interesa sigue.** `empleo.el_proceso_sigue(negocio, aviso)` es la única
  regla para proponer, aceptar y entregar el celular: el RUC activo y habido
  en su última consulta, sin retiro del equipo y sin espera de su revisión.
  No mira la situación del aviso, que pierde su historia: cerrar uno pausado
  por el RUC lo deja cerrado. `trabajo_negocios_por_revisar` mira también el
  RUC de los negocios con alguien en Me interesa.
- **La entrevista recuerda su local.** `empleo.entrevista.establecimiento_id`
  se llena al proponerla y no cambia. La dirección, el distrito, el huso y la
  regla de la primera entrevista salen de ahí
  (`empleo.lugar_de_la_entrevista`,
  `empleo.motivo_sin_en_local_de_la_entrevista`), no del local que el aviso
  tenga ahora.
- **Las rutas.** `GET /api/talento/avisos/{id}/cierre` y
  `POST /api/talento/avisos/{id}/cerrar` con `opId`, `motivo` y `desde`. Las
  dos piden el permiso de publicar en su local y no se guardan en caché. La
  web manda `corregir` hasta que llegue su diálogo (solicitud 5): sin
  preguntar, `termino` despediría a quienes esperan cuando el negocio solo
  corrige un sueldo. Ya sabe decir `aviso_cerrado` y `aviso_vencido`.

## Retirar y bloquear cortan el acceso (R28, 22-dic-2026)

Plan: `../talento/rondas/r28-retirar-y-bloquear-cortan-el-acceso/`. Falta su
T3 (lo que la base cuida del ciclo), que espera una decisión.

- **El corte del retiro va por versión, no por hora.** Al retirar,
  `retirar_aviso_de` guarda en `control.revision_del_equipo` la versión que
  estaba a la vista (`numero_de_version_retirada`). Lo enviado a esa versión o
  a una anterior queda cerrado para el negocio para siempre, también lo que
  entraba en ese momento. Volver a publicar es otra versión: lo nuevo se lee.
- **Dos preguntas, cada una en un solo lugar.**
  `empleo.retirada_por_el_equipo(negocio, aviso, versión)` dice si se retiró;
  `empleo.la_ve_el_negocio(negocio, postulación)` es la condición entera de
  toda lista o cuenta del negocio: ni retirada, ni olvidada, ni quitada, ni de
  una versión retirada, ni de quien lo bloqueó. Una cuenta que no la use
  delata el bloqueo.
- **Qué responde cada puerta.** Con el aviso retirado, toda puerta del negocio
  da CV174 y la persona que escribe, CV175. Con el negocio bloqueado, toda
  puerta del negocio da CV064, lo mismo que si la persona se hubiera
  retirado. Postular a un negocio bloqueado da CV176, antes de contar el cupo.
  Si pasan las dos cosas, el negocio lee CV064 y la persona, que ella lo
  bloqueó (CV081).
- **Bloquear no se distingue de retirarse** (arreglo del 23-dic-2026). El
  bloqueo se mira al buscar la postulación, antes que el retiro del equipo
  (`empleo.trabar_postulacion_del_negocio`, y lo mismo en el seguimiento y al
  leer): si no, cuando el equipo retira el aviso, quien se retiró sigue en
  CV064 y quien bloqueó pasa a CV174. R28 miraba primero el retiro del equipo
  porque escribir y proponer decían el bloqueo con su propio código, CV080;
  ese código ya no lo da ninguna puerta. Repetir el `op_id` de un mensaje ya
  escrito da CV051 en los dos casos, y el seguimiento vuelve a mirar al
  terminar si la persona se fue mientras se armaba. Fuera de las puertas,
  quien bloqueó tampoco cuenta para la revisión diaria del RUC
  (`trabajo_negocios_por_revisar`), y el `yaEstaba` de `cerrar_aviso` mira
  solo a quienes el negocio ve. Con esto se cierra lo que R28 dejó anotado en
  su aclaración 5. Lo que sí se nota sale de la regla: bloquear esconde a la
  vez todas las postulaciones de esa persona, y retirarse, solo una.
- **Una puerta nueva se revisa.** `todas-las-puertas-del-negocio.test.ts` saca
  del catálogo de la base toda función que la aplicación llama con un id, o
  que lee postulaciones, mensajes o entrevistas, y falla si nadie la revisó. A
  cada una la compara con quien se retiró y con quien bloqueó.

## Cerrar no evita el retiro (R34, 28-dic-2026)

Plan: `../talento/rondas/r34-cerrar-no-evita-el-retiro/`. La solicitud 1 trae
la base y lo que lee el negocio; la 2, lo que el equipo lee del caso.

- **Un aviso reportado se retira esté como esté.** Antes, `resolver_revision`
  pedía que siguiera publicado o pausado: el negocio lo cerraba y conservaba la
  copia de quienes lo reportaron. Ahora se retira igual si está a la vista,
  pausado, vencido, cerrado, en corrección, esperando al equipo o no aprobado.
  Un reporte solo existe si el aviso tuvo cara pública, y esa es la única
  condición. Si además esperaba al equipo por otro caso, ese caso termina
  rechazado, con el mismo motivo y su línea en `control.lectura_del_equipo`.
- **Retirar termina el plazo para corregir.** Vacía `corregir_hasta` si todavía
  no llegó. Uno que ya pasó se queda: borrarlo volvería a mostrar como enviado
  lo que la persona ya leyó cerrado.
- **Un reporte busca su caso en este orden.** El que está pendiente; si no hay,
  el que retiró la versión que hoy tiene la cara pública; si no hay, el último
  desestimado mientras siga valiendo (menos de `talento.dias_tras_desestimar`
  días, la misma versión, sin un motivo más grave y, si reporta quien postuló a
  otra versión, con esa también en el caso); y si no, uno nuevo.
  Reportar lo que ya se retiró se suma a ese caso, aunque el motivo sea más
  grave, y no vuelve a la cola. `anotar_reporte` lee la versión otra vez con el candado
  tomado: mientras esperaba, el equipo pudo aprobar la vuelta del aviso. El
  reporte anota la versión que estaba a la vista al llegar el pedido. Su cuenta se vacía a los
  `talento.dias_de_reportes` de ese reporte, no del retiro que ya pasó.
- **Lo que un retiro no puede dejar lo rechaza la tabla** (23514, o 23505 el
  segundo retiro). Una versión se retira una sola vez
  (`revision_del_equipo_un_retiro_por_version`). Un retiro no nace ni cambia si
  el aviso todavía se muestra o se corrige, si la versión no es la de su cara
  pública o si queda otro caso suyo pendiente; y mientras siga retirado no tiene
  un reporte por decidir, ni nuevo ni reactivado (`empleo.retiro_sin_pendientes`).
  Una versión retirada no vuelve a la vista ni recibe un plazo para corregir por
  venir (`empleo.retirado_no_vuelve`).
  Las dos miran siempre lo que cambia. La primera mira también lo que nace, solo
  en sesiones normales, para que una copia de respaldo se pueda restaurar.
- **Cuándo se cerró es un dato propio.** `empleo.aviso_publicado.cerrado_en`
  está lleno si y solo si la cara pública está cerrada. Lo pone la base
  (`empleo.poner_cuando_se_cerro`), no cambia mientras siga cerrada y se vacía al
  volver a publicar. Desde ahí cuenta `anonimizar_vencidos` (RF-TAL-20). Antes
  contaba desde el último cambio de la fila: retirar o cerrar otra vez alargaba
  lo que se guarda.
- **El orden de los candados al retirar.** El del negocio
  (`empleo.publicaciones`), los casos, el aviso, su cara pública (`for no key
  update`, como al cerrar), las postulaciones por id y sus entrevistas. La hora
  se mira con las postulaciones ya trabadas: un plazo o una entrevista que se
  cumplen mientras el retiro espera ya pasaron, y no se tocan. Cerrar,
  publicar, reportar, proponer y aceptar piden el del negocio antes de trabar
  esas filas. Los que toma la persona van todavía antes: el suyo (aceptar, y
  reportar desde su postulación) y el del pedido de un reporte. Guardar
  no lo pide: se encuentra con el retiro en la fila del aviso, y si llega
  después responde CV057. `anonimizar_vencidos` no espera a nadie: salta lo que
  está trabado y lo toma en la vuelta siguiente. Las carreras están en
  `pruebas/carreras/cerrar-y-retirar-a-la-vez.test.ts`,
  `resolver-y-cancelar-a-la-vez.test.ts` y
  `anonimizar-y-retirar-a-la-vez.test.ts`.
- **El equipo decide sobre lo que se reportó, no sobre lo que quedó.** Cada
  reporte anota en `control.version_del_caso` la versión que estaba a la vista
  y, si reporta quien postuló, la que aceptó, cuando es otra: desde Mis
  postulaciones o desde la ficha, y también pasado el tope del día. El texto no
  se copia: sale de `empleo.aviso_version`, que no se edita. `leer_caso`
  entrega, solo en un caso de reporte, `textos` (cada texto distinto una vez,
  los publicados primero, y si se lee igual que el de hoy) y `avisoHoy` (cómo
  está el aviso, en una palabra). Dos textos son el mismo si se leen igual: no
  cuentan los ids de las opciones, el local ni cómo se escribió el sueldo. El
  puesto, las tareas y las opciones del caso siguen siendo los de hoy. También la
  frase del negocio (RF-TAL-54): es de su ficha, no de una versión del aviso, y
  si la quita, el caso ya no la trae.
- **Nada de eso dice quién reportó.** La fila guarda solo el día, porque la hora
  exacta se podría juntar con la de `control.reporte_contado_de_cuenta`, que
  tiene la cuenta. No tiene clave hacia `empleo.aviso_version`, porque marcaría
  una fila que el negocio lee. Tampoco dice cuántos reportes tuvo cada versión.
  Si una sola persona aceptó una versión, el equipo sabe que reportó alguien que
  postuló a ella, pero no quién: el caso nunca muestra postulaciones. Quien
  administra la base sí podría saberlo en ese caso, juntando la fila con la
  postulación mientras esta guarde su cuenta, aunque la del reporte ya se haya
  vaciado.
- **La pantalla del caso no promete de más.** Con el aviso fuera de la vista dice
  que igual se puede retirar, y desestimar deja el aviso «como estaba». Cada
  texto reportado dice «Así está hoy» o «El negocio ya cambió este texto», nunca
  «después»: a veces lo cambió antes del reporte. El de hoy va aparte solo si no
  es ninguno de ellos.
- **El negocio que cierra tarde lee el hecho.** Cerrar un retirado responde 200
  con `rechazado` y no toca nada. La pantalla dice que el equipo ya lo retiró.
  Cerrar responde igual haya reporte o no: el negocio no se entera de que lo
  reportaron.

## Lo que se decidió en R30 (enterarse a tiempo, 22-dic-2026)

Plan: `../talento/rondas/r30-enterarse-a-tiempo/`. La solicitud 1 trae la
base, las rutas y el regreso al aviso; las dos listas lo muestran en la 2.

- **Una sola cuenta de lo que espera al negocio.**
  `empleo.lo_que_espera_al_negocio(uuid[])` dice, por aviso, cuántas personas
  esperan su primera respuesta y en cuántas conversaciones de Me interesa
  escribió la persona lo último; desde R43, también cuántas postularon. Quién
  espera es lo mismo que cierra `empleo.esperan_respuesta` (R8): Mis avisos y la
  confirmación de cerrar no pueden decir números distintos. (Cambio del
  28-dic-2026, R51: antes la llamaba; ahora cuenta aparte, en un solo recorrido, y
  sus pruebas comparan las dos.) La T36 de R8 ya no
  necesita otra puerta: su número es el de esta.
- **El número es la lista, contada.** Usa la condición de `empleo.la_ve_el_negocio`,
  la misma de `postulaciones_del_aviso` (R28). Retirar, olvidar, bloquear y
  el retiro del equipo bajan el número a la vez que la fila sale de la lista,
  y de la misma forma: el negocio no sabe cuál de ellos fue. Silenciar no lo
  mueve. Lo que ya se lee `aviso_vencido` o `aviso_cerrado` no espera: el
  negocio ya no lo puede responder (CV094).
- **Quién recibe los números.** Solo quien revisa postulantes en el local del
  aviso. Un aviso ajeno, o de un local sin ese permiso, no trae fila ni da
  error; la ruta lo entrega como nulo, que es «no le toca verlo» y no es cero.
- **Hasta 200 avisos distintos por vez** (22023 si son más). La ruta pasa solo
  los avisos que ya trajo: cada página de Mis avisos pide los suyos (R43). Los
  números son por aviso, no un total del negocio.
- **Cuánto cuesta.** Medido en un PostgreSQL 17 local y desechable, con la
  cuenta de `esperan_respuesta`: 800 postulaciones esperando, 20
  milisegundos; 10.000, 0,2 segundos; 39.800 (200 avisos con 200 cada uno),
  0,8 segundos. El plan decía «unas decenas de milisegundos» para esa última:
  no es así. El costo es revisar fila por fila si el negocio la ve. Para
  bajarlo, `la_ve_el_negocio` pasó a plpgsql con la misma condición (10.000
  filas: de 1,9 a 0,14 segundos). Lo ya respondido se descarta antes de esa
  revisión: 800 esperando entre 39.000 respondidas tardan 0,16 segundos. Si un
  negocio llega a miles esperando a la vez, se guarda el número, con la prueba
  de que cuadra, o la condición se revisa para todas las filas juntas. (Desde R51,
  28-dic-2026, se revisa junta: ver «El Inicio del negocio».)
- **Mis postulaciones trae qué va primero.** `empleo.mis_postulaciones` suma la
  entrevista vigente con el huso de su local (el de la entrevista, no el que
  el aviso tenga ahora; R8), quién escribió lo último y
  `lo_primero`: responder la entrevista, después leer el mensaje, después ir a
  la entrevista. Lo decide la base, para que la web y la app digan lo mismo.
  El mensaje calla si la persona silenció o bloqueó; la entrevista no se calla
  por silenciar.
- **Volver al aviso después de entrar.** La entrada (`/entrar?aviso=`) solo
  cree el número de un aviso y arma ella misma el regreso
  (`aplicaciones/talento/src/regreso.ts`): `/trabajos/<número>?postular=1`.
  Con cualquier otra cosa se vuelve a `/cuenta`. Si Google falla, vuelve a la
  entrada con el mismo aviso. `postular=1` abre la hoja una sola vez, sale de
  la dirección y nunca envía nada; si ya postuló, la ficha lo dice y la hoja no
  se abre.

## Lo que se sabe antes de publicar (R40, 23-dic-2026)

Plan: `../talento/rondas/r40-el-aviso-se-arma-solo/`. No agrega tablas ni cambia
la base.

- **La ruta.** `GET /api/talento/para-publicar` entrega, para los locales donde
  la persona publica, las publicaciones del mes (las del plan, las usadas y las
  que quedan), los días que se ve un aviso y los parámetros del sueldo mínimo.
  Los locales van en grupos de un mismo país y una misma fecha, porque el mes y
  el mínimo son los del día del local, como en `empleo.publicar_aviso`. Sin
  ningún local donde publicar, 403; sin negocio activo, 404. No se guarda en
  caché.
- **Si falta un parámetro**, el mínimo va vacío y lo demás sigue. La pantalla no
  dice nada de él: vacío es «no se sabe», no «llega».
- **El mínimo se calcula dos veces.** `revisarMinimo` (`dominio/minimo.ts`) lo
  dice mientras el negocio escribe; `empleo.publicar_aviso` decide. Quien cambie
  una cambia la otra: `aplicaciones/servidor/pruebas/minimo-antes-de-publicar.test.ts`
  manda las mismas opciones a las dos y falla si no coinciden.
- **Los puestos no pasan por la base.** Son datos de cada país
  (`paquetes/paises/<país>/puestos.json`) que
  `herramientas/puestos-de-paises.mjs` deja, uno por país, en la web de Talento.
  Cada puesto nombra un oficio de `empleo.oficio`, y su prueba exige que esté
  sembrado. Quien sume o retire un oficio revisa además esa lista: la prueba no
  ve un oficio nuevo sin puestos ni uno que se desactivó.

## Los términos, aceptados (R21, 23-dic-2026)

Plan: `../talento/rondas/r21-la-apertura/`, filas 4 a 9 y decisiones 6 a 9
(RF-TAL-34). Está la base y sus rutas. Faltan las páginas, las casillas y los
textos del abogado.

- **Todavía no frena a nadie.** El freno existe (`empleo.exigir_terminos`) y
  nadie lo llama: sin una versión que aceptar, nadie podría postular ni
  publicar. Lo encienden, en la misma solicitud, los textos del abogado (T99,
  T101 y T102).
- **Dos partes, cada una con su serie por país.** La de quien busca trabajo la
  acepta cada persona; la del negocio, una vez, quien puede publicar por él, y
  solo la del país de una empresa suya.
- **Una versión no cambia.** Toda corrección es una versión nueva, que sigue
  en número y rige después de todas las anteriores. Dice si es de fondo. La
  primera lo es siempre.
- **Qué se vuelve a pedir.** Solo un cambio de fondo que ya rige. Desactivar la
  versión que lo trajo, porque otra le corrigió una errata, no lo deshace. Lo
  decide un solo lugar, `empleo.terminos_al_dia`: lo usan el freno y lo que lee
  la pantalla, así la casilla y el rechazo no dicen cosas distintas.
- **Cuándo aceptó lo pone la base** (`creado_en`), y del negocio, también
  quién (`creado_por`). La respuesta no dice quién aceptó por el negocio.
- **Qué responde.** Falta aceptar, CV193 (`talento.errores.faltan_terminos`);
  la versión que se acepta ya no rige, CV194
  (`talento.errores.terminos_cambiaron`). Los dos dicen en el detalle la que
  rige. Sin ninguna, 503.
- **Aceptar otra vez no deja otra aceptación.** Responde la misma. El mismo
  `op_id`, repetido cuando esa versión ya no rige, responde lo que hizo.
- **Antes de encenderlo falta, además de los textos** (lo encontró la revisión
  adversaria del 23-dic-2026):
  - unir la segunda parte de R24: con dos ventanas en dos negocios, lo aceptado
    mirando uno quedaría en el que está abierto, y es un libro que no se
    deshace. El servidor ya lo rechaza (409) si la ventana dice en qué negocio
    está; la web lo dice desde esa parte;
  - decidir cuándo vence la aceptación de quien nunca guardó su perfil:
    `anonimizar_vencidos` busca a quién olvidar solo entre los perfiles
    (RF-TAL-20);
  - cargar la versión 1 con una fecha que ya llegó: con una futura y el freno
    puesto, nadie podría postular ni publicar hasta ese día;
  - que la prueba del registro (T98) ponga un tope a las fechas futuras: una
    versión cargada con el año equivocado no deja entrar otra antes que ella,
    ni retirada.

## Mis avisos por grupos y por páginas (R43, 23-dic-2026)

Plan: `../talento/rondas/r43-mis-avisos-como-la-maqueta/`. La frase y la
barra de las publicaciones del mes están abajo, en «El uso del plan».

- **El grupo de cada aviso se decide una vez, en la consulta de la ruta.** De
  ella salen la página y los cuatro números, en la misma sentencia, para que
  cuadren. «Cerrados» trae lo cerrado y lo vencido, también un pausado vencido.
  «Abiertos», todo lo demás: también el borrador, el que está en revisión y el
  no publicado, aunque guarden la fecha vieja de cuando salieron.
- **«Por vencer» es una política,** `talento.dias_por_vencer`, cinco de fábrica.
  El servidor la lee por `empleo.dias_por_vencer`, que da solo ese valor. Los
  días se cuentan por el calendario del local.
- **Sin filtro en el pedido, el servidor elige:** los abiertos o, si no hay,
  todos, y dice cuál. Los números van solo en la primera página.
- **El total de quienes postularon copia la condición de
  `empleo.la_ve_el_negocio`.** Llamarla por cada postulación duplicaba lo que
  tarda la pantalla (de 0.3 a 0.6 segundos con 20 avisos de 500). Es la única
  copia, y `lo-que-espera-al-negocio.test.ts` la compara con la lista en cada
  forma de salir de ella. Desde R51 vive en `empleo.cuentas_de_avisos` y cuenta
  también a quienes esperan.
- **Lo que se está corrigiendo va en «Cerrados»** mientras la web no pregunte por
  qué se cierra. R8 (T39) lo pasa a «Abiertos».
- **La pantalla baja aparte** (`lista-de-mis-avisos.tsx`), como el editor: quien
  busca trabajo no la descarga (RF-TAL-27). Cambiar de filtro lee sin salir de la
  pantalla y no suma una visita.
- **La web de antes,** si quedó abierta al publicar, ve solo la primera página de
  los abiertos hasta que recargue.

### El uso del plan (R43, segunda solicitud, 30-dic-2026)

- **Una sola cuenta.** `empleo.publicaciones_del_mes(día)` da lo usado y lo que
  trae el plan. Con ella decide `empleo.publicar_aviso`, y la leen Mis avisos y
  `para-publicar` (R40). Así la pantalla y el límite no se contradicen. No es una
  puerta ni revisa permisos: eso lo hace cada ruta.
- **Con locales en meses distintos, cuenta el mes del que menos le queda.** Pasa
  unas horas al cambiar de mes, si están en dos zonas. Si empatan, el del que va más
  atrás. La decisión 5 del plan decía siempre el que va más atrás, para no prometer
  de más, pero el adelantado podía tener ya gastado su mes: lo halló la revisión
  adversaria. Quien no publica en ningún local recibe un 403, y la pantalla no le
  dice nada.
- **La lista no espera a la frase.** Va en su propia ruta, y la web le da 2
  segundos: si falla o se queda callada, Mis avisos se ve sin ella. Nunca se
  inventa un cero.
- **La fila dice la jornada en horas y días.** La maqueta escribe «Tiempo
  completo», pero ese nombre no lo guarda ningún aviso: ponerlo sería decidir por
  el negocio.
- **«Abierto» y no «Publicado»,** en la lista y en la página del aviso: se llama
  como su filtro. Uno vencido dice «Venció el…» en los dos lugares.
- **Queda para R8.** Dos personas que renuevan a la vez el mismo aviso abierto
  gastan dos publicaciones: la situación no cambia al renovar y no frena a la
  segunda. Es de antes de R43 y hoy la web no lo ofrece. Se cierra antes de poner
  el botón de renovar.

## El perfil a toques

Desde R45 (RF-TAL-53) casi todo el perfil se elige de listas. Cómo funciona:

- **Las listas son datos del país.** Las siembra `paquetes/paises/pe/semillas.ts`
  en cada despliegue. Quitar una opción de ahí la deja inactiva: quien ya la tenía
  la conserva y la lee en `retiradas`; nadie más la puede marcar.
- **Los topes son políticas con fecha:** `talento.oficios_del_perfil`,
  `talento.trabajos_anteriores_del_perfil`, `talento.distritos_del_perfil` y
  `talento.dias_de_empezar_ya`. El de oficios empezó en 10, lo que aceptaba la
  web de antes, y es 5 desde que salió la pantalla nueva. Quien ya tenía más que un tope guarda lo suyo y
  puede quitar, no sumar (CV390; el detalle dice cuál y su máximo).
- **Al guardar, lo que no llega no se toca** y lo vacío se quita. Así una página
  abierta desde antes no borra lo que no conoce. Por eso los campos nuevos del
  contrato son optativos y sin valor de fábrica.
- **«Puedo empezar ya»** guarda desde cuándo se marcó y se apaga al leerlo
  (`empleo.puede_empezar_ya`): quien lea esa columna aplica el plazo.
- **La copia la arma `empleo.copia_del_perfil`,** y `empleo.postular` la llama.
  Lo elegido entra solo si la versión del consentimiento que la persona aceptó lo
  dice (`incluye_lo_elegido`), con el nombre de cada opción, y lo que no llenó no
  entra. Una versión nueva que no lo diga deja de enviarlo.
- **Rige la versión 2** (`talento.consentimiento.v2`), que dice todo lo que se envía.
  Empezó con la pantalla nueva, después de que la web ya la supiera decir.
- **La pantalla manda solo lo que la persona cambió.** Si las listas no bajan, se guardan
  los datos básicos y lo elegido queda como estaba. Dos pestañas que cambian cosas
  distintas no se pisan (`aplicaciones/talento/src/perfil-escrito.ts`).
- **Los textos de la pantalla bajan con ella** (`@coddvisor/textos/perfil`), como los de
  Mi negocio. Los de la ficha («talento.copia») siguen en el catálogo de la web.
- **La ficha de la persona es una sola** (`piezas/ficha-de-la-persona.tsx`): la leen la
  persona en Mi perfil y en «Lo que envió», y el negocio al abrirla.
- **Con «Sin experiencia»** no viajan los trabajos anteriores ni lo que la persona
  escribió antes de ellos. No se le borra: lo ve hasta que lo quite.
- **La web manda solo la versión del texto que la persona leyó.** Si rige una que
  esa página todavía no conoce, el aviso se ve igual y postular pide recargar.

## Lo que se decidió en R46 (Mi negocio, 28-dic-2026)

(RF-TAL-54, RF-TAL-06, RF-TAL-17. Plan: `../talento/rondas/r46-mi-negocio/`. La
solicitud 1 trajo la base y las rutas; la 2, las pantallas.)

- **Dos clases de dato.** A qué se dedica, desde qué año y cuántas personas se
  ven en cuanto se guardan: salen de listas y no pueden decir nada raro. El
  nombre y la frase son texto libre: con un aviso ya aprobado, esperan a que
  una persona del equipo los lea. Antes del primer aviso aprobado no esperan,
  porque los lee quien revisa ese aviso.
- **Un solo cambio en espera por negocio.** Vive en `control.cambio_de_ficha`,
  que la aplicación no lee. Guardar otra vez cambia esa misma fila y sube su
  versión: el equipo aprueba lo que leyó o recibe `CV401` y lo vuelve a leer.
  Lo mismo hace el primer aviso, con una huella de la ficha.
- **`nucleo.tenant.nombre` es siempre el nombre vigente.** Lo nuevo no se
  escribe ahí hasta que vale. Lo cambia `identidad.cambiar_nombre_del_negocio`,
  que solo llaman las puertas de empleo.
- **La ficha se copia en cada aviso** (`empleo.aviso_publicado`), como el nombre
  y la razón social: la página pública no lee nada del negocio. Guardar la pone
  en los avisos a la vista y pausados; publicar y volver de la pausa la copian
  otra vez; cerrar le quita la frase. No gasta una publicación ni mueve el
  vencimiento.
- **Esa copia sella como el sistema.** La cara pública se lee sin entrar, con
  sus sellos: si la escribiera la cuenta de quien guarda, su número quedaría a
  la vista de todos.
- **Con RUC de una persona natural** el aviso no muestra el nombre ni la frase,
  y la base no los deja guardar juntos: una frase sin nombre a la vista no
  entra. La lista sí se muestra.
- **«Otro» se guarda y no se muestra.** Lo dice la columna `es_publico` del
  catálogo, no el código.
- **Los errores de un campo** salen con `CV400` y dicen qué campo, por qué y, si
  es por largo, el tope que rige.
- **Cancelar pide la versión que se vio.** Si otra persona escribió otro nombre en
  el mismo cambio, no se le borra: responde 409.
- **De quién es el RUC lo dice su última consulta.** Si resulta ser de una persona,
  ese día se van la frase y lo que esperaba, y sus avisos dejan de decir el nombre
  al guardar. Lo que no se resolvió: un nombre cambiado como persona, si después su
  RUC contara como de empresa. Hoy no puede pasar (el RUC no se corrige después de
  enviar un aviso); lo revisa quien cambie los inicios de RUC del país.
- **Sin ningún local, no hay ficha que guardar** (RF-TAL-16): quien borró su
  dirección pidió que se olvide lo suyo, y nada vaciaría lo escrito después.
- **Lo que se guarda y por cuánto.** Los cambios resueltos se vacían a los días
  de `talento.dias_de_cambios_de_la_ficha` (180 de fábrica), en el trabajo que
  anonimiza lo vencido. Al olvidar a la única persona de un negocio se vacía
  también su ficha.
- **La vista previa y el aviso son una sola pieza** (`quien-es-el-negocio.tsx`).
  En el aviso sale solo si el negocio llenó algo; el nombre y la razón social
  siguen, como siempre, en la portada.
- **El formulario parte de lo que espera, no de lo que se ve.** Si no, guardar
  solo el año con el nombre de hoy cancelaría el nombre nuevo.
- **Si otra persona guardó antes,** lo escrito se queda y la pantalla muestra al
  lado lo que hay hoy.
- **Mi cuenta ya no repite los datos del negocio:** lleva una fila a Mi negocio.
  «Corregir mi RUC» está ahí, y al terminar vuelve ahí. Con un negocio, el menú
  de la cuenta tiene «Mi negocio»; no es una pestaña, porque en el celular no
  cabe otra.
- **Los textos de estas pantallas bajan con ellas** (`@coddvisor/textos/negocio`),
  como los de publicar: quien busca trabajo no los descarga (RF-TAL-27).
- **Lo que espera a R26:** qué nombre lee quien postuló antes y después de un
  cambio. La regla está en la especificación de R26, que todavía no se construye.
- **La pantalla se arma como la maqueta** (FA, 30-dic-2026): los campos de dos
  en dos, sus locales, su RUC y «Guardar cambios» al final; al lado, la ficha
  terminada y «Qué ve cada persona». La ficha dice el distrito: en el aviso, el
  de su local; en la vista previa, solo si el negocio tiene un local, porque con
  varios cada aviso dice el suyo. En el aviso el distrito sale también bajo la
  portada: se repite a propósito, para que la ficha diga lo mismo que la vista
  previa, letra por letra.
- **«Uno de sus avisos, en la lista»** (FA, 30-dic-2026): al final de lo que va al
  lado, el último aviso a la vista, con la tarjeta de la lista pública. Sale de
  `GET /api/talento/avisos`, así que cada quien ve lo de sus locales y el vendedor
  no ve el bloque. Es una muestra sin enlace, para no perder lo escrito sin
  guardar, y ninguna muestra dice ya «Ver el aviso», tampoco la de publicar:
  parecía un enlace.

## El Inicio del negocio (R51, 28-dic-2026)

Plan: `../talento/rondas/r51-inicio-del-negocio/`. Fueron tres solicitudes: la
base y `GET /api/talento/negocio/inicio`; las piezas; y la pantalla, `/negocio/inicio`,
en `aplicaciones/talento/src/rutas/inicio-del-negocio.tsx` (la ruta) y
`lo-del-inicio.tsx` (lo que se ve, que baja aparte).

- **Una sola cuenta de lo que espera.** `empleo.cuentas_de_avisos`, interna, la usan
  Mis avisos (`empleo.lo_que_espera_al_negocio`, hasta 200 avisos) e Inicio
  (`empleo.pendientes_del_negocio`, todos). Recorre las postulaciones de cada aviso
  una vez y copia la condición de `empleo.la_ve_el_negocio`. Ya no llama a
  `empleo.esperan_respuesta`, la consulta que cierra: sus pruebas las comparan cada
  vez que piden los números. En PostgreSQL 16, con 300 avisos y 20,000
  postulaciones, pasó de 310 a 57 ms. La próxima entrevista tarda 5 ms con 3,000
  entrevistas viejas, por su índice.
- **La fecha para responder** es la primera en cumplir sus días (RF-TAL-15) o el
  final del aviso, lo que llegue antes: su vencimiento o el plazo para corregirlo.
  Si esos días ya pasaron no hay fecha, y todavía se puede responder. El renglón
  dice los días que tenía esa persona al postular, no los de la política de hoy.
- **El primer nombre sale por `empleo.proxima_entrevista_del_negocio`,** recortado en
  la base, con las condiciones de la lista: ya abierta y no de quien mira. La prueba
  de fugas reconoce un nombre recortado desde esta ronda.
- **Los días de entrevistas son una política,**
  `talento.dias_de_entrevistas_en_inicio`, siete de fábrica, contados por el
  calendario del local. Cuenta también las de un local que ya no está: una por
  llamada sigue en pie, y la persona la espera.
- **Lo que se renueva** hereda lo que R8 tiene pendiente (T28 y T29): quien ya leyó
  que el aviso terminó vuelve a contar, aquí y en Mis avisos.
- **Lo que no toca ver llega vacío, no como cero.** Sin un local donde revise,
  `revisa` es null; sin publicar ni revisar en ninguno, tampoco llegan los avisos.
  Los avisos por corregir o por vencer salen solo de los locales
  donde publica.
- **El grupo de cada aviso** (`AVISOS_CON_SU_GRUPO`) y el orden de «Postulantes»
  (`ORDEN_DE_POSTULANTES`) viven en `servidor/grupos-de-avisos.ts`: los usan Mis
  avisos, el menú e Inicio.
- **Inicio va claro, como la captura que mandó FA** (FA, 28-dic-2026). La portada
  oscura que la maqueta del rediseño tenía desde el 22-dic-2026 salió en la segunda
  solicitud.
- **El saludo usa la hora del negocio,** la de su primer local, y las horas del
  formato de su país. Un país sin esas horas saluda con «Hola».
- **No queda en la memoria al salir:** trae el primer nombre de otra persona
  (RF-TAL-10). Al volver se cuenta otra vez.
- **El acceso para publicar no dice cuántas publicaciones quedan** hasta que R43
  esté en `main` (FA, 29-dic-2026).
- **«Revisar postulantes» va directo al aviso** que eligió el servidor, con el mismo
  orden que «Postulantes» del menú. Pasar por esa página costaría otro pedido.
- **«1 persona le escribió» abre la lista del aviso, y la lista no dice quién fue.**
  Por eso su botón dice «Revisar». Falta que la lista lo marque.
- **No dice que está al día si queda algo por resolver.** Con todos
  respondidos, alguien pudo escribir.
- **Sin nada que contar, cada quien lee lo que sí verá aquí:** quien publica y
  revisa, quien solo publica, quien solo revisa, quien no tiene ningún local activo
  a su cargo y quien no publica ni revisa. Una entrevista acordada se dice siempre.
- **El logo, «Ir a mi negocio» y la invitación aceptada llevan a Inicio.** Quien
  revisa postulantes ve en la portada pública una pestaña más cuando llega su
  cuenta: antes de saber quién mira, la barra no puede contarla.

## Lo que se decidió en R52 (el menú de cada lado, 28-dic-2026)

La cumple RF-TAL-59. El plan: `../talento/rondas/r52-menu-separado/`.

- **El menú de la cuenta lleva solo lo del lado de quien mira.** El negocio: Mi
  negocio, Su equipo (si su papel lo deja), Mi cuenta y Salir. Quien busca
  trabajo: Mi perfil, Mi cuenta y Salir. Se deshace lo de R12, que llevaba al
  otro lado desde ahí.
- **El lado es de la persona, no de la página.** Con un negocio se está de su
  lado, también en Mi cuenta, la portada y un aviso público (`valeParaLosDos`,
  `menu.ts`). Lo cambian «Buscar trabajo», Mi perfil y Mis postulaciones; lo
  devuelve cualquier página del negocio.
- **Lo elegido vive en la pestaña del navegador** (`lado-elegido.ts`), con
  la cuenta y el negocio de quien eligió: si entra otra, o registra otro negocio,
  no vale. No va al servidor, y se olvida al salir.
- **El paso al otro lado es provisional:** una fila al final de Mi cuenta, solo
  para quien tiene negocio. Se va con la ronda que haga una cuenta para cada
  lado.
- **El panel va después de la cabecera, no dentro,** para tomar los colores de la
  página: claro en la clara y oscuro en la oscura.
- **Esconder no es permitir:** quién puede ver o hacer algo lo decide la base.

## Una cuenta para cada lado (R53, 30-dic-2026)

La cuenta de quien trabaja en un negocio, también suspendida, no busca trabajo
(RF-TAL-60). **La regla está apagada** (`talento.una_cuenta_por_lado` en 0): la
enciende su propia solicitud, con las pantallas publicadas y Talento abierto.

- **Hacia buscar trabajo** la miran `empleo.postular` y `empleo.guardar_perfil`
  (CV480). **Hacia el negocio**, el disparador `el_lado_de_la_cuenta` de
  `identidad.membresia` (`empleo.al_sumarse_a_un_negocio`): registrar con un perfil
  o una postulación da CV481; aceptar una invitación retira lo que tenía en otros
  negocios. Los dos corren con el candado de la persona tomado. El disparador va
  después de `copia_en_el_indice` por su nombre: no lo cambie.
- **Nada se retira sin haberlo leído.** `empleo.al_aceptar` dice cuántas
  postulaciones y entrevistas se van y da una huella; la ruta de aceptar la deja en
  `coddvisor.enterado` y el disparador la compara (CV482). Solo responde con una
  invitación vigente a ese correo: si no, diría de qué negocio es un aviso.
- **El perfil de la dueña principal** se borra en la fecha que leyó
  (`perfil_postulante.se_borra_en`, `empleo.leer_aviso_de_borrado`; CV484 si no le
  toca). Lo hace `empleo.trabajo_borrar_perfiles`, al final de
  `anonimizar_vencidos`. Si algo volvió a estar en curso o guardó su perfil, el
  plazo empieza otra vez. Una columna nueva del perfil se vacía en
  `empleo.vaciar_perfil_de`, que usan olvidar y este trabajo.
- **Las rutas:** `GET /api/talento/mi-lado`, `GET /api/talento/al-aceptar/{negocioId}`
  y `POST /api/talento/perfil/aviso-de-borrado`, que siempre pide decir de qué
  cuenta es la pestaña. `GET /api/cuenta` suma `trabajaEnUnNegocio` y
  `unaCuentaPorLado`. `identidad` no conoce la regla: la aplicación le pasa el lado,
  lo leído y el texto de sus errores.

## Lo que se decidió en R56 (la campana y Novedades, 30-dic-2026)

La cumple RF-TAL-63. El plan: `../talento/rondas/r56-novedades/`. Por ahora es solo
de quien busca trabajo; el lado del negocio llega con la segunda solicitud.

- **Nada se guarda como aviso.** Lo que cambió sale de lo que ya está guardado, al
  leer (`empleo.mis_noticias`), y lo que falta hacer también (`empleo.mis_pendientes`).
  Un aviso que se vuelve a publicar deja de decir que terminó.
- **Una fila por postulación:** la última respuesta. «Le interesa» se calla si después
  le propusieron una entrevista, y la que cancela una respuesta no sale aparte.
- **Se guarda hasta qué novedad vio** (`empleo.novedades_vistas`), no a qué hora entró:
  una fila por cuenta como persona y una por negocio. Es de la persona, y olvidarla la
  vacía. La fecha viaja con sus microsegundos: cortada, la última saldría siempre «sin
  leer».
- **Los lados se separan por cómo se abre.** Con un negocio abierto, las puertas de la
  persona responden CV058.
- **La página no espera el número** (`numero-de-novedades.ts`). Se pide al saber quién
  mira, al volver y al guardar algo que lo cambia, y se cuenta hasta 10. Con 300
  postulaciones de una persona, un millón de pasos y 200 000 mensajes tarda unos 20 ms
  en PGlite; antes de preguntar las reglas solo por lo que se muestra, 220.
- **Un negocio bloqueado no dice nada,** tampoco lo que ya le había respondido. Y la
  entrevista que el negocio cancela después de su hora, para proponer otra, no es noticia.
- **Los pedidos dicen de qué cuenta son:** si en otra pestaña entró otra, el servidor
  responde que no coincide y la campana no muestra el número de ella.
- **Un límite a sabiendas:** con una sola fecha de lo visto, un mensaje de una
  conversación silenciada puede salir ya leído si después la persona deja de silenciarla.
- **Dos reglas en un solo lugar:** cuándo se puede responder una entrevista
  (`empleo.entrevista_se_puede_responder`) y cuándo se avisa de un mensaje
  (`empleo.la_persona_conversa`). Las usan Mis postulaciones y Novedades.

## Lo que se decidió en R55 (los planes, 30-dic-2026)

(RF-TAL-62. Plan: `../talento/rondas/r55-planes/`. La página y los botones «Ver planes»
llegaron juntos en su segunda solicitud.)

- **Los planes se piden a `configuracion.planes_del_negocio(derechos)`**, que da los
  activos y el del negocio, con cuánto trae cada uno. `empleo` no lee sus tablas.
- **`GET /api/talento/negocio/planes`** la llama con los derechos que Talento ya hace
  cumplir, solo para quien publica en algún local. La lista está en
  `servidor/rutas-de-planes.ts`: un derecho nuevo se suma ahí cuando su pantalla lo
  respeta. No lleva precios ni lo usado, que es otra cuenta.
- **El último día que vale un plan es el del local.** La base guarda el instante en que
  termina, sin incluirlo. Con locales en varias zonas, se dice el día que llega antes.
- **Un asunto puede no estar en la lista de «Escríbanos».** La columna `es_elegible` de
  `empleo.asunto_de_mensaje` lo dice, y los catálogos lo mandan en `asuntosAparte`. El
  plan la llamó `se_elige`; lleva el prefijo que pide BD-08 para un sí o no.
- **Lo que dejó la revisión adversaria.** La función va en las dos bases, como las demás
  de los planes: el plan decía que en una. El plan de fábrica no vence aunque su tramo
  tenga fin, y sin uno activo la función falla con CV041, igual que publicar. Se aceptó
  que, si el plan cambia justo mientras se lee, salga el de antes hasta recargar.
- **Pedir otro plan es un mensaje con el asunto `otro_plan`.** La página lo ofrece solo si
  los catálogos lo traen en `asuntosAparte`: con una base de antes, el botón no sale. El
  nombre del plan y el del negocio los pone la web al comienzo del mensaje, y no cambia el
  plan de nadie.
- **Cuál es el plan de fábrica lo dice `configuracion.plan_de_fabrica()`.** Ese no se pide
  ni dice que todavía no se puede contratar: se tiene solo.
- **Cada derecho tiene su texto en la web** (`TEXTOS_DEL_DERECHO`, en
  `aplicaciones/talento/src/planes-del-negocio.ts`). El que no está ahí no se muestra.

## Lo que se decidió en R58 (cómo responde el negocio, 30-dic-2026)

La cumple RF-TAL-65. El plan: `../talento/rondas/r58-responde-y-valoraciones/`.
Esta es su primera solicitud, la base y el servidor: todavía ninguna pantalla la
muestra.

- **La definición vive en una sola función,** `empleo.medir_respuesta`. Una
  postulación cuenta cuando se cumplen sus días, respondida o no. Vale la primera
  respuesta, que sale de `empleo.postulacion_evento`: `respondida_en` es la última.
- **Lo que pasó primero manda.** Quien se retira o bloquea antes de cumplirse sus
  días y de que el aviso termine no cuenta; después, cuenta como sin respuesta. Los
  dos pesan igual: por la cifra no se sabe quién bloqueó. Para eso, bloquear deja
  escrito que un aviso ya había terminado, como ya lo hacía retirarse
  (`empleo.fijar_al_bloquear`).
- **Falta una pieza de R8.** Renovar un aviso que terminó todavía no fija lo que se
  leía cerrado (RF-TAL-23, su tarea T28). Hasta entonces, si el negocio lo renueva y
  responde dentro de los 10 días, esa respuesta cuenta; la persona sí la recibió.
- **Riesgo aceptado: un olvido se puede notar.** La olvidada deja de contar aunque
  estuviera respondida (RF-TAL-65), y la retirada no. Con pocos casos, la cifra se
  mueve distinto.
- **La mide el trabajo `medir_respuestas`,** cada día a las 8:15 UTC, 500 negocios
  por mensaje, y sigue desde su cursor. El que ya se midió hoy no se toca. La vigía
  avisa si se abandonó. Medido con cien mil negocios y un millón de postulaciones:
  127 segundos en total, 1 segundo la peor vuelta.
- **El público la lee por una puerta,** `empleo.respuesta_del_aviso`, que quita el
  porcentaje y los días si no se sabe que el RUC es de una empresa. No se copia a
  `empleo.aviso_publicado`: un RUC que pasa a ser de una persona dejaría su número a
  la vista. Si leerla falla, el aviso se muestra sin ella.
- **El negocio la lee por la suya,** `empleo.mi_respuesta`: lo mismo que el público,
  con qué se mide y, solo para quien revisa postulantes en todos los locales, la
  cifra completa, que usará Inicio.
- **Al borrar la dirección del negocio se vacía** (`empleo.olvidar_la_respuesta`), y
  lo postulado hasta entonces no vuelve a contar.
- **No ordena nada,** ni a quien postula ni los avisos.

## Lo que no hace

- **No lee el perfil de hoy para el negocio.** El negocio ve solo la copia de
  lo enviado.
- **No ordena, filtra ni descarta con inteligencia artificial.** Es de riesgo
  alto (DS 115-2025-PCM), y ninguna regla automática esconde una postulación.
- **No deja que los negocios busquen personas.** Solo ven a quien les postuló.
- **No baja nada al teléfono.** Talento vive en el navegador en la ola 5.
- **No guarda razones sociales de RUC 10** ni el DNI.
- **No cobra.** Los derechos del plan existen; los pagos llegan después.
- **No tiene correo y contraseña** ni código por celular en la ola 5.
- **No cuenta el primer día fuera de Talento**, y la valoración y los motivos
  los ven solo la persona y ese negocio: son reglas del dominio y no se
  configuran.
- **No abre al público** hasta cumplir la lista para abrir de
  `../talento/propuestas/talento.md`.
