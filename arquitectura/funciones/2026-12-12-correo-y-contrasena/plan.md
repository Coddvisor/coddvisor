# Correo y contraseña

Autor: DR
Fecha: 2026-12-12
Aprobó: DR, 2026-12-12

Lo armó el subagente `arquitecto` con la especificación aprobada, las bases, los
planes de «Entrar con Google», «La web se publica sola» y «Dar acceso por
invitación» (este último aprobado el mismo día), y el código de `main` del
12-dic-2026 (`b9a3b9ee`). La guía de cómo se ve es la maqueta `prototipos/entrar/`,
con sus pasos `#correo`, `#codigo`, `#recuperar` y `#clave-nueva`. Se mejora al
construir: la maqueta dice «clave», y aquí se dice «contraseña».

Qué resuelve, en palabras de la dueña: entra con su correo y una contraseña aunque no
use Google o Google no responda. Y nadie que no reciba su correo entra a su negocio
desde otra computadora.

## Antes de empezar

**Una respuesta de la fundadora (22-dic-2026): ¿en qué base vive la contraseña?** Este
plan se escribió con una sola base y ahora son dos. La pregunta, con sus opciones, está
en `especificacion.md`, «Dudas», y «En qué base vive» dice qué cambia. Hasta que
responda, solo se pueden construir T12 a T14 y T26 a T28.

**Lo que necesita, y de quién.**

- **«Entrar con Google», solicitud 1:** la sesión por sistema y sus ganchos;
  `identidad.entrada_al_sistema`, `vence_en` y el disparador de `control.sesion`; el
  servidor del sistema, con su cookie `__Host-coddvisor-gestion`; `GET /api/entrada` y
  `control.entrada_por_dia`. La sesión que nace con contraseña pasa por esos mismos
  ganchos.
- **«Entrar con Google», solicitud 2:** `/entrar`, `MarcoDeEntrada`, `BotonDeGoogle` y
  `paquetes/cliente-web`.
- **«Dar acceso por invitación»:**
  - su solicitud 1: la bandeja `control.envio_de_correo` (su T7 y su T18), `ver_acceso`
    (su T13) y la puerta del alta (su T16);
  - su solicitud 2: `paquetes/correo` y el trabajo `enviar_correos`, y la ruta de la
    dueña (su T28);
  - su solicitud 3: `/acceso` (su T34);
  - su solicitud 4: la pestaña del equipo (su T39 y su T40).

  Mientras la bandeja o el paquete no estén en `main`, todo se construye y se prueba
  con el correo falso de `paquetes/correo`, como el Google falso.

Nada de esto se publica: llevarlo a app.coddvisor.com es de «La web se publica sola».

Lo que se encontró en el código, y que el plan resuelve:

- **Better Auth 1.7.29 trae piezas que no sirven tal cual:**
  - `emailAndPassword`: guarda la contraseña en la cuenta del proveedor.
  - `emailOTP`: guarda el código en claro de fábrica, o con un SHA-256 sin sal; deja 3
    intentos y 5 minutos; frena 3 envíos por minuto por IP en memoria; y manda el correo
    solo si la cuenta existe.
  - `haveIBeenPwned`: avisa en inglés y no tiene tiempo máximo.
  - `twoFactor`: confía en el navegador 30 días con una sola cookie para una sola
    persona, la renueva en cada entrada y la pide por persona, no por rol.
  - El freno de Better Auth cuenta por IP en la memoria de cada copia, y solo en
    producción.
  - Su resumen de contraseña: scrypt con N = 16384, r = 16, p = 1.
- **El adaptador (`servidor/adaptador.ts`, `sinTokens`) bota el campo `password`**, y
  `control.proveedor_cuenta` no tiene dónde guardarlo. Esa tabla reconoce a la persona
  por el identificador de Google, «nunca por el correo».
- **`control.cuenta.nombre` es obligatorio** y hoy lo da Google.
- **El monorepo no guarda topes ni frenos.** El freno de empleo (`crearFrenoPorIp`)
  cuenta en la memoria de cada copia, y en el motor corren muchas. El sistema anterior
  sí los guardaba (`control.cupo_usado` e `identidad.tope_de_cupo`), con un SHA-256 sin
  sal que se revierte.
- **El servidor corre en el motor de Supabase:** 256 MB y 2 segundos de CPU por pedido,
  «por confirmar» (`propuestas/donde-corre-el-sistema.md`).
- **La bandeja de «Dar acceso» no sirve tal cual para un código:** la vuelta de los
  trabajos tarda hasta 5 minutos (R9), y un código vale 10. (Cambio del 22-dic-2026:
  tampoco trae ya el motivo «código», la cuenta ni la parte cifrada. Los suma esta
  función, en la bandeja que toque.)
- **El segundo paso de lo grave es la app de códigos** (`control.segundo_paso`, 02
  «Lo grave»).
- **`account_not_linked` lleva hoy a «escríbanos a soporte».**

## En qué base vive

Desde el 20-dic-2026 son dos bases (`../../propuestas/bases-por-producto.md`): la
pública `coddvisor-talento-comunidad`, que es el registro de las cuentas, y la del ERP,
`coddvisor-gestion`, con una copia numerada de sus negocios y su gente, la ficha. La
contraseña es la única forma de entrar que usa solo el ERP: Talento entra solo con
Google (RF-NEG-01). (Cambio del 22-dic-2026, paso 8.)

**Dónde vive cada cosa depende de la respuesta** (`especificacion.md`, «Dudas»). La tabla
cubre la 1 y la 2; la 3, una tercera base, pediría otro plan:

| Qué | Con la opción 1, la recomendada: solo en el ERP | Con la opción 2: original en el registro y copia en la ficha |
|---|---|---|
| `control.contrasena`, `navegador_reconocido` y `codigo_al_correo`, y sus puertas | `migraciones-gestion/`, nombradas en `paquetes/base/destinos.ts` y en la regla 6 de BD-15 como del ERP | En las dos bases, `migraciones-comun/`, registradas como comunes: el registro guarda el original y el ERP comprueba con su copia |
| La columna `control.sesion.credencial_verificada_en` | `migraciones-comun/`, porque la tabla está en las dos. La revisión que la usa, en un disparador del ERP, aparte del de «Entrar con Google» | `migraciones-comun/` |
| Los topes: `control.cupo_usado` e `identidad.tope_de_cupo` | `migraciones-gestion/`, nombradas también como del ERP | En las dos, registradas como comunes: cada servidor cuenta sus intentos |
| Los números de la entrada («Las claves») y quién pide el código (`identidad.rol.pide_codigo_en_navegador_nuevo`) | Los lee el ERP. Hoy la regla 6 de BD-15 no deja que una migración suya, ni una común, llene `identidad.regla` ni cambie una fila de `identidad.rol`: o van en un catálogo propio del ERP, o la regla cambia a la vista | El mismo problema: el original se llena en la pública, y al ERP no le llega ninguna fila |
| `CONTRASENAS_LLAVE` | Solo en el servidor del ERP | En los dos servidores |
| La cuenta de la persona, su nombre y su correo | El registro, y su copia en el ERP | Lo mismo |
| La bandeja de los códigos y los avisos | Una tabla propia del ERP, con otro nombre que `control.envio_de_correo`, en `migraciones-gestion/` y nombrada como del ERP | La de «Dar acceso», en el registro, que suma aquí el motivo «código», la cuenta y la parte cifrada |

**Lo que deja de caber en una transacción, con cualquiera de las dos:**

- **Cerrar las sesiones «en los dos sistemas»** (decisión 9, T9). Las del ERP se cierran
  en la misma transacción que cambia la contraseña. Con la opción 1, la puerta nace en
  `migraciones-gestion/`, y ahí la regla 6 frena una función que escribe en
  `control.sesion`: o llama a una de identidad que ya las cierre, o la regla cambia a la
  vista. Las de Talento viven en la otra base
  y esperan al camino de vuelta de la ficha. Con la opción 1 se puede preguntar si hace
  falta: la contraseña no abre Talento.
