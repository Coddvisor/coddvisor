# Propuesta: la ficha, entre el registro de cuentas y el ERP

Estado: **propuesta, sin aprobar**. Es del 23-dic-2026 y es el paso 9 de
`bases-por-producto.md`. No es código: el ensayo que cuenta se hizo en una computadora,
con bases de prueba, y no se unió.

Lo que hace la función, dicho para una tienda, está en su especificación:
`../funciones/2026-12-23-la-ficha-del-negocio/especificacion.md`. Aquí va lo que la
sostiene: qué se ensayó, las siete decisiones que faltan y la respuesta a cada punto que
la propuesta de las bases dejó abierto.

Dos nombres se repiten. **El registro** es la base pública
`coddvisor-talento-comunidad`, donde nacen las cuentas, los negocios y sus accesos. **El
ERP** es el sistema de gestión, con su propia base, `coddvisor-gestion`.

## En corto

- **El ensayo salió bien.** Una cuenta que nace en el registro puede vivir también en el
  ERP con el mismo identificador. Con ella se entra con Google y con la contraseña que
  existe solo en el ERP, también con el registro apagado. No hay que rediseñar el paso.
- **La idea que ordena todo:** la ficha dice **quién trabaja** en una tienda. **Con qué
  entra** cada persona lo comprueba el ERP por su cuenta y no lo cree de nadie. Así,
  quien tome el servidor de Talento no entra a ninguna caja.
- **La invitación de la dueña la atiende el ERP,** no un servidor del registro. Se ensayó
  y resuelve de una vez cinco de los puntos abiertos.
- **La regla 6 de BD-15 frena hoy a la ficha.** Se comprobó corriéndola, y también se
  probó cómo cambiarla sin abrir la puerta a nada más.
- **Faltan siete decisiones.** Están abajo, cada una con su recomendación.

## El ensayo

**Con qué.** Better Auth 1.7.30, Drizzle 0.45.4, PGlite 0.4.6 y Node 26.14.0, en `main`
(`b46509e1`), el 23-dic-2026. Dos bases locales con todas sus migraciones, la pública y la
del ERP; el mismo servidor de identidad del repositorio montado una vez como Talento y
otra como el sistema, cada uno con su secreto y su cookie; y el Google falso de las
pruebas. Ninguna base real se tocó. El código no se une.

### Una cuenta en dos bases

| Qué se probó | Qué salió |
|---|---|
| Entrar al ERP con Google sin tener copia | `sin_acceso`. No queda ni cuenta ni sesión |
| Copiar la cuenta con su mismo identificador | **La base la rechaza** si no hay un alta permitida (`CV039`). Con ella, entra |
| Conservar la versión, la fecha y el autor del original | **No se conservan.** Se pidió versión 41 del 2-ene-2026 y quedó versión 1 del día del ensayo, sin autor |
| Crearla con la propia librería, con el identificador puesto | Se puede. Por su camino normal, el sistema lo impide, como debe |
| Entrar al ERP con Google, ya con la copia | Entra, con el mismo identificador. La sesión nace con su sistema y sus 12 horas, y el portero le abre su negocio |
| Entrar con una contraseña que existe solo en el ERP | Entra, con la misma sesión. Sin acceso a ningún negocio, `sin_acceso`. En el registro esa ruta responde 404 y la tabla no existe |
| Usar la cookie de una base en la otra | No abre nada, en ninguno de los dos sentidos |
| Entrar con el registro **apagado** | Entra de las dos formas |
| Dar de baja a un cajero con la puerta que ya existe, solo con la base del ERP | Vale desde el pedido siguiente |
| Lo que la librería escribe en la cuenta al entrar | Nada: ni la cuenta ni su Google cambian de versión |
| La persona cambia el correo de su Google | Sigue entrando con su misma cuenta. Ni el registro ni el ERP se enteran del correo nuevo |

### Lo que el ensayo mostró que hay que cuidar

