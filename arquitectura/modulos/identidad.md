# Módulo `identidad`: quién entra y qué puede hacer en cada negocio

Estado: **página antes del código** (6-dic-2026), como pide la skill `modulo`
y `../bases/05-modulos.md`, «Cuándo nace un módulo nuevo». Es el `identidad`
del monorepo nuevo (`modulos/identidad/`). Sale de
`../propuestas/identidad-y-membresia.md`, que sigue valiendo en lo que no
cambia aquí, y del plan para construir Coddvisor Talento como la ola 5
(`../talento/propuestas/talento.md`, «Lo que se decidió el 6 de diciembre de 2026:
construir Talento de verdad»). El `identidad` de `sistema/` sigue igual hasta
que este lo reemplace.

Nace con la rebanada R1 de la ola 5. Lo que pide está en
`../talento/RF-TAL.md` (RF-TAL-01, 02 y 18) y en
`../requerimientos/RF-NEG.md` (RF-NEG-01, 03, 04 y 05).

## Qué resuelve

- **Entrar.** Una persona tiene una sola cuenta para todo Coddvisor. En la
  ola 5 entra con Google o, en Talento, con su correo y un código (RF-TAL-55).
- **La membresía.** A qué negocios puede entrar cada cuenta, con qué rol y en
  qué local.
- **El portero.** En cada pedido, abrir el negocio activo (o la persona, para
  lo suyo) con una firma del servidor, y revisar la membresía vigente.
- **Abrir un negocio.** Crear la empresa, el local y el dueño principal en una
  sola operación (RF-TAL-02).
- **El equipo de Coddvisor.** Quiénes del equipo leen la cola de revisión de
  Talento, fuera de todo negocio (decisión D4).

## De quién depende y quién depende de él

| Usa a | Para qué |
|---|---|
| `nucleo` | La cuenta (`control.cuenta`), el negocio (`nucleo.tenant`), la empresa y el local, y el contexto de la transacción (`nucleo.tenant_actual()`, `nucleo.actor_actual()` y `nucleo.cuenta_actual()`) |
| `configuracion` | Anotar el rubro y el plan del negocio que abre, encender o apagar sus módulos (`configuracion.anotar_modulo`) y, con «La web arranca», leer las filas del menú (`configuracion.filas_del_menu`) |

Lo usan `empleo` y los módulos de negocio que vengan. `identidad` no sabe que
`empleo` existe. Es la fila que ya tiene `../bases/05-modulos.md`.

## La cuenta es del núcleo; la lógica, de identidad

(Cambio del 6-dic-2026, a la vista en `../bases/05-modulos.md`, regla 2, y en
`../bases/02-base-de-datos.md`, BD-03.)

`control.cuenta` vive en la migración del núcleo (`paquetes/base`), no en la
de `identidad`. Toda tabla de todo módulo ya se refiere a una cuenta, empezando
por las columnas de quién creó y modificó cada fila (BD-09). Si la cuenta
fuera de `identidad`, esas referencias irían sin clave foránea y la integridad
quedaría en manos del programa. `identidad` sigue siendo la dueña de su
lógica: el alta, los proveedores, la sesión y la membresía.

## Sus tablas

En el núcleo (migración de `paquetes/base`):

| Tabla | Clase | Qué guarda |
|---|---|---|
| `control.cuenta` | `control` | La persona: su nombre y su correo (personales), su `estado` y su `situacion`. No guarda su identificador en el proveedor |

De `identidad`:

| Tabla | Clase | Qué guarda |
|---|---|---|
| `control.proveedor_cuenta` | `control` | La cuenta en cada proveedor. Única por proveedor e identificador en el proveedor: a la persona se la reconoce por ese identificador (el `sub` de Google), nunca por el correo. No guarda los tokens del proveedor |
| `control.sesion` | `control` | Las sesiones, con el token guardado resumido, su vencimiento y su cierre |
| `control.verificacion` | `control` | Verificaciones de un solo uso y con vencimiento: el identificador resumido y el valor en claro. La entrada web ya no la usa: empezar a entrar no escribe en la base (R32; vea «Lo que se decidió al construir R1»). Quedan las filas de antes, y la función que la use después dice cuándo deja de guardar lo suyo |
| `control.alta_permitida` | `control` | Quién puede crear una cuenta, con vigencia. Exige el correo verificado por el proveedor |
| `control.equipo_coddvisor` | `control` | Las personas del equipo de Coddvisor que leen la cola de Talento, con su rol del equipo y su vigencia. No es de ningún negocio y entra con el código de su app, salvo a lo que diga `control.entrada_sin_codigo`. Se llama así para no confundirla con un integrante de un negocio |
| `control.entrada_sin_codigo` | `control` | Qué partes del panel de Talento se abren entrando con Google, sin el código, por cuántas horas y desde cuándo hasta cuándo (R50 de Talento). Solo en la base pública. La aplicación no la lee ni la escribe |
| `control.codigo_de_entrada` | `control` | Cada código pedido para entrar con el correo: huellas y resúmenes, cómo va y sus fechas. Nunca el correo, el código ni la dirección de internet. De aquí salen los topes. Solo en la base pública, y solo la tocan las puertas de identidad (RF-TAL-55) |
| `control.segundo_paso` | `control` | La app de códigos de cada cuenta: su clave cifrada, cuándo dio su primer código, desde cuándo da accesos, hasta cuándo se avisa y, si se quitó, cuándo y por dónde. Una viva por cuenta; una quitada pierde su clave y no vuelve (RF-NEG-15) |
| `control.segundo_paso_dado` | `control` | Cada código dado en una sesión y hasta cuándo vale |
| `control.prueba_de_quien_es` | `control` | Cada vez que la persona volvió a probar quién es: la sesión que nació, la que se cerró, para qué y si ya se usó. Vale unos minutos y una vez. Solo en la base pública (RF-NEG-15) |
| `identidad.rol`, `identidad.permiso`, `identidad.permiso_de_rol` | `catalogo` | Los cuatro roles de fábrica y sus permisos, con los dos de Talento (RF-NEG-05). El código pregunta por el permiso, nunca por el rol |
| `identidad.membresia` | `custodia` | La cuenta en un negocio. Su ciclo de vida (invitada, activa, suspendida, de baja) va en `situacion`. Un índice único parcial impide dos dueños principales, y un disparador diferido impide cero (RF-NEG-04) |
| `identidad.asignacion` | `custodia` | Qué rol tiene cada membresía, en todo el negocio o en un local. Es custodia para que la aplicación no se dé a sí misma el rol de dueño: la escriben solo las puertas de identidad |
| `identidad.invitacion` | `custodia` | Las invitaciones a sumarse a un negocio, con el token guardado resumido, su correo (solo mientras está pendiente) y su vencimiento. Es custodia, no `negocio`: la escriben solo las puertas de identidad (R6) |
| `identidad.operacion` | `custodia` | Cada operación de identidad ya hecha en un negocio, por su `op_id`, con la huella de lo pedido y lo que respondió, sin datos de personas (R6) |
| `identidad.rol_que_se_da` | `catalogo` | Qué rol da cada rol al invitar o cambiar un rol (RF-NEG-05). De fábrica, el dueño da los cuatro; el de dueño, solo el principal (R6) |
| `identidad.regla` | `catalogo` | Las reglas de identidad iguales en todo negocio, como números: días de la invitación, horas del segundo paso, intentos y minutos de bloqueo (R6), los plazos de la app de códigos (RF-NEG-15), y los negocios que abre una cuenta (R29 de Talento) |
| `identidad.entrada` | `libro` | Quién entró a qué negocio y cuándo, solo con identificadores |
| `identidad.entrada_red` | `negocio` | La IP de cada entrada, fuera del libro y con plazo, para poder borrarla al vencer sin tocar el libro |
| `control.alta_de_negocio` | `control` | Cada alta de negocio ya hecha, por cuenta y `op_id`, con solo el negocio que abrió: repetirla devuelve lo mismo. Reemplaza a `identidad.operacion` para el alta: antes del alta no hay negocio al que la fila pueda pertenecer |
| `control.correccion_del_identificador` | `control` | Cada corrección del identificador tributario de un negocio: quién, cuándo, el anterior y el nuevo, los dos personales. Solo se anexa. Lo consultado antes de la última ya no vale (R29 de Talento). Solo en la base pública |
| `control.llave_del_portero` | `control` | El resumen sha256 de la llave del servidor y de qué sistema es (talento o sistema). La llave misma nunca entra a la base |
| `control.sistema_del_negocio` | `control` | Qué negocio tiene qué sistema, desde cuándo y quién se lo dio, sin períodos cruzados. El acceso al sistema es del negocio, no de la cuenta (RF-NEG-01) |
| `control.entrada_por_dia` | `control` | Cuántas entradas a cada sistema terminaron en cada resultado, por día. Solo suma: no tiene dónde guardar de quién |
| `identidad.sesion_de_rol`, `identidad.sin_uso_permitido` | `catalogo` | Cuánto dura la sesión del sistema de cada rol: el tiempo sin uso de fábrica (que es el máximo), el tope total y la lista corta de lo que la dueña puede elegir (RF-NEG-13) |
| `identidad.sesion_del_negocio` | `custodia` | El tiempo sin uso que eligió cada negocio para cada rol, por tramos con fecha y con clave foránea a la lista corta |

`identidad.entrada` y `identidad.entrada_red` no nacen todavía: llegan con la
rebanada que las usa. `identidad.invitacion` nació en R6.

Toda tabla se registra con `nucleo.preparar_tabla` y lleva su `estado`
(BD-18). Nadie borra: un disparador rechaza `delete` en las tablas de cuentas
y sesiones, y eliminar es cambiar el `estado` (RNF-INT-02).

## Su puerta pública