- **Crear el acceso con contraseña desde la invitación** (decisión 18, T10, T18 y T32). La
  invitación y la cuenta nacen en el registro. Con la opción 1, además, el enlace **deja de
  probar el buzón**: lo firma el registro, y quien lo tome fabrica uno bueno al correo de
  una dueña que ya existe y le pone una contraseña. Por eso el enlace solo sirve para nacer
  el negocio. La contraseña se elige después, en el ERP, con un código a su correo, que es
  el camino que ya existe para crearla (decisión 9).
- **Olvidar a una persona** (decisión 14, T24). Cada base vacía lo suyo, y el pedido se
  repite hasta que las dos confirmen (el punto 10 de la ficha).

**La bandeja y el cupo de correos** (decisiones 16 y 17, T5, T20 y T34). La bandeja de «Dar
acceso» vive en el registro. Un código no puede depender de ella: con Talento caído nadie
podría entrar desde un equipo nuevo, que es justo lo que la separación evita. Por eso, con
la opción 1, el ERP tiene su propia bandeja y su propio equipo de Resend, con su llave, su
subdominio, su remitente y su cupo, como la comunidad tiene los suyos. Con un cupo
repartido no alcanza: quien tenga la llave que vive junto a Talento gastaría los correos
del día, y ninguna dueña entraría desde un equipo nuevo. Con una llave compartida, además,
mandaría «su código» desde el remitente de verdad. La reserva para códigos sobra: el cupo
entero es de la entrada. Lo crea un administrador, y comprueba que ese cupo sea aparte.

**Un correo que cambia.** Quien tome el servidor de Talento alcanza el registro. Si cambia
el correo de una dueña, la ficha lo llevaría al ERP, y con él podría pedir un código y
elegir una contraseña. Con cualquiera de las dos opciones, un correo que llega distinto en
la ficha **no recibe códigos hasta que la dueña lo confirme** (el punto 9 de la ficha).
Se confirma desde una sesión que ya tiene abierta en el sistema o con un código al correo
anterior, nunca con el dato que acaba de llegar.

**El asunto del correo** nunca lleva el código.

**La limpieza y el reintento** (`limpiar_la_entrada` y `enviar_correos`). Con la opción 1
corren en un servidor de trabajos del ERP, no en el de Talento, que no puede tener una
conexión a esta base. Lo crea el paso 11. Sin él, las huellas, los
navegadores y los códigos se guardarían sin fin.

**Qué espera.** T12 a T14 y T26 a T28 no esperan a nada de esto. Las otras 31 esperan la
respuesta. Con ella se corrigen este plan y sus tareas, en otra solicitud, y ahí se
cuenta cuáles esperan además a la ficha (pasos 9 y 12): con la opción 1 son, por lo menos,
T10, T18, T24, T32 y T34, y la parte de T9 y de T11 que toca el registro.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| **La contraseña.** `control.contrasena` (clase control): una fila vigente por cuenta, con la huella cifrada (`[sensible]`, estadísticas 0) y de dónde salió (invitación, recuperar, crear). La anterior queda reemplazada y vacía. La aplicación y Better Auth no la leen; solo las puertas | Migración nueva; `TABLAS_DE_CONTROL` en `paquetes/base/verificador.ts`; BD-16 | RF-NEG-02, RNF-SEG-03 |
| **El navegador reconocido.** `control.navegador_reconocido` (control): la cuenta, el SHA-256 de la cookie del navegador (`[personal]`), `confirmado_hasta` y `conocido_hasta` | La misma migración | RF-NEG-02 |
| **El código al correo.** `control.codigo_al_correo` (control): la cuenta, para qué es, el navegador, el HMAC del código, `vence_en`, los intentos, la `situacion` (pendiente, usado, reemplazado, agotado, cancelado) y el `op_id` de quien lo usó | La misma migración | RF-NEG-02, RNF-SEG-03 |
| **Los topes.** `control.cupo_usado` (control, entra a `TABLAS_DE_CONTROL` y a BD-16): cuántos por ventana y por huella (HMAC de un correo, una IP o un navegador con su cuenta), y hasta cuándo espera. `identidad.tope_de_cupo` (catálogo): cuántos por ventana, cuánto se espera y desde qué fecha rige | Migración nueva; BD-05, BD-14, BD-16 y BD-18 en `02-base-de-datos.md` | RF-NEG-02, RNF-CFG-01 |
| **Los números como datos.** Las claves de la tabla «Las claves», en `identidad.regla` e `identidad.tope_de_cupo`. `identidad.rol.pide_codigo_en_navegador_nuevo`, verdadero solo para el dueño. El «De fábrica» de RF-NEG-02, que cambia en esta solicitud | Migración; `arquitectura/requerimientos/RF-NEG.md` | RF-NEG-02, RNF-CFG-01 |
| **El cupo de correos del día.** La bandeja de «Dar acceso» cuenta lo enviado por día UTC, guarda una reserva para códigos y dice cuándo se pasa del aviso | Puertas de la bandeja, en la migración nueva | RF-NEG-02, RNF-CFG-01 |
| **La sesión respeta el cambio de contraseña.** `control.sesion` suma `credencial_verificada_en`, y el disparador de «Entrar con Google» rechaza una sesión verificada antes de la contraseña vigente | La misma migración, con `-- reemplaza:` | RF-NEG-02 |
| **Las puertas de la entrada** (tabla de abajo). Exigen la llave del portero del sistema y toman un candado por cuenta o por huella | La misma migración | RF-NEG-02, RF-NEG-01 |
| **Crear el acceso con contraseña desde la invitación.** La puerta `identidad.crear_cuenta_desde_invitacion` y la ruta `POST /api/acceso/contrasena`: con el enlace vigente como prueba del buzón, nace la cuenta con el nombre que escribe, su contraseña y el navegador confirmado, y sigue a nacer su negocio | Migración; `modulos/identidad/servidor/`; `aplicaciones/web/` (`/acceso`) | RF-NEG-01, RF-NEG-02 |
| **La contraseña en el servidor.** Normalizar y contar (en `dominio`, para que la pantalla cuente igual), las frases que no valen, scrypt, el cifrado y la comparación en tiempo constante | `modulos/identidad/dominio/contrasena.ts`, `servidor/contrasena.ts`, `servidor/limites.ts` | RF-NEG-02, RNF-SEG-03 |
| **Las robadas.** `RevisorDeFiltraciones`: Pwned Passwords con relleno y tiempo máximo, uno falso y uno apagado | `servidor/filtraciones.ts`; `arquitectura/consultas/destinatarios.json` | RNF-SEG-03, RNF-PRI-03 |
| **Las huellas y la cookie del navegador.** Llaves por HKDF, HMAC del correo y de la IP (una IPv6 por su /64), el código parejo y `__Host-coddvisor-gestion-navegador` | `servidor/huellas.ts` | RF-NEG-02 |
| **El complemento de Better Auth.** Cuatro rutas en `/api/auth/correo/`, con sus contratos Zod; crea la sesión por los ganchos de «Entrar con Google». `EntradaDeLaAplicacion` suma `contrasena`, opcional | `servidor/entrada-con-contrasena.ts`, `contratos/correo.ts`, `servidor/autenticacion.ts`, `aplicaciones/servidor/src/gestion.ts` | RF-NEG-02, RF-NEG-01, EX-04 |
| **Los correos.** El código (equipo nuevo, o elegir la contraseña) sale al responder, y la bandeja lo reintenta si Resend falla. El aviso de que la contraseña cambió o es nueva va por la bandeja. El navegador se describe desde el agente del pedido, en `dominio` | `servidor/`, `dominio/navegador.ts`, el catálogo | RF-NEG-02, RNF-PRI-03 |
| **Lo que dice la entrada.** `GET /api/entrada` suma el largo, las cifras, los minutos y la espera. `control.entrada_por_dia` suma resultados: entró con contraseña, pidió código, confirmó un navegador, pidió su contraseña, la cambió, quedó frenada, robada, sin revisar, correo no disponible | Rutas de «Entrar con Google»; migración | RNF-CFG-01, RF-NEG-02 |
| **Lo vencido se limpia.** Un trabajo diario de identidad. `identidad.olvidar_cuenta` vacía lo nuevo | Migración; los trabajos de identidad | RF-NEG-02 |
| **Componentes del catálogo**, cada uno con su historia y su prueba: `CampoDeContrasena`, `CampoDeCodigo`, `Separador` y la espera del `Boton` | `paquetes/ui-recetas/`, `paquetes/ui-web/` | EX-10, EX-18 |
| **La web.** `/entrar` con sus pasos: entrar, código, recuperar o crear, contraseña nueva. En `/acceso`, crear el acceso con una contraseña. En la pestaña del equipo, el cupo de correos del día | `aplicaciones/web/src/entrada/`, `aplicaciones/web/`, `aplicaciones/talento/src/rutas/equipo/` | RF-NEG-01, RF-NEG-02, RF-TAL-25, EX-04, EX-10, EX-12, EX-18 |
| **Textos.** La pantalla, los errores y los correos. El aviso de privacidad suma lo de la contraseña y sube su versión | `paquetes/textos/catalogo/es-PE/` | RNF-USA-01, EX-04, RNF-PRI-03 |
| **Documentos.** La página de identidad (tablas, puertas y la decisión 10), BD-05, BD-14, BD-16 y BD-18 | `arquitectura/modulos/identidad.md`, `arquitectura/bases/02-base-de-datos.md` | RF-NEG-02, RNF-PRI-03 |

