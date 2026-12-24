# R32 La entrada no llena la base

Autor: FA
Fecha: 2026-12-22
Cumple: RF-TAL-01
Aprobó: FA, 2026-12-22

## Para qué

Cada vez que alguien toca «Entrar con Google» en Talento, la base guarda una
verificación de entrada: lo que hace falta para terminar de entrar cuando la
persona vuelve de Google. Vence a los 10 minutos y se usa una sola vez
(`../../../modulos/identidad.md`). Pero nunca se borra: usada, queda
`eliminado`; abandonada, sigue `activo` hasta que alguien más vuelve de Google
y la librería aparta las vencidas, que también quedan `eliminado`. Así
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
- **Otra ruta de la entrada, que ninguna pantalla usaba, también guardaba
  una**, y con el correo de la persona. Ya no existe: se cerró el mismo
  22-dic-2026 (punto 4).

Lo encontró la revisión de seguridad del 22-dic-2026. Con esta ronda, empezar a
entrar no deja nada en la base, tiene su propio freno por conexión y la ruta
que nadie usa deja de existir. Es un requisito para abrir Talento al público.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | Ante todo, un requisito de seguridad: que nadie de afuera deje a Talento sin servicio. Suma a la 3, la confianza |
| 2. Cuánto gana | No aplica: es Talento, no el sistema de gestión |
| 3. Costo en Básico | Nada: lo de la entrada deja de guardarse. Si la regla del borde pide otro plan de Cloudflare, ese es su costo, y no se contrata sin un administrador |
| 4. Sin que nadie explique | Quien entra no nota nada. Si un freno lo corta, la pantalla de entrar le dice cuánto esperar |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Cuántas veces corta el freno, como conteo. Nunca la IP ni a la persona |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: el tope del freno y su ventana son datos con nombre, en la configuración |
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

1. **Empezar a entrar no escribe en la base.** Lo que hace falta para terminar
   de entrar viaja cifrado en una cookie del navegador que dura lo que la
   entrada, 10 minutos, como ya lo permite la librería de cuentas. Ninguna
   fila, sea una persona o muchos intentos a la vez. Quien vuelve de Google a
   tiempo termina de entrar, como hoy.
2. **«Nada se borra» no cambia.** Como no se guarda nada, no hace falta borrar
   nada ni ampliar la excepción de BD-18. Lo que ya se juntó hasta hoy se
   decide aparte (primera duda).
3. **Empezar a entrar tiene su propio freno.** Desde una misma conexión (la
   IP; una IPv6 cuenta por su red /64, como el freno general) se puede
   empezar a entrar hasta 30 veces por minuto. La vez que pasa
   del tope, la persona lee «demasiados intentos» y cuánto esperar, y la base
   no guarda nada. Otra conexión entra como siempre. El freno no guarda la IP
   en la base. El tope se elige para que una persona que se equivoca y vuelve
   a intentar unas pocas veces no lo encuentre, aun detrás de la IP que
   comparte una operadora de celular [HIPÓTESIS: sin medir cuántas personas
   comparten una IP de operadora].
4. **Unir otra cuenta de Google no existe.** Ninguna pantalla la usa y unir
   cuentas por correo ya está apagado (RF-TAL-01). Pedirla responde que no
   existe y no guarda nada. Ya está en `main`: entró antes que el resto de la
   ronda, como arreglo con su prueba (solicitud 647).
5. **Una regla en el borde, que pone un administrador.** Se propone a quien
   administra Cloudflare una regla de la zona de Talento para empezar a
   entrar: lo que pase de un número de pedidos por minuto desde una misma IP
   se corta por un rato, antes de llegar al Worker. Es una capa más: Talento
   no depende de ella. Si corta, la persona lee lo mismo que con el freno del
   punto 3, nunca «algo falló». La pone y la ajusta un administrador en
   Cloudflare, no el código; su número, cuánto dura el corte y qué anota
   Cloudflare de cada pedido que corta salen de la segunda duda.

Ejemplo: una postulante toca «Entrar con Google» y se arrepiente. La base
no tiene nada de ese intento. Otro día, alguien empieza a entrar muchas
veces seguidas desde su conexión: pasado el tope, la pantalla le dice que
espere, y la base no guarda nada de esos intentos.

## Lo que cumple

- **RF-TAL-01** (cambia): empezar a entrar no escribe en la base; tiene su
  propio tope por conexión, y una IPv6 cuenta por su red /64; unir otra cuenta
  de Google no existe. Sus casos nuevos están en `../../RF-TAL.md`.