| Puerta | Quién la llama | Qué hace |
|---|---|---|
| `portero.abrir_negocio` | El servidor, firmado, al empezar cada pedido de un negocio | Abre el negocio activo para la cuenta y revisa que su membresía esté vigente en ese momento. Si no, el pedido responde 404 |
| `portero.abrir_persona` | El servidor, firmado, al empezar cada pedido de lo propio de una persona | Fija la cuenta de la transacción para la seguridad por fila de la clase `persona`, sin abrir ningún negocio |
| `identidad.abrir_negocio` | El servidor, en la ruta que abre el negocio | Crea el negocio, la empresa, el local y la membresía del dueño principal, y anota el rubro y el plan en `configuracion`. Con su `op_id`. Pasado el tope de negocios de la cuenta (`identidad.negocios_abiertos_por_cuenta`: los que abrió, siguen activos y donde sigue siendo la dueña principal), CV113; fuera de read committed, CV055 (R29 de Talento). La membresía nace antes que la empresa, y el distrito se revisa al empezar (R53) |
| `identidad.cambiar_identificador_tributario` | Solo `empleo.corregir_identificador_tributario`; la aplicación no la ejecuta | Cambia el identificador de la empresa del negocio abierto si la cuenta es su dueña principal activa (CV089) y sigue siendo el que la persona vio (CV116): vacía la razón social y su mirada, y anota la corrección. Uno que ya tiene negocio activo en el país, CV095. No sabe nada de avisos (R29 de Talento). Solo en la base pública |
| `identidad.es_la_duena_principal` | El servidor y las puertas de empleo, con el negocio abierto | Dice si la cuenta abierta es la dueña principal, con su membresía vigente en ese momento (R29 de Talento). Solo en la base pública |
| `identidad.quedan_duenos` | Las puertas que quitan o ceden | Dice si el negocio sigue con un dueño principal |
| `identidad.invitar`, `identidad.cancelar_invitacion`, `identidad.cambiar_rol`, `identidad.cambiar_situacion`, `identidad.agregar_local` | El servidor, con el negocio abierto. Cada una revisa el permiso con `identidad.exigir_permiso` | Invitar con un rol, cancelar, cambiar el rol, suspender, reactivar o dar de baja, y sumar un local (RF-TAL-18, R6). Ver «Integrantes (R6)» |
| `identidad.olvidar_locales` | El servidor, con el negocio abierto, y solo para su única persona (CV195 con otra activa o suspendida) | Borra la dirección de todos los locales (RF-TAL-16, R21): cancela las invitaciones pendientes y llama a `identidad.olvidar_local_de` por cada uno. No se deshace. Solo en la base pública |
| `identidad.olvidar_local_de` | `identidad.olvidar_locales` y, después de restaurar una copia, volver a olvidar (R21); la aplicación no la ejecuta | El núcleo: vacía el nombre, la dirección, el distrito y su código, deja el local `eliminado` con su fecha y rehace la huella con que se sumó. Un local olvidado ya no cambia (CV004). Lo de Talento lo hace un disparador de empleo (`empleo.md`, «Borrar la dirección»). Solo en la base pública |
| `identidad.quitar_acceso_de`, `identidad.cancelar_invitacion_de` | `identidad.cambiar_situacion` y `identidad.cancelar_invitacion`, y volver a olvidar (R21); la aplicación no las ejecuta | Los núcleos: suspender, dar de baja o dejar sin rol a un integrante, nunca al dueño principal; y cancelar una invitación pendiente. No revisan quién lo pide (RF-TAL-16) |
| `identidad.cerrar_lugar_del_equipo_de` | Volver a olvidar (R21); la aplicación no la ejecuta | Cierra un lugar del equipo de Coddvisor en el día que se le dice; nunca lo abre ni lo alarga |
| `identidad.cerrar_todas_las_sesiones`, `identidad.cancelar_invitaciones_pendientes` | El rol del flujo que restaura una copia, `coddvisor_olvidos` (R21) | Cierran todas las sesiones y cancelan, sin correo, todas las invitaciones pendientes: la copia las devuelve y no se sabe cuáles ya no valían |
| `identidad.encender_modulo` | El servidor, con el negocio abierto. Revisa el permiso `configuracion.modulos` | Enciende o apaga un módulo del negocio (RF-REG-03). Ver «Encender y apagar módulos» |
| `identidad.ver_invitacion`, `identidad.aceptar_invitacion` | El servidor, con la persona abierta, sin negocio | Mirar y aceptar la invitación del enlace (R6) |
| `identidad.membresia_vigente`, `identidad.locales_con_permiso`, `identidad.mis_permisos`, `identidad.roles_que_doy`, `identidad.integrantes`, `identidad.invitaciones_pendientes` | El servidor y las puertas de otros módulos | Lo que se lee: la membresía activa de este momento, dónde vale un permiso, los permisos y roles que da la cuenta, y la lista del equipo (R6) |
| `identidad.ceder_principal` | Todavía no existe | La cesión del principal (RF-NEG-04). Pendiente |
| `identidad.menu_de_la_persona` | El servidor, con el negocio abierto, en `GET /api/menu`. Llega con «La web arranca» | Las filas del menú que la persona puede ver, de entre las pantallas que trae la web. Ver «El menú de la persona» |
| `identidad.puede` | Las rutas y las puertas de otros módulos | Si la membresía activa tiene un permiso, en todo el negocio o en un local |
| `identidad.olvidar_cuenta` | Solo `empleo.olvidar_persona_de`, que la llama al final de olvidar a una persona (al pedir Olvidarme o desde el trabajo `anonimizar_vencidos`), después de vaciar lo de empleo | Vacía el navegador de las sesiones, cierra siempre las de la app del teléfono y, si la cuenta nunca fue integrante de un negocio, olvida su identidad y cierra las demás. La aplicación no la ejecuta |
| `identidad.ultima_entrada_antes_de` | Solo `empleo.trabajo_anonimizar_vencidos` (RF-TAL-20), al elegir los perfiles sin uso y otra vez con el candado de la persona tomado | De las cuentas que recibe, las vivas que nacieron antes de la fecha y no entraron ni usaron una sesión desde entonces. Así empleo no lee `control.sesion` |
| `identidad.es_integrante` | Solo `empleo.trabajo_anonimizar_vencidos` | Si la cuenta trabaja hoy en algún negocio, activa o suspendida: su perfil sin uso no se olvida. (Cambio del 30-dic-2026, R53: antes, a quien estaba suspendido sí se le olvidaba.) |
| `identidad.trabaja_en_un_negocio` | Las puertas de `empleo` | Lo mismo, y puede dejar fuera la membresía que está naciendo (R53 de Talento, RF-TAL-60). No dice en cuál |
| `identidad.es_duena_de_alguno` | Las puertas de `empleo` | Si es la dueña principal de algún negocio donde trabaja. Abre cada uno para mirarlo y deja el contexto como estaba (R53) |
| `identidad.mis_lugares` | El servidor, en `GET /api/cuenta/negocios`, con la persona abierta y sin negocio | Dónde trabaja, también suspendida: el nombre, si es la dueña principal, sus roles y la versión que pide dejarlo (R53). Solo lo suyo. Solo en la base pública |
| `identidad.dejar_negocio` | El servidor, en `POST /api/cuenta/negocios/{id}/dejar`, con la persona abierta y sin negocio | La persona deja de trabajar ahí, activa o suspendida: queda de baja, sin roles, y se cancelan las invitaciones que mandó. Con su `op_id` y la versión que vio (CV057): un pedido atrasado no saca a quien volvió. La dueña principal no puede (CV483); donde nunca estuvo, CV090. Si la persona está ocupada, 55P03 sin esperarla (R53). Solo en la base pública |
| `identidad.vaciar_invitaciones_vencidas` | Solo `empleo.trabajo_anonimizar_vencidos`, sin contexto (R6) | Las invitaciones que vencieron sin aceptarse quedan vencidas y sin correo, y su alta permitida, inactiva y sin el correo (RF-TAL-20). Salta sin esperar el negocio que está invitando o aceptando |

Las rutas de `identidad` en el servidor son `/api/auth/*`, `GET /api/cuenta`,
`GET /api/cuenta/negocios` y `POST /api/cuenta/negocios/{id}/dejar` (R53),
`GET /api/negocios`, `POST /api/sesion/negocio`, `POST /api/negocios`, las del
segundo paso, las de integrantes e invitaciones («Integrantes (R6)») y, con «La
web arranca», `GET /api/menu` («El menú de la persona»). Las reglas de todas
las rutas están en `empleo.md`, «Las rutas».

Del código del servidor, `aplicaciones/servidor` importa de
`@coddvisor/identidad/servidor` (su `publico.ts`), además de las rutas, dos
funciones sobre los fallos: `resumenDelFallo`, que anota un error sin su
mensaje, y `seRepite`, que dice si un fallo de la base es uno de los cinco que
se pueden repetir (40P01, 40001, 55P03, 57014 y QUEUE_TIMEOUT). Las usa
`alFallar`, el último lugar donde el servidor atrapa un fallo, y `seRepite`
también la usan las rutas de identidad que responden distinto ante un cruce
(entrar al único negocio, abrir uno). Viven aquí porque identidad ya conoce
esos códigos y el servidor ya importa de aquí; empleo y tesorería no las
importan: sueltan el error y `alFallar` lo traduce (RNF-DIS-03, decisión 1 de
`arquitectura/funciones/2026-12-20-errores-de-la-base-en-un-lugar/plan.md`).

## Entrar: Better Auth solo para entrar

(Decisión C8 del 6-dic-2026, anotada en
`../research_notes/investigacion-del-stack-indice.md`, sección 5.)

Better Auth hace la entrada con Google (PKCE, la sesión y su cookie) y, en
Talento, monta la del correo con un código (vea «Entrar con el correo y un
código»). La
membresía, los roles, los permisos y las invitaciones quedan en `identidad`:
no se usan sus organizaciones. Antes de escribir rutas se ensaya, en una
tarde, que cumpla seis condiciones:

1. Sus tablas y columnas en español, en el esquema `control`, con Drizzle 0.45
   y PGlite.
2. Identificadores uuid y sin `on delete cascade`.
3. No guarda los tokens de Google, y pide solo openid, email y profile.
4. La sesión se guarda resumida.
5. Unir cuentas por correo, apagado.
6. El gancho antes de crear la cuenta puede negar el alta, y borrar pasa a
   cambiar el `estado`: un adaptador cambia `delete` por `estado =
   'eliminado'`, un disparador rechaza `delete`, y `deleteUser` está apagado.

Si falla una, se cambia a una librería de OIDC con la sesión propia, guardada
resumida. Lo decide el equipo.

## Lo que se decidió al construir R1 (6-dic-2026)

- **El mismo correo con otro identificador de Google se rechaza.** Better
  Auth vuelve a `/entrar?error=account_not_linked`, y la pantalla muestra
  `identidad.entrar.errores.cuenta_ya_existe`, que pide escribir a soporte.
  No se une por correo: el correo de Google puede cambiar de dueño.
