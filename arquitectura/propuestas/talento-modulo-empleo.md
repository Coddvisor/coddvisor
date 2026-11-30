# Módulo `empleo`: la bolsa de trabajo de Coddvisor Talento

Estado: **propuesta para aprobar**. Es la página que pide
[05-modulos.md](../bases/05-modulos.md) («Cuándo nace un módulo nuevo») antes
de crear un módulo: qué resuelve, qué tablas tiene, qué ofrece a los demás y
de quién depende. No es código ni migración. Sale de
[talento.md](talento.md), «La estructura de la plataforma», decidida el
30-nov-2026.

El módulo se llama `empleo`, que es el término del negocio. «Talento» es la
marca que ven las personas, y es un dato: si cambia, el módulo no cambia.

## Qué resuelve

Que un negocio publique un trabajo con el sueldo a la vista, que una persona
postule desde su celular y que los dos sepan siempre en qué va la postulación.
Tiene tres lados:

- **Quien busca trabajo**: su perfil, sus postulaciones y sus conversaciones.
- **Quien busca personal**: sus avisos, sus postulantes y lo que anota de
  ellos.
- **El equipo de Coddvisor**: la revisión de los negocios sin RUC y los
  reportes de avisos.

## De quién depende y quién depende de él

| Usa a | Para qué |
|---|---|
| `nucleo` | La empresa y sus locales (de ahí sale la dirección del aviso), y el sueldo mínimo con su vigencia (`nucleo.parametro_legal`), leído con la fecha en que se publica |
| `identidad` | La cuenta de cada persona, abrir un negocio al publicar por primera vez y saber qué integrante actúa y con qué permisos. Más adelante, sumar revisores y sumar a su equipo a quien se contrata, con `identidad.invitar`, que espera a la fase 2 del segundo paso para lo grave (02-base-de-datos.md) |
| `configuracion` | Los derechos del plan: cuántas publicaciones trae al mes cada plan, también el del ERP |

**Nadie usa a `empleo`.** Como la comunidad, no lee nada de los negocios que
no sea suyo, y ningún módulo de negocio lo necesita. Así no hay círculos:
`identidad` y `configuracion` no saben que `empleo` existe.

Lo que es de un país (el sueldo mínimo, las reglas de las prácticas y si un
RUC está activo y habido) llega del paquete del Perú y de catálogos con
vigencia. Nunca se escribe dentro del módulo.

La fila para la tabla de 05-modulos.md se agrega el día en que llegue el primer
código, como manda esa página:

| Módulo | Qué resuelve | Usa a |
|---|---|---|
| `empleo` | Avisos, postulaciones y negocios verificados de Talento, la bolsa de trabajo | nucleo, identidad, configuracion |

## Sus tablas

Tres dueños: el negocio, la persona y todos. Lo del negocio vive dentro del
negocio. Lo de la persona vive en el banco de postulantes de Coddvisor, fuera
de los negocios, y la aplicación no lo puede leer. Lo de todos se lee sin
entrar a ningún negocio.

