# Propuesta: identidad y membresía

Estado: **propuesta para aprobar**. No es código, migración ni contratación.
Es el documento corto que pide la decisión D26 del informe fundacional (la
número 26, sobre quién entra al sistema) antes de crear las tablas de
personas. También lo pide la entrega 2 de
[un-solo-comienzo.md](un-solo-comienzo.md), que construyó el portero. Las
tablas, las pantallas y los cambios del portero llegan después, cada uno en su
solicitud y con sus pruebas.

Los datos de Supabase, OWASP, NIST y el reglamento de la Ley 29733 se
revisaron el 26 de noviembre de 2026 contra sus textos oficiales. Lo que es
una interpretación o no se pudo confirmar se marca como tal.

## Palabras que se usan abajo

| Palabra | Qué quiere decir |
|---|---|
| Negocio | El cliente de Coddvisor: quien paga. Puede tener varias empresas, con o sin RUC, y cada empresa varios locales. En la base se llama `tenant` |
| Cuenta | La persona que entra a Coddvisor, con su correo. Una sola por persona |
| Membresía | El permiso de una cuenta para entrar a un negocio. Una por cada negocio |
| Rol | Lo que la persona hace en el negocio. El dueño puede dar tres: dueño, vendedor y contador. El sistema pone otros dos: soporte y automático |
| Pase | Lo que recibe la persona al entrar y muestra en cada pedido. Técnicamente, un token que firma Supabase |
| Verificación en dos pasos | Además de la contraseña, un código de seis dígitos que muestra una app del celular y cambia cada 30 segundos |
| Servicio | Los programas de Coddvisor que atienden los pedidos: el panel (las pantallas del ERP) y la ventanilla (la puerta por donde la caja sube sus ventas) |
| Portero | La pieza de la base que abre un solo negocio en cada operación, si el servicio lo pidió con su firma ([entrega-2-portero.md](entrega-2-portero.md)) |
| Puerta | Una función de la base que es el único camino para hacer algo delicado |
| Sello | Quién y cuándo hizo cada cambio. La base lo pone sola en cada fila |
| Plano de control | Las pocas tablas que no son de ningún negocio. Ninguna tabla de un negocio puede enlazarse con ellas |
| Celda | Un grupo de negocios que vive en una misma base. Hoy hay una sola |
| Seguridad por fila | La regla de la base que esconde las filas de los demás negocios |
| Supabase, OWASP, NIST | Supabase es el servicio donde vive la base y que maneja las cuentas. OWASP y NIST publican guías de seguridad |

## En corto

- **Una persona tiene una sola cuenta para todo Coddvisor.** Un contador con
  cuarenta clientes entra una vez y elige el negocio.
- **Lo que la persona puede hacer en cada negocio vive dentro de ese
  negocio**: su membresía y su rol. Afuera solo queda un índice de a qué
  negocios puede entrar.
- **Cada cambio queda sellado con la membresía**, no con la cuenta.
- **Se entra con correo y contraseña, o con la cuenta de Google.** Contadores,
  soporte y el personal de Coddvisor hacen además la verificación en dos pasos
  al entrar, con una app gratuita del celular. El dueño la usa para lo grave
  (sumar o quitar personas y roles) y, desde que inscribe su app, cada vez que
  entra. Una cuenta con app nunca entra con un solo paso. (Cambio del
  28-nov-2026, decisión del fundador: antes el dueño la hacía siempre al entrar.
  Decisión 8 ter.)
- **Cualquiera puede abrir su negocio solo**, con su cuenta de Google o con su
  correo, pero nadie lo abre sin probar que el correo es suyo, y nadie entra a
  un negocio ajeno sin aceptar la invitación con ese mismo correo.
- **En la caja sin internet, cada vendedor usa un PIN de 6 dígitos** que marca
  una vez en cada caja. Sirve para separar a los compañeros de turno, no
  contra el robo de la caja: contra el robo protege el servidor.
- **El soporte de Coddvisor entra solo con el permiso del dueño**, por poco
  tiempo, y la base no le deja cambiar nada si el dueño no lo autorizó.

## El problema

Hoy la base sabe separar un negocio de otro (el portero), pero no sabe quién
es nadie. Falta decidir qué es una persona, cómo prueba quién es y qué puede
hacer adentro. Y hay que decidirlo antes de la primera tabla, porque el sello
se copia en cada fila para siempre.

| Quién | Qué necesita |
|---|---|
| **El dueño** | Entrar desde su celular o su computadora, ver todo su negocio, invitar a su gente y a su contador |
| **El vendedor** | Vender en la caja aunque se caiga el internet, y cambiar de turno con otro vendedor en la misma caja |
| **El contador** | Atender muchos negocios con una sola cuenta, sin que un cliente vea nada de otro |
| **El soporte de Coddvisor** | Ayudar a un cliente sin tener una llave maestra que abra todos los negocios |

## Lo que ya está decidido

- **D26**: la persona separada del aparato, una membresía por negocio, la
  identidad en un solo proveedor, el soporte con membresía temporal y la
  verificación en dos pasos para quien maneja más riesgo.
- **D28** (la decisión 28, sobre la seguridad de la caja): la marca del aparato
  en cada comando, el bloqueo tras cinco intentos y la baja a distancia.
- **El portero**: una firma del servicio que vale dos minutos abre un solo
  negocio por transacción. Hoy acepta una persona **o** una caja.
- **Las reglas de la base**: ninguna tabla de un negocio se enlaza con el
  plano de control (regla BD-03), y la aplicación no puede leer ese plano.
- **Supabase Auth** es el proveedor de cuentas, tratado como pieza
  reemplazable. La API de datos de Supabase queda apagada.
- **El primer alcance**: dueño, vendedor y contador. Los roles a medida, para
  después.

## Las decisiones

Cada decisión dice qué se descartó y en qué caso deja de valer («Se rompe
si»). Los detalles técnicos van en letra de lista, para quien lo programe.

### 1. Una cuenta por persona, afuera de los negocios

La cuenta vive en el plano de control, en `control.cuenta`: el identificador
que le da Supabase, su correo y su nombre (marcados como datos personales) y
su estado. Al lado, `control.acceso` es un índice: «esta cuenta tiene esta
membresía en este negocio, que vive en esta celda». No guarda roles.

- **Se descartó** una cuenta por negocio: el contador tendría cuarenta
  contraseñas.
- **Se rompe si** algún día cada celda tiene su propio Supabase: la misma
  persona tendría varias cuentas. Las cuentas quedan en un solo proyecto, y
  todas las celdas aceptan su pase.

> **Nota del 20-dic-2026:** el «se rompe si» de arriba llega con el ERP, que va
> en su propio proyecto (`bases-por-producto.md`). La cuenta original sigue en un
> solo lugar, y el ERP guarda una copia con el mismo identificador. El pase de
> Supabase que describe esta página era el de la entrada vieja: el sistema nuevo
> usa sesiones propias (`../modulos/identidad.md`).

### 2. La membresía vive dentro del negocio, y la aplicación no la puede cambiar

El informe ponía la membresía afuera de los negocios. Desde afuera no se puede
atar un rol a una empresa o a un local, porque la regla BD-03 lo prohíbe. Por
eso esta propuesta la pone adentro, como ya recomendó la entrega 2, en un
módulo nuevo, `identidad`:

