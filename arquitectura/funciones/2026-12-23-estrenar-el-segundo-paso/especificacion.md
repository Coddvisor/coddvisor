# Estrenar el segundo paso

Autor: FA
Fecha: 2026-12-23
Cumple: RF-NEG-15, RF-NEG-05, RF-NEG-12, RF-TAL-06, RF-TAL-18, RF-TAL-25, RNF-CFG-01, RNF-PRI-06, RNF-USA-01, EX-04

> Aprobó: pendiente. Esta especificación y el requerimiento RF-NEG-15 se escribieron el
> 23-dic-2026 y nadie los aprobó todavía. Cuando se respondan las «Dudas», la sesión que
> reciba el sí escribe la línea «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Para qué

Para darle acceso a alguien en su tienda, Rosa escribe el código de una app que tiene en su
celular. Ese es su **segundo paso**: el primero es entrar con Google. Así, quien encuentre
su computadora abierta puede mirar, pero no puede meter a nadie.

**Hoy eso falla la primera vez.** Anotar la app pide solo una sesión abierta. Si Rosa
todavía no la anotó, Luis puede hacerlo por ella en la computadora que dejó prendida:

1. Anota su propio celular como la app de Rosa.
2. Invita a un cómplice como dueño de la tienda.
3. Rosa quiere anotar el suyo y no puede: su cuenta ya tiene una app. Entrar otra vez con su
   Google no lo arregla, y hoy no existe ningún camino para recuperarla.

Se comprobó el 23-dic-2026 con cuatro pruebas, en una base local. Pasa igual con una sesión
de hace seis días, con una sesión copiada a otra computadora y con una persona del equipo de
Coddvisor. Lo único que le queda a Rosa es quitarle el acceso al cómplice, que no pide el
segundo paso.

**El riesgo no estaba aceptado: se perdió en el camino.** El 28-nov-2026 se reconoció para el
sistema de antes, y se escribió que la espera y la recuperación iban primero que cualquier
invitación (`../../propuestas/identidad-y-membresia.md`, decisión 8 ter). El 8-dic-2026 el
sistema nuevo estrenó sus invitaciones sin traer esa condición.

**Volver a probar quién es hace falta, pero no alcanza.** Es lo primero que se pidió, y frena
a quien copió la sesión. En la computadora de Rosa, en cambio, su Google y su correo suelen
estar abiertos: entrar otra vez es un toque, y el código al correo se lee ahí mismo. Google
dice en su documentación que no ofrece pedir la contraseña de nuevo
(`developers.google.com/identity/siwg/security-bundle`, leído el 23-dic-2026). Por eso esta
función suma una **espera** y un **aviso**: lo que Luis haga el lunes todavía no sirve, y Rosa
llega a tiempo de deshacerlo.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es un requisito de seguridad.
- **¿Cuánto cuesta en el plan Básico?** Casi nada: ocurre una vez por persona. Lo caro es lo
  que decide una persona del equipo cuando dos se disputan una cuenta, y se espera que sea
  raro [HIPÓTESIS: sin medir].
- **¿Se entiende sin nadie que explique?** Son tres pantallas cortas. Se prueban con cinco
  personas.
- **¿Qué mide?** Cuántas apps se anotan, cuántas se deshacen con «No fui yo» y cuántas se
  recuperan. Sin personas ni negocios.
- **¿Qué ve otro negocio?** Nada. Quien trabaja en dos tiendas tiene una sola app, y ninguna
  dueña se entera de la otra tienda por aquí.
- **¿Puede cortar una venta?** No. Vender, cobrar y quitar un acceso nunca esperan.
- **¿Qué valor está escrito a mano?** Ninguno: los plazos son datos con su fecha.
- **¿Asusta?** No. El aviso dice qué pasó y qué tocar, sin la palabra «ataque».
- **¿Trae o retiene negocios?** Retiene: una dueña que pierde su tienda no vuelve.
- **No aplican** si ayuda a saber cuánto gana, qué le enseña, si premia anotar más, ni la
  comparación con una pantalla de referencia.

## Quién lo usa

- **Quien da accesos en un negocio:** la dueña y el encargado (RF-NEG-05), en Talento y en el
  sistema de la tienda.
- **El equipo de Coddvisor,** que además necesita su segundo paso para abrir el panel.
- **Quien perdió su celular,** o encontró que alguien anotó el suyo.

## Lo que hace

Está escrito con la opción recomendada de cada una de las «Dudas». Si la persona elige otra,
cambia aquí. Los plazos son los de fábrica.

Ejemplo: Rosa es la dueña de la Tienda Mery. Luis es su cajero.

### Primera entrega: estrenar

