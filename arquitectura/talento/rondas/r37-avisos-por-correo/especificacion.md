# R37 Avisos por correo

Autor: FA
Fecha: 2026-12-22
Cumple: RF-TAL-46, RNF-PRI-03, RNF-PRI-06

> Aprobó: pendiente. Esta especificación y RF-TAL-46 se escribieron el
> 22-dic-2026 y no tienen todavía las iniciales de quien aprueba. Lo único
> decidido es lo que FA pidió ese día: planear los avisos por correo para que
> el equipo sepa que hay un aviso en la cola, que el negocio sepa que le
> postularon, y para la entrevista. Contratar el proveedor lo decide y lo hace
> FA. Todo lo demás es una propuesta. Las «Dudas» esperan su respuesta: cuando
> la tengan, la sesión que las reciba las pasa a «Aclaraciones», escribe la
> línea «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Para qué

Talento no manda ningún correo. Quien no entra a mirar no se entera, y del
otro lado hay alguien esperando:

- **El equipo de Coddvisor.** Una panadería publica su primer aviso un viernes
  por la noche. El aviso espera al equipo, y nadie lo sabe hasta que alguien
  abre la cola. Lo mismo pasa con un reporte por posible trata.
- **El negocio.** Rosa postula el sábado. La dueña no entra hasta el miércoles
  y cree que nadie postuló.
- **La entrevista.** El negocio le propone a Rosa una entrevista para mañana a
  las 9:00. Si ella no entra hoy, no la acepta y pierde la cita. Si Rosa la
  acepta o la cancela, la dueña tampoco se entera.

R30 puso los números en Mis avisos y la entrevista en Mis postulaciones, y dejó
el correo para la ronda siguiente
(`../r30-enterarse-a-tiempo/especificacion.md`, «Fuera de alcance» y
«Aclaraciones»). Esta es esa ronda: el correo trae a la persona, y lo que R30
construye le dice qué hacer cuando llega.

**Lo que hay hoy**, leído en `main` el 22-dic-2026:

| Qué | Dónde |
|---|---|
| Un caso entra a la cola por un reporte, por un primer aviso o un aviso retirado que vuelve, o por cancelar entrevistas. Ninguno avisa a nadie | `paquetes/base/foto/empleo.sql:1131`, `:4037` y `:4700` |
| Postular guarda la postulación y su línea de tiempo, y nada más | `paquetes/base/foto/empleo.sql:3738` |
| Proponer, aceptar y cancelar una entrevista anotan su paso en la línea de tiempo | `paquetes/base/foto/empleo.sql:3838`, `:985` y `:1491` |
| Una entrevista también se cancela sola: cuando la persona retira su postulación o bloquea al negocio, cuando el negocio le responde y cuando el equipo retira el aviso | `paquetes/base/foto/empleo.sql:4616`, `:1374`, `:4498` y `:4376` |
| Queda anotado cada vez que alguien del equipo abre la cola | `control.lectura_del_equipo`, en `paquetes/base/foto/control.sql:314` |
| La cola de trabajos existe y se despierta cada 5 minutos si hay pendientes. La aplicación no puede encolar: solo el rol de los trabajos | `aplicaciones/servidor/src/programar-trabajos.ts:29`; `paquetes/base/migraciones/20261226100000_cola.sql:17` |
| Un trabajo que falla se intenta 3 veces, con esperas que empiezan en 30 segundos, y después se abandona. No alcanza para un proveedor caído una tarde | `aplicaciones/servidor/src/trabajos.ts:102`, `:251` y `:322` |
| La cuenta ya tiene un correo que Google dio por verificado, y «Mi cuenta» lo muestra | `paquetes/base/foto/control.sql:132` y `:133`; `aplicaciones/talento/src/rutas/cuenta.tsx:102` |
| Cada local tiene su zona horaria. El perfil de quien postula y el equipo no tienen ninguna | `paquetes/base/migraciones/20261207130000_cuentas_y_negocio.sql:191`; `paquetes/base/foto/empleo.sql:3829`; `empleo.perfil_postulante` y `control.equipo_coddvisor`, en `paquetes/base/foto/` |
| La lista de quién recibe datos deja «el proveedor de correo» para cuando Talento mande correos | `arquitectura/consultas/destinatarios.json:40` |

