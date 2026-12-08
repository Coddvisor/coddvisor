# Módulo `empleo`: la bolsa de trabajo de Coddvisor Talento

Estado: **propuesta para aprobar**. Es la página que pide
[05-modulos.md](../../bases/05-modulos.md) («Cuándo nace un módulo nuevo») antes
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

Lo que es de un país (el sueldo mínimo, la edad mínima para postular, las
reglas de las prácticas y si un RUC está activo y habido) llega del paquete del Perú y de catálogos con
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
| `aviso` | Negocio | `negocio` | El aviso que el negocio prepara y edita: el puesto, las tareas, lo que busca, el lugar y las preguntas. La fecha de su primera publicación, que pide Google y nunca cambia, no se guarda aquí, donde el negocio edita: sale de la primera fila de `publicacion_usada`, que solo se anexa. La de la última renovación, que ordena la lista, sale de la última. No guarda cuántas postulaciones tiene: se cuentan con un índice |
| `aviso_opcion` | Negocio | `negocio` | Cada forma del puesto, hasta el tope (un dato): tipo de persona, horario, horas por semana, pago (monto o rango, siempre bruto), su unidad de un catálogo (por hora, por día, por semana o al mes) y vacantes |
| `publicacion_usada` | Negocio | `libro` | Una fila por publicación o renovación, con su fecha y su plan. Las del mes se cuentan sumando, así que el día 1 no hay nada que reiniciar |
| `nota_del_negocio` | Negocio | `libro` | Los hechos que el negocio anota de una postulación, elegidos de una lista cerrada, como «vino a la entrevista». Sin texto libre ni datos de la persona: así olvidarla no toca este libro, que no se vacía (BD-10). Solo los ve él, y nunca son listas de «no contratar» compartidas entre negocios |
| `verificacion_negocio` | Negocio, cuidado por Coddvisor | `control` | Por qué camino se verificó (con RUC o sin RUC), qué se revisó, cuándo y quién. No guarda el DNI (decidido el 1-dic-2026) y nunca se publica. Vive en el banco porque el equipo la resuelve sin abrir ningún negocio |
| `perfil_postulante` | Persona | `control` | El perfil rápido (nombre, fecha de nacimiento, distrito, oficios, estudios, experiencia, disponibilidad y celular) y la referencia a su CV, si lo subió (decidido el 1-dic-2026; el archivo vive fuera de la base). Lo ve solo la persona: ningún negocio lo lee |
| `postulacion` | Persona y negocio | `control` | Una por cuenta y aviso: la opción elegida, las respuestas, el mensaje, la copia de lo que la persona envió del perfil, la etapa (dónde va) y el resultado (activa, descartada, contratada, retirada o cerrada, con su motivo) |
| `postulacion_evento` | Persona y negocio | `control` | Cada paso de la postulación, con quién lo dio y cuándo, apuntando a una transición permitida del catálogo. Solo se anexa, salvo al olvidar, que vacía lo personal y la cuenta y deja `olvidado_en` |
| `mensaje` | Persona y negocio | `control` | La conversación, que se abre cuando el negocio marca ♥. Solo se anexa, salvo al olvidar, igual que los eventos |
| `postulacion_vista` | Coddvisor | `control` | Quién vio cada postulación, cuándo y por qué puerta (la lista, el detalle o el PDF). La escriben las puertas de lectura antes de entregar. Se guarda al menos dos años (DS 016-2024-JUS, art. 46.3) y después se anonimiza. Dice a qué negocios avisar cuando la persona pide que la olviden, y con ella se cuenta el cupo del día |
| `opinion` | Persona | `control` | Cada opinión de quien tuvo una relación real con el negocio, con sus respuestas cerradas |
| `negocio_publicado` | Coddvisor | `control` | Qué negocio está detrás de cada ficha y cada aviso públicos, y los pedidos de publicar, cerrar o pausar que esperan su segundo paso. Un pedido de publicar puede quedar «en revisión» (viaje o alojamiento, lo que marcan las reglas, el primer aviso de un negocio sin RUC): el segundo paso lo salta hasta que una persona del equipo lo apruebe |
| `aviso_publicado` | Todos | `comun` | La cara pública del aviso: lo que se ve sin cuenta, sin la dirección exacta y sin decir en su fila de qué negocio es |
| `ficha_publica` | Todos | `comun` | El nombre del negocio, su distrito, su insignia («RUC activo y habido» o «Negocio revisado por Coddvisor») y su cifra de respuesta |
| `resumen_de_opiniones` | Todos | `comun` | En franjas («la mayoría dice que…»), solo desde el mínimo de opiniones (un dato, 5 al abrir), nunca «todos» ni «nadie», porque cuando todos dicen lo mismo la cifra delata a cada uno. Se recalcula por tandas y con margen sobre el mínimo, como en la comunidad (02-base-de-datos.md), para que el negocio no deduzca quién opinó al verlo cambiar justo después de contratar o descartar a alguien |