Todo lo de la base, las rutas y el servidor es de `identidad`, y esta función no
cambia la tabla de módulos de 05. Nada baja al teléfono. Las cuatro tablas nuevas
llevan los sellos de BD-09 que pone la base. Cuando quien actúa todavía no tiene
sesión (entrar, pedir un código, un correo sin cuenta), `creado_por` y
`actualizado_por` quedan vacíos; esa excepción se escribe en 02 en la solicitud 1
(T2 y T4), como la de `control.lectura_del_equipo`.

### Las claves

Son claves nuevas: ninguna reusa `identidad.intentos_del_segundo_paso` ni
`identidad.minutos_de_bloqueo`, que son del segundo paso.

| Clave | De fábrica | Dónde |
|---|---|---|
| `largo_minimo_de_la_contrasena` y `largo_maximo_de_la_contrasena` | 15 y 128 | `identidad.regla` |
| `cifras_del_codigo_al_correo`, `minutos_del_codigo_al_correo` e `intentos_del_codigo_al_correo` | 6, 10 y 5 | `identidad.regla` |
| `segundos_entre_codigos` | 60 | `identidad.regla` |
| `dias_del_navegador_confirmado` y `dias_del_navegador_conocido` | 30 y 30 | `identidad.regla` |
| `dias_de_los_codigos` | 30 | `identidad.regla` |
| `correos_por_dia`, `correos_reservados_para_codigos` y `aviso_del_cupo_de_correos` (por ciento) | 100, 30 y 80 | `identidad.regla` |
| `contrasena_por_correo` y `contrasena_por_navegador` | 5 en 15 minutos, y 100 en un día | `identidad.tope_de_cupo` |
| `contrasena_por_direccion` | 30 en 5 minutos, y 200 en un día | `identidad.tope_de_cupo` |
| `codigos_por_correo` y `codigos_por_direccion` | 5 por hora y 10 por día; 10 por hora y 30 por día | `identidad.tope_de_cupo` |

Los días de los cupos de correo se cuentan por el día UTC, que es el del proveedor de
correo. Los demás límites, como los 3 segundos que se espera a Pwned Passwords, son
límites técnicos con nombre en `servidor/limites.ts`.

### Las rutas y las puertas

| Ruta | Recibe | Responde |
|---|---|---|
| `POST /api/auth/correo/entrar` | correo, contraseña | 200 y la sesión; 200 `{ falta: "codigo", minutos, esperaSegundos }`; 401 «no coinciden»; 429 frenada, con los minutos; 503 si falta un código y el correo no puede salir; el error de acceso de «Entrar con Google» si no tiene el sistema |
| `POST /api/auth/correo/confirmar` | correo, código, `op_id` | 200 y la sesión; 400 «ese código no vale», una sola frase para todo caso |
| `POST /api/auth/correo/pedir-codigo` | correo, para qué (navegador o contraseña), `op_id` | 202 `{ minutos, esperaSegundos }` siempre; 429 con la espera, igual para cualquier correo; 503 si el correo no puede salir, igual para cualquier correo |
| `POST /api/auth/correo/contrasena` | correo, código, contraseña nueva, `op_id` | 200 y la sesión; 400 código; 422 corta, larga, frase de ejemplo o robada; 503 revisor caído |
| `POST /api/acceso/contrasena` | la huella del enlace, nombre, contraseña, `op_id` | 200 y la sesión; 404 si el enlace no vale (la misma respuesta que `ver`); 422 nombre vacío, corta, larga, frase de ejemplo o robada; 503 revisor caído |

| Puerta | Qué hace |
|---|---|
| `identidad.empezar_entrada` | Revisa los frenos. Si dejan pasar, devuelve la huella cifrada, o nada si no hay cuenta o no tiene contraseña, y si este navegador ya es conocido por esa cuenta |
| `identidad.terminar_entrada` | Anota el fallo en sus cupos o, si acertó, decide si hace falta un código: lo crea, reusa el pendiente y lo encola. Si no hace falta, renueva `conocido_hasta` |
| `identidad.pedir_codigo` | Anota los cupos para cualquier correo. Si la cuenta tiene el sistema, reemplaza el código anterior y lo encola |
| `identidad.confirmar_navegador` | Usa el código en una sola sentencia y confirma el navegador |
| `identidad.cambiar_contrasena_con_codigo` | Usa el código y guarda la contraseña. Cierra las sesiones de la cuenta en los dos sistemas, olvida sus navegadores, confirma este, cancela los demás códigos y encola el aviso |
| `identidad.crear_cuenta_desde_invitacion` | Con una invitación al sistema vigente, crea la cuenta con su nombre y el correo invitado, o le suma la contraseña a la cuenta que ya tiene ese correo; guarda la contraseña y confirma el navegador. La invitación sigue pendiente hasta que nace el negocio |
| `identidad.limpiar_la_entrada` | El trabajo diario: borra los cupos vencidos y vacía los códigos viejos |

### Las llaves del servidor

| Llave | Propia o compartida | Por qué |
|---|---|---|
| `GESTION_ENTRADA_SECRETO` | Propia | De ella salen, por HKDF, las llaves de las huellas de correos e IP, la del código y la que cifra el código en la bandeja |
| `CONTRASENAS_LLAVE` | Depende de la respuesta. Con la opción 1, propia del ERP, y nunca se carga en el proyecto de Talento. Con la 2, en los dos servidores | Cifra la huella de cada contraseña. (Cambio del 22-dic-2026: antes decía «Compartida») |

**Lo que el negocio cambia:** nada. RF-NEG-02 es igual en toda tienda.

**Lo que no se configura, y por qué:**
- El largo, los intentos, los topes y quién pide el código son datos de Coddvisor, no
  de cada tienda. Un negocio que los baje expone a sus vendedores y sus libros, no solo
  a sí mismo.
- El algoritmo y la normalización no se configuran: cambiarlos deja afuera a quien ya
  tiene contraseña.

## Decisiones

**1. La entrada con contraseña es de identidad, en un complemento propio de Better
Auth.**
- Se decidió:
  - Better Auth sigue haciendo la sesión y su cookie.
  - Un complemento de identidad suma las cuatro rutas y, al final, crea la sesión con el
    adaptador interno de Better Auth (`internalAdapter.createSession` y
    `setSessionCookie`). Así nace por los mismos ganchos que la de Google: su sistema, su
    `vence_en`, el acceso y sin renovarse.
  - La contraseña, los navegadores, los códigos y los topes viven en tablas de
    identidad, y solo los tocan sus puertas.
  - `emailAndPassword` sigue apagado.
- Se descartó: los complementos de fábrica. Guardan la contraseña donde Better Auth la
  lee en cada entrada con Google; guardan el código en claro, o con un SHA-256 que se
  revierte probando un millón; confían en un navegador con una cookie para una sola
  persona, y la renuevan; cuentan por IP en la memoria de cada copia; y piden el código
  por persona, no por rol. Adaptarlos cuesta más que escribir cuatro rutas, y cada
  versión nueva podría deshacer lo adaptado.
