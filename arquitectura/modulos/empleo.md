# Módulo `empleo`: Coddvisor Talento

Estado: **página antes del código** (6-dic-2026), como pide la skill `modulo`
y `../bases/05-modulos.md`, «Cuándo nace un módulo nuevo». Es la propuesta
`../propuestas/talento-modulo-empleo.md` traducida al monorepo nuevo y
recortada a la ola 5, con las correcciones del plan del 6-dic-2026
(`../propuestas/talento.md`, «Lo que se decidió el 6 de diciembre de 2026:
construir Talento de verdad»). Donde las dos digan distinto, vale esta página
para el monorepo nuevo.

El módulo se llama `empleo`, el término del negocio. «Talento» es un texto de
la marca, y si cambia, el módulo no cambia. Lo que pide está en
`../requerimientos/RF-TAL.md`.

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
| `empleo.aviso_opcion` | `negocio` | Cada opción: el sueldo bruto (`nucleo.importe` con su moneda), la unidad de pago y el oficio con clave foránea, las horas por semana y cuántas personas busca |
| `empleo.aviso_version` | `libro` | Cada versión publicada del aviso: lo que aceptó la persona al postular |
| `empleo.pregunta_del_aviso` | `negocio` | Las preguntas del aviso, solo del catálogo de preguntas permitidas |
| `empleo.publicacion_usada` | `libro` | Una fila por publicación o renovación, con su fecha y su plan |
| `empleo.lectura_del_dia` | `negocio` | El cupo de lecturas: única por negocio y día, y es la fila que se traba al leer |

De la persona (clase `persona`):

| Tabla | Qué guarda |
|---|---|
| `empleo.perfil_postulante` | El perfil rápido. Ningún negocio lo lee |
| `empleo.postulacion` | Una por aviso público y cuenta: la copia de lo enviado, las versiones del aviso y del consentimiento, su `situacion` de un catálogo, su `version` y `vence_en`. Apunta al aviso público, no al aviso del negocio |
| `empleo.postulacion_evento` | Cada paso, por una transición del catálogo. No es libro: se vacía al olvidar |
| `empleo.mensaje` | La conversación, desde Me interesa (decisión D2). No es libro: se vacía al olvidar |
| `empleo.entrevista` | Las citas. Una vigente por postulación, con un índice único parcial |
| `empleo.postulacion_vista` | Quién leyó cada postulación, cuándo y por qué puerta. La escribe la puerta de lectura antes de entregar |
| `empleo.operacion_de_persona` | Las operaciones ya hechas por la persona, con su `op_id` y solo el identificador del resultado |

Del plano de control:

| Tabla | Qué guarda |
|---|---|
| `control.verificacion_negocio` | Cómo se verificó el RUC del negocio y cuándo. Sin DNI |
| `control.revision_del_equipo` | La cola del equipo: el primer aviso de cada negocio y los reportes, con su resolución y su segundo paso |
| `control.reporte_de_aviso` | Los reportes, con su motivo de una lista cerrada |
| `control.olvido` | Solo el identificador resumido de cada persona olvidada. Se guarda también fuera de la base, para volver a olvidar después de restaurar una copia |

Lo público (clase `comun`, con un rol de solo lectura):

| Tabla | Qué guarda |
|---|---|
| `empleo.aviso_publicado` | La cara pública: sin la dirección exacta y sin el negocio. Con su país, su distrito, su oficio, su fecha y un índice de texto en español sin tildes |

Catálogos: `empleo.transicion`, `empleo.motivo` (lista cerrada),
`empleo.unidad_de_pago`, `empleo.oficio`, `empleo.pregunta_permitida` y
`empleo.consentimiento_version` (el texto, con vigencia).

Quedan fuera de la ola: las notas del negocio, las opiniones, los sellos, la
relación laboral, el descarte anticipado, el primer día y el CV.

## Las políticas

- Lo del negocio, por `nucleo.tenant_actual()`. Lo de la persona, por
  `nucleo.cuenta_actual()`.
- El rol del servidor no tiene `SELECT` sobre `empleo.postulacion` para el
  negocio. Lo revisa el verificador del catálogo.
- Nada baja al teléfono: el registro del módulo declara sus streams vacíos.
- Deuda con fecha, antes de abrir: el camino para particionar
  `empleo.postulacion_vista` (hoy CV032 lo rechaza).

## Su puerta pública