**Por qué la persona no tiene `tenant_id`.** No es un negocio ni pertenece a
uno: es una cuenta (`control.cuenta`). Si su postulación viviera dentro de cada
negocio, «Mis postulaciones» tendría que entrar a negocios de los que no es
integrante, y el portero, con razón, no la deja. Si su perfil se copiara
dentro de cada negocio al postular, olvidarla (Ley 29733) obligaría a corregir
cada copia. Por eso la copia de lo que envió vive en su postulación, en el
banco de postulantes: todo lo suyo está en un solo lugar, y lo cuidan las
puertas.

**Por qué `postulacion_evento` y `mensaje` son `control` y no `libro`.** Solo
se anexan, como un libro, pero un libro no se vacía ni para olvidar (BD-10).
Si alguien los pasara a `libro`, la persona ya no podría pedir que la olviden.

**Lo público de un negocio es nuevo para la base.** Un aviso publicado es de un
negocio y lo ve todo el mundo. Hoy la clase `comun` es «de todos, que no son de
ningún negocio» y no lleva `tenant_id` (BD-02). Por eso lo público de `empleo`
no dice en su fila de qué negocio es: lo guarda `negocio_publicado`, en el
banco. Y se escribe en un segundo paso, sin ningún negocio abierto, para que
sus sellos no queden con la membresía de un negocio, que es el porqué de CV014.

