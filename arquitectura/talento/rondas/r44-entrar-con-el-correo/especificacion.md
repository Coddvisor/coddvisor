# R44 Entrar con el correo y un código

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-52, RF-TAL-01, RNF-PRI-03, RNF-PRI-06, RNF-USA-01, EX-02, EX-04, EX-10, EX-12, EX-18

> Aprobó: pendiente. Lo pedido el 23-dic-2026 es esto: guiarse de la maqueta de
> Talento, sumar la opción de escribir el correo y poner el código que llega, y
> que ese correo sea tan cuidado como la invitación de Coddvisor, para las
> personas de Talento. Ese mismo día FA vio la maqueta y dio el visto bueno a su
> diseño, el de las pantallas y el del correo. Las reglas todavía no están
> aprobadas. Las «Dudas» esperan
> respuesta: con ella, la sesión que la reciba las pasa a «Aclaraciones»,
> escribe la línea «Aprobó: XX, AAAA-MM-DD» y quita este párrafo.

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
- **El negocio que publica avisos** (duda 2).
- **El equipo de Coddvisor no:** sigue entrando con Google y su app de códigos.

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
   - Una cuenta que nace con el correo no trae nombre. Se lo pide Mi perfil, o el
     registro del negocio, que ya lo piden hoy. Mientras tanto, el menú dice «Mi
     cuenta».
5. **Es la misma cuenta que con Google** si el correo es el mismo (duda 1). Rosa no
   termina con dos perfiles por entrar un día de una forma y otro día de otra.

### Lo que puede salir mal

| Qué pasa | Qué lee la persona |
|---|---|
| El correo está incompleto | Al correo le falta una parte. Debe verse así: nombre@gmail.com |
| El código no coincide | Ese no es el código que enviamos. Le quedan 4 intentos |
| Falla 5 veces | Ese código ya no sirve: se escribió mal 5 veces. Pida otro |
| Pasaron 10 minutos | Ese código ya venció. Pida otro y escriba el nuevo |
| El correo no pudo salir | No pudimos enviar el correo. Inténtelo otra vez en un momento o entre con Google |
| No hay internet | No hay internet. Lo que escribió sigue aquí. Vuelva a intentarlo cuando tenga conexión |
| Pidió demasiados códigos | Cuánto tiene que esperar, y que puede entrar con Google |

- **Talento cerrado** (RF-TAL-33). El código se envía a cualquier correo, y la
  pantalla es la misma. Si ese correo no está invitado, lo lee recién al acertar el
  código, y no nace ninguna cuenta. Así nadie averigua quién está invitado.
- **Alguien pide códigos con el correo de otra persona.** No entra sin leer ese
  buzón, y los topes por correo y por conexión frenan la molestia. Los números son
  los que ya se decidieron para el sistema (RF-NEG-02). Alcanzar el tope no cierra
  la puerta de Google.
- **Alguien crea muchas cuentas con correos de un rato.** Con Google cuesta más. Los
  topes por conexión lo frenan en parte, y los cupos por cuenta siguen. Confirmar el
  celular en la primera entrevista ya está propuesto
  (`../../propuestas/talento-postular-con-criterio-y-sellos.md`, 8) y no es de esta
  ronda.
- **Dos toques seguidos en «Enviarme el código»:** sale un solo correo.
- **El mismo código en dos pantallas a la vez:** abre una sola sesión.
- **La persona pide que la olviden** (RF-TAL-16): su correo se vacía también de los
  códigos. Un código usado o vencido se vacía a los días que ya fijó RF-NEG-02.

## Lo que cumple

- **RF-TAL-52 (nuevo):** entrar con el correo y un código, con sus casos, en
  `../../RF-TAL.md`. Lo aprueba quien aprueba esta especificación. Entra a la ola 5.
- **RF-TAL-01 (cambia):** deja de decir «solo con Google».
- **RNF-PRI-03 y RNF-PRI-06:** el proveedor de correo entra a la lista de quién
  recibe datos, y el inventario dice qué se guarda de cada código, antes del primer
  correo a alguien de fuera del equipo.
- **RNF-USA-01, EX-02, EX-04, EX-10, EX-12 y EX-18:** frases cortas, errores que
  dicen qué hacer, un botón ámbar, nada escrito que se pierda, y contraste y toque.

## Fuera de alcance

- **Una contraseña en Talento.** No hace falta.
- **El código por mensaje de texto o por WhatsApp.**
- **El equipo de Coddvisor.** Su panel sigue pidiendo Google y la app de códigos.
- **La app del teléfono** (RF-TAL-28).
- **Cambiar el correo de una cuenta.**
- **Contratar el proveedor, preparar el dominio y poner la llave.** Lo hace un
  administrador del repositorio, y es lo mismo que espera R37.
- **La casilla de los términos y la privacidad en la entrada.** Es de R21 (T86 y
  T87). Las dos rondas tocan la misma tarjeta: la segunda en llegar parte de lo que
  dejó la primera.
- **Elegir en qué negocio entrar.** Es de R24.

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
- El correo se lee bien en Gmail y en el correo del iPhone, en claro y en oscuro, y
  con las imágenes apagadas.
- Se completa entero con el teclado y con un lector de pantalla, a 320 px de ancho.
- FA recibió un código en un buzón de verdad y entró con él.

## Dudas

1. [NECESITA ACLARACIÓN: si el mismo correo es la misma cuenta. **Recomendado: sí.**
   Quien entró con Google y después pide un código a ese correo llega a su cuenta de
   siempre, y al revés. Lo que se paga: quien llegue a tener el buzón de otra persona
   entra a su cuenta. Es el mismo riesgo que DR aceptó para el sistema el 12-dic-2026
   (`../../../funciones/2026-12-12-correo-y-contrasena/especificacion.md`, punto 5).
   Dos cuentas de Google distintas con el mismo correo siguen sin unirse. La
   alternativa, cuentas separadas, deja a la misma persona con dos perfiles.]
2. [NECESITA ACLARACIÓN: si el negocio también entra con su correo. **Recomendado:
   sí, los dos lados.** Es la misma tarjeta, y la dueña que no usa Google hoy tampoco
   puede publicar. Lo que se paga: quien lee postulaciones entra con una puerta más.
   La alternativa es ofrecerlo solo en «Busco trabajo».]
3. [NECESITA ACLARACIÓN: qué proveedor manda los correos. Es la duda 1 de R37, y la
   respuesta vale para las dos rondas. **Recomendado: Resend.** Su plan gratis da
   100 correos al día (leído el 22-dic-2026): con Talento abierto no alcanza, y sin
   cupo nadie recibiría su código. Por eso los códigos no comparten cupo con los
   avisos.]