- **Empezar a entrar no escribe en la base (23-dic-2026, R32).** El `state`, el
  código de PKCE y el regreso viajan cifrados, con una llave que sale del
  secreto del servidor, en la cookie `__Host-<prefijo>.oauth_state`, que dura
  10 minutos (`storeStateStrategy: "cookie"` de Better Auth 1.7.30). Vale para
  toda entrada web que monta identidad: Talento y el sistema.
  - **Por qué.** Antes, cada intento dejaba en `control.verificacion` una fila
    con el estado y el código de PKCE en claro, y «nada se borra» la guardaba
    para siempre: con muchos intentos, la base se llenaba.
  - **El único uso** lo cuidan el navegador, que suelta la cookie al volver, y
    Google, que da cada código para una sola vez. Un proveedor que acepte dos
    veces el mismo código obliga a revisar esta decisión.
  - **Si cambia el secreto**, o la cookie llega alterada, la vuelta termina en
    la entrada con `?error=state_invalid`: la persona empieza otra vez, y el
    conteo del sistema no lo suma como «Google falló».
  - **Con la base caída**, empezar a entrar responde bien y el fallo sale al
    volver de Google, donde sí se lee la cuenta. Esa vuelta es un 302 a la
    entrada con `?error=internal_server_error`, y deja en el registro una línea
    que empieza por `[servidor]`, como las demás fallas que se cuentan.
  - **Límite: el largo del regreso.** Cada carácter del regreso, o de la
    dirección a la que vuelve un error, suma dos a la cookie. Si los dos pasan
    de unos 1700 caracteres en total, la cookie pasa de 4096, el navegador la
    descarta y nadie termina de entrar. Hoy la cookie más larga que deja la web,
    con su nombre, mide unos 660.
  - **Límite: salir en otra pestaña.** Salir de la cuenta quita también la
    cookie de la entrada (`deleteSessionCookie`, en Better Auth 1.7.30). Si en
    una pestaña se está entrando y en otra se sale, en la misma aplicación, esa
    entrada vuelve con `?error=state_mismatch` y la persona empieza otra vez.
  - **La retención que quedó pendiente en R1** ya no hace falta para lo nuevo.
    Qué hacer con las filas que ya se juntaron lo decide R32 aparte (T11 y T12).
- **Índices parciales `where estado <> 'eliminado'`** en `control.sesion` y
  `control.verificacion`: lo eliminado no pesa en la búsqueda.
- **La cookie de Talento se llama `__Host-coddvisor-talento`.** Con
  `useSecureCookies: false`, su propio nombre y `secure: true`, `httpOnly`,
  `sameSite: lax` y `path: /`, sin dominio. El prefijo `__Host-` obliga al
  navegador a todo eso. Lo prueba el servidor. El nombre lo pone la
  aplicación, no identidad (vea abajo, «La entrada la pone la aplicación»).
- **Better Auth apaga sus revisiones del origen y del regreso cuando corre en
  pruebas.** Aquí se encienden siempre (`disableOriginCheck: false` y
  `disableCSRFCheck: false`), para que las pruebas prueben lo que corre en
  producción. El servidor, además, rechaza con 403 todo lo que cambia algo
  sin el origen de Talento.
- **El pase de Google suelto está apagado (15-dic-2026).** Better Auth acepta
  en `POST /sign-in/social` (y en `/link-social`, que aquí no existe desde el
  22-dic-2026) un `idToken` de Google mandado por el cliente: un pase válido sirve hasta que vence, tantas veces
  como se mande, sin PKCE ni un nonce que se gaste. Eso va contra RF-TAL-01
  («una vuelta de Google abre una sola sesión»). `crearAutenticacion` pone
  `disableIdTokenSignIn: true`, y toda entrada web que monta identidad (Talento
  y el sistema) entra solo por el flujo con código y PKCE: un pase suelto
  vuelve con 404 `ID_TOKEN_NOT_SUPPORTED`. La app de Talento tendrá su propia
  entrada, con un nonce que el servidor da y gasta (R16).
- **Unir otra cuenta de Google no existe (22-dic-2026, R32).** Ninguna
  pantalla la usa y unir cuentas por correo ya estaba apagado, pero
  `POST /link-social` seguía abierta: con la sesión abierta dejaba una
  verificación de entrada que no se borraba. `crearAutenticacion` la pone en
  `disabledPaths`, junto a `/update-user` (RF-TAL-01), y la ruta responde 404
  en toda entrada web que monta identidad (Talento y el sistema). Lo prueba el
  servidor.
- **El portero firma el contexto.** `portero.abrir_negocio` y
  `abrir_persona` revisan la llave del servidor contra su resumen en
  `control.llave_del_portero` y escriben el contexto con una firma atada a la
  transacción. Un contexto escrito a mano con `set_config`, o copiado de otra
  transacción, no vale.
- **El rubro y el plan no se anotan todavía.** `configuracion` no existe aún
  en el monorepo nuevo; el alta crea el negocio, la empresa, el local y el
  dueño principal.
- **La clase `persona` llega con R3.** Ninguna tabla de R1 es de una persona;
  `portero.abrir_persona` ya fija la cuenta para cuando la haya.

## Lo que corrigió la revisión adversaria de R1 (6-dic-2026)

- **Repetir el `op_id` del alta pasa por la misma revisión del portero.** Si
  la cuenta ya no tiene una membresía activa en ese negocio, o el negocio ya
  no está activo, `identidad.abrir_negocio` falla con CV037 y la ruta
  responde 404, sin anotar nada en la sesión.
- **`identidad.asignacion` es `custodia`.** Era `negocio`, y la aplicación
  podía darse el rol de dueño.
- **La base exige lo que antes solo exigía el gancho.** La cuenta nace con el
  correo verificado, en minúsculas y con un alta vigente (CV039); el local,
  con una zona horaria que existe (CV038).
- **Las tablas de control que edita Better Auth llevan sus sellos (BD-09).**
  Los pone la base; `creado_por` queda vacío cuando escribe Better Auth.
- **Listar y cerrar sesiones cierra de verdad.** Una sesión que el pedido no
  buscó por su token se entrega como `resumido:<hex>`, que se vuelve a buscar
  sin resumirlo otra vez. El token en claro de la sesión propia se recuerda
  solo durante el pedido.
- **`GET /api/cuenta` pasa por el portero.** Una cuenta eliminada o suspendida
  responde 401 aunque su sesión siga viva.
- **En Talento, leer la cuenta elige el negocio.** Si la sesión no tiene
  ninguno y la cuenta trabaja en uno solo, `GET /api/cuenta` lo anota, solo si
  sigue sin ninguno. Con dos o más no se elige (plan de R16, decisión F). El
  sistema no lo hace: allí la persona elige de la lista. La web pide la cuenta
  y la página a la vez: lo que pide un negocio antes de que quede anotado usa
  ese mismo, solo para ese pedido y sin escribir la sesión
  (`servidor/unico-negocio.ts`). (Cambio del 23-dic-2026: antes respondía 404.)
- **La cuenta dice si falta elegir (R24, 23-dic-2026).** `GET /api/cuenta` de
  Talento suma `negocioPorElegir`: verdadero si quedó sin negocio activo y la
  persona trabaja en alguno, porque tiene dos o más o porque iba a entrar al
  único y se cruzó con otra operación. Si al entrar al único ya no es
  integrante (le dieron de baja en ese momento), es falso. Sale de la misma
  lectura de la lista, que se hace solo si la sesión no tiene negocio. El
  sistema no lo manda: allí la cuenta no lee la lista. `negocioActivo: null` no
  quiere decir que la persona no tenga negocio.
- **La sesión se lee una vez por pedido (R24, 23-dic-2026).** `lectorDeSesion`
  recuerda lo leído mientras dura el pedido, aparte por cada aplicación, y
  `lectorConSuNegocio`, el único negocio que encontró. Así lo que se comprueba
  y lo que se guarda usan el mismo negocio. Cuelga de los encabezados del
  pedido: no pasa a otro pedido ni a otra persona, y una baja vale desde el
  siguiente. Quien cambia la sesión dentro de un pedido (elegir, abrir un
  negocio, aceptar una invitación, entrar al único, `/api/auth/*`) olvida lo
  leído. Por eso el tope del cuerpo, que a veces cambia el pedido por otro, va
  antes de la primera lectura.
- **Dos entradas a la vez de la misma persona nueva entran las dos.** Crear la
  cuenta toma un candado por correo y devuelve la que ya nació, solo con el
  mismo proveedor e identificador.
- **Better Auth entra con su propia credencial.** El servidor recibe
  `BASE_DE_DATOS_URL` (un rol que solo toma `coddvisor_app`) y
  `BASE_DE_DATOS_URL_AUTENTICACION` (un rol que hereda
  `coddvisor_autenticacion`). Nada va en la sesión de la conexión, porque el
  repartidor de Supabase en modo transacción no la guarda.
- **RF-NEG-04 también al volver a activo un negocio**, y la revisión toma un
  candado por negocio para que dos transacciones a la vez no lo dejen sin
  dueño principal.
- **El dueño principal conserva su rol de dueño (RF-NEG-04).** Ser dueño
  principal es tener la membresía principal activa y su asignación activa del
  rol `dueno` en todo el negocio. `identidad.quedan_duenos` mira las dos, y la
  asignación tiene el mismo disparador diferido que la membresía: quitarla,
  eliminarla, desactivarla o dejarla en un solo local en un negocio activo se
  frena con CV034 al confirmar, también si la escribe una puerta de identidad.
- **La misma asignación no se anota dos veces (RF-NEG-05).** Un índice único
  sobre el negocio, la membresía, el rol y el local, parcial `where estado <>
  'eliminado'` y con `nulls not distinct`, para que dos asignaciones en todo
  el negocio también choquen.

## Entrar con el correo y un código (28-dic-2026)

(RF-TAL-55; plan de R47, `../talento/rondas/r47-entrar-con-el-correo/`.) Solo
Talento lo tiene: la aplicación pasa `codigo` a `crearAutenticacion`, con por
dónde sale el correo, la carta y el encabezado de la IP. Sin él, las rutas no
existen. Son un complemento propio de Better Auth
(`servidor/entrar-con-codigo.ts`), para que la cuenta y la sesión nazcan por
donde ya nacen con Google.

| Ruta | Qué hace |
|---|---|
| `GET /api/entrada` | Si se puede entrar con el correo, con cuántos números y cuántos minutos, y el código que este navegador tiene pendiente |
| `POST /api/auth/codigo/pedir` | 202 si el correo salió; 400 si está incompleto; 409 si el `opId` ya se usó con otro correo; 429 con cuántos segundos esperar; 503 si no salió |
| `POST /api/auth/codigo/comprobar` | 200 si entró, o con `falta: "nombre"`; 400 con cuántos intentos quedan; 410 si ya no sirve; 403 sin invitación o con la cuenta suspendida |
| `POST /api/auth/codigo/nombre` | 200 si entró; 400 sin nombre; 410 si pasó el tiempo; 403 si la invitación venció mientras tanto |

- **El código no se guarda.** Sale de un HMAC del id de su fila con una llave que
  se deriva de `AUTENTICACION_SECRETO` (`servidor/codigo.ts`). La base guarda su
  resumen, hecho con otra llave. Si cambia el secreto, los códigos en camino dejan
  de servir y se piden otra vez.
