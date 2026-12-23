# Correo y contraseña

Autor: DR
Fecha: 2026-12-12
Cumple: RF-NEG-01, RF-NEG-02, RNF-SEG-03, RNF-PRI-03, RNF-CFG-01, RNF-USA-01, EX-04, EX-10, EX-12, EX-18
Aprobó: DR, 2026-12-12

## Para qué

Con «Entrar con Google», quien no usa Google no puede entrar, y el día que Google
no responde no entra nadie. Para una dueña, eso es no poder ver su negocio.

Esta función suma la segunda puerta: su correo y una contraseña. Es una puerta
más que cuidar, así que trae sus cerrojos: contraseñas que no estén en listas
robadas, un código al correo en cada equipo nuevo y un freno a quien prueba
muchas veces.

Es la cuarta de cuatro. Va después de «Entrar con Google»
(`../2026-12-12-entrar-con-google/especificacion.md`) y de «Dar acceso por
invitación» (`../2026-12-12-dar-acceso-por-invitacion/especificacion.md`), de la
que usa la invitación de la dueña y la pieza que envía correos.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es un requisito de seguridad.
- **¿Cuánto cuesta en el plan Básico?** Un correo por equipo nuevo y por mes, y uno
  cada vez que alguien olvida su contraseña. Resend da 100 correos al día gratis,
  leído el 28-nov-2026; después cobra por mes. El costo por negocio se
  calcula en el plan, con su tope [HIPÓTESIS].
- **¿Se entiende sin nadie que explique?** Se prueba con cinco personas: al menos
  cuatro crean su contraseña y entran solas.
- **¿Qué mide?** Conteos sin persona: entró con correo, pidió código, olvidó su
  contraseña, quedó frenada. Nunca lo que escribe.
- **¿Qué ve otro negocio?** Nada. La entrada tampoco dice si un correo tiene
  cuenta.
- **¿Trae o retiene negocios?** Retiene a quien no tiene Google o no lo usa.
- **¿Premia anotar más, corta una venta, asusta?** No. Una contraseña robada se
  explica como cuidado, sin alarmar.

## Quién lo usa

- **La dueña que no usa Google:** abre su negocio desde su invitación, crea su
  contraseña y entra con su correo.
- **La dueña que usa Google,** el día que Google no responde.
- **Su encargado, su vendedor o su contador,** si ya tiene cuenta: igual, sin el
  código al entrar. Para crear su contraseña sí le llega uno.

## Lo que hace

Ejemplo: Rosa, dueña de la Tienda Mery, no usa Google. Le llegó su invitación.

1. **Abre su negocio y después crea su contraseña.** En su invitación toca «No uso
   Google», escribe cómo se llama y sigue los mismos pasos que todas: el nombre de su
   negocio y su plan. La pantalla le dice que su tienda se está preparando. Cuando está
   lista le llega un correo, «Su tienda está lista». En la entrada toca «¿Olvidó su
   contraseña o todavía no tiene una?», le llega un código, lo escribe y elige su
   contraseña. (Cambio del 22-dic-2026: antes la elegía al aceptar la invitación, en un
   solo paso. El porqué está en «Dudas».)
   - **Puede cerrar la página sin perder nada.** Si vuelve a abrir el enlace, lee que ese
     negocio ya se abrió y cómo entrar, no que pida otra invitación.
   - **Si pide el código antes de tiempo,** no le llega. Por eso la pantalla que dice «le
     llegará un código» agrega, igual para cualquier correo, que quien acaba de abrir su
     negocio espere el correo de que su tienda está lista.
   - **El enlace de la invitación, solo, nunca pone una contraseña ni abre la sesión.**
     Siempre hace falta el código que llega a su correo.
   - **La contraseña** necesita 15 letras o más, contando los espacios, y la pantalla le
     sugiere una frase: «mi tienda abre a las ocho». No se le piden mayúsculas, números
     ni signos, porque el largo protege más y se recuerda mejor. Puede verla mientras la
     escribe, pegarla y guardarla en su navegador. Le dice cuántas letras le faltan. La
     frase de ejemplo no se acepta como contraseña: la ve todo el mundo.
   - **Si esa contraseña apareció en una filtración** de otra página, se rechaza y
     se le explica por qué (RNF-SEG-03). La contraseña nunca sale de Coddvisor
     para revisarla.
   - **Si el servicio que revisa las filtraciones no responde,** no se guarda: le
     dice que no pudo revisarla y que pruebe en un momento, sin perder lo que
     escribió. Si usa Google, puede entrar por ahí mientras tanto.
   - Vale cualquier letra, con tilde o con ñ, hasta un largo máximo amplio.