| Tabla | Qué guarda |
|---|---|
| `identidad.membresia` | La cuenta, el estado (pendiente, activa, suspendida o de baja), desde cuándo vale (`vigente_desde_en`), cuándo vence (`vence_en`), quién la dio y por qué |
| `identidad.asignacion` | Qué rol tiene esa membresía, en toda la empresa o en un local |
| `identidad.rol`, `identidad.permiso`, `identidad.permiso_de_rol` | Catálogos: los roles, sus permisos y si exigen dos pasos. El código pregunta por el permiso, nunca por el nombre del rol. Desde el 28-nov-2026 también qué permiso es grave (`identidad.permiso.es_grave`), y en `identidad.recordatorio_de_app`, con su fecha, cada cuántos días se le recuerda a cada rol inscribir su app (decisión 8 ter) |

Así una persona puede ser dueña de una empresa y vendedora en un local de
otra, dentro del mismo negocio.

> **Nota del 26-nov-2026, decisión del fundador:** una asignación también puede
> valer en **todo el negocio** (sin empresa ni local), incluidas las empresas y
> los locales que se creen después. Así el dueño que funda un negocio, que nace
> sin empresas, ya tiene su rol. Un local se nombra siempre con su empresa. Está
> en la migración `20261126190000_rol_en_todo_el_negocio.sql` y en
> `arquitectura/bases/02-base-de-datos.md`.

- **La aplicación solo puede leer** la membresía y la asignación. Las escribe
  una sola puerta de identidad. Si no, un error en el servicio podría
  reactivar una membresía suspendida o darle a alguien el rol de dueño.
- **La membresía es la verdad y el índice es una copia.** No se pueden escribir
  las dos en una sola operación, porque el índice está afuera y algún día en
  otra base. La puerta deja anotado el cambio, un trabajo lo copia al índice,
  se puede repetir sin duplicar, y otro trabajo revisa que coincidan.

  > **Nota del 26-nov-2026, decisión del fundador:** el índice guarda también
  > una **copia de los roles**, solo para mostrar. La lista «¿A qué negocio
  > entra?» dice con qué rol entra la persona a cada negocio, y leerlo adentro
  > costaría abrir cada negocio: una consulta por negocio, en funciones con poco
  > tiempo. Un contador con 40 negocios tiene que ver su lista rápido. Por eso
  > `control.acceso.rol_codigos` guarda los códigos de los roles vigentes, que
  > las puertas copian en la misma transacción igual que el estado. La copia
  > **nunca decide nada y puede ir atrasada**: lo que deja entrar y lo que deja
  > hacer sigue decidiéndose adentro, con el portero e `identidad.asignacion`.
  > Está en la migración `20261126230000_rol_en_el_indice.sql` y en
  > `arquitectura/bases/02-base-de-datos.md`.

- **Se descartó** la membresía afuera: no se podría atar un rol a un local.
- **Se rompe si** la aplicación puede escribir en estas tablas. Eso necesita
  una clase de tabla nueva, de solo lectura para la aplicación: es un cambio de
  la regla BD-05.

### 3. El sello guarda la membresía

`creado_por` y `actualizado_por` de cada fila, y el autor de cada comando de la
caja, guardan la membresía, no la cuenta.

- **Se descartó** guardar la cuenta: el mismo identificador del contador
  aparecería en los libros de cuarenta negocios, y no se podría olvidar a una
  persona en un negocio sin tocar los libros, que no se editan.
- **Se rompe si** se publica el contrato de la caja (las reglas con que la caja
  manda sus ventas) con otro significado. Sigue en borrador, y su campo
  `autor.usuario_id` pasa a llamarse `membresia_id` en la entrega que lo cambie.

### 4. Cómo se abre un negocio

En palabras simples: en cada pedido, el sistema revisa que el pase sea válido,
que esa persona tenga permiso en ese negocio y que haya hecho el segundo paso
si su rol lo pide. Si algo falla, no abre nada.

Para quien lo programe:

1. El servicio verifica el pase con la llave pública de Supabase, solo con el
   algoritmo ES256, y revisa quién lo emitió, para quién y cuándo vence.
2. Pregunta al índice por la membresía de esa cuenta en el negocio pedido. La
   puerta que lee el índice exige una firma del servicio sobre la cuenta y el
   negocio, y devuelve solo esa membresía: nunca listas ni correos.
3. Firma con el portero: la cuenta, la membresía, el negocio y el nivel de
   verificación del pase.
4. El portero comprueba la firma, abre el negocio y recién ahí comprueba la
   membresía, porque antes la seguridad por fila no se la deja ver. Exige que
   sea de esa cuenta, de ese negocio, que esté activa y no haya vencido, y que
   el nivel sea `aal2` si algún rol de esa membresía pide dos pasos o, desde el
   28-nov-2026, si la cuenta ya tiene su app anotada. Si algo no cuadra, lanza
   un error que deshace todo. Guarda el nivel, para lo grave.
5. Ya adentro, el servicio comprueba el permiso de la operación. Si el permiso
   es grave, la puerta exige además que el negocio se haya abierto con `aal2`
   (decisión 8 ter).

El negocio activo no va dentro del pase: viaja en cada pedido y se comprueba
cada vez. Así el contador cambia de negocio sin volver a entrar.

- **Se descartó** guardar el negocio y el rol dentro del pase. Sería una pieza
  más que mantener. Y un rol cambiado tardaría hasta una hora en notarse.
- **Se rompe si** el portero no puede leer la membresía. Para eso entra
  `identidad.membresia` en su lista cerrada, con permiso sobre el esquema
  `identidad`: es un cambio de BD-05.

### 5. Cerrar una sesión corta de verdad

Un pase de Supabase vale una hora y el servicio no le pregunta a Supabase en
cada pedido. Para que cerrar sesión, cambiar la contraseña o suspender a alguien
tenga efecto enseguida:

- `control.cuenta` guarda desde cuándo se revocaron sus pases, y el servicio
  rechaza todo pase emitido antes.
- El servicio lleva una lista de sesiones cerradas y la consulta en cada pedido.
- Se revoca el secreto antiguo de firma del proyecto (HS256), para que no
  sirva para fabricar pases.

### 6. La caja abre con el aparato y con el vendedor

Hoy el portero acepta una persona o una caja. Se agrega una tercera forma:
**la caja con su vendedor**, para que el sello diga quién vendió. Las dos
formas de hoy siguen iguales.

Al subir una venta hecha sin internet, el servicio revisa al vendedor:

- que su membresía sea de ese negocio y tenga un rol en ese local;
- que estuviera activa a la hora de la venta, sin fiarse solo del reloj de la
  caja: la hora que vale es la de la última sincronización que el servidor vio;
- que el comando venga encadenado con el anterior de esa caja.

Si algo falla, la venta se guarda pero no suma a la caja ni descuenta el stock
hasta que el dueño la revise. Para eso el portero, en esta forma, solo exige
que la membresía exista en el negocio, aunque ya esté de baja: si no, las
ventas de un vendedor dado de baja quedarían trabadas en la caja.

- El sello guarda además que el autor llegó por la caja con PIN. El PIN se
  comprueba en la caja, no en el servidor, y eso tiene que quedar a la vista.
- Un lote con cambios de turno se aplica por tramos de un mismo vendedor, cada
  uno en su transacción, revisando la cadena entre tramos.
- **Se descartó** dejar el sello vacío y guardar al vendedor solo en el
  comando: cada consulta de quién vendió tendría que buscarlo aparte.
- **Se rompe si** se cambian las formas actuales del portero en vez de agregar
  una nueva.

### 7. Los trabajos automáticos tienen su propia membresía