| Qué se probó | Qué salió |
|---|---|
| Agregarle a la copia de una dueña un segundo Google | **Entra otra persona como ella** |
| Una ficha con el Google de un intruso para una vendedora nueva | **El intruso entra**, aunque el correo sea el de ella |
| Una ficha vieja que llega tarde, sin comparar números | **Le devuelve el acceso** a quien se lo habían quitado |
| Un correo que pasó de una cuenta a otra, si llega primero la segunda | La base la rechaza: dos cuentas vivas no comparten correo |
| Copiar el autor de una fila cuando esa persona no está en el ERP | La base la rechaza |

### Que el ERP atienda la invitación

| Qué se probó | Qué salió |
|---|---|
| Que el servidor del ERP vea quién es alguien sin cuenta, por Google | Ve su identificador y su correo verificado. No queda nada guardado en ninguna base |
| Que el registro cree la cuenta con eso, la ficha llegue y nazca la sesión | La dueña queda adentro **con una sola entrada de Google**. Después entra a los dos sitios |
| Comparar el correo que dio Google con el que se autorizó | Frena al intruso de la tabla de arriba |

### Cuánto pesa

Una ficha de 5 personas pesa 1,4 KB. Recibirla tarda 7 milésimas de segundo la primera
vez y 1,4 si no cambió nada. Con 100 000 negocios y unos 5 cambios de personal al año en
cada uno, es un cambio por minuto en promedio. Volver a pedir las 100 000 serían unos 12
minutos de trabajo de la base, sin contar la red. **El tamaño no decide nada aquí: decide
la seguridad.**

### Lo que no se ensayó

- **Dos cosas a la vez.** La base de prueba tiene una sola conexión. Las carreras de «Lo
  que nunca debe pasar» se prueban con PostgreSQL de verdad al construir.
- **Google de verdad.** Que dé el mismo identificador de una persona a los dos clientes
  sale de su documentación.
- **La red** entre los dos proyectos de Supabase, que todavía no existen.

## Un dato del código que simplifica la ficha

Hoy **ningún camino legítimo cambia el correo ni el Google de una cuenta que ya existe**.
Se buscó en las migraciones y en los servidores: solo olvidar a la persona los vacía. Las
rutas de la librería que los cambiarían están apagadas.

Entonces, si una ficha trae otro correo para una dueña que ya entró, no hay nada que
confirmar: es una falla o un ataque. No hace falta construir una pantalla para aprobarlo.
El día que exista «sumar Google a una cuenta» o «cambiar mi correo», empieza en el ERP,
con la sesión de la persona, y no llega por la ficha.

## Las siete decisiones

Cada una dice qué se recomienda, qué se descarta y cuándo se rompe. **Ninguna está
tomada.**

### 1. Qué le cree el ERP a una ficha

Quien tome el servidor de Talento puede escribir en el registro lo que quiera.

| Opción | Se gana | Se paga |
|---|---|---|
| **A. La ficha dice quién trabaja; con qué entra, lo comprueba el ERP (recomendada)** | Quien tome Talento no entra a ninguna caja. El Google de cada persona ni siquiera viaja. En lo normal nadie confirma nada, porque el ERP ya sabe a quién invitó la dueña | A quien se sumó desde Talento, alguien de adentro lo reconoce con un toque |
| B. El Google viaja, y todo cambio espera a que la dueña lo confirme | Es lo que decía la propuesta de las bases | La dueña confirma datos que no puede juzgar, como un identificador de Google. Si toca «Sí» por costumbre, entra el intruso |
| C. La ficha vale sola, y se avisa | Nada que construir | El aviso llega cuando el intruso ya entró |

**Cómo queda la A.** El ERP separa lo que trae cada ficha en tres:

| Vale sola | Espera a que alguien de adentro lo reconozca | No la cambia ninguna ficha |
|---|---|---|
| El nombre del negocio y el de una persona | Una persona nueva | El correo de quien ya está |
| Un local nuevo, o los datos de uno | Un rol que puede más, u otro local para alguien | Con qué Google entra |
| El plan y la situación tributaria | Otro dueño, o ceder el puesto de dueña principal | El país, y un RUC que ya está puesto |
| Quitarle el acceso o bajarle el rol a alguien que no es la dueña principal | Quitarles el acceso a muchos a la vez | Quitarle el acceso a la dueña principal, o el sistema al negocio |

