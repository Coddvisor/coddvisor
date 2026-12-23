# Propuesta: la ficha, entre el registro de cuentas y el ERP

Estado: **propuesta, sin aprobar**. Es del 23-dic-2026 y es el paso 9 de
`bases-por-producto.md`. No es código: el ensayo que cuenta se hizo en una computadora,
con bases de prueba, y no se unió.

Lo que hace la función, dicho para una tienda, está en su especificación:
`../funciones/2026-12-23-la-ficha-del-negocio/especificacion.md`. Aquí va lo que la
sostiene: qué se ensayó, las siete decisiones y la respuesta a cada punto que
la propuesta de las bases dejó abierto.

Tres nombres se repiten:

- **El registro** es la base pública, `coddvisor-talento-comunidad`. Ahí nacen las cuentas,
  los negocios y sus accesos. La usa el servidor de Talento, que atiende a desconocidos.
- **El ERP** es el sistema de la tienda, con su propia base, `coddvisor-gestion`.
- **La ficha** es la copia de un negocio (su gente, sus roles, sus locales, su plan) que el
  ERP trae del registro y guarda. La especificación la llama «la copia».

## En corto

- **El ensayo salió bien.** Una cuenta que nace en el registro puede vivir también en el
  ERP con el mismo identificador. Ahí entra con Google y con la contraseña que existe solo
  en el ERP, también con el registro apagado. No hay que rediseñar el paso.
- **La idea que ordena todo: una ficha quita, nunca da.** Lo que quita un acceso vale solo.
  Lo que da uno, o lo devuelve, espera a que alguien de la tienda lo reconozca. Y **con qué
  entra** cada persona lo comprueba el ERP por su cuenta.
- **La invitación de la dueña la atiende el ERP,** no un servidor del registro.
- **La regla 6 de BD-15 frena hoy a la ficha.** Se comprobó corriéndola, y se ensayó cómo
  cambiarla sin abrirle la puerta a nada más.
- **Son siete decisiones.** La 1 y la 2 están tomadas (23-dic-2026) y faltan cinco. Tres
  cambian algo que se ve (3, 6 y 7). Dos son del cómo (4 y 5) y no cambian nada que vea una
  tienda.

## El ensayo

**Con qué.** Better Auth 1.7.30, Drizzle 0.45.4, PGlite 0.4.6 y Node 26.14.0, sobre
`main` (`b46509e1`), el 23-dic-2026. Dos bases locales con todas sus migraciones, la
pública y la del ERP; el servidor de identidad del repositorio montado una vez como Talento
y otra como el sistema, cada uno con su secreto y su cookie; y el Google falso de las
pruebas. Ninguna base real se tocó. Un revisor repitió después los primeros veinte casos en
otra copia y le salió lo mismo.

### Una cuenta en dos bases

| Qué se probó | Qué salió |
|---|---|
| Entrar al ERP con Google sin tener copia | No entra (`sin_acceso`). No queda ni cuenta ni sesión |
| Copiar la cuenta con su mismo identificador | **La base la rechaza** si no hay un alta permitida (`CV039`). Con ella, entra |
| Conservar la versión y la fecha del original | **No se conservan.** Se pidió versión 41 del 2-ene-2026 y quedó versión 1 del día del ensayo. El autor tampoco: el sello lo pisa |
| Entrar al ERP con Google, con la cuenta y su Google copiados | Entra, con el mismo identificador. La sesión nace con su sistema y sus 12 horas, y el portero le abre su negocio |
| Entrar con una contraseña que existe solo en el ERP | Entra, con la misma sesión. Sin acceso a ningún negocio, `sin_acceso`. En el registro esa ruta responde 404 y la tabla no existe |
| Usar la cookie de una base en la otra | No abre nada, en ninguno de los dos sentidos |
| Entrar con el registro **apagado** | Entra de las dos formas |
| Dar de baja a un cajero con la puerta que ya existe, solo con la base del ERP | Vale desde el pedido siguiente |
| Lo que la librería escribe en la cuenta al entrar | Nada: ni la cuenta ni su Google cambian de versión |

### Que el ERP aprenda el Google de cada persona

Aquí la copia de Ana llega **sin** su Google. Una pieza de ensayo lo anota la primera vez
que ella entra, si el correo es el suyo, está verificado y no tenía otro.

| Qué se probó | Qué salió |
|---|---|
| Sin esa pieza, como está el sistema hoy | Ana no entra: la librería no une cuentas por correo |
| Con la pieza, su primera entrada y la segunda | Entra las dos veces, con su misma cuenta |
| Otro Google con otro correo | No entra |
| Un Google con el correo de Ana, sin verificar | No entra |
| Otro Google que más tarde tiene el correo de Ana | No entra: ella ya tiene el suyo |
| Ana cambia el correo de su Google | Sigue entrando. Ni el registro ni el ERP se enteran del correo nuevo |

### Que el ERP atienda la invitación

| Qué se probó | Qué salió |
|---|---|
| Que el servidor del ERP vea quién es alguien sin cuenta, por Google | Ve su identificador y su correo verificado. No queda ninguna cuenta; sí la verificación gastada y el contador del día |
| Que nazca la sesión sin volver a Google, con la cuenta creada en el registro y la ficha ya recibida | Nace, y después la dueña entra a los dos sitios. La cuenta se creó a mano en el registro: el camino completo se prueba al construir |

### Lo que hay que cuidar

| Qué se probó | Qué salió |
|---|---|
| Agregarle a la copia de una dueña un segundo Google | **Entra otra persona como ella** |
| Una ficha con el Google de un intruso para una vendedora nueva | **El intruso entra.** El ERP ve que su correo es otro, y con eso se lo puede frenar |
| Escribir encima una copia vieja sin comparar números (a mano) | **Le devuelve el acceso** a quien se lo habían quitado |
| Un correo que pasó de una cuenta a otra, si llega primero la segunda | La base la rechaza: dos cuentas vivas no comparten correo |