Los envíos a SUNAT, los recordatorios y los cierres no los hace una persona.
Cada negocio nace con una **membresía automática**. En los sellos aparece como
«Coddvisor (automático)».

- La abre una forma propia del portero, que solo acepta membresías de rol
  automático y solo la puede pedir el programa de los trabajos de fondo, con su
  propia llave de firma. El programa que atiende a las personas no puede.
- Cada trabajo nace de una tarea anotada dentro del negocio, con la persona que
  lo originó. El portero comprueba que el negocio firmado sea el de esa tarea.
- El rol automático no puede tocar membresías ni roles, ni leer datos
  personales, ni exportar.
- **Se descartó** abrir el negocio sin persona ni caja: el sello quedaría vacío
  y no se distinguiría de un error.
- **Se rompe si** esta membresía recibe algún día una cuenta o una contraseña.

### 8. Cómo se entra al panel

- **Con correo y contraseña de al menos 15 caracteres**, que puede ser una
  frase. Es lo que piden NIST y OWASP cuando la contraseña va sola, y en
  Supabase el mínimo es uno para todas las cuentas. No se piden combinaciones
  raras, se deja pegarla desde un gestor de contraseñas y se compara con las
  contraseñas filtradas conocidas, que Supabase hace en su plan Pro.
- **O con la cuenta de Google** («Continuar con Google»), sin contraseña en
  Coddvisor. Ocho de cada diez celulares en el Perú son Android, así que casi
  todos los dueños ya tienen una. Es una forma más de entrar, no la única:
  correo y contraseña quedan para quien no tiene Gmail o no quiere usarlo. Lo
  que pide la decisión 8 bis está más abajo.
- **El segundo paso al entrar lo exige el rol**: contador, soporte y personal de
  Coddvisor. Es un dato del catálogo de roles, no una regla en el código. Se hace
  con una app de códigos (TOTP), que Supabase incluye sin costo. (Cambio del
  28-nov-2026, decisión 8 ter: el dueño sale de esta lista. Lo usa para lo
  grave y, desde que inscribe su app, al entrar: toda cuenta con app entra con
  los dos pasos, tenga el rol que tenga.)
- **El vendedor no usa segundo paso.** Es una excepción escrita a propósito:
  vende en la caja con su PIN y en el panel solo ve lo que su rol le deja. Para
  la guía ASVS 5.0 de OWASP, en su nivel 2, es un desvío documentado. Se revisa
  si el vendedor llega a ver datos delicados.
- **El segundo paso se inscribe al crear la cuenta**, antes de entrar por
  primera vez a un negocio con un rol que lo pide. Inscribir o borrar un
  celular pide el segundo paso y avisa por correo. (Cambio del 28-nov-2026,
  decisión 8 ter: ya no se inscribe al crear la cuenta. El dueño abre su
  negocio y trabaja sin él, y el inicio le recuerda «Proteja su negocio», con
  «Protegerlo ahora» y «Más tarde». El contador lo inscribe antes de entrar
  por primera vez a un negocio, porque su rol lo pide. El aviso por correo
  espera al correo propio.)
- **Coddvisor da diez códigos de respaldo** de un solo uso, porque Supabase no
  los da. Se recomienda además inscribir dos celulares.

| Rol | Tiempo máximo de la sesión | Se cierra sin uso tras |
|---|---|---|
| Dueño, contador, soporte | 24 horas | 1 hora |
| Vendedor | 30 días | 7 días |

Los tiempos son datos. Supabase solo admite uno para todo el proyecto, así que
los aplica el servicio en cada pedido, con la regla más estricta del rol del
negocio que se abre.

- **La sesión va en una cookie** del navegador que el código de la página no
  puede leer (`__Host-`, `HttpOnly`, `Secure`, `SameSite`). El servicio revisa
  el origen de todo pedido que cambia algo. No hay cliente de Supabase en el
  navegador: todo pasa por el servicio.
- **Olvidar la contraseña no salta el segundo paso.** Los mensajes no dicen si
  una cuenta existe: «El correo o la contraseña no coinciden».
- **Se descartó** el segundo paso por SMS: cuesta unos 75 USD al mes más cada
  mensaje y es vulnerable al robo del chip.
- **Se descartó** entrar con las llaves de acceso del celular (passkeys),
  aunque NIST pide ofrecer al menos una forma de entrar que no se pueda robar
  con una página falsa, y el código de la app sí se puede. En Supabase siguen
  experimentales y no dicen si cuentan como segundo paso. Decisión del
  fundador del 26 de noviembre de 2026: no se comprometen por ahora.
- **Se rompe si** la cookie del panel sirve para mandar ventas: la caja usa su
  propia llave, nunca la cookie.

### 8 bis. Entrar con Google

Decisión del fundador del 26 de noviembre de 2026. Condiciones:

- **Cualquiera puede abrir su negocio con Google**, sin esperar invitación
  (decisión del fundador del 26 de noviembre de 2026). Google ya comprobó que el
  correo es de esa persona, así que nadie puede crear una cuenta con el correo
  de otro. Para eso se enciende el registro de Supabase y se pone una barrera
  propia: el hook que corre antes de crear una cuenta deja pasar solo las altas
  con Google que vienen del botón «Abrir su negocio», y niega las demás. Las
  altas con correo siguen yendo por el servicio, como dice la decisión 10.
- **Las mismas protecciones que el alta con correo**: prueba de que no es un
  robot, límites por día, y el negocio nace en prueba y no emite ante SUNAT
  hasta validarse.
- **No reemplaza el segundo paso.** Para Supabase, entrar con Google vale lo
  mismo que una contraseña (`aal1`): el dueño y el contador igual escriben el
  código de su app. El segundo paso que la persona tenga en su cuenta de
  Google no se ve desde Coddvisor. (Cambio del 28-nov-2026, decisión 8 ter: el
  contador igual escribe el código; el dueño, si su cuenta ya tiene app y
  siempre para lo grave.)
- **La persona se reconoce por su identificador de Google** (`sub`), que no
  cambia, y no por el correo, que sí puede cambiar.
- **La confirmación de correo de Supabase queda encendida.** Si se apaga,
  Supabase trata todo correo como verificado y alguien podría adueñarse de una
  cuenta uniéndole una identidad ajena. La unión manual de identidades, que
  Supabase tiene en prueba, queda apagada.
- **Solo se pide nombre y correo** (`openid`, `email`, `profile`). Nunca su
  Gmail ni su Drive. La pantalla dice, en trato de usted, qué recibe Coddvisor
  y que Google no ve sus ventas.
- **El canje se hace en el servidor** (el flujo PKCE), como el resto de la
  sesión. El botón de un toque de Google, que corre en el navegador, queda para
  después.
- **Google revisa la marca antes de publicar**: pide la página de inicio y la
  política de privacidad en `coddvisor.com` y el dominio verificado. No se
  encontró un costo publicado.
- **Si la persona pierde su cuenta de Google**, entra con su correo por la
  recuperación de la decisión 9. Si su empresa la da de baja en Google, eso no
  cierra su sesión en Coddvisor: la corta el dueño quitando la membresía.
- **El envío de datos al extranjero se comunica** a la autoridad de datos
  personales, como pide el art. 21.2 del reglamento de la Ley 29733. Ya hacía
  falta por Supabase; Google se suma al mismo aviso.