2. **Entra.** Todo está en una sola pantalla: el botón de Google, una línea «o», y
   debajo el correo y la contraseña con «Entrar». La pantalla dice siempre
   «contraseña», nunca «clave», que ya nombra la clave de caja y la Clave SOL de
   la SUNAT.
3. **En un equipo nuevo, confirma con un código** (RF-NEG-02). Si es dueña de algún
   negocio, la primera vez que entra desde cada computadora o celular le llega un
   código de 6 números a su correo.
   - Vale 10 minutos y una sola vez. Se puede pegar completo, y el celular lo
     sugiere.
   - Ese equipo queda reconocido 30 días, solo para ella, y después le pide otro. Si
     otra dueña entra en la misma computadora, se le pide su propio código. Los dos
     plazos son datos.
   - Entrar con Google no pide este código: Google ya cuida su propia entrada.
   - Puede pedir otro código tras una espera corta, que se ve. El anterior deja de
     valer.
   - Un código deja de valer tras unos pocos intentos equivocados, y hay un tope
     de códigos por correo y por quien los pide. Así nadie lo adivina probando, y es
     más difícil gastar los envíos del día de todos. Los topes son datos, y valen igual para
     recuperar la contraseña.
   - El correo dice desde qué equipo y a qué hora se pidió, y qué hacer si no fue
     ella.
4. **Olvidó su contraseña.** Escribe su correo, le llega un código, elige una nueva
   y entra. Ese código ya confirma el equipo: no se le pide otro.
   - Las sesiones del sistema abiertas en los demás equipos se cierran en el acto, y
     los equipos reconocidos dejan de estarlo. Lo que tenga abierto en Coddvisor
     Talento se cierra unos minutos después.
   - Le llega un aviso de que su contraseña cambió, con qué hacer si no fue ella.
5. **Google no responde.** La pantalla se lo dice y el correo que ya escribió sigue
   ahí. Si creó su acceso con Google y no tiene contraseña, crea una por el mismo
   camino: código a su correo, contraseña nueva, y entra. Le llega el aviso de que
   su cuenta ahora tiene contraseña. Desde entonces puede entrar de las dos formas.
   - Puede hacerlo desde cualquier equipo, también uno donde nunca entró.
   - **Riesgo aceptado por DR el 12-dic-2026:** quien llegue a tener el buzón de una
     dueña puede crear una contraseña y entrar a su negocio. Pasa, por ejemplo, si
     su correo es de un dominio propio que venció y otra persona compró. El aviso
     por correo no la protege, porque llega a ese mismo buzón. Hoy `identidad` no
     une cuentas por correo justamente por esto: el plan cambia esa decisión a la
     vista. Se descartó pedirlo solo desde un equipo conocido, porque una dueña
     fuera de su local se quedaría sin entrar.
   - **Al revés también:** quien creó su acceso con una contraseña y toca Google
     con ese mismo correo lee que ahí se entra con su contraseña. No la manda a
     soporte ni le dice que no tiene acceso.
6. **No dice quién tiene cuenta.** Un correo que no existe, una contraseña
   equivocada y una cuenta que solo usa Google responden lo mismo: «El correo o la
   contraseña no coinciden». Al pedir un código, siempre responde: «Si ese correo
   tiene acceso, le llegará un código».
7. **Frena a quien prueba muchas veces.** Tras 5 intentos que no coinciden, pide
   esperar 15 minutos y ofrece recuperar la contraseña. Los dos números son datos.
   - Frena igual a un correo que no tiene cuenta, para no delatar cuáles sí.
   - El freno no alcanza a los equipos que ya reconoce. Si alguien prueba
     contraseñas con el correo de Rosa desde otra parte, ella sigue entrando desde
     su computadora.
8. **Si el correo no sale,** porque el servicio no responde, lo dice igual para
   cualquier correo, tenga cuenta o no, y ofrece entrar con Google. No la deja
   esperando un código que no llegará.
9. **Nada escrito se pierde** (EX-12). Un error no borra el correo, y volver un
   paso atrás tampoco.

En Coddvisor Talento esta función no cambia nada: ahí se entra con Google o con un código al
correo, sin contraseña (RF-TAL-55). (Cambio del 23-dic-2026, R47: antes decía «solo con
Google».)

## Lo que cumple

- **RF-NEG-02:** entrar con correo y contraseña, el código en un equipo nuevo y la
  contraseña para quien entró con Google. La regla cambia en esta misma
  solicitud: antes, el código se pedía en cada entrada.
- **RNF-SEG-03:** la contraseña se compara con las robadas, y un código vencido no
  abre la sesión.
- **RF-NEG-01,** el caso de Google que no responde, y abrir el negocio desde la
  invitación sin Google, con la contraseña después. La regla cambia en la solicitud del
  22-dic-2026: antes, la contraseña se elegía en la misma invitación.
