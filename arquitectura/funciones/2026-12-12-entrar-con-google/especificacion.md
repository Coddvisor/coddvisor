# Entrar con Google

Autor: DR
Fecha: 2026-12-12
Cumple: RF-NEG-01, RF-NEG-13, RNF-SEG-01, RNF-POR-01, RNF-POR-02, RNF-USA-01, EX-04, EX-10, EX-12, EX-17, EX-18, EX-20
Aprobó: DR, 2026-12-12

## Para qué

Hoy app.coddvisor.com muestra una página de espera: la entrada vieja se retiró
el 11-dic-2026 y la nueva todavía no existe
(`../../propuestas/retirar-la-entrada-vieja.md`). Nadie puede entrar al sistema
nuevo, y tres funciones ya planificadas esperan esta puerta: «La web arranca»,
«Gastos y compras» y la segunda entrega de «Medios de cobro».

Esta función abre esa puerta. La dueña entra con su cuenta de Google, llega a su
negocio y sale cuando quiere.

Es la primera de cuatro:

1. Esta.
2. «La web se publica sola»
   (`../2026-12-12-la-web-se-publica-sola/especificacion.md`): la lleva a
   app.coddvisor.com.
3. «Dar acceso por invitación»
   (`../2026-12-12-dar-acceso-por-invitacion/especificacion.md`): sin ella, nadie
   nuevo puede entrar.
4. «Correo y contraseña»
   (`../2026-12-12-correo-y-contrasena/especificacion.md`): la segunda puerta.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es un requisito de seguridad.
  Es también lo primero que ve la dueña, y una entrada cuidada le dice que su
  dinero está en un lugar serio (10.1).
- **¿Cuánto cuesta en el plan Básico?** Entrar con Google no cuesta por uso. El
  servidor es el mismo para todos los negocios.
- **¿Se entiende sin nadie que explique?** Se prueba con cinco personas sin
  contexto técnico: al menos cuatro entran solas.
- **¿Qué mide?** Conteos sin persona: entró, no tenía acceso, Google no
  respondió. Nunca lo que escribe ni su pantalla.
- **¿Qué ve otro negocio?** Nada.
- **¿Trae o retiene negocios?** Retiene: quien no logra entrar no vuelve.
- **¿Premia anotar más, corta una venta, asusta?** No.

## Quién lo usa

- **La dueña:** entra desde la computadora de su local o desde su celular.
- **Su ayudante, su encargado o su contador:** entra con su propia cuenta y llega
  al negocio donde trabaja, con lo que su rol le deja (RF-NEG-05).
- **Quien trabaja en dos negocios,** como un contador: elige en cuál entra.
- **Quien todavía no tiene acceso:** encuentra cómo pedirlo.

## Lo que hace

Ejemplo: Rosa, dueña de la Tienda Mery, de ropa, ya tiene su acceso. Abre
app.coddvisor.com en la computadora del local.

1. **La entrada.** Ve «Entre a su negocio», el botón de Google con su logo, y
   debajo «¿Todavía no tiene cuenta? Pida su acceso». La entrada abre de noche,
   con el día a un toque, y recuerda lo que eligió en ese equipo (EX-18). El gato
   de la marca la recibe (EX-17).
   - La guía es la maqueta `prototipos/entrar/`, que se mejora al construir.
     Empieza por su autocrítica: lo que se mueve en el fondo se puede pausar, lo
     que se toca mide 48 píxeles y todo se mide en el teléfono de referencia.
2. **Entra con Google.** Un toque, elige su cuenta y vuelve adentro. El botón
   muestra que está trabajando y no se puede tocar dos veces.
3. **Sin acceso, no se crea nada** (RF-NEG-01). Quien entra con un Google que no
   tiene acceso al sistema lee: «Ese correo todavía no tiene acceso a Coddvisor».
   Le ofrece pedirlo. No queda ninguna cuenta ni negocio a medias.
   - **El acceso es del negocio, no de la cuenta.** Tiene acceso quien trabaja en
     un negocio con el sistema encendido. Una dueña que publica avisos en
     Coddvisor Talento ya tiene cuenta y negocio, pero ese negocio no tiene el
     sistema hasta que el equipo se lo dé: ni ella ni su encargado entran antes.
4. **Pide su acceso.** Un paso explica cómo funciona: nos escribe, le damos
   acceso, y con la invitación que le llega crea su acceso. El botón lleva a la
   sección de contacto del sitio, o al correo del equipo. A dónde lleva es un
   dato, que cambia sin tocar el programa.
