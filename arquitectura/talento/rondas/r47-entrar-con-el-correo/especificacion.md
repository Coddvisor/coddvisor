# R47 Entrar con el correo y un código

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-55, RF-TAL-01, RF-TAL-18, RNF-PRI-03, RNF-PRI-06, RNF-USA-01, EX-02, EX-04, EX-10, EX-12, EX-18
Aprobó: FA, 2026-12-23

## Para qué

Hoy a Talento se entra solo con Google. Eso deja afuera a dos personas:

- **Quien no usa Google.** Rosa tiene un correo de Hotmail. Para postular tiene
  que crear una cuenta de Google que no quiere.
- **Quien llega desde Facebook o Instagram.** Al tocar el enlace de un aviso, la
  página se abre dentro de esa aplicación, y ahí Google no deja entrar. Hoy la
  pantalla le pide copiar el enlace y abrirlo en Chrome o en Safari. Los avisos
  se comparten justo por ahí.

Con el correo y un código, las dos entran sin contraseña y sin salir de donde
están.

La maqueta está en `prototipos/talento-entrar-con-correo/`. Parte de la tarjeta
de la maqueta de Talento y del correo de invitación de Coddvisor.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A la confianza y a la llegada: nadie se queda en la
  puerta por no tener una cuenta de otra empresa.
- **¿Cuánto cuesta en el plan Básico?** Nada para el negocio. Para Coddvisor, un
  correo cada vez que alguien entra así. El proveedor y su precio son los de R37
  (`../r37-avisos-por-correo/especificacion.md`, «Los proveedores»)
  [HIPÓTESIS: cuántas personas lo usarán no está medido].
- **¿Se entiende sin nadie que explique?** Se prueba con cinco personas que
  buscan trabajo: al menos cuatro entran solas con su correo.
- **¿Qué mide?** Conteos sin persona: códigos pedidos, enviados, acertados y
  vencidos. Nunca el correo ni quién lo abrió.
- **¿Qué ve otro negocio?** Nada. La pantalla tampoco dice si un correo ya tiene
  cuenta.
- **¿Qué valor está escrito a mano?** Ninguno: los minutos, los intentos, los
  topes y los textos son datos.
- **¿Trae o retiene negocios?** Trae: el enlace compartido en Facebook funciona
  completo.
- **No aplican** cuánto gana el negocio, si corta una venta ni si premia anotar
  más.

## Quién lo usa

- **Quien busca trabajo,** casi siempre desde un celular de gama baja.
- **El negocio que publica avisos.** La dueña que no usa Google hoy no puede
  publicar.
- **El equipo de Coddvisor no:** sigue entrando con Google y su app de códigos.
  (Cambio del 23-dic-2026: con R50, hasta antes de abrir, revisar pide solo Google.)

## Lo que hace

Ejemplo: Rosa ve en Facebook el aviso de una pollería y toca «Quiero postular».

1. **Escribe su correo.** La tarjeta de entrar es la de hoy: el lema, «Busco
   trabajo» o «Busco gente», y el botón de Google. Debajo, «o con su correo», el
   campo y «Enviarme el código», que es el único botón ámbar.
   - Sirve cualquier correo que ella revise. No crea ninguna contraseña.
   - Si escribe «rosa@gmial.com», le pregunta si quiso escribir
     «rosa@gmail.com». Lo corrige con un toque o sigue con el suyo.
   - **Dentro de Facebook o Instagram,** el correo va primero y sin el botón de
     Google, que ahí no funciona. Una línea dice cómo usar Google si lo prefiere.
2. **Le llega un correo** con un código de 6 números, en menos de un minuto.
   - El código es lo más grande. Vale 10 minutos y sirve una sola vez.
   - Lleva el logo de Coddvisor con «Talento», la franja de colores y el mismo
     armado que la invitación.
   - Dice qué hacer si no lo pidió (nada) y que no se lo dé a nadie, tampoco a
     quien diga ser de Coddvisor.
   - No lleva el nombre de la persona, ni enlaces, ni el código en el asunto: el
     celular bloqueado muestra el asunto. Tampoco lleva píxeles que cuenten quién
     lo abrió. El logo va con su palabra, por si el correo no carga imágenes.
