# Estrenar el segundo paso

Autor: FA
Fecha: 2026-12-23
Cumple: RF-NEG-15, RF-NEG-05, RF-NEG-12, RF-TAL-06, RF-TAL-16, RF-TAL-18, RF-TAL-25, RNF-CFG-01, RNF-PRI-06, RNF-USA-01, EX-04, EX-19

> Aprobó: pendiente. Esta especificación y el requerimiento RF-NEG-15 se escribieron el
> 23-dic-2026 y nadie los aprobó todavía. Cuando se respondan las «Dudas», la sesión que
> reciba el sí escribe la línea «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Para qué

Para darle acceso a alguien en su tienda, Rosa escribe el código de una app que tiene en su
celular. Ese es su **segundo paso**: el primero es entrar con Google. Así, quien encuentre
su computadora abierta puede mirar, y hasta publicar un aviso, pero no meter a nadie.

**Hoy eso falla la primera vez.** Anotar la app pide solo una sesión abierta. Si Rosa
todavía no la anotó, Luis puede hacerlo por ella en la computadora que dejó prendida:

1. Anota su propio celular como la app de Rosa.
2. Invita a un cómplice como dueño de la tienda, si su plan admite más de una persona. El
   gratis no, pero igual deja a Rosa sin su segundo paso.
3. Rosa quiere anotar el suyo y no puede: su cuenta ya tiene una app. Entrar otra vez con su
   Google no lo arregla.

Se comprobó el 23-dic-2026 en una base local, con pruebas que fallan. En Talento pasa igual
con una sesión de hace seis días copiada a otra computadora; en el sistema de la tienda, la de
una dueña dura 24 horas como mucho. También con una persona del equipo de Coddvisor, que así
abre el panel. A Rosa le queda quitarle el acceso al cómplice o cancelar su invitación, que no
piden el segundo paso.

**Tampoco hay con qué devolverle su cuenta.** El 12-dic-2026 la fundadora decidió que el
equipo de Coddvisor recupera la app revisando quién es la persona
(`../../talento/propuestas/talento.md`, «Recuperar la app de códigos»). Todavía no se construyó
nada que lo haga, y nadie cambia una base real a mano.

**El riesgo se conocía y quedó pendiente; nadie lo aceptó por escrito.**

- El 28-nov-2026 se escribió que la espera y la recuperación iban antes que cualquier
  invitación (`../../propuestas/identidad-y-membresia.md`, decisión 8 ter).
- El 8-dic-2026 el sistema nuevo estrenó sus invitaciones sin eso. La solicitud
  Coddvisor/coddvisor#275 lo dijo y propuso dejarlo en «La lista para abrir» de Talento. Se
  unió con esa casilla sin marcar, y nunca se anotó en la lista.
- El 11-dic-2026 quedó anotado también para quien acepta un pedido de acceso
  (`../2026-12-10-acceso-entre-sistemas/plan.md`, «Cuenta robada»).

**Volver a probar quién es hace falta, pero no alcanza.** Es lo primero que se pidió, y frena
a quien copió la sesión. En la computadora de Rosa, en cambio, su Google y su correo suelen
estar abiertos [HIPÓTESIS]: entrar otra vez es un toque, y el código al correo se lee ahí
mismo. Google dice en su documentación que no ofrece pedir la contraseña de nuevo
(`developers.google.com/identity/siwg/security-bundle`, leído el 23-dic-2026). Puede decir
cuándo la escribió por última vez, pero no hacer que la escriba. Por eso esta función suma una
**espera** y un **aviso**: lo que Luis haga el lunes todavía no sirve, y Rosa llega a tiempo de
deshacerlo.

**La regla que ordena todo: una app se estrena siempre igual, y se cambia quitando la de antes
y estrenando otra.** No hay un camino corto para cambiarla. Si alguien se equivoca al quitar
una, la espera y el aviso protegen a Rosa otra vez.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es un requisito de seguridad.
- **¿Cuánto cuesta en el plan Básico?** Menos de un centavo al mes por negocio [HIPÓTESIS]:
  ocurre una vez por persona. Lo caro es el tiempo del equipo cuando revisa un caso.
- **¿Se entiende sin nadie que explique?** Se prueba con cinco personas que sí anotaron su app
  y cinco que no.
