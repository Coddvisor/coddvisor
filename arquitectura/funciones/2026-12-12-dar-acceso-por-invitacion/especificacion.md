# Dar acceso por invitación

Autor: DR
Fecha: 2026-12-12
Cumple: RF-NEG-01, RF-NEG-03, RF-NEG-04, RF-TRI-02, RF-PLA-03, RNF-SEG-01, RNF-PRI-03, RNF-CFG-01, RNF-USA-01, RF-TAL-02, RF-TAL-04, RF-TAL-25, EX-04, EX-10, EX-13
Aprobó: DR, 2026-12-12

## Para qué

Al sistema se entra solo por invitación desde el 11-dic-2026 (RF-NEG-01). Pero no
hay con qué invitar: hoy solo un negocio que ya existe puede invitar a su gente.
El equipo de Coddvisor no tiene cómo abrirle la puerta a una dueña nueva. Sin esta
función, la entrada nueva existe y nadie puede usarla.

Esta función le da al equipo ese paso, y a la dueña el otro lado: le llega un
correo, abre su invitación, crea su acceso y nace su negocio.

Es la tercera de cuatro. Va después de «Entrar con Google»
(`../2026-12-12-entrar-con-google/especificacion.md`).

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es la puerta de seguridad del
  sistema. Le da al equipo una conversación con cada dueña antes de que empiece.
- **¿Cuánto cuesta en el plan Básico?** Uno o dos correos por negocio, una sola
  vez, y el tiempo de la persona del equipo que atiende. Ese tiempo es el costo
  de verdad [HIPÓTESIS: 10 minutos por negocio; se mide con los primeros 20].
- **¿Se entiende sin nadie que explique?** Se prueba con cinco dueñas: al menos
  cuatro abren la invitación y llegan a su negocio solas.
- **¿Qué mide?** Invitaciones enviadas, usadas y vencidas, y cuánto tarda una
  dueña en usarla. Sin nombres.
- **¿Trae o retiene negocios?** Frena a propósito: cada negocio nuevo pasa por una
  persona. Con la meta de hoy, unos 16 al mes, alcanza. Si el motor de llegada
  trae cientos al mes, esta función es lo primero que hay que volver a mirar
  (sección 15).
- **¿Asusta, corta una venta, premia anotar más?** No.

## Quién lo usa

- **Quien administra el equipo de Coddvisor:** invita a una dueña, ve qué pasó con
  cada invitación, y la reenvía o la cancela.
- **La dueña invitada:** abre el correo, crea su acceso y entra a su negocio.

## Lo que hace

Ejemplo: Rosa escribió desde el sitio, contó que vende ropa en Gamarra y dejó su
correo. Alguien del equipo habló con ella y decide darle acceso.

1. **El equipo la invita,** desde una pestaña de accesos en el panel del equipo que
   ya se construye en Talento (R13), que tiene sus roles, su segundo paso y su
   registro. Quien administra escribe el correo de Rosa y, si quiere, una nota para
   reconocerla («Tienda Mery, Gamarra»), que solo ve el equipo. Antes de enviar ve
   el correo tal como lo escribió, para corregir un error de tecleo.
   - Solo puede quien administra el equipo, y con su segundo paso. El permiso es
     un dato aparte: después se le puede dar a otro rol sin tocar el programa.
   - Elige el país del negocio de los que están disponibles. Hoy solo hay uno, el
     Perú, y ya viene puesto. Es un dato: el segundo país no cambia el programa.
   - Si ese correo ya tiene una invitación pendiente, se lo dice y no envía otra:
     puede reenviarla.
   - Si ya trabaja en un negocio del sistema, lee «Ya tiene acceso a Tienda Mery» y
     puede seguir: la invitación abre otro negocio.
   - Si tiene un negocio en Talento, lo lee, y la invitación le enciende el sistema
     a ese mismo. Si su situación tributaria todavía no está disponible, se lo dice
     y no envía nada. **Hoy es el caso de todos:** un negocio de Talento siempre
     tiene RUC (RF-TAL-02), y el sistema solo se ofrece sin RUC (RF-PLA-03).
   - Hay un tope de invitaciones por día, que es un dato. Frena a una cuenta
     robada del equipo.