### Cuánto pesa

Una ficha de prueba con 5 personas, sin locales ni plan, pesa 1,4 KB. Recibirla tarda unas
7 milésimas de segundo la primera vez y 1,4 si no cambió nada. Con 100 000 negocios y 5
cambios de personal al año en cada uno [HIPÓTESIS], es un cambio por minuto. Volver a pedir
las 100 000 serían unos 12 minutos de trabajo de la base, sin contar la red. Aunque la
ficha completa pese varias veces más, **el tamaño no decide nada aquí: decide la seguridad.**

### Lo que no se ensayó

- **Dos cosas a la vez.** La base de prueba tiene una sola conexión. Las carreras de «Lo
  que nunca debe pasar» se prueban con PostgreSQL de verdad al construir.
- **Google de verdad.** Que dé el mismo identificador de una persona a dos clientes se
  desprende de su documentación, que no lo dice con todas sus letras.
- **La red** entre los dos proyectos de Supabase: el del ERP todavía no existe.

## Un dato del código que simplifica la ficha

Hoy **ningún camino legítimo cambia el correo ni el Google de una cuenta viva**. Se buscó en
las migraciones y en los servidores: solo olvidar a la persona los vacía. Las rutas de la
librería que los cambiarían están apagadas. Queda abierta la que desune un Google
(`/unlink-account`): no sirve con uno solo, y se propone apagarla también.

Entonces, si una ficha trae otro correo para una dueña que ya entró, no hay nada que
confirmar: es una falla o un ataque. El día que exista «cambiar mi correo», empieza en el
ERP, con la sesión de la persona, y no llega por la ficha.

## Las siete decisiones

**La 1 y la 2 están tomadas: la opción A en las dos** (FA, 23-dic-2026). Las otras cinco, no.
Cada una dice qué se recomienda, qué se descarta y cuándo se rompe.

### 1. Qué le cree el ERP a una ficha

Quien tome el servidor de Talento puede escribir en el registro lo que quiera. Su ficha
llegaría igual que siempre.

| Opción | Se gana | Se paga |
|---|---|---|
| **A. La ficha quita sola y nunca da; con qué entra cada persona lo comprueba el ERP (recomendada)** | Quien tome Talento no entra a la caja de una tienda por su cuenta: haría falta que alguien de la tienda acepte a un desconocido. Tampoco puede devolverle el acceso a un despedido | A quien se sumó desde Talento, la dueña lo reconoce. Quien usa Google con un correo que no es de Gmail ni de una organización de Google entra con contraseña |
| B. Todo llega por la ficha, y los cambios delicados esperan a que la dueña los confirme | Es lo que decía la propuesta de las bases | La dueña confirma datos que no puede juzgar, como un identificador de Google. Si toca «Sí» por costumbre, entra el intruso |
| C. La ficha vale sola, y se avisa | Nada que construir | El aviso llega cuando el intruso ya entró |

**En la tienda:** si Rosa invita a Ana desde el sistema, no hay ninguna pregunta. Si Ana
llegó desde Talento, a Rosa le aparece su nombre y su correo, y la confirma.

**Cómo queda la A.** Lo que trae una ficha se separa en tres. Lo que no está en esta tabla
no se aplica, y avisa.

| Vale solo | Espera a que la tienda lo reconozca | No lo cambia ninguna ficha |
|---|---|---|
| El nombre o la razón social del negocio, y el nombre de un local o de una persona | Una persona nueva, o una que vuelve | El correo de quien ya está |
| Un local nuevo | Un rol que puede más, u otro local para alguien | Con qué Google entra |
| Quitarle el acceso, suspender o bajar de rol a alguien que no es la dueña principal | Otro dueño, o ceder el puesto principal | Quitarle el acceso a la dueña principal |
| | El plan, la situación tributaria, la hora de un local o un RUC por primera vez | El país, o un RUC que ya está puesto |
| | Que un local quede olvidado | Cerrar el negocio, quitarle el sistema, devolvérselo o ponerle una fecha de fin |
| | El tercer acceso quitado en un día, y los que siguen (también los puede soltar el equipo) | |

- **Espera solo esa parte, no la ficha entera.** Los accesos quitados se aplican primero.
  Así, un rol que el ERP todavía no conoce no detiene un despido.
- **Si el pedido salió del ERP, ya está reconocido.** El ERP anota a quién invitó la dueña,
  con qué correo, rol y local. Esa anotación sirve una sola vez, vence con la invitación y
  la anula cualquier corte. Si no, serviría para traer de vuelta a un despedido.
- **Reconoce quien ya puede dar ese rol** (RF-NEG-05), con su segundo paso, como hoy al dar
  un acceso. Nunca la persona beneficiada. A otro dueño, solo la dueña principal. «Un rol que
  puede más» se decide por sus permisos, no por su nombre.
- **Estrenar el segundo paso en el ERP pide probar otra vez quién es,** con Google o con un
  código a su correo, y le avisa. Hoy basta con una sesión abierta: Luis, en la computadora
  que Rosa dejó abierta, anotaría su propio teléfono y se daría acceso con otro correo.
- **El «Sí» vale para lo que se mostró:** esa cuenta, ese correo, ese rol y ese local. Si la
  ficha siguiente trae otra cosa, se vuelve a preguntar. La pregunta muestra el correo que el
  ERP ya conoce y, si el nombre cambió hace poco, el de antes. Si dos dueños responden
  distinto, gana el «No». El «No» se recuerda y se entrega al registro como un acceso quitado.
- **Las preguntas tienen un tope por tienda y por día.** Pasado el tope, suena la alarma en
  vez de cansar a la dueña hasta que diga que sí.
- **El identificador de la cuenta también lo dicta el registro.** Si ya existe en el ERP,
  manda el correo que el ERP guarda, nunca el de la ficha. En una invitación, tiene que ser
  nuevo o el de la sesión que la abrió. El del negocio, en una primera ficha, también es
  nuevo. Sin esto, un intruso haría pasar su invitación por la cuenta de Rosa.