- **El código es del navegador que lo pidió.** Pedirlo deja la cookie
  `__Host-<prefijo>.codigo`, cifrada, con el id y el correo. Dura 20 minutos más que
  el código, para decir que venció a quien vuelve tarde, y se va al entrar por
  cualquier camino y al salir. Un extraño no gasta los intentos de nadie, porque no
  tiene su cookie.
- **Todo ocurre junto.** Comprobar el código, crear la cuenta y crear la sesión
  van en una sola transacción. Si algo falla en el camino, se deshace y el código
  sigue sirviendo. El adaptador da las consultas de esa transacción
  (`consultarEn`, en `servidor/adaptador.ts`).
- **El correo sale sin una transacción abierta,** después de confirmar la fila. Uno
  que no respondió en 5 segundos se repite con su misma llave; si Resend dice que el
  primero sigue en camino, se le pregunta cada segundo, hasta diez veces. Si al final
  no se sabe si salió, la pantalla dice que no, y si llega, su código sirve.
- **Repetir un pedido que no salió no lo manda:** se saltaría el tope por correo.
  Pedir de nuevo es otra operación, que sí se cuenta.
- **Pedir un código no mira cuentas, altas ni invitaciones.** Responde lo mismo, y
  tarda lo mismo, para cualquier correo. Una prueba compara los tres casos.
- **El Google que llega después** a una cuenta que nació con un código se suma solo
  si Google asegura ese correo: los de `@gmail.com` y los de una organización (el
  `hd` de su pase). Con otro, la vuelta termina en `?error=correo_pide_codigo`; con
  la cuenta suspendida, en `?error=cuenta_suspendida` (`servidor/sumar-google.ts`).
  Unir cuentas en Better Auth sigue apagado.
- **Acertar un código saca al Google que no asegura ese correo** (decisión 12 de R47).
  Al entrar a una cuenta que ya existe y cuyo correo no es de Gmail,
  `identidad.soltar_google` deja su Google `eliminado`, sin su identificador, y cierra
  las sesiones que abrió, en la misma transacción. Las de un código siguen. Uno soltado no cuenta para
  nada: su dueño lee que pida un código, y el de una organización se suma solo la
  próxima vez que entra. Quien volvía de Google en ese momento no deja una sesión
  abierta: la base la frena (CV381), y lee que pida un código.
  - Si alguien del equipo tiene un Google que no asegura su correo, entrar con un
    código le quita el panel: se le invita con otro correo.
  - Ese Google, si después cambia de correo, ya no llega a la cuenta: es de quien
    entre con él, como uno nuevo.
  - Queda un caso que se acepta: la base no sabe con cuál Google nace una sesión. Si,
    en los milisegundos en que uno vuelve, un código lo suelta y además la dueña suma
    el suyo, esa sesión nace. Se cierra al entrar otra vez con un código.
  - Al restaurar una copia de la base vuelven los Google que se soltaron después de
    ella. Se sueltan otra vez cuando la persona entra con un código.
- **La sesión dice cómo nació** (`entro_con`), y `GET /api/cuenta` lo repite en
  `entroCon`. El panel del equipo exige `google`.
- **Está apagado sin las dos llaves:** `CORREO_DE_CODIGOS_LLAVE` y
  `CORREO_DE_CODIGOS_REMITENTE`. Sin una, `GET /api/entrada` dice
  `conCorreo: null` y la pantalla ofrece solo Google.
- **Límites que se aceptan (revisión adversaria del 28-dic-2026).**
  - Dos pestañas del mismo navegador que piden a la vez: vale el código de la que
    respondió última. Con el otro, se pide uno nuevo.
  - Si alguien cambia cuántos números lleva el código mientras uno está en camino,
    ese no abre.
  - Con un «+» en el correo, un mismo buzón recibe más que su tope: lo frena el de la
    conexión.
  - Quien pide para el correo de otra persona puede notar, por el tope, que hace poco
    se pidió uno. No dice si tiene cuenta.
- **Los códigos viejos se vacían solos.** El trabajo `limpiar_codigos`
  (`servidor/trabajos.ts`), cada hora, quita la huella de la conexión de los que
  pasaron un día y lo demás de los que pasaron 30
  (`identidad.dias_para_vaciar_un_codigo`), por vueltas de 500 hasta que no queda
  nada. Si una vuelta falla, la recupera la siguiente; si se abandona, la vigía lo dice.
  Su hora la deja «Preparar la base de Talento»: hasta que ese flujo corre, no se
  limpia nada, y no se enciende la entrada con el correo.

## La entrada la pone la aplicación (6-dic-2026)

(Revisión adversaria de R1.) identidad no escribe nada de Talento en su
código. `crearAutenticacion` recibe de la aplicación que la monta un
`EntradaDeLaAplicacion`:

| Dato | Talento hoy |
|---|---|
| `origen` | `TALENTO_ORIGEN` |
| `origenesDeConfianza` | `TALENTO_ORIGEN` y, si hay, los de `ORIGENES_DE_CONFIANZA` |
| `cookie.nombre` y `cookie.prefijo` | `__Host-coddvisor-talento` y `coddvisor-talento` (la de la entrada sale del prefijo: `__Host-coddvisor-talento.oauth_state`) |
| `urlDeError` | `TALENTO_ORIGEN` + `/entrar` |

Lo arma `aplicaciones/servidor/src/talento.ts`. El servidor usa la misma lista
para aceptar o rechazar con 403 lo que cambia algo. identidad se niega a
montarse con una cookie sin el prefijo `__Host-`, con su origen fuera de la
lista o con un regreso de error que no es de un origen de confianza. El sistema
de gestión pasará los suyos sin tocar el código de identidad.

**Deuda.** Los permisos `talento.publicar_avisos` y
`talento.revisar_postulantes` los siembra todavía la migración de identidad
(`20261207140000_identidad.sql`) y los nombra `modulos/identidad/registro.ts`.
Se quedan ahí hasta que exista un registro de permisos por módulo: entonces
los siembra `empleo`, con su propia migración, y identidad deja de nombrarlos.

## El segundo paso del equipo de Coddvisor (R2, 7-dic-2026)

El equipo (`control.equipo_coddvisor`) entra con Google y además con un
código de una app de códigos (TOTP, RFC 6238). Desde R50 de Talento, revisar
avisos y ver las cifras se abre solo con Google por un tiempo («Qué se abre
sin el código», abajo); lo demás lo pide siempre. Rutas:
`GET /api/equipo/segundo-paso` (si tiene app), `POST
/api/equipo/segundo-paso/app` (anota una app nueva y devuelve la dirección
otpauth) y `POST /api/equipo/segundo-paso` (da el código). El secreto se
guarda cifrado con `SEGUNDO_PASO_LLAVE`; una app ya confirmada no se cambia
desde la aplicación. Con el código dado en esta sesión y sin vencer,
`portero.abrir_equipo` abre todas las partes del panel. Correo y clave para personas y negocios
llegan en una rebanada propia después de R7 (decisión de la fundadora del
7-dic-2026).

**Muchos códigos equivocados bloquean el segundo paso** (revisión adversaria
de R2). Cuántos intentos y cuántos minutos de bloqueo son datos de la fila del
equipo (`intentos_del_segundo_paso`, de 3 a 10, de fábrica 5;
`minutos_de_bloqueo`, de 1 a 1440, de fábrica 15). Mientras dura, la ruta
responde 429 con `identidad.errores.demasiados_codigos`, aunque el código sea
bueno. Un código correcto vuelve a cero la cuenta de intentos.

Desde el 24-dic-2026, en Talento, llegar al tope además cierra la sesión que mandó
los códigos equivocados; las demás de la persona siguen (RF-NEG-15). La puerta recibe
la sesión solo donde la base la sabe usar (`segundoPaso.cierraLaSesionEquivocada`, en
`rutas.ts`): la del ERP todavía no.

**Qué se abre sin el código** (R50 de Talento, 23-dic-2026; cambia la decisión
D4). El portero firma, con la persona y la transacción, qué partes del panel
abrió (`nucleo.firmar_partes_del_equipo`): todas con el código; sin él, solo las
que diga `identidad.partes_de_la_entrada`. `identidad.equipo_puede(parte)` pide
las dos cosas: que el rol tenga la parte y que esté abierta. Sin firma, o
cambiada a mano, no hay ninguna.

- **En la base pública,** esa función lee `control.entrada_sin_codigo` y la hora
  en que nació la sesión (`control.sesion.creado_en`, que pone la base). Hoy
  tiene dos filas: `cola` y `cifras` de Talento, por 12 horas. Usar la sesión no
  las alarga; entrar otra vez con Google crea una sesión nueva.
- **En la base del ERP** no devuelve ninguna: el código se pide siempre. Son tres
  líneas de `DERIVA_PERMITIDA` (`paquetes/base/deriva.ts`).
- **Lo que siempre pide el código:** `quienes`, `accesos`, `mensajes` (abrir y
  marcar lo que alguien le escribió a Coddvisor, con su nombre y su correo) y
  toda parte nueva. La tabla no acepta otra parte que `cola`, `cifras` o
  `negocios`, otro sistema que Talento ni más de 24 horas.
- **Una función nueva del equipo** pregunta su parte. El verificador frena la que
  mira a la persona sin preguntarla, y la que pide una parte que se abre sin el
  código y no está en `ABRE_SIN_EL_CODIGO`, con su porqué.
- **Qué ofrecer en la página:** `identidad.mis_partes_sin_codigo()`.
- **«Quién ve el panel»** dice la última vez de cada persona: lo más reciente
  entre su último código y su última entrada a Talento desde que tiene el rol.
- **Se cierra** poniéndole fin a las dos filas, en una migración. Talento no se
  abre al público con la regla puesta (RF-TAL-33).

## La app de códigos espera antes de dar accesos (RF-NEG-15, 24-dic-2026)

Con una sesión ajena abierta, alguien podía anotar su propio celular como la app de la
dueña y dar accesos enseguida. Ahora una app nueva espera, y mientras tanto la persona se
entera y la quita. Plan: `../funciones/2026-12-23-estrenar-el-segundo-paso/`, solicitud 1.
Vive solo en la base pública (su decisión 1): lo que difiere de la del ERP está en
`DERIVA_PERMITIDA`, con su porqué.

- **En qué está una app no se guarda: se deduce.** Lo dice solo `identidad.app_de`:
  `no_tiene` (ninguna, o una sin su primer código), `espera` o `vale`. Toda puerta pregunta
  ahí. La fecha desde la que vale se fija una sola vez y no se mueve: cambiar las horas
  no toca a quien ya esperaba.
- **Quién espera.** Solo quien puede dar accesos (`identidad.puede_dar_accesos`). A quien
  todavía no puede, la espera le empieza cuando pueda: al dar un código o al leer
  `identidad.mi_app`.