- **Se rompe si** el hook deja pasar altas que no son con Google, o si una
  persona invitada no puede aceptar entrando con Google. Las dos cosas se
  prueban antes en el proyecto de pruebas.

  > **Nota del 26-nov-2026 (proveedor de cuentas real):** el gancho no puede
  > saber de qué botón viene un alta por el pedido: su documentación dice que
  > recibe solo `metadata` (uuid, time, name, ip_address) y `user`, sin nada
  > del pedido a `/authorize`. Por eso la marca se guarda antes, en la base:
  > «Abra su negocio» pide el correo de Google y el servicio anota su permiso
  > (`identidad.permitir_alta`, que guarda solo la huella del correo en
  > `control.alta_permitida`, por diez minutos). El gancho
  > (`ganchos.antes_de_crear_cuenta`, migración
  > `20261126233000_barrera_de_altas.sql`) deja pasar un alta solo si es con
  > Google y su correo tiene un permiso vigente. El gancho no distingue los
  > dos botones: «Continuar con Google» de alguien sin cuenta y **sin**
  > permiso vigente vuelve con error y no crea nada; **con** un permiso
  > vigente, Supabase crea la cuenta aunque haya tocado «Continuar con
  > Google», y Coddvisor la registra recién cuando pasa por «Abra su
  > negocio». Según el código de GoTrue, el gancho no corre para las altas
  > del administrador (`POST /admin/users`) ni cuando Google se une solo a
  > una cuenta que ya existe con el mismo correo, y sí corre para las
  > invitaciones de Supabase (`POST /invite`): el programa de la decisión 10
  > crea las cuentas con `POST /admin/users`, nunca con `/invite`. Queda
  > abierto, y la barrera no está completa sin ello: una persona invitada
  > sin cuenta que acepta con Google queda negada, así que la invitación
  > tendrá que anotar su propio permiso. Se descartó marcar por
  > la dirección IP (`metadata.ip_address`): con varios celulares detrás de una
  > misma IP, y con IPv4 e IPv6 mezclados, negaría a quien sí viene del botón.
  > Los pasos del panel están en `sistema/supabase/LEEME.md`.
  >
  > **Nota del 27-nov-2026 (etapa 1 de la comunidad):** la comunidad abre a
  > cualquiera con Google, también a quien no tiene negocio
  > (`comunidad-etapa-1.md`, «Lo que cambia en la identidad»). El botón
  > «Entrar a la comunidad» anota su permiso como «Abra su negocio», por su
  > propia puerta y con su propia firma
  > (`identidad.permitir_alta_en_la_comunidad`), y cada permiso dice de qué
  > botón vino (`control.alta_permitida.origen_codigo`). El gancho no cambia
  > su cuerpo: deja pasar a Google con un permiso vigente, de cualquiera de los
  > dos botones, y niega lo demás. Migración
  > `20261127233200_alta_desde_la_comunidad.sql`. La cuenta que nace así no
  > tiene ninguna membresía. Falta, con la etapa 2: la ruta y el botón, sus
  > cupos (topes como filas de `identidad.tope_de_cupo`) y que abrir un negocio
  > le pida a una cuenta nacida en la comunidad las mismas protecciones que a
  > las demás.

### 8 ter. Libre para trabajar, candado en lo grave

> **Nota del 23-dic-2026.** Cómo se estrena, se confirma y se recupera la app en el
> monorepo nuevo lo dice
> `../funciones/2026-12-23-estrenar-el-segundo-paso/`: volver a probar quién es, un
> aviso y 48 horas de espera (aquí se había pensado en 72).

> **Nota del 28-nov-2026, decisión del fundador: opción A, en dos fases.**
> Pedir la app de códigos para entrar frenaba al dueño nuevo justo cuando abre
> su negocio, y lo que de verdad hay que cuidar es quién manda en él. Esta
> decisión cambia la 8 («el segundo paso lo exige el rol», «se inscribe al
> crear la cuenta»), la 8 bis («el dueño y el contador igual escriben el
> código»), el paso 4 de la decisión 4 y la decisión D26 del informe («MFA para
> dueños»). Se cambia como pide `06-antes-de-unir.md`: la regla, por qué ya no
> sirve y qué la reemplaza, con su revisión automática y sus pruebas.

**Fase 1, la que ya está** (migración
`sistema/base-de-datos/migraciones/20261128234000_segundo_paso_para_lo_grave.sql`):

1. **El dueño entra a trabajar con un solo paso.** El rol de dueño deja de
   pedir los dos pasos (`identidad.rol.requiere_dos_pasos` en falso). El
   contador, el soporte y el personal de Coddvisor siguen igual: el código al
   entrar.
2. **Una cuenta con app nunca entra con un solo paso**, tenga el rol que tenga.
   El portero lo sabe por un dato de la base,
   `control.cuenta.segundo_paso_anotado_en`, que pone la puerta
   `identidad.anotar_segundo_paso`. El servicio la llama al confirmar la app, al
   escribir el código y cada vez que Supabase le dice, al entrar con contraseña
   o con Google o al volver del alta, que la cuenta tiene un factor confirmado
   (`user.factors` con `status` «verified»). (La ruta de renovar también la
   llama, pero hoy ninguna página renueva: no cuenta como camino.) Las cuentas
   que ya tenían app, como la del fundador, las anota la misma migración,
   leyendo los factores confirmados de Supabase Auth (`auth.mfa_factors`). Si
   quien migra no puede leer esa tabla, la migración sigue sin anotarlas y lo
   dice con un aviso sin datos, que el registro del migrador no muestra. Por
   eso, en todo caso, el fundador entra una vez con Google y su código apenas
   estén la migración y la función nueva (`sistema/supabase/LEEME.md`, «Al
   desplegar el segundo paso para lo grave»): si ya estaba anotada, no cambia
   nada. La anotación solo se pone: un disparador no deja quitarla, ni
   cambiar otra cosa de la cuenta desde las puertas. Si la cuenta de la
   membresía no está en la base del negocio (con varias celdas), el portero la
   cuenta como cuenta con app y pide `aal2`: falla cerrado.
3. **Lo grave es un dato**: `identidad.permiso.es_grave`. Hoy son graves
   `identidad.invitar` e `identidad.administrar`, porque dan o quitan quién
   manda en el negocio. Las puertas que dan o quitan roles y membresías
   preguntan el permiso por una sola entrada, `identidad.exigir_permiso`: sin el
   permiso, CV202 como antes; con un permiso grave y un negocio abierto sin
   `aal2`, CV224 (`falta_el_paso_para_lo_grave`). El nivel lo guarda el portero
   al abrir con `portero.abrir_persona`; si el negocio se abrió de otra forma
   (la caja, un trabajo), no está y cuenta como `aal1`. El verificador (BD-05) no
   deja que ninguna función llame a `identidad.actor_tiene_permiso` sin pasar
   por esa entrada, ni que una vista la llame, ni que una función o una vista lea
   `identidad.permiso_de_rol` por su cuenta, salvo tres con su porqué escrito
   en la configuración del verificador: así marcar otro permiso como grave es
   cambiar su fila, sin tocar ninguna puerta. Es una red: un nombre armado con
   texto en un `EXECUTE` no lo ve, y eso lo mira quien revisa.
4. **«Proteja su negocio»**: el inicio se lo recuerda a quien entró sin app, con
   «Protegerlo ahora» (lleva a inscribir la app y vuelve al inicio) y «Más
   tarde». Cada cuántos días vuelve después de «Más tarde» es un dato por rol,
   con su fecha: `identidad.recordatorio_de_app` (hoy, al dueño, cada 7 días).
   El servicio dice en el inicio si hay que recordar y cada cuántos días; la
   página guarda la hora de «Más tarde» en el navegador, por membresía.