- Se rompe si: una versión nueva de Better Auth cambia cómo se crea una sesión por
  dentro. Una prueba crea la sesión por esta puerta y revisa su sistema, su vencimiento
  y su cookie: la versión nueva no entra sin pasarla.

**2. La contraseña se guarda resumida con scrypt, y además cifrada** (DR,
12-dic-2026).
- Se decidió:
  - **Dónde se calcula:** en el servidor, nunca en la base. Usa scrypt de `node:crypto`,
    nativo en Node y en el motor: N = 2^15, r = 8, p = 3, sal de 16 bytes y 32 bytes de
    salida. Es una de las combinaciones mínimas de OWASP, con 32 MiB por huella.
  - **Qué dice la huella:** su algoritmo, sus parámetros y la versión de la
    normalización. Si un día suben, cada huella se rehace la próxima vez que la persona
    entra. Hoy no hace falta escribir ese código, solo que la huella lo diga.
  - **El cifrado:** antes de guardarla se cifra con AES-256-GCM, con `CONTRASENAS_LLAVE`
    y la cuenta como dato asociado. Con una copia de la base no se prueban contraseñas
    fuera de línea, y una huella copiada a otra cuenta no abre esa cuenta. La llave lleva
    versión y se cambia descifrando y volviendo a cifrar, sin conocer las contraseñas.
  - **Al comparar:** en tiempo constante. Cada copia del servidor calcula 4 huellas a la
    vez como mucho (128 MiB), y las demás esperan su turno.
  - **Dónde van los parámetros:** los parámetros, el turno y los tiempos máximos son
    límites técnicos, en `servidor/limites.ts` (03, «Lo que sí va en el código»). No
    varían por negocio ni por país.
- Se descartó: bcrypt, el de Supabase Auth y el de `pgcrypto`, que corta a los 72
  bytes, menos letras con tildes y ñ, y en la base gastaría la CPU que comparten todos.
  Los parámetros de Better Auth: cerca de un tercio del trabajo que pide OWASP. Argon2id:
  no viene en el motor, y en WebAssembly su CPU cuenta contra los 2 segundos. Guardarla
  sin cifrar: una copia de la base perdida deja probar contraseñas sin límite.
  PBKDF2-SHA256 con 600 000 vueltas queda de respaldo si el motor no aguanta scrypt.
- Se rompe si:
  - Se pierde `CONTRASENAS_LLAVE`: ninguna contraseña abre, y todas las dueñas
    recuperan la suya el mismo día, más correos que el cupo diario. La llave va en la
    bóveda, con su copia, como `SEGUNDO_PASO_LLAVE`.
  - El motor no aguanta la huella: lo mide T23, antes de la web. Si no pasa, el plan
    cambia a PBKDF2 en su propia solicitud.

**3. Qué contraseña se acepta.**
- Se decidió:
  - Antes de contar y de resumir, se normaliza: Unicode NFKC (la ñ escrita de dos formas
    es la misma), sin espacios al principio ni al final, y uno solo donde hay varios
    seguidos.
  - Se cuentan los caracteres (puntos de código Unicode), con los espacios: de 15 a 128
    (`identidad.regla`). Nada se corta: más de 128 se rechaza y se dice.
  - Vale cualquier letra, número, signo o espacio, sin reglas de composición.
  - Se rechazan tres cosas, comparando sin mayúsculas, tildes, espacios ni signos: la
    frase de ejemplo de cada idioma del catálogo, el correo de la persona y lo que va
    antes de su @. La aplicación le pasa las frases al complemento desde el catálogo: si
    el texto cambia, cambia lo que se rechaza.
  - El servidor manda. La pantalla cuenta con la misma función de `dominio` para decir
    cuántas letras faltan.
- Se descartó: guardarla tal cual se escribió, porque un celular que agrega un espacio
  al final la deja afuera al día siguiente; quitar todos los espacios, porque una frase
  se confundiría con otra; y un medidor de fuerza, que premia signos que no protegen.
- Se rompe si: la normalización cambia con contraseñas ya guardadas. Por eso la huella
  lleva su versión.

**4. Las robadas se revisan con cinco letras de una huella, desde el servidor.**
- Se decidió:
  - **Cómo:** al elegir una contraseña (crear, recuperar o desde la invitación), el
    servidor calcula su SHA-1, pide a Pwned Passwords la lista que empieza con esas cinco
    letras, con relleno (`Add-Padding`), y compara el resto adentro. La contraseña, su
    huella entera y el correo no salen.
  - **Qué pasa:** si aparece, se rechaza y se explica como cuidado. Si no responde en 3
    segundos (límite técnico), no se guarda, se dice que no se pudo revisar, y lo escrito
    sigue en la pantalla.
  - **Cuándo:** no se revisa al entrar.
  - **La lista de RNF-PRI-03:** Pwned Passwords entra a la lista, sin ser encargado. No
    recibe datos de la persona, pero guardar una contraseña depende de él.
- Se descartó: la revisión de Better Auth (en inglés, sin tiempo máximo); revisar desde
  el navegador, porque el servidor tendría que creerle a la pantalla; y una copia propia
  de la lista, decenas de GB que se renuevan.
- Se rompe si: Pwned Passwords cae un día entero. Ese día nadie crea ni recupera su
  contraseña, pero quien ya tiene una o tiene Google sigue entrando. Si pasa seguido, se
  vuelve a mirar la copia propia.

**5. Se reconoce el navegador, para cada persona aparte.**
- Se decidió:
  - **La cookie:** cada navegador recibe `__Host-coddvisor-gestion-navegador` (HttpOnly,
    Secure, SameSite=Lax), con 32 bytes al azar. No dice de quién es ni abre nada sola.
    Dura lo que el navegador deja, 400 días, y «Salir» no la borra.
  - **La base:** guarda su SHA-256 junto a cada cuenta que entró ahí. `confirmado_hasta`
    son 30 días desde el último código y no se alargan al entrar. `conocido_hasta` son 30
    días desde la última entrada buena, también la de un vendedor sin código
    (`identidad.dias_del_navegador_conocido`), y solo sirven al freno de la decisión 8.
  - **Dos dueñas en la misma computadora** tienen dos filas: el código de una no vale
    para la otra, y ninguna pisa la de la otra.
  - **Recuperar la contraseña** vacía las fechas de todos sus navegadores y confirma el
    que usó.
  - **Lo que se reconoce es el navegador, no la computadora.** Chrome y Edge son dos, y
    una ventana privada es nueva. El correo del código dice cuál («Edge en Windows»).
- Se descartó: el «confiar en este navegador» de Better Auth; reconocer por la IP o por
  cómo es el navegador, que cambian solas y son datos personales; y que solo un código
  haga conocido al navegador, que dejaría al vendedor expuesto a que lo frenen desde
  lejos.
- Se rompe si: el navegador borra las cookies al cerrarse. Pide un código cada vez:
  más correos y una dueña cansada. El conteo de «confirmó un navegador» lo muestra.

**6. El código lo pide el rol, y solo en los negocios con el sistema.**
- Se decidió: `identidad.rol` suma `pide_codigo_en_navegador_nuevo`, como ya existe
  `lo_maneja_solo_el_principal`. De fábrica, verdadero para el dueño. Se pide si la
  cuenta tiene un rol así, activo, en algún negocio con el sistema vigente. El código
  pregunta por el dato, nunca por el nombre del rol. Un rol nuevo nace pidiéndolo, hasta
  que alguien decida otra cosa. Entrar con Google no pasa por aquí.
- Se descartó: un permiso, porque no es algo que el rol hace sino cómo entra; y ponerlo
  en la tabla de tiempos de sesión de «Entrar con Google», que es otra regla.
- Se rompe si: una vendedora pasa a dueña con su sesión abierta. Sigue adentro, y el
  código se le pide en su próxima entrada desde un navegador sin confirmar.