| Tabla | Dueño | Clase | Qué guarda |
|---|---|---|---|
| `aviso` | Negocio | `negocio` | El aviso que el negocio prepara y edita: el puesto, las tareas, lo que busca, el lugar y las preguntas |
| `aviso_opcion` | Negocio | `negocio` | Cada forma del puesto, hasta el tope (un dato): tipo de persona, horario, pago, si es al mes, por día o por hora, y vacantes |
| `publicacion_usada` | Negocio | `libro` | Una fila por publicación o renovación, con su fecha y su plan. Las del mes se cuentan sumando, así que el día 1 no hay nada que reiniciar |
| `nota_del_negocio` | Negocio | `libro` | Los hechos que el negocio anota de una postulación, elegidos de una lista cerrada, como «vino a la entrevista». Sin texto libre ni datos de la persona: así olvidarla no toca este libro, que no se vacía (BD-10). Solo los ve él, y nunca son listas de «no contratar» |
| `verificacion_negocio` | Negocio, cuidado por Coddvisor | `control` | Por qué camino se verificó (con RUC o sin RUC), qué se revisó, cuándo y quién. Guarda el número de DNI `[sensible]` y nunca se publica. Vive en el banco porque el equipo la resuelve sin abrir ningún negocio |
| `perfil_postulante` | Persona | `control` | El perfil rápido (nombre, distrito, oficios, estudios, experiencia, disponibilidad y celular) y el CV, si lo tiene |
| `postulacion` | Persona y negocio | `control` | Una por cuenta y aviso: la opción elegida, las respuestas, el mensaje y la etapa |
| `postulacion_evento` | Persona y negocio | `control` | Cada paso de la postulación, con quién lo dio y cuándo. Solo se anexa, salvo al olvidar, que vacía lo personal y deja `olvidado_en` |
| `mensaje` | Persona y negocio | `control` | La conversación, que se abre cuando el negocio marca ♥. Solo se anexa, salvo al olvidar, igual que los eventos |
| `opinion` | Persona | `control` | Cada opinión de quien tuvo una relación real con el negocio, con sus respuestas cerradas |
| `negocio_publicado` | Coddvisor | `control` | Qué negocio está detrás de cada ficha y cada aviso públicos, y los pedidos de publicar, cerrar o pausar que esperan su segundo paso |
| `aviso_publicado` | Todos | `comun` | La cara pública del aviso: lo que se ve sin cuenta, sin la dirección exacta y sin decir en su fila de qué negocio es |
| `ficha_publica` | Todos | `comun` | El nombre del negocio, su distrito, su insignia («RUC activo y habido» o «Negocio revisado por Coddvisor») y su cifra de respuesta |
| `resumen_de_opiniones` | Todos | `comun` | «6 de 6 dicen que…», solo desde el mínimo de opiniones (un dato). Se recalcula por tandas y con margen sobre el mínimo, como en la comunidad (02-base-de-datos.md), para que el negocio no deduzca quién opinó al verlo cambiar justo después de contratar o descartar a alguien |

**Por qué la persona no tiene `tenant_id`.** No es un negocio ni pertenece a
uno: es una cuenta (`control.cuenta`). Si su postulación viviera dentro de cada
negocio, «Mis postulaciones» tendría que entrar a negocios de los que no es
integrante, y el portero, con razón, no la deja. Si su perfil se copiara en
cada negocio al postular, olvidarla (Ley 29733) obligaría a corregir cada
copia. En el banco de postulantes todo lo suyo está en un solo lugar, y lo
cuidan las puertas.

**Lo público de un negocio es nuevo para la base.** Un aviso publicado es de un
negocio y lo ve todo el mundo. Hoy la clase `comun` es «de todos, que no son de
ningún negocio» y no lleva `tenant_id` (BD-02). Por eso lo público de `empleo`
no dice en su fila de qué negocio es: lo guarda `negocio_publicado`, en el
banco. Y se escribe en un segundo paso, sin ningún negocio abierto, para que
sus sellos no queden con la membresía de un negocio, que es el porqué de CV014.

**Las reglas de la base que hay que cambiar, sin saltarlas.** Cada una se
cambia como manda [06-antes-de-unir.md](../bases/06-antes-de-unir.md) (la
página, la revisión automática y una prueba), en la misma solicitud que traiga
la primera migración de `empleo`, y la aprueba la fundadora:

1. **La definición de la clase `comun`** (02-base-de-datos.md), para que
   admita lo que un negocio publica sin decir cuál es.
2. **BD-16**, que hoy dice que toda tabla `comun` vive en el esquema
   `comunidad`. La propuesta es que viva en el esquema de su módulo, y que ese
   módulo figure en la lista. Las tablas `control` nuevas entran también a su
   lista cerrada (`tablasDeControl`), cada una con su porqué.
3. **Las firmas y el rol de `empleo`.** Hoy el portero solo revisa las firmas
   de identidad y de la comunidad (`portero.exigir_firma_de_identidad` y
   `portero.exigir_firma_de_comunidad`). `empleo` necesita su propia función y
   su propio rol, con sus permisos por tabla (BD-05). Ese rol lee la empresa y
   el local de un negocio abierto, algo que el rol de la comunidad no hace.