- **La primera vez que alguien entra con Google,** el ERP anota ese Google solo si Google
  responde por ese correo, si es el autorizado y si la cuenta no tenía otro ni contraseña.
  Google responde por los de Gmail y los de sus organizaciones. De los demás dice que la
  propiedad «may have since changed» (documentación de Google, leída el 23-dic-2026): Luis
  pudo crear hace un año un Google con `ventas@tienda.com`. En esos casos se entra con
  contraseña, que pide un código a ese buzón.
- **Ni una ficha ni el reloj cierran una tienda.** Hoy el sistema de cada negocio puede
  llevar una fecha de fin, y el portero la compara con la hora en cada pedido. Si se cumple
  con el registro caído, la tienda se cierra sola esa noche. Se propone que el ERP avise y
  que un administrador lo confirme ahí. La brújula ya lo dice de quien no paga: «sigue
  vendiendo y viendo todo» (13).

Se rompe si: la dueña reconoce a quien no conoce. También queda en pie que quien tome
Talento quite accesos de a uno, cambie un nombre o esconda un despido hecho desde Talento.
Molesta, pero no entra: por eso un despido urgente se hace desde el sistema. Y si la única
dueña pierde para siempre su correo, no queda nadie adentro: cómo se recupera esa cuenta no
está escrito para el sistema nuevo, y es una función aparte.

### 2. Quién atiende la invitación de la dueña

| Opción | Se gana | Se paga |
|---|---|---|
| **A. El servidor del ERP, en app.coddvisor.com (recomendada)** | Una dirección y una entrada. El ERP ve por sí mismo quién es la dueña. Quien no usa Google elige su contraseña ahí mismo. Un segundo negocio se abre con la sesión que ya tiene | El ERP habla con el registro mientras ella espera, 3 segundos como máximo. Y le escribe un código a un correo que le dijo el registro: necesita su propio tope |
| B. Un servidor del registro, en su propia dirección | El ERP no llama al registro en ese momento. Es lo que recomendaba «Dar acceso» | Dos direcciones y dos entradas con Google. La dueña empieza en el servidor más expuesto, y quien no usa Google no puede abrir un segundo negocio |
| C. Dentro de Talento | No hay nada nuevo que publicar | Lo mismo que B, y además mezcla el sistema con los avisos de trabajo |

**En la tienda:** Rosa abre su invitación y queda adentro en un solo sitio. Si el registro
está caído ese día, lee que pruebe más tarde y que su invitación sigue valiendo.

La regla del paso 8 se cumple con la A: ningún pedido con la cookie del ERP llega a un
servidor del registro. Es el servidor del ERP el que pregunta, por detrás.

Lo que la A necesita para no abrir nada nuevo:

- **Quién abrió la invitación se guarda en el ERP** hasta que llega la ficha, atado a ese
  navegador y a esa invitación. Sirve una vez, y «Salir» lo borra. A los 30 minutos hay que
  volver a entrar, sin perder el negocio si ya nació.
- **Los códigos de invitación tienen su propio cupo,** aparte del de la entrada, y uno por
  invitación a la vez. Los correos que avisan de una pregunta sin responder tienen otro. Así,
  quien fabrique invitaciones o personas no gasta los correos con que entran las dueñas.
- **Cada primera ficha le avisa al equipo por correo,** desde el ERP, con el correo de la
  dueña principal, para compararlo con el pedido original. Hoy se esperan 16 al mes.

**El hueco que ninguna opción cierra:** quien tome el registro puede abrir una «Tienda Mery»
nueva a su nombre y sumar a Rosa. No toca ninguna tienda que ya existía, pero Rosa podría
vender meses en la de otro. Por eso el aviso al equipo, y por eso la pantalla le dice a
quien entra por primera vez quién es la dueña principal.

Se rompe si: cien personas abren invitaciones a la vez con el registro lento. Esas llamadas
usan sus propias conexiones, aparte de las de vender.

**La invitación es por ahora.** Al decidirla se preguntó por qué no abrir el sistema a todos.
Se deja con invitación mientras entran los primeros negocios, acompañados, y se abre a
cualquiera después (FA, 23-dic-2026). Por eso la puerta va donde se queda: ese día la dueña
llega al mismo sitio y ya no se le pide invitación. Lo que faltará entonces es el registro
sin invitación, con su freno contra robots, y volver a mirar los topes por día. Es otra
función.

Cambian «Dar acceso por invitación» y «Correo y contraseña», que hoy hacen elegir la
contraseña después. Ninguna de esas tareas está construida.

### 3. Cómo viaja

| Opción | Se gana | Se paga |
|---|---|---|
| **A. El ERP pregunta cada minuto, directo a la base del registro (recomendada)** | No pasa por el servidor de Talento: un aviso viral no la frena. El registro no guarda ninguna llave ni dirección del ERP | Un acceso quitado en Talento puede tardar un minuto. El ERP guarda una llave del registro |
| B. El ERP le pide la ficha al servidor de Talento | No hay un permiso nuevo en la base | Pasa por lo más expuesto y lo primero que se satura |
| C. Como la A, y además el registro avisa cuando hay novedades | Un acceso quitado llega en segundos | El ERP necesita una dirección abierta a internet, que cualquiera puede llamar mil veces |

**En la tienda:** si Rosa le quita el acceso a Luis desde el sistema, vale en el acto con
cualquiera de las tres. Si lo hace desde Talento, con la A tarda un minuto.

La propuesta de las bases hablaba de ese aviso. Se recomienda quitarlo: en el plazo de 5
minutos caben 4 preguntas fallidas seguidas, y lo que se pide desde el ERP se va a buscar en
el momento. Los trabajos que corren solos se despiertan hoy cada 5 minutos, y con ese paso
el plazo no se cumple: la ficha necesita su propio reloj de un minuto (paso 11).

