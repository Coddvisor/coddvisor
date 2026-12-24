# RF-NEG Negocio, personas y acceso

Al sistema se entra solo por invitación: el equipo de Coddvisor da el acceso, y
el negocio nace con su estructura completa, su empresa y su sede, cuando su
dueño crea su acceso. (Cambio del 11-dic-2026: antes, un negocio se registraba
solo.) Su caja nace cuando el negocio activa vender. Varios dueños pueden
mandar, pero solo el principal decide sobre los demás dueños. (Cambio del
6-dic-2026: la caja nace cuando el negocio activa vender. Una tienda lo activa
al registrarse en el sistema, y para ella nada cambia. Antes: todo negocio
nacía con caja.)

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-NEG-01 Entrar al sistema solo con invitación

Ola: 0

**La regla.** Al sistema nadie se registra solo. Quien quiere usar Coddvisor
escribe al equipo de Coddvisor, y el equipo le da acceso: una invitación a su
correo, con vigencia, que la base guarda como un alta permitida. Con ella, la
persona crea su acceso con la cuenta de Google de ese correo, y con él nace su
negocio. Si no usa Google, abre su negocio desde la invitación, escribiendo cómo se
llama ella, y cuando su tienda está lista elige una contraseña con un código a ese
correo (RF-NEG-02). De las dos formas queda como dueño principal. (Cambio del
22-dic-2026, a aprobar en su solicitud: antes, la contraseña se elegía al aceptar
la invitación. Vive solo en la base del sistema, y la invitación, en la otra.)
Si ya tiene un negocio en Coddvisor Talento, la invitación
le enciende el sistema a ese mismo negocio, cuando su situación tributaria está
disponible (RF-PLA-03). Quien ya usa el sistema abre otro negocio con otra
invitación y su cuenta de siempre. Si no usa Google, ese segundo negocio espera a la
copia de los negocios entre las dos bases, y mientras tanto escribe al equipo
(22-dic-2026). Quien entra sin invitación no crea nada: la pantalla le
dice cómo pedir acceso. (Cambio del 11-dic-2026, decisión de la fundadora:
antes, un negocio se registraba solo, sin que nadie lo diera de alta, entrando
con su Google.) A un negocio nuevo le da el acceso solo quien administra el
equipo de Coddvisor, con su segundo paso, y queda anotado quién invitó y cuándo.
A su gente la invita el dueño (RF-NEG-05). El acceso al sistema es del negocio,
no de la cuenta: un negocio que nació en Talento no entra al sistema, ni su
dueño ni sus integrantes, hasta que el equipo se lo dé. (Cambio del 12-dic-2026:
antes, la regla no decía quién del equipo, ni qué pasa con un negocio de
Talento o con quien abre un segundo negocio.) Desde Coddvisor Talento no cambia: entrar con Google crea solo la
cuenta, sin invitación, y el negocio nace al publicar su primer aviso
(RF-TAL-02); si Google no responde, se dice en palabras del dueño y se deja
reintentar, sin correo y contraseña. (Cambio del 6-dic-2026.) A Talento se entra también
con un código al correo, que crea solo la cuenta (RF-TAL-55; cambio del 23-dic-2026, R47).

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado que una persona no tiene invitación, cuando entra con su Google desde el
  sistema, entonces no se crea ninguna cuenta ni ningún negocio, y la pantalla
  le dice cómo pedir acceso.
- Dado que el equipo de Coddvisor invitó un correo, cuando esa persona abre su
  invitación y crea su acceso con el Google de ese correo, o abre su negocio sin
  usar Google, entonces nace su negocio y ella queda como dueño principal.
- Dado que esa persona no usa Google, cuando su tienda está lista y pide una
  contraseña, entonces le llega un código a su correo, la elige y entra. El
  enlace de la invitación, solo, no pone una contraseña ni abre una sesión.
- Dado que la invitación venció, cuando la abre, entonces no crea nada y la
  pantalla le dice que pida otra. Si ya se usó, tampoco crea nada, y le dice que
  ese negocio ya se abrió y por dónde entrar. (Cambio del 22-dic-2026: antes, en
  los dos casos le decía que pidiera otra.)
- Dado alguien del equipo de Coddvisor que no lo administra, o que no dio su
  segundo paso, cuando intenta dar acceso a un negocio nuevo, entonces no puede.
- Dado que se dio un acceso, entonces queda anotado quién lo dio y cuándo.
- Dado un dueño que ya publica avisos en Coddvisor Talento y a quien nadie
  invitó al sistema, cuando él o su encargado entran al sistema, entonces no
  ven ningún negocio y la pantalla les dice cómo pedir acceso.
- Dado un dueño con un negocio en Talento cuya situación tributaria está
  disponible, cuando usa su invitación, entonces ese mismo negocio tiene el
  sistema y no nace otro. Si no está disponible, entonces el equipo lo lee al
  invitarlo y no sale ninguna invitación.
- Dado un dueño que ya usa el sistema, cuando usa una segunda invitación con su
  cuenta, entonces tiene dos negocios, y ninguno ve los datos del otro.
- Dado que una persona entra con su Google desde Coddvisor Talento, entonces
  nace solo su cuenta, sin negocio y sin invitación.