- **Si el pedido salió del ERP, ya está reconocido.** Cuando la dueña invita a Ana desde
  el sistema, el ERP anota a quién, con qué correo, rol y local. Si la ficha trae
  exactamente eso, vale sola.
- **La primera vez que alguien entra,** el ERP compara el correo verificado que le da
  Google con el que se autorizó adentro, y guarda él mismo ese Google. Desde entonces lo
  reconoce por su identificador, nunca por el correo. Si no coincide, le envía un código
  al correo autorizado.
- **La primera ficha de un negocio** no tiene a nadie adentro que la reconozca. Vale sola
  para la dueña principal, y solo si el ERP la acaba de ver entrar por su invitación
  (decisión 2). Todos los demás esperan a que ella los reconozca.
- **Lo que una ficha no puede cambiar no se aplica, y suena la alarma del equipo.** La
  tienda sigue con lo que tenía.
- **Quitarle el sistema a un negocio** no llega por la ficha: lo hace un administrador en
  el ERP, con un cambio aprobado.

Se rompe si: la dueña reconoce a alguien que no conoce. La pantalla le muestra el nombre,
el correo y el rol, y «No la conozco» avisa al equipo. También queda en pie que quien tome
Talento quite accesos de a uno, cambie un nombre o esconda un despido hecho desde Talento:
molesta, pero no entra. Por eso un despido urgente se hace desde el sistema.

### 2. Quién atiende la invitación de la dueña

| Opción | Se gana | Se paga |
|---|---|---|
| **A. El servidor del ERP, en app.coddvisor.com (recomendada)** | Una sola dirección y una sola entrada. El ERP ve por sí mismo quién es la dueña, y se cierra el hueco de la primera ficha para quien usa Google. Quien no usa Google puede elegir su contraseña ahí mismo. Un segundo negocio se abre con la sesión que ya tiene | El servidor del ERP habla con el registro mientras ella espera, con un permiso que solo abre esas puertas y un límite de 3 segundos |
| B. Un servidor del registro, en su propia dirección | El ERP no llama al registro en ese momento. Es lo que recomendaba «Dar acceso» | Dos entradas con Google y dos direcciones. La dueña empieza en el servidor más expuesto. Sigue abierto el hueco de la primera ficha, y quien no tiene Google no puede abrir un segundo negocio |
| C. Dentro de Talento | No hay nada nuevo que publicar | Lo mismo que B, y además mezcla el sistema con los avisos de trabajo |

La regla del paso 8 se cumple con la A: **ningún pedido con la cookie del ERP llega a un
servidor del registro.** Es el servidor del ERP el que pregunta, por detrás.

Lo que resuelve la A, de lo que estaba abierto: con qué sesión mira la dueña su invitación
(ninguna: el ERP guarda por 30 minutos, firmado, quién es, y eso no abre nada más); qué ve
mientras espera (lo normal es que entre directo); cómo sabe la entrada que hay una
invitación (pregunta el mismo servidor); la segunda invitación sin Google; y el negocio
abierto sin Google cuya dueña nunca creó contraseña, que casi deja de existir porque el
código y la contraseña van antes de que nazca el negocio.

Se rompe si: el registro está caído el día que una dueña abre su invitación. Lee que hoy
no se puede y que su invitación sigue valiendo. O si cien personas abren invitaciones a la
vez con el registro lento: por eso esas llamadas tienen su propio límite, aparte de las
conexiones con que se vende.

Si se aprueba, cambian «Dar acceso por invitación» (decisión 6, T28, T34 y T35) y «Correo y
contraseña» (decisión 18, T10, T18 y T32), que hoy hacen elegir la contraseña después.
Ninguna de esas tareas está construida.

### 3. Cómo viaja