**Lo que el plan no puede olvidar.** Sale de las revisiones, y cada punto nació de una
secuencia que rompía la primera versión:

- **El número es de cada negocio** y sube en la misma operación que hace el cambio. Se lee
  junto con el contenido, en una sola foto. Se confirma el número que traía la ficha, no el
  último. Un cambio en el nombre de una persona sube el número de todos sus negocios.
- **La ficha lleva una huella de su contenido.** El mismo número con otra huella no se
  aplica, y avisa.
- **Recibida no es aplicada.** El registro anota las dos cosas y qué parte espera. Talento
  dice «pendiente en el sistema» hasta que se aplica, no hasta que llega.
- **Primero se entrega y después se recoge.** El ERP deja los accesos que quitó y los
  olvidos que cumplió. Una parte que espera no detiene la entrega. Solo la detiene la señal
  de que una base volvió atrás.
- **Quitar un acceso tiene su propia puerta en el registro,** sin sesión ni versión, que se
  puede repetir. Anula las invitaciones que esa persona envió y las que recibió. Si el
  registro la rechaza, se detiene solo ese negocio, y avisa.
- **Aceptar una invitación espera a que el ERP vuelva a pasar,** un minuto más o menos. Así,
  con el registro recién levantado, el acceso quitado llega antes que la invitación que Luis
  dejó sin aceptar. Se paga con ese minuto, también para quien entra a Talento por un negocio
  que tiene el sistema. Si el ERP no pasa en 5 minutos, la aceptación vale solo en Talento, y
  un corte que llegue después la anula. En el ERP no se arriesga nada: la ficha nunca da.
- **Que alguien falte en una ficha no es un acceso quitado:** es una alarma. Y quitar el
  acceso a quien el registro ya no conoce no detiene nada: queda anotado.

**Cómo se nota que una base volvió atrás.** Cada intercambio deja una marca en las dos. El
ERP anota antes «voy por la 1 001» y después «1 001 hecha», y corre uno a la vez: así una
falla de red no parece una restauración. Si el registro recuerda una marca más vieja que la
última hecha, o una que el ERP nunca intentó, **se detienen las fichas y suena la alarma.** Se
compara antes de escribir nada, también al entregar, porque escribir encima borraría la
señal. Queda detenido hasta que lo suelte una persona. **Nada más ocurre solo:** cerrar las
sesiones de todas las tiendas lo ordena un administrador. Si fuera automático, quien tome
Talento lo provocaría escribiendo un número.

Se rompe si: se restauran las dos bases a la vez. Puede no notarse, y lo cubre la guía de
restauración, que siempre se sigue a mano.

**Las llaves con que el ERP habla con el registro.** Son tres permisos que no tocan ninguna
tabla: solo ejecutan una lista cerrada de puertas. Ven solo negocios que tienen el sistema, y
los siguen viendo hasta que el ERP confirme que lo perdieron.

| Permiso | Para qué | Qué haría quien lo robe |
|---|---|---|
| Leer | Traer las fichas | Ver quién trabaja en cada tienda, con su correo |
| Entregar | Dejar accesos quitados y olvidos cumplidos | Quitar accesos en Talento, hasta un tope que no cuenta los repetidos |
| Pedir | Abrir un negocio, invitar, cambiar un rol, sumar un local, cambiar los datos | Pedir todo eso en el registro. En el ERP esperaría a que la tienda lo reconozca |

Ninguna abre la caja de una tienda que ya existía. La de pedir puede abrir un negocio nuevo,
con el tope por día y el aviso al equipo de la decisión 2.

### 4. Los sellos de la copia

Es del cómo: no cambia nada que vea una tienda. La base pone a cada fila quién la escribió,
cuándo y qué versión es (BD-09).

| Opción | Se gana | Se paga |
|---|---|---|
| **A. La copia lleva sus propios sellos (recomendada)** | BD-09 no cambia. Dicen la verdad de esa base: cuándo llegó, y sin autor porque la trajo la ficha. Quitar un acceso en el ERP no es un caso especial | Quién y cuándo en el original se mira en el registro |
| B. Conservar la versión y la fecha, y el autor si viaja | Se ve lo mismo en las dos bases | Una puerta que escribe sellos a mano. Cuando el ERP quita un acceso, dos cambios distintos llevan el mismo número |
| C. Conservar todo, y copiar también a los autores | Ninguna fila sin autor | Llegan al ERP cuentas de gente que ya se fue, solo para firmar filas viejas |

El punto 1 de «La ficha» pedía la B. Se propone cambiarlo: el orden lo da el número de la
ficha. El número y la huella del original, y la versión de cada cuenta, van aparte de los
sellos. Una fecha que significa algo, como desde cuándo tiene el sistema, viaja como un dato.

Se rompe si: una pantalla usa la fecha del sello como fecha de ingreso de alguien.

### 5. Cómo cambia la regla 6 de BD-15

Es del cómo: no cambia nada que vea una tienda. La regla dice en qué base va cada tabla, y la
máquina la revisa en el texto de cada migración, que es un cambio de la base. **Se comprobó
corriéndola:** la puerta que recibe la ficha se rechaza en `migraciones-comun/` y en
`migraciones-gestion/`, porque la revisión lee también el cuerpo de cada función. En la
carpeta de la base pública pasa, pero ahí no llega al ERP. Tampoco hay dónde corregir, en las
dos bases, una función como la que quita un acceso.

| Opción | Se gana | Se paga |
|---|---|---|
| **A. Cuatro permisos, cada uno con su lista cerrada (recomendada)** | La ficha cabe y lo demás se sigue frenando | Cuatro listas que cuidar, que cambian a la vista |
| B. Que el ERP pueda llenar cualquier tabla de las cuentas | Un cambio de una línea | Una migración del ERP podría crear una cuenta o una dueña a mano |
| C. Dejar la regla y escribir la copia desde el servidor | No se toca la regla | El servidor tendría permiso directo sobre las cuentas, que es peor que una puerta |