**Lo ya decidido que esta ronda respeta:**

- El correo dice que hay una novedad y manda a entrar. Sin nombres, sin
  detalles y sin enlaces (`../../propuestas/talento-avisos.md`, «Cómo es cada
  canal»). Nunca lleva promociones, y dice que Coddvisor no pide plata, claves
  ni documentos (la misma página, «Cuidados»).
- Cada correo repite la regla contra las copias falsas: Coddvisor Talento nunca
  pide dinero ni escribe primero por WhatsApp (`../../propuestas/talento.md`,
  «Lo que falta antes de construir», punto 17).
- Nada de píxeles que cuenten quién abrió el correo
  (`../../propuestas/talento.md`, «Lo que falta antes de construir», punto 17).
- Por WhatsApp, no.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: nadie queda esperando porque el otro no se enteró |
| 2. Cuánto gana | No aplica: es Talento, no el sistema de gestión |
| 3. Costo en Básico | Ninguno para el negocio. Para Coddvisor, entre 4 y 34 USD al mes con 1 000 negocios, según el proveedor y el uso (duda 1) [HIPÓTESIS: el uso está supuesto, no medido] |
| 4. Sin que nadie explique | Sí: un correo de tres líneas que dice adónde entrar |
| 5. Qué enseña | Que responder pronto importa, en el momento en que se puede |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Cuántos correos salieron, rebotaron o no salieron, como conteos. Nunca quién abrió uno |
| 8. Qué ve otro negocio | Nada. El negocio tampoco sabe si a la persona le llegan los correos |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: las horas, los topes y los textos son datos |
| 11. Bonito y rápido | Nadie espera al correo: lo que la persona hizo ya quedó guardado. «Mi cuenta» suma un interruptor por cada clase de aviso |
| 12. Asusta o promete | No. Un correo sobre un reporte grave no dice de qué trata |
| 13. Trae o retiene | Retiene: el negocio que responde a tiempo contrata, y vuelve |

## Quién lo usa

- **El equipo de Coddvisor:** solo quien puede ver la cola de Talento hoy.
- **El negocio:** cada integrante que revisa postulantes en el local del aviso
  (RF-TAL-18). Quien solo publica no recibe nada, igual que no ve los números
  de R30.
- **Quien busca trabajo,** cuando un negocio le propone o le cancela una
  entrevista.
- **Quien administra Coddvisor,** que contrata el proveedor, prepara el dominio
  y pone la llave.

## Lo que hace

1. **Tres clases de aviso, y ninguna más.**

   | Clase | A quién | Cuándo |
   |---|---|---|
   | Hay casos en la cola | Al equipo | Entra un caso y no hay ya un aviso sin atender (punto 2) |
   | Tiene postulaciones por responder | Al integrante que revisa postulantes en ese local | Llega una postulación que la lista le muestra |
   | La entrevista | A la persona, cuando el negocio la propone o la cancela (también si la cancela al responderle), o cuando la cancela Coddvisor al retirar el aviso o al pausar al negocio (RF-TAL-35, sin construir). Al negocio, cuando la persona la acepta o la cancela | En los minutos siguientes, a cualquier hora |

2. **Se agrupa para no llenar la bandeja.**
   - **Postulaciones:** la primera sale en unos minutos. Las que siguen no
     mandan otro correo hasta que pasen 24 horas, y solo si todavía queda algo
     por responder que llegó después del último correo. Un negocio con tres
     avisos y veinte postulaciones en un día recibe uno, no veinte. Quien
     revisa en dos negocios recibe uno de cada uno.
   - **La cola del equipo:** un aviso queda atendido cuando alguien del equipo
     abre la cola o pasan 24 horas. Hasta entonces, los casos nuevos no mandan
     otro. **Un reporte grave no espera** ni a que se atienda el anterior ni a
     la mañana: si llegan dos reportes de posible trata la misma noche, el
     segundo también avisa. Desde qué gravedad no se espera es un dato. Cada
     caso avisa así una sola vez, y a lo sumo sale un correo por hora, para que
     nadie llene la bandeja del equipo reportando aviso tras aviso.
   - **La entrevista** no se agrupa por día, porque tiene fecha. Lo que pasa en
     los mismos minutos sale en un solo correo: si el negocio propone y cancela
     enseguida, la persona no recibe nada. Quien busca trabajo tiene un tope de
     correos de entrevista cada 24 horas, para que nadie use a Talento para
     molestar. Un solo negocio no puede gastarlo entero: tiene su propio tope,
     más bajo. Si no, uno que propone y cancela sin parar taparía la entrevista
     de otro. Lo que pase del tope se ve al entrar. El negocio no tiene tope:
     solo recibe correos por entrevistas que él propuso.

