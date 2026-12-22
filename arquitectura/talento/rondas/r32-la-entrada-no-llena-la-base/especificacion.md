# R32 La entrada no llena la base

Autor: FA
Fecha: 2026-12-22
Cumple: RF-TAL-01

> Aprobó: pendiente. Esta especificación y el cambio de RF-TAL-01 se
> escribieron el 22-dic-2026 y no tienen todavía las iniciales de quien
> aprueba. Las «Dudas» de abajo esperan su respuesta. Cuando la tengan, la
> sesión que las reciba las pasa a «Aclaraciones», escribe la línea «Aprobó:
> XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Para qué

Cada vez que alguien toca «Entrar con Google» en Talento, la base guarda una
verificación de entrada: lo que hace falta para terminar de entrar cuando la
persona vuelve de Google. Vence a los 10 minutos y se usa una sola vez
(`../../../modulos/identidad.md`). Pero nunca se borra: usada, queda
`eliminado`; abandonada, queda `activo` para siempre, aunque ya no sirva. Así
lo pide hoy «nada se borra» (BD-18), y la tabla lo hace cumplir con un
candado. Cuándo dejan de guardarse quedó pendiente para la apertura
(`identidad.md`, «Lo que se decidió al construir R1»): esta ronda lo responde.

Eso es un problema antes de abrir Talento:

- **Crece con cada intento, termine o no.** Una persona que abre la entrada y
  se arrepiente deja una fila. Con Talento abierto, el uso normal ya suma
  filas que no explican nada ni sirven para nada.
- **Nada acota cuántas veces se empieza a entrar**, más allá del freno general
  de Talento. Con intentos a propósito, la base podría llenarse y dejar a
  Talento sin servicio.
- **Otra ruta de la entrada, que ninguna pantalla usa, también guarda una**, y
  con el correo de la persona.

Lo encontró la revisión de seguridad del 22-dic-2026. Con esta ronda, lo que
deja la entrada no dura más que la entrada, empezar a entrar tiene su propio
freno por conexión y la ruta que nadie usa deja de existir.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | Ante todo, un requisito de seguridad: que nadie de afuera deje a Talento sin servicio. Suma a la 3, la confianza |
| 2. Cuánto gana | No aplica: es Talento, no el sistema de gestión |
| 3. Costo en Básico | Casi nada: sin guardar lo de la entrada, nada; si se borra, un borrado cada pocos minutos de filas que ya vencieron. Si la regla del borde pide otro plan de Cloudflare, ese es su costo, y no se contrata sin un administrador [HIPÓTESIS: sin medir en el servidor real] |
| 4. Sin que nadie explique | Quien entra no nota nada. Si un freno lo corta, la pantalla de entrar le dice cuánto esperar |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Cuántas veces corta el freno y, si se borra, cuántas filas borra cada vuelta, como conteos. Nunca la IP ni a la persona |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: el tope del freno, su ventana y el plazo del borrado son datos con nombre, en la configuración |
| 11. Bonito y rápido | No cambia pantallas, salvo el aviso de «demasiados intentos» en la de entrar, que ya existe |
| 12. Asusta o promete | No |
| 13. Trae o retiene | No aplica, dicho: cuida que Talento siga en pie, no trae ni retiene por sí sola |

## Quién lo usa

- La persona que entra a Talento con Google: no nota ningún cambio.
- Quien intenta muchas veces seguidas desde la misma conexión: lee que espere.
- El equipo de Coddvisor, que necesita que Talento siga en pie y que la base
  no guarde lo que ya no sirve.
- Quien administra Cloudflare, que decide la regla del punto 5.

## Lo que hace