## Fuera de alcance

- Pedirle a la persona que pruebe que no es un robot: le suma un paso a todos
  por lo que hace uno.
- Frenar la vuelta de Google o salir de la cuenta: no guardan nada que crezca.
- Cambiar el freno general de Talento.
- La entrada de la app del teléfono (R16): también guarda en esa tabla. Al
  retomarse, sigue lo que decida esta ronda. (Cambio del 23-dic-2026: decía
  «en pausa». R16 se retomó con el cambio de ese día, que deja de guardar al
  empezar a entrar: su decisión B.)
- El freno y la regla del borde del sistema de gestión. Lo que cambie en el
  código de identidad (puntos 1 y 4) le llega igual, porque su entrada usa el
  mismo, y lo cubre su prueba (RF-NEG-01).
- Quitar la tabla de las verificaciones: queda, sin que la entrada web la use.
- Avisar en el momento cuando la tabla crece. La vigía de cada día ya avisa si
  la base pasa de su tope.
- Lo demás que encontró esa revisión va en su propia solicitud.

## Terminado cuando

- Una prueba empieza a entrar y no termina, y otra entra entera: la base no
  tiene nada de lo que dejó empezar, en ninguna de las dos. Quien vuelve de
  Google a tiempo termina de entrar, y una entrada usada o vencida no abre la
  sesión, como hoy.
- Una prueba que empieza a entrar más veces que el tope desde una conexión
  recibe «demasiados intentos» con cuánto esperar, y la base no guarda nada;
  desde otra conexión, entra. Dos direcciones IPv6 de la misma red /64
  comparten el tope.
- Con la sesión abierta, unir otra cuenta de Google responde que no existe y
  la base no guarda nada.
- Si corta el borde, la pantalla de entrar dice lo mismo que con el freno.
- El freno no guarda ni anota la IP ni datos de la persona.
- La solicitud del código trae la regla de Cloudflare propuesta, con su
  número, para que un administrador la ponga.

## Dudas

Ninguna de las dos frena el plan: solo esperan las tareas que se nombran.

1. **Qué pasa con las filas que ya se juntaron** desde que Talento se publicó.
   Para FA. No se le mostró en detalle el 22-dic-2026: lo que sigue es una
   recomendación, no algo aprobado. Recomendado: contar primero cuántas hay en
   la base real. Si son pocas, quedan: ya no crecen y «nada se borra» no se
   toca. Se cuentan aparte las que llevan un correo (la ruta del punto 4 lo
   guardaba, y ninguna pantalla la usó): olvidar a una persona no llega a esta
   tabla, así que, si hay alguna, no se queda sin decidirlo. Si son muchas, se
   borran una sola vez, por tandas, y eso pide su propia excepción a BD-18, a la
   vista: vuelve a `/especificar` en modo cambio. Esperan T11 (contar) y T12
   (decidir y anotarlo).
2. **La regla de Cloudflare del punto 5.** Para quien administra Cloudflare: si
   entra en el plan que ya se tiene (no se contrata nada), con qué número,
   cuánto dura el corte y qué anota Cloudflare de cada pedido que corta (la IP,
   y por cuánto tiempo). Lo que anote entra en la lista de quién recibe datos
   (RNF-PRI-03). El plan trae un número propuesto. Espera T13. El freno del
   punto 3 no espera por ella.

## Aclaraciones

- ¿Se deja de guardar lo de la entrada en la base, o se borra poco después? No
  se guarda: empezar a entrar no escribe ninguna fila, aunque los intentos
  lleguen de muchas conexiones a la vez; lo que hoy se guarda en claro deja de
  estar en la base, y «nada se borra» no cambia. A cambio, que no se use dos
  veces lo asegura Google, que da cada código para una sola vez, y no una marca
  en la base; y si cambia el secreto del servidor, quien estaba a mitad de
  entrar vuelve a empezar. Se descartó borrarlo poco después, lo que se pidió al
  encargar la ronda: ampliaba la excepción de «nada se borra», pedía un borrado
  que corra solo, y la tabla igual se llenaba por un rato. FA, 2026-12-22.
- ¿Cuál es el tope del freno de empezar a entrar? 30 intentos por minuto por
  conexión: la mitad del de la búsqueda de la comunidad, que se eligió pensando
  en la IP que comparte una operadora de celular. FA, 2026-12-22.
- ¿Talento puede abrir al público sin esto? No: R32 entra en «La lista para
  abrir» (`../../propuestas/talento.md`), porque es lo que impide llenar la
  base desde afuera. FA, 2026-12-22.