3. **El correo no dice nada de nadie.** Ni en el asunto, ni en la línea que
   muestra el celular bloqueado, ni en el texto: ningún nombre, puesto,
   negocio, local, día, hora, motivo ni cantidad. La cantidad tampoco va porque
   al abrirlo ya puede ser otra. Los textos salen del catálogo. Propuestos:

   | Clase | Asunto | Texto |
   |---|---|---|
   | Equipo | Coddvisor Talento: hay casos por revisar | Hay casos nuevos en la cola. Entre al panel para verlos |
   | Negocio, postulaciones | Coddvisor Talento: tiene postulaciones por responder | Alguien espera su respuesta. Entre a Coddvisor Talento y abra Mis avisos |
   | Negocio, entrevista | Coddvisor Talento: tiene una novedad | Cambió algo con una de sus postulaciones. Entre a Coddvisor Talento y abra Mis avisos |
   | Persona, le proponen | Coddvisor Talento: tiene algo por responder | Tiene algo por responder, y tiene fecha. Entre hoy a Coddvisor Talento y abra Mis postulaciones |
   | Persona, le cancelan | Coddvisor Talento: tiene una novedad | Hay una novedad en Mis postulaciones. Entre a Coddvisor Talento para verla |

   Todos terminan igual: «Escriba usted talento.coddvisor.com en su navegador.
   Este correo no le pide dinero, claves ni documentos. Coddvisor Talento nunca
   le pide dinero ni le escribe primero por WhatsApp. Si ya no quiere estos
   avisos, apáguelos en Mi cuenta.» No se puede responder, y lo dice. No dice
   «Coddvisor nunca le pide documentos», porque R27 pide la Ficha RUC, ni «este
   correo no lleva enlaces», porque algunos programas de correo convierten solos
   la dirección escrita en uno.

   Lo que no se puede esconder es el remitente: quien mire el celular ve que a
   esa persona le escribe Coddvisor Talento. Por eso la casilla de quien busca
   trabajo lo dice (duda 3).

4. **Se mira otra vez justo antes de enviar.** Un correo sale solo si, en ese
   momento, lo que avisa sigue siendo verdad y esa persona todavía lo puede ver.
   No sale si el negocio ya respondió, si la entrevista cambió o ya pasó, si la
   persona retiró su postulación o bloqueó al negocio, si el aviso se cerró,
   venció o lo retiró el equipo y el negocio ya no ve esa postulación, si al
   integrante le quitaron el permiso o lo suspendieron, si la cuenta está
   suspendida, o si alguien del equipo ya no lo es. Lo que «espera respuesta» es
   lo mismo que cuenta Mis avisos (RF-TAL-39), así el correo nunca trae a la
   dueña a una pantalla vacía. Retirar, bloquear y pedir el olvido dan lo mismo:
   ningún correo al negocio. Si uno avisara y otro no, el negocio deduciría el
   bloqueo, que RF-TAL-13 y R28 no le dicen (duda 2). Quien postuló a un aviso y
   después se sumó al negocio no recibe nada por su propia postulación.

5. **La hora es la del local.** El primer correo de postulaciones de la noche
   espera a la mañana: esa clase sale entre las 8:00 y las 20:00 del huso del
   local del aviso. Si la tanda junta locales con husos distintos, vale el
   primero que abra. Un reintento también respeta esas horas. La entrevista sale
   a cualquier hora, porque puede ser para mañana temprano. El equipo no tiene
   huso guardado: sus horas y su huso son datos de su configuración (duda 5).
   Las 24 horas se cuentan como horas corridas, no por día del calendario.