- **Qué frena.** Invitar, cambiar un rol, reactivar y, para el equipo de Coddvisor, pedir un
  acceso y aceptarlo en el destino (`identidad.exigir_app_que_vale`). La persona que recibe el
  acceso no espera: le basta una app con su primer código dado. Suspender, dar de baja, cancelar y
  todo lo demás sigue igual. La app tiene que valer también a la hora en que empezó la
  operación, que es la que queda escrita: si la espera termina a la mitad, todavía no se da.
- **Quitar una app cierra lo que abrió.** La app es una sola para Talento y para el sistema.
  «No fui yo» cierra todas las sesiones del sistema donde se toca; en los demás, las que dieron
  un código con esa app (`identidad.quitar_la_app`). Así el panel del equipo no sigue abierto
  con una app que ya no está. (Lo encontró la revisión adversaria, 24-dic-2026.)
- **Con la llave del sistema** solo se miran los negocios que lo tienen. A quien da accesos solo
  en una tienda de Talento, la espera le empieza al entrar a Talento.
- **Una invitación vale lo que la app con que se mandó.** Si después se quita, ya no se
  puede aceptar (CV085), aunque quien invitó anote otra.
- **Un pedido de acceso, igual.** Si quien lo pidió o quien lo aceptó en el destino quita
  después su app, ese pedido ya no se puede aceptar ni decidir (CV108): se pide de nuevo
  (`identidad.dio_con_una_app_que_sirve`).
- **Las apps de antes** siguen valiendo si su cuenta ya daba accesos. Las que nunca dieron
  su primer código quedaron quitadas.
- **Las puertas que ya están y todavía no tienen ruta:** preparar con la prueba de quién es
  (`preparar_mi_app`), «No fui yo» (`no_fui_yo`) y «Comprobar que es la mía»
  (`comprobar_mi_app`). Las usan las solicitudes 2 y siguientes.
- **La lista cerrada** `PUERTAS_QUE_DAN_ACCESO` (`paquetes/base/verificador.ts`) nombra toda
  función que escribe un acceso. Una nueva que no esté, o que esté y no mire la app, hace
  fallar la revisión. Lee el texto de cada función sin comentarios, y no acepta una orden armada
  en el momento (`execute`), porque no se puede leer qué escribe.
- **Los plazos** son datos de `identidad.regla`: minutos de la prueba, horas de espera y días
  del aviso, entre otros.
- **El candado** `segundo_paso|cuenta` va al final, después de los integrantes, la operación
  y las filas. Quien da un acceso lo toma compartido; quien prepara, confirma, comprueba o quita
  la app, y quien cuenta un código equivocado, entero. Después de él va el de las sesiones de la
  cuenta (`identidad.trabar_sesiones_de`), que también toman primero `anotar_prueba` y
  `olvidar_cuenta`.
- **Errores.** CV360 no tiene app que sirva (403), CV361 espera (403, con el instante desde el
  que vale en `detalle`, si ya lo tiene), CV362 en un caso (403), CV363 la prueba falta, venció
  o ya se usó (403), CV364 la app ya vale (409), CV365 la app cambió (409), CV366 falta que
  otra persona la confirme (403), CV367 es lo propio (403), CV368 invitación en pausa (409),
  CV369 caso ya resuelto (409). La base usa hoy CV360, CV361 y CV363 a CV365; los demás ya
  tienen su frase para las solicitudes que siguen.

## El equipo de Coddvisor se invita desde el panel (R44 de Talento, 28-dic-2026)

(RF-TAL-52, RF-TAL-06, RF-TAL-16, RF-TAL-25. Plan:
`../talento/rondas/r44-el-equipo-se-invita/`. La base llegó con la solicitud 1, y las rutas
y el correo con la 2, el 30-dic-2026. Las pantallas llegan con la 3 y encender con la 4.)

- **Nace apagada.** Invitar, enviar otra vez, cambiar un rol y devolver el acceso piden la
  parte `sumar_al_equipo`, que hoy no tiene ningún rol: responden CV052 a cualquiera.
  Encender es una fila con fecha en `control.parte_del_rol_del_equipo`. Cancelar, quitar,
  corregir un nombre y ver las listas piden `quienes`, que ya tiene quien administra.
- **Las tablas.** `control.invitacion_al_equipo`, `control.nombre_del_equipo`,
  `control.cambio_del_equipo` (el historial, un libro) y `control.envio_de_correo` (la
  bandeja). La aplicación no lee ninguna.
- **Las puertas.**

  | Puerta | Qué hace |
  |---|---|
  | `invitar_al_equipo`, `enviar_otra_vez_al_equipo` | Dejan la invitación pendiente, con su enlace. Gastan un código nuevo de la app y cuentan para el tope del día |
  | `cancelar_invitacion_al_equipo` | La deja sin efecto. Sin código |
  | `ver_invitacion_al_equipo` | Sin sesión o con otra cuenta, solo cómo está |
  | `aceptar_invitacion_al_equipo` | La acepta la cuenta de ese correo, entrando con Google y con su propia app |
  | `cambiar_rol_del_equipo`, `devolver_al_equipo` | Abren otro lugar, que dice a cuál sigue. Gastan un código |
  | `quitar_del_equipo`, `corregir_nombre_del_equipo` | Sin código |
  | `personas_del_equipo`, `invitaciones_al_equipo`, `historial_del_equipo` | Las tres listas, por cursor |
  | `roles_que_se_dan_al_invitar`, `numeros_del_equipo` | Los roles que hoy se ofrecen, los días que vale una invitación, cuántas salen por día y los años con nombre: la pantalla no los lleva escritos |
  | `ya_hizo_en_el_equipo` | Si quien pide ya hizo esa operación: así repetirla no cuenta como un código equivocado |
  | `cuidar_el_equipo` | El trabajo de cada hora: vence, vacía y, a los 2 años, quita las personas |
  | `tomar_correo_al_equipo`, `anotar_correo_al_equipo` | El trabajo toma un correo de la bandeja y anota cómo le fue |

- **Las rutas** (`modulos/identidad/servidor/rutas-del-equipo.ts`; las monta solo Talento).
  `GET /api/equipo/personas`, `/personas/invitaciones` y `/personas/historial`, por cursor.
  `POST /api/equipo/personas/invitaciones`, `/{id}/reenviar` y `/{id}/cancelar`.
  `POST /api/equipo/personas/{lugar}/nombre`, `/rol`, `/quitar` y `/devolver`.
  `POST /api/equipo/invitacion/ver` y `/aceptar`.
  - Lo que el rol no ve, o hoy está apagado, responde 404, como a quien no es del equipo.
  - El código se compara y se cuenta con el candado de la app (`revisar-codigo.ts`): a los
    cinco equivocados se bloquea, aunque lleguen cien a la vez. Uno malo no llega a la puerta,
    así que no dice nada de la persona que se escribió. Repetir un pedido ya hecho responde lo
    mismo aunque su código haya pasado, y no cuenta.
  - El enlace, `{origen}/equipo/invitacion#{id}.{parte secreta}`, sale solo al invitar y al
    enviar otra vez. Ninguna lista lo trae.
  - `ver` no pide sesión, y tiene un freno por conexión
    (`INVITACIONES_POR_IP_POR_HORA`, 60 de fábrica). La IP no se guarda.
- **El correo.** Invitar lo anota en la bandeja en su misma transacción, y el trabajo
  `enviar_correos` lo manda (`correos-del-equipo.ts`): sale en dos o tres minutos.
  - El reloj de la base mira cada minuto si hay alguno (`hay_correos_por_mandar`), y encola el
    trabajo solo si lo hay.
  - El trabajo lo esconde mientras sale. Si se cae a la mitad, vuelve a salir con el mismo id,
    que es la llave con que Resend reconoce que ya lo mandó.
  - Si no sale, espera uno, dos, cuatro minutos, y nunca más de una hora, hasta que la
    invitación vence. Una dirección que no sirve queda fallida.
  - Resend olvida la llave a las 24 horas. La bandeja anota desde cuándo pudo haber salido
    sin que se sepa (`pudo_salir_en`), y pasado ese día no lo repite: queda fallido, y quien
    administra envía la invitación otra vez.
  - La lista dice cuántas veces se intentó: pendiente con una o más es que no salió todavía.
  - Los nombres van en la carta sin signos de dirección ni letras que no se ven: los escribe
    una persona, y muchos programas de correo vuelven enlace lo que se le parece.
  - Tomar un correo no traba su invitación: quitar a quien la mandó salta las trabadas, y esa
    quedaría sin cancelar.
  - Sin `CORREO_DEL_EQUIPO_LLAVE`, `CORREO_DEL_EQUIPO_DIRECCION` o `TALENTO_PAIS` está
    apagado: la invitación queda hecha, y la respuesta lo dice con `correoEncendido`.

- **El enlace no se guarda.** `enlace_al_equipo` lo calcula de la invitación y su número de
  envío con el secreto de la base; la invitación tiene solo su resumen. Enviarla otra vez
  cambia el número, y el enlace anterior deja de abrir.
- **La cuenta del correo invitado.** Cada invitación tiene su alta en
  `control.alta_permitida`, con el mismo id. La crea, la alarga y la vacía un disparador, venga
  el cambio de donde venga. Se sella como el sistema: no dice quién invitó.
- **El código se gasta en un solo lugar,** `exigir_codigo_del_equipo(paso)`. No alcanza con el
  que se dio al entrar. El verificador falla si una puerta que da un acceso no lo llama.
- **Quien la mandó por última vez tiene que poder sumar todavía,** con la misma app con que la
  mandó. Si no, al verla y al aceptarla se lee que quedó sin efecto.
- **Quitar a alguien, o dejarlo sin poder sumar,** cancela las invitaciones que mandó por
  última vez, a nombre de quien lo movió. Quitarlo cierra además el pedido de acceso que
  esperaba su respuesta.
- **Un lugar del panel** empieza en ese momento y lo abre la propia persona al aceptar. No
  sigue a uno eliminado, y no nace una invitación para quien ya es del equipo.
- **Una invitación cerrada no revive:** la base no deja anotar otro correo suyo ni volver a
  activar su alta. En la bandeja solo entra el envío vigente.
- **Sumar a alguien por otro camino** (el flujo revisado o un pedido) deja sin efecto la
  invitación pendiente a su correo. El historial lo anota como hecho por la base, sin decir quién.
- **Quien era del piso no vuelve desde el panel** (CV472): lo devuelve el flujo que lo sacó.
- **Olvidar a una persona** vacía los nombres con que se la mostró y la invitación que
  esperaba, y deja eliminados sus lugares: el panel no la muestra ni la nombra más, tampoco si
  conserva su cuenta por un negocio. Mientras es del equipo no se la olvida (CV072).
