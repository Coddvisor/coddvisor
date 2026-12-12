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
persona crea su acceso con la cuenta de Google de ese correo, o con ese correo y
una contraseña (RF-NEG-02), y entra. Al crearlo nace su negocio, y ella queda como dueño
principal. Quien entra sin invitación no crea nada: la pantalla le dice cómo
pedir acceso. (Cambio del 11-dic-2026, decisión de la fundadora: antes, un
negocio se registraba solo, sin que nadie lo diera de alta, entrando con su
Google.) Desde Coddvisor Talento no cambia: entrar con Google crea solo la
cuenta, sin invitación, y el negocio nace al publicar su primer aviso
(RF-TAL-02); si Google no responde, se dice en palabras del dueño y se deja
reintentar, sin correo y contraseña. (Cambio del 6-dic-2026.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado que una persona no tiene invitación, cuando entra con su Google desde el
  sistema, entonces no se crea ninguna cuenta ni ningún negocio, y la pantalla
  le dice cómo pedir acceso.
- Dado que el equipo de Coddvisor invitó un correo, cuando esa persona abre su
  invitación y crea su acceso con el Google de ese correo, o con ese correo y
  una contraseña, entonces nace su negocio y ella queda como dueño principal.
- Dado que la invitación venció o ya se usó, cuando la abre, entonces no crea
  nada y la pantalla le dice que pida otra.
- Dado que una persona entra con su Google desde Coddvisor Talento, entonces
  nace solo su cuenta, sin negocio y sin invitación.
- Dado que Google no responde, cuando esa persona intenta entrar desde el
  sistema, entonces se le ofrece correo y contraseña (RF-NEG-02) sin perder lo
  que ya escribió. Desde Coddvisor Talento, la pantalla le dice que Google no
  respondió y le deja reintentar, sin ofrecer correo y contraseña.

## RF-NEG-02 Correo y contraseña con código al correo

Ola: 0

**La regla.** Quien no entra con Google entra con correo y contraseña. Si es
dueño, además confirma con un segundo paso: un código que le llega al correo.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado que el dueño elige una contraseña que aparece en listas de contraseñas
  robadas, entonces el sistema la rechaza y le explica por qué.
- Dado un dueño que puso bien su contraseña, entonces recibe en su correo un
  código de 6 dígitos que vence a los 10 minutos, y sin ese código no entra.
- Dado un código ya usado o vencido, cuando se ingresa, entonces no abre la
  sesión.

## RF-NEG-03 Nacer con empresa, sede y caja

Ola: 0

**La regla.** Cada negocio nace con una empresa y una sede desde el primer
día. Su caja nace cuando el negocio activa vender, aunque use una sola caja, y
una sede admite varias cajas. La estructura es de la ola 0; agregar otra caja
desde la pantalla es de la ola 6 (RF-CAJ-05). En Coddvisor Talento la sede se llama «local».
(Cambio del 6-dic-2026: la caja nace cuando el negocio activa vender. Una
tienda lo activa al registrarse en el sistema, y para ella nada cambia. Antes:
todo negocio nacía con caja.) Un identificador tributario (el RUC en el Perú)
tiene un solo negocio activo en cada país: quien registra un negocio con uno
que ya usa otro no abre uno nuevo, y le pide a su dueño que lo invite.
(Cambio del 9-dic-2026, R10 de Talento: antes, el mismo RUC podía abrir varios
negocios.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una tienda recién registrada en el sistema, cuando termina el alta,
  entonces existen una empresa, una sede y una caja, aunque el dueño nunca las
  haya nombrado.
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
las diferencias de caja.)

| Acción | Dueño | Encargado | Vendedor o cajero | Contador |
|---|---|---|---|---|
| Confirmar situación tributaria, plan y reglas de la tienda | Sí | No | No | Lee |
| Crear sedes, cajas, roles e integrantes | Sí | Integrantes de su sede | No | No |
| Vincular un aparato | Sí | Sí | No | No |
| Crear modelos, precios y carga inicial | Sí | Sí | Alta rápida en caja | No |
| Abrir y cerrar caja | Sí | Sí | Sí | No |
| Anotar lo que entra y lo que sale de la caja | Sí | Sí | Sí | No |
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
meta del mes ni lo que le deben los clientes. El dueño lo cambia en el panel de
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
excepciones. La persona da el segundo paso al aceptar si ya tiene su app. Hay
un tope de pedidos por día. Cada pedido y cada decisión quedan anotados, con
quién y cuándo. Cada persona del equipo ve en un solo lugar a qué sistemas
entra y con qué rol, y quien administra puede suspender todos sus accesos de
una vez. La fundadora y un administrador del repositorio forman un piso fijo que ningún
pedido ni «Suspender en todos» quita, y nadie se suspende a sí mismo. Solo se
pide para cuentas que ya existen. Esto vale solo para el equipo de Coddvisor:
un negocio no trae integrantes de otro negocio.

**De fábrica.** Sin pedido aceptado por las dos partes, nadie entra a otro
sistema. Por pedido solo se dan los roles de solo cifras y de revisar; el de
administrar solo por el flujo revisado. Pide, acepta y suspende quien tiene el permiso de administrar el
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
- Dada una persona que ya usa su app de códigos, cuando acepta un pedido sin dar el código, entonces no se acepta; si no la tiene, la anota al aceptar.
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
