# R30 Enterarse a tiempo

Autor: FA
Fecha: 2026-12-20
Cumple: RF-TAL-39, RF-TAL-09, RF-TAL-08, RF-TAL-01, EX-19

> Aprobó: pendiente. Esta especificación y los cambios de RF-TAL-39, RF-TAL-09,
> RF-TAL-08 y RF-TAL-01 se escribieron el 20-dic-2026 y no tienen todavía las
> iniciales de quien aprueba. Las «Dudas» de abajo esperan su respuesta.
> Cuando la tengan, la sesión que las reciba las pasa a «Aclaraciones»,
> escribe la línea «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este
> párrafo.

## Para qué

Talento une a dos personas que no se conocen. Si una no se entera de lo que
hizo la otra, la unión se corta en silencio, y cada una cree que la otra no
respondió. Hoy pasa en tres lugares del recorrido central:

1. **El negocio no sabe que le postularon ni que le escribieron.** Mis avisos
   dice el puesto, la fecha y el estado, sin ninguna cifra. Para saber si
   alguien postuló tiene que abrir aviso por aviso; para saber si una persona
   respondió en la conversación, postulación por postulación.
   Ejemplo: la dueña de una panadería publica tres avisos. Entra el lunes y no
   ve nada que diga «tiene algo por responder». Rosa postuló el sábado y
   espera. La dueña cree que nadie postuló y Rosa cree que no la quisieron.
2. **La persona no ve su invitación a entrevista.** En Mis postulaciones, la
   fila dice solo «Le interesa al negocio». La entrevista propuesta para
   mañana a las 9:00 está dentro de la postulación. Si Rosa no la abre, no
   acepta, no se presenta y cree que no la llamaron.
3. **Postular sin cuenta pierde el aviso.** Luis abre un aviso que le pasaron
   por WhatsApp y toca «Postular». Va a la entrada, que no menciona el aviso,
   entra con Google y cae en Su cuenta, donde el botón principal es
   «Registrar mi negocio». No hay camino de vuelta al aviso.

Lo mínimo que cierra los tres huecos: dos números por aviso para el negocio,
la invitación y el último mensaje en la lista de la persona, y volver al
aviso después de entrar. Nada de esto guarda datos nuevos de una persona.

R12 dejó fuera, a sabiendas, las cifras de Mis avisos y volver al aviso
después de entrar, como rondas propias
(`../r12-la-web-con-el-diseno-aprobado/especificacion.md`, «Fuera de
alcance»; `../../propuestas/talento.md`, la lista de lo que queda fuera de
R12). Esta ronda toma esas dos y suma la invitación en la lista.

Las preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: nadie queda esperando sin saber por qué |
| 2. Cuánto gana | No aplica: Talento no lleva cuentas |
| 3. Costo en Básico | Casi nada: dos cuentas por aviso al abrir Mis avisos, sin guardar nada nuevo |
| 4. Sin que nadie explique | Sí: un número junto al aviso y una línea en la fila de la postulación |
| 5. Qué enseña | Que hay alguien esperando, en el momento en que puede responder |
| 6. Anotar más o menos | Igual: no hay nada que anotar ni premio por responder |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada. Cada integrante ve solo los números de los locales donde revisa postulantes, y nunca más de lo que ya le muestra la lista |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno |
| 11. Bonito y rápido | Llega con la misma respuesta de hoy de Mis avisos y de Mis postulaciones, sin un pedido más |
| 12. Asusta o promete | No promete un aviso fuera de Talento que todavía no existe |
| 13. Trae o retiene | Retiene: un negocio que recibe respuestas vuelve a publicar, y una persona que llega a su entrevista vuelve a buscar |

## Quién lo usa

- **El negocio,** en Mis avisos: la dueña, y los integrantes que revisan
  postulantes en un local (RF-TAL-18).
- **Quien busca trabajo,** en Mis postulaciones y al postular desde un aviso
  sin haber entrado.

## Lo que hace

1. **Cada aviso dice qué espera al negocio.** En Mis avisos, junto a cada
   aviso: «3 esperan su respuesta» y «1 le escribió», o nada si los dos son
   cero. El primero cuenta las postulaciones sin ninguna respuesta del
   negocio. El segundo, las conversaciones abiertas cuyo último mensaje es de
   la persona. Al tocar el número va a la lista de quienes postulan a ese
   aviso, la misma de hoy. Contar no gasta lecturas del día ni anota vistas, y
   no dice nada de ninguna persona.
   Los números cuentan las mismas postulaciones que muestra esa lista, ni una
   más ni una menos: si la lista no muestra a alguien, el número tampoco lo
   cuenta. Así el número nunca deja saber algo que la lista no diga.
   Los ve solo quien puede responder: el integrante que revisa postulantes en
   el local del aviso. Quien solo publica ve el aviso como hoy, sin números
   (ver «Dudas», 5). Si el aviso ya tiene una nota (en revisión, pausado o
   rechazado), los números van después de ella.