5. **La vuelta del alta ya no manda a inscribir la app**: sin app sigue a las
   cuatro preguntas; con app, al segundo paso, como antes.

Lo que la fase 1 **no** protege, y se acepta mientras dure: para el dueño sin
app, su Gmail o su contraseña cuidan solos lo diario (vender, cobrar, ver). Lo
grave pide `aal2`, que sin app no se tiene: hoy ningún dueño sin app puede
invitar a nadie, y ninguna pantalla lo intenta todavía. Quien tenga el Gmail de
un dueño sin app puede inscribir su propia app antes que él, y desde ahí el
dueño queda afuera; la fase 2 trae la espera y la recuperación que lo cubren.
Y si la migración no pudo leer los factores de Supabase Auth, una cuenta que
ya tenía app (la del fundador) abre su negocio con un solo paso hasta que entra
una vez por el servicio nuevo con su código: quien tenga su Gmail podría pedir
un pase de un paso directo a Supabase y usarlo en Coddvisor. Por eso esa
entrada del fundador es un paso del despliegue, y ninguna ruta nueva que abra
un negocio llega antes de ella.

**Fase 2: condición antes de que exista cualquier ruta del servicio que llame a
`identidad.invitar`, `identidad.cambiar_estado`, `identidad.dar_asignacion` o
`identidad.archivar_asignacion`.** Hoy no hay ninguna: el 28-nov-2026, `git
grep` las encuentra solo en las pruebas y en los datos de ejemplo
(`sistema/aplicaciones/servicio/pruebas/ejemplo.ts`), y una prueba
(`sistema/aplicaciones/servicio/pruebas/lo-grave.test.ts`) falla si aparece una
fuera de las pruebas. Antes de esa ruta hay que construir:

- **la espera después de la primera app** (por ejemplo, 72 horas), como dato
  con su fecha, y lo que pasa si la app ya estaba cuando nació la membresía;
- **el factor con que se escribió el código**: que el portero sepa con qué app
  se hizo el `aal2`, y que lo grave exija que esa app esté anotada y haya
  cumplido su espera. Sin esto, una segunda app inscrita con una sesión `aal2`
  robada se salta la espera;
- **el gancho de Supabase** que anota las apps al emitir cada pase
  («Customize Access Token»), y **su prueba en un proyecto de pruebas**, nunca
  en `coddvisor-sistema`: que corra dentro de la confirmación del factor, que su
  escritura quede, que responda en menos de dos segundos, y qué pasa si falla
  (que falle abierto para entrar y cerrado para lo grave);
- **volver a entrar con Google antes de inscribir la app** (y de confirmarla),
  con su plazo como dato;
- **los códigos de respaldo** (los de Supabase, si el soporte de Supabase los
  enciende sin costo, o propios con el programa de administrador);
- **la recuperación de la cuenta** (decisión 9), con el procedimiento completo
  para un dueño al que otro le inscribió la app: bloquear al usuario, quitar el
  factor, revisar si quedó una contraseña, comparar con qué datos se comprueba
  la identidad, y la excepción a las decisiones 9 y 10 con su fecha de fin.

Y, de la revisión de seguridad de esta decisión, quedan para la fase 2:

- **El código reciente**: hoy el código con que la persona entró sirve para lo
  grave mientras dure el pase. La pantalla tendrá que pedirlo justo antes de lo
  grave, y el plazo será un dato corto.
- **Las formas de entrar de cada cuenta**: quien tiene el Gmail de un dueño sin
  app puede ponerle una contraseña en Supabase con un solo paso, y esa
  contraseña sobrevive a que el dueño recupere su Gmail. Se cierra con un dato
  de las formas de entrar aceptadas (hoy, solo Google) y sacando la contraseña
  de lo que cuenta como entrada reciente. Lo mismo para cambiar el correo
  (decisión 9), que hoy Supabase deja con `aal1`.
- **Un aviso para el dueño que queda afuera** porque otro inscribió una app:
  en el segundo paso, mientras la app de la cuenta esté en su espera, un texto
  y un canal que no dependan de ese Gmail ni de Meta.
- **El gancho que falla**: con el factor de la sesión en el pase, el gancho
  puede fallar abierto para entrar y cerrado para lo grave, en vez de dejar a
  todos afuera. Se escribe en BD-05 y BD-14 por qué corre con los permisos de
  Supabase Auth.
- **El freno de volver a entrar dentro del gancho**: si la prueba confirma que
  el gancho corre dentro de la confirmación y su error la deshace, el gancho
  niega la primera app de una cuenta cuya entrada con Google es vieja. Así
  también frena a quien llama directo a Supabase con la clave pública.
- **Probar códigos directo en Supabase**, a 15 por minuto por IP, fuera de los
  cupos de Coddvisor: con la opción A el código es la única llave de lo grave.
  Lo frenaría el gancho de intentos de MFA, que es del plan Teams: se acepta a
  sabiendas o es un gasto que decide el fundador.
- **Las otras acciones graves**, que nacen con su permiso marcado grave y pasan
  por `identidad.exigir_permiso`: dónde le pagan, archivar un negocio y dar de
  baja sus accesos, cerrar una cuenta, aprobar al soporte y su permiso de
  escribir, y dar de alta una caja con su llave. Si anular un comprobante y
  exportar son graves lo decide el fundador. «Marcar la caja como robada» no
  debe ser grave: sirve para defenderse rápido.
- **Si la espera es por permiso o por rol**: el catálogo por permiso no
  distingue invitar a un vendedor de invitar a otro dueño. Si la espera vale
  solo para dar el rol de dueño, la clave necesita el rol que se da.
- **Detalles**: gastar los 20 códigos fallidos del día deja al dueño con app sin
  entrar, no solo sin lo grave; y la espera también frena invitar al contador a
  quien tocó «Más tarde» el primer día.

- **Se descartó** pedir la app al crear la cuenta (la decisión 8 de antes):
  frena al dueño nuevo. Y se descartó dejar la app opcional sin candado: un Gmail
  robado sumaría a un dueño ajeno y sacaría al de verdad.
- **Se rompe si** alguna puerta que da o quita quién manda pregunta el permiso
  sin `identidad.exigir_permiso` (lo atrapa BD-05), si una ruta del servicio
  llama a una puerta grave antes de la fase 2 (lo atrapa su prueba), o si el
  servicio deja de anotar la app al ver `user.factors`.

### 9. Recuperar una cuenta

> **Nota del 23-dic-2026.** La app de códigos la quita el equipo de Coddvisor,
> comprobando quién es la persona; no otro dueño ni un plazo:
> `../funciones/2026-12-23-estrenar-el-segundo-paso/`.

Es el camino más fácil para robar una cuenta, así que es lento a propósito:

1. Primero, los códigos de respaldo.
2. Si el negocio tiene otro dueño, él aprueba la recuperación.
3. Si no, el soporte compara datos que solo conoce el titular (RUC, DNI, el
   último pago) y se espera 72 horas, avisando al correo y a los demás dueños.
   En ese tiempo se puede cancelar.
4. Al terminar se cierran todas las sesiones.

Cambiar el correo de una cuenta pide el segundo paso y avisa al correo
anterior.

### 10. Nadie se registra sin probar su correo

El registro de Supabase queda encendido solo para Google, detrás del hook de
la decisión 8 bis. Las cuentas con correo las crea solo un programa aparte, el
único que tiene la llave de administrador de Supabase. El programa que atiende
pedidos no la tiene.