| Opción | Se gana | Se paga |
|---|---|---|
| **A. El ERP pregunta cada minuto, directo a la base del registro, con un rol que solo ejecuta unas puertas (recomendada)** | No pasa por el servidor de Talento: un aviso viral no la frena. El registro no guarda ninguna llave ni dirección del ERP | Un corte hecho en Talento puede tardar un minuto. El ERP guarda una llave del registro |
| B. El ERP le pide la ficha al servidor de Talento | No hay un rol nuevo en la base | Pasa por lo más expuesto y lo primero que se satura |
| C. Como la A, y además el registro toca un timbre | Un corte llega en segundos | El registro necesita una dirección del ERP abierta a internet, que cualquiera puede tocar mil veces |

La propuesta de las bases hablaba del timbre. Se recomienda quitarlo: en el plazo de 5
minutos caben 4 preguntas fallidas seguidas, y lo que se pide desde el ERP se va a buscar
en el momento, sin esperar el minuto.

**Cómo se numera.** Cada negocio tiene su número, que sube con cada cambio suyo. El
registro anota además qué número confirmó el ERP, y manda los negocios en que los dos no
coinciden. Así no hay un contador de todos los negocios que pueda saltarse uno cuando dos
cambios se guardan a la vez. Y Talento sabe qué decir: mientras no coincidan, «pendiente en
el sistema».

**En cada vuelta, primero se entrega y después se recoge.** El ERP deja los accesos que
quitó y los olvidos que cumplió, y recién entonces pide lo nuevo. Un corte también se
intenta entregar en el momento.

**Una invitación espera a que el ERP haya pasado.** Con el registro recién levantado, un
cajero despedido podría aceptar una invitación vieja antes de que llegue el corte. Por eso
el registro no acepta invitaciones de un negocio del ERP si hace más de 5 minutos que el
ERP no pasa. Cuando pasa, deja primero los cortes.

**Cómo se nota solo que una base volvió atrás.** En cada vuelta, el ERP deja anotado en el
registro el número de la vuelta, y lo guarda también en su base. Si en la siguiente el
registro recuerda una vuelta más vieja, al registro lo restauraron. Si recuerda una más
nueva que la del ERP, el restaurado es el ERP. Nadie tiene que acordarse de avisar.

Se rompe si: una base se restaura a una hora posterior a la última vuelta, menos de un
minuto. En ese caso no se perdió nada que la otra tuviera.

### 4. Los sellos de la copia

La base pone a cada fila quién la escribió, cuándo y qué versión es (BD-09).

| Opción | Se gana | Se paga |
|---|---|---|
| **A. La copia lleva sus propios sellos (recomendada)** | BD-09 no cambia. Los sellos dicen la verdad de esa base: cuándo llegó, y sin autor porque la trajo la ficha. Quitar un acceso en el ERP no es un caso especial. No viaja nadie que ya no trabaja ahí | Quién y cuándo en el original se mira en el registro |
| B. Conservar la versión y la fecha, y el autor si viaja | Se ve lo mismo en las dos bases | Una puerta que puede escribir sellos a mano. Cuando el ERP quita un acceso, la versión deja de coincidir con la del original |
| C. Conservar todo, y copiar también a los autores | Ninguna fila sin autor | Llegan al ERP cuentas de gente que ya se fue, solo para firmar filas viejas |

El punto 1 de «La ficha» y la tabla de reglas de la propuesta de las bases pedían la B. Se
propone cambiarlo: el orden lo da el número de la ficha, no la versión de cada fila. Si una
pantalla necesita «trabaja aquí desde», esa fecha viaja como un dato.

Se rompe si: el ERP cambia un rol comparando la versión de su copia con la del original.
Por eso, para dar o cambiar un acceso, la pantalla lee del registro en ese momento, que de
todos modos hace falta.

### 5. Cómo cambia la regla 6 de BD-15

La regla dice en qué base va cada tabla y la revisa la máquina en el texto de cada
migración. **Se comprobó corriéndola:** una puerta que recibe la ficha se rechaza en
`migraciones-comun/` y en `migraciones-gestion/`, porque la revisión lee también el cuerpo
de cada función. En la carpeta de la base pública pasa, pero ahí no llega al ERP. Tampoco
hay dónde corregir, en las dos bases, una función como la que quita un acceso.