1. **Anotar la app pide probar otra vez quién es,** siempre, aunque la sesión sea de hace un
   minuto. Rosa toca «Preparar mi app», entra otra vez con su Google y sigue donde estaba.
   - Vale 10 minutos, una sola vez y solo en esa sesión. Cubre anotar la app y escribir su
     primer código.
   - Con otra cuenta de Google no vale, y la sesión de Rosa no cambia: «Entre con el Google
     de esta cuenta».
   - Quien no usa Google escribe el código que le llega a su correo. Vale desde que exista
     «Correo y contraseña» (RF-NEG-02); hoy todos entran con Google.
   - **Vale en todas las puertas donde se anota una app:** la de quien tiene un negocio, la
     del equipo de Coddvisor y la de aceptar un pedido de acceso (RF-NEG-12).
2. **La app nueva espera 48 horas antes de poder dar accesos.** Rosa lee: «Su app está lista.
   Podrá invitar y cambiar roles desde el miércoles 23 a las 10:00 a. m.». Mientras tanto
   vende, cobra, publica sus avisos y quita accesos como siempre.
   - Son 48 horas para que alcance a verlo una tienda que cierra el domingo: lo que Luis haga
     el sábado a las 8 de la noche sigue sin servir el lunes en la mañana.
   - **Una cuenta recién creada no espera.** Si Rosa anota su app en la primera hora de su
     cuenta, puede invitar de inmediato: nadie tuvo tiempo de encontrarla abierta. La pantalla
     de bienvenida se lo ofrece así, y ella puede saltarla.
3. **Rosa se entera.** Todas las sesiones de su cuenta, en Talento o en el sistema, según
   dónde se anotó, muestran arriba: «Se anotó una app de códigos en su cuenta el lunes 21 a
   las 10:00 a. m. ¿No fue usted?». Se queda toda la espera y 7 días más, y nadie la puede
   esconder, tampoco quien la anotó.
   - El aviso dice el día y la hora. No dice desde dónde ni desde qué equipo.
4. **«No fui yo» lo deshace en el momento,** mientras dura la espera. Se quita la app, se
   cierran todas las sesiones de la cuenta, también la de quien lo tocó, y no hay nada más que
   reparar, porque esa app no llegó a dar ningún acceso.
   - Al volver a entrar, Rosa lee qué hacer: cerrar su Google en las computadoras que otros
     usan y, si no sabe cómo pasó, cambiar su contraseña de Google.
   - No pide ningún código. Si lo toca Luis, solo atrasa a Rosa y se queda afuera él también.
   - Si la espera ya terminó, «No fui yo» lleva a recuperar la app (punto 7).
5. **En el equipo de Coddvisor, otra persona lo confirma.** El segundo paso abre el panel, y
   esperar 48 horas dejaría afuera a quien recién llega. Marta, que administra el equipo, lee
   «Diego anotó su app hoy a las 10:12», lo llama y toca «Sí, fue él», con su propio segundo
   paso.
   - Si nadie confirma, Diego espera las 48 horas como cualquiera.
   - Nadie se confirma a sí mismo.
   - Aceptar un pedido de acceso no cuenta como confirmar la app: son dos preguntas distintas.
   - Vale solo para el panel. Si Diego además tiene una tienda, para dar accesos ahí espera.
6. **Las apps anotadas antes de este cambio siguen valiendo.** Cada persona que ya tiene una
   lee una vez el aviso, con su fecha. Si no la reconoce, la recupera (punto 7).

### Segunda entrega: recuperar

7. **Quien perdió su celular o no reconoce la app pide cambiarla.** Hoy Rosa lee «Su app de
   códigos ya está preparada», que la confunde: ella no preparó nada. Va a leer: «Esta cuenta
   tiene una app desde el lunes 21. ¿Perdió el celular, o no fue usted?».
   - Prueba otra vez quién es, anota su app nueva y espera **72 horas**. Es más que estrenar:
     quitarle la app a alguien nunca puede ser más fácil que anotarla.
   - Al pedirlo se cierran las demás sesiones, y **la cuenta no da accesos a nadie hasta que
     termine,** ni con la app nueva ni con la de antes. Lo demás sigue igual.
   - Si nadie dice nada, a las 72 horas vale la nueva y la de antes deja de servir.
   - **Si todavía tiene la app de antes** y solo cambia de celular, escribe su código y la
     nueva vale en el momento.
8. **Si alguien toca «No fui yo» en un cambio, lo decide una persona.** Dos personas dicen ser
   Rosa, y el sistema no sabe cuál es. La cuenta sigue sin dar accesos y el caso pasa a la
   cola del equipo de Coddvisor.
   - Lo mira una persona del equipo y lo aprueba otra, las dos con su segundo paso. Queda
     anotado quiénes y cuándo.
   - Pueden dejar la app de antes, dejar la nueva o quitar las dos. No ven ningún código ni
     pueden entrar como Rosa.
   - Le hacen a la persona preguntas que solo ella contesta sobre su negocio. No piden su DNI,
     una foto ni una clave (como RNF-SEG-07), y anotan solo qué decidieron.