6. **Dejar de recibir.** En «Mi cuenta», cada persona prende y apaga cada clase
   que le toca, y ve a qué dirección llegan: la de su cuenta de Google. No se
   escribe otra. Además, el correo trae la baja de un toque que muestran los
   programas de correo, que funciona sin entrar. Esa baja apaga solo la clase de
   ese correo: no prende, no muestra nada de la cuenta y no se activa porque un
   programa abra el correo para revisarlo. Su dirección no se puede adivinar ni
   dice de quién es. Apagar vale desde ese momento, también para lo que
   estaba por salir; lo que ya se le entregó al proveedor no se puede detener.
   Lo que se ve dentro de Talento no cambia.

7. **Un correo que rebota.** Si el proveedor dice que la dirección no existe, o
   si la persona marcó el correo como no deseado, Talento deja de escribirle a
   esa dirección, a todas sus clases. «Mi cuenta» se lo dice, sin alarma: «No
   pudimos escribirle a su correo. Los avisos siguen aquí, en Talento», con un
   botón para volver a intentar. Un buzón lleno o un servidor apagado no la dan
   de baja: el proveedor reintenta. Lo de «no deseado» casi no va a llegar: las
   cuentas entran con Google, y Gmail no le dice al proveedor quién lo marcó
   (`../../../propuestas/comunidad-etapa-3.md`). Por eso importan la baja de un
   toque y los topes. Si la cuenta cambia de dirección, la nueva
   empieza limpia. Ni el negocio ni la persona del otro lado
   se enteran de un rebote ni de una baja.

8. **Repetir no duplica.** Cada correo tiene una identidad fija: para quién, de
   qué clase y por qué hecho o por qué tanda. Si la persona repite su pedido con
   el mismo `op_id`, si dos trabajos corren a la vez o si un trabajo se repite,
   sale uno solo. Si el proveedor recibió el pedido y la respuesta se perdió, se
   repite con la misma identidad y el mismo texto. Que en ese caso tampoco salga
   dos veces depende de que el proveedor la reconozca (duda 1); con uno que no,
   el peor caso es un correo repetido, nunca una postulación o una entrevista
   repetida.

9. **Si el proveedor se cae, Talento sigue.** Postular, proponer y publicar no
   esperan al correo ni fallan por él: lo que hay que avisar se anota junto con
   lo que pasó, o no se anota nada. El correo se reintenta con esperas que
   crecen, hasta 20 horas: siempre menos de lo que el proveedor recuerda un
   correo repetido, porque un reintento posterior podría salir dos veces.
   Después se da por no enviado y se dice en los conteos. Cuando el proveedor
   vuelve no llega una avalancha: vale el punto 4, y sale a lo sumo un correo
   por persona, clase y negocio; los de entrevista, uno por cada entrevista que
   siga en pie. Si hay correos que esperan hace más de dos horas sin salir, la
   vigía de Talento lo dice: avisa por GitHub y no por este correo
   (`aplicaciones/servidor/src/vigia.ts:3`). Hoy corre una vez al día, a las
   6:23 de Lima (`.github/workflows/padron-sunat.yml:51`), y no mira correos: el
   plan se lo suma. Así, una caída que empieza después puede tardar un día en
   saberse.

10. **Sin proveedor contratado no sale nada, y nada se junta.** Todo se puede
    construir y probar antes de contratar, con un correo falso. Mientras falte
    la llave, Talento no guarda avisos por enviar, y al ponerla no sale nada
    viejo. El entorno de prueba nunca le escribe a una persona real.