| Opción | Se gana | Se paga |
|---|---|---|
| **A. Cuatro permisos, cada uno con su lista cerrada (recomendada)** | La ficha cabe y lo demás se sigue frenando | Cuatro listas que cuidar, que cambian a la vista |
| B. Que el ERP pueda llenar cualquier tabla de las cuentas | Un cambio de una línea | Una migración del ERP podría crear una cuenta o una dueña a mano |
| C. Dejar la regla y escribir la copia desde el servidor | No se toca la regla | El servidor tendría permiso directo sobre las cuentas, que es peor que una puerta |

Los cuatro permisos:

1. **La puerta de la ficha.** Solo las funciones de una lista cerrada, en su propio esquema
   (`ficha`, del ERP), llenan tablas de las cuentas desde `migraciones-gestion/`. La misma
   migración no puede correrlas.
2. **Corregir lo que está en las dos.** Una migración común puede reemplazar una función de
   las cuentas que las dos bases ya tienen, aunque su cuerpo escriba en ellas. No puede
   crear una nueva así, ni correrla.
3. **Las tablas con copia.** Las dos de la situación tributaria
   (`configuracion.situacion_tributaria` y `configuracion.situacion_de_la_empresa`) nacen
   una sola vez, en una común. Todavía no existen: se corrige el plan de «Dar acceso», que
   las ponía solo en la pública.
4. **Las filas de los catálogos** que leen las dos bases (`identidad.regla`,
   `identidad.rol`, `identidad.rol_que_se_da`, `identidad.sesion_de_rol`,
   `identidad.sin_uso_permitido`, `configuracion.plan` y `configuracion.derecho`) van en una
   común, como ya van las de permisos.

**Su prueba.** Se hizo un ensayo del cambio, sin unir. Pasaron 12 casos nuevos y las 53
pruebas de hoy, sin tocarlas. Se frena: la misma función con otro nombre; la puerta en la
común; una fila suelta junto a la puerta; la puerta que se corre en la misma migración; la
que llena algo de Talento o un catálogo; la común que crea una función nueva que llena las
cuentas; la que llena una situación tributaria; y la del ERP que llena un catálogo. El
cambio va con el código del paso 12, con su texto en `../bases/02-base-de-datos.md`.

Además, BD-16 suma a sus listas las tablas del esquema `ficha`, y BD-05, su puerta.

Se rompe si: alguien suma una función a la lista sin mirar qué escribe. La lista cambia en
una solicitud que aprueba un administrador, y el revisor de la base la lee.

### 6. Qué queda de quien se va o pide que lo olviden

Hoy, a quien trabajó en un negocio no se le vacían el nombre ni el correo, aunque lo pida:
los libros del negocio lo nombran.

| Opción | Se gana | Se paga |
|---|---|---|
| **A. En dos partes (recomendada)** | Al pedirlo se vacían, en las dos bases, su correo, su Google, su contraseña y lo que abrió. Su nombre queda solo en los negocios donde trabajó, hasta un plazo, y después se vacía solo | Hace falta el plazo, que lo dice un abogado |
| B. Todo de inmediato | Lo más simple y lo más respetuoso | La dueña pierde quién abrió la caja a la que le faltan S/ 200 |
| C. Como hoy | Nada que construir | Alguien que pidió que lo olviden sigue en dos bases, con su correo |

Con la A, además: a los 30 días de dejar su último negocio del ERP, aunque no lo pida, la
copia vacía su correo y su Google, que ahí ya no sirven para nada.

El plazo del nombre no se inventa aquí. Para el abogado: la Ley 27321 da 4 años desde el
fin del trabajo para reclamar derechos laborales, y el Código Tributario (artículo 43)
habla de 4 años, o 6 si no se declaró. Son referencias que nadie verificó en esta
propuesta.

Se rompe si: la persona pide que la olviden mientras todavía trabaja en una tienda. No se
puede: primero sale de ahí, y la pantalla se lo dice.

### 7. Si el equipo de Coddvisor entra al ERP