- **¿Qué mide?** Cuántas apps se anotan, cuántas se quitan con «No fui yo» y cuántos casos
  llegan al equipo. Sin personas ni negocios.
- **¿Qué ve otro negocio?** Nada. La app es de la persona y sirve en todas sus tiendas, pero
  ninguna dueña se entera de la otra tienda por aquí.
- **¿Puede cortar una venta?** Casi nunca. «No fui yo» cierra las sesiones de Rosa, no las de
  su gente. Al volver a entrar, su venta a medias sigue ahí, y lo vendido sin red sube igual.
- **¿Qué valor está escrito a mano?** Ninguno: los plazos son datos con su fecha.
- **¿Se ve bien en el teléfono?** Son pocas pantallas, con componentes del catálogo. El plan
  lleva sus capturas a 375 px, en claro y oscuro.
- **¿Asusta?** No. El aviso dice qué pasó y qué tocar, sin la palabra «ataque».
- **¿Trae o retiene negocios?** Retiene: una dueña que pierde su tienda no vuelve.
- **No aplican** si ayuda a saber cuánto gana, qué le enseña ni si premia anotar más.

## Quién lo usa

- **Quien da accesos en un negocio:** hoy, la dueña. El encargado, cuando pueda invitar
  (RF-NEG-05).
- **El equipo de Coddvisor,** que además necesita su segundo paso para abrir el panel.
- **Quien perdió su celular,** o encontró una app que no es suya.

## Lo que hace

Está escrito con la opción recomendada de cada una de las «Dudas». Si la persona elige otra,
cambia aquí. Los plazos son los de fábrica.

Ejemplo: Rosa es la dueña de la Tienda Mery. Luis es su cajero.

### Primera entrega: estrenar y quitar

1. **Anotar la app pide probar otra vez quién es,** siempre, aunque la sesión sea de hace un
   minuto. Rosa toca «Preparar mi app de códigos», entra otra vez con su Google y sigue.
   - **La pantalla explica qué es:** «Es una segunda llave: un código que cambia solo en su
     celular. Lo muestra una app gratuita. Use su propio celular, no el de quien la ayuda».
   - **Al probar quién es empieza una sesión nueva y la de antes se cierra.** Si no, quien
     copió la sesión de Rosa podría gastar la prueba que ella acaba de hacer.
   - La prueba vale 10 minutos y una sola vez, para anotar la app y escribir su primer código.
     Una app preparada que no recibe su primer código en ese rato se descarta.
   - Con otra cuenta de Google no vale, y Rosa no cambia de cuenta: «Ese es otro Google. Entre
     con el que usa para abrir su tienda».
   - Quien no usa Google escribe el código que le llega a su correo. Vale desde que exista
     «Correo y contraseña» (RF-NEG-02); hoy todos entran con Google.
   - **Vale en todas las puertas donde se anota una app:** la de quien tiene un negocio, la
     del equipo de Coddvisor y la de aceptar un pedido de acceso (RF-NEG-12).
2. **La app nueva espera 48 horas antes de poder dar accesos,** contadas desde su primer código
   correcto. Rosa lee: «Su app de códigos está lista. Podrá sumar gente desde el 23/12/2026 a
   las 10:00 a. m.». Mientras tanto vende, cobra, publica sus avisos y quita accesos.
   - Son 48 horas para que alcance a verlo una tienda que cierra el domingo: lo que Luis haga
     el sábado a las 8 de la noche sigue sin servir el lunes en la mañana.
   - **En la bienvenida no espera.** Si Rosa anota su app en la misma pantalla en que nace su
     cuenta, sin salir de ella, puede invitar de inmediato. Puede saltarla, y entonces espera.
     No vale para el panel del equipo ni para una cuenta que llegó copiada de otra base.
   - **Se acepta un riesgo:** quien la ayude a abrir su cuenta podría anotar su propio celular
     en ese momento. Por eso la pantalla pide usar el de ella.