5. **Llega a su negocio.** Si trabaja en uno, entra directo. Si trabaja en dos o
   más, elige de una lista con el nombre de cada uno y su rol, y el último que
   usó sale primero. Puede cambiar de negocio sin volver a entrar. La lista solo
   muestra negocios con el sistema encendido.
   - Hasta que exista el marco de «La web arranca», llega a una pantalla con el
     nombre de su negocio, su nombre y «Salir».
   - Quien tiene cuenta y ya no trabaja en ningún negocio lo lee en palabras, sin
     ver datos de nadie (RNF-SEG-01).
   - **Dos pestañas con dos negocios.** Cada pestaña dice siempre en qué negocio
     está. Si en otra pestaña cambió de negocio, o entró otra persona, lo que intenta
     en la primera no se guarda donde no corresponde: se lo dice y le ofrece seguir
     en el que sí.
   - Si la dueña la saca del negocio mientras está adentro, deja de verlo en lo
     siguiente que toque.
6. **Su sesión no se cierra mientras la usa** (RF-NEG-13). Se cierra sola tras 12
   horas sin uso, y cada vez que hace algo la cuenta empieza otra vez. En la
   práctica, Rosa entra una vez al día. Vale igual para su encargado y su contador.
   La de su vendedor aguanta 7 días sin uso.
   - Cuenta como uso lo que hace la persona, no lo que la pantalla actualiza sola.
   - Hay un tope total, para que una sesión robada no viva para siempre: 24 horas
     para dueño, encargado y contador, y 30 días para el vendedor. Si llega
     mientras trabaja, no la interrumpe: espera a que haga una pausa de 15
     minutos, y nunca pasa de un día más.
   - Al cerrarse sola, la pantalla se tapa en ese momento: no queda a la vista lo
     que había, ni se llega con «atrás».
   - Al volver a entrar está en la misma pantalla, con lo que escribió (EX-12).
     Queda guardado en esa computadora, cifrado, y vuelve solo a la misma persona
     y en el mismo negocio: si ahí entra su ayudante, no ve nada de la dueña.
   - Si no hay internet, la pantalla se tapa igual, porque en la web no se puede
     guardar nada sin red. No se pierde nada: el cierre se decide cuando vuelve.
   - La dueña puede acortar el tiempo sin uso de cada rol de su negocio. Para
     dueño, encargado y contador: 15 minutos, 30 minutos, 1 hora, 4 horas o 12
     horas. Para el vendedor: 1 hora, 1 día o 7 días. Rige también para las
     sesiones ya abiertas. Los tiempos como datos van en esta función. La pantalla
     para cambiarlos va en una segunda entrega, cuando exista Ajustes.
   - A quien trabaja en dos negocios le valen los tiempos más cortos de los dos,
     porque una misma sesión abre ambos.
7. **Sale.** «Salir» cierra la sesión de ese equipo de verdad: volver atrás en el
   navegador no muestra nada del negocio. La sesión del sistema y la de Talento
   son distintas: salir de una no cierra la otra.
8. **Si algo falla, lo dice** (EX-04).
   - Google no responde: «Google no respondió. Inténtelo otra vez en un momento».
     Cuando llegue «Correo y contraseña», ofrece además entrar con su correo.
   - Sin internet: un solo aviso, que se va solo cuando vuelve.
   - Canceló en Google: vuelve a la entrada, sin mensaje de error.
9. **Sabe qué hacemos con sus datos antes de darlos.** La entrada enlaza el aviso
   de privacidad del sistema nuevo, con su versión. Anotar cuál vio cada persona
   es de «Dar acceso por invitación», que es donde nace su acceso.

## Lo que cumple

- **RF-NEG-01:** quien no tiene invitación no crea nada y lee cómo pedir acceso;
  y si Google no responde, se le dice. Dar el acceso y crearlo con la invitación
  son de «Dar acceso por invitación»; ofrecer el correo cuando Google no
  responde, de «Correo y contraseña».
- **RF-NEG-13,** nuevo: cuánto dura la sesión. Entra a la ola 0 y lo aprueba un
  administrador, con la estimación de la ola
  (`../../requerimientos/LEEME.md`).
- **RNF-SEG-01:** elegir un negocio nunca muestra datos de otro donde la persona
  no trabaja.
- **RNF-POR-01 y RNF-POR-02:** en la computadora, con Chrome o Edge, y en el
  navegador del celular mientras no hay app.
- **RNF-USA-01, EX-04 y EX-12:** trato de usted, errores que dicen qué hacer y
  nada escrito que se pierda.
- **EX-10, EX-17, EX-18 y EX-20:** una acción principal por pantalla, la escena
  de la bienvenida con sus condiciones, el contraste y lo que se toca, y la
  velocidad en un teléfono de gama baja.

## Fuera de alcance

- **Publicarla en app.coddvisor.com:** «La web se publica sola». Aquí se construye
  y se prueba entera, con negocios de ensayo.
- **Crear la invitación y crear el acceso con ella:** «Dar acceso por
  invitación».
- **Entrar con correo y contraseña,** el código y recuperar la contraseña:
  «Correo y contraseña».
- **El menú y las pantallas de trabajo:** «La web arranca» y cada función.
- **Que la dueña sume a su gente desde la web:** su propia función. Quien ya es
  parte de un negocio sí entra.