BD-17 se cumple como en todo el sistema: las columnas `[personal]` y
`[sensible]` (nombre, celular, DNI, CV y mensajes) se crean sin resúmenes de la
base.

## Los estados que la base hace imposibles

Lo que nunca debe existir, y qué lo impide. Se escriben como restricciones de
la base, no como revisiones del programa.

| Nunca | Lo impide |
|---|---|
| Dos postulaciones de la misma cuenta al mismo aviso | Una clave única por aviso y cuenta. No hace falta volver a postular para que lo vean |
| Una opción publicada sin pago, o sin decir si es al mes, por día o por hora | Columnas obligatorias y una revisión de la base sobre cada opción |
| Un pago por debajo del mínimo de ley de la fecha en que se publica | La puerta que publica lee `nucleo.parametro_legal` con esa fecha, en la misma transacción |
| Un aviso publicado de un negocio sin verificación vigente | Solo la puerta que publica escribe `aviso_publicado`, y lo revisa antes. Si la verificación cae después (el RUC pasa a baja o a no habido, o el equipo rechaza el caso), la misma puerta que la cambia pausa los avisos públicos del negocio, en la misma transacción |
| Más publicaciones en el mes que las del plan | La puerta traba una fila del negocio antes de contar, como las puertas de la comunidad traban `participante`. Así, dos publicaciones al mismo tiempo no gastan dos veces la última |
| Una postulación que cambia de etapa sin dejar rastro | La etapa solo la mueve una puerta, que anexa su evento con quién lo hizo, en la misma transacción |
| Una opinión de quien no tuvo una relación real, o dos opiniones por postulación | Una clave única por postulación, y la puerta exige que haya habido ♥, entrevista o contrato |
| Un negocio que ve el perfil de alguien que no le postuló | El perfil es `control`, la aplicación no lo lee, y la puerta exige la postulación al aviso de ese negocio |
| Una postulación a prácticas de quien no estudia ni egresó | La puerta de postular lo revisa con los estudios del perfil y las reglas del tipo de puesto, que son datos |

## Su puerta pública

Las funciones que ofrece. Todas firman con la llave del servicio y propósitos
`empleo_`, que el portero tendrá que separar de los de identidad y de la
comunidad con su propia función (punto 3 de las reglas que cambian, arriba).

| Puerta | Quién la llama | Con qué negocio abierto | Qué hace |
|---|---|---|---|
| `empleo.publicar_aviso`, `empleo.renovar_aviso` | Un integrante con permiso para publicar | El suyo | Revisa la verificación, el pago de cada opción y que quede una publicación. Anexa la publicación usada, marca el aviso y deja el pedido de publicar en `negocio_publicado` |
| `empleo.cerrar_aviso` | Un integrante con permiso para publicar | El suyo | Marca el aviso cerrado, deja el pedido de cerrarlo y les manda a los demás postulantes un mensaje amable |
| `empleo.sacar_lo_publicado` | El servicio, después de cada pedido y hasta que no quede nada | Ninguno | El segundo paso: escribe, archiva o pausa la cara pública de un pedido por llamada, como `comunidad.sacar_la_tanda`. Se puede repetir sin duplicar |
| `empleo.postular` | La cuenta | Ninguno, como las puertas de la comunidad (CV014) | Crea la postulación y su primer evento |
| `empleo.mover_postulacion` | Un integrante con permiso para revisar postulantes | El suyo | ✕ No esta vez, ♥ Me interesa, ✓ Contratar, la invitación a entrevista y deshacer. Anexa el evento y el mensaje automático |
| `empleo.escribir_mensaje` | La persona o un integrante | El suyo, o ninguno si es la persona | Anexa un mensaje, solo desde ♥ en adelante |
| `empleo.anotar_hecho` | Un integrante | El suyo | Anexa a `nota_del_negocio` un hecho de la lista cerrada |
| `empleo.opinar` | La cuenta | Ninguno | Anexa la opinión. El resumen se recalcula después, por tandas |
| `empleo.pedir_verificacion` | El dueño | El suyo | Coteja el RUC o deja el caso en la cola del equipo |
| `empleo.resolver_revision` | Una persona del equipo de Coddvisor | Ninguno: el soporte entra a un negocio solo para leer | Aprueba o rechaza el caso, con su motivo, y si lo rechaza pausa los avisos públicos. Cómo se autoriza al equipo fuera de un negocio es nuevo y está en «Lo que falta antes de construir» de [talento.md](talento.md) |
| `empleo.olvidar_postulante` | La cuenta | Ninguno | Vacía los datos de la persona en el banco de postulantes y deja `olvidado_en`, como `comunidad.olvidar_perfil`. No puede fallar |