2. **Los números bajan al responder.** Cuando el negocio responde una
   postulación, o escribe en la conversación, ese aviso cuenta una menos la
   próxima vez que se abre Mis avisos. Lo que sale de la lista (lo retirado,
   lo olvidado) deja de contar al mismo tiempo.
3. **La fila de la postulación dice lo que pide hacer.** En Mis postulaciones,
   cada fila dice una sola línea, la primera que le toque, en este orden:
   1. con una entrevista propuesta cuya hora no pasó: «Le proponen una
      entrevista el jueves 9 a las 9:00. Respóndala», con la pastilla de algo
      por hacer;
   2. si el último mensaje de la conversación es del negocio: «El negocio le
      escribió»;
   3. con una entrevista aceptada cuya hora no pasó: «Entrevista el jueves 9
      a las 9:00».
   La aceptada va al final porque la persona ya la conoce: la aceptó ella. Lo
   que todavía no sabe es lo nuevo.
   El día y la hora van en el huso del local, como en la postulación abierta
   (EX-19). No se marca una entrevista cancelada, una aceptada que ya pasó ni
   una propuesta cuya hora ya pasó: esa ya no se puede aceptar, y pedirle que
   la responda sería pedirle algo imposible. Una conversación silenciada no
   marca sus mensajes, y tampoco la de un negocio que la persona bloqueó:
   bloquear cierra la conversación para los dos. La entrevista se marca
   aunque la conversación esté silenciada, porque pide una respuesta con
   fecha.
4. **Postular sin cuenta vuelve al aviso.** Al tocar «Postular» sin haber
   entrado, la entrada dice «Para postular a Ayudante de panadería, entre con
   su cuenta de Google». Después de entrar, la persona vuelve a ese aviso y
   sigue el mismo paso: si su perfil está completo, se abre la hoja de
   postular; si no, va a su perfil, que ya la devuelve al aviso al
   completarlo, y ahora también con la hoja abierta. Si la sesión se le
   venció al enviar, pasa lo mismo. Si ya había postulado a ese aviso, la
   ficha lo dice y no abre la hoja. Si el aviso ya no recibe postulaciones,
   la ficha lo dice, como hoy. Abrir la hoja nunca envía nada: la persona
   sigue eligiendo la opción y aceptando.
5. **El regreso es siempre a un aviso.** La entrada solo acepta el número de
   un aviso y arma con él la ficha a la que vuelve. Si recibe otra cosa (una
   dirección, un texto), al terminar va a Su cuenta, como hoy. Si el número
   no es de un aviso a la vista, la entrada dice su texto de siempre. Si
   Google falla, la entrada sigue diciendo a qué puesto iba a postular y el
   mismo botón deja reintentar.

## Lo que cumple

- **RF-TAL-39 (nuevo):** los dos números por aviso, sin leer ni gastar
  lecturas, solo de los locales donde revisa postulantes, y siempre iguales
  a lo que muestra la lista.
- **RF-TAL-09 (cambiado):** la lista marca la entrevista y el último mensaje
  del negocio.
- **RF-TAL-08 (cambiado):** quien postula sin sesión vuelve al mismo aviso.
- **RF-TAL-01:** el regreso de la entrada sigue yendo solo al origen de
  Talento.
- **EX-19:** el día y la hora se dicen como en el resto de Talento.

Los cambios a RF-TAL-08 y RF-TAL-09 y el nuevo RF-TAL-39 están escritos en
`../../RF-TAL.md`, en su propio commit, a aprobar por la fundadora.

## Fuera de alcance

- **Avisar por fuera de Talento** (correo). Está decidido en
  `../../propuestas/talento-avisos.md`, pero pide contratar un proveedor de
  correo, el consentimiento de la Ley 29733 y la revisión de la ley del
  correo no solicitado. Es la siguiente ronda (ver «Dudas», 1). Por WhatsApp,
  no: esa propuesta lo descartó.
- **La campana y la página Novedades** de la maqueta. Son su propia ronda.
- **Ordenar Mis avisos o Mis postulaciones** por lo pendiente, y las
  pestañas por etapa de Postulantes.