3. **Rosa se entera.** Todas sus sesiones de ese sistema muestran arriba: «Se preparó una app
   de códigos para dar accesos con su cuenta, el 21/12/2026 a las 10:00 a. m. Si fue usted, no
   haga nada: este mensaje se va solo el 30/12/2026».
   - Se queda la espera y 7 días más. Nadie lo puede esconder, tampoco quien la anotó.
   - **Si antes hubo otra app, lo dice:** «Reemplaza a la del 19/12/2026, que se quitó ese
     día». Sin eso, Luis quitaría la de Rosa, anotaría la suya, y ella creería que el mensaje
     habla de la que preparó.
   - **«Comprobar que es la mía»** le pide el código de su celular y le dice si es esa.
   - No dice desde dónde ni desde qué equipo se anotó.
4. **«No fui yo» la quita en el momento,** mientras dura la espera, y cierra todas las sesiones
   de Rosa en ese sistema, también la de quien lo tocó. Esa app no dio ningún acceso.
   - Tampoco sirve más la contraseña de Coddvisor, cuando exista, ni los equipos que la cuenta
     recordaba: pudo dejarlos Luis.
   - Al volver a entrar, Rosa lee qué hacer: cerrar su Google en las computadoras que otros
     usan, y revisar su gente, sus ventas y sus avisos de estos días.
   - No pide ningún código. Si lo toca Luis, atrasa a Rosa. Por eso, **a la segunda vez en 30
     días el caso pasa al equipo** (punto 6), y la cuenta no estrena otra hasta que alguien
     hable con ella.
   - Con la app de la bienvenida vale lo mismo durante 48 horas, y Rosa ve además a quién se le
     dio acceso con ella.
5. **En el equipo de Coddvisor, otra persona que administra la confirma.** El segundo paso abre
   el panel, y esperar 48 horas dejaría afuera a quien recién llega. Marta lee «Diego preparó
   su app de códigos hoy a las 10:12 a. m.», lo llama y toca «Sí, fue él», con su propio segundo
   paso.
   - Si nadie confirma, Diego espera las 48 horas.
   - Nadie se confirma a sí mismo, ni confirma con una app que todavía espera.
   - Confirma esa app exacta. Si cambió mientras tanto, se le pregunta otra vez.
   - Vale solo para el panel. Si Diego además tiene una tienda, para dar accesos ahí espera.
   - Si después se quita esa app, el panel se cierra y el equipo ve qué hizo esa cuenta desde
     que se confirmó. El pedido de acceso que se aceptó con ella vuelve a esperar a la persona.
   - Si Diego sale del equipo y vuelve, se le confirma otra vez.
6. **Una app que ya vale la quita el equipo de Coddvisor,** revisando quién es la persona. Es
   lo que decidió la fundadora el 12-dic-2026. Vale para quien perdió su celular y para quien
   encuentra una app que no es suya.
   - Hoy la pantalla le pide a Rosa el código de «su app», como si ella la hubiera preparado.
     Va a leer: «Su cuenta ya tiene una app de códigos, desde el 21/12/2026», con tres salidas:
     «Tengo esa app», «Cambié o perdí mi celular» y «No fui yo».
   - Las dos últimas prueban otra vez quién es y abren un caso. Se cierran las demás sesiones, y
     todas las que se abran muestran que hay un caso.
   - **Mientras dura el caso, la cuenta no da accesos a nadie.** Las invitaciones que envió y
     nadie aceptó quedan en pausa. Si es del equipo, su panel se cierra. Vender y cobrar siguen.
   - **La persona del equipo solo puede quitar la app o dejarla.** No ve códigos, no anota una
     app por nadie y no puede entrar como Rosa. Nadie resuelve su propio caso, y queda anotado
     quién lo resolvió.
   - **Si la quita,** se cierran las sesiones, se cancelan las invitaciones en pausa y Rosa
     estrena otra como la primera vez, con su espera y su aviso. Por eso, si engañaron al
     equipo, Rosa todavía tiene 48 horas para decir «No fui yo».
   - **Si la deja,** todo sigue como antes. Otro pedido en los 30 días siguientes no detiene la
     cuenta hasta que el equipo lo mire: así nadie deja a Rosa parada pidiéndolo una y otra vez.
   - A los 2 días sin respuesta suena la alarma del equipo, y la pantalla le dice a Rosa que su
     caso sigue abierto. Ningún caso se resuelve solo.