Los cuatro permisos:

1. **Las puertas de la ficha.** Una lista dice qué función llena qué tablas de las cuentas,
   una por una. Viven en `migraciones-gestion/`, en su propio esquema (`ficha`, del ERP), y
   ninguna migración puede correrlas, ni la suya ni una posterior. Ninguna llena el equipo de
   Coddvisor ni las llaves del portero, y el Google lo escribe solo la que lo aprende al
   entrar. Una de ellas quita o suspende un acceso: la de identidad que hoy lo hace también
   lo devuelve, y en el ERP se cierra.
2. **Corregir lo que está en las dos.** Una migración común puede reemplazar una función de
   las cuentas que las dos bases ya tienen, aunque su cuerpo escriba en ellas. No puede crear
   una nueva así, correrla, ni reemplazar una que una sola de las bases ya cambió, como hará
   «Dar acceso» con `identidad.abrir_negocio`. La máquina lo deduce de las carpetas.
3. **Las tablas con copia.** `configuracion.situacion_tributaria` y
   `configuracion.situacion_de_la_empresa`, que todavía no existen, nacen una sola vez, en
   una común. Se corrige el plan de «Dar acceso», que las ponía solo en la pública.
4. **Las filas de los catálogos** que leen las dos bases van en una común, como ya van las de
   permisos: `identidad.regla`, `identidad.rol`, `identidad.rol_que_se_da`,
   `identidad.sesion_de_rol`, `identidad.sin_uso_permitido`, `configuracion.plan`,
   `configuracion.derecho` y `control.sistema_del_equipo`. Las situaciones tributarias, que
   son de cada país, las siembra el país en las dos bases.

**Su prueba.** Se ensayó el cambio, sin unir. Pasan 19 casos nuevos y las 53 pruebas de hoy
sobre destinos y carpetas, sin tocarlas. Se frena: la misma función con otro nombre; la
puerta en la común; una fila suelta junto a la puerta; la puerta que se corre en una
migración; la que llena algo que no está en su lista; la común que crea una función nueva que
llena las cuentas; la que reemplaza una que solo una base cambió; y la del ERP que llena un
catálogo.
Fallan, como deben, las 6 pruebas que exigen que `../bases/02-base-de-datos.md` diga lo mismo
que la lista: por eso el texto y el código van juntos, en el paso 12.

Cambian también BD-05 (sus puertas), BD-14 (el esquema `ficha` tiene su propio rol), BD-16
(las tablas de `ficha`) y la lista de lo que puede ser distinto entre las dos bases
(`paquetes/base/deriva.ts`), con una línea y su porqué por cada diferencia.

Se rompe si: alguien suma una tabla a la lista sin mirar qué permite. La lista cambia en una
solicitud que aprueba un administrador, y el revisor de la base la lee.

### 6. Qué queda de quien se va o pide que lo olviden

Hoy, a quien trabajó en un negocio no se le vacían el nombre ni el correo, aunque lo pida.

| Opción | Se gana | Se paga |
|---|---|---|
| **A. En dos partes (recomendada)** | Se vacían en las dos bases su correo, su Google, su contraseña y lo que abrió. Su nombre queda solo en el ERP, aparte de los libros, hasta un plazo, y después se vacía solo | Hace falta el plazo, que lo dice un abogado |
| B. Todo de inmediato | Lo más simple y lo más respetuoso | La dueña pierde quién abrió la caja a la que le faltan S/ 200 |
| C. Como hoy | Nada que construir | Alguien que pidió que lo olviden sigue en dos bases, con su correo |

**En la tienda:** Luis se fue en marzo y pide que lo olviden. Rosa todavía lee quién abrió la
caja del 3 de febrero. Coddvisor ya no tiene cómo escribirle a Luis, y él no puede entrar.

- **Lo de Talento se olvida siempre** (RF-TAL-16), aunque siga trabajando en una tienda. Su
  cuenta espera: el pedido queda anotado y se cumple solo cuando sale de la última.
- **Una dueña única** primero cede el puesto o cierra su negocio. La pantalla le dice cómo.
- **Sin que lo pida:** a los 30 días de dejar su último negocio del ERP, la copia vacía su
  correo y su Google. Se espera por quien vuelve en la campaña siguiente o salió por error.
  Si vuelve más tarde, se lo trata como a una persona nueva: vale el correo que la tienda
  reconoce ahora, porque el que el ERP guardaba ya está vacío.
- **Un olvido que llega poco después de un acceso quitado por la ficha** espera 7 días y avisa
  a la dueña. Si no, quien tome Talento le quitaría el acceso a una codueña y la vaciaría.
- **De muchos a la vez, o de una dueña principal,** lo mira antes el equipo, dentro de los 10
  días hábiles que cuenta el aviso de privacidad del sistema.
- **Las copias de respaldo** guardan lo olvidado hasta que vencen. El aviso lo dice, como el
  de Talento.
- **Quien nunca llegó a entrar** no se queda. Con «No la conozco» se vacían su nombre y su
  correo en ese momento, y queda solo su identificador, para no volver a preguntar. Si nadie
  responde, pasa lo mismo a los 30 días, solo en el ERP: en Talento sigue como estaba, y si
  Rosa la quiere en el sistema, la invita. La anotación de a quién invitó la dueña se vacía al
  aceptarse, cancelarse o vencer.

El plazo del nombre no se inventa aquí. Mientras el abogado no responda, no se vacía ningún
nombre. Para él: la Ley 27321 da 4 años desde el fin del trabajo para reclamar derechos
laborales (la cita `../talento/contenidos/negocios/planilla-o-recibo-por-honorarios.md`). El
artículo 43 del Código Tributario tiene también sus plazos, que nadie verificó aquí.

Se rompe si: el nombre se usa para algo más que decir quién hizo cada cosa.

### 7. Si el equipo de Coddvisor entra al ERP