11. **Lo que se guarda y quién lo recibe.** El proveedor recibe la dirección, el
    asunto, el texto genérico y la dirección de la baja, que no dice de quién
    es. Entra a la lista de quién recibe datos y al inventario, con su país y
    cuántos días guarda, y el aviso de privacidad de Talento lo nombra: es una
    versión nueva, que escribe el abogado (RF-TAL-34). Las tres cosas van antes
    del primer correo. Lo que Talento anota de cada envío también vence (duda
    4). No se cuentan aperturas ni toques. Al olvidar a la persona no le sale
    nada más, y se vacía lo suyo: qué apagó, qué rebotó y qué se le envió. Lo
    que guarda el proveedor vence en sus días, y el aviso de privacidad lo dice.

12. **Restaurar una copia no escribe a nadie.** Al volver a una copia vieja, los
    correos que en ella estaban por salir se dan por no enviados, y nadie que
    apagó un aviso, se dio de baja o rebotó después de esa copia vuelve a
    recibirlo. Es la misma regla que R21 puso para lo olvidado y los accesos
    quitados (RF-TAL-16).

Ejemplo de un fin de semana, con lo recomendado en las dudas: la dueña de la
panadería publica su primer aviso el viernes a las 18:00, alguien del equipo
recibe un correo y lo aprueba esa tarde. El sábado a las 7:00 postula Rosa, que
marcó que quiere los avisos por correo, y a las 8:00 la dueña recibe el suyo.
Postulan nueve personas más ese día y no llega otro. La dueña entra, marca a
Rosa «Me interesa» y le propone una entrevista a las 21:30. Rosa recibe su
correo en unos minutos, entra y acepta, y la dueña se entera.

## Lo que cumple

- **RF-TAL-46 (nuevo):** los avisos por correo, con sus casos «Dado, cuando,
  entonces», en `../../RF-TAL.md`. Lo aprueba quien aprueba esta
  especificación. Entra a la ola 5, que sigue sin estimar.
- **RNF-PRI-03:** el proveedor entra a la lista de quién recibe datos, con su
  país, antes del primer correo.
- **RNF-PRI-06:** el inventario dice qué guarda Talento de cada correo y qué
  guarda el proveedor, cuánto tiempo y en qué país.

## Fuera de alcance

- **Volver a recordar** un caso o una postulación que sigue sin atender y ya se
  avisó. Solo algo nuevo manda otro correo.
- **Contratar el proveedor, preparar el dominio y poner la llave.** Lo hace FA.
- **El recordatorio** de una entrevista el día antes (duda 2).
- **«Me interesa» y el resultado** de la postulación por correo.
  `../../propuestas/talento-avisos.md` los prevé; FA no los pidió para esta
  ronda.
- **Un mensaje nuevo en la conversación,** el plan que vence, los avisos de
  trabajo nuevos y cualquier promoción.
- **El correo de R27** al primero que registró un RUC: pide otra regla, porque
  corre un plazo. Podrá usar lo que esta ronda construya.
- **Las notificaciones del celular** (ola 7), la campana y la página Novedades.
- **WhatsApp.**
- **Recibir correos.** Nadie lee lo que se responda.
- **La invitación a un integrante,** que hoy es un enlace que la dueña comparte
  (`../../../modulos/identidad.md`, «Integrantes»).
- **Escribir a otra dirección** que la de la cuenta.

## Terminado cuando

- Entra un caso a la cola y quien la revisa recibe un correo. Entran tres más
  antes de que alguien la abra y no recibe otro.
- Rosa postula y la integrante que revisa en ese local recibe un correo; la de
  otro local y quien solo publica, no. Postulan nueve más ese día y no llega
  otro.
- Una postulación de las 23:00 avisa a las 8:00 del huso del local, con un local
  en un huso distinto al del servidor.
- A Rosa, que pidió los correos, le proponen una entrevista a las 21:30 y el
  suyo sale en la vuelta siguiente de los trabajos. Si la cancelan antes de esa
  vuelta, no sale ninguno.
- Una prueba revisa todos los textos, con datos de personas y negocios
  puestos a propósito, y ninguno aparece en el asunto ni en el cuerpo. Ningún
  correo lleva enlaces, imágenes de fuera ni píxeles.
- El mismo pedido repetido, y dos trabajos a la vez, dejan un solo correo.
- Con el proveedor apagado, postular termina bien y no tarda más. Al volver,
  sale a lo sumo uno por persona, clase y negocio, y lo que ya no hace falta no
  sale.