- **Ver y cerrar las sesiones abiertas en otros equipos,** y desconectar un
  aparato que vende (RF-NEG-08): su propia función.
- **Entrar en la app del teléfono:** su propia función, después de la web.
- **Las cuentas de la entrada vieja:** no pasan al sistema nuevo. Se olvidan en su
  propia solicitud.

## Terminado cuando

Con negocios y personas de ensayo:

- Una persona con acceso entra con Google, llega a su negocio y sale. Después de
  salir, volver atrás no muestra nada.
- Un Google sin acceso no deja cuenta ni negocio, y la pantalla dice cómo pedirlo.
  Tampoco entran la dueña ni el encargado de un negocio que solo está en Talento.
- Quien trabaja en dos negocios elige uno, ve solo ese y cambia al otro sin
  volver a entrar.
- La sesión de un dueño sigue abierta a las 2 horas sin uso y se cierra a las 12.
  La de un vendedor, no. Nadie queda cortado mientras trabaja, ni al llegar al
  tope.
- Al volver a entrar, la persona está donde estaba, con lo que escribió.
- En esa misma computadora, otra persona que entra no ve nada de lo anterior.
- Cambiar los tiempos de un negocio no cambia los de otro, y la base rechaza uno
  mayor que el máximo.
- Quien es vendedora en un negocio y dueña de otro tiene los tiempos de dueña.
- Con dos pestañas en dos negocios, nada se guarda en el equivocado.
- Con Google caído y sin internet, la entrada lo dice en palabras.
- La entrada pasa la revisión de accesibilidad de noche y de día, se usa entera
  con el teclado, respeta «reducir movimiento» y cumple EX-20 medida en el
  teléfono de referencia.
- Cada código de «Cumple» tiene su prueba, que corrió y pasó.

Que funcione en app.coddvisor.com se comprueba con «La web se publica sola», y que
una dueña de verdad entre a su negocio, con «Dar acceso por invitación».

## Dudas

Ninguna: las resolvió `/aclarar` el 12-dic-2026.

## Aclaraciones

- ¿Cuánto dura la sesión, y quién la cambia? Según el rol, y la dueña la cambia
  para cada rol de su negocio. DR, 2026-12-12.
- ¿Cuánto dura la del encargado? Como la del dueño: anula ventas, ajusta stock y
  ve los reportes de su sede. DR, 2026-12-12.
- ¿Hasta cuánto la puede alargar la dueña? Primero se aclaró que hasta 12 horas sin
  uso, partiendo de 1. Al planear, DR pidió que no se cierre por salir un rato: lo
  de fábrica pasa a 12 horas, que es el máximo, y ella solo la acorta. DR,
  2026-12-12.
- ¿Se puede cerrar mientras la usa? No: cada uso reinicia la cuenta. Si llega al
  tope total trabajando, espera una pausa de 15 minutos. DR, 2026-12-12.
- ¿Qué tiempos puede elegir? Cinco para dueño, encargado y contador, de 15 minutos
  a 12 horas, y tres para el vendedor. DR, 2026-12-12.
- ¿Dónde queda lo que dejó a medias? En esa computadora, cifrado. Lo escribió la
  sesión, 2026-12-12: con 12 horas pasa poco, pero EX-12 no deja perderlo.
- Sin internet, ¿la pantalla queda a la vista? No: al vencer el tiempo se tapa y no se
  borra nada. Si no, bastaría con apagar el wifi para que no se cerrara nunca. Lo
  escribió la sesión, 2026-12-12, por la revisión del plan.
- ¿Se publica con esta función? No: se separó, porque espera a la base real y lo
  demás no, y la construye otra sesión. DR, 2026-12-12.
- ¿Qué tiempo vale para quien trabaja en dos negocios? El más corto, porque una
  misma sesión abre los dos. DR, 2026-12-12.
- ¿Cómo se ve «Entrar» cuando haya Google y correo? Todo en una vista: Google, la
  línea «o», y el correo con su contraseña. Mientras solo haya Google, se ve igual
  sin esa parte. DR, 2026-12-12.
- Con dos pestañas en dos negocios, ¿dónde se guarda lo que escribe? Nunca en el
  equivocado: sale de RNF-SEG-01. Lo escribió la sesión, 2026-12-12.
- Si la dueña acorta un tiempo, ¿alcanza a las sesiones abiertas? Sí: si no,
  acortarlo después de un robo no serviría. Lo escribió la sesión, 2026-12-12.
- ¿El sistema y Talento comparten las llaves, ahora que cada uno tiene su base
  (`../../propuestas/bases-por-producto.md`)? No, ninguna: tampoco el cliente de
  Google, la llave del segundo paso ni las conexiones a la base, que el plan daba
  por compartidas. La persona sigue teniendo una sola cuenta. Lo que hace la función
  no cambia. FA, 2026-12-22 (modo cambio; se le avisa a DR, que lo escribió).