1. **Lo que deja la entrada no dura más que la entrada.** Empezar a entrar no
   deja en la base nada que siga ahí después de que la entrada vence o se usa.
   Hay dos maneras, y la elige quien aprueba (primera duda):
   - **No guardarlo en la base** (recomendada). Lo que hace falta para
     terminar de entrar viaja cifrado en una cookie del navegador que dura lo
     que la entrada, como ya lo permite la librería de cuentas. Empezar a
     entrar no escribe ninguna fila, sea una persona o muchos intentos a la
     vez, y «nada se borra» no cambia.
   - **Borrarlo poco después** (lo que se pidió al encargar esta ronda). La
     verificación vencida o ya usada se borra de verdad, sola, al rato de
     vencer o de usarse; una vigente no se toca. Es una excepción nueva a
     «nada se borra» (punto 2).
2. **Si se elige borrar, la excepción va a la vista y con su porqué.** Hoy
   «nada se borra» deja borrar solo la fila que es entera el dato de una
   persona y no explica ningún número: las huellas vencidas de los cupos y de
   los permisos de alta. Una verificación no es el dato de una persona: es un
   pase de un solo uso que, vencido, no explica ningún número. Borrarla amplía
   el criterio, no lo repite. Por eso cambian juntos, en la solicitud que trae
   el código, y los aprueba un administrador: el principio 5
   (`../../../bases/01-principios.md`), el punto 5 de la constitución, la
   regla 4 del `CLAUDE.md` de la raíz, BD-18, lo que la revisión de la base
   deja borrar y el comentario de la tabla. La aplicación sigue sin poder
   borrar nada en ella, y nadie puede vaciarla entera.
3. **Empezar a entrar tiene su propio freno.** Desde una misma conexión (la
   IP; una IPv6 cuenta por su red /64, como el freno general) se puede
   empezar a entrar hasta un tope por minuto (segunda duda). La vez que pasa
   del tope, la persona lee «demasiados intentos» y cuánto esperar, y la base
   no guarda nada. Otra conexión entra como siempre. El freno no guarda la IP
   en la base. El tope se elige para que una persona que se equivoca y vuelve
   a intentar unas pocas veces no lo encuentre, aun detrás de la IP que
   comparte una operadora de celular [HIPÓTESIS: sin medir cuántas personas
   comparten una IP de operadora].
4. **Unir otra cuenta de Google no existe.** Ninguna pantalla la usa y unir
   cuentas por correo ya está apagado (RF-TAL-01). Pedirla responde que no
   existe y no guarda nada. Puede ir antes que el resto de la ronda, como
   arreglo, con su prueba.
5. **Una regla en el borde, que pone un administrador.** Se propone a quien
   administra Cloudflare una regla de la zona de Talento para empezar a
   entrar: lo que pase de un número de pedidos por minuto desde una misma IP
   se corta por un rato, antes de llegar al Worker. Es una capa más: Talento
   no depende de ella. Si corta, la persona lee lo mismo que con el freno del
   punto 3, nunca «algo falló». La pone y la ajusta un administrador en
   Cloudflare, no el código; su número, cuánto dura el corte y qué anota
   Cloudflare de cada pedido que corta salen de la cuarta duda.

Ejemplo: una postulante toca «Entrar con Google» y se arrepiente. Al rato, la
base no tiene nada de ese intento. Otro día, alguien empieza a entrar muchas
veces seguidas desde su conexión: pasado el tope, la pantalla le dice que
espere, y la base no guarda nada de esos intentos.

## Lo que cumple

- **RF-TAL-01** (cambia): lo que deja empezar a entrar no dura más que la
  entrada; empezar a entrar tiene su propio tope por conexión, y una IPv6
  cuenta por su red /64; unir otra cuenta de Google no existe. Sus casos
  nuevos están en `../../RF-TAL.md`.
- Si se elige borrar, cambian además las reglas del punto 2, en la solicitud
  que trae el código. No van en «Cumple» porque dependen de la primera duda.

## Fuera de alcance

- Pedirle a la persona que pruebe que no es un robot: le suma un paso a todos
  por lo que hace uno.
- Frenar la vuelta de Google o salir de la cuenta: no guardan nada que crezca.
- Cambiar el freno general de Talento.
- La entrada de la app del teléfono (R16, en pausa): también guarda en esa
  tabla. Al retomarse, sigue lo que decida esta ronda.