| Puerta | Quién la llama | Qué hace |
|---|---|---|
| `empleo.publicar_aviso`, `empleo.renovar_aviso`, `empleo.cerrar_aviso` | Un integrante con permiso para publicar, con su negocio abierto | En una sola transacción: revisa el RUC, el sueldo de cada opción contra el mínimo vigente y la publicación del plan (trabando y contando), anexa la publicación usada y escribe `empleo.aviso_publicado` con una función definer. El primer aviso del negocio queda en la cola del equipo |
| `empleo.leer_postulaciones` | Un integrante con permiso para revisar | Definer, con un rol propio sin BYPASSRLS y `search_path` vacío. En la misma transacción revisa el permiso, traba `empleo.lectura_del_dia`, descuenta, anota la vista y entrega la copia con el número de la postulación, nunca el de la cuenta, y «cumple la edad», nunca la fecha de nacimiento |
| `empleo.postular`, `empleo.retirar_postulacion` | La persona, con `portero.abrir_persona` | Revisa la edad mínima, el cupo y que el aviso siga público; guarda la copia y sus versiones |
| `empleo.responder` | Un integrante con permiso para revisar | Los tres toques, solo por las transiciones del catálogo y con un motivo que el aviso respalda |
| `empleo.escribir_mensaje` | La persona o un integrante | Desde Me interesa, con el aviso de no escribir datos sensibles |
| `empleo.proponer_entrevista`, `empleo.aceptar_entrevista`, `empleo.cancelar_entrevista` | El negocio y la persona | Una cita vigente por postulación. Al aceptar se liberan el celular y la dirección |
| `empleo.olvidar_persona` | La persona, o el equipo al descubrir a un menor | Vacía todo lo suyo en las tablas de la persona y en las operaciones guardadas, deja el identificador resumido en `control.olvido` y no toca los libros. Se puede repetir |
| `empleo.reportar_aviso` | Cualquiera | Deja el caso en la cola del equipo |
| `empleo.resolver_revision` | Una persona de `control.equipo_coddvisor`, con segundo paso | Aprueba o rechaza, con su motivo. Cada lectura queda anotada. No ve postulaciones salvo las de un aviso reportado |

pg-boss queda solo para `revisar_ruc` y `anonimizar_vencidos`, con argumentos
que son solo identificadores.

## Las rutas

Reglas de todas las rutas:

- La sesión de Better Auth y el negocio activo salen de la sesión.
- El portero se abre en cada pedido.
- Todo pasa en una transacción, y toda escritura lleva `op_id`, también el PUT.
- Los errores van como problem+json con una clave de texto.
- Lo ajeno responde 404, nunca 403.
- Todo lo que no es `/publico` responde `Cache-Control: private, no-store`.
- Todo pedido que cambia algo exige el origen de Talento.
- La cookie es `__Host-coddvisor-talento`.

Avisos: `POST /api/talento/avisos`, `PUT /api/talento/avisos/{id}`,
`POST /api/talento/avisos/{id}/publicar`, `/renovar` y `/cerrar`, y
`GET /api/talento/avisos`.

Público: `GET /api/talento/publico/avisos` (por cursor, con caché en el
borde), `GET /api/talento/publico/avisos/{id}` y
`POST /api/talento/publico/avisos/{id}/reportes`.

Persona: `GET` y `PUT /api/talento/perfil`, `POST /api/talento/postulaciones`,
`GET /api/talento/mis-postulaciones`, `GET /api/talento/mis-postulaciones/{id}`,
`POST /api/talento/mis-postulaciones/{id}/retirar` y
`POST /api/talento/olvidarme`.

Negocio que revisa: `GET /api/talento/negocio/avisos/{id}/postulaciones`,
`GET /api/talento/negocio/postulaciones/{id}` (anota la vista),
`POST /api/talento/negocio/postulaciones/{id}/toques`, `GET` y
`POST /api/talento/negocio/postulaciones/{id}/mensajes`,
`POST /api/talento/negocio/postulaciones/{id}/entrevistas` y
`POST /api/talento/entrevistas/{id}/aceptar` y `/cancelar`.

Equipo: `GET /api/equipo/talento/revisiones` y
`POST /api/equipo/talento/revisiones/{id}/resolver`.

## La puerta de Cloudflare: el diseño escrito

Se escribe ahora (crítica C6) y se construye cuando exista el entorno alojado.
Su construcción es condición para abrir, no para construir la ola.

`coddvisor-talento` es un Worker de Cloudflare delante de
talento.coddvisor.com. Sirve la web de `aplicaciones/talento` y pasa `/api` al
servidor de Fly en São Paulo.

1. **El secreto compartido.** La puerta agrega a cada pedido que pasa al
   servidor una cabecera con un secreto que solo conocen ella y el servidor.
   Vive en los secretos de Cloudflare y de Fly, nunca en el repositorio
   (RNF-SEG-02), y se puede rotar con dos valores vigentes a la vez.
2. **El servidor rechaza lo que no trae la puerta.** Todo pedido a `/api` sin
   el secreto, o con uno que no coincide, responde 404 antes de abrir la base.
   Así nadie llega al servidor saltándose la puerta, sus frenos y su caché.
3. **La cookie.** `__Host-coddvisor-talento`: HttpOnly, Secure, SameSite=Lax,
   `Path=/` y sin `Domain`, así queda atada a talento.coddvisor.com y ningún
   otro subdominio de Coddvisor la recibe ni la pisa. La puerta no la lee ni la
   cambia: pasa.
4. **El origen revisado.** Todo pedido que cambia algo (POST, PUT, PATCH,
   DELETE) trae `Origin` igual al de Talento, o se rechaza en la puerta y otra
   vez en el servidor. El regreso de Google solo vuelve a ese origen.
5. **La caché.** Solo `/api/talento/publico/*` se guarda en el borde. Lo
   demás pasa sin guardarse, y el servidor responde `private, no-store`.
6. **Lo que la puerta no guarda.** No anota cuerpos de pedidos, cookies ni
   cabeceras de autorización en sus registros. Cuenta en la lista de quién
   recibe datos (RNF-PRI-03) y en el inventario de dónde quedan datos de una
   persona.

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
  `../propuestas/talento.md`.