- Dado que Google no responde, cuando esa persona intenta entrar desde el
  sistema, entonces se le ofrece correo y contraseña (RF-NEG-02) sin perder lo
  que ya escribió. Desde Coddvisor Talento, la pantalla le dice que Google no
  respondió y le deja reintentar, sin ofrecer correo y contraseña.

## RF-NEG-02 Correo y contraseña con código al correo

Ola: 0

**La regla.** Quien no entra con Google entra con correo y contraseña. Si es
dueño, además confirma con un segundo paso, un código que le llega al correo, la
primera vez que entra desde cada computadora o celular, y otra vez cuando pasan
30 días. Quien creó su acceso con Google puede crear después una contraseña, con
un código que le llega al correo. (Cambio del 12-dic-2026: antes, el dueño
confirmaba con el código en cada entrada, y la regla no decía qué pasa con quien
entró con Google. La sesión del dueño se cierra sola (RF-NEG-13), y pedirlo
siempre era un correo y un paso más cada mañana.) Quien abrió su negocio sin
Google crea la suya por ese mismo camino. (Cambio del 22-dic-2026: antes la elegía
al aceptar la invitación, RF-NEG-01.)

**De fábrica.** Nada que cambie una tienda: es igual en todas. Son datos de
Coddvisor:

- la contraseña tiene de 15 a 128 caracteres, contando los espacios;
- el código tiene 6 números, vale 10 minutos y deja 5 intentos, y se puede
  pedir otro pasado 1 minuto. Para confirmar un equipo, hasta 1 hora después de
  poner bien la contraseña;
- salen como mucho 5 códigos por hora y 10 por día para un correo, y 10 por
  hora y 30 por día para una dirección de internet;
- tras 5 contraseñas que no coinciden se esperan 15 minutos, y tras 100 en un
  día, hasta el día siguiente. Desde un equipo que esa cuenta ya conoce, porque
  entró bien ahí en los últimos 30 días, cuenta un freno propio con los mismos
  números: quien prueba desde otra parte no la deja afuera;
- una dirección de internet espera tras 30 fallos en 5 minutos o 200 en un día,
  y también tras elegir contraseñas esa misma cantidad de veces;
- el código confirma el equipo por 30 días, y un código se vacía a los 30 días.

(Cambio del 12-dic-2026, aprobado por DR al planear «Correo y contraseña»:
antes, solo los 30 días del equipo eran un dato escrito aquí. Se suman el largo
de la contraseña, el tope de intentos de un código, la espera para pedir otro,
cuántos códigos se piden para un correo y para una dirección de internet, los
frenos a las contraseñas que no coinciden, cuánto dura un equipo conocido y
cuándo se vacía un código. Cambio del 22-dic-2026, a aprobar en su solicitud: se
suman la hora para pedir otro y el freno al elegir contraseñas.)

**Casos que cubre su prueba:**

- Dado que el dueño elige una contraseña que aparece en listas de contraseñas
  robadas, entonces el sistema la rechaza y le explica por qué.
- Dado un dueño que puso bien su contraseña en una computadora donde nunca
  entró, entonces recibe en su correo un código de 6 dígitos que vence a los 10
  minutos, y sin ese código no entra.
- Dado ese dueño en la misma computadora, cuando vuelve a entrar al día
  siguiente, entonces entra solo con su contraseña. Cuando pasaron más de 30
  días desde el último código, entonces se le pide otro.
- Dado un código ya usado o vencido, cuando se ingresa, entonces no abre la
  sesión.
- Dado alguien que prueba códigos al azar, cuando llega al tope de intentos,
  entonces ese código deja de valer. Cuando pide demasiados códigos para un
  correo, entonces no sale otro hasta que pase la espera.
- Dado alguien que prueba contraseñas con el correo de un dueño desde otra
  computadora, entonces ese dueño sigue entrando desde la suya.
- Dado una persona que creó su acceso con Google, cuando Google no responde y
  pide una contraseña, entonces le llega un código a su correo, elige su
  contraseña y entra.
- Dado que la base del sistema se restauró a una hora anterior, cuando cualquier
  persona entra con la contraseña de entonces, entonces confirma con un código en
  cada equipo, también si no es dueño, hasta que la cambie. (Cambio del
  22-dic-2026.)

## RF-NEG-03 Nacer con empresa, sede y caja

Ola: 0