- El freno y la regla del borde del sistema de gestión. Lo que cambie en el
  código de identidad (puntos 1 y 4) le llega igual, porque su entrada usa el
  mismo, y lo cubre su prueba (RF-NEG-01).
- Avisar en el momento cuando la tabla crece. La vigía de cada día ya avisa si
  la base pasa de su tope.
- Lo demás que encontró esa revisión va en su propia solicitud.

## Terminado cuando

- Una prueba empieza a entrar y no termina, y otra entra entera: pasado el
  vencimiento (y, si se borra, su plazo), la base no tiene nada de ninguna de
  las dos. Quien vuelve de Google a tiempo termina de entrar, y una entrada
  usada o vencida no abre la sesión, como hoy.
- Una prueba que empieza a entrar más veces que el tope desde una conexión
  recibe «demasiados intentos» con cuánto esperar, y la base no guarda nada;
  desde otra conexión, entra. Dos direcciones IPv6 de la misma red /64
  comparten el tope.
- Con la sesión abierta, unir otra cuenta de Google responde que no existe y
  la base no guarda nada.
- Si corta el borde, la pantalla de entrar dice lo mismo que con el freno.
- Ni el freno ni el borrado guardan o anotan la IP ni datos de la persona.
- Si se elige borrar: cada vuelta anota cuántas filas borró; la vigía avisa si
  quedan verificaciones vencidas hace más que el plazo; nunca se borra una
  vigente; la aplicación sigue sin poder borrar en esa tabla; vaciarla entera
  sigue rechazado; ninguna otra tabla cambia, y las reglas del punto 2 dicen
  la excepción.
- La solicitud del código trae la regla de Cloudflare propuesta, con su
  número, para que un administrador la ponga.

## Dudas

1. [NECESITA ACLARACIÓN: no guardar lo de la entrada en la base, o borrarlo
   poco después. Recomendado: no guardarlo. Gana: empezar a entrar no escribe
   ninguna fila, aunque los intentos lleguen de muchas conexiones a la vez; lo
   que hoy se guarda en claro deja de estar en la base; «nada se borra» no
   cambia, y no hace falta nada que corra solo ni que alguien vigile. Paga: el
   único uso lo asegura Google, que no acepta dos veces el mismo código, y no
   una marca en la base; y si cambia el secreto del servidor, quien estaba a
   mitad de entrar vuelve a empezar. Borrar es lo que se pidió al encargar esta
   ronda: deja la entrada como hoy, pero amplía la excepción de «nada se
   borra», necesita un borrado que corra solo, y la tabla igual se llena por un
   rato si los intentos llegan de muchas conexiones.]
2. [NECESITA ACLARACIÓN: el tope del freno de empezar a entrar, por conexión.
   Recomendado: 30 por minuto, la mitad del de la búsqueda de la comunidad, que
   se eligió pensando en la IP compartida de una operadora de celular; y por
   minuto, como ya dice el texto de «demasiados intentos».]
3. [NECESITA ACLARACIÓN: qué pasa con lo que ya se juntó desde que Talento se
   publicó. Recomendado: contar primero cuántas filas hay en la base real. Si
   son pocas, quedan; si no, se borran una vez, por tandas, con la excepción
   del punto 2, solo para eso. Si se elige borrar, se borran igual. Y si se
   elige borrar, cuántos minutos después de vencer o de usarse: recomendado,
   15.]
4. [NECESITA ACLARACIÓN: si la regla de Cloudflare del punto 5 entra en el plan
   de la cuenta; con qué número, cuánto dura el corte y qué anota Cloudflare de
   cada pedido que corta (la IP, y por cuánto tiempo). Lo confirma quien la
   administra; si cuesta, no se contrata sin un administrador, y lo que anote
   entra en la lista de quién recibe datos (RNF-PRI-03).]
5. [NECESITA ACLARACIÓN: si R32 entra en «La lista para abrir»
   (`../../propuestas/talento.md`). Recomendado: sí, porque es lo que impide
   llenar la base desde afuera.]

## Aclaraciones