| Opción | Se gana | Se paga |
|---|---|---|
| **A. Nadie del equipo, en el primer corte (recomendada)** | No existe esa puerta para nadie que la quiera forzar. Una ficha que traiga a alguien del equipo es una alarma | Para ayudar a una dueña, el equipo mira con ella su pantalla |
| B. Una lista propia del ERP, que cambia con un cambio aprobado | El equipo entra sin depender del registro | Hay que construir ya cómo se entra, con qué permiso y qué queda anotado. Eso es RF-NEG-11, que pide permiso de la dueña |
| C. Que el acceso llegue desde el registro y se confirme | Sirve lo que ya hace «Acceso entre sistemas» | Es el camino que más le conviene a quien tome Talento |

Con la A, la medición de «Primeros pasos» (su T22) no se lee desde un panel: la saca un
flujo que aprueba un administrador, con seudónimos, como las otras lecturas de una base
real. Se propone guardar esa medida 2 años, para comparar un año con el anterior.

Se rompe si: con muchos negocios, mirar la pantalla con la dueña ya no alcanza. Ahí se
construye RF-NEG-11, con su propio plan.

## Los valores de trabajo

Son datos de Coddvisor: cambian sin tocar el programa. Los marcados son una estimación que
se corrige con los primeros negocios.

| Qué | Valor |
|---|---|
| Cada cuánto pregunta el ERP | 1 minuto |
| Plazo de un acceso quitado en Talento (RNF-DIS-04) | 5 minutos |
| Sin una vuelta completa, suena la alarma | 5 minutos |
| Lo más que una pantalla espera al registro | 3 segundos |
| «Muchos a la vez» en un negocio | 3 personas en un día [HIPÓTESIS] |
| «Muchos a la vez» entre todos | 10 negocios con accesos quitados en una hora [HIPÓTESIS] |
| Negocios nuevos que acepta por día | 20 [HIPÓTESIS: hoy se esperan 16 al mes] |
| Cuánto recuerda el ERP quién abrió una invitación | 30 minutos |
| Cuándo se vacían el correo y el Google de quien dejó su último negocio | 30 días |
| Cuánto se guarda la medida de «Primeros pasos» | 2 años |

## Los diez puntos de «La ficha», respondidos

| # | Qué quedaba abierto | Qué se propone |
|---|---|---|
| 1 | La base rechaza una cuenta sin alta y pisa sus sellos | La puerta de la ficha crea la cuenta sin alta, y nadie más. Los sellos, propios (decisión 4) |
| 2 | Quién escribe la empresa y el local en el ERP | Solo la puerta de la ficha. Las de identidad que hoy abren un negocio o suman un local dejan de poder usarse en el ERP: ahí lo piden al registro |
| 3 | Qué viaja y para qué | La lista cerrada de abajo. No viajan el Google ni el segundo paso, que se anota otra vez en el ERP |
| 4 | El camino de vuelta de un acceso quitado | En el momento y, si no, en cada vuelta, antes de recoger. Una invitación espera a que el ERP haya pasado (decisión 3) |
| 5 | Una persona en dos negocios | De ella solo cambia su nombre por la ficha, y se compara la versión de su cuenta: la atrasada no pisa. Ninguna ficha dice en qué otro negocio trabaja |
| 6 | Restaurar una base | Se nota solo, por el número de la vuelta (decisión 3). Abajo, qué pasa en cada caso |
| 7 | El autor de cada fila | Vacío: la escribió la ficha (decisión 4). En un libro no hay nada que vaciar, porque los libros del ERP nacen ahí con su propia gente |
| 8 | Con qué rol lee, y cada cuánto | Un rol sin permiso sobre ninguna tabla, que ejecuta una lista cerrada de puertas. Solo dan negocios que tienen el sistema: uno que solo está en Talento no sale nunca. Cada minuto |
| 9 | Quien tome el servidor de Talento | Decisiones 1 y 2 |
| 10 | Olvidar a una persona | Decisión 6. El registro repite el pedido en cada vuelta hasta que el ERP confirma. La lista de olvidados está en las dos bases y en la lista de afuera de R21 |

### Qué viaja