- **RNF-PRI-03:** quien recibe el correo de la persona está en la lista.
- **RNF-CFG-01:** el largo, los minutos, los días y los intentos son datos.
- **RNF-USA-01, EX-04, EX-10, EX-12 y EX-18:** trato de usted, errores que dicen
  qué hacer, un botón ámbar por pantalla, nada escrito que se pierda, y el
  contraste y lo que se toca.

## Fuera de alcance

- **Crear una cuenta sin invitación.** No existe (RF-NEG-01).
- **Una contraseña para Coddvisor Talento.** Ahí se entra con Google o con un código. Si un día la
  necesita, se decide otra vez dónde vive («Dudas»).
- **Cambiar la contraseña desde Ajustes,** y ver los equipos reconocidos: su propia
  función, cuando exista Ajustes. Mientras tanto, «¿Olvidó su contraseña?» sirve
  para cambiarla.
- **Cambiar el correo de una cuenta,** o sumarle Google a una que entra con
  contraseña: su propia función.
- **El ayudante que no usa Google y todavía no tiene cuenta.** Hoy la invitación de
  la dueña a su gente se acepta con Google. Aceptarla con una contraseña llega con
  la función donde la dueña suma a su gente.
- **Códigos por mensaje de texto o por WhatsApp,** y entrar con la huella o el
  rostro.
- **Un código también para el encargado, el vendedor y el contador.** RF-NEG-02 lo
  pide solo al dueño.
- **La app del teléfono.**

## Terminado cuando

- Una persona invitada que no usa Google abre su negocio, crea su contraseña con un
  código a su correo, entra y llega a su negocio.
- Si esa persona cierra la página, repite el envío o abre el enlace otra vez, sigue
  habiendo un solo negocio, y lee cómo entrar.
- Con el enlace de la invitación y sin el código no se pone ninguna contraseña ni se
  abre ninguna sesión, tampoco si ese correo ya tenía cuenta.
- Con el código y sin haber acertado la contraseña no se entra: con un código solo se
  elige una contraseña nueva, que cierra lo demás y avisa.
- La base de Talento no guarda ninguna contraseña, ni la llave que las cifra.
- Una dueña en una computadora nueva no entra sin el código. Al día siguiente, en
  la misma, entra sin él. A los 31 días se le pide otra vez.
- Un vendedor entra sin código. A quien es dueño en un negocio y vendedor en otro
  sí se le pide.
- El código de una persona no reconoce ese equipo para otra.
- Un código usado, vencido o reemplazado por otro no abre la sesión.
- Con el servicio de filtraciones caído, la contraseña no se guarda, la pantalla lo
  dice y no se pierde lo escrito.
- Una contraseña que está en una lista de robadas se rechaza y se explica.
- Recuperar la contraseña cierra en el acto las demás sesiones del sistema y envía el
  aviso. Las de Talento las cierra la ficha, cuando exista (paso 12 de
  `../../propuestas/bases-por-producto.md`).
- Con Google caído, quien creó su acceso con Google crea una contraseña y entra.
- La respuesta, y lo que tarda, es igual para un correo con cuenta y sin ella.
- Tras los intentos permitidos, un correo con cuenta y uno sin ella esperan igual,
  y la dueña sigue entrando desde un equipo que el sistema ya reconoce.
- Pasados los intentos de un código, ni el correcto lo abre. Pasado el tope de
  envíos, no sale otro correo.
- Con el correo caído, la pantalla lo dice igual para cualquier correo.
- Quien tiene contraseña y toca Google lee por dónde entrar.
- Se completa entero con el teclado y con un lector de pantalla, de noche y de
  día.
- Cada caso de RF-NEG-02 y de RNF-SEG-03 tiene su prueba, que corrió y pasó.

## Dudas

Ninguna abierta. Las del 12-dic-2026 las resolvió `/aclarar`. La del 22-dic-2026, en qué
base vive la contraseña, estaba escrita para la fundadora. La respondió ese mismo día quien
llevaba la sesión de trabajo, con estas palabras: «Solo en el sistema». Lo que sigue lo
escribió la sesión a partir de esa respuesta, y lo aprueba quien une la solicitud.

**Por qué había que preguntarlo.** El sistema de la tienda y Talento tienen cada uno su
base (`../../propuestas/bases-por-producto.md`). La lista de quién es quién, el registro,
está en la de Talento. La contraseña solo sirve para entrar al sistema: en Talento se
entra con Google.

**Se decidió (22-dic-2026): la contraseña vive solo en la base del sistema.** Está donde
está la caja que abre, y en ningún otro lugar.