| Opción | Se gana | Se paga |
|---|---|---|
| **A. Nadie del equipo, en el primer corte (recomendada)** | No existe esa puerta para nadie que la quiera forzar. Una ficha que traiga a alguien del equipo es una alarma | Para ayudar, el equipo mira la pantalla con la dueña. Se posterga RF-NEG-11, que hoy cierra la ola 0 |
| B. Una lista propia del ERP, que cambia con un cambio aprobado | El equipo entra sin depender del registro | Hay que construir ya cómo se entra, con qué permiso de la dueña y qué queda anotado: es RF-NEG-11 |
| C. Que el acceso llegue desde el registro y se confirme | Sirve lo que ya hace «Acceso entre sistemas» | Es el camino que más le conviene a quien tome Talento |

**En la tienda:** si Rosa pide ayuda un sábado, el equipo mira la pantalla con ella. Si ella
no está, nadie de Coddvisor puede entrar.

Con la A, el equipo ve las alarmas y las diferencias por correo y por un flujo que aprueba un
administrador. El registro de un flujo es público: lleva identificadores y cantidades, nunca
un nombre ni un correo, y queda anotado quién miró. Por ahí sale también la medición de
«Primeros pasos» (su T22). Esa medida es un libro y no se borra (BD-10). Se propone que el
equipo lea solo los últimos 2 años.

Se rompe si: con muchos negocios, mirar la pantalla con la dueña ya no alcanza. Ahí se
construye RF-NEG-11, con su propio plan.

## Los valores de trabajo

Son datos de Coddvisor: cambian sin tocar el programa.

| Qué | Valor |
|---|---|
| Cada cuánto pregunta el ERP | 1 minuto |
| Plazo de un acceso quitado en Talento (RNF-DIS-04) | 5 minutos |
| Sin una vuelta completa, suena la alarma | 5 minutos |
| Lo más que una pantalla espera al registro | 3 segundos |
| «Muchos a la vez» en un negocio | Desde la tercera persona en un día [HIPÓTESIS] |
| «Muchos a la vez» entre todos | 10 negocios, o 1 de cada 1 000 si es más, en una hora [HIPÓTESIS] |
| Negocios nuevos que acepta por día | 20 [HIPÓTESIS: hoy se esperan 16 al mes] |
| Códigos de invitación por día | 40 [HIPÓTESIS] |
| Preguntas a la dueña por tienda y por día | 10 [HIPÓTESIS] |
| Cuánto dura lo de quien abrió una invitación | 30 minutos |
| Cuánto espera ceder el puesto principal. Sin respuesta, sigue la principal del ERP | 7 días [HIPÓTESIS] |
| Cuánto espera un olvido que llega tras un acceso quitado por la ficha | 7 días [HIPÓTESIS] |
| Cuándo se vacían el correo y el Google de quien dejó su último negocio, y lo de quien nadie reconoció | 30 días |
| Negocio abierto en el que nadie entró: sale en la lista del equipo, que le escribe | 30 días |

## Los diez puntos de «La ficha», respondidos

| # | Qué quedaba abierto | Qué se propone |
|---|---|---|
| 1 | La base rechaza una cuenta sin alta y pisa sus sellos | La puerta de la ficha crea la cuenta sin alta, y nadie más. Los sellos, propios (decisión 4) |
| 2 | Quién escribe la empresa y el local en el ERP | Solo la puerta de la ficha. Hoy el servidor del sistema ya trae las rutas para invitar, cambiar un rol y aceptar una invitación, y su base deja usar esas puertas y la de sumar un local. Un local sumado ahí tendría ventas y el registro no lo conocería. Se cierran en el ERP, y las rutas se lo piden al registro. Quitar o suspender tiene su propia puerta |
| 3 | Qué viaja y para qué | La lista cerrada de abajo. No viajan el Google ni el segundo paso, que se anota otra vez en el ERP |
| 4 | El camino de vuelta de un acceso quitado | En el momento y, si no, en cada vuelta, antes de recoger. Tiene su propia puerta, y aceptar una invitación espera a esa vuelta (decisión 3) |
| 5 | Una persona en dos negocios | La ficha trae la versión de su cuenta, que se guarda aparte: una más vieja no pisa. Ninguna ficha dice en qué otro negocio trabaja |
| 6 | Restaurar una base | Se nota solo y se detiene; lo demás lo ordena una persona (decisión 3). Abajo, qué pasa en cada caso |
| 7 | El autor de cada fila | Vacío: la escribió la ficha (decisión 4). Los libros del ERP nacen ahí, con su propia gente |
| 8 | Con qué permiso lee, y cada cuánto | Tres permisos que solo ejecutan puertas, y no dan un negocio que solo está en Talento. Cada minuto (decisión 3). Su prueba usa dos negocios (RNF-SEG-01) |
| 9 | Quien tome el servidor de Talento | Decisiones 1 y 2. Reconoce quien ya puede dar ese rol, desde su sesión en el ERP y con su segundo paso |
| 10 | Olvidar a una persona | Decisión 6. El registro repite el pedido hasta que el ERP confirma. **El ERP necesita su propia lista de olvidados,** con su copia afuera: hoy su base retira la que había, y la de R21 es de Talento |

### Qué viaja

| Dato | Para qué lo usa el ERP |
|---|---|
| El negocio: su identificador y su nombre | Abrirlo y mostrar en cuál está |
| La empresa: país, RUC y razón social, si los tiene | Las reglas de su país y sus comprobantes |
| Cada local: su nombre y su hora. Si lo olvidaron, solo eso | Saber en qué local se vende y a qué día pertenece una venta. Un local olvidado se vacía también aquí (R21, su fila 35) |
| La situación tributaria, con sus fechas | Vender y anotar según lo que le toca a ese día (RF-TRI-02) |
| El plan ya resuelto, con sus fechas y si es el de fábrica | Con qué módulos y medios nace la tienda. Hoy ningún negocio tiene uno escrito |
| Desde cuándo tiene el sistema, con todos sus períodos | El sorteo de «Primeros pasos». Un fin no cierra nada solo |
| De cada persona que trabaja ahí: identificador, nombre, correo, rol, local, si es la dueña principal, si está suspendida y la versión de su cuenta | Que entre, que firme lo que hace, que la dueña la reconozca y que una copia vieja no pise |
| De quien salió: su identificador y que salió | Quitarle el acceso |
| El pedido de olvidar a alguien: su identificador | Cumplirlo y confirmarlo |