**7. El código al correo.**
- Se decidió:
  - **Cómo se hace:** el servidor lo saca al azar y parejo, con las cifras de
    `identidad.regla` (6). La base guarda solo su HMAC con el correo y una llave del
    servidor: con la base en la mano no se prueba el millón.
  - **De qué es:** cada código es de una cuenta, un navegador y un para qué (confirmar el
    navegador o elegir la contraseña). Vale 10 minutos y una vez.
  - **Si se pide otro:** el anterior queda reemplazado. Si ya hay uno pendiente para ese
    navegador (la dueña recargó la página), no sale otro: la pantalla dice que ya se
    envió.
  - **Confirmar** es una sentencia que traba la fila: revisa que esté pendiente, vigente,
    de ese navegador y con intentos, y después compara. Si falla suma el intento; si
    acierta lo marca usado. Al quinto equivocado queda agotado, y ni el correcto lo abre.
  - **El correo** dice el código, para qué es, cuánto vale, el navegador y su sistema en
    palabras del catálogo, la hora en la zona del país de su negocio, y qué hacer si no
    fue ella. No lleva enlace. Nombrar el navegador («Edge en Windows») cabe en la
    excepción de `CLAUDE.md`: hace falta para que ella reconozca el equipo, sin opinar
    de él. Los nombres viven en el catálogo. Lo decidió DR el 12-dic-2026.
  - **No es el segundo paso de lo grave:** invitar sigue pidiendo la app de códigos.
- Se descartó: un enlace mágico, que abre la sesión en el celular donde se lee el
  correo y no en la computadora donde se pidió; y un código atado solo al correo, porque
  quien tiene la contraseña pediría uno desde su navegador y esperaría que la dueña se lo
  dicte.
- Se rompe si: el buzón es de otra persona (es el riesgo aceptado, decisión 10), o el
  correo tarda más de 10 minutos: la pantalla ofrece otro tras la espera.

**8. Los frenos y los topes son datos y se cuentan en la base** (DR, 12-dic-2026, el
tope de 100 al día).
- Se decidió:
  - **Cómo se cuenta:** `control.cupo_usado` cuenta por ventana y por la huella HMAC de
    lo que se cuenta, nunca el correo ni la IP. `identidad.tope_de_cupo` dice cuántos
    por ventana, cuánto se espera al llegar (nunca menos que la ventana) y desde qué
    fecha rige. Es el diseño de `sistema/` (migraciones `20261127220000` y
    `20261127223000`), con HMAC en vez de SHA-256.
  - **Contraseñas que no coinciden:** a las 5, 15 minutos de espera desde la quinta, por
    correo, también si el correo no tiene cuenta. A las 100 en un día, hasta el día
    siguiente, como pide NIST (no más de 100 fallos seguidos por cuenta). Desde un
    navegador que esa cuenta conoce no cuenta el freno del correo, sino uno propio del
    navegador con la cuenta, con los mismos números: así quien prueba desde otra parte
    no la deja afuera de su computadora. Además hay un freno por dirección de internet,
    para quien prueba muchos correos (30 en 5 minutos, y 200 en un día).
  - **Códigos:** un minuto entre uno y otro, más topes por correo y por dirección de
    internet, sumando los dos para qué.
  - **Sin dobles pasadas:** todo se revisa en la misma transacción que anota, con un
    candado por huella, así dos pedidos a la vez no pasan los dos.
  - Los números son los del «De fábrica» de RF-NEG-02. Lo que el arquitecto citó de
    NIST, OWASP y Supabase Auth se relee en su fuente antes de cargar las filas (T3).
- Se descartó: contar en la memoria, como el freno de Better Auth y el de empleo,
  porque en el motor cada copia cuenta aparte; y bloquear la cuenta hasta recuperarla,
  porque cualquiera que sepa el correo de una dueña la dejaría afuera. `sistema/` lo
  descartó por lo mismo.
- Se rompe si: muchas personas salen por una misma dirección de internet, como pasa con
  los celulares, y una prueba sin parar. Las demás esperan, salvo en sus navegadores
  conocidos. Por eso los topes por dirección son altos, y el conteo de «quedó frenada»
  lo muestra.

**9. Recuperar y crear son el mismo camino, y cierran todo lo demás.**
- Se decidió:
  - «¿Olvidó su contraseña?» y «Crear una contraseña» piden un código y, con él, una
    contraseña nueva.
  - Primero se revisa la contraseña: largo, frases y robadas. Si no sirve, el código no
    se toca.
  - Después, en una transacción con el candado de la cuenta: se usa el código y se
    guarda la contraseña; se cierran todas las sesiones de la cuenta, en los dos
    sistemas; se olvidan sus navegadores y se confirma este; se cancelan sus otros
    códigos y se encola el aviso.
  - Al final nace la sesión. Repetir con el mismo `op_id` devuelve lo mismo y crea la
    sesión perdida.
  - Una entrada verificada con la contraseña vieja que termina después no deja sesión:
    `credencial_verificada_en` y el disparador lo impiden.
- Se descartó: no entrar al terminar, como sugiere OWASP, porque lo decidió la
  especificación; y cerrar solo las sesiones del sistema, porque una sesión robada de
  Talento seguiría viva.
- Se rompe si: la dueña tenía un borrador sin guardar en la computadora del local. La
  sesión se cierra y el borrador queda cifrado ahí, como al vencer (decisión 6 de
  «Entrar con Google»).

**10. Una cuenta de Google puede tener contraseña: identidad reconoce también por el
correo probado.**
- Se decidió:
  - **El cambio:** `identidad.md` dice hoy «No une cuentas por correo», porque un correo
    puede cambiar de dueño. Desde esta función, quien prueba que recibe el correo de una
    cuenta (con un código, o con el enlace de su invitación) puede ponerle una contraseña
    y entrar, desde cualquier navegador. Sigue siendo una sola cuenta, con dos formas de
    entrar.
  - **Lo que no cambia:** un Google con otro identificador sigue sin unirse
    (`account_not_linked`), y sumarle Google a una cuenta de contraseña es de otra
    función. Solo las cuentas con el sistema reciben el código.
  - **Al revés:** en el sistema, `account_not_linked` lleva a «Esa cuenta entra con su
    correo y contraseña. Si todavía no tiene una, créela con un código a su correo».
    Talento sigue con su texto.
- Se descartó: pedirlo solo desde un navegador conocido, porque una dueña fuera de su
  local se quedaría sin entrar (lo descartó DR); y unir el Google nuevo con el mismo
  código, que es otra función.
- Se rompe si: el correo de la dueña es de un dominio propio que venció y otra persona
  compró, o alguien entra a su buzón. Esa persona crea una contraseña y entra a su
  negocio, y el aviso llega al mismo buzón. Es el riesgo que aceptó DR el 12-dic-2026. Lo
  nota solo porque sus sesiones se cierran.

**11. La entrada no dice quién tiene cuenta.**
- Se decidió:
  - Contraseña equivocada, correo sin cuenta y cuenta solo de Google dan la misma
    respuesta (401, «El correo o la contraseña no coinciden») y el mismo trabajo. Sin
    contraseña guardada, el servidor compara contra una huella de relleno, hecha al
    arrancar con los mismos parámetros, y los cupos se anotan igual.
  - Pedir un código responde siempre 202, «Si ese correo tiene acceso, le llegará un
    código». El envío sale después de responder (decisión 16).
  - Toda respuesta de la entrada tarda al menos un tiempo mínimo (límite técnico).
  - Un código que no vale, por la razón que sea, da una sola frase.
- Se descartó: mandar el correo antes de responder, porque lo que tarda Resend
  delataría que la cuenta existe; y decir «ese correo no tiene cuenta». La pantalla, en
  cambio, recuerda usar el correo de la invitación.
- Se rompe si: la contraseña es correcta y la respuesta cambia (entra o pide código).
  Pero quien la ve ya la sabía.

**12. Si el correo no sale, se dice igual para todos y se ofrece Google.**
- Se decidió: cuando la respuesta tendría que mandar un código (pedir uno, o una
  dueña en un navegador sin confirmar), la entrada pregunta antes a la bandeja si puede
  salir ahora: si Resend no viene fallando y si queda cupo para códigos. Si no, en
  pedir un código responde 503 para cualquier correo, tenga cuenta o no; al entrar,
  solo cuando la contraseña acertó y falta el código, porque quien la ve ya la sabía.
  El texto es «No pudimos enviar códigos en este momento. Entre con Google
  o inténtelo en unos minutos». Siguen entrando el navegador confirmado, el vendedor y
  Google. El aviso de cambio no tiene apuro: espera y se reintenta un día.