- Un rebote definitivo apaga los correos a esa dirección y «Mi cuenta» lo dice.
  Un aviso del proveedor sin firma válida no cambia nada.
- La baja de un toque apaga sin entrar, y abrir el correo no apaga nada.
- Dos reportes de posible trata de noche, de dos avisos, mandan los dos su
  correo, aunque nadie haya abierto la cola.
- Rosa bloquea al negocio, o retira su postulación, con una entrevista aceptada:
  en los dos casos el negocio no recibe ningún correo.
- Tras restaurar una copia no sale ningún correo viejo, y quien se dio de baja
  después de la copia sigue de baja.
- Una persona olvidada con un correo por salir no lo recibe, y no queda nada
  suyo de esta ronda.
- Sin la llave del proveedor, Talento funciona igual y no se junta ningún aviso.
- La lista de quién recibe datos, el inventario y el aviso de privacidad nombran
  al proveedor.
- FA recibió en un buzón de verdad un correo de cada clase.

## Dudas

1. [NECESITA ACLARACIÓN: qué proveedor manda los correos. Lo decide y lo
   contrata FA; ninguna sesión contrata. Los hechos están en la tabla de abajo.
   **Recomendado: Resend.** Es el que ya eligió el sistema para sus invitaciones
   (`../../../funciones/2026-12-12-dar-acceso-por-invitacion/plan.md`, decisión
   5, DR, 12-dic-2026) y el que usa la comunidad: así Coddvisor hace un solo
   paquete de correo y no suma otra empresa que reciba datos. Reconoce un correo
   repetido durante 24 horas, que es lo que piden los puntos 8 y 9. Paga: guarda
   los datos en Estados Unidos, y con 1 000 negocios cuesta unos 20 USD al mes.
   **Cambia lo decidido el 30-nov-2026,** que nombraba a Amazon SES
   (`../../propuestas/talento.md`, «Lo que falta antes de construir», punto 16):
   con SES el mes cuesta menos y se puede enviar desde São Paulo, pero hay que
   evitar el repetido por nuestra cuenta, tener dos proveedores y pedir la
   salida del modo de prueba. La recomendación se vuelve a mirar si Talento pasa
   de 50 000 correos al mes: para el tercer año, `../../propuestas/talento.md`
   («La estructura de la plataforma») ya estimó entre 335 000 y 560 000.]
2. [NECESITA ACLARACIÓN: qué abarca «la entrevista». Recomendado: proponerla y
   cancelarla le avisan a la persona; aceptarla y cancelarla le avisan al
   negocio. El recordatorio del día anterior queda para después: es el que más
   ayudaría a que la gente llegue, pero suma un correo por entrevista y pide un
   trabajo que mire las fechas. Paga: si la persona retira su postulación o
   bloquea al negocio con una entrevista aceptada, al negocio no le llega nada y
   puede quedarse esperándola. Avisarle solo del retiro dejaría ver el bloqueo.
   Alternativa: el mismo correo en los dos casos, «Una entrevista ya no va», que
   le evita la espera y no dice por qué.]
3. [NECESITA ACLARACIÓN: si los avisos vienen prendidos. Recomendado: al equipo
   y al negocio, prendidos, con su forma de apagarlos: quien publica espera
   respuesta. **Para el negocio, eso cambia lo decidido el 30-nov-2026,** que
   dice «si la persona lo pide» para todos
   (`../../propuestas/talento-avisos.md`, «Cómo es cada canal»), y con Amazon
   SES choca con su pedido de salida del modo de prueba. La alternativa es una
   casilla sin marcar al registrar el negocio. A quien busca trabajo, apagados:
   se le pregunta con una casilla sin marcar al postular y en «Mi cuenta», que
   avisa que el remitente se ve en el celular, porque así está decidido y es un
   permiso aparte (`../../propuestas/talento-terminos-privacidad-y-libro.md`,
   «Qué debe llevar»). Paga: quien no marque la casilla sigue sin enterarse de
   su entrevista.]