2. **A Rosa le llega un correo** de Coddvisor, con su saludo, qué es, hasta qué
   día vale y un solo botón. Sale por Resend, que guarda sus datos en Estados
   Unidos.
   - La invitación vale 7 días, que es un dato, y sirve una sola vez.
   - Antes del primer correo, la lista de quién recibe datos (RNF-PRI-03) y el
     aviso de privacidad nombran a Resend, con su país y para qué.
   - Los correos del sistema salen aparte de los del sitio y de la comunidad: si
     uno de esos tiene un problema, las invitaciones siguen llegando.
3. **El equipo ve en qué va cada invitación:** pendiente, usada, vencida o
   cancelada, con quién la envió y cuándo. Si el correo no llegó, porque rebotó o
   no existe, lo ve ahí.
   - **Reenviar** una pendiente manda una nueva, y la anterior deja de valer. A
     quien se le venció se le invita otra vez, escribiendo su correo.
   - **Cancelar** la deja sin valor al instante.
   - Cuando se usa, vence o se cancela, se vacían de la invitación el correo y la
     nota. Queda que hubo una invitación, quién la envió, cuándo y cómo terminó.
4. **Rosa abre la invitación.** Ve «Su acceso está listo», con su correo, y crea su
   acceso con el Google de ese correo. Cuando llegue «Correo y contraseña», quien no usa
   Google también podrá abrir su negocio aquí, con su nombre, y elegir su contraseña
   después, con un código a su correo. (Cambio del 22-dic-2026: la contraseña vive solo
   en la base del sistema, y la invitación, en la otra.)
   - Si entra con otro Google, no se crea nada. Le dice cuál es el correo invitado
     y le deja intentar otra vez.
   - Si la invitación venció o se canceló, el título lo dice y le ofrece pedir otra. Si
     ya se usó, dice que ese negocio ya se abrió y la lleva a la entrada: quien vuelve por
     el enlace suele ser ella misma. (Cambio del 22-dic-2026: antes le ofrecía pedir otra
     también aquí.) Nunca dice a qué correo era.
   - Si Rosa ya tiene cuenta, por ejemplo de Coddvisor Talento, entra con esa
     misma. No se le crea otra.
   - Si no encuentra el correo y toca «Entrar con Google» en la entrada, con el
     correo invitado, llega a esta misma pantalla. No lee que no tiene acceso.
   - Al crear su acceso queda anotado qué versión del aviso de privacidad del
     sistema vio. También si su cuenta venía de Talento, que tiene otro aviso.
5. **Nace su negocio.** Primero se le pide el nombre (EX-13) y después sigue el
   paso «Su plan», donde ella elige su plan y su situación tributaria
   (RF-PLA-03), que construye «Medios de cobro». Recién al terminar nace el
   negocio, porque el plan dice con qué nace. Hasta que exista ese paso, nace con
   lo único que hoy se puede elegir: el plan Básico, sin RUC.
   - Nace con su empresa y su sede, aunque ella no las nombre (RF-NEG-03), y su caja
     llega al preparar su tienda. Ella queda como dueña principal (RF-NEG-04).
   - Nace sin RUC y sin dirección, que hoy el sistema exige. Su situación «sin
     RUC» rige desde ese día (RF-TRI-02). Cuando tenga RUC, lo suma en la función
     que lo pida, y no empieza de nuevo.
   - Nace entero o no nace, y después se prepara su tienda: sus medios, sus módulos
     y su caja. Si eso tarda o falla, ella lee que su tienda se está preparando,
     nunca entra a una a medias, y al volver a entrar se completa. (Cambio del
     22-dic-2026: antes las dos cosas eran una sola.) Si cierra la página antes de terminar, no queda un
     negocio a medias, la invitación sigue valiendo y al volver sigue donde
     estaba. Si la invitación vence sin que termine, y no
     tenía otra cosa en Coddvisor, su cuenta se olvida.
   - Si toca dos veces, o abre el enlace en dos equipos a la vez, nace un solo
     negocio.
   - El nombre no puede ir vacío y tiene un largo máximo. Dos negocios distintos
     pueden llamarse igual.
   - **Si ya tiene un negocio en Talento,** no nace otro: a ese mismo se le enciende
     el sistema, con su nombre, su RUC, su local y su gente, y solo le falta elegir
     su plan. Su gente entra con el rol que ya tiene.
   - **Si ya usa el sistema,** nace un segundo negocio con su cuenta de siempre, y
     desde ahí elige en cuál entra. Sirve para la dueña que abre otra tienda y para
     el ayudante que abre la suya.