| Dato | Para qué lo usa el ERP |
|---|---|
| El negocio: su identificador, su nombre y si está activo | Abrirlo y mostrar en cuál está |
| La empresa: país, RUC y razón social, si los tiene | Las reglas de su país y sus comprobantes |
| Cada local: su nombre, su hora y su dirección, si la tiene | Saber en qué local se vende y a qué día pertenece una venta |
| La situación tributaria, con sus fechas | Vender y anotar según lo que le toca a ese día |
| El plan, con sus fechas | Con qué módulos y medios nace la tienda |
| Desde cuándo tiene el sistema, con todos sus períodos | Abrir el negocio, y el sorteo de «Primeros pasos» |
| De cada persona que trabaja ahí: identificador, nombre, correo, rol, local y si es la dueña principal | Que entre, que firme lo que hace y que la dueña la reconozca |
| De quien salió: su identificador y que salió | Quitarle el acceso |

### Qué no viaja, y por qué

| Dato | Por qué |
|---|---|
| El Google de cada persona | Lo comprueba el ERP la primera vez que entra |
| La contraseña y el navegador reconocido | Viven solo en el ERP |
| El segundo paso | Quien tome Talento lo podría leer: no protegería nada |
| La foto | Ninguna pantalla del ERP la usa |
| Los correos de las invitaciones pendientes | La persona todavía no trabaja ahí. Los que envió la dueña desde el sistema, el ERP ya los sabe |
| El nombre de quien se fue antes de que el negocio tuviera el sistema | No vendió nada ahí. A quien ya estaba en el ERP no se le borra el nombre al salir (decisión 6) |
| Quién del equipo dio el acceso | Es una persona del equipo, y el ERP no la necesita |
| Quién escribió cada fila | Decisión 4 |
| Nada de Talento ni de la comunidad | No es del ERP |

### Qué pasa al restaurar

- **El registro volvió a ayer.** El ERP lo nota en la vuelta siguiente, deja de recibir
  fichas y avisa. Las tiendas siguen. Una persona del equipo ve la lista de diferencias,
  y **lo que está quitado en cualquiera de las dos queda quitado** hasta que se resuelva.
  Después, los números del registro siguen por encima del último que vio el ERP.
- **El ERP volvió atrás.** Se cierran todas las sesiones, se corre
  `identidad.pedir_codigo_a_todos` y se piden todas las fichas otra vez. Los accesos
  quitados que ya se habían entregado vuelven desde el registro. Lo quitado en los últimos
  minutos, que no llegó a ninguna de las dos, se pierde: el equipo les avisa a las dueñas
  que revisen a su gente. Es el límite que ya dice la propuesta de las bases, 2 minutos.
- **En los dos casos,** antes de abrir se pasa otra vez la lista de olvidados.

## Lo que dejó el paso 8, respondido