- Se descartó: aceptar el pedido y dejarla esperando un código que no llegará; y
  decirlo solo si el correo tiene cuenta.
- Se rompe si: Resend acepta el correo y no lo entrega. La pantalla ofrece otro tras la
  espera, y Google, a la vista.

**13. La pantalla: todo en `/entrar`, en pasos que no pierden nada.**
- Se decidió:
  - **El orden:** «Entrar con Google», una línea con «o», y el correo, la contraseña y
    «Entrar», el único botón ámbar. Debajo, «¿Olvidó su contraseña o todavía no tiene
    una?» y «Pida su acceso».
  - **Los pasos** son direcciones de la misma ruta (`?paso=codigo`, `recuperar`,
    `nueva`): «atrás» vuelve un paso con el correo en su sitio.
  - **El correo** vive en la memoria y en el `sessionStorage` de la pestaña, y sobrevive
    al viaje a Google. La contraseña y el código viven solo en la memoria.
  - **El gestor de contraseñas:** `autocomplete="username"` en el correo;
    `current-password` al entrar; `new-password`, con el correo escondido como
    `username`, al elegir. `passwordrules` con el mínimo que da el servidor.
  - **El código** es un solo campo con `one-time-code` e `inputmode="numeric"`, que se
    puede pegar con espacios o guiones.
  - **Para el lector de pantalla:** el foco va al título de cada paso. «Le faltan N
    letras» se anuncia con calma, y la espera se anuncia al empezar y al terminar.
  - **Los números** los da `GET /api/entrada`.
  - **Faltan en el catálogo:** `CampoDeContrasena` (ver u ocultar con un botón de 48 px,
    aviso de mayúsculas, cuántas faltan), `CampoDeCodigo`, `Separador` con texto y la
    espera del `Boton`.
- Se descartó: seis cajitas para el código, que no se pegan bien y el lector lee como
  seis campos; una pantalla aparte para el correo, porque DR pidió una sola vista; y
  guardar la contraseña escrita, porque EX-12 cede ante un secreto y el navegador la
  guarda si ella quiere.
- Se rompe si: una extensión del navegador cambia el correo escondido. El servidor usa
  el correo del paso.

**14. Lo vencido se limpia solo** (DR, 12-dic-2026).
- Se decidió:
  - Un trabajo diario de identidad borra los cupos cuya ventana y espera ya pasaron. Son
    huellas, como dice BD-18.
  - El mismo trabajo vacía y deja `eliminado` los códigos de más de 30 días
    (`identidad.dias_de_los_codigos`).
  - El mismo trabajo vacía y deja `eliminado` los navegadores cuyas dos fechas vencieron:
    cada ventana privada suma una fila, y su huella es de una persona.
  - `identidad.olvidar_cuenta` vacía la contraseña, los navegadores y los códigos de la
    persona.
  - Cambian a la vista, en la solicitud 1 (T24), con su revisión y su prueba:
    - BD-18, que dice hoy que esas huellas «las borra una migración de olvido» y que la
      regla cambia cuando las borre un trabajo;
    - BD-05, que deja borrar a esa sola puerta en esa sola tabla;
    - BD-14 y la revisión del verificador que dice que un rol de puertas solo lee,
      agrega y cambia: suma una excepción cerrada a `identidad.limpiar_la_entrada` y
      `control.cupo_usado`. Una prueba comprueba que ningún otro rol ni otra tabla
      borra, y que solo se borra lo vencido.
- Se descartó: dejarlas para siempre, porque un ataque con un millón de correos
  inventados deja un millón de filas sin finalidad; y una migración cada tanto, porque
  alguien tiene que acordarse.
- Se rompe si: el trabajo deja de correr. Los cupos siguen sirviendo, pero la tabla
  crece. Se vigila como los demás trabajos.

**15. Talento no cambia, y la base lo hace cumplir.**
- Se decidió: el complemento se monta solo si la aplicación pasa `contrasena`, y Talento
  no la pasa. Además, las puertas de la entrada exigen la llave del portero del sistema.
- Con dos bases (22-dic-2026), Talento ya no tiene ninguna llave del ERP. Con la opción 1
  la regla se cumple sola: en la base de Talento no hay contraseñas que abrir. Con la
  opción 2 están ahí, y esta decisión no alcanza: quien tome ese servidor llega a la
  tabla y a la llave que la cifra.
- Se rompe si: alguien la pasa en Talento. La puerta de la base igual se niega, y una
  prueba lo comprueba.

**16. El código sale al responder, y la bandeja es el respaldo** (DR, 12-dic-2026).
- Se decidió: la puerta deja el código en la bandeja de «Dar acceso», cifrado, en la
  misma transacción. El servidor responde y, justo después, intenta enviarlo (en el
  motor, con `EdgeRuntime.waitUntil`; en las pruebas, con su versión falsa). Si Resend
  falla, el envío queda en la bandeja y la vuelta de los trabajos lo reintenta mientras
  el código vale; la llave de idempotencia impide que salga dos veces. La bandeja ya
  trae, desde «Dar acceso», el motivo, la cuenta a quien va (identidad saca el correo de
  `control.cuenta`) y la parte cifrada, que se vacía al enviarse o al vencer el código:
  esta función no le suma columnas.
- Se descartó: solo la bandeja, porque la vuelta de los trabajos tarda hasta 5 minutos y
  el código vale 10; y enviar antes de responder, porque lo que tarda Resend delataría
  que la cuenta existe.
- Se rompe si: el motor corta el trabajo después de responder. Entonces sale en la
  vuelta siguiente, y la pantalla ofrece otro tras la espera. Lo prueba T23 en la imagen
  del motor.

**17. El cupo de correos del día se reserva para los códigos** (DR, 12-dic-2026).
- Se decidió: el cupo del día de Resend (`correos_por_dia`, 100 en el plan gratis), la
  parte reservada para códigos (`correos_reservados_para_codigos`, 30) y el aviso
  (`aviso_del_cupo_de_correos`, 80 %) son filas de `identidad.regla`, y el día se cuenta
  en UTC, como el del proveedor. Las invitaciones ya tienen su propio tope (20). Cuando
  lo enviado del día llega al cupo menos la reserva, las invitaciones y los avisos
  esperan al día siguiente y los códigos siguen saliendo. La pestaña del equipo dice
  cuántos correos salieron hoy cuando pasa del aviso, y una invitación que no cupo dice
  que sale mañana.
- Se descartó: todos por igual, porque una tanda de invitaciones dejaría a una dueña sin
  su código hasta las 7 de la noche, cuando empieza el día de Resend.
- Se rompe si: los códigos solos llenan el día. Entonces se paga el plan de Resend que
  sigue, y el cupo cambia con una fila.
- **Con la opción 1 de «Dudas» sobra la reserva** (22-dic-2026): el ERP tiene su propio
  cupo, solo para códigos y avisos.

**18. Crear el acceso con contraseña desde la invitación, con su nombre** (DR,
12-dic-2026, el nombre).
- Se decidió: en `/acceso`, debajo de «Crear mi acceso con Google», la dueña puede
  elegir una contraseña. Escribe «¿Cómo se llama?» y su contraseña. El enlace vigente de
  su invitación prueba que el correo es suyo, así que no se le pide otro código: la
  puerta `identidad.crear_cuenta_desde_invitacion` crea la cuenta con ese nombre y el
  correo invitado (o le suma la contraseña a la cuenta que ya tiene ese correo, como la
  decisión 10), guarda la contraseña y confirma el navegador en la misma transacción.
  Después sigue al paso del nombre de su negocio de «Dar acceso». El enlace nunca
  reemplaza una contraseña que ya existe: si la cuenta de ese correo ya tiene una (por
  ejemplo, quien ya usa el sistema y recibe una segunda invitación), la pantalla le pide
  entrar con ella o recuperarla con «¿Olvidó su contraseña?», que cierra las demás
  sesiones y avisa. Por eso el mismo enlace no sirve dos veces, sin otra columna. La
  puerta toma primero el candado de la invitación y después el de la cuenta, en el
  mismo orden que nacer, cancelar y vencer en «Dar acceso».