Para leer:

- **El negocio**: `empleo.postulaciones_del_aviso`, por cursor y nunca sin
  límite, y `empleo.perfil_para_el_negocio`, solo con una postulación abierta
  o dentro del plazo después de cerrarla (un dato que confirma el abogado).
- **La persona**: `empleo.mis_postulaciones` y `empleo.conversacion`,
  firmadas con su cuenta.
- **Todos**: lo público (`aviso_publicado`, `ficha_publica` y
  `resumen_de_opiniones`) se lee con `SELECT`, como la comunidad.

## Dónde empieza y termina cada operación

Cada una ocurre entera en una transacción, o no ocurre.

- **Publicar**, en dos pasos, cada uno entero. Primero, con el negocio
  abierto: revisar la verificación y el pago, trabar y contar, anexar la
  publicación usada, marcar el aviso y dejar el pedido. Después, sin ningún
  negocio abierto: escribir la cara pública. Si el segundo paso falla, el
  pedido espera y se repite; el aviso aparece unos segundos después, y la
  publicación no se gasta dos veces.
- **Postular**: la postulación, su primer evento y el conteo del aviso.
- **Mover una postulación**: la etapa, su evento y el mensaje automático.
- **Contratar y sumar al equipo son dos operaciones**, cada una entera. Si
  sumar al equipo falla, la persona sigue contratada y el panel ofrece sumarla
  otra vez. Contratar no depende de `identidad`.
- **Si dos integrantes mueven la misma postulación a la vez** (uno marca ✕ y
  otro ♥), la puerta traba la postulación y revisa su versión. El segundo ve
  «Otra persona de su equipo ya respondió», con lo que se hizo.

## Lo que necesita una revisión independiente

Las puertas que unen un negocio abierto con el banco de postulantes son algo
nuevo para `empleo`: la comunidad nunca trabaja con un negocio abierto, y aquí
el negocio lee lo de una persona. `identidad` ya cruza esa frontera al abrir
un negocio. Antes de darlas por listas, una revisión que no parta de esta
página intenta romperlas con casos adversos: un integrante sin permiso, un
aviso de otro negocio, una postulación cerrada hace más del plazo y una cuenta
olvidada.

## Lo que no trae, a propósito

- **Los planes de pago.** Sus datos y su cobro llegan después, cuando se hayan
  probado con dueños ([talento.md](talento.md), «Los planes»). La tabla de
  publicaciones usadas ya guarda con qué plan se usó cada una.
- **Ni el código por celular ni el alta con correo.** Al abrir, se entra con
  Google ([talento.md](talento.md), «La estructura de la plataforma», punto
  4).
- **WhatsApp.** Los mensajes viven en la página, y WhatsApp será un aviso más
  cuando se decida su proveedor.
- **El padrón de SUNAT.** Se diseña una sola vez, para Talento y para el ERP,
  en el paquete del Perú ([talento.md](talento.md), «Lo que falta antes de
  construir», punto 4).
- **Los trabajos programados.** Que el aviso venza a los 30 días y que la
  postulación sin respuesta se cierre a los 10 piden un trabajo de fondo y su
  llave (`trabajos`), que todavía no existe
  (`herramientas/migrador/configuracion.mjs`). Se decide al escribir la
  migración si se crea esa llave o si el vencimiento se calcula con la fecha al
  leer.