9. **Al terminar, Rosa ve a quién se le dio acceso con la app de antes.** «Desde el lunes 21,
   su cuenta le dio acceso a 1 persona: Pedro, dueño». La lista incluye a quienes invitaron
   esas personas. Quitar a cada una es un toque.
   - Nadie sale solo: pudo ser gente que Rosa sí invitó.

### Tercera entrega: el correo

10. **Los mismos avisos llegan también al correo:** al anotar una app, al pedir un cambio y al
    terminar. Hoy Coddvisor no manda ningún correo desde Talento, y falta contratar quien los
    entregue.
    - El correo dice qué pasó y pide entrar a Coddvisor como siempre. No trae códigos ni un
      enlace que haga algo solo.
    - Si el correo no sale, se reintenta. La espera y el aviso en pantalla no dependen de él.

### Lo que puede salir mal

- **Google no responde:** no se anota ninguna app. La pantalla lo dice y deja reintentar. Lo
  demás de la tienda sigue.
- **Rosa y Luis anotan a la vez:** queda una sola app, la del primero que escribe su código
  correcto. El otro lee que ya hay una y puede tocar «No fui yo».
- **«No fui yo» llega justo cuando termina la espera:** o la app se quita y no dio ningún
  acceso, o ya vale y la pantalla ofrece recuperarla. Nunca quedan las dos cosas a medias.
- **Muchos códigos equivocados** siguen bloqueando por unos minutos, como hoy.
- **Una tienda con una sola dueña** usa los mismos caminos. Ninguno necesita a otro dueño.

## Lo que cumple

- **RF-NEG-15** (nuevo): anotar, avisar, esperar y recuperar el segundo paso. Es la función
  que lo hace verdad, y cada uno de sus casos lleva prueba.
- **RF-NEG-05 y RF-TAL-18:** quién da accesos no cambia. Cambia que ya no los da quien
  encuentra la computadora abierta.
- **RF-NEG-12:** quien no tiene app la sigue anotando al aceptar un pedido, pero entra cuando
  otra persona la confirma o termina la espera.
- **RF-TAL-06 y RF-TAL-25:** al panel del equipo no se entra con una app que nadie confirmó.
- **RNF-CFG-01:** los plazos son datos con fecha.
- **RNF-PRI-06:** la app que se quita se queda sin su clave, y lo nuevo que se guarda de una
  persona entra al inventario.
- **RNF-USA-01 y EX-04:** cada aviso dice qué pasó y qué hacer, de usted.

## Fuera de alcance

- **Las horas en que el código de Rosa todavía vale.** Si escribió su código y dejó la
  computadora, quien la use en esa hora puede dar accesos. Es una decisión anterior (R6) y no
  cambia aquí.
- **Los códigos de respaldo.** Ayudan a quien pierde el celular, no a quien se lo anotaron, y
  el punto 7 cubre a los dos.
- **Que otra dueña acorte la espera.** Una persona puede trabajar en dos tiendas con la misma
  app, y la confirmación de una abriría la otra.
- **Quien tiene el Google de Rosa.** Puede volver a entrar cuantas veces quiera. La espera, el
  aviso y el equipo le ponen un freno, pero la cuenta de Google la recupera Rosa con Google.
- **Cambiar el correo de una cuenta o recuperar una cuenta sin correo:** su propia función.
- **Pedir el segundo paso para algo que hoy no lo pide.**

## Terminado cuando

- Con una sesión abierta y sin volver a probar quién es, nadie anota una app: ni en la cuenta
  de una dueña, ni en la del equipo de Coddvisor, ni al aceptar un pedido de acceso. Tampoco
  con la sesión copiada a otra computadora.
- Volver a entrar con otra cuenta de Google no sirve y no cambia de quién es la sesión.
- La prueba de quién es no sirve pasados 10 minutos, ni dos veces, ni en otra sesión.
- Una app anotada hoy no invita, no cambia un rol ni reactiva a nadie antes de 48 horas. Sí se
  puede vender, cobrar y quitar un acceso.
- El recorrido del ataque entero termina sin que el cómplice entre: Luis anota, Rosa toca «No
  fui yo», y la sesión de Luis está cerrada.
- Quien crea su cuenta y anota su app en la primera hora invita de inmediato. A la hora y un
  minuto, espera.
- El aviso aparece en todas las sesiones de la cuenta y ninguna lo puede esconder.
- Una persona nueva del equipo no abre el panel hasta que otra la confirma o pasan 48 horas. No
  se puede confirmar a sí misma, y esa confirmación no le deja dar accesos en una tienda.
