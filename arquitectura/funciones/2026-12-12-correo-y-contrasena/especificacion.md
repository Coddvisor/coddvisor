# Correo y contraseña

Autor: DR
Fecha: 2026-12-12
Cumple: RF-NEG-01, RF-NEG-02, RNF-SEG-03, RNF-PRI-03, RNF-CFG-01, RNF-USA-01, RF-TAL-25, EX-04, EX-10, EX-12, EX-18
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
que usa el envío de correos.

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

- **La dueña que no usa Google:** crea su acceso y entra con su correo.
- **La dueña que usa Google,** el día que Google no responde.
- **Su encargado, su vendedor o su contador,** si ya tiene cuenta: igual, sin el
  código.

## Lo que hace

Ejemplo: Rosa, dueña de la Tienda Mery, no usa Google. Le llegó su invitación.

1. **Crea su contraseña desde la invitación.** Necesita 15 letras o más, contando
   los espacios, y la pantalla le sugiere una frase: «mi tienda abre a las ocho».
   No se le piden mayúsculas, números ni signos, porque el largo protege más y se
   recuerda mejor. Puede verla mientras la escribe, pegarla y guardarla en su
   navegador. Le dice cuántas letras le faltan. La frase de ejemplo no se acepta
   como contraseña: la ve todo el mundo.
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
     de códigos por correo y por quien los pide. Así nadie lo adivina probando, ni
     gasta los envíos del día de todos. Los topes son datos, y valen igual para
     recuperar la contraseña.
   - El correo dice desde qué equipo y a qué hora se pidió, y qué hacer si no fue
     ella.
4. **Olvidó su contraseña.** Escribe su correo, le llega un código, elige una nueva
   y entra. Ese código ya confirma el equipo: no se le pide otro.
   - Las sesiones abiertas en los demás equipos se cierran, y los equipos
     reconocidos dejan de estarlo.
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

En Coddvisor Talento no cambia nada: ahí se entra solo con Google (RF-NEG-01).

## Lo que cumple

- **RF-NEG-02:** entrar con correo y contraseña, el código en un equipo nuevo y la
  contraseña para quien entró con Google. La regla cambia en esta misma
  solicitud: antes, el código se pedía en cada entrada.
- **RNF-SEG-03:** la contraseña se compara con las robadas, y un código vencido no
  abre la sesión.
- **RF-NEG-01,** el caso de Google que no responde, y crear el acceso con una
  contraseña desde la invitación.
- **RNF-PRI-03:** quien recibe el correo de la persona está en la lista.
- **RNF-CFG-01:** el largo, los minutos, los días y los intentos son datos.
- **RNF-USA-01, EX-04, EX-10, EX-12 y EX-18:** trato de usted, errores que dicen
  qué hacer, un botón ámbar por pantalla, nada escrito que se pierda, y el
  contraste y lo que se toca.
- **RF-TAL-25:** la pestaña de accesos del panel del equipo, que vive en Talento,
  dice cuántos correos salieron en el día cuando se acercan al tope, para que el
  equipo sepa por qué una invitación sale mañana.

## Fuera de alcance

- **Crear una cuenta sin invitación.** No existe (RF-NEG-01).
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

- Una persona invitada crea su contraseña, entra y llega a su negocio.
- Una dueña en una computadora nueva no entra sin el código. Al día siguiente, en
  la misma, entra sin él. A los 31 días se le pide otra vez.
- Un vendedor entra sin código. A quien es dueño en un negocio y vendedor en otro
  sí se le pide.
- El código de una persona no reconoce ese equipo para otra.
- Un código usado, vencido o reemplazado por otro no abre la sesión.
- Con el servicio de filtraciones caído, la contraseña no se guarda, la pantalla lo
  dice y no se pierde lo escrito.
- Una contraseña que está en una lista de robadas se rechaza y se explica.
- Recuperar la contraseña cierra las demás sesiones y envía el aviso.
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

Una, del 22-dic-2026, **para la fundadora: ¿en qué base vive la contraseña?** Las demás las
resolvió `/aclarar` el 12-dic-2026.

El sistema de la tienda y Talento tienen cada uno su base
(`../../propuestas/bases-por-producto.md`). La lista de quién es quién, el registro, está
en la de Talento. La contraseña solo sirve para entrar al sistema: en Talento se entra con
Google.

| Opción | Gana | Paga |
|---|---|---|
| **1. Solo en la base del sistema** (recomendada) | Si alguien se mete al servidor de Talento, que recibe a desconocidos de internet, no encuentra ninguna contraseña. La dueña entra y la recupera aunque Talento esté caído. Nada de la contraseña viaja | Quien crea su acceso con contraseña lo hace en dos momentos: primero abre su negocio y, cuando su tienda está lista, pide un código a su correo y elige su contraseña. El sistema necesita su propio envío de correos, que crea un administrador. Si un día Talento acepta contraseña, se decide otra vez |
| 2. El original en el registro, y una copia en el sistema | La contraseña se elige al aceptar la invitación, en un solo paso. Hay un solo original, por si Talento la usa algún día | Quien se meta al servidor de Talento no lee las contraseñas, pero puede llevarse lo que se guarda de ellas y probar en su propia computadora hasta acertar las fáciles. También puede cambiarlas, y por eso cada cambio se confirma antes de valer. Con Talento caído no se puede recuperar ni crear una, ni entrar desde un equipo nuevo, porque el código sale de ahí |
| 3. Una tercera base, solo para las cuentas | Es la única en la que alguien metido en Talento no alcanza ni la contraseña, ni el correo, ni las cuentas | Otra base que pagar y cuidar. Si esa se cae, nadie entra con contraseña, salvo que el sistema guarde una copia. La propuesta ya la descartó por ahora y dice cuándo se vuelve a mirar |

**Con la 1 y con la 2.** El correo de la dueña llega al sistema desde el registro.
Alguien metido en Talento podría cambiarlo por el suyo y pedir una contraseña nueva. Lo
frena que un correo cambiado no recibe códigos hasta que ella lo confirme.

**Con cualquiera de las tres.** Al cambiar su contraseña, lo que la dueña tiene abierto en
la otra base se cierra unos minutos después, no en el acto.

**Se recomienda la 1.** La contraseña abre la caja, y conviene que viva donde está la caja
y en ningún otro lugar. Se rompe si Talento necesita contraseña: ahí se vuelve a decidir.

Mientras no haya respuesta, se construye solo lo que no depende de ella: T12 a T14 y T26 a
T28. Esta pregunta no lleva la marca de lo que falta aclarar, a propósito: frenaría
también esas seis. A las otras 31 las frena lo que dicen las tareas, no la máquina
(`../LEEME.md`, «La especificación»).

Necesita Resend funcionando para el sistema, que pide «Dar acceso por
invitación».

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
- ¿Dónde vive la contraseña, ahora que el sistema y Talento tienen cada uno su base? Lo
  decide la fundadora: la pregunta está en «Dudas». Mientras tanto, el plan dice qué
  cambia con la 1 y con la 2, y qué tareas esperan; la 3 pediría otro plan. **Dos puntos de lo que ve la dueña
  cambian:** con la opción recomendada, crear su acceso con contraseña desde la invitación
  tiene dos momentos; y con cualquiera, al cambiar su contraseña lo que tiene abierto en
  la otra base se cierra después, no en el acto. FA, 2026-12-22 (modo cambio; se le avisa a DR, que lo escribió).