- **Pasados los 2 años,** la lista no muestra a quien salió, y el historial no nombra a nadie.
- **Al restaurar una copia,** `cancelar_invitaciones_al_equipo()` cancela las que esperaban.
  La ejecuta solo `coddvisor_olvidos`, el rol del flujo que restaura (R21). Ese flujo todavía
  no existe: la llamará la herramienta de su T70. Cada acceso que se quita o se cambia desde el
  panel queda además en `control.acceso_retirado`, para volver a cerrarlo.
- **Repetir un pedido.** El mismo `op_id` devuelve lo mismo, también si no cambió nada. El de
  una invitación que ya se cerró responde CV467, no un enlace que ya no abre.
- **A la vez.** Las puertas piden *read committed* (CV055), y vuelven a mirar la parte de quien
  actúa cuando ya tienen el último candado: mientras esperaban pudieron quitarle el acceso.
- **Los pedidos de acceso** (`pedir_acceso`, `responder_pedido`) miran toda la cadena de
  lugares de la persona, no solo el último, y toman el mismo candado (RF-NEG-12).
- **El orden de los candados.** La operación, la persona (`empleo.persona|cuenta`), su lugar en
  el equipo (`control.equipo_coddvisor|cuenta`; si son dos, en orden), las invitaciones a un
  correo (`identidad.trabar_invitaciones_de`), la fila, el rol, el tope y al final la app de
  códigos.
- **Errores.** CV460 la invitación no existe o el enlace no es el vigente, CV461 ya es del
  equipo, CV462 ya tiene una pendiente, CV463 estuvo y se le puede devolver, CV464 el tope del
  día (con desde cuándo), CV465 ese rol no se da, CV466 cambió desde que se vio, CV467 ya no vale
  (el detalle dice aceptada, vencida, cancelada o sin_efecto), CV468 es para otro correo, CV469
  se acepta con Google, CV470 no está en el equipo, CV471 es uno mismo y CV472 es del piso. El
  servidor los dice con sus palabras: unas para quien administra y otras para quien recibió la
  invitación.

## Integrantes (R6, 8-dic-2026)

La dueña suma a su equipo con un rol, en todo el negocio o en un local
(RF-TAL-18). Las decisiones están en `../talento/propuestas/talento.md`, «Lo que se
decidió el 8 de diciembre de 2026: integrantes (R6)».

- **Invitar.** `POST /api/negocio/invitaciones` con el correo, el rol y el
  local si el rol es de un local (`identidad.rol.alcance`). La base saca el
  token del `op_id` y de su secreto (`identidad.token_de_invitacion`), guarda
  solo su SHA-256 y el servidor devuelve el enlace
  `{origen}/invitacion#{negocio}.{token}`, para copiar o mandar por WhatsApp:
  no hay proveedor de correo. La invitación crea un alta permitida del correo
  que vence con ella (`identidad.dias_de_la_invitacion`, de fábrica 7): la
  persona entra con Google sin otra alta. Repetir el `op_id` devuelve la misma
  invitación y el mismo enlace, también después de aceptada (cambio del
  8-dic-2026: antes cambiaba el token). La huella de la operación es una firma
  con el secreto de la base, no un SHA-256 que se pueda probar con un correo
  adivinado. Mientras la invitación está pendiente, el mismo `op_id` con otros
  datos es CV051; al vaciarse (aceptada, cancelada o vencida), la huella pasa a
  no llevar el correo, y desde entonces la repetición ya no puede revisar que
  el correo sea el mismo: el mismo `op_id` con otro correo, el mismo rol y el
  mismo local devuelve la invitación original y no invita a nadie. Es el
  precio, aceptado, de no guardar el correo.
  La aplicación no lee `identidad.invitacion` ni `identidad.operacion`: salen
  solo por sus puertas (02, «Lo que sale solo por una puerta»). Pide `identidad.invitar`, el segundo paso
  de la sesión (02, «Lo grave») y un rol de `identidad.rol_que_se_da`.
- **Aceptar.** `POST /api/invitaciones/ver` y `/aceptar` con el código que va
  después de `#` (nunca en la dirección, que queda en registros). Un solo uso,
  solo para la cuenta con ese correo; al aceptar o cancelar se vacía el correo
  de la invitación, y su alta queda inactiva y con `aceptada:<id>` o
  `cancelada:<id>` en lugar del correo. Al aceptar, la base revisa otra vez que
  quien invitó siga activo, pueda dar ese rol y tenga todavía
  `identidad.invitar` en el local de la invitación (sin local, en todo el
  negocio) (si no, CV085) y que el tope del
  plan alcance (CV084). Si la persona está ocupada en otra operación de empleo,
  aceptar no espera: responde «intente de nuevo» (503). Repetir aceptar cuando
  ya no es integrante responde CV085 y no deja el negocio abierto en la sesión. Si vence sin aceptarse, el trabajo
  `anonimizar_vencidos` de empleo llama a
  `identidad.vaciar_invitaciones_vencidas`: la invitación queda vencida y sin
  correo, y su alta, inactiva y con `vencida:<id>` en lugar del correo
  (RF-TAL-20). El trabajo también encuentra las invitaciones pendientes y
  vencidas cuya alta ya no está activa. Olvidar a una persona vence y vacía
  sus invitaciones pendientes (RF-TAL-16). El alta guarda el negocio de la invitación
  (`control.alta_permitida.negocio_id`) para que el trabajo abra solo ese
  negocio. (Cambio del 8-dic-2026: antes, el correo de una invitación vencida
  quedaba en su alta permitida.) Quien estaba de baja vuelve, al aceptar una
  invitación nueva, con la misma membresía y el rol nuevo. El negocio queda activo en la sesión.
- **Tope.** El derecho del plan `identidad.integrantes_por_negocio` cuenta las
  membresías activas y las invitaciones pendientes (de fábrica: gratis 1,
  contrata seguido 3, varios locales 10). CV084. Se revisa al invitar y otra
  vez al aceptar, con la hora del momento (`clock_timestamp`).
- **Cambiar el rol, suspender, reactivar, dar de baja.** Con
  `identidad.administrar`, sobre la versión que vio la pantalla (CV057).
  Cambiar el rol archiva el de antes (sus sellos dicen quién y cuándo) y sube
  la versión de la membresía. Dar de baja archiva sus roles. A quien está de
  baja no se lo reactiva ni se le cambia el rol: se lo invita de nuevo (CV092
  con el detalle `de_baja`, 409 con `identidad.errores.de_baja_se_invita`).
  (Cambio del 8-dic-2026: antes se lo reactivaba sin rol.) Suspender o dar de
  baja a alguien cancela las invitaciones que dejó pendientes. Una invitación
  a dueño solo la cancela el principal (CV089). Nadie se cambia a sí mismo por estas puertas
  (CV092); al principal no se lo toca; a otro dueño, solo el principal (CV089,
  RF-NEG-04). Una suspensión vale desde el pedido siguiente: el portero relee
  la membresía en cada uno, y las puertas de empleo la revisan otra vez después
  de cada espera.
- **Sumar un local.** `POST /api/negocio/locales`, con `identidad.administrar`
  en todo el negocio (hoy, solo el dueño). No pide el segundo paso: no da
  acceso.
- **Borrar la dirección de los locales.** `POST /api/negocio/locales/olvidar`
  (R21), con el mismo permiso y solo para la única persona del negocio (403 con
  otra), que ya pidió que olviden sus datos de Talento (409 si no). El negocio
  queda sin locales, `GET /api/negocio` los devuelve vacíos, y puede sumar uno.
- **El segundo paso de cualquier cuenta.** `GET /api/cuenta/segundo-paso`,
  `POST /api/cuenta/segundo-paso/app` y `POST /api/cuenta/segundo-paso`: la
  misma app de códigos del equipo, con las horas, intentos y minutos de
  `identidad.regla` (las del equipo siguen en su fila).
- **Qué puede la cuenta.** `GET /api/negocio/permisos`: sus permisos (en todo
  el negocio o en qué locales), los roles que da, si es el principal y si dio
  el segundo paso. Para esconder lo que no puede; quien decide es la base.
- **Orden de los candados.** `identidad.integrantes|negocio`, la operación,
  la fila de la invitación o la membresía, la persona (`empleo.persona|cuenta`,
  en el disparador) y al final `principal|negocio`. Aceptar toma primero, sin
  esperar, el de la persona (`pg_try_advisory_xact_lock`) y después el del
  negocio: así no se cruza con el trabajo de empleo, que los toma en ese orden.
  Entre una invitación y su alta permitida, todos toman primero la fila de la
  invitación y después la del alta: `identidad.olvidar_cuenta` y las puertas
  esperando, y `identidad.vaciar_invitaciones_vencidas` sin esperar nunca
  (`for update skip locked` en las dos; lo ocupado queda para la próxima
  vuelta). (Cambio del 8-dic-2026: el trabajo tomaba el alta antes que la
  invitación y se trababa con olvidar, 40P01.) Olvidar encuentra las altas de
  su correo por el índice `alta_permitida_por_correo`.
- **Errores nuevos.** CV084 tope (422), CV085 la invitación ya no vale (410),
  CV086 otro correo (403), CV087 un rol que no da (403), CV088 falta el
  segundo paso (403), CV089 solo el principal (403), CV090 sin membresía o no
  es del negocio (404), CV091 ya es integrante (409), CV092 un paso que no se
  hace o la propia (409).

## Las puertas, con dueño de su área (R10, 9-dic-2026)

- **Su dueño es `coddvisor_puertas_identidad`** (BD-14), un rol que no se
  salta la seguridad por fila; el del portero y el del núcleo es
  `coddvisor_puertas_nucleo`. Así la seguridad por fila de identidad vale
  también detrás de cada puerta, aunque en Supabase migre `postgres`, que se
  la salta. Las tablas de `control` no la tienen: de la cuenta y de la sesión,
  el rol del núcleo lee solo las columnas que usa el portero, el de empleo
  solo `id` y `estado` de la cuenta, y nadie de puertas lee el resumen del
  token de una sesión.
- **Cinco funciones pasaron a ser puertas.** `vaciar_invitaciones_vencidas`
  escribe lo de cuentas y la llama el trabajo de empleo. `tiene_permiso`,
  `es_integrante`, `membresia_vigente` y `ultima_entrada_antes_de` son las
  lecturas que empleo le pide a identidad. Como puertas, empleo solo las
  ejecuta, sin leer `identidad.asignacion`, `identidad.permiso_de_rol` ni
  `control.sesion`. Todavía lee directo `identidad.membresia` y
  `control.membresia_de_cuenta` (por ejemplo, `empleo.postular` para CV071). Cambió solo `security definer`: el cuerpo es el mismo, y
  las que la aplicación no ejecutaba siguen sin ejecutarlas.