- **Abrir un negocio nuevo**, desde el botón de la web: la cuenta nace
  pendiente y sin contraseña. Le llega un enlace de un solo uso al correo, y
  recién ahí pone su contraseña, su segundo paso y se crea el negocio, por una
  puerta propia del portero que funda el negocio con su dueño y su membresía
  automática. Hay captcha (una prueba de que no es un robot) y límites por día.
  El negocio nace en prueba y no emite ante SUNAT hasta validarse.

  > **Nota del 26-nov-2026 (tramo 2a):** fundar quedó como puerta de identidad
  > (`identidad.fundar_negocio`), no como forma del portero, porque escribe
  > tablas de identidad. Abre el negocio solo mientras escribe y lo cierra; el
  > servicio entra después por `portero.abrir`, que en el tramo 2b comprueba la
  > membresía y el nivel de los dos pasos.
  >
  > **Nota del 26-nov-2026 (tramo 2b):** la persona entra por
  > `portero.abrir_persona`, con un propósito nuevo que firma también la cuenta
  > y el nivel del pase; `portero.abrir` quedó solo para la caja sola. Está en
  > la migración `20261126200000_portero_comprueba_la_membresia.sql` y en
  > `arquitectura/bases/02-base-de-datos.md`.
  >
  > **Nota del 26-nov-2026 (abrir un negocio):** la puerta propia existe:
  > `identidad.abrir_negocio` funda el negocio y, en la misma transacción, su
  > primera empresa (con o sin RUC y su régimen), su primer local y su rubro
  > (migración `20261126231300_puerta_para_abrir_un_negocio.sql`). Las cuatro
  > pantallas están en `sistema/aplicaciones/oficina/entrar/abrir.html`. La
  > cuenta nueva nace hoy solo en el proveedor de prueba
  > (`ProveedorDeCuentas.direccionParaAbrir` y `canjearAlta`, listos para
  > Supabase). Falta, con Supabase: el alta con Google detrás del hook de la
  > decisión 8 bis, el alta con correo y su enlace de un solo uso, el captcha,
  > el límite de altas de cuentas por día y la inscripción de la app de códigos
  > durante el alta. El tope de negocios abiertos por cuenta ya existe: 5 en 24
  > horas, dentro de la puerta (CV220, el servicio responde 429).
  > «El negocio nace en prueba y no emite ante SUNAT hasta validarse» todavía
  > no tiene dato propio: llega con la emisión.
  >
  > **Nota del 26-nov-2026 (las pantallas de Google y de la app):** «Abra su
  > negocio» lleva primero a `entrar/abrir-con-google.html`, que pide el correo
  > de Google, dice por qué y lo manda a `/api/abrir/permiso` antes de ir a
  > Google. Si la vuelta no trae una cuenta, el servicio vuelve ahí con uno de
  > tres avisos: el gancho negó el alta (lo más probable: en Google se eligió
  > otro correo), la persona canceló en Google, o Supabase la negó por otra
  > razón. Una cuenta que vuelve del
  > alta sin app de códigos la inscribe antes de las preguntas
  > (`entrar/app-de-codigos.html`: QR, enlace para el mismo celular, clave para
  > copiar y el primer código), así entra a su negocio nuevo con los dos pasos
  > hechos. El segundo paso lleva ahí a quien todavía no tiene la app. Los diez
  > códigos de respaldo todavía no existen: la pantalla dice que llegan después.
  > Por ahora la cuenta inscribe una sola app: si ya tiene una confirmada, el
  > servicio responde 409 `ya_inscrita`. La recomendación de inscribir dos
  > celulares espera a que el segundo paso sepa elegir entre varias apps
  > confirmadas.
  >
  > **Nota del 28-nov-2026 (decisión 8 ter):** la vuelta del alta ya no lleva a
  > inscribir la app. Sin app sigue a las cuatro preguntas y entra a su negocio
  > con un solo paso; el inicio le recuerda «Proteja su negocio». Con app va al
  > segundo paso, como antes.
- **Aceptar una invitación**: el dueño invita desde el panel. La membresía
  queda pendiente hasta que el invitado la acepte con su sesión abierta y con el
  mismo correo. El enlace es de un solo uso y vence. El panel responde igual
  exista o no la cuenta, y nunca muestra su nombre.
- **Se descartó** dejar abierto el registro con correo y contraseña: alguien
  podría crear una cuenta con el correo de otra persona y quedarse con las
  membresías que le lleguen. Con Google eso no pasa, porque Google ya verificó
  el correo.
- **Se rompe si** las funciones de administrador de Supabase no crean cuentas
  con el registro apagado. No está confirmado en su documentación: se prueba en
  un proyecto de pruebas, nunca en `coddvisor-sistema`, que es la base real.

  > **Nota del 28-nov-2026, excepción única que el fundador aprueba al unir la
  > solicitud que la trae: la primera cuenta, la suya.** Con el código de hoy,
  > una cuenta nace solo con el registro encendido (paso 6 de
  > `sistema/supabase/LEEME.md`, que espera sus pruebas y abriría la puerta a
  > cualquiera) o con el programa aparte, que todavía no existe. Para que el
  > fundador sea la primera persona sin abrir el registro:
  >
  > - Él crea su cuenta en el panel de `coddvisor-sistema` (**Authentication →
  >   Users → Add user → Create new user**, nunca «Send invitation»), con el
  >   correo principal de su Google, **sin** «Auto Confirm User» y con el
  >   registro apagado. No es SQL: es el alta del administrador de Supabase Auth
  >   (`POST /admin/users`), que no pasa por el gancho.
  > - Entra por «Abra su negocio» con ese mismo correo. Como la cuenta ya existe,
  >   Supabase le une Google sin llamar al gancho ni mirar el registro; como no
  >   estaba confirmada, le borra la contraseña y la identidad de correo y la
  >   confirma con el correo que Google ya verificó. Queda una cuenta solo de
  >   Google (se comprueba en **Authentication → Users**; si la cuenta se creó
  >   confirmada, la contraseña y la identidad de correo se quedan, y quitarlas
  >   se decide aparte). La vuelta del alta la registra en Coddvisor, le hace
  >   inscribir su app de códigos y sigue a las cuatro preguntas. (Desde el
  >   28-nov-2026, decisión 8 ter, sigue directo a las preguntas; el fundador
  >   inscribe su app desde «Proteja su negocio» en el inicio, y su cuenta queda
  >   anotada. Si ya la tenía, la anota la migración de la fase 1 o, si esta no
  >   pudo leer los factores, su primera entrada con Google y su código después
  >   del despliegue.)
  > - Se aparta de esta decisión (las cuentas del panel las crea solo el
  >   programa aparte) y de la 8 bis (aquí la identidad de Google entra por la
  >   unión, no detrás del gancho). Nadie más nace así: el programa aparte sigue
  >   siendo el único camino de las cuentas con correo de los demás, y el
  >   registro con el gancho, el de Google. El registro (paso 6) y sus pruebas
  >   no cambian.
  > - No es la prueba de «Se rompe si...»: una sola alta desde el panel no
  >   prueba el programa aparte, que se sigue probando en un proyecto de pruebas.
  > - Lo prueba `sistema/aplicaciones/servicio/pruebas/supabase.test.ts` («la
  >   primera cuenta, creada en el panel sin confirmar»), con un Supabase Auth
  >   falso que une las cuentas como el código de GoTrue leído el 28-nov-2026
  >   (`internal/models/linking.go` y `internal/models/user.go`). Que la versión
  >   alojada de Supabase una igual no está comprobado: se ve al entrar. Un
  >   intento con otra cuenta de Google no crea nada (el registro está apagado)
  >   y se repite con la correcta. Si falla con la correcta, no se repite ni se
  >   borra nada: se mira por qué en **Logs → Auth** del panel y se decide
  >   aparte.
  > - Los pasos, para el fundador: `sistema/supabase/LEEME.md`, «La primera
  >   cuenta, la del fundador».