**Las reglas de la base que hay que cambiar, sin saltarlas.** Cada una se
cambia como manda [06-antes-de-unir.md](../../bases/06-antes-de-unir.md) (la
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
`[sensible]` (nombre, fecha de nacimiento, celular, la copia de lo enviado
y los mensajes) se crean sin resúmenes de la
base.

## Lo que suma el 3-dic-2026

[talento-postular-con-criterio-y-sellos.md](talento-postular-con-criterio-y-sellos.md)
agrega los cupos, los toques, la entrevista, los compromisos y los sellos.
Para el módulo cambian tres cosas.

**La postulación tiene una sola `situacion`.** La etapa y el resultado de la
tabla de arriba pasan a ser una columna, con nueve valores de un catálogo
(BD-06, sin tipos enumerados): `enviada`, `vista`, `me_interesa`,
`en_reserva`, `contratada`, `descartada`, `retirada`, `cerrada_por_plazo` y
`cerrada_con_aviso`. Las transiciones siguen en el catálogo de transiciones
permitidas, y cada evento apunta a una. Solo `enviada` y `vista` ocupan
cupo, y solo en sus primeros 10 días (un dato): la puerta lo cuenta con esas
fechas al postular. Una `retirada` con el motivo «Ya no me interesa» lo
ocupa 48 horas más. `estado` sigue diciendo si la fila se muestra (BD-18).

**La entrevista va en su propia tabla.** Una postulación puede tener más de
una cita (la primera se cancela, se propone otra). Su `situacion` tiene siete
valores: `propuesta`, `aceptada`, `cancelada`, `cancelada_tarde`, `llego`,
`no_llego` y `en_disputa`.

**Las tablas nuevas** (diez, con `entrevista`), con su clase, lo que guardan y hasta cuándo, en la
propuesta, «Los datos». Las que viven en el banco, porque las lee el equipo o
una tarea sin abrir ningún negocio (CV014), son `relacion_laboral`,
`descarte_anticipado` y `prueba_de_sello`.

Estados que también se hacen imposibles:

| Nunca | Lo impide |
|---|---|
| Más postulaciones que ocupan cupo que el tope de la persona | La puerta de postular traba la fila de la persona y cuenta las que ocupan cupo antes de escribir, como el cupo del día de los negocios |
| Una postulación a un negocio que descartó por adelantado a la persona | La puerta de postular busca un `descarte_anticipado` vigente para ese negocio, ese oficio y esa cuenta, y responde con su fecha |
| Dos citas vigentes para la misma postulación | Un índice único parcial sobre las citas `propuesta` o `aceptada` de cada postulación |
| Un plantón marcado sin la ventana de la cita | La puerta solo acepta `no_llego` después de la hora de la cita y antes del plazo para marcarlo |
| Un sello que se muestra sin su evaluación del mes | `ficha_publica` solo la escribe la tarea de `evaluacion_de_sello`, con su `op_id` por negocio y mes |
| Un negocio que publica con deuda de respuesta | La puerta que publica cuenta las postulaciones cerradas sin respuesta del local en la ventana, en la misma transacción |

## Los estados que la base hace imposibles

Lo que nunca debe existir, y qué lo impide. Se escriben como restricciones de
la base, no como revisiones del programa.

| Nunca | Lo impide |
|---|---|
| Dos postulaciones de la misma cuenta al mismo aviso | Una clave única por aviso y cuenta. No hace falta volver a postular para que lo vean. Al olvidar se vacía la cuenta, y entonces la persona puede volver a postular: es una relación nueva, con su propio consentimiento, y es a propósito |
| Una postulación que cambia de un modo que no está permitido | La etapa y el resultado van en dos columnas. Cada evento guarda de dónde sale y a dónde llega, y ese par apunta con llave foránea a un catálogo de transiciones permitidas, sin tipos enumerados (BD-06). La llave prueba que el paso existe; que salga del estado actual lo asegura la puerta, que traba la postulación y revisa su versión. Mientras el aviso está abierto, descartada y contratada vuelven a activa dentro de un plazo (un dato), y la persona que se retiró puede volver a postular en la misma fila, con una copia nueva. Con el aviso cerrado, el catálogo no tiene salida |
| Un negocio que lee una postulación sin que quede anotado | La única puerta de lectura escribe `postulacion_vista` antes de entregar, en la misma transacción. La aplicación no lee `postulacion` |
| Una persona menor de la edad mínima que postula | La puerta de postular compara la fecha de nacimiento con la edad mínima del país, que es un dato (18 al abrir) |
| Prácticas en un negocio sin RUC | La puerta que publica exige el RUC para toda opción de prácticas |
| Una opción publicada sin pago, sin su unidad (por hora, por día, por semana o al mes) o sin horas por semana | Columnas obligatorias, la unidad con llave foránea a su catálogo y una revisión de la base sobre cada opción |
| Un aviso «en revisión» que sale al público sin que una persona del equipo lo apruebe | `empleo.sacar_lo_publicado` solo escribe la cara pública de los pedidos que no están en revisión, y solo `empleo.resolver_revision` los libera |
| Un negocio que lee más postulaciones al día que su cupo | Las puertas de lectura traban una fila del negocio y cuentan sus vistas del día antes de entregar, como al publicar. Dos lecturas al mismo tiempo no gastan juntas la última |
| Un pago por debajo del mínimo de ley de la fecha en que se publica | La puerta que publica lee `nucleo.parametro_legal` con esa fecha, en la misma transacción |
| Un aviso publicado de un negocio sin verificación vigente | Solo la puerta que publica escribe `aviso_publicado`, y lo revisa antes. Si la verificación cae después (el RUC pasa a baja o a no habido, o el equipo rechaza el caso), la misma puerta que la cambia pausa los avisos públicos del negocio, en la misma transacción |
| Más publicaciones en el mes que las del plan | La puerta traba una fila del negocio antes de contar, como las puertas de la comunidad traban `participante`. Así, dos publicaciones al mismo tiempo no gastan dos veces la última |
| Una postulación que cambia de etapa sin dejar rastro | La etapa solo la mueve una puerta, que anexa su evento con quién lo hizo, en la misma transacción |
| Una opinión de quien no tuvo una relación real, o dos opiniones por postulación | Una clave única por postulación, y la puerta exige que haya habido ♥, entrevista o contrato |
| Un negocio que ve el perfil de alguien que no le postuló | Ningún negocio lee el perfil: lee la copia guardada en la postulación, y la puerta exige que sea a un aviso de ese negocio |
| Un negocio que ve el celular o el correo antes de tiempo | La puerta de lectura no los entrega antes de la entrevista, salvo que la persona los haya liberado |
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
| `empleo.postular` | La cuenta | Ninguno, como las puertas de la comunidad (CV014) | Revisa la edad mínima, crea la postulación con la copia de lo que la persona envió y su primer evento. No toca el aviso |
| `empleo.actualizar_postulacion` | La cuenta | Ninguno | Guarda una copia nueva de lo que la persona envía, con su consentimiento, por ejemplo si corrigió su celular |
| `empleo.retirar_postulacion` | La cuenta | Ninguno | Deja la postulación con el resultado «retirada». Es revocar el consentimiento de esa entrega, y no cuenta contra la cifra de respuesta del negocio. Mientras el aviso está abierto, la persona puede volver a postular con `empleo.actualizar_postulacion` |
| `empleo.mover_postulacion` | Un integrante con permiso para revisar postulantes | El suyo | ✕ No esta vez, ♥ Me interesa, ✓ Contratar, la invitación a entrevista y deshacer, solo por las transiciones del catálogo. Anexa el evento y el mensaje automático |
| `empleo.escribir_mensaje` | La persona o un integrante | El suyo, o ninguno si es la persona | Anexa un mensaje, solo desde ♥ en adelante |
| `empleo.anotar_hecho` | Un integrante | El suyo | Anexa a `nota_del_negocio` un hecho de la lista cerrada |
| `empleo.opinar` | La cuenta | Ninguno | Anexa la opinión. El resumen se recalcula después, por tandas |
| `empleo.pedir_verificacion` | El dueño | El suyo | Coteja el RUC o deja el caso en la cola del equipo |
| `empleo.resolver_revision` | Una persona del equipo de Coddvisor | Ninguno: el soporte entra a un negocio solo para leer | Aprueba o rechaza un negocio sin RUC o un aviso «en revisión», con su motivo. Si rechaza un negocio, pausa sus avisos públicos; si aprueba un aviso, libera su pedido de publicar. Cómo se autoriza al equipo fuera de un negocio es nuevo y está en «Lo que falta antes de construir» de [talento.md](talento.md) |
| `empleo.olvidar_postulante` | La cuenta | Ninguno | Vacía los datos de la persona en el banco de postulantes y deja `olvidado_en`, como `comunidad.olvidar_perfil`. No puede fallar |

Para leer:

- **El negocio**: dos puertas, y ninguna otra entrega datos de una persona.
  `empleo.postulaciones_del_aviso` da las tarjetas, por cursor y nunca sin
  límite, con lo que la tarjeta necesita de la copia (nombre, opción,
  oficios, experiencia y etapa), sin celular ni correo. `empleo.leer_postulacion`
  da el detalle de la copia y, si el negocio lo pide, su PDF. Las dos, en una
  transacción, revisan el permiso, descuentan el cupo del día del negocio (un
  dato, más bajo para los negocios sin RUC), anotan una vista por cada
  postulación que entregan y recién entregan. Solo con una postulación
  abierta o dentro del plazo después de cerrarla (un dato que confirma el
  abogado). El PDF sale de la copia, nunca del perfil, y no lleva el celular
  ni el correo antes de la entrevista. Un PDF descargado ya no lo alcanza el
  olvido: por eso queda anotado como descarga, y la persona lo sabe.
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
- **Postular**: la postulación con su copia y su primer evento. No suma a un
  conteo del aviso: la puerta corre sin negocio abierto y no puede escribir en
  el aviso, y contar con un índice basta (cambio del 30-nov-2026).
- **Leer postulaciones**, en la lista o en el detalle: revisar el permiso,
  trabar la fila del negocio, contar las vistas del día, anotar una vista por
  cada postulación y entregar. Si no se puede anotar, no se entrega.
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
aviso de otro negocio, una postulación cerrada hace más del plazo, una cuenta
olvidada, un negocio que ya gastó su cupo del día, una lectura cuya vista no
se pudo anotar y un pedido de lectura del celular antes de la entrevista.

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
- **Fotos.** Al abrir no se sube ninguna foto. El CV sí, desde el
  1-dic-2026: ver «Lo que necesita antes de abrir». Quien no tiene CV recibe
  el que Coddvisor arma en PDF desde lo que envió al postular.
- **Inteligencia artificial para ordenar o descartar postulantes.** Es de
  riesgo alto (DS 115-2025-PCM), y ninguna regla automática esconde una
  postulación. Si un orden se calcula, se explica.
- **Buscar perfiles.** Al abrir, los negocios no buscan personas: solo ven a
  quien les postuló. Es el permiso «dejarse encontrar», que empieza apagado.

## Lo que necesita antes de abrir

**Los trabajos de fondo.** Que la postulación sin respuesta se cierre a los 10
días con su mensaje amable, que el aviso venza a los 30 y que se anonimice lo
que vence (el perfil sin uso en 24 meses, la postulación no elegida a los 2
años, las vistas pasado su plazo) no puede esperar a que alguien abra la
página: tiene que escribirse en la base y mandar el mensaje. Calcularlo al
leer solo cambiaría lo que se muestra, y la postulación seguiría «activa». Por
eso hace falta un trabajo que corra solo, con su llave (`trabajos`), que
todavía no existe (`herramientas/migrador/configuracion.mjs`). Cambio del
30-nov-2026: antes decía que se podía calcular al leer.

**Los archivos del CV.** Decidido el 1-dic-2026: la persona puede subir su CV
desde que Talento abra. Un archivo ajeno puede traer datos sensibles que nadie
pidió y código dañino, así que antes del primer CV real hacen falta un escáner
de archivos y un dominio aparte desde donde servirlos, que hoy no existen, con
su costo aprobado por la fundadora. El archivo vive fuera de la base, el negocio
lo recibe dentro de la copia de lo enviado y se borra con ella
([talento.md](talento.md), «Una sola versión»).