### Qué no viaja, y por qué

| Dato | Por qué |
|---|---|
| El Google de cada persona | Lo comprueba el ERP la primera vez que entra |
| La contraseña y el navegador reconocido | Viven solo en el ERP |
| El segundo paso | Quien tome Talento lo podría leer: no protegería nada |
| La dirección del local | Ninguna función la usa todavía, y puede ser la casa de la dueña. Viaja cuando lleguen los comprobantes |
| La foto | Ninguna pantalla del ERP está planeada para usarla |
| Los correos de las invitaciones pendientes | La persona todavía no trabaja ahí. Los que envió la dueña desde el sistema, el ERP ya los sabe |
| El nombre de quien se fue antes de que el negocio tuviera el sistema | No vendió nada ahí |
| Quién del equipo dio el acceso, y quién escribió cada fila | El ERP no los necesita |
| Nada de Talento ni de la comunidad | No es del ERP |

El ERP no guarda la ficha tal como llegó: guarda lo que aplicó, su número y su huella. Las
alarmas llevan identificadores. Cada reconocimiento guarda quién y cuándo. Todo eso entra al
inventario de datos personales (RNF-PRI-06).

**A la persona se le avisa antes.** La invitación y el aviso de Talento dicen que, si el
negocio usa el sistema, su nombre y su correo se copian ahí. La primera vez que entra ve el
aviso del sistema, y queda anotada su versión. Si basta con avisar, lo dice el abogado.

### Qué pasa al restaurar

- **El registro volvió a ayer.** Se detienen las fichas y suena la alarma; las tiendas siguen
  y quitar un acceso vale ahí en el acto. Una persona del equipo ve la lista de diferencias y
  suelta la entrega: el ERP vuelve a entregar todos sus accesos quitados, que se pueden
  repetir sin daño. **Lo que está quitado en cualquiera de las dos queda quitado.** A quien se
  sumó después de esa hora, el ERP lo conserva y el equipo le pide a la dueña que lo invite
  otra vez. Después, los números del registro siguen por encima del último que vio el ERP, y
  el ERP olvida las versiones de cuenta que guardaba, para que un nombre corregido llegue.
- **El ERP volvió atrás.** Las tiendas esperan hasta terminar esto: se cierran todas las
  sesiones, se corre `identidad.pedir_codigo_a_todos`, se piden todas las fichas y vuelven los
  accesos quitados que ya se habían entregado, sin contar para el freno de «muchos a la vez».
  Lo quitado en los últimos 2 minutos, que no llegó a ninguna de las dos, se pierde: el equipo
  les avisa a las dueñas que revisen a su gente. Si en ese momento el registro también está
  caído, un administrador decide si abre sin las fichas.
- **En los dos casos,** antes de abrir se pasa otra vez la lista de olvidados de esa base.

## Lo que dejó el paso 8, respondido

| Qué quedaba abierto | Qué se propone |
|---|---|
| Qué servidor atiende `/acceso` y con qué sesión | El del ERP, sin sesión hasta que nace el negocio (decisión 2) |
| Cómo sabe la entrada del ERP que hay una invitación, y qué ve la dueña mientras espera | Pregunta al registro solo cuando quien entró no tiene negocio, 3 segundos como máximo. Quien ya tiene negocio no espera nada. Lo normal es que entre directo. Si su negocio nació y la ficha no llegó, lee que su tienda se está preparando |
| Cómo entra la primera dueña | El ERP la ve entrar con sus propios ojos, o le envía un código a su correo. La primera ficha vale sola solo para ella, y solo si su cuenta es nueva en el ERP o es la de su sesión. Los demás esperan a que ella los reconozca |
| Que viajen el plan, los nombres y la situación tributaria | Sí. Una **primera** ficha sin país o sin local no se acepta. El plan llega ya resuelto |
| Desde cuándo tuvo el sistema | Viaja, con todos sus períodos y sin quién se lo dio |
| El nombre de quien ya no trabaja | No viaja si se fue antes. Si estaba en el ERP, se queda hasta su plazo (decisión 6) |
| El original del tiempo de sesión de cada negocio | En el ERP. No viaja |
| Sembrar la caja de un local nuevo | El servidor que recibe la ficha, en la misma operación: o llega el local con su caja, o no llega. En la primera ficha siembra también los medios, los módulos y los tiempos |
| Si el equipo entra al ERP, y cuánto se guarda la medida | Decisión 7 |
| La hora de cada sede, con su historia | El registro guarda la hora de hoy, que también usa Talento. **La historia va en una tabla del ERP,** no de las cuentas como decía el punto: un cambio rige desde el día siguiente al que llega ahí, y esa fecha solo la sabe él. La dueña la cambia desde su panel, que se lo pide al registro. El Perú tiene una sola hora: puede esperar al segundo país |
| Cómo recibe el ERP las filas de los catálogos | En una migración común (decisión 5). Un rol o un plan que el ERP no conoce espera, y suena la alarma |
| En qué carpeta nace la puerta de la ficha, y cómo se corrige una función de las cuentas | `migraciones-gestion/` y `migraciones-comun/`, con la decisión 5 |
| Desde dónde se envían las invitaciones | Siguen en el registro. Quien lo tome ya podría crear una invitación y hacer que salga; mudar el envío llevaría al ERP correos de gente que todavía no está. Se cuida con una llave que solo envía, desde un subdominio que nunca manda códigos |
| «Su tienda está lista» y cuántas primeras fichas por día | El correo queda solo para cuando la ficha tarda. Se aceptan 20 por día; las demás esperan y suena la alarma |
| Cerrar lo abierto en Talento al cambiar la contraseña | Va por el camino de vuelta, en el momento o en la vuelta siguiente: «unos minutos después» es verdad |
| Una segunda invitación sin Google | Entra al sistema con su contraseña y abre la invitación con esa sesión (decisión 2) |
| Un negocio abierto sin Google cuya dueña nunca creó su contraseña | Con la decisión 2 pasa solo si algo se cayó en ese segundo, y se arregla pidiendo un código en la entrada. Si a los 30 días nadie entró, sale en la lista del equipo |