- **El inicio del negocio con «Por resolver».**
- **Marcar un mensaje como leído.** Esta ronda mira solo quién escribió el
  último mensaje (ver «Dudas», 3).
- **Tres hallazgos de la misma revisión que no son de enterarse:** el
  celular que queda como estaba al postular cuando la persona lo cambia
  después, la forma del celular según el país y retirar para corregir un
  aviso en revisión. Cada uno es su propia ronda.
- **La app del teléfono.**

## Terminado cuando

- La dueña abre Mis avisos y ve, junto a un aviso con tres postulaciones sin
  respuesta, «3 esperan su respuesta», sin que baje su cupo de lecturas.
- Responde una y, al volver, dice 2.
- Una persona escribe en la conversación y el aviso dice «1 le escribió»;
  el negocio responde y deja de decirlo.
- Un integrante de un local no ve los números de los avisos de otro local, y
  uno que solo publica no ve números.
- El número de un aviso es siempre igual a lo que muestra su lista de
  quienes postulan.
- Rosa abre Mis postulaciones y, sin abrir la fila, lee que le proponen una
  entrevista, con su día y su hora. Si la hora ya pasó, la fila no le pide
  responderla.
- Luis toca «Postular» sin cuenta, entra con Google y vuelve al mismo aviso,
  con la hoja de postular abierta.
- Una entrada que recibe otra cosa que el número de un aviso termina en Su
  cuenta.
- Las pruebas de punta a punta que nombran RF-TAL-39, RF-TAL-09 y RF-TAL-08
  lo comprueban en la web real.

## Dudas

Cada una tiene una respuesta por defecto, la recomendada, con la que se
planeó. La fundadora la confirma o la cambia antes de aprobar.

1. **¿El correo entra en esta ronda o en la siguiente?**
   - **En la siguiente (recomendada).** Ganas: lo de esta ronda no cuesta nada,
     no espera a contratar un proveedor y se puede unir esta semana. Pagas: el
     negocio que no vuelve a entrar sigue sin enterarse hasta que llegue el
     correo.
   - En esta. Ganas: el hueco se cierra entero. Pagas: espera a que un
     administrador contrate el proveedor y a la revisión legal del
     consentimiento; mientras tanto, nada de lo de adentro se une.
2. **¿Qué cuenta «esperan su respuesta»?**
   - **Toda postulación sin respuesta, también la que pasó sus 10 días
     (recomendada).** Ganas: la persona sigue esperando aunque ya no le ocupe
     cupo, y el negocio todavía puede responderle. Pagas: un aviso viejo puede
     mostrar un número alto que ya no apura.
   - Solo las de los primeros 10 días. Ganas: el número dice lo urgente.
     Pagas: quien esperó más de 10 días desaparece del número, y nadie le
     responde.
3. **¿Los mensajes se marcan por quién escribió el último, o por leído?**
   - **Por quién escribió el último (recomendada).** Ganas: no guarda nada
     nuevo, ni dice qué integrante leyó qué. Pagas: si el último mensaje es un
     «gracias» que no pide respuesta, la marca queda hasta que el otro lado
     escriba.
   - Por leído. Ganas: la marca se va al abrir. Pagas: una tabla nueva, una
     escritura cada vez que alguien abre una conversación, y decidir si leer
     un integrante lo marca leído para todo el negocio.
4. **¿Los números de R8 y los de esta ronda son una sola cuenta?** R8 planea
   (T36, sin construir) cuántas personas siguen esperando cuando el negocio
   cierra un aviso.
   - **Una sola función que da los números de las dos rondas
     (recomendada).** Ganas: un solo lugar decide qué es «esperar», y las
     dos pantallas no se contradicen. Pagas: la que se construya primero hace
     la función, y el plan de R8 cambia en su propia solicitud para usarla.
   - Dos cuentas separadas. Ganas: ninguna ronda espera a la otra. Pagas: dos
     definiciones de «esperar» que se pueden separar con el tiempo.
5. **¿Quién ve los números de un aviso?**
   - **Solo quien revisa postulantes en el local del aviso (recomendada).**
     Ganas: el número le llega a quien puede responder, y tocarlo siempre
     abre una lista que esa persona puede ver. Pagas: el integrante que solo
     publica no sabe cuántos postularon a su aviso; tiene que preguntarle a
     quien revisa.
   - También quien solo publica. Ganas: quien escribió el aviso ve si
     funciona. Pagas: ve «3 esperan su respuesta» y no puede abrir la lista
     ni responder, y se entera de cuántas personas postularon sin tener el
     permiso de revisarlas.

## Aclaraciones

Ninguna todavía.