- Quien perdió su celular tiene su app nueva a las 72 horas sin escribirle a nadie. Quien
  todavía tiene la de antes la cambia en el momento.
- Mientras hay un cambio pedido, la cuenta no da accesos con ninguna de las dos apps.
- Un «No fui yo» en un cambio llega a la cola del equipo, y una sola persona no lo resuelve.
- Al terminar, Rosa ve a quién se le dio acceso con la app de antes.
- Dos apps anotadas a la vez dejan una sola. «No fui yo» en el mismo instante en que termina la
  espera deja una de las dos cosas, entera. Se prueba con dos conexiones de verdad.
- Con Google o el correo caídos, no se anota una app sin probar quién es y ningún plazo se
  acorta.
- Las personas que ya tenían su app siguen entrando igual el día del cambio.
- Al menos cuatro de cinco personas sin contexto técnico, frente al aviso de una app que no
  anotaron, tocan «No fui yo» sin que nadie les explique.
- Cada caso de RF-NEG-15 tiene su prueba, que corrió y pasó.

## Dudas

Las decide la persona, con `/aclarar`. La primera opción de cada una es la recomendada.

1. [NECESITA ACLARACIÓN: ¿basta con que Rosa vuelva a entrar, o además la app nueva espera?]
   - **A. Volver a entrar, aviso y espera de 48 horas (recomendada).** Gana: lo que haga Luis
     en la computadora abierta se deshace antes de servir. Paga: quien no anotó su app el
     primer día espera dos días para invitar.
   - **B. Volver a entrar y aviso, sin espera.** Gana: se invita en el momento. Paga: en la
     computadora de Rosa, con su Google abierto, Luis entra otra vez con un toque e invita a
     su cómplice antes de que ella lea el aviso.
   - **C. Anotar la app es obligatorio al crear la cuenta.** Gana: nunca hay una cuenta sin app
     que otro pueda estrenar. Paga: toda dueña necesita instalar una app antes de ver su
     tienda, y no arregla las cuentas que ya existen.
2. [NECESITA ACLARACIÓN: si hay espera, ¿de cuánto?]
   - **A. 48 horas para estrenar y 72 para cambiar (recomendada).** Gana: cubre a la tienda que
     cierra el domingo. Paga: dos días.
   - **B. 24 y 72 horas.** Gana: al día siguiente ya se invita. Paga: lo que Luis haga el sábado
     en la noche ya sirve el lunes, antes de que Rosa abra.
   - **C. 72 horas para las dos.** Gana: es lo que se pensó en noviembre y cubre un feriado
     largo. Paga: tres días para sumar al primer vendedor.
3. [NECESITA ACLARACIÓN: ¿quién le devuelve su segundo paso a Rosa?]
   - **A. Se devuelve solo a las 72 horas, y el equipo decide solo si alguien se opone
     (recomendada).** Gana: quien perdió su celular no depende de nadie, con cien negocios o
     con cien mil. Paga: si Rosa no entra ni lee su correo en tres días, no se entera de que
     otra persona pidió el cambio.
   - **B. Siempre lo decide el equipo de Coddvisor.** Gana: una persona mira cada caso. Paga:
     con cien mil negocios, si 1 de cada 100 pierde su celular en un año, son unos 3 casos por
     día [HIPÓTESIS], y Rosa espera a que la atiendan.
   - **C. Lo decide otra dueña del negocio.** Gana: se conocen. Paga: la mayoría tiene una sola
     dueña y se queda sin camino, y el cómplice al que Luis hizo dueño podría decidir.
4. [NECESITA ACLARACIÓN: ¿qué tiene que estar listo antes de abrir Talento al público (R21)?]
   - **A. Las dos primeras entregas, sin esperar al correo (recomendada).** Gana: el hueco se
     cierra sin contratar nada. Paga: hasta que haya correo, Rosa se entera solo cuando entra.
   - **B. Las tres.** Gana: el aviso le llega aunque no entre. Paga: la apertura espera a que se
     contrate quien entregue los correos.
   - **C. Solo la primera.** Gana: es lo más corto. Paga: quien pierda su celular con Talento
     abierto se queda sin poder dar accesos, como hoy.

**Lo que cambia en otros documentos si se aprueba,** junto con el plan:

- `../../requerimientos/RF-NEG.md`: RF-NEG-12, sobre cuándo entra quien anota su app al aceptar.
- `../../modulos/identidad.md`: «El segundo paso», para las dos clases de cuenta.
- `../../propuestas/la-ficha-entre-las-dos-bases.md`, decisión 1: la espera, además de volver a
  probar quién es.
- `../../talento/propuestas/talento.md`, «La lista para abrir»: lo que diga la duda 4.
- `../2026-12-10-acceso-entre-sistemas/`: su T16 a T19 y T21.

## Aclaraciones

Ninguna todavía.