### 11. La caja sin internet

- **El dueño da de alta cada caja**, con internet. La caja crea una llave que
  solo ella tiene y no se puede copiar, como la llave de una puerta, y el
  sistema guarda la parte que sirve para reconocerla. Cada comando sale firmado
  con esa llave.
- **Cada vendedor marca su PIN de 6 dígitos una vez en cada caja**, con
  internet. La caja guarda una huella del PIN, que no deja ver el PIN, hecha
  con su llave y con un cálculo lento a propósito. El PIN no viaja ni se guarda
  en ningún servidor. Se rechazan los PIN fáciles, como 123456.
- **Cambiar de vendedor sin internet** es tocar su nombre y marcar su PIN.
- **Cinco intentos fallidos bloquean ese PIN en esa caja**, hasta que el dueño
  lo desbloquee o el vendedor lo vuelva a marcar con internet.
- **Lo que se puede hacer sin internet tiene topes**, que son datos del
  negocio: cuánto tiempo sin conectarse, cuánto por venta y por turno. Las
  anulaciones y devoluciones piden internet.
- **Al darla de alta, la caja pide al navegador que no borre sus datos.** Si
  se niega, se avisa al dueño.

Lo que el PIN no hace: quien roba la caja con el navegador abierto, o un
programa malicioso en la misma página, puede probar los PIN en el mismo aparato
y reiniciar el contador de intentos. La llave del navegador no está en un chip
de seguridad. Por eso la defensa contra el robo está en el servidor:

- El dueño marca la caja como robada desde una hora. El servidor deja de
  aceptar comandos firmados con su llave, y todo lo recibido después de esa
  hora, o fechado después, queda apartado hasta que el dueño lo revise.
- Los comandos van numerados y encadenados: uno que diga una hora anterior a la
  última sincronización, con un número nuevo, se marca como sospechoso.
- No se confía en que la caja robada se borre sola. Si se borra, solo borra su
  llave y sus PIN; las ventas que no subieron se guardan para la revisión.

- **Se descartó** la letra de D28, que copiaba la huella del PIN de todos los
  vendedores a todas las cajas. Quien robara una caja podría adivinar el PIN de
  todos, porque solo hay un millón de combinaciones. Así, el daño se queda en
  los PIN marcados en esa caja. El costo es que un vendedor nuevo marca su PIN
  en cada caja con internet antes de usarla sin internet.
- **Una nota técnica**: la guía de NIST (SP 800-63B, sección 3.2.10) pide que el
  secreto no salga del aparato, y esto lo cumple. Pero comparar con una huella
  guardada no es su modelo para el nivel 2, y una caja compartida no encaja del
  todo en él. Es un desvío documentado.
- **Se rompe si** la prueba en un Galaxy A16 o A07 muestra que la llave o los
  datos de la caja no sobreviven. Esa prueba sigue pendiente.

### 12. El soporte entra solo con permiso

1. El soporte pide acceso con el motivo, el número de caso y lo que necesita
   ver.
2. El dueño lo aprueba o lo rechaza en el panel. Si nadie responde en 48
   horas, el pedido vence.
3. Al aprobarlo nace una **membresía temporal** de soporte, con segundo paso
   obligatorio y fecha de fin: como máximo 72 horas.
4. **La base no le deja cambiar nada** salvo que el dueño marque lo contrario:
   el portero abre esas transacciones en modo de solo lectura.
5. El soporte nunca puede tocar membresías, roles, correos ni segundos pasos,
   ni exportar todo, ni emitir ante SUNAT, aunque el dueño lo autorice.
6. El dueño ve quién entró, cuándo y qué hizo, y puede cortarlo cuando quiera.

**Acceso de emergencia**, para un incidente grave cuando el dueño no responde:
es otra forma del portero, de un solo negocio, de solo lectura y de 4 horas
como máximo. Quien lo pide no puede aprobarlo: lo aprueban dos personas
distintas de Coddvisor con segundo paso. Se avisa por todos los canales a todos
los dueños, con un enlace para cortarlo. Mientras Coddvisor no tenga dos
personas para aprobarlo, este acceso no existe.

Los tiempos (48 y 72 horas, 4 horas) son datos.

- **Se descartó** atender con la llave maestra de Supabase (`service_role`):
  salta la seguridad por fila y abre todos los negocios.
- **Se rompe si** alguien de Coddvisor entra a una base real por fuera de esta
  puerta. La regla 5 de CLAUDE.md ya lo prohíbe.

### 13. Quién entró queda registrado

El reglamento de la Ley 29733, la ley peruana de datos personales (art. 46.3),
pide registrar quién entró y salió, y qué vio, cambió, eliminó, exportó o
importó de los datos personales, y guardarlo al menos dos años.

Esta propuesta cubre la parte de **quién entró**:

- **Dentro de cada negocio**, un libro `identidad.entrada`, que solo se anexa:
  una fila cada vez que una sesión abre ese negocio, no en cada pedido. Dice la
  membresía, la hora, la caja o la dirección de internet, y cómo entró
  (contraseña, PIN, soporte o automático). Se escribe aparte del pedido, para
  que no se pierda si el pedido falla. Las entradas por PIN se suben al
  reconectar.
- **Afuera**, `control.intento` guarda los intentos fallidos, que todavía no
  tienen negocio.
- **La conservación** es un dato: dos años como mínimo.
- **El dueño revisa sus accesos cada seis meses**, con un recordatorio y la
  lista a la vista. Es la lectura prudente del art. 46.1 c), cuya redacción es
  ambigua: falta confirmarla con un abogado o con la autoridad de datos
  personales. El plazo es un dato.

**Queda pendiente** lo de qué se vio, cambió, eliminó, exportó o importó, y la
hora de salida: llega con la auditoría por disparador y el registro de
exportaciones del primer módulo de negocio. La bitácora de Supabase, en el plan
que Coddvisor le paga (Pro), guarda solo 7 días: no alcanza.

### 14. Las tablas de afuera son una lista cerrada

Solo viven afuera de los negocios: las cuentas, el índice, los intentos
fallidos, la lista de en qué celda vive cada negocio y los códigos de
respaldo. Las listas comunes, como los impuestos de cada país, se copian a cada
celda con su versión. El estudio contable con sus clientes
(`organizacion_partner`) queda para después del primer alcance: la membresía en
varios negocios ya alcanza al contador.

- **Se rompe si** entra otra tabla afuera sin pasar por esta lista. Hoy el
  verificador no lo revisa: se agrega una regla que compare las tablas del plano
  de control con la lista.

### 15. Los datos personales no se filtran por los resúmenes de la base

La base guarda resúmenes de cada columna para trabajar más rápido, mezclando
todos los negocios. Por ahí el programa podría ver correos o nombres de otros
negocios. Las columnas marcadas como personales o sensibles se crean sin esos
resúmenes (`SET STATISTICS 0`), también en sus índices, y sin estadísticas
extendidas. El verificador lo revisa en cada cambio.

Lo que esto no cierra: la base igual deja estimar **cuántas filas** tiene otro
negocio. No revela datos de nadie y se acepta, escrito.