6. **Todo queda anotado:** quién invitó, reenvió o canceló, y cuándo. Si esa persona
   deja el equipo, sus invitaciones pendientes siguen valiendo, y cualquiera que
   administre las puede cancelar. Nadie del
   equipo puede ver ni cambiar los datos del negocio por haberlo invitado: eso
   sigue pidiendo permiso a la dueña (RF-NEG-11).

## Lo que cumple

- **RF-NEG-01,** los casos de la invitación: crear el acceso con ella, la vencida
  y la usada, quién del equipo puede darla, y que quede anotado. La regla cambia
  en esta misma solicitud para decir quién la da.
- **RF-NEG-03 y RF-NEG-04:** el negocio nace con su empresa, su sede y un dueño
  principal, y tiene su caja la primera vez que la dueña entra.
- **RF-TRI-02:** nace con su situación tributaria y la fecha desde la que rige.
- **RNF-SEG-01:** invitar no abre los datos del negocio.
- **RNF-PRI-03:** Resend entra a la lista de quién recibe datos antes del primer
  correo.
- **RNF-CFG-01:** los días que vale, el tope por día y quién puede invitar son
  datos.
- **RNF-USA-01, EX-04, EX-10 y EX-13:** trato de usted, errores que dicen qué
  hacer, una acción por pantalla y preguntar lo mínimo.
- **RF-PLA-03,** sin cambiarlo: qué planes y situaciones se ofrecen al crear el
  acceso, como datos, y que el negocio nazca con el que elige. La dueña elige su
  plan al crear su acceso. Es la respuesta a lo que «Medios de cobro» dejó por
  confirmar antes de su tarea T17 (`../2026-12-11-medios-de-cobro/plan.md`). La
  pantalla «Su plan» sigue siendo de «Medios de cobro».
- **RF-TAL-25:** la pestaña de accesos es una parte más del panel del equipo, que
  vive en Talento. Su regla cambia en esta misma solicitud para nombrarla.
- **RF-TAL-02 y RF-TAL-04,** sin cambiarlos: un negocio nacido sin RUC ni
  dirección se ve en la cuenta de Talento, y no publica avisos hasta tenerlos.

## Fuera de alcance

- **Recibir los pedidos de acceso en el panel.** Hoy llegan por el formulario del
  sitio y por correo, y el equipo los atiende ahí.
- **Invitar por WhatsApp** o copiar el enlace: un enlace que no llegó al correo no
  prueba que ese correo sea suyo.
- **Elegir el plan y la situación tributaria:** «Medios de cobro».
- **Las demás preguntas del registro** (RUC, rubro, dirección): su propia función.
- **Que la dueña invite a su gente:** su propia función.
- **Invitar a Talento:** ahí se entra sin invitación.
- **Suspender o cerrar un negocio:** su propia función.

## Terminado cuando

- Quien administra el equipo invita un correo, le llega, y esa persona crea su
  acceso con el Google de ese correo y entra a su negocio nuevo.
- Quien solo mira cifras, quien revisa, y quien administra sin su segundo paso no
  pueden invitar: lo impide la base, no solo la pantalla.
- Una invitación vencida, usada o cancelada no crea nada, y lo dice. Otro Google
  tampoco.
- Reenviar deja sin valor la anterior.
- Dos toques a la vez sobre la misma invitación dejan un solo negocio.
- Quien ya usa el sistema abre un segundo negocio con otra invitación, y ninguno
  ve los datos del otro.
- Con el plan «con RUC» habilitado en un ensayo, la dueña de un negocio de Talento
  recibe el sistema en ese mismo negocio. Sin habilitarlo, el equipo lo lee y no
  sale la invitación.
- Una falla mientras nace, o cerrar la página, no deja un negocio a medias, y la
  invitación sigue valiendo. Si falla la preparación de su tienda, el negocio
  existe, ella lee que se está preparando y al volver a entrar se completa.
- El negocio nace sin RUC ni dirección, con su empresa y su sede, y al entrar por
  primera vez tiene su caja.
- Quien tiene una invitación pendiente y entra por la entrada con el Google
  invitado llega a su invitación.
- Cada acceso creado dice qué aviso de privacidad vio esa persona.
- Pasado el tope del día, el equipo lee que llegó al límite y no sale otro correo.
- Un correo que rebota se ve en la lista.
- Al usarse, vencer o cancelarse una invitación, el correo y la nota ya no están
  en ella.