4. [NECESITA ACLARACIÓN: los números de fábrica, todos datos que se cambian sin
   tocar el programa. Recomendado: 24 horas entre dos correos de la misma clase
   de tanda, de 8:00 a 20:00 para las postulaciones, 5 correos de entrevista
   cada 24 horas a quien busca trabajo y 3 de ellos como mucho de un mismo
   negocio (los que pide mover una cita: propone, cancela y propone otra), 20
   horas de reintentos, y 30 días para lo que Talento anota de cada envío. Paga:
   el cuarto cambio del mismo negocio en un día no llega; se ve al entrar.]
5. [NECESITA ACLARACIÓN: a quién del equipo le llega y a qué hora. Recomendado:
   a todos los que hoy pueden ver la cola, cada uno con su interruptor; entre
   las 8:00 y las 20:00 de Lima, salvo un reporte grave, que sale a cualquier
   hora. Grave es, de fábrica, el posible trata, cobrar a quien postula y pedir
   datos sensibles (gravedad 2 o más en la lista de motivos,
   `paquetes/base/migraciones/20261211090000_empleo_reportes.sql:62`). Paga: si
   todos apagan el suyo, nadie se entera. Alternativa: un solo buzón compartido,
   que no se apaga por persona y sigue recibiendo aunque alguien deje el
   equipo.]
6. [NECESITA ACLARACIÓN: la revisión legal, que
   `../../propuestas/talento-avisos.md` dejó pendiente: el consentimiento para
   el correo (Ley 29733), si un aviso de estado cae bajo la ley del correo no
   solicitado (Ley 28493, no verificada) y el envío a otro país. La responde el
   abogado. Recomendado: planear y construir sin esperarla, y no mandar un
   correo a nadie de fuera del equipo hasta tenerla.]
7. [NECESITA ACLARACIÓN: desde qué dirección salen. Recomendado: un subdominio
   solo para Talento, aparte del de la comunidad y del sistema, para que un
   problema de uno no frene a los otros. Pide que un administrador agregue sus
   registros al dominio y confirme cómo está hoy la regla DMARC de
   `coddvisor.com`; el nombre se elige en el plan.]

### Los proveedores, leídos el 22-dic-2026

Solo hechos de sus páginas oficiales. «No lo dice» es que no está en las páginas
leídas; se confirma antes de contratar.

| | Resend | Amazon SES | Cloudflare Email Service |
|---|---|---|---|
| Gratis | 3 000 correos al mes, con un tope de 100 al día | No publica una cantidad propia: una cuenta nueva de AWS recibe hasta 200 USD de crédito, que vence a los 12 meses | 3 000 al mes incluidos, dentro del plan pagado Workers Paid. En el plan gratis solo se escribe a direcciones confirmadas a mano |
| Precio | 20 USD al mes por 50 000; 35 USD por 100 000; 0,90 USD por cada 1 000 de más en esos planes | 0,16 USD por cada 1 000 en el plan Essentials, con el que empiezan las cuentas nuevas; 0,10 USD si se cambia a pago por uso | 5 USD al mes de Workers Paid y 0,35 USD por cada 1 000 después de los 3 000 |
| Dónde guarda los datos | Estados Unidos, aunque se envíe desde São Paulo | Se elige la región. Hay una en São Paulo, y AWS dice que no mueve el contenido fuera de la región elegida salvo para dar el servicio o por ley | No lo dice |
| Cuánto los guarda | 30 días | No lo dice | Cerca de 7 días la vista previa del correo, si está prendida, y 31 días las cifras y los eventos, que llevan el destinatario y el asunto |
| Reconoce un correo repetido | Sí, durante 24 horas, con una llave | No lo dice | No lo dice |
| Límites al empezar | 100 al día en el plan gratis | 200 al día y solo a direcciones confirmadas, hasta que AWS apruebe la salida del modo de prueba. El pedido declara que solo se escribe a quien lo pidió | Un tope diario que sube con el uso; no publica la cifra |
| Estado | No lo marca como prueba | No lo marca como prueba | Beta |
| Ya recibe datos de Coddvisor | Sí, de la comunidad; el sistema lo tiene en su plan, sin construir | No | Sí, publica la web de Talento |