- **Lo que su rol toca.** Escribe cuentas, negocios, integrantes,
  asignaciones, invitaciones y el segundo paso; no borra nada. Lee el plan del
  negocio (`configuracion`) y el equipo de Coddvisor. La lista exacta, tabla
  por tabla, está en la foto (`paquetes/base/foto/`).

## Encender y apagar módulos (12-dic-2026)

(RF-REG-03, RF-NEG-05. Plan: `../funciones/2026-12-11-medios-de-cobro/`,
parte F.)

- **Los módulos son de `configuracion`; el permiso, de identidad.**
  `configuracion` guarda qué módulos existen, cuáles se pueden apagar, cuáles
  trae cada plan y cuáles tiene encendidos cada negocio, con su fecha. Como no
  puede usar a identidad (`../bases/05-modulos.md`), su puerta
  `configuracion.anotar_modulo` no revisa el permiso: la ejecuta solo
  `coddvisor_puertas_identidad`, detrás de `identidad.encender_modulo`. La
  aplicación no la ejecuta.
- **El permiso `configuracion.modulos`** lo tiene solo el rol dueño, en todo el
  negocio. No es grave: encender un módulo no le da acceso a nadie.
- **Encender o apagar** va sobre la versión que vio la pantalla (CV057) y con
  su `op_id`. Un módulo que no existe, o que el plan no trae, es CV140; uno que
  no se puede apagar, CV141. Si ya estaba así, no se escribe un tramo nuevo.
- **Las rutas** son `GET /api/modulos`, para todo integrante, y
  `POST /api/modulos/{codigo}`, para el dueño (`servidor/rutas-de-modulos.ts`).
- **Al entrar a un negocio,** la aplicación puede sumar su propio paso
  (`alEntrarAlNegocio`), en la misma transacción que lo abre, lo elige o acepta
  la invitación. Identidad no sabe qué hace: lo conecta el servidor. Si el
  portero ya no abre el negocio, la operación se deshace entera y responde 404.
- **El negocio activo es de la sesión,** y dos pestañas la comparten: gana la
  última respuesta, aunque se haya pedido antes. Por eso encender un módulo
  manda el `negocioId` que vio el dueño; si ya no es el activo, 409.
- **`identidad.exigir_permiso` pasó a ser una puerta** para que tesorería la
  use sin leer las tablas de identidad. El cuerpo es el mismo y la aplicación
  sigue sin ejecutarla.
- **Leer y sembrar no pasan por identidad.** Todo integrante lee
  `configuracion.modulos_del_negocio`: de ahí sale el menú. El servidor siembra
  con `configuracion.sembrar_modulos` al abrir el negocio, al elegirlo y al
  aceptar una invitación. Ver `configuracion.md`.
- **Orden de los candados.** `configuracion.modulos|negocio`, después la
  operación. El permiso se revisa después de la espera.

## Entrar al sistema (12-dic-2026)

(RF-NEG-01, RF-NEG-13, RNF-SEG-01. Plan:
`../funciones/2026-12-12-entrar-con-google/`, solicitud 1.)

- **El acceso es del negocio.** `control.sistema_del_negocio` dice qué negocio
  tiene el sistema, desde cuándo y quién se lo dio. Los negocios de antes
  quedan sin fila: sin acceso. Todavía nadie de la aplicación la escribe; esa
  puerta la pone «Dar acceso por invitación».
- **La llave del portero dice su sistema.** `control.llave_del_portero` anota
  de qué sistema es cada llave (las de antes, de Talento;
  `portero.poner_llave_de` anota la del sistema). El portero firma en la
  transacción el sistema de su llave. Con la del sistema,
  `portero.abrir_negocio` abre solo un negocio que lo tiene hoy
  (`nucleo.negocio_con_el_sistema`), y `nucleo.firmar_contexto` no firma
  después un negocio que no lo tiene (CV148): ninguna puerta lo deja abierto.
  La firma del contexto cubre también el sistema firmado: quien lo vacía o lo
  cambia después con `set_config` deja sin valor el contexto, en vez de apagar
  esa revisión (`20261223100000_el_sistema_en_la_firma.sql`).
  Con la de Talento, todo sigue igual. El servidor del sistema pregunta al
  arrancar de qué sistema es su llave (`portero.sistema_de_la_llave`): con la
  de Talento no arranca. El portero del equipo (`portero.abrir_equipo_de`)
  abre a la persona solo en el sistema de su llave: la llave filtrada de un
  servidor no abre al equipo en el otro sistema
  (`20261231120000_el_equipo_en_el_sistema_de_su_llave.sql`, decisión del
  14-dic-2026). Por lo mismo, el segundo paso se da solo en una sesión del
  sistema de la llave (`identidad.dar_mi_segundo_paso`, CV052): la llave de un
  sistema no lo marca en una sesión del otro.
- **Una sesión es de un solo sistema.** `control.sesion.sistema_codigo` (las de
  antes, de Talento) y `ultimo_uso_en`. Cada aplicación dice su sistema en
  `EntradaDeLaAplicacion`, y su adaptador de Better Auth solo ve y cambia sus
  sesiones: la cookie de una, con el nombre de la otra y la misma llave, no
  abre nada. La base rechaza una sesión del sistema para quien no trabaja en un
  negocio que lo tiene (CV142), una sesión que cambia de sistema o de cuenta, y
  una del sistema que se alarga sin un uso nuevo o vuelve a abrirse (CV143).
  Better Auth no puede cambiar el sistema ni el último uso: su permiso va por
  columnas.
- **Una sesión es de la web o de la app del teléfono** (`control.sesion.medio`,
  R16 de Talento, RF-TAL-28). Se dice al crearla y no cambia (CV143); la que no
  lo dice es de la web. La de la app dura más, así que su límite lo pone la
  base:
  - No vence después de hoy más los días de `identidad.dias_de_sesion_de_la_app`
    (90), renovados con el uso. La que pide más queda cortada; una sin fecha se
    rechaza (23502). Una que ya venció no se alarga (CV143): se entra otra vez.
  - Está abierta (`activo`) o cerrada (`eliminado`), nunca `inactivo`, que el
    adaptador de Better Auth da por viva. Cerrada, no vuelve a abrirse (CV143).
  - Olvidar a la persona las cierra siempre, también las de quien es o fue
    integrante de un negocio, que conserva las de la web. Entrar con la app y
    olvidar van en fila, con el candado de las sesiones de la cuenta
    (`identidad.trabar_sesiones_de`): la que se estaba creando también se
    cierra, y una cuenta que ya no está activa no abre otra (CV058). Una
    integrante conserva su cuenta: si entra después de olvidarse, es una entrada
    nueva.
  - En la base del ERP no nace ninguna: ahí no está su regla (CV041). Sin la
    regla tampoco se alarga ninguna, pero sí se acorta y se cierra: suspender o
    dar de baja a alguien no falla por eso.
  - «Salir de todas» todavía no toma ese candado: a la vez que se olvida a la
    persona, las dos pueden esperarse en círculo (40P01), una se deshace entera
    y se repite. Ya pasaba con las de la web.

  La entrada de la app todavía no está: hoy todas son de la web. (24-dic-2026.)
- **La entrada del sistema** (`pideAcceso`): ninguna cuenta nace al entrar, y la
  sesión nace solo si `identidad.entrada_al_sistema` dice que entra; si no,
  vuelve a la entrada con `?error=sin_acceso` o `?error=sin_negocio`. Better
  Auth no renueva la sesión ni la guarda en la cookie (`renuevaLaSesion`), la
  cookie dura 31 días (`diasDeLaCookie`), Google siempre pide elegir la cuenta
  (`eligeLaCuenta`) y cancelar allá vuelve sin error (`cancelarSinError`).
  Talento no pasa estos campos y queda igual. Cada entrada suma uno en
  `control.entrada_por_dia` por su resultado, sin decir de quién
  (`identidad.contar_entrada`).
  - **Qué se cuenta (23-dic-2026).** Solo el GET que vuelve de Google con la
    cookie de la entrada (`__Host-<prefijo>.oauth_state`). Un POST (Better Auth
    lo manda a volver por GET), un HEAD o quien abre la dirección sin haber
    empezado no suman. Tampoco una pestaña vieja, una entrada vencida, una
    cookie que no se puede abrir o una dirección mal formada: no son de Google.
  - **Cómo se sabe el resultado.** Si nació la sesión, entró. Si no, lo dice el
    `error` con que vuelve, a cualquier ruta y venga el regreso completo o solo
    con su ruta, como lo manda la web (`/entrar`).
  - **Límite: recargar.** Quien recarga la vuelta antes de recibir la respuesta
    todavía manda la cookie, y esa entrada suma dos veces (por ejemplo, una
    «entró» y una «Google falló»). Evitarlo pide guardar en la base cada
    entrada empezada, que es lo que R32 quitó.
  - **Límite: qué junta.** «Google falló» junta todo otro error, también dos que no son de
    Google: el mismo correo con otro identificador (`account_not_linked`) y una
    falla de la base (`internal_server_error`). Separarlos pide un resultado
    nuevo en la tabla.
  - **Cancelar** suma «canceló» y vuelve adonde iba sin el `error` ni la
    `error_description` de Google, con lo demás de su regreso tal como llegó.
  - **Antes** se comparaba con la dirección de error completa: con la ruta que
    manda la web, cancelar, no tener acceso y una pestaña vieja sumaban «Google
    falló», y cancelar volvía con su error. Lo encontró la revisión adversaria
    de R32, antes de que existiera la web del sistema.
- **Cuánto dura la sesión** (RF-NEG-13, decisión 2). Vence en lo más temprano
  de tres momentos: el último uso más el tiempo sin uso; el tope, o el último
  uso más la pausa (15 minutos), lo que llegue después; y el tope más un día
  (`identidad.vencimiento_de_sesion`). Los tiempos son los más cortos entre los
  de sus roles en todos sus negocios con el sistema
  (`identidad.tiempos_de_sesion`, que recorre cada negocio con su seguridad por
  fila). Un rol sin tiempos usa los más cortos del catálogo. La sesión nace con
  su vencimiento; cada uso lo mueve (`identidad.anotar_uso_de_sesion`), nunca
  hacia atrás, y uno que llega tarde no revive una sesión vencida.