3. **Escribe el código.** La pantalla dice a qué correo se envió. Se puede pegar
   entero, y el celular lo sugiere si sabe hacerlo. Al sexto número entra sola.
   - Puede volver y usar otro correo. Lo que escribió sigue ahí (EX-12).
   - Puede pedir otro código después de un minuto, con la espera a la vista. El
     anterior deja de valer.
4. **Entra y sigue donde estaba.** Rosa vuelve al aviso de la pollería, a terminar
   de postular, igual que hoy con Google (R30). Quien no venía de un aviso va a su
   cuenta.
   - **La primera vez, dice cómo se llama.** Google da el nombre y el correo no. Al
     acertar el código, quien no tiene cuenta lee «¿Cómo se llama?», lo escribe y
     sigue. Se le pregunta una sola vez. Hasta que lo diga no nace la cuenta: si cierra
     la página ahí, no queda nada a medias y empieza otra vez.
   - Mi perfil sigue pidiendo el nombre con que se presenta a los negocios, como hoy, y
     llega con el que acaba de escribir.
   - **Quien va a leer el correo en otra aplicación vuelve al mismo paso.** Un celular de
     gama baja suele cerrar la página al cambiar de aplicación: al volver, la pantalla
     sigue pidiendo el código, con el correo ya puesto.
5. **Es la misma cuenta que con Google** si el correo es el mismo. Rosa no termina con
   dos perfiles por entrar un día de una forma y otro día de otra.
   - Quien nació con Google entra a su cuenta con un código a ese correo.
   - Quien nació con un código entra a su cuenta con Google si Google asegura de quién es
     ese correo: los de Gmail y los de una organización. Con otro correo, como uno de
     Hotmail, la pantalla le pide el código, y llega a la misma cuenta.
   - **Acertar un código saca al Google que no asegura ese correo.** Ejemplo: alguien creó su
     cuenta con Google y un Hotmail, y años después ese buzón es de Marta. Cuando Marta entra
     con un código, el Google de antes deja de abrir la cuenta y se cierran sus sesiones.
     **Lo que se paga:** quien usa su propio Hotmail con Google y un día entra con un código,
     desde ahí entra siempre con un código. A los de Gmail no les cambia nada, y el de una
     organización vuelve a entrar con su Google. (Cambio del 29-dic-2026, FA.)
   - Dos cuentas de Google distintas con el mismo correo siguen sin unirse (RF-TAL-01).
   - **Lo que se paga, aceptado por FA el 23-dic-2026:** quien llegue a tener el
     buzón de otra persona entra a su cuenta. Es el mismo riesgo que DR aceptó para
     el sistema el 12-dic-2026
     (`../../../funciones/2026-12-12-correo-y-contrasena/especificacion.md`, punto 5).

6. **La invitación a un equipo se acepta igual** (RF-TAL-18). Marta invita a su ayudante,
   que usa Hotmail. Él abre el enlace, pide el código a ese mismo correo y acepta. Con
   otro correo lee lo mismo que hoy lee quien entra con otro Google.

### Lo que puede salir mal

| Qué pasa | Qué lee la persona |
|---|---|
| El correo está incompleto | Al correo le falta una parte. Debe verse así: nombre@gmail.com |
| El código no coincide | Ese no es el código que enviamos. Le quedan 4 intentos |
| Falla 5 veces | Ese código ya no sirve: se escribió mal 5 veces. Pida otro |
| Pasaron 10 minutos | Ese código ya venció. Pida otro y escriba el nuevo |
| El correo no pudo salir | No pudimos enviar el correo. Inténtelo otra vez en un momento o entre con Google |
| No está invitado, con Talento cerrado | Por ahora a Talento se entra con invitación. Si recibió una, entre con ese mismo correo |
| Su cuenta está suspendida | Su cuenta está suspendida y no puede entrar. Si cree que es un error, escríbanos a soporte |
| Usa un Google cuyo correo Google no asegura | Para entrar con este correo, pídanos un código. Le llega ahí mismo |
| No hay internet | No hay internet. Lo que escribió sigue aquí. Vuelva a intentarlo cuando tenga conexión |
| Pidió demasiados códigos | Cuánto tiene que esperar, y que puede entrar con Google |

- **Talento cerrado** (RF-TAL-33). El código se envía a cualquier correo, y la
  pantalla es la misma. Si ese correo no está invitado, lo lee recién al acertar el
  código, y no nace ninguna cuenta. Así nadie averigua quién está invitado.