- Se descartó: usar lo que va antes de la @, que pone «rosa.mery92» en la lista de su
  gente; y pedir además un código, que repite lo que el enlace ya probó.
- Se rompe si: alguien reenvía el correo de la invitación a otra persona. Esa persona
  crea el acceso. Es el mismo riesgo que con Google y el correo invitado: el enlace es de
  quien tiene el buzón.
- **Con la opción 1 de «Dudas» cambia** (22-dic-2026), y con ella T10, T18 y T32. El enlace
  ya no pone una contraseña («En qué base vive»). El orden pasa a ser: escribe el nombre de
  su negocio, nace, llega a la base del ERP, pide un código a su correo y elige su
  contraseña. Quien cerró la página la crea desde `/entrar`, con «Crear una contraseña» y
  un código (decisión 9).

## Pruebas

B es la base; C, una carrera en PostgreSQL real; S, el servidor; W, el navegador con
Playwright; M, el servidor en la imagen del motor, como en «La web se publica sola».

| Código | Caso | Dónde |
|---|---|---|
| RF-NEG-02 | Una contraseña de una lista de robadas se rechaza y la pantalla explica por qué | S, W |
| RF-NEG-02 | La dueña pone bien su contraseña en un navegador nuevo: le llega un código de 6 números que vence a los 10 minutos, y sin él no hay sesión | B, S, W |
| RF-NEG-02 | Al día siguiente, en el mismo navegador, entra sin código; a los 29 días también; a los 31 se le pide otro. Entrar no alarga los 30 días | B, S |
| RF-NEG-02 | Un código usado, vencido o reemplazado no abre la sesión | B, S |
| RF-NEG-02 | Al quinto intento equivocado, ni el correcto abre. Pasado el tope de códigos del correo no se encola otro hasta que pase la ventana, y la respuesta no cambia | B, S |
| RF-NEG-02 | Alguien prueba contraseñas con el correo de la dueña desde otro navegador hasta frenarla, y ella sigue entrando desde el suyo. A los 100 fallos en un día, el correo espera hasta el día siguiente, salvo en sus navegadores conocidos | B, S |
| RF-NEG-02 | Quien creó su acceso con Google, con Google apagado, pide un código, elige su contraseña y entra. Después entra de las dos formas | S, W |
| RF-NEG-02 | Un vendedor entra sin código. Quien es dueña en un negocio y vendedora en otro, con código. Dueña solo de un negocio sin el sistema, sin código | B, S |
| RF-NEG-02 | Dos dueñas en un navegador: el código de una no lo reconoce para la otra, y ninguna pierde el suyo. El código de un navegador no sirve en otro | B, S |
| RF-NEG-02 | Recargar con un código pendiente no manda otro correo. Pedir otro antes del minuto responde la espera | S |
| RF-NEG-02 | El código sale al responder, sin esperar la vuelta de los trabajos; si Resend falla, la bandeja lo reintenta y sale una sola vez. La parte cifrada se vacía al enviarse o al vencer | S, M |
| RF-NEG-02 | Con el día lleno menos la reserva, una invitación espera al día siguiente y un código sale | B, S |
| RF-NEG-02 | Recuperar cierra las sesiones de la cuenta en los dos sistemas, los demás navegadores vuelven a pedir código, este no, y sale un solo aviso aunque se repita el `op_id` | B, S |
| RF-NEG-02 | Con la contraseña robada o el revisor apagado, el código no se gasta ni suma un intento, no se guarda nada, se dice y no se pierde lo escrito | S, W |
| RF-NEG-02 | Con el correo apagado o el cupo de códigos lleno, la misma respuesta para cualquier correo, con Google a la mano. El navegador confirmado y el vendedor siguen entrando | S, W |
| RF-NEG-02 | Correo con cuenta, sin ella y solo con Google: la misma respuesta al entrar, al pedir código y al confirmar. En 30 intentos de cada uno, las medianas no se separan más del margen | S |
| RF-NEG-02 | Tras 5 contraseñas que no coinciden, un correo con cuenta y uno sin ella esperan lo mismo | B, S |
| RF-NEG-02 | Una dirección de internet que prueba muchos correos espera tras 30 fallos en 5 minutos o 200 en un día. Pasados 10 códigos por hora desde una dirección, no se encola otro | B, S |
| RF-NEG-02 | 15 letras con espacios valen y 14 no. La ñ y las tildes escritas de dos formas dan la misma. 129 no se acepta ni se corta. La frase de ejemplo, con mayúsculas o un punto, no vale, también si cambia en el catálogo; el correo tampoco | S |
| RF-NEG-02 | La base guarda solo la huella cifrada con su versión, y copiada a otra cuenta no abre. La contraseña no es parámetro de ninguna consulta ni sale en ningún registro | B, S |
| RF-NEG-02 | La sesión con contraseña nace como la de Google: del sistema, con su `vence_en`, sin renovarse, y negada a quien no tiene el sistema ni una invitación vigente | S |
| RF-NEG-02 | Dos confirmaciones del mismo código a la vez dan una sola sesión. Diez fallos a la vez cuentan diez y frenan desde el quinto. Dos pedidos de código a la vez mandan un correo. La contraseña vieja mientras se recupera no deja sesión viva. Dos creaciones desde la misma invitación dejan una cuenta. Crear desde la invitación mientras se cancela o vence: queda una sola situación | C |
| RF-NEG-02 | Una huella en la imagen del motor cabe en su CPU, y cuatro a la vez en su memoria | M |
| RNF-SEG-03 | Una contraseña de la lista de robadas se rechaza. Solo salen cinco letras de la huella SHA-1, con relleno | S |
| RNF-SEG-03 | Un código vencido no abre la sesión | B, S |
| RF-NEG-01 | Google no responde: la pantalla lo dice, ofrece la contraseña, y el correo escrito sigue ahí | W |
| RF-NEG-01 | Crear el acceso con contraseña desde la invitación: nace la cuenta con el nombre que escribió, el navegador queda confirmado, no se pide código y sigue a nacer su negocio. Vencida, usada o cancelada no crea nada. Si el correo ya tiene cuenta, se le suma la contraseña y no nace otra. Si esa cuenta ya tiene contraseña, el enlace no la reemplaza | B, S, W |
| RF-NEG-01 | En Talento, las rutas de la contraseña responden 404 y la puerta no abre con su llave. Sus pruebas pasan sin tocarlas | B, S |
| RF-NEG-01 | Quien tiene contraseña y toca Google con ese correo lee por dónde entrar | S, W |
| RF-TAL-25 | Al pasar el aviso del cupo del día, la pestaña de accesos lo dice, y una invitación que no cupo dice que sale mañana | W |
| RNF-PRI-03 | La lista de quién recibe datos nombra a Pwned Passwords, con su país, y dice que no recibe datos de la persona. Dice también que Resend recibe los códigos y los avisos | `herramientas/destinatarios.test.ts` |
| RNF-CFG-01 | Cambiar en la base el largo, los minutos, los intentos, los días, un tope o el cupo cambia lo que hace el servidor y lo que dice la pantalla. Un tope nuevo rige desde su fecha | B, S, W |
| RNF-CFG-01 | La guardia de valores fijos no encuentra nada en lo nuevo | `pnpm verificar` |
| RNF-USA-01 | Todo texto de la entrada y de los correos sale del catálogo, trata de usted y dice «contraseña», nunca «clave» | `palabras.test.ts`, W |
| EX-04 | Cada error dice qué pasó y qué hacer: no coinciden, frenada (cuánto falta y recuperar), código que no vale, robada, revisor caído, correo caído, sin internet | W |
| EX-10 | Un solo botón ámbar en cada paso | W |
| EX-12 | Un error, «atrás», recargar y el viaje a Google no borran el correo. Un código equivocado no borra la contraseña nueva | W |
| EX-18 | axe de noche y de día en cada paso, a 375 y 1280 píxeles. Todo con el teclado, objetivos de 48 píxeles, y el lector anuncia errores, lo que falta y la espera | W |