| Qué quedaba abierto | Qué se propone |
|---|---|
| Qué servidor atiende `/acceso` y con qué sesión | El del ERP, sin sesión hasta que nace el negocio (decisión 2) |
| Cómo sabe la entrada del ERP que hay una invitación | Pregunta al registro solo cuando quien entró no tiene negocio, con 3 segundos de límite. Quien ya tiene negocio no espera nada. Si el registro no responde, lee cómo pedir acceso y que pruebe más tarde |
| Cómo entra la primera dueña | El ERP la ve entrar con sus propios ojos. Si no usa Google, con un código a su correo. Ese correo lo dice el registro: es el único hueco que queda, y solo abre un negocio nuevo y vacío |
| Que viajen el plan, los nombres y la situación tributaria | Sí. Una primera ficha sin plan, sin país o sin local no se acepta |
| Desde cuándo tuvo el sistema | Viaja, con todos sus períodos y sin quién se lo dio |
| El nombre de quien ya no trabaja | No viaja si se fue antes. Si estaba en el ERP, se queda hasta su plazo (decisión 6) |
| El original del tiempo de sesión de cada negocio | En el ERP. No viaja |
| Sembrar la caja de un local nuevo | El servidor que recibe la ficha, en la misma transacción: o llega el local con su caja, o no llega. En la primera ficha siembra también los medios, los módulos y los tiempos |
| Si el equipo entra al ERP | Decisión 7 |
| La hora de cada sede, con su historia | El registro guarda la hora de hoy, que también usa Talento. **La historia la guarda el ERP:** el cambio rige desde el día siguiente a que llega ahí, y esa fecha solo la sabe él. No hace falta una tabla en las cuentas. La dueña la cambia desde su panel, que se lo pide al registro. El Perú tiene una sola hora: puede esperar al segundo país |
| Cómo recibe el ERP las filas de los catálogos | En una migración común (decisión 5). Una ficha con un rol o un plan que el ERP no conoce espera, y suena la alarma |
| En qué carpeta nace la puerta de la ficha | `migraciones-gestion/`, con la decisión 5 |
| Desde dónde se envían las invitaciones | Siguen en el registro. Quien lo tome ya podría crear una invitación y hacer que salga; mudar el envío llevaría al ERP correos de gente que todavía no está. Se cuida con una llave que solo envía, desde un subdominio que nunca manda códigos |
| Cuántas primeras fichas por día | 20. Las demás esperan y suena la alarma |
| Cerrar lo abierto en Talento al cambiar la contraseña | Va por el camino de vuelta, en el momento o en la vuelta siguiente: «unos minutos después» es verdad |
| Una segunda invitación sin Google | Entra al sistema con su contraseña y abre la invitación con esa sesión (decisión 2) |
| Un negocio abierto sin Google cuya dueña nunca creó su contraseña | Con la decisión 2 pasa solo si algo se cayó en ese segundo, y se arregla pidiendo un código en la entrada. Si a los 30 días nadie entró, sale en la lista del equipo |

## Lo que nunca debe pasar

El plan hace que la base lo impida, no que el programa se acuerde.

1. Un negocio en el ERP sin dueña principal, sin plan, sin país o sin local.
2. Un local en el ERP sin su caja, si el negocio vende.
3. Una persona con acceso a la que nadie de adentro reconoció, salvo la primera dueña.
4. Un Google puesto en el ERP por una ficha, o dos en la misma cuenta.
5. Un acceso quitado en el ERP que vuelve por una ficha, vieja o nueva.
6. Un número de ficha más bajo que pisa a uno más alto.
7. En el ERP, un negocio que solo está en Talento.
8. Un olvido que se cumplió en una base y se perdió para la otra.

**Lo que se prueba con dos cosas a la vez:** la misma ficha dos veces; una ficha mientras
la dueña quita ese acceso; aceptar una invitación mientras se quita a quien la aceptó; dos
dueños que responden distinto sobre la misma persona; y la invitación abierta en dos
equipos.

## Lo que cambia en otros documentos si se aprueba

- `bases-por-producto.md`: el punto 1 (los sellos), el timbre, la fila de BD-09 en «Las
  reglas que cambian» y la hora de la sede.
- `../bases/02-base-de-datos.md`: la regla 6 de BD-15, BD-05 y BD-16. BD-09 ya no cambia.
- `2026-12-12-dar-acceso-por-invitacion`: decisión 6, la carpeta de la situación
  tributaria, T28, T34 y T35. Y su especificación: la gente que ya tenía el negocio en
  Talento entra al sistema cuando la dueña la reconoce, no sola.
- `2026-12-12-correo-y-contrasena`: decisión 18, T10, T18 y T32.
- `2026-12-10-semana-del-negocio`: T33, la historia de la hora es del ERP.
- `2026-12-11-primeros-pasos-y-avisos`: T22, por un flujo y no por un panel.
- `banco-de-datos-personales.md`, `datos-personales.md` y
  `../consultas/destinatarios.json`: lo que viaja, con su para qué.

Se corrigen al aprobar esta propuesta, antes del plan.

## De dónde sale

Un ensayo en dos bases locales, el código de `main`, los trece planes que corrigió el paso
8 y la propuesta de las bases. Lo escribió Claude en una sesión del 23-dic-2026, a pedido
de la fundadora.