- **Alguien pide códigos con el correo de otra persona.** No entra sin leer ese
  buzón, y los topes por correo y por conexión frenan la molestia. Los números son
  los que ya se decidieron para el sistema (RF-NEG-02), salvo el tope por conexión, que
  es más alto: muchos celulares del mismo operador pueden salir a internet con una sola
  dirección. Alcanzar el tope no cierra la puerta de Google.
- **Alguien crea muchas cuentas con correos de un rato.** Con Google cuesta más. Los
  topes por conexión lo frenan en parte, y los cupos por cuenta siguen. Confirmar el
  celular en la primera entrevista ya está propuesto
  (`../../propuestas/talento-postular-con-criterio-y-sellos.md`, 8) y no es de esta
  ronda.
- **Dos toques seguidos en «Enviarme el código»:** sale un solo correo.
- **Alguien gasta a propósito los códigos del día de otra persona.** Esa persona no
  recibe más códigos hasta el día siguiente. Si ya había entrado, su sesión sigue. Si usa
  Google, entra por ahí. Es el límite que se paga por no dejar que la llenen de correos.
- **Mayúsculas y espacios** en el correo no hacen otra cuenta. Un punto o un «+» de más
  sí: cada servicio de correo los trata a su manera.
- **Cambió el correo de su cuenta de Google.** Vale el que Talento tiene guardado, que es
  el que muestra «Mi cuenta».
- **La cuenta está suspendida:** el código no abre la sesión, y se lo dice. Con Google hoy
  la sesión nace, pero no ve nada suyo; eso no cambia en esta ronda.
- **Con Talento cerrado, quien no está invitado** lo lee apenas acierta el código, antes de
  escribir su nombre.
- **El mismo código en dos pantallas a la vez:** abre una sola sesión.
- **La persona pide que la olviden** (RF-TAL-16): su correo se vacía también de los
  códigos. Un código usado o vencido se vacía a los días que ya fijó RF-NEG-02.

## Lo que cumple

- **RF-TAL-55 (nuevo):** entrar con el correo y un código, con sus casos, en
  `../../RF-TAL.md`. Lo aprueba quien aprueba esta especificación. Entra a la ola 5.
- **RF-TAL-01 (cambia):** deja de decir «solo con Google», y quien nace con su correo
  dice su nombre.
- **RF-TAL-18:** la invitación también se acepta entrando con el correo invitado.
- **RNF-PRI-03 y RNF-PRI-06:** el proveedor de correo entra a la lista de quién
  recibe datos, y el inventario dice qué se guarda de cada código, antes del primer
  correo a alguien de fuera del equipo.
- **RNF-USA-01, EX-02, EX-04, EX-10, EX-12 y EX-18:** frases cortas, errores que
  dicen qué hacer, un botón ámbar, nada escrito que se pierda, y contraste y toque.

## Fuera de alcance

- **Una contraseña en Talento.** No hace falta.
- **El código por mensaje de texto o por WhatsApp.**
- **El equipo de Coddvisor.** Su panel sigue pidiendo Google y la app de códigos. La
  invitación a ese equipo (RF-TAL-52) se acepta solo entrando con Google: a quien no puede,
  se le invita con otro correo.
- **Probar quién es para anotar la app de códigos.** Es de «Estrenar el segundo paso»
  (RF-NEG-15), que puede usar el código de esta ronda.
- **La app del teléfono** (RF-TAL-28). (Cambio del 23-dic-2026: la app también
  entra con el correo y un código, por decisión de DR. No lo trae esta ronda:
  lo trae R16, en su parte S3, reusando lo de aquí. Quien cambie estas rutas,
  sus respuestas o sus textos mira también a la app,
  `../r16-entrar-en-la-app/plan.md`, decisión M.)
- **Cambiar el correo de una cuenta.**
- **Contratar el proveedor, preparar el dominio y poner la llave.** Lo hace un
  administrador del repositorio, y es lo mismo que espera R37.
- **La casilla de los términos y la privacidad en la entrada.** Es de R21 (T86 y
  T87). Las dos rondas tocan la misma tarjeta: la segunda en llegar parte de lo que
  dejó la primera.
- **Elegir en qué negocio entrar.** Es de R24.
- **Que la web pese menos.** Es de R25, y va antes que estas pantallas.

## Terminado cuando