- **Lo que acorta.** La dueña elige el tiempo sin uso de cada rol de la lista
  corta (`identidad.cambiar_tiempo_de_sesion`, permiso
  `identidad.tiempos_de_sesion`, solo del dueño; CV145). Al final de la
  transacción, un cambio de tiempos, de rol, de situación o de acceso acorta
  las sesiones abiertas a quien le toca uno más corto, contando ese momento
  como un uso; nunca las alarga. Un candado por cuenta
  (`identidad.trabar_sesiones_de`) pone en fila entrar, anotar un uso y
  acortar. Antes va el candado de la gente de cada negocio
  (`identidad.trabar_gente_del_negocio`): lo que acorta a todo un negocio lo
  toma sin compartir antes de leer su gente; quien entra, se suma o cambia de
  rol, compartido. Quien acorta un negocio solo traba a quien tiene una sesión
  abierta; por eso entrar y anotar un uso vuelven a leer los negocios de la
  cuenta cuando ya tienen su candado y, si apareció uno, sueltan todo y
  empiezan de nuevo (`identidad.trabar_gente_y_sesiones_de`). Dos cambios
  que acortan a la misma gente en orden distinto pueden esperarse en círculo:
  uno se deshace y la ruta responde 503, que se repite con el mismo `op_id`.
- **Las rutas de la sesión** (`servidor/rutas-de-la-sesion.ts`):
  `GET /api/negocios` (los suyos con la aplicación que pregunta, el último
  usado primero; Talento también la monta, sola, con `rutasDeNegocios`: R24),
  `GET /api/sesion` (cuánto le queda y las llaves de sus borradores: HKDF por
  cuenta, negocio y día, solo si el portero abre el negocio) y
  `POST /api/sesion/uso`. Ningún otro pedido alarga la sesión.
- **La pestaña** (`servidor/pestana.ts`, decisión 5). En el sistema, lo que es
  de un negocio pide `x-coddvisor-cuenta` y `x-coddvisor-negocio`: si no son
  los de la sesión, 409; si faltan, 400. Solo comprueban: la persona y el
  negocio salen de la sesión. Todo lo que está bajo `/api` es de un negocio,
  salvo lo anotado como libre o como de la persona.
  **En Talento** (R24, 23-dic-2026; antes no lo montaba) se compara solo si la
  pestaña dice quién es (`soloSiLaDice`): su web pide lo suyo a la vez que la
  cuenta, antes de saberlo. Sin encabezados pasa como siempre, sin leer la
  sesión; con ellos, 409 si no coinciden, también al leer. Compara con la
  sesión ya resuelta con su único negocio. Sus rutas libres y las de quien
  busca trabajo, que no comparan nada, están en
  `aplicaciones/servidor/src/talento.ts`; una prueba exige que cada ruta diga
  de quién es. Los nombres de los encabezados y las claves del 409 están en
  `contratos/pestana.ts`, que también usa la web. `paquetes/cliente-web` ya
  sabe mandarlos; la web de Talento los pone con las pantallas de la segunda
  solicitud de R24. Ese paquete recuerda el `op_id` de lo que quedó sin
  respuesta por persona y, solo en lo que es de un negocio, también por negocio;
  qué rutas lo son se lo dice cada web (`esDeUnNegocio`), y una prueba de la web
  de Talento exige que coincida con las listas del servidor.
- **Las llaves del servidor del sistema** llevan nombre propio, porque en
  Supabase las llaves son de todo el proyecto: `GESTION_ORIGEN`,
  `GESTION_ORIGENES_DE_CONFIANZA`, `GESTION_AUTENTICACION_SECRETO`,
  `GESTION_PORTERO_LLAVE`, `GESTION_BORRADORES_SECRETO` y
  `GESTION_PEDIR_ACCESO`. Comparte con Talento el cliente de Google, la llave
  del segundo paso y las conexiones a la base. Sin una, no arranca y dice cuál.
- **Lo que queda fuera:** abrir un negocio desde el sistema (nace con la
  invitación) y crear el acceso con la invitación, que son de «Dar acceso por
  invitación».

## El menú de la persona (22-dic-2026)

(RF-NEG-05, RF-REG-03, RF-PLA-01, RNF-POR-03. Plan:
`../funciones/2026-12-11-la-web-arranca/`, D3, D4 y D6. Página antes del
código: llega con su solicitud S1.)

- **El catálogo es de `configuracion`; el permiso, de identidad.** Qué filas
  hay, de qué módulo y con qué permisos lo guarda
  `configuracion.fila_del_menu` (`configuracion.md`, «El catálogo del
  menú»). Como `configuracion` no conoce a identidad, la puerta que mira los
  permisos es de identidad.
- **La puerta `identidad.menu_de_la_persona(pantallas)`**, de lectura y sin
  `security definer`. Vive solo en la base del ERP, como el catálogo:
  1. Sin membresía vigente en el negocio abierto, CV090, como
     `identidad.mis_permisos`.
  2. Más de 100 pantallas, o un código mal formado, un error propio.
  3. Una lista nula o vacía, cero filas.
  4. Llama a `configuracion.filas_del_menu` y deja las filas sin permisos o
     con alguno que la persona tiene, con `identidad.tiene_permiso(p, null)`:
     en cualquier local. Así hereda lo que `tiene_permiso` haga hoy y mañana.
  5. Devuelve el código, la clave del nombre, el ícono, si va al pie y si va
     en la barra, ordenadas por pie, orden y código.
- **El menú es una cortesía de la pantalla, no la seguridad.** Esconde lo que
  la persona no puede usar; lo que puede hacer lo decide la puerta de cada
  operación, con `identidad.exigir_permiso`. Una fila puede salir y su
  operación responder 403, por ejemplo si pide el permiso en todo el negocio y
  la persona lo tiene en un solo local.
- **La ruta `GET /api/menu?pantallas=a,b,c`**
  (`servidor/rutas-de-menu.ts`), en el servidor del sistema, no en el de
  Talento, detrás de la pestaña (`pestana.ts`).
  - `pantallas` es opcional: de 0 a 100 códigos separados por coma. Sin ella,
    200 con `filas: []`.
  - Responde `{ negocioId, filas: [{ codigo, clave, icono, delPie,
    enLaBarra }] }`, ya ordenada. Sin permisos, sin módulos y sin motivos.
  - Errores: 400 (lista mal formada o de más de 100, o faltan los datos de la
    pestaña), 401 sin sesión, 404 sin membresía vigente y 409 si la pestaña es
    de otro negocio o de otra persona.
  - `cache-control: private, no-store` en todas las respuestas.
  - Una pantalla que no existe, que está apagada o que la persona no puede ver
    da **la misma respuesta**: no sale en `filas`. Una prueba compara las tres
    byte a byte.
  - La web dice qué pantallas trae (cada ruta declara la suya), porque la web
    y la base no cambian a la vez. Cambios futuros: solo se agregan campos.

## El identificador tributario se revisa en el servidor (R29, 22-dic-2026)

(RF-TAL-02, RF-TAL-38. Plan: `../talento/rondas/r29-el-ruc-dice-la-verdad/`,
decisión 1.)

- **El puerto.** `contratos/identificador.ts` define
  `ReglaDelIdentificadorTributario`: `revisar(escrito)` limpia lo escrito
  (espacios, guiones) y dice si pasa, con el identificador limpio. Sin red y sin
  base: no consulta a nadie. El servidor lo conecta por código de país
  (`aplicaciones/servidor/src/identificadores.ts`), como `empleo` conecta la
  consulta del padrón. Lo usan abrir un negocio y, después, corregir su RUC y
  el reclamo de R27.
- **Un país sin regla no abre negocios.** `revisarIdentificador` (en
  `dominio/`) responde `pais_sin_regla`. El país lo manda quien pide y la base
  no lo revisa (`nucleo.empresa.pais_codigo` no tiene llave a `nucleo.pais`):
  dejar pasar lo escrito tal cual en un país sin regla sería cambiar el código
  de país para esquivar la del RUC.
- **La ruta** `POST /api/negocios` pasa el RUC por la regla antes de abrir la
  transacción y guarda el limpio. Si no pasa, 422 con
  `identidad.errores.ruc_mal_escrito` y `detalle: ["ruc"]` (el campo de la
  pantalla); si el país no tiene regla, 422 con
  `identidad.errores.pais_sin_regla_de_identificador`. En los dos, nada queda
  escrito. La forma del pedido se revisa antes (400) y el RUC que ya tiene
  negocio sigue respondiendo 409.
- **Lo que no garantiza.** Que el RUC exista: eso lo dice el padrón al
  publicar. Un RUC bien escrito de nadie registra el negocio igual.
- **`crearApp({ identificadores })`.** Las pruebas del servidor pasan las de
  verdad más la de «XA», un país de prueba que deja pasar cualquier texto
  (`pruebas/apoyo.ts`).

## El nombre del negocio y quién ve su RUC (R46, 28-dic-2026)

(RF-TAL-54. Plan: `../talento/rondas/r46-mi-negocio/`.)

- **`identidad.cambiar_nombre_del_negocio`** es la única forma de cambiar
  `nucleo.tenant.nombre`. No tiene ruta: la llaman las puertas de empleo cuando
  el nombre ya vale, sea al guardar o cuando el equipo lo aprueba. El permiso
  va en `migraciones-comun/`, porque las dos bases tienen esa tabla.
- **`identidad.administra_el_negocio`** dice si la cuenta abierta administra el
  negocio abierto. La usan la ficha y la ruta de abajo. Vive en las dos bases:
  el servidor del sistema tiene esa misma ruta.
- **`GET /api/negocio` da el RUC solo a quien administra.** A los demás
  integrantes les llega `null`: el RUC de una persona natural lleva su DNI. Antes
  lo recibía cualquier integrante.
- **`esDePersonaNatural`** es de la regla de cada país
  (`ReglaDelIdentificadorTributario`): en el Perú, todo RUC cuyo inicio
  no sea el de una persona jurídica. Nadie más mira esos números.

## Lo que no hace

- **No guarda los tokens de Google** ni pide más que el identificador, el
  correo y el perfil.
- **No une cuentas por correo.** El mismo correo con otro identificador es otra
  cuenta.
- **No decide qué puede hacer un rol por su nombre.** Pregunta por el permiso.
- **No ofrece correo y contraseña en Talento** (RF-NEG-02 no se adelanta a la
  ola 5).
- **No lee nada de Talento.** No sabe de avisos ni de postulaciones; olvidar a
  una persona en Talento lo hace `empleo`. La cuenta conserva su nombre y su
  correo si es o fue integrante de un negocio (también de baja), porque los
  libros la nombran; una cuenta del equipo de Coddvisor con su rol vigente no
  se olvida (CV072). Para saber si una cuenta es integrante sin abrir cada
  negocio, Talento lee `control.membresia_de_cuenta`, que un disparador de
  `identidad.membresia` llena en la misma transacción.
- **No guarda la IP en un libro.** La IP va en `identidad.entrada_red`, con
  plazo.
- **No usa `set_config` para abrir un negocio.** Abre solo el portero, firmado
  por el servidor.