7. **Al quitarla, Rosa ve a quién se le dio acceso con esa app,** tienda por tienda: «Con la app
   anterior se le dio acceso a Pedro, como dueño. ¿Lo conoce?». Quitarlo es un toque.
   - Incluye a quienes invitó Pedro en esa misma tienda. Nunca a gente de otra tienda.
   - Nadie sale solo: pudo ser gente que Rosa sí invitó.
8. **Las apps anotadas antes de este cambio siguen valiendo.** Su aviso queda 7 días, desde la
   primera vez que cada persona entra. Las que quedaron preparadas sin su primer código se
   quitan ese día.

### Segunda entrega: el correo

9. **Los mismos avisos llegan también al correo:** al anotar una app, al abrirse un caso y al
   cerrarse. Hoy Talento no manda ningún correo, y falta contratar quien los entregue.
   - Dice qué pasó y pide entrar a Coddvisor como siempre. No trae códigos ni un enlace que
     haga algo solo.
   - Si no sale, se reintenta. La espera y el aviso en pantalla no dependen de él.

### Lo que puede salir mal

- **Google no responde:** no se anota ninguna app. La pantalla lo dice y deja reintentar. Lo
  demás de la tienda sigue.
- **Dos cosas a la vez sobre la app de una cuenta:** vale una, entera, y la otra lee lo que
  quedó. Ningún acceso se da después de que se abrió un caso.
- **Muchos códigos equivocados** siguen bloqueando el código por unos minutos, y ahora cierran
  la sesión que los mandó. El bloqueo nunca impide «No fui yo» ni abrir un caso.
- **Una tienda con una sola dueña** usa los mismos caminos. Ninguno necesita a otro dueño.
- **En el equipo no queda nadie que pueda resolver un caso:** lo resuelve un administrador del
  repositorio, por el flujo revisado.

### Qué se guarda

- **De cada app:** cuándo se anotó, cuándo empezó a valer, cuándo se quitó y por qué camino. Al
  quitarla se vacía su clave.
- **De cada acceso:** con qué app se dio, para poder hacer la lista del punto 7.
- **De cada caso:** cuándo se abrió, quién lo resolvió y si se quitó o se dejó. No se guarda lo
  que la persona mostró. La cola enseña su nombre, su correo y las fechas de la app, no en qué
  tiendas trabaja, y cada lectura queda anotada (RF-TAL-25).
- **Hasta cuándo:** 2 años, y después quedan solo los números, como las anotaciones del equipo
  (RF-NEG-12).
- **Al olvidar a la persona** se vacía la clave de su app, su caso se cierra sin decisión y
  queda sin su nombre. Hoy la clave no se vacía.
- **Al restaurar una copia de respaldo,** una app que se había quitado no vuelve a valer.

## Lo que cumple

- **RF-NEG-15** (nuevo): es la función que lo hace verdad, y cada uno de sus casos lleva prueba.
- **RF-NEG-05 y RF-TAL-18:** quién da accesos no cambia. Cambia que ya no los da quien
  encuentra la computadora abierta.
- **RF-NEG-12:** quien no tiene app la sigue anotando al aceptar un pedido, pero entra cuando
  otra persona la confirma o termina la espera.
- **RF-TAL-06 y RF-TAL-25:** al panel del equipo no se entra con una app que todavía espera y
  nadie confirmó.
- **RF-TAL-16 y RNF-PRI-06:** olvidar vacía también la app, restaurar no la devuelve, y lo nuevo
  que se guarda entra al inventario con su plazo.
- **RNF-CFG-01:** los plazos son datos con fecha.
- **RNF-USA-01, EX-04 y EX-19:** cada aviso dice qué pasó y qué hacer, de usted y con su fecha
  completa.

## Fuera de alcance

- **El rato en que el código de Rosa todavía vale.** Si lo escribió y dejó la computadora, quien
  la use puede dar accesos: una hora en una cuenta común, y 12 en una del equipo de Coddvisor,
  también en su propia tienda. Son los valores de fábrica de R6 y R2, y no cambian aquí.
- **Cambiar de celular teniendo el de antes, sin pasar por el equipo.** Se pensó y se quitó: con
  un solo código que Luis viera en el celular de Rosa, se quedaba con su cuenta.