- **Lo que se gana:** si alguien se mete al servidor de Talento, que recibe a desconocidos
  de internet, no encuentra ninguna contraseña. La dueña entra y la recupera aunque
  Talento esté caído. Nada de la contraseña viaja de una base a la otra.
- **Lo que se paga:** quien no usa Google empieza en dos momentos, primero su negocio y
  después su contraseña, y entre los dos espera un correo. Y el sistema necesita su
  propio envío de correos, que crea un administrador.

**Se descartó:**

| Opción | Su costo |
|---|---|
| El original en el registro, y una copia en el sistema | La contraseña se elegía en un solo paso. Pero quien se meta al servidor de Talento puede llevarse lo que se guarda de ellas y probar en su propia computadora hasta acertar las fáciles. También puede cambiarlas, y por eso cada cambio habría que confirmarlo. Con Talento caído no se podría crear ni recuperar una, ni entrar desde un equipo nuevo, porque el código saldría de ahí |
| Una tercera base, solo para las cuentas | Es la única en la que alguien metido en Talento no alcanza ni la contraseña, ni el correo, ni las cuentas. Pero es otra base que pagar y cuidar, y si se cae nadie entra con contraseña, salvo que el sistema guarde una copia. La propuesta ya la descartó por ahora y dice cuándo se vuelve a mirar |

(23-dic-2026: R47 deja entrar a Talento sin Google y sin contraseña. Esta decisión no cambia.)

**Se rompe si** Talento necesita contraseña.
Ese día se decide otra vez dónde vive: no se copia a la otra base «mientras tanto».

**Lo que la decisión no resuelve sola.** Casi todo es de «la ficha», la copia de cada
negocio y su gente que el sistema trae del registro, que todavía no se especifica:

- **Quien se meta al servidor de Talento no encuentra contraseñas, pero sí el registro.**
  Ahí podría cambiar el correo de una dueña, sumarle otra cuenta de Google o agregar a
  alguien a su negocio, y esperar a que la ficha lo lleve al sistema. Por eso la ficha pide
  que la dueña confirme esos cambios antes de que valgan. Eso reduce el riesgo, no lo
  elimina: solo la tercera base lo haría. Va antes de que entre el primer negocio.
- **Lo que la dueña tiene abierto en Talento** se cierra unos minutos después de cambiar su
  contraseña, no en el acto. Si Talento está caído, cuando vuelva.
- **Un segundo negocio para quien no usa Google** queda pendiente: el enlace de la otra
  invitación no la reconoce, y en el registro no tiene con qué entrar. Mientras tanto, la
  pantalla le dice que escriba al equipo.

De las 31 tareas que esperaban esta respuesta, 20 ya no esperan a nadie y solo 2 esperan a
la ficha. Cuáles son, y a quién esperan las otras 9, lo dice `tareas.md`, arriba.

## Aclaraciones

- ¿Cuándo se pide el código a la dueña? En un equipo nuevo, y otra vez a los 30
  días. DR, 2026-12-12.
- ¿«Contraseña» o «clave»? Contraseña. DR, 2026-12-12.
- ¿Los campos van en la misma pantalla que Google? Sí, todo en una vista. DR,
  2026-12-12.
- Google no responde y la dueña no tiene contraseña, ¿qué se le ofrece? Crear una
  con un código a su correo, desde cualquier equipo, con el riesgo que dice la
  parte 5. DR, 2026-12-12.
- ¿Qué pasa si no responde el servicio que revisa contraseñas robadas? Se le pide
  intentar en un momento. DR, 2026-12-12.
- En una computadora que usan dos dueñas, ¿el código de una vale para la otra? No:
  sale de lo que protege RF-NEG-02. Lo escribió la sesión, 2026-12-12.
- Al planear se decidió guardar una parte del cupo de correos del día para los
  códigos, y que la pestaña de accesos del equipo lo diga cuando se acerca al
  tope. La pestaña vive en Talento, y toda prueba de Talento nombra un RF-TAL: por
  eso suma RF-TAL-25. DR, 2026-12-12.
- ¿Dónde vive la contraseña, ahora que el sistema y Talento tienen cada uno su base?
  «Solo en el sistema». Lo descartado y cuándo se rompe están en «Dudas». FA, 2026-12-22
  (modo cambio; se le avisa a DR, que escribió la función).
- Por esa respuesta cambian tres puntos de lo que se ve, que nadie respondió uno por uno:
  quien no usa Google abre primero su negocio y después elige su contraseña, con un código a
  su correo; al cambiarla, lo que tiene abierto en Talento se cierra unos minutos después; y
  la pestaña del equipo ya no dice cuántos correos salieron en el día, porque los códigos y
  las invitaciones dejan de compartir cupo. Por eso sale RF-TAL-25. Lo escribió la sesión
  el 2026-12-22, y lo aprueba quien une la solicitud.