Fuentes: Resend,
[precios](https://resend.com/pricing),
[regiones](https://resend.com/docs/dashboard/domains/regions) y
[llaves para no repetir](https://resend.com/docs/dashboard/emails/idempotency-keys);
Amazon SES,
[precios](https://aws.amazon.com/ses/pricing/),
[planes](https://docs.aws.amazon.com/ses/latest/dg/pricing-plans.html),
[regiones](https://docs.aws.amazon.com/general/latest/gr/ses.html),
[modo de prueba](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html)
y [datos por región](https://aws.amazon.com/compliance/data-privacy-faq/);
Cloudflare,
[precios del correo](https://developers.cloudflare.com/email-service/platform/pricing/),
[precio de Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/),
[límites](https://developers.cloudflare.com/email-service/platform/limits/),
[estado](https://developers.cloudflare.com/email-service/),
[cifras](https://developers.cloudflare.com/email-service/observability/metrics-analytics/) y
[vista previa](https://developers.cloudflare.com/email-service/observability/logs/).

**Cuánto costaría con 1 000 negocios** [HIPÓTESIS: el uso es supuesto y se mide
con las primeras tandas]:

| Supuesto, al mes | Uso normal | Techo |
|---|---|---|
| Postulaciones: 1 000 negocios, 1,5 integrantes que revisan, 8 días con novedades (techo, los 30) | 12 000 | 45 000 |
| Entrevistas: 4 propuestas por negocio (techo, 8), con 2,5 correos cada una | 10 000 | 20 000 |
| Equipo: 3 personas, hasta 2 al día | menos de 200 | menos de 200 |
| **Correos, redondeado** | **22 000** (unos 730 al día) | **65 000** (unos 2 200 al día) |
| Resend | 20 USD | 33,50 USD |
| Amazon SES, plan Essentials | 3,50 USD | 10,40 USD |
| Cloudflare, con los 5 USD de su plan | 11,65 USD | 26,70 USD |

Los precios no incluyen impuestos. Si Talento usa su propio equipo en Resend,
como planea el sistema para el suyo, tiene su propio plan y su propio cupo; se
confirma antes de contratar. Con pocos negocios, el plan gratis de Resend
alcanza hasta 100 correos al día. Los dos usos quedan bajo los 5 000 correos al
día con que Gmail empieza a tratar a un dominio como remitente masivo
([sus reglas](https://support.google.com/a/answer/81126?hl=es)). Ahí suma todo
lo que manda `coddvisor.com` con sus subdominios (`../../propuestas/talento.md`,
«La estructura de la plataforma»). Pasado ese número, Gmail pide además un
enlace de baja a la vista en el texto de los correos de suscripción, que choca
con «sin enlaces»: se revisa antes de llegar.

### Antes de planear

No frena la aprobación, pero el plan tiene que resolverlo:

- El plan «Dar acceso por invitación» ya diseñó un paquete de correo, una
  bandeja de lo que falta enviar y la puerta de los rebotes, y nada de eso está
  construido. Su decisión 5 dice que se rompe «si un segundo módulo manda
  correos», y que entonces la bandeja pasa a un módulo propio. Esta ronda es ese
  segundo módulo: el subagente `arquitecto` decide quién construye qué, para que
  no nazcan dos.
- El trabajo que falla tres veces se abandona y la aplicación no puede encolar
  («Lo que hay hoy»): los correos por salir se anotan en una tabla, con lo que
  pasó, y el trabajo los recoge. La cola de trabajos sola no alcanza.
- El proveedor también guarda su lista de direcciones que rebotaron, y no les
  escribe aunque Talento quiera
  ([la de Resend](https://resend.com/docs/dashboard/emails/email-suppressions)
  vale para todo el equipo de esa cuenta). El botón para volver a intentar tiene
  que quitarla también ahí, con un límite de veces.
- R8 y RF-TAL-35 (pausar un negocio) están sin terminar. La que se construya
  después respeta el punto 4.
- R30 está en construcción. La cuenta de «esperan su respuesta» es una sola
  (R30, «Aclaraciones»), y el correo usa esa misma.

## Aclaraciones