- **Los códigos de respaldo.** Ayudan a quien pierde el celular, no a quien se lo anotaron. Se
  retoman si los casos son muchos.
- **Que otra dueña acorte la espera.** Una persona puede trabajar en dos tiendas con la misma
  app, y la confirmación de una abriría la otra.
- **Un solo aviso para Talento y el sistema.** Cada uno tendrá su base y su app
  (`../../propuestas/la-ficha-entre-las-dos-bases.md`), con su espera y su aviso. Si Rosa nunca
  abre Talento, lo que Luis anote ahí le llega recién por correo. Hasta que lo haya, ese hueco
  queda abierto.
- **Quien tiene el Google de Rosa** y puede entrar cuantas veces quiera. La espera y el equipo
  le ponen un freno, pero esa cuenta la recupera ella con Google.
- **Cambiar el correo de una cuenta o recuperar una cuenta sin correo:** su propia función.

## Terminado cuando

- Con una sesión abierta y sin volver a probar quién es, nadie anota una app: ni en la cuenta
  de una dueña, ni en la del equipo de Coddvisor, ni al aceptar un pedido de acceso.
- Quien tiene copiada la sesión de Rosa no puede usar la prueba que ella hizo.
- La prueba de quién es no sirve pasados 10 minutos, ni dos veces, ni con otra cuenta de Google.
- Una app anotada hoy no invita, no cambia un rol ni reactiva a nadie antes de 48 horas. Sí se
  puede vender, cobrar y quitar un acceso.
- El recorrido del ataque entero termina sin que el cómplice entre: Luis anota, Rosa toca «No
  fui yo», y la sesión de Luis está cerrada.
- Quien anota su app en la bienvenida invita de inmediato. Quien salió de esa pantalla, una
  cuenta copiada de otra base y una del equipo, no.
- El aviso aparece en todas las sesiones de la cuenta en ese sistema, ninguna lo esconde, y dice
  si antes hubo otra app.
- Una persona nueva del equipo no abre el panel hasta que otra que administra la confirma o
  pasan 48 horas. Esa confirmación no le deja dar accesos en una tienda.
- Con un caso abierto, la cuenta no da accesos, nadie entra con una invitación que ella envió y,
  si es del equipo, su panel está cerrado. También si la invitación se acepta en el mismo
  instante en que se abre el caso.
- La persona del equipo quita una app o la deja. No puede hacer otra cosa, ni con su propia
  cuenta. Después de quitarla, la siguiente espera como la primera.
- El segundo «No fui yo» en 30 días abre un caso. Un pedido repetido después de «la deja» no
  detiene la cuenta.
- Al quitarla, Rosa ve a quién se le dio acceso en su tienda, y a nadie de otra.
- Una persona olvidada no deja la clave de su app ni un caso abierto. Una app quitada no vuelve
  al restaurar una copia.
- Cada par de cosas a la vez (dos apps, «No fui yo» al terminar la espera, dar un acceso al
  abrirse un caso, confirmar una app que se quita, olvidar a media espera) se prueba con dos
  conexiones de verdad.
- Quien ya tenía su app entra igual el día del cambio.
- Entre cinco personas sin contexto técnico que no anotaron la app, al menos cuatro tocan «No
  fui yo». Entre cinco que sí la anotaron, al menos cuatro no lo tocan.
- Cada caso de RF-NEG-15 tiene su prueba, que corrió y pasó.

## Dudas

Las decide la persona, con `/aclarar`. La primera opción de cada una es la recomendada.

1. [NECESITA ACLARACIÓN: ¿basta con que Rosa vuelva a entrar, o además la app nueva espera?]
   - **A. Volver a entrar, aviso y espera (recomendada).** Gana: lo que haga Luis en la
     computadora abierta se deshace antes de servir. Paga: quien no la anotó en la bienvenida
     espera para sumar gente.
   - **B. Volver a entrar y aviso, sin espera.** Gana: se invita en el momento. Paga: en la
     computadora de Rosa, con su Google abierto, Luis entra otra vez con un toque e invita a
     su cómplice antes de que ella lea el aviso.
   - **C. Anotar la app es obligatorio al crear la cuenta.** Gana: nunca hay una cuenta sin app
     que otro pueda estrenar. Paga: toda dueña instala una app antes de ver su tienda, y no
     arregla las cuentas que ya existen.