Lo que pide la brújula, que cuatro de cinco personas sin contexto creen su contraseña y
entren solas, se mide a mano y se anota en la guía (T37). No es parte de la definición
de terminado: RNF-USA-02 la dejó diferida, así que no va en el nombre de ninguna
prueba.

## Riesgos

- **Dos a la vez.** Confirmar, fallar, pedir, recuperar y crear desde la invitación se
  cruzan. Los frena un candado por cuenta y por huella, y la confirmación en una sola
  sentencia. Lo prueban las carreras.
- **La computadora compartida.** Si Rosa guarda su contraseña en el navegador del local,
  que ya está confirmado, cualquiera ahí entra como ella sin código durante 30 días. El
  código frena a quien está lejos, no a quien está en su mostrador. La pantalla de
  «Salir» de «Entrar con Google» lo dice, y RF-NEG-13 cierra la sesión tras 12 horas sin
  uso. Ver y olvidar los navegadores es de Ajustes.
- **El buzón ajeno.** Es el riesgo aceptado: quien tiene su correo crea una contraseña.
- **Un sitio falso que pasa lo escrito.** El código por correo no frena a una página que
  copia la entrada y reenvía la contraseña y el código en el momento. NIST no cuenta el
  correo como segundo factor. Lo que cierra esto es una llave de acceso (passkey), en
  otra función.
- **El cupo del día de correos.** Si se gasta la reserva, no sale ningún código hasta que
  empieza el día de Resend: el día UTC, a las 7 de la noche en Lima. Siguen entrando los
  navegadores confirmados, los vendedores y Google. Lo achican el código pendiente que se
  reusa, el minuto de espera, los topes por correo y por dirección, que a un correo sin
  cuenta no se envía nada, y la reserva para códigos. Aun así se puede gastar a
  propósito: quien conozca los correos de unas dueñas y use 4 direcciones de internet
  pide 4 × 30 = 120 códigos en un día, más que los 100 gratis. Si pasa, el conteo de
  «quedó frenada» lo muestra, y se paga el plan de Resend que sigue con una fila.
- **Pwned Passwords caído.** Ese día nadie crea ni recupera contraseña. Entrar no cambia.
- **Sin internet.** La web no entra sin red y lo dice. Nada de lo escrito se pierde.
- **Una persona sin ayuda.** Si caen a la vez Google y el correo, la dueña sin un
  navegador confirmado espera. El texto dice cuándo probar y cómo escribir al equipo.
- **Cien mil negocios.** Unas 7 entradas con contraseña por segundo en la mañana, por
  unos 0,2 segundos de CPU cada una, repartidas en el motor; unos 350 000 correos al mes;
  unos 4 millones de códigos al año, que el trabajo vacía. Toda búsqueda va por llave o
  por cuenta, con índices parciales: nunca recorre la tabla. Con ese volumen el cupo
  gratis no alcanza y se paga Resend: unos 3,5 correos por negocio al mes, cerca de
  0,0014 USD con su plan de 20 USD por 50 000 correos [HIPÓTESIS: lo dirán los conteos].
- **Un segundo país.** La frase de ejemplo, los correos y la zona de la hora van por
  idioma y país. Pwned Passwords es el mismo. El aviso de privacidad va por país.
- **Tres días sin red.** No toca a la web. La app queda fuera de esta función.
- **Lo que queda del tiempo.** El tiempo mínimo tapa casi todo, pero no una base muy
  lenta en un solo caso. Por eso la prueba S mide las medianas en cada cambio.

## Qué no cambia

- Talento: entra solo con Google, con sus rutas, su cookie y sus pruebas.
- Entrar con Google en el sistema, salvo el texto de `account_not_linked`.
- Un Google con otro identificador sigue sin unirse a la cuenta.
- El segundo paso de lo grave: invitar sigue pidiendo la app de códigos. El código al
  correo nunca anota `segundo_paso_dado`.
- Los tiempos de la sesión de RF-NEG-13.
- El portero, la membresía y los roles, salvo el dato nuevo del rol.
- La tabla de módulos de 05.
- app.coddvisor.com: nada se publica con esta función.

## En qué solicitudes va

| Solicitud | Qué trae | Espera a |
|---|---|---|
| 1. La base y el servidor | Las tablas, las puertas, los topes, lo que suma la bandeja, la contraseña, las robadas, el complemento, crear desde la invitación, los correos, la limpieza y los documentos | La respuesta de la fundadora (salvo T12 a T14), este plan en `main`, la solicitud 1 de «Entrar con Google» y la solicitud 1 de «Dar acceso». El envío de verdad y la ruta de la invitación, a la solicitud 2 de «Dar acceso» |
| 2. La web | Los componentes, los textos, los pasos de `/entrar`, crear con contraseña en `/acceso` y el cupo en la pestaña del equipo | La 1, la solicitud 2 de «Entrar con Google» y las solicitudes 3 y 4 de «Dar acceso» |

## Lo que esto le cambia a otras funciones

- **«Entrar con Google»:** su disparador de `control.sesion` revisa además
  `credencial_verificada_en`; `GET /api/entrada` suma los números de la contraseña;
  `control.entrada_por_dia` suma resultados; `/entrar` lleva el formulario bajo la línea
  «o»; en el sistema, `account_not_linked` cambia de texto; y «Salir» no borra la cookie
  del navegador.
- **«Dar acceso por invitación»:** con la opción 2 de «Dudas», usa su bandeja, le suma el
  motivo «código», la cuenta y la parte cifrada, y su cupo del día guarda una reserva
  para códigos: una invitación que no cabe sale al día siguiente. Con la 1, no la toca.
  `/acceso` suma «Crear mi
  acceso con una contraseña». La pestaña de accesos dice el cupo del día (RF-TAL-25).
  La lista de RNF-PRI-03 dice que Resend recibe también los códigos y los avisos.
- **Talento:** una dueña que creó su acceso con contraseña no entra a Talento con su
  Google (`account_not_linked`) hasta que exista «sumar Google a una cuenta».
- **`empleo`:** `identidad.olvidar_cuenta`, que empleo llama, vacía además lo nuevo.
  Empleo no cambia.
- **La ficha** (pasos 9 y 12 de `../../propuestas/bases-por-producto.md`): su punto 3
  pregunta si la contraseña y el navegador reconocido viajan. Con la opción 1, no.
- **«La web se publica sola»:** la función `gestion` recibe `GESTION_ENTRADA_SECRETO` y
  `CONTRASENAS_LLAVE`, y debe pasar la IP del Worker, porque los topes la usan.
- **R9** (con la opción 1, no el suyo sino el del ERP): el servidor de trabajos suma el trabajo diario `limpiar_la_entrada`, y el
  reintento de los códigos en `enviar_correos`. Quien una segundo trae `main`.
- **Ajustes, cuando exista:** cambiar la contraseña y ver los navegadores usan
  `control.contrasena` y `control.navegador_reconocido`.
- **Las bases:** BD-05 (borrar los cupos vencidos), BD-09 (sellos vacíos sin sesión),
  BD-14 (un rol de puertas que borra, cerrado a una función y una tabla), BD-16 (las
  cuatro tablas de control) y BD-18 (un trabajo borra las huellas), en la solicitud 1
  del código, cada una con su revisión y su prueba.

## Skills y revisores

- **La base:** skill `base-de-datos`, subagentes `revisor-de-base` y
  `revisor-concurrencia`.
- **Las rutas:** `ruta-de-api`.
- **Los números como datos:** `personalizacion`.
- **Los datos de la persona y la lista de RNF-PRI-03:** `revisor-privacidad`.
- **Los pasos:** `revisor-estados-imposibles`.
- **Los componentes y la pantalla:** `sistema-de-diseno`, `design-taste-frontend`,
  `pantalla` y `textos`; subagente `revisor-de-pantallas`.
- **`/revision-adversaria` en las dos solicitudes:** la 1 toca contraseñas, sesiones y la
  unión por correo; la 2, lo que queda en una computadora compartida.
- `pnpm verificar` en la raíz y `npm run verificar` en `sistema/`.