- Rosa, con un correo que no es de Google, entra con su código desde el navegador de
  Facebook y termina su postulación al mismo aviso.
- Quien ya tenía cuenta con Google entra con un código al mismo correo y ve su perfil
  y sus postulaciones.
- Un código usado, vencido, reemplazado o con sus intentos gastados no abre la sesión.
- La pantalla, y lo que tarda, son iguales para un correo con cuenta, sin cuenta, y
  sin invitación.
- Pasado el tope de códigos no sale otro correo, y con Google se sigue entrando.
- Con el proveedor caído, la pantalla lo dice y entrar con Google funciona igual.
- Alguien del equipo que entra con un código no ve el panel.
- Quien entra por primera vez con su correo dice su nombre una sola vez, y su equipo lo
  ve en la lista de integrantes.
- Una persona invitada con un correo que no es de Google acepta la invitación con su
  código.
- La página cerrada por el celular mientras se lee el correo vuelve al paso del código.
- El correo se lee bien en Gmail y en el correo del iPhone, en claro y en oscuro, y
  con las imágenes apagadas.
- Se completa entero con el teclado y con un lector de pantalla, a 320 px de ancho.
- FA recibió un código en un buzón de verdad y entró con él.

## Dudas

Ninguna abierta.

## Aclaraciones

- Quien ya entró con Google y pide un código a ese mismo correo, ¿llega a su misma
  cuenta? Sí. Se descartó separar las cuentas, que deja a una persona con dos
  perfiles. FA, 2026-12-23.
- ¿Quién puede entrar con su correo? Los dos lados: quien busca trabajo y el negocio
  que publica. FA, 2026-12-23.
- ¿Con qué servicio salen los correos con el código? Resend. Contratarlo y poner su
  llave lo hace un administrador del repositorio. Su plan gratis da 100 correos al
  día (leído el 22-dic-2026): con Talento abierto no alcanza, y sin cupo nadie
  recibiría su código. Por eso los códigos no comparten cupo con los avisos de R37.
  FA, 2026-12-23.
- ¿Cuándo dice su nombre quien entra con el correo? Apenas acierta el código, una sola
  vez. La especificación aprobada decía que el registro del negocio ya lo pedía, y no lo
  pide: lo halló la lectura del código. FA, 2026-12-23.
- ¿La invitación a un equipo se acepta también con el correo y un código? Sí. FA,
  2026-12-23.
- ¿Qué tope de códigos por conexión? 100 por hora y 500 al día, más alto que el del
  sistema (10 y 30). Por correo sigue en 5 por hora y 10 al día. FA, 2026-12-23.
- Volver al paso del código, el correo con mayúsculas, el Google que cambió de correo, la
  cuenta suspendida y los códigos gastados por otra persona salen de lo que ya dicen
  RF-TAL-01, EX-12 y RF-NEG-02. Los escribió la sesión, 2026-12-23.
- Una cuenta nació con un código y llega un Google con el mismo correo, ¿entra? Solo si
  Google asegura de quién es ese correo. A los demás se les pide el código. Ajusta lo
  aprobado ese mismo día, que decía «sí» sin distinguir. FA, 2026-12-23.
- ¿Con qué cuenta de Resend salen? Una solo para los códigos. FA, 2026-12-23.
- La web está casi en su límite de peso, ¿cómo se sigue? Primero R25. FA, 2026-12-23.
- El número: nació como R44 y RF-TAL-52, y pasó a R47 y RF-TAL-55 el mismo día, porque
  «El equipo se invita desde el panel» ya usaba esos dos. Lo cambió la sesión, 2026-12-23.
- (Cambio del 23-dic-2026, «Estrenar el segundo paso», RF-NEG-15.) El código para
  probar quién es, distinto del de entrar, lo suma la que llegue segunda: esta ronda en
  su solicitud 3, o esa función en su T17. Las dos cambian `portero.abrir_equipo_de`,
  y la segunda conserva las dos condiciones: haber entrado con Google y tener la app
  confirmada (`../../../funciones/2026-12-23-estrenar-el-segundo-paso/plan.md`).
- Una cuenta nació con un Google que no asegura su correo y el buzón cambió de dueño, ¿ese
  Google sigue entrando? No: se saca cuando alguien acierta un código. Se descartó aceptar el
  riesgo. Lo halló la revisión adversaria del servidor. FA, 2026-12-29.