2. [NECESITA ACLARACIÓN: si hay espera, ¿de cuánto?]
   - **A. 48 horas (recomendada).** Gana: cubre a la tienda que cierra el domingo. Paga: dos
     días para sumar al primer vendedor.
   - **B. 24 horas.** Gana: al día siguiente ya se invita. Paga: lo que Luis haga el sábado en
     la noche ya sirve el lunes, antes de que Rosa abra.
   - **C. 72 horas.** Gana: cubre un feriado largo, y es lo que se pensó en noviembre. Paga:
     tres días.
3. [NECESITA ACLARACIÓN: ¿quién quita una app que ya vale?]
   - **A. El equipo, revisando quién es (recomendada).** Es lo que decidió la fundadora el
     12-dic-2026. Gana: una persona mira cada caso, y si se equivoca, la espera protege. Paga:
     Rosa depende de que la atiendan. Con cien mil negocios, si 1 de cada 100 pierde su celular
     en un año, son unos 3 casos por día [HIPÓTESIS]. Si pasan de unos 20 al mes se revisa,
     como se decidió para los reclamos de un RUC.
   - **B. Se quita sola a las 72 horas si nadie se opone.** Gana: no depende de nadie. Paga:
     cambia la decisión del 12-dic-2026, y quien no entra en tres días no se entera.
   - **C. Otra dueña del negocio.** Gana: se conocen. Paga: muchas tiendas tienen una sola, y el
     cómplice al que Luis hizo dueño podría decidir.
4. [NECESITA ACLARACIÓN: ¿con qué comprueba el equipo que es Rosa? Luis es su cajero: sabe sus
   ventas, sus proveedores y puede leer su correo.]
   - **A. Algo que no está en esa computadora (recomendada).** Con RUC, su Ficha RUC recién
     bajada de SUNAT con su propia clave, como en R27. Sin RUC, habla con ella la persona del
     equipo que la invitó. Gana: no pide el DNI. Paga: lo segundo sirve solo mientras se entre
     con invitación.
   - **B. Preguntas sobre su negocio.** Gana: es rápido. Paga: Luis también las contesta, y para
     saber si están bien el equipo tendría que mirar la tienda, que RF-NEG-11 no permite sin
     el permiso de la dueña.
   - **C. Su DNI y una videollamada.** Gana: sirve para todas. Paga: guarda un dato delicado, y
     Talento prometió no pedirlo para probar quién publica (RNF-SEG-07).
5. [NECESITA ACLARACIÓN: ¿qué tiene que estar listo antes de abrir Talento al público (R21)?]
   - **A. La primera entrega (recomendada).** Gana: el hueco se cierra sin contratar nada. Paga:
     hasta que haya correo, Rosa se entera solo cuando entra.
   - **B. Las dos.** Gana: el aviso le llega aunque no entre. Paga: la apertura espera a que se
     contrate quien entregue los correos.
   - **C. Ninguna.** Gana: abrir antes. Paga: se abre sabiendo que este hueco existe, y sale de
     «La lista para abrir».

**Lo que cambia en otros documentos si se aprueba,** junto con el plan:

- `../../requerimientos/RF-NEG.md`: RF-NEG-12, sobre cuándo entra quien anota su app al aceptar.
- `../../talento/propuestas/talento.md`: «Recuperar la app de códigos», según la duda 3, y «La
  lista para abrir», si la duda 5 no se responde con la opción A.
- `../../talento/RF-TAL.md`: RF-TAL-16 y RF-TAL-20, sobre olvidar, restaurar y los plazos.
- `../../propuestas/identidad-y-membresia.md`: decisiones 8 ter y 9, con una nota que lleve aquí.
- `../../propuestas/la-ficha-entre-las-dos-bases.md`, decisión 1, y
  `../2026-12-23-la-ficha-del-negocio/especificacion.md`, punto 5: la espera, además de volver a
  probar quién es, y que una cuenta copiada no cuenta como recién creada.
- `../../modulos/identidad.md` y `../../consultas/datos-personales.json`.
- `../2026-12-10-acceso-entre-sistemas/`: su T16 a T19 y T21.

## Aclaraciones

Ninguna todavía.