## Lo que esta propuesta cambia de lo escrito

| Qué decía | Qué dice ahora | Por qué |
|---|---|---|
| El informe: la membresía afuera | Adentro, con un índice afuera | Un rol no se puede atar a un local desde afuera |
| D28: la huella del PIN se copia a todas las cajas | Cada vendedor marca su PIN en cada caja | Con una caja robada, no se exponen los PIN de todos |
| El portero: persona o caja | También caja con vendedor, trabajo automático, fundar un negocio, soporte y emergencia | Para que el sello diga quién hizo cada cosa y nadie entre sin forma propia |
| `05-modulos.md`: sin módulo de identidad | Módulo `identidad`, que solo depende de `nucleo` | Las tablas de membresía necesitan su lugar, y la revisión automática solo acepta módulos de esa tabla |
| D26: MFA obligatoria para dueños (cambio del 28-nov-2026) | El dueño usa los dos pasos para lo grave y, desde que inscribe su app, al entrar; contador, soporte y personal, siempre al entrar | Pedir la app para trabajar frenaba al dueño nuevo; lo que hay que cuidar es quién manda en el negocio (decisión 8 ter) |

Esta propuesta lleva cuatro cambios de regla. Llegan con la entrega de las
tablas, cada uno con su prueba, como manda
[06-antes-de-unir.md](../bases/06-antes-de-unir.md):

1. **BD-05**: una clase de tabla que la aplicación solo lee, las puertas de
   identidad con sus dueños, y la lista cerrada del portero con la membresía y
   el esquema `identidad`.
2. **Tabla de módulos** de `05-modulos.md`: el módulo `identidad`.
3. **Una regla nueva**: la lista cerrada del plano de control.
4. **Una regla nueva**: las columnas personales sin resúmenes.

## Lo que esta propuesta no decide

- **El panel del contador con todos sus clientes juntos.** No está en el
  primer alcance. Cuando llegue, abre cada negocio por separado, nunca una
  consulta que cruce negocios.
- **Los roles a medida.** Un rol de un solo negocio no cabe en un catálogo
  común: cuando lleguen, tendrán su propia tabla dentro del negocio.
- **Los códigos de supervisor sin internet** (D28). Van con la caja.
- **El aislamiento entre el panel y la caja.** Las dos viven en
  `app.coddvisor.com`, y un programa malicioso en el panel podría alcanzar la
  llave de la caja. Se mitiga con reglas estrictas sobre qué código puede correr
  en la página y sin programas de terceros. Si no alcanza, la caja tendría que
  ir en otra dirección técnica, y eso se le preguntaría al fundador.

## Lo que le toca decidir al fundador

1. **Aprobar o corregir esta propuesta** en su solicitud de revisión. Antes la
   revisa una segunda persona, según la decisión 4 de
   [un-solo-comienzo.md](un-solo-comienzo.md).
2. **¿Un negocio puede tener varios dueños?** Recomiendo que sí, con al menos
   uno siempre, porque hay negocios familiares.
   - Si es sí: otro dueño puede aprobar la recuperación de una cuenta, y el
     negocio no queda huérfano si un dueño se va.
   - Si es no: hay un solo dueño, y cambiarlo pasa siempre por el soporte con
     la espera de 72 horas.
   - En los dos casos, quien paga a Coddvisor se anota aparte y no tiene que
     ser dueño.
3. **¿El vendedor entra también al panel?** Recomiendo que sí, con lo que su rol
   le deje ver. Las decisiones 8 y 11 dependen de esto.
   - Si es sí: queda como está escrito.
   - Si es no: el vendedor no tiene sesión en el panel, y su PIN lo registra el
     dueño en cada caja.
4. **Contratar un servicio de correo con dominio de Coddvisor** antes de la
   entrega de las tablas. Sin él no llegan las invitaciones ni los enlaces de
   alta: el correo incluido de Supabase solo entrega al equipo del proyecto.
5. **Con la fase 1 de la decisión 8 ter (28-nov-2026)**, al unir su solicitud:
   aprobar el cambio de BD-05 (las puertas de identidad actualizan
   `control.cuenta`, solo para anotar la app, y leen `identidad.permiso`; el
   portero pregunta por `identidad.cuenta_tiene_segundo_paso` si la cuenta tiene
   app) y el primer valor del recordatorio (al dueño, cada 7 días). Antes de la
   fase 2: si anular un comprobante y exportar son graves, si la espera vale por
   permiso o solo al dar el rol de dueño, y si se acepta probar códigos directo
   en Supabase o se paga el gancho de intentos del plan Teams.

Los tiempos que propone esta página (72 horas del soporte, 24 horas de sesión
y los demás) son datos: se cambian después sin tocar el código.

## De qué depende

| Prueba | Si sale mal |
|---|---|
| En un Galaxy A16 o A07: que la llave y los datos de la caja sobrevivan con la caja instalada | La venta sin internet se posterga y esta parte se vuelve a proponer |
| La del portero detrás del repartidor de conexiones, que ya pidió [donde-corre-el-sistema.md](donde-corre-el-sistema.md) | El panel y la ventanilla se conectan por otro camino, como dice esa página |
| En un proyecto de Supabase de pruebas: crear cuentas con el registro apagado, y que el segundo paso llegue como `aal2` en el pase | Se busca otro camino para crear cuentas y se vuelve a proponer la decisión 10 |
| En el mismo proyecto: que el hook deje pasar solo las altas con Google, y que una persona invitada pueda aceptar entrando con Google | Las altas con Google se cierran y Google queda solo para quien ya tiene cuenta, hasta corregirlo |

## Fuentes

Revisadas el 26 de noviembre de 2026.

- Supabase Auth: [verificación en dos pasos](https://supabase.com/docs/guides/auth/auth-mfa),
  [costo del segundo paso por teléfono](https://supabase.com/docs/guides/platform/manage-your-usage/advanced-mfa-phone),
  [llaves de firma](https://supabase.com/docs/guides/auth/signing-keys),
  [sesiones](https://supabase.com/docs/guides/auth/sessions),
  [cierre de sesión](https://supabase.com/docs/guides/auth/signout),
  [configuración general](https://supabase.com/docs/guides/auth/general-configuration),
  [passkeys](https://supabase.com/docs/guides/auth/passkeys),
  [correo propio](https://supabase.com/docs/guides/auth/auth-smtp),
  [usuarios activos y precios](https://supabase.com/docs/guides/platform/manage-your-usage/monthly-active-users).
- OWASP: [ASVS 5.0, autenticación](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x15-V6-Authentication.md),
  [ASVS 5.0, sesiones](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x16-V7-Session-Management.md),
  [guía de autenticación](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).
- Entrar con Google: [guía de Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google),
  [identidades unidas](https://supabase.com/docs/guides/auth/auth-identity-linking),
  [hook antes de crear una cuenta](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook),
  [datos que entrega Google](https://developers.google.com/identity/openid-connect/openid-connect).
- Celulares en el Perú: [StatCounter, octubre de 2026](https://gs.statcounter.com/os-market-share/mobile/peru).
- NIST: [SP 800-63B, revisión 4](https://pages.nist.gov/800-63-4/sp800-63b.html).
- Navegador: [llaves que no se pueden copiar](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/generateKey),
  [cuándo el navegador borra datos](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
- Perú: [reglamento de la Ley 29733, D.S. 016-2024-JUS](https://www.gob.pe/institucion/minjus/normas-legales/6426760-016-2024-jus)
  (arts. 46 y 47).