## Lo que nunca debe pasar

El plan hace que la base lo impida, no que el programa se acuerde.

1. Una persona con acceso, con un rol mayor o con acceso devuelto, sin que nadie de adentro
   lo reconociera. Única excepción: la primera dueña.
2. Un acceso quitado en el ERP que vuelve por una ficha, vieja o nueva. Lo único que se
   puede perder es lo de los últimos 2 minutos, si se restaura el ERP.
3. Un Google puesto por una ficha, o dos en la misma cuenta.
4. Una primera ficha que se une a la cuenta de otra persona.
5. Una tienda cerrada por una ficha o por una fecha.
6. Un negocio en el ERP sin dueña principal, o con dos, ni por un instante. Si cada base
   tiene una distinta y nadie responde en 7 días, vale la del ERP y el equipo corrige el
   registro.
7. Un número más bajo que pisa a uno más alto, o el mismo número con otro contenido.
8. Un local sin su caja, si el negocio vende.
9. En el ERP, un negocio que solo está en Talento, o una persona, un local o un rol que el
   registro no conoce. Única excepción: lo que el registro perdió al volver atrás, mientras
   se repone.
10. Un dato de un negocio en la ficha de otro.
11. Alguien olvidado que vuelve, o un olvido que se cumplió en una base y se perdió para la
    otra.

**Lo que se prueba con dos cosas a la vez:** la misma ficha dos veces; una ficha leída antes
de quitar un acceso y aplicada después; aceptar una invitación mientras se quita a quien la
aceptó; dos dueños que responden distinto; una respuesta mientras llega otra ficha con otro
rol; la invitación abierta en dos equipos; dos fichas que traen a las mismas dos personas; un
correo o un RUC que pasa de una a otra, si llega antes la segunda; y un corte de red entre
las dos anotaciones de una vuelta.

## Lo que cambia en otros documentos si se aprueba

Se corrigen al aprobar esta propuesta, antes del plan.

- `bases-por-producto.md`: en «La ficha», el aviso de novedades y los puntos 1 y 9; la fila
  de BD-09 en «Las reglas que cambian»; y la hora de la sede.
- `../modulos/identidad.md`: estrenar el segundo paso pide probar otra vez quién es.
- `../bases/02-base-de-datos.md`: BD-05, BD-14, la regla 6 de BD-15 y BD-16. BD-09 ya no
  cambia.
- `../requerimientos/RNF-DIS.md`: RNF-DIS-04 suma dos casos (una ficha que cierra el negocio
  y una fecha de fin que se cumple con el registro caído) y cambia dos: el Google nunca llega
  por la copia, en vez de esperar a que se confirme; y un acceso quitado no vuelve por una
  ficha ni después de que el registro lo confirme.
- `../requerimientos/RF-NEG.md`: RF-NEG-01 y RF-NEG-02 (cuándo se elige la contraseña),
  RF-NEG-03 (cuándo nace la caja) y RF-NEG-11 (se posterga; también
  `../bases/07-primer-alcance.md`).
- `../talento/RF-TAL.md`: RF-TAL-16 (la cuenta se olvida sola al salir del último negocio).
- `2026-12-12-dar-acceso-por-invitacion`: decisión 6, la carpeta de la situación tributaria,
  T16, T28, T29 y T34 a T36. Y su especificación: la gente que ya tenía el negocio en
  Talento entra al sistema cuando la dueña la reconoce, no sola.
- `2026-12-12-correo-y-contrasena`: parte 1 de su especificación, decisión 18, T10, T18 y T32.
- `2026-12-10-semana-del-negocio`: su decisión 3, «En qué base vive» y T33.
- `2026-12-11-primeros-pasos-y-avisos`: T22, por un flujo y no por un panel.
- `aviso-de-privacidad-del-sistema.md`, el aviso de Talento, `banco-de-datos-personales.md`,
  `../consultas/datos-personales.json` y `../consultas/destinatarios.json`: lo que viaja, con
  su para qué. El lugar de `coddvisor-gestion` en ese inventario se enciende en el paso 11,
  con su país y su región.

## De dónde sale

Un ensayo en dos bases locales, el código de `main`, los trece planes que corrigió el paso 8
y la propuesta de las bases. Lo escribió Claude en una sesión del 23-dic-2026, con la
consulta del arquitecto.

Seis revisiones independientes leyeron la primera versión: la base, la seguridad, los datos
personales, los estados imposibles junto con las carreras, las reglas del proyecto junto con
la persona sin contexto, y un verificador que repitió el ensayo. Cambiaron gran parte del
texto. Lo más grave: la primera versión dejaba que quien tomara Talento hiciera pasar su
invitación por la cuenta de una dueña, o que un despedido volviera después de que el registro
confirmara el corte. De ahí salió la regla de la decisión 1: una ficha quita, nunca da.

Tres de ellas leyeron también la versión corregida. Encontraron dos caminos para entrar a una
tienda que ya existía sin que alguien de ahí lo acepte: estrenar el segundo paso en una
computadora abierta, y ceder el puesto principal cuando la dueña no responde. Con eso, y con
los casos en que gente legítima se quedaba afuera, se hizo esta versión, que ya no volvieron
a leer.