**La regla.** Cada negocio nace con una empresa y una sede desde el primer
día. Su caja nace cuando el negocio activa vender, aunque use una sola caja, y
una sede admite varias cajas. La estructura es de la ola 0; agregar otra caja
desde la pantalla es de la ola 6 (RF-CAJ-05). En Coddvisor Talento la sede se llama «local».
(Cambio del 6-dic-2026: la caja nace cuando el negocio activa vender. Una
tienda lo activa al registrarse en el sistema, y para ella nada cambia. Antes:
todo negocio nacía con caja.) (Cambio del 22-dic-2026: las cuentas y el sistema
viven en dos bases, y la caja de una tienda nace la primera vez que alguien entra a
ella, justo después del alta. Antes: en el alta misma.) Un identificador tributario (el RUC en el Perú)
tiene un solo negocio activo en cada país: quien registra un negocio con uno
que ya usa otro no abre uno nuevo, y le pide a su dueño que lo invite.
(Cambio del 9-dic-2026, R10 de Talento: antes, el mismo RUC podía abrir varios
negocios.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una tienda recién registrada en el sistema, cuando termina el alta,
  entonces existen una empresa y una sede, y cuando alguien de la tienda entra por
  primera vez, una caja, aunque nunca las haya nombrado.
- Dado un negocio que nace al publicar su primer aviso en Coddvisor Talento,
  entonces existen su empresa y su local, y no tiene caja hasta que active
  vender.
- Dado una sede con una caja, cuando el dueño agrega otra, entonces las dos
  cajas venden a la vez sobre el mismo stock.
- Dado un RUC que ya tiene un negocio activo en el país, cuando otra cuenta
  registra un negocio con ese RUC, entonces no nace ningún negocio y se le
  dice que le pida a su dueño que lo invite.

## RF-NEG-04 Varios dueños y un dueño principal

Ola: 0

**La regla.** Un negocio puede tener varios dueños, con los mismos permisos.
Solo el dueño principal agrega o quita dueños, cierra el negocio y cede su rol
de principal.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado dos dueños, cuando el que no es principal intenta quitar al otro,
  entonces el sistema no lo deja y le dice que solo el principal puede.
- Dado el dueño principal, cuando cede su rol, entonces el cambio queda
  registrado con fecha y autor.
- En ningún momento existe un negocio sin dueño principal, ni uno con dos. La
  base de datos lo impide.

## RF-NEG-05 Cuatro roles de nacimiento

Ola: 0

**La regla.** Cada tienda nace con cuatro roles: dueño, encargado de sede,
vendedor o cajero, y contador, que solo lee. Lo que puede hacer cada uno está en
la tabla de abajo. Los topes y los «según la regla» son reglas de la tienda, con
fecha (RF-REG-01). (Cambio del 6-dic-2026: antes, la tabla no decía quién ve la
meta, lo que le deben y lo que se está acabando.) Desde el 6-dic-2026 suma dos
permisos de Coddvisor Talento: publicar avisos de trabajo y revisar a quienes
postulan. Los tienen el dueño y el encargado, este último solo en su sede. El
vendedor y el contador no los tienen. (Cambio del 6-dic-2026: antes, la tabla
no tenía permisos de Talento.) En la ola 1, «ayudante» es quien tiene el rol
de vendedor o cajero. Dar descuento no tiene tope hasta la ola 6 (RF-VEN-03),
y en un negocio que no lleva la caja (RF-CAJ-07), «su turno» es lo que hizo
esa persona ese día. (Cambio del 10-dic-2026, decisión de la fundadora: la tabla suma anotar
gastos y compras y ver el historial de ventas, y dice qué cambia sin caja y en
la ola 1.) (Cambio del 11-dic-2026: antes, la tabla no
decía quién ve la semana del negocio, RF-CST-07, que entra en la ola 3.)
(Cambio del 12-dic-2026, a pedido de DN, y lo confirma el administrador que une
la solicitud del plan de la caja: la tabla suma anotar lo que entra y lo que
sale de la caja, cerrar la que abrió otra persona, ver las anteriores y ver
las diferencias de caja.) (Cambio del 12-dic-2026, propuesto en
`../funciones/2026-12-12-entro-y-salio/especificacion.md`: la tabla suma anotar
la plata que pone o saca el dueño, RF-CAJ-12; antes, cualquiera que anotaba en
la caja la anotaba.)

| Acción | Dueño | Encargado | Vendedor o cajero | Contador |
|---|---|---|---|---|
| Confirmar situación tributaria, plan y reglas de la tienda | Sí | No | No | Lee |
| Crear sedes, cajas, roles e integrantes | Sí | Integrantes de su sede | No | No |
| Vincular un aparato | Sí | Sí | No | No |
| Crear modelos, precios y carga inicial | Sí | Sí | Alta rápida en caja | No |
| Abrir y cerrar caja | Sí | Sí | Sí | No |
| Anotar lo que entra y lo que sale de la caja | Sí | Sí | Sí | No |
| Anotar la plata que pone o saca el dueño, con caja o sin ella | Sí | Según la regla | No | No |
| Cerrar la caja que abrió otra persona | Sí | De su sede | No | No |
| Vender y cobrar | Sí | Sí | Sí | No |
| Dar descuento | Sin tope | Sin tope en la ola 1; desde la ola 6, hasta su tope | Sin tope en la ola 1; desde la ola 6, hasta su tope | No |
| Autorizar descuento, saldo por cobrar, devolución y anulación | Sí | Sí | No | No |
| Confirmar un cobro por confirmar | Sí | Sí | Según la regla | No |
| Ingresar mercadería y ajustar stock | Sí | Sí; no aprueba lo que propuso | Propone | No |
| Ver costo y ganancia | Sí | Según la regla | No | Sí |
| Ver lo esperado antes de contar la caja | Sí | Sí | Según la regla | No aplica |
| Ver las cajas anteriores | Sí | De su sede | Solo las que abrió | Sí |
| Ver las diferencias de caja por ver y marcarlas como vistas | Sí | No | No | No |
| Ver los reportes del día | Sí | Sí | Solo su turno, o lo suyo del día si no hay caja | Sí |
| Ver el historial de ventas | Sí | De su sede | Solo sus ventas | Sí |
| Anotar un gasto | Sí | Sí | Sí | No |
| Anotar una compra | Sí | Sí | No | No |
| Ver la meta del mes | Sí | Sí | Según la regla | Sí |
| Ver lo que le deben los clientes | Sí | Sí | Según la regla | Sí |
| Ver lo que se está acabando | Sí | Sí | Sí | Sí |
| Ver la semana del negocio | Todas sus sedes | De su sede | De su sede, sin nombres | Sin detalle por persona |
| Exportar todo | Sí | No | No | Solo reportes |
| Publicar avisos de trabajo en Talento | Sí | De su sede | No | No |
| Revisar a quienes postulan en Talento | Sí | De su sede | No | No |

**De fábrica.** El vendedor no ve el costo ni la ganancia de una prenda, la
meta del mes ni lo que le deben los clientes. El encargado no anota la plata
que pone o saca el dueño. El dueño lo cambia en el panel de
reglas (RF-REG-01). Que el vendedor no vea la meta ni lo que le deben está
propuesto: falta aprobarlo.

**Casos que cubre su prueba:**

- Dado un vendedor, cuando abre una prenda, entonces no ve su costo, salvo que
  el dueño lo permita en el panel de reglas.
- Dado un vendedor, cuando el dueño no lo permitió en el panel de reglas,
  entonces no ve la tarjeta de la meta ni la de lo que le deben.
- Dado un encargado de sede, cuando suma un integrante, entonces solo puede
  sumarlo a su propia sede.
- Dado un encargado que propuso un ajuste de stock, cuando intenta aprobarlo él
  mismo, entonces el sistema no lo deja: lo aprueba otra persona.
- Dado un vendedor, cuando intenta publicar un aviso de trabajo en Talento,
  entonces el sistema no lo deja. Dado un encargado, entonces solo revisa a
  quienes postulan a los avisos de su sede.

## RF-NEG-07 Clave de caja en una caja compartida

Ola: 0

**La regla.** En una caja que usan varias personas, quien vende dice quién es
y la venta queda a su nombre, sin cerrar la sesión de la caja. Si la tienda
pide la clave de caja (PIN), entra con su PIN; si no la pide, toca su nombre y
basta. (Cambio del 9-dic-2026, a pedido de la fundadora: antes, quien vendía
entraba siempre con su PIN, igual en toda tienda. El PIN pasa a ser una regla
que cada tienda prende, como dice EX-27 en `../bases/04-experiencia.md`.)

**De fábrica.** No se pide el PIN: quien vende toca su nombre. El dueño lo
prende en el panel de reglas (RF-REG-01), y desde ese momento se pide.

**Casos que cubre su prueba:**

- Dado la regla de fábrica y una caja abierta por un cajero, cuando un vendedor
  toca su nombre para vender, entonces la venta queda a nombre del vendedor y
  la caja sigue abierta a nombre del cajero.
- Dado que el dueño prendió el PIN para cambiar quién vende, cuando un vendedor
  pone su PIN para vender, entonces la venta queda a nombre del vendedor y la
  caja sigue abierta a nombre del cajero.
- Dado que la tienda pide el PIN para cambiar quién vende y alguien lo puso mal
  tres veces seguidas, cuando intenta un cuarto, entonces el sistema espera un
  minuto y avisa al encargado de sede.

## RF-NEG-08 Vincular y desconectar un aparato

Ola: 0

**La regla.** Cada aparato que vende queda atado a una caja. Si se pierde o lo
roban, el dueño lo desconecta desde su celular, y lo que ya había subido queda
intacto.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un celular nuevo, cuando el encargado lo vincula, entonces queda atado a
  una sola caja de una sola sede.
- Dado un celular robado, cuando el dueño lo desconecta desde su celular,
  entonces ese aparato ya no puede subir ventas ni ver datos. Lo que ya había
  subido queda intacto.
- Dado un aparato desconectado con ventas sin subir, cuando intenta subirlas,
  entonces el servidor no las pierde: las guarda en «Por resolver» para que el
  dueño decida.

## RF-NEG-09 Equipo de piso

Ola: 1 y 6

**La regla.** Un vendedor arma la venta en su propio celular, en el piso de la
tienda, y la caja la cobra. Sin internet, la caja escanea un código QR que
muestra el celular del vendedor y recibe así la venta armada. Si el dueño lo
permite por rol, el vendedor también cobra desde su celular: el cobro queda a su
nombre en la única caja de la sede, y el cierre muestra cuánto cobró cada
persona. En la ola 1, cada ayudante vende y cobra desde su propio celular, sin
pasar la venta a otra caja; armar en el piso y cobrar en la caja es de la ola
6. Pasar a la ola 6 no le quita nada al negocio: el vendedor sigue cobrando
desde su celular hasta que el dueño lo cambie. (Cambio del 10-dic-2026, decisión de la fundadora: antes era de la ola 1, y de fábrica el vendedor no cobraba
desde su celular.)

**De fábrica.** El vendedor cobra desde su celular. El dueño se lo quita por
rol.

**Casos que cubre su prueba:**

- Dado la ola 1, cuando un ayudante vende y cobra desde su celular, entonces
  la venta queda a su nombre y, si el negocio lleva la caja, cae en la caja
  abierta de su sede.
- Dado un negocio que pasa de la ola 1 a la ola 6, entonces sus vendedores
  siguen cobrando desde su celular.
- Dado que un vendedor atiende junto al probador, cuando arma una venta en su
  celular, entonces la venta llega a la caja sin cobrar y con ese vendedor como
  quien atendió.
- Dado una venta armada en el piso, cuando el cajero la cobra, entonces el stock
  y la caja se mueven recién en ese momento, y juntos (RNF-INT-01).
- Dado una venta armada que nadie cobró, cuando se cierra la caja, entonces
  aparece en el cierre como no cobrada y no movió stock.
- Dado que no hay internet, cuando el vendedor muestra en su celular la venta
  armada, entonces la caja escanea el código QR y la venta llega igual, sin
  cobrar y con él como quien atendió.
- Dado que el dueño permite cobrar al rol de vendedor, cuando el vendedor cobra
  desde su celular, entonces el cobro entra a la única caja de la sede a su
  nombre, y el cierre muestra cuánto cobró cada persona.

## RF-NEG-11 Acceso de soporte con permiso

Ola: 0

**La regla.** El equipo de Coddvisor entra a los datos de una tienda solo con
permiso del dueño, por un número de horas, y queda registrado lo que miró.

**De fábrica.** Sin permiso, nadie de Coddvisor entra. El dueño da el permiso y
elige por cuántas horas.

**Casos que cubre su prueba:**

- Dado un pedido de ayuda, cuando el dueño da permiso por 2 horas, entonces
  soporte entra y pierde el acceso solo, a las 2 horas.
- Dado un acceso de soporte que terminó, entonces el dueño ve la lista de lo que
  soporte abrió y cuándo.
- Dado que no hay permiso vigente, cuando alguien de Coddvisor intenta entrar,
  entonces la base de datos se lo impide (RNF-SEG-01).

## RF-NEG-12 Pedir acceso para alguien del equipo de Coddvisor en otro sistema

Ola: 5

**La regla.** Quien administra el equipo de Coddvisor en un sistema (el
sistema o Talento) puede pedir que una persona del equipo, que ya tiene su
cuenta, entre también a otro sistema, sin invitarla de nuevo por correo. El
otro sistema ve el pedido con su origen, que pone el servidor y nadie
escribe, y quien lo administra lo acepta o lo rechaza. Si lo acepta, elige el
rol que ese sistema da: el rol del origen solo informa y no viaja. La persona
también tiene que aceptar. Aceptar pide el segundo paso. Un acceso que se
consiguió por un pedido no sirve para pedir accesos a un tercer sistema, sin
excepciones. La persona da el segundo paso al aceptar; si no tiene su app, la
prepara antes, en la misma pantalla, y entra cuando otra persona la confirma
(RF-NEG-15). (Cambio del 23-dic-2026: antes la anotaba al aceptar.) Hay
un tope de pedidos por día. Cada pedido y cada decisión quedan anotados, con
quién y cuándo. Cada persona del equipo ve en un solo lugar a qué sistemas
entra y con qué rol, y quien administra puede suspender todos sus accesos de
una vez. La fundadora y un administrador del repositorio forman un piso fijo que ningún
pedido ni «Suspender en todos» quita, y nadie se suspende a sí mismo. Solo se
pide para cuentas que ya existen. Esto vale solo para el equipo de Coddvisor:
un negocio no trae integrantes de otro negocio.

**De fábrica.** Sin pedido aceptado por las dos partes, nadie entra a otro
sistema. Por pedido solo se dan los roles de solo cifras y de revisar; el de
administrar nunca por un pedido: solo por el flujo revisado o, en Talento, por
invitación (RF-TAL-52). (Cambio del 23-dic-2026, R44, aprobado por FA: antes, solo
por el flujo revisado.) Pide, acepta y suspende quien tiene el permiso de administrar el
equipo de Coddvisor en ese sistema. Los pedidos vencen a los 7 días, el tope
es de 10 por día y por sistema, un pedido rechazado espera 24 horas para
repetirse y las anotaciones se guardan 2 años después de que la persona sale
del equipo; esos números los cambia un administrador del repositorio.

**Casos que cubre su prueba:**

- Dado un pedido de acceso de un sistema a otro, cuando el destino lo ve,
  entonces el origen que muestra lo puso el servidor y no lo que escribió quien
  lo envió.
- Dado un pedido pendiente, cuando quien administra el destino lo acepta sin
  haber dado el segundo paso, entonces no se acepta.
- Dado un pedido que el administrador del destino aceptó, cuando la persona no
  lo ha aceptado, entonces todavía no entra.
- Dada una persona que ya usa su app de códigos, cuando acepta un pedido sin dar el código, entonces no se acepta; si no la tiene, tampoco, hasta que la prepare y dé su primer código.
- Dado un pedido que venció, cuando se pide de nuevo, entonces se acepta de inmediato como pedido nuevo.
- Dado un pedido para una persona sin acceso en el origen, cuando se envía, entonces no se acepta.
- Dado un pedido, cuando se elige un rol que el destino no ofrece por pedido, entonces no se acepta.
- Dados pedidos y anotaciones de una persona que salió del equipo hace más de 2 años, cuando corre la limpieza, entonces los pedidos quedan eliminados sin su rol de origen y las anotaciones quedan solo con números.
- Dado un pedido aceptado por las dos partes, cuando se elige un rol, entonces
  la persona entra con ese rol y no con el que tiene en el origen.
- Dado un acceso que se consiguió por un pedido, cuando esa persona intenta
  pedir acceso a un tercer sistema, entonces no puede, sin excepciones.
- Dado el mismo pedido enviado dos veces con el mismo número de operación, cuando se
  repite, entonces queda uno solo.
- Dado un sistema que ya llegó al tope de pedidos del día, cuando se envía
  otro, entonces se rechaza con un mensaje claro.
- Dado un pedido vencido, cuando se intenta aceptar, entonces no se acepta.
- Dada una persona con acceso a dos sistemas, cuando se suspende todo, entonces
  pierde los dos a la vez y queda anotado quién lo hizo.
- Dado un pedido, cuando se acepta o se rechaza, entonces queda anotado quién
  decidió y cuándo.
- Dado un negocio cliente, cuando alguien pide traer a un integrante de otro
  negocio por esta vía, entonces no existe esa opción.
- Dado el piso fijo del equipo, cuando alguien intenta suspenderlo por «Suspender
  en todos», entonces no se suspende.
- Dada una persona con permiso de administrar, cuando intenta suspenderse a sí
  misma, entonces no se puede.
- Dado un pedido rechazado, cuando se repite antes de 24 horas, entonces se
  rechaza; pasadas las 24 horas, se acepta como pedido nuevo.
- Dado un pedido para una persona sin cuenta, cuando se envía, entonces no se
  acepta y se indica la invitación por enlace.

## RF-NEG-13 Cuánto dura la sesión

Ola: 0 y 1

**La regla.** La sesión no se cierra mientras se usa. Se cierra sola cuando nadie
la usa por un rato, y cada uso empieza la cuenta otra vez. Cuenta como uso lo que
hace la persona, no lo que la pantalla actualiza sola. Hay además un tope total,
para que una sesión robada no viva para siempre: cuando llega, espera a que la
persona haga una pausa de 15 minutos, y nunca pasa de un día más. Los tiempos
dependen del rol, porque el dueño ve y cambia más que un vendedor, y la
computadora del local la usa toda la tienda. El dueño cambia el tiempo sin uso de
cada rol de su negocio, de una lista corta. A quien trabaja en dos negocios le
valen los tiempos más cortos de los dos, porque una misma sesión abre ambos. Al
volver a entrar, la persona sigue donde estaba y no pierde lo que escribió. Si la
computadora la usa otra persona, no ve nada de eso. Sin internet, la sesión no se
cierra: espera a que vuelva la red, y nunca borra algo que falta subir
(RNF-DIS-01). En la app del celular se sigue vendiendo; en la web, que sin red no
guarda nada, la pantalla se tapa al vencer el tiempo. Los tiempos como datos son de la ola 0, y la pantalla del dueño, de
la ola 1 (RF-REG-01). (Requerimiento nuevo del 12-dic-2026, a pedido de DR.)

**De fábrica.** Dueño, encargado y contador: se cierra tras 12 horas sin uso, con
un tope de 24 horas. Vendedor o cajero: tras 7 días sin uso, con un tope de 30
días. Es
también lo más largo que se puede poner: el dueño solo lo acorta. Dueño, encargado
y contador: 15 minutos, 30 minutos, 1 hora, 4 horas o 12 horas. Vendedor o
cajero: 1 hora, 1 día o 7 días.

**Casos que cubre su prueba:**

- Dado un dueño que dejó abierta la computadora del local al cerrar, cuando nadie
  la usó en 12 horas, entonces la sesión se cerró y para seguir hay que entrar
  otra vez.
- Dado un dueño que sale a atender y vuelve a las 2 horas, entonces sigue adentro
  y sus 12 horas empiezan otra vez.
- Dado un dueño que no toca nada mientras la pantalla se actualiza sola, entonces
  eso no cuenta como uso.
- Dado un dueño que llega a las 24 horas mientras trabaja, entonces no se le
  interrumpe. Cuando deja de usarla 15 minutos, entonces se cierra. Cuando pasó un
  día más sin hacer una pausa, entonces se cierra igual.
- Dado un vendedor que entró el lunes, cuando vuelve el martes, entonces sigue
  adentro.
- Dado un dueño que baja a 1 hora el tiempo sin uso de un rol, entonces rige para
  las sesiones de su negocio, también las que ya están abiertas, y las de otro
  negocio no cambian.
- Dado un pedido con un tiempo que no está en la lista, o mayor que el máximo de
  Coddvisor, entonces no se guarda y la base lo impide.
- Dado una persona que es vendedora en un negocio y dueña de otro, cuando entra a
  atender en el primero y pasan 12 horas sin uso, entonces su sesión se cerró.
- Dado un encargado, un vendedor o un contador, cuando intenta cambiar los
  tiempos, entonces no puede.
- Dado una persona que dejó un formulario a medias y cuya sesión se cerró, cuando
  vuelve a entrar en esa computadora, entonces está en la misma pantalla con lo
  que escribió.
- Dado un dueño que dejó un gasto a medias y cuya sesión se cerró sola, cuando
  su ayudante entra en esa misma computadora, entonces no ve el gasto ni la
  pantalla del dueño.
- Dado un dueño que vende desde la app de su celular sin señal, cuando pasan 12
  horas sin una venta, entonces sigue adentro y puede vender. La sesión se revisa
  cuando vuelve la red.
- Dado un dueño en la web sin internet, cuando vence su tiempo sin uso, entonces
  la pantalla se tapa, no se borra nada y la sesión se revisa cuando vuelve la
  red.

## RF-NEG-14 De dónde llegó cada negocio

Ola: 1

**La regla.** Cada negocio nuevo guarda por qué canal llegó a Coddvisor, para
saber qué canal sirve (brújula, 15.6). Se anota de dos lados, y ninguno pisa al
otro. Quien administra el equipo, al invitar, elige el código del enlace por el
que llegó el dueño, de la lista de códigos de Coddvisor, y el canal sale de ese
código; si no trae código, elige solo el canal. Y el dueño, al crear su acceso,
responde «¿Cómo conoció Coddvisor?», que se puede saltar. El canal y el código
dicen el canal y la pieza (un video, un artículo, una herramienta), nunca quién
es la persona: no llevan nombres, correos ni teléfonos. El canal de un negocio
es un dato personal: en un negocio sin RUC, el negocio es casi la persona. Lo
que se cuenta es cuántos negocios llegaron por cada canal y por cada código en
cada mes, sin nombres. Un negocio de Talento al que se le enciende el sistema
cuenta en el mes en que se enciende. (Nuevo el 12-dic-2026: decisión C23 de la
brújula, piezas 1 y 2 de 15.9, que decidió FA por delegación de la fundadora.)

**De fábrica.** Las opciones de la pregunta son contador, otro negocio, un
video, búsqueda en internet, una publicación en redes, el catálogo de otro
negocio y otro. Son un dato de Coddvisor, como la lista de canales: se cambian
con una migración de datos, sin cambiar el código, y una opción retirada no
cambia lo que ya se respondió. La lista de códigos la escribe el equipo desde
su panel. Ninguna tienda los cambia.

**Casos que cubre su prueba:**

- Dado un dueño que vio un video y escribió por el enlace de ese video, cuando
  el equipo lo invita eligiendo el código de ese video, y él crea su acceso y
  responde «Vi un video», entonces su negocio nace con los dos datos.
- Dado un dueño que toca «Saltar», entonces su negocio nace igual, con lo que
  anotó el equipo, y nada lo vuelve a frenar.
- Dado que el equipo anotó «contador» y el dueño responde «Busqué en
  internet», entonces quedan las dos respuestas, cada una con quién la dio.
- Dado un código de canal con un correo, un teléfono o un nombre, cuando el
  equipo lo registra, entonces no se guarda y la base lo impide.
- Dado una invitación pendiente con el canal equivocado, cuando quien
  administra lo corrige, entonces queda el nuevo y anotado quién lo cambió.
  Dado una invitación ya usada, entonces su canal no se cambia.
- Dado dos negocios que llegaron por video en marzo y uno por un contador,
  cuando el equipo pide los conteos de marzo, entonces lee 2 y 1, sin nombres.
- Dado un dueño que ya usa el sistema y abre un segundo negocio, entonces no se
  le pregunta otra vez, y ese negocio queda como llegado de un negocio que ya
  usaba Coddvisor.
- Dado un dueño con un negocio en Talento, cuando su invitación le enciende el
  sistema en marzo, entonces se le pregunta igual y cuenta en marzo.
- Dado que el dueño cierra la página en la pregunta, cuando vuelve con su
  invitación, entonces la pregunta sigue ahí y no nace un negocio a medias.
- Dado alguien del equipo o de otro negocio, cuando intenta ver de dónde llegó
  un negocio con su nombre, entonces no puede: solo ve conteos. Solo quien
  administra ve el canal de una invitación pendiente junto a su correo.
- Dado que se olvida a un dueño, entonces su canal, su código y su respuesta se
  vacían, los conteos de su mes no cambian, y nada en los conteos deja saber
  cuándo nació su negocio.

## RF-NEG-15 Estrenar y recuperar el segundo paso

Ola: 0

**La regla.** El segundo paso es el código de una app en el celular de la persona, y
sin él nadie da accesos en un negocio ni abre el panel del equipo de Coddvisor.
Anotar esa app pide probar otra vez quién es, en ese momento, aunque la sesión esté
abierta, y con esa prueba empieza una sesión nueva. La app nueva espera antes de
poder dar accesos, siempre, contando desde que la cuenta puede darlos, y la persona
se entera por un aviso que nadie puede esconder. Mientras espera, «No fui yo» la
quita y cierra todas las sesiones de la persona en ese sistema. En el equipo de
Coddvisor, además, el panel no se abre hasta que otra persona que administra
confirma esa app; a la primera, o si no queda quien pueda, la confirma un
administrador del repositorio por el flujo revisado. Una app que ya vale no se
cambia por otra: la quita quien administra el equipo de Coddvisor, después de
comprobar quién es la persona, y se estrena otra como la primera vez. Mientras lo
revisa, esa cuenta no da accesos, sus invitaciones sin aceptar quedan en pausa y, si
es del equipo, su panel se cierra. Desde ese momento la persona ve a quién se le dio
acceso con esa app, negocio por negocio. Quitar un acceso, vender y cobrar no
esperan nunca. El sistema y Coddvisor Talento tienen cada uno su app, con las mismas
reglas, y los avisos llegan también al correo cuando exista quien los entregue.
(Requerimiento nuevo del 23-dic-2026, aprobado por FA ese día. Antes bastaba una
sesión abierta para anotar la primera app, y no estaba construido cómo recuperarla.)
En Talento, y solo hasta antes de abrirlo al público, las cifras, la lista de negocios
y la revisión de avisos se abren sin el segundo paso (RF-TAL-06): para eso no hace falta
una app confirmada. Con un caso abierto no se abre nada. (Cambio del 23-dic-2026, R50 de
Talento, aprobado por FA.)

**De fábrica.** Nada que cambie una tienda. Son datos de Coddvisor, y los
cambia un administrador del repositorio: la prueba de quién es vale 10 minutos; la
espera es de 48 horas; el aviso queda 7 días después; la alarma del equipo suena con el
segundo «No fui yo» o «Cambié o perdí mi celular» en 30 días, y con un caso de 2 días sin respuesta; y lo anotado se
guarda 2 años.

**Casos que cubre su prueba:**

- Dado un cajero en la computadora que la dueña dejó abierta, cuando anota su celular
  como la app de ella sin volver a probar quién es, entonces no se anota. Lo mismo en
  la cuenta de una persona del equipo de Coddvisor y al aceptar un pedido de acceso.
- Dado que vuelve a entrar con el Google de otra persona, entonces no se anota y la
  dueña no cambia de cuenta.
- Dada una prueba de quién es de hace 11 minutos, ya usada, o usada desde la sesión de
  antes, entonces no sirve.
- Dada una app anotada el lunes a las 10, cuando se invita a alguien el martes,
  entonces no se puede y la pantalla dice desde cuándo, también en una cuenta creada
  ese lunes. El miércoles a las 10 sí.
- Dada una app que todavía espera, cuando la dueña vende, cobra o le quita el acceso a
  un integrante, entonces puede.
- Dada una app que la dueña no anotó, cuando toca «No fui yo» antes de que termine la
  espera, entonces la app se quita, se cierran sus sesiones y nadie recibió acceso. A
  la segunda vez en 30 días suena la alarma del equipo.
- Dado quien anotó la app de otra persona, cuando intenta esconder el aviso, entonces
  no puede. Si antes hubo otra app, el aviso lo dice.
- Dada una persona que tiene app desde antes de tener un negocio, cuando puede dar
  accesos por primera vez, entonces la espera se cuenta desde ese momento y el aviso
  vuelve a salir.
- Dada una persona nueva del equipo de Coddvisor, cuando nadie confirmó su app,
  entonces no abre lo que pide el código aunque pasen las 48 horas, ni con una app que
  ya valía. (R50 de Talento.)
  Nadie se confirma a sí mismo. Si antes hubo otra app, quien confirma lo lee. Con
  «No fue él», la app se quita si todavía espera, o se abre un caso si ya valía.
- Dada una app del equipo confirmada que todavía espera, cuando intenta confirmar a
  otro, resolver un caso o dar un acceso, entonces no puede.
- Dada una dueña que perdió su celular, cuando lo dice y el equipo comprueba quién es,
  entonces su app se quita y la que anota después espera como la primera.
- Dado un caso abierto, cuando alguien intenta dar un acceso con esa cuenta o aceptar
  una invitación que ella envió, entonces no puede. Si la cuenta es del equipo, su
  panel está cerrado. Si alguien vuelve a pedirlo, no se abre otro caso ni se cierra
  ninguna sesión.
- Dado un caso abierto en una cuenta del equipo de Talento, cuando acaba de entrar con
  Google, entonces no abre ninguna parte del panel. (R50 de Talento.)
- Dada una persona que administra el equipo, cuando resuelve un caso, entonces solo
  puede quitar la app o dejarla, y no puede resolver el de su propia cuenta. Para
  eso y para confirmar una app escribe un código en ese momento. Si la app de
  alguien del equipo no era suya, el acceso que se aceptó con ella se cierra.
- Dado un caso abierto, entonces la dueña ve a quién se le dio acceso con esa app en su
  negocio, a nadie de otro negocio, y a nadie se le quita solo.
- Dada una cuenta que se olvida entera, entonces la clave de su app se vacía, su caso
  se cierra y sus invitaciones en pausa se cancelan. Si la cuenta sigue porque trabaja
  en un negocio, su app y su caso quedan igual.
- Dada una copia de respaldo que se restaura, entonces una app quitada no vuelve a
  valer.
- Dada una app anotada antes de esta regla, entonces sigue valiendo y su aviso queda
  7 días. Si es de una persona del equipo, lo que pide el código espera a que
  se la confirmen. Si
  nunca recibió su primer código, se quita.
- Dada una cuenta con el código bloqueado por equivocaciones, cuando la dueña toca «No
  fui yo» o pide ayuda, entonces puede.
- Dado que Google no responde, entonces no se anota ninguna app y ninguna espera se
  acorta.
- Dadas dos apps anotadas a la vez en una cuenta, entonces queda una sola.