- Resend está en la lista de quién recibe datos y en el aviso de privacidad.
- Cada código de «Cumple» tiene su prueba, que corrió y pasó.

## Dudas

Ninguna: las resolvió `/aclarar` el 12-dic-2026.

Antes de enviar el primer correo, un administrador contrata o amplía Resend para
el sistema y suma el envío a Estados Unidos al trámite del banco de datos
(`../../propuestas/banco-de-datos-personales.md`). Construir y probar no lo
espera.

## Aclaraciones

- ¿Quién envía los correos? Resend, sabiendo que guarda los datos en Estados
  Unidos. Los datos del negocio siguen en São Paulo. DR, 2026-12-12.
- ¿Quién del equipo da acceso? Solo quien administra. DR, 2026-12-12.
- ¿Quién elige el plan y la situación tributaria? La dueña, al crear su acceso.
  DR, 2026-12-12. «Medios de cobro» dice que lo deciden DN y la fundadora: DN lo
  confirma en la solicitud de este plan.
- ¿Desde dónde invita el equipo? Desde el panel que ya se construye en Talento,
  con una pestaña más. DR, 2026-12-12.
- Si ya tiene un negocio en Talento, ¿nace otro? No: se le enciende el sistema al
  mismo. DR, 2026-12-12. Al escribirlo apareció que hoy ninguno puede, porque todos
  tienen RUC: empieza a valer cuando se habilite ese plan.
- ¿Cómo abre una segunda tienda quien ya usa el sistema? El equipo la invita otra
  vez. DR, 2026-12-12. Antes, esta especificación no dejaba invitar a quien ya
  tenía un negocio.
- ¿En qué país nace el negocio? En el que elige el equipo de una lista que hoy
  tiene uno. Sale de «nada fijo en el código». Lo escribió la sesión, 2026-12-12.
- Si quien invitó deja el equipo, ¿valen sus invitaciones? Sí, y otra persona las
  puede cancelar. Lo escribió la sesión, 2026-12-12.
- Al planear, la revisión de las reglas encontró que lo que se cumple quedaba
  corto. La pestaña de accesos vive en Talento, y toda prueba de Talento nombra
  un RF-TAL. Por eso suma RF-TAL-25, y RF-TAL-02 para ver el negocio sin RUC en
  su cuenta. Aflojar el RUC y la dirección pide probar que un negocio sin ellos
  no publica (RF-TAL-04). Y la oferta de planes y situaciones es parte de
  RF-PLA-03. Lo que hace la función no cambia. DR, 2026-12-12.
- ¿El menú de la web lee la situación tributaria? No. El plan decía que «su
  menú la puede leer»; el plan de «La web arranca»
  (`../2026-12-11-la-web-arranca/`) decidió que el menú sale solo por los
  módulos encendidos y los permisos, y que cambiar de régimen no lo cambia
  (RF-PLA-01). Lo que hace esta función no cambia; cambia una línea del plan.
  FA, 2026-12-20 (modo cambio; se le avisa a DR, que lo escribió).
- ¿El negocio y su tienda nacen a la vez, ahora que las cuentas y el sistema viven en
  dos bases (`../../propuestas/bases-por-producto.md`)? No pueden. Primero nace el
  negocio, entero, y la invitación queda usada; después se preparan los medios, los
  módulos y la caja, que se pueden repetir. **Esto cambia un punto de lo que hace la
  función:** si falla la segunda parte, antes no quedaba nada; ahora queda el negocio,
  y la dueña lee que su tienda se está preparando. Quién atiende su invitación y con
  qué sesión la mira lo dice la especificación de la ficha. FA, 2026-12-22 (modo
  cambio; se le avisa a DR, que lo escribió).
- ¿Qué pasa si R44 de Talento llega antes
  (`../../talento/rondas/r44-el-equipo-se-invita/plan.md`, decisión 1)? Esa ronda
  crea `paquetes/correo`, la bandeja `control.envio_de_correo` y el trabajo
  `enviar_correos`. Entonces T7, T18 y T21 a T25 solo suman lo suyo: la columna de
  esta invitación, su texto, los rebotes y la firma de los avisos de Resend. FA,
  2026-12-23 (modo cambio; se le avisa a DR, que lo escribió).
