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

**La contraseña vive solo en la base del ERP.** Se decidió el 22-dic-2026
(`especificacion.md`, «Dudas», y la decisión 19). Este plan se escribió con una sola base
y se corrigió con esa respuesta: «En qué base vive» dice dónde va cada cosa, y `tareas.md`,
qué tarea espera a quién. **Lo que cambió ese día** son las decisiones 6, 9, 14, 16, 17, 18
y 19, y tres huecos de la entrada que ya estaban y se cerraron de paso (decisiones 7 y 9).
Lo aprueba quien una esa solicitud; el `Aprobó:` de arriba es de lo demás.

**Lo que necesita, y de quién.**

- **«Entrar con Google», solicitud 1:** la sesión por sistema y sus ganchos;
  `identidad.entrada_al_sistema`, `vence_en` y el disparador de `control.sesion`; el
  servidor del sistema, con su cookie `__Host-coddvisor-gestion`; `GET /api/entrada` y
  `control.entrada_por_dia`. La sesión que nace con contraseña pasa por esos mismos
  ganchos.
- **«Entrar con Google», solicitud 2:** `/entrar`, `MarcoDeEntrada`, `BotonDeGoogle` y
  `paquetes/cliente-web`.
- **«Dar acceso por invitación»:**
  - su `paquetes/correo` (sus T21 a T23), para los correos de verdad (T20). No espera a
    ninguna base: puede ir antes que todo lo demás de ese plan;
  - para abrir el negocio sin Google (T10, T18 y T32): el enlace y el nacimiento del
    negocio (sus T13 y T14), que no esperan a la ficha, y la ruta de la dueña (su T28) y
    `/acceso` (sus T34 y T35), que sí.

  Ya no usa su bandeja, su trabajo de envío, su ruta de avisos ni su pestaña del equipo.
  (Cambio del 22-dic-2026.)
- **Ya no espera a «Abrir y cerrar la caja»:** las pruebas del servidor del sistema corren
  sobre la base del ERP, la que va a tener estas tablas, desde el 23-dic-2026. Lo hizo una
  solicitud aparte que solo ordena, la 690, y sirve también a la T21 de «La web arranca».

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
- **La bandeja de «Dar acceso» no sirve para un código:** vive en el registro, y la vuelta
  de los trabajos tarda hasta 5 minutos (R9), cuando un código vale 10. El ERP tiene la
  suya (decisión 16).
- **El segundo paso de lo grave es la app de códigos** (`control.segundo_paso`, 02
  «Lo grave»).
- **`account_not_linked` lleva hoy a «escríbanos a soporte».**

## En qué base vive

Desde el 20-dic-2026 son dos bases (`../../propuestas/bases-por-producto.md`): la
pública `coddvisor-talento-comunidad`, que es el registro de las cuentas, y la del ERP,
`coddvisor-gestion`, con una copia numerada de sus negocios y su gente, la ficha. La
contraseña es la única forma de entrar que usa solo el ERP, porque a Talento se entra con
Google o con un código al correo, sin contraseña (RF-TAL-55; cambio del 23-dic-2026, R47), y **vive solo en la base del ERP** (decisión 19). (Cambio del
22-dic-2026, paso 8, con la respuesta a la pregunta de «Dudas».)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| `control.contrasena`, `control.navegador_reconocido`, `control.codigo_al_correo`, `control.cupo_usado` y la bandeja `control.envio_de_la_entrada`, con sus puertas (T2, T4 a T9 y T24) | La del ERP | `migraciones-gestion/`. Los esquemas `control` e `identidad` son de las cuentas, así que cada tabla se nombra como del ERP en `DESTINOS` y cada función en `FUNCIONES` (`paquetes/base/destinos.ts`), y todas en la regla 6 de BD-15 |
| Los números de la entrada (`identidad.regla_de_entrada` e `identidad.tope_de_cupo`) y qué roles no piden código (`identidad.rol_sin_codigo`) (T3) | La del ERP | Lo mismo. No van en `identidad.regla` ni en una columna de `identidad.rol`: son de las cuentas, y la regla 6 no deja que una migración del ERP ni una común las llene |
| Las columnas `credencial_id` y `entro_con` de `control.sesion`, la función `identidad.cerrar_sesiones_de` (T9) y los resultados nuevos de `control.entrada_por_dia` (T21, con `-- contraer:`, porque cambia un candado) | Las dos, iguales | `migraciones-comun/`. En la misma solicitud, `control.sesion` y `control.entrada_por_dia` pasan en la regla 6 de «las cuentas» a «lo común» |
| Cuatro permisos sobre lo que está en las dos: que el rol de las puertas de identidad use el esquema `portero` y ejecute `portero.sistema_de_la_llave` (T6), que cree filas en `control.cuenta` (T10; hoy solo las crea Better Auth), y que los trabajos usen el esquema `identidad` (T5) | Las dos: dados en una sola, la hacen distinta de la otra | `migraciones-comun/`, antes de la migración que los usa. El último lo pide también la T18 de «Dar acceso»: lo pone quien llegue primero |
| El disparador que rechaza una sesión comprobada con una contraseña que ya no es la vigente (T9) | La del ERP: lee `control.contrasena` | `migraciones-gestion/`, aparte del de «Entrar con Google». Su función lleva su línea en `DERIVA_PERMITIDA` (`paquetes/base/deriva.ts`), porque la tabla `control.sesion` está en las dos |
| La cuenta de la persona, su nombre y su correo | El original, en el registro. El ERP lee la copia que trae la ficha | Ninguna |
| Abrir el negocio sin Google, `identidad.abrir_negocio_sin_google` (T10) | El registro: ahí nacen la cuenta y el negocio | `migraciones-talento-comunidad/`, con su línea en `DERIVA_PERMITIDA`, como las puertas de «Dar acceso». Lo que dice la columna `tiene_correo_verificado` cambia en una común (decisión 18) |
| `CONTRASENAS_LLAVE`, y la llave y el remitente del correo del ERP | La primera, solo en el servidor del ERP. Las del correo, también en sus trabajos | Ninguna. No se cargan nunca en el proyecto de Talento, porque ahí toda llave es de todo el proyecto |

**Por qué `control.sesion` y `control.entrada_por_dia` pasan a lo común.** La regla 6 dice
que, para saber de quién es una tabla, se mira qué producto escribe sus filas. Las sesiones
y los conteos no viajan: cada servidor escribe los suyos en su base («Entrar con Google»,
«En qué base vive»). Con las dos anotadas como de las cuentas, la máquina frena en la base
del ERP cualquier función nueva que cierre una sesión o que cuente una entrada. Hoy solo
`identidad.olvidar_cuenta` cierra todas las de una cuenta, y al olvidarla. Se descartó
cerrarlas desde el servidor, sin función: quedaría fuera de la transacción que cambia la
contraseña, y si se cae en el medio la sesión robada sigue viva. Con esto cambia una línea
de «Entrar con Google»: el arreglo de una función que solo escribe en esas dos tablas va en
`migraciones-comun/`.

**Comprobado el 22-dic-2026,** con migraciones y listas de ensayo que no se subieron. Con
las tablas del ERP nombradas y `control.sesion` en lo común, las dos bases arman, y las
revisiones de la regla 6, de la deriva, del verificador y de la foto pasan. Con las dos
tablas en lo común, una función que cierra sesiones y una que cuenta entradas pasan la
regla 6 en las dos carpetas; sin el cambio, se frenan. Y sin los cuatro permisos, las
puertas y el trabajo responden «permission denied». Hay que ajustar además dos pruebas: la que
fija lo que dice `DERIVA_PERMITIDA`, y `paquetes/base/pruebas/retiro-de-talento.test.ts`,
que ese día exigía que la base del ERP no tuviera tablas, funciones, registros ni filas que
la pública no tenga. Esta última ya está ajustada (solicitud 690, 23-dic-2026): deja pasar
de más solo lo que `destinos.ts` dice que es del ERP.

**Lo que no cabe en una transacción:**

- **Abrir el negocio y elegir la contraseña** (decisión 18). Son dos momentos en dos
  bases, y ninguno depende de que el otro termine: si la dueña cierra la página entre uno
  y otro, tiene su negocio, y el correo «Su tienda está lista» le dice cómo seguir.
- **Cerrar lo que la dueña tiene abierto en Talento** al cambiar su contraseña (decisión
  9). Lo del ERP se cierra en la misma transacción. Lo de Talento vive en la otra base, y
  lo cierra la ficha por su camino de vuelta, con la misma `identidad.cerrar_sesiones_de`.
- **Olvidar a una persona** (decisión 14). Cada base vacía lo suyo. Aquí se construye la
  puerta que vacía lo de la entrada en el ERP; la ficha la llama y repite el pedido hasta
  que se confirme (su punto 10).

**Lo que este plan le pide a la especificación de la ficha** (paso 9) está escrito una sola
vez, en `../../propuestas/bases-por-producto.md`: en los puntos 6, 9 y 10 de «La ficha», y
en «Lo que el paso 8 le deja», las viñetas que nombran «Correo y contraseña». Lo que no
puede faltar antes del primer negocio es el punto 9: quien tome el servidor de Talento
alcanza el registro, y con un correo cambiado o un Google agregado entraría sin tocar la
contraseña.

**Qué espera cada tarea** lo dice `tareas.md`, arriba. A la ficha esperan solo T18 y
T32. Las que tocan la base del ERP se construyen y se prueban con su base
de pruebas, `baseMigrada("gestion")`.

Que los trabajos corran solos (el reintento de un código y la limpieza) y que salga un
correo de verdad espera al paso 11: ahí un administrador crea la función de trabajos del
ERP y su equipo de Resend. Construirlos y probarlos no espera. Llegar a una base real
espera también al paso 11, y que entre una dueña de verdad, al 12.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| **La contraseña.** `control.contrasena` (clase control): una fila vigente por cuenta, con la huella cifrada (`[sensible]`, estadísticas 0) de dónde salió (recuperar o crear) y si pide un código a cualquier rol (`pide_codigo`, de fábrica no). La anterior queda reemplazada y vacía. La aplicación y Better Auth no la leen; solo las puertas | Migración nueva; `TABLAS_DE_CONTROL` en `paquetes/base/verificador.ts`; BD-16 | RF-NEG-02, RNF-SEG-03 |
| **El navegador reconocido.** `control.navegador_reconocido` (control): la cuenta, el SHA-256 de la cookie del navegador (`[personal]`), `confirmado_hasta` y `conocido_hasta` | La misma migración | RF-NEG-02 |
| **El código al correo.** `control.codigo_al_correo` (control): la cuenta, para qué es, el navegador, el HMAC del código, `credencial_id` (la contraseña que se comprobó o, si era para elegirla, la que se creó al usarlo), `acerto_en` (cuándo puso bien su contraseña; el código que reemplaza a otro copia esa hora), `vence_en`, los intentos, la `situacion` (pendiente, usado, reemplazado, agotado, cancelado) y el `op_id` de quien lo usó | La misma migración | RF-NEG-02, RNF-SEG-03 |
| **Los topes.** `control.cupo_usado` (control, entra a `TABLAS_DE_CONTROL` y a BD-16): cuántos por ventana y por huella (HMAC de un correo, una IP o un navegador con su cuenta), y hasta cuándo espera. `identidad.tope_de_cupo` (catálogo): cuántos por ventana, cuánto se espera y desde qué fecha rige | Migración nueva; BD-05, BD-14, BD-16 y BD-18 en `02-base-de-datos.md` | RF-NEG-02, RNF-CFG-01 |
| **Los números como datos.** Las claves de la tabla «Las claves», en dos catálogos del ERP: `identidad.regla_de_entrada` (clave y valor) e `identidad.tope_de_cupo`. `identidad.rol_sin_codigo` dice qué roles entran sin código: de fábrica, todos menos el dueño. El «De fábrica» de RF-NEG-02 dice lo mismo que las filas | Migración; `arquitectura/requerimientos/RF-NEG.md` | RF-NEG-02, RNF-CFG-01 |
| **La bandeja del ERP y su cupo.** `control.envio_de_la_entrada` (control) guarda cada correo de la entrada: el motivo (código, contraseña cambiada o tienda lista, este una sola vez por cuenta), la cuenta a quien va, el código al que pertenece, su parte cifrada (el código, el navegador y la hora; `[personal]`), la situación (por enviar, enviado, no salió o cancelado), los intentos, el próximo intento y el id de Resend (`[personal]`). La parte cifrada y el id se vacían al terminar. No guarda el correo: sale de la cuenta al enviar. Cada fila dice en qué día UTC sale, y el cupo del día es cuántas tienen ese día: no hace falta otra tabla | Migración nueva; `TABLAS_DE_CONTROL`; BD-16 | RF-NEG-02, RNF-CFG-01 |
| **La sesión respeta el cambio de contraseña.** `control.sesion` suma `entro_con` (google o contraseña) y `credencial_id`: con qué fila de `control.contrasena` se comprobó. Un candado de la tabla pide la credencial si entró con contraseña, y la prohíbe si no. Un disparador propio del ERP rechaza la sesión que no dice cómo entró, o cuya credencial ya no es la vigente: si el programa olvida el dato, no entra nadie, en vez de entrar cualquiera. `identidad.cerrar_sesiones_de(cuenta, sistema)` cierra todas las de una cuenta en un sistema | Una migración común (las columnas y la función) y una del ERP (el disparador); el gancho que crea la sesión en `modulos/identidad/servidor/autenticacion.ts`; `destinos.ts`, `deriva.ts` y la regla 6 de BD-15 | RF-NEG-02 |
| **Las puertas de la entrada** (tabla de abajo). Exigen la llave del portero del sistema y toman un candado por cuenta o por huella | La misma migración | RF-NEG-02, RF-NEG-01 |
| **Abrir el negocio sin Google.** La puerta `identidad.abrir_negocio_sin_google` y la ruta `POST /api/acceso/sin-google`: con el enlace vigente, nacen en una transacción la cuenta, con el nombre que escribe, y su negocio. Sin contraseña y sin sesión. Usa la misma función del servidor que `POST /api/acceso/{id}/negocio`, con los mismos datos. Cuando su tienda está lista, el ERP le envía «Su tienda está lista», y crea su contraseña en la entrada | Migración del registro; `modulos/identidad/servidor/`; `aplicaciones/web/` (`/acceso`) | RF-NEG-01 |
| **La contraseña en el servidor.** Normalizar y contar (en `dominio`, para que la pantalla cuente igual), las frases que no valen, scrypt, el cifrado y la comparación en tiempo constante | `modulos/identidad/dominio/contrasena.ts`, `servidor/contrasena.ts`, `servidor/limites.ts` | RF-NEG-02, RNF-SEG-03 |
| **Las robadas.** `RevisorDeFiltraciones`: Pwned Passwords con relleno y tiempo máximo, uno falso y uno apagado | `servidor/filtraciones.ts`; `arquitectura/consultas/destinatarios.json` | RNF-SEG-03, RNF-PRI-03 |
| **Las huellas y la cookie del navegador.** Llaves por HKDF, HMAC del correo y de la IP (una IPv6 por su /64), el código parejo y `__Host-coddvisor-gestion-navegador` | `servidor/huellas.ts` | RF-NEG-02 |
| **El complemento de Better Auth.** Cuatro rutas en `/api/auth/correo/`, con sus contratos Zod; crea la sesión por los ganchos de «Entrar con Google». `EntradaDeLaAplicacion` suma `contrasena`, opcional | `servidor/entrada-con-contrasena.ts`, `contratos/correo.ts`, `servidor/autenticacion.ts`, `aplicaciones/servidor/src/gestion.ts` | RF-NEG-02, RF-NEG-01, EX-04 |
| **Los correos.** El código (equipo nuevo, o elegir la contraseña) sale al responder, y la bandeja lo reintenta si Resend falla. Los avisos (la contraseña cambió o es nueva, y «Su tienda está lista») van por la bandeja, que es la del ERP. El navegador se describe desde el agente del pedido, en `dominio` | `servidor/`, `dominio/navegador.ts`, el catálogo | RF-NEG-02, RNF-PRI-03 |
| **Lo que dice la entrada.** `GET /api/entrada` suma el largo, las cifras, los minutos y la espera. `control.entrada_por_dia` suma resultados: entró con contraseña, pidió código, confirmó un navegador, pidió su contraseña, la cambió, quedó frenada, robada, sin revisar, correo no disponible | Rutas de «Entrar con Google»; migración | RNF-CFG-01, RF-NEG-02 |
| **Lo vencido se limpia, y lo olvidado se vacía.** `identidad.limpiar_la_entrada` (con `-- contraer:`, porque borra cupos), para un trabajo diario del ERP, e `identidad.olvidar_la_entrada(cuenta)`, que va a llamar la ficha | Migración; los trabajos del ERP, cuando el paso 11 los cree | RF-NEG-02 |
| **La vigía.** Avisa al equipo cuando los correos del día pasan del aviso del cupo | La vigía del ERP, con la pieza de `aplicaciones/servidor/src/vigia.ts` | RF-NEG-02, RNF-CFG-01 |
| **Componentes del catálogo**, cada uno con su historia y su prueba: `CampoDeContrasena`, `CampoDeCodigo`, `Separador` y la espera del `Boton` | `paquetes/ui-recetas/`, `paquetes/ui-web/` | EX-10, EX-18 |
| **La web.** `/entrar` con sus pasos: entrar, código, recuperar o crear, contraseña nueva. En `/acceso`, abrir el negocio sin Google | `aplicaciones/web/src/entrada/`, `aplicaciones/web/` | RF-NEG-01, RF-NEG-02, EX-04, EX-10, EX-12, EX-18 |
| **Textos.** La pantalla, los errores y los correos. El aviso de privacidad suma lo de la contraseña y sube su versión | `paquetes/textos/catalogo/es-PE/` | RNF-USA-01, EX-04, RNF-PRI-03 |
| **Documentos.** La página de identidad (tablas, puertas y las decisiones 10 y 19), BD-05, BD-09, BD-14, BD-15, BD-16 y BD-18 | `arquitectura/modulos/identidad.md`, `arquitectura/bases/02-base-de-datos.md` | RF-NEG-02, RNF-PRI-03 |

Todo lo de la base, las rutas y el servidor es de `identidad`, y esta función no
cambia la tabla de módulos de 05. Nada baja al teléfono. Las cinco tablas de control
nuevas llevan los sellos de BD-09 que pone la base. Cuando quien actúa todavía no tiene
sesión (entrar, pedir un código, un correo sin cuenta), `creado_por` y
`actualizado_por` quedan vacíos; esa excepción se escribe en 02 en la solicitud 1
(T2 y T4), como la de `control.lectura_del_equipo`.

### Las claves

Son claves nuevas: ninguna reusa `identidad.intentos_del_segundo_paso` ni
`identidad.minutos_de_bloqueo`, que son del segundo paso.

| Clave | De fábrica | Dónde |
|---|---|---|
| `largo_minimo_de_la_contrasena` y `largo_maximo_de_la_contrasena` | 15 y 128 | `identidad.regla_de_entrada` |
| `cifras_del_codigo_al_correo`, `minutos_del_codigo_al_correo` e `intentos_del_codigo_al_correo` | 6, 10 y 5 | `identidad.regla_de_entrada` |
| `segundos_entre_codigos` y `minutos_para_pedir_otro` | 60 y 60 | `identidad.regla_de_entrada` |
| `dias_del_navegador_confirmado` y `dias_del_navegador_conocido` | 30 y 30 | `identidad.regla_de_entrada` |
| `dias_de_los_codigos` | 30 | `identidad.regla_de_entrada` |
| `correos_por_dia` y `aviso_del_cupo_de_correos` (por ciento) | 100 y 80 | `identidad.regla_de_entrada` |
| `contrasena_por_correo` y `contrasena_por_navegador` | 5 en 15 minutos, y 100 en un día | `identidad.tope_de_cupo` |
| `contrasena_por_direccion` y `elecciones_por_direccion` | 30 en 5 minutos, y 200 en un día, cada una | `identidad.tope_de_cupo` |
| `codigos_por_correo` y `codigos_por_direccion` | 5 por hora y 10 por día; 10 por hora y 30 por día | `identidad.tope_de_cupo` |

`identidad.regla_de_entrada` es un catálogo del ERP con la misma forma que
`identidad.regla`, que es del registro y desde aquí no se puede llenar. (Cambio del
22-dic-2026: antes iban ahí, y había una reserva de 30 correos para códigos, que ya no
hace falta: decisión 17.) Cuando la ficha resuelva cómo recibe el ERP las filas de
`identidad.regla`, los dos catálogos se juntan en uno.

Los días de los cupos de correo se cuentan por el día UTC, que es el del proveedor de
correo. Los demás límites, como los 3 segundos que se espera a Pwned Passwords, son
límites técnicos con nombre en `servidor/limites.ts`.

### Las rutas y las puertas

| Ruta | Recibe | Responde |
|---|---|---|
| `POST /api/auth/correo/entrar` | correo, contraseña | 200 y la sesión; 200 `{ falta: "codigo", minutos, esperaSegundos }`; 401 «no coinciden»; 429 frenada, con los minutos; 503 si falta un código y el correo no puede salir; el error de acceso de «Entrar con Google» si no tiene el sistema |
| `POST /api/auth/correo/confirmar` | correo, código, `op_id` | 200 y la sesión; 400 «ese código no vale», una sola frase para todo caso |
| `POST /api/auth/correo/pedir-codigo` | correo, para qué (otro para el navegador, o elegir la contraseña), `op_id` | 202 `{ minutos, esperaSegundos }` siempre; 429 con la espera, igual para cualquier correo; 503 si el correo no puede salir, igual para cualquier correo |
| `POST /api/auth/correo/contrasena` | correo, código, contraseña nueva, `op_id` | 200 y la sesión; 400 código; 422 corta, larga, frase de ejemplo o robada; 429 con la espera, igual para cualquier correo; 503 revisor caído |
| `POST /api/acceso/sin-google`, en el servidor del registro que diga la ficha | la huella del enlace, el nombre de la persona y lo mismo que `POST /api/acceso/{id}/negocio`: el nombre del negocio, el plan, la situación, `comoConocio`, la versión del aviso y `op_id` | 200 sin sesión, también si esa invitación ya abrió su negocio por aquí, aunque cambie el `op_id`; 404 si el enlace no vale (la misma respuesta que `ver`); 409 si ese correo ya tiene cuenta, con cómo seguir; 422 un nombre vacío o muy largo |

| Puerta | Qué hace |
|---|---|
| `identidad.empezar_entrada` | Revisa los frenos. Si dejan pasar, devuelve la huella cifrada, o nada si no hay cuenta o no tiene contraseña, y si este navegador ya es conocido por esa cuenta |
| `identidad.terminar_entrada` | Recibe con qué contraseña se comparó. Anota el fallo en sus cupos o, si acertó y esa sigue siendo la vigente, decide si hace falta un código: lo crea con esa credencial, reusa el pendiente y lo encola. Si no hace falta, renueva `conocido_hasta` |
| `identidad.pedir_codigo` | Anota los cupos para cualquier correo. Para elegir la contraseña, si la cuenta tiene el sistema, reemplaza el código anterior de ese navegador y lo encola. Para el navegador, solo reemplaza uno que nació al acertar la contraseña ahí (decisión 7); si no lo hay, no encola nada |
| `identidad.empezar_cambio` | Antes de calcular nada, suma el pedido a `elecciones_por_direccion` y dice si ese navegador pidió un código para ese correo. Mira la huella, no la tabla de códigos (decisión 9) |
| `identidad.confirmar_navegador` | Usa el código en una sola sentencia y confirma el navegador |
| `identidad.cambiar_contrasena_con_codigo` | Usa el código y guarda la contraseña. Cierra las sesiones de la cuenta en el sistema, con `identidad.cerrar_sesiones_de`; olvida sus navegadores, confirma este, cancela los demás códigos y encola el aviso |
| `identidad.abrir_negocio_sin_google`, en el registro | Con una invitación al sistema vigente y un correo sin cuenta, crea en una transacción la cuenta, con su nombre y el correo invitado, y su negocio, con la misma pieza de `usar_invitacion_al_sistema`. La invitación queda usada. Repetirla devuelve el mismo negocio. No abre sesión ni toca una cuenta que ya existe |
| `identidad.tomar_envios_de_la_entrada` y `identidad.anotar_envio_de_la_entrada` | Toman un envío pendiente con `for update skip locked`, con su parte cifrada, y anotan cómo terminó. Las usan el servidor del ERP, al responder, y los trabajos, al reintentar. Tienen la misma forma que `correos_por_enviar` y `anotar_envio` de «Dar acceso» |
| `identidad.puede_salir_un_codigo` | Dice si queda cupo y si Resend no viene fallando (decisión 12) |
| `identidad.correos_de_la_entrada` | Cuántos correos salieron en un día y cuántos no pudieron salir, por motivo, y cuál es el tope. La lee la vigía |
| `identidad.avisar_tienda_lista` | Encola «Su tienda está lista» para una dueña sin Google y sin contraseña. Un índice deja una sola fila por cuenta, también después de vaciarla. Llamarla otra vez no crea otra: si no había salido, la vuelve a poner por enviar. La llama la ficha al recibir el negocio (decisión 18) |
| `identidad.pedir_codigo_a_todos` | Después de restaurar la base: marca `pide_codigo` en todas las contraseñas vigentes y vence todos los navegadores. La usan solo los trabajos |
| `identidad.limpiar_la_entrada` | El trabajo diario: borra los cupos vencidos y vacía los códigos, los envíos y los navegadores viejos |
| `identidad.olvidar_la_entrada` | Con el candado de la cuenta, vacía su contraseña, sus navegadores, sus códigos y sus envíos. Se niega si la cuenta todavía tiene acceso a algún negocio. La llama la puerta de olvidar de la ficha |

### Las llaves del servidor

| Llave | Propia o compartida | Por qué |
|---|---|---|
| `GESTION_ENTRADA_SECRETO` | Propia | De ella salen, por HKDF, las llaves de las huellas de correos e IP, la del código y la que cifra el código en la bandeja |
| `CONTRASENAS_LLAVE` | Propia. Nunca se carga en el proyecto de Talento | Cifra la huella de cada contraseña. (Cambio del 22-dic-2026: antes decía «Compartida») |
| `GESTION_CORREO_LLAVE` y `GESTION_CORREO_REMITENTE` | Propias. Las de las invitaciones, que viven junto a Talento, se llaman `ACCESO_CORREO_*`, para que nadie las cruce: otro equipo de Resend, otro subdominio y otro cupo que las invitaciones y que la comunidad | Con una llave compartida, quien tome el servidor de Talento gastaría los correos del día o mandaría «su código» desde el remitente de verdad. La crea un administrador en el paso 11 y comprueba que el cupo sea aparte |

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
    (`identidad.regla_de_entrada`). Nada se corta: más de 128 se rechaza y se dice.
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
  - **Cómo:** al elegir una contraseña (crear o recuperar), el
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
    Dura lo que el navegador deja, 400 días, y «Salir» no la borra. La pone
    `GET /api/entrada`, que la pantalla pide al abrirse, si falta, y no cambia la que hay: si
    la pusiera cada ruta, dos primeros pedidos a la vez serían dos navegadores y dos
    correos. Un pedido que llega sin ella no hace nada y responde 400, igual para cualquier
    correo; la pantalla la pide y repite una vez.
  - **La base:** guarda su SHA-256 junto a cada cuenta que entró ahí. `confirmado_hasta`
    son 30 días desde el último código y no se alargan al entrar. `conocido_hasta` son 30
    días desde la última entrada buena, también la de un vendedor sin código
    (`dias_del_navegador_conocido`), y solo sirven al freno de la decisión 8.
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
- Se decidió: `identidad.rol_sin_codigo`, un catálogo del ERP, nombra los roles que
  entran sin código. De fábrica, todos menos el dueño. Se pide si la cuenta tiene, en
  algún negocio con el sistema vigente, un rol activo que no está en esa lista. El
  programa pregunta por el dato, nunca por el nombre del rol. Un rol nuevo nace
  pidiéndolo, porque no está en la lista, hasta que alguien decida otra cosa. Después de
  restaurar la base se le pide a todos (`pide_codigo`, «Riesgos»). Entrar con
  Google no pasa por aquí. (Cambio del 22-dic-2026: antes era una columna de
  `identidad.rol`, que es del registro y desde el ERP no se puede llenar.)
- Se descartó: un permiso, porque no es algo que el rol hace sino cómo entra; ponerlo
  en la tabla de tiempos de sesión de «Entrar con Google», que es otra regla; y una lista
  de los que sí lo piden, porque un rol nuevo olvidado entraría sin código.
- Se rompe si: una vendedora pasa a dueña con su sesión abierta. Sigue adentro, y el
  código se le pide en su próxima entrada desde un navegador sin confirmar.

**7. El código al correo.**
- Se decidió:
  - **Cómo se hace:** el servidor lo saca al azar y parejo, con las cifras de
    `identidad.regla_de_entrada` (6). La base guarda solo su HMAC con el correo y una llave del
    servidor: con la base en la mano no se prueba el millón.
  - **De qué es:** cada código es de una cuenta, un navegador y un para qué (confirmar el
    navegador o elegir la contraseña). Vale 10 minutos y una vez.
  - **El de confirmar el navegador nace solo al acertar la contraseña,** en ese mismo
    navegador (`terminar_entrada`). «Pedir otro» reemplaza uno nacido así, esté pendiente,
    vencido o agotado, si esa contraseña es la vigente y no pasó más de una hora desde que
    la acertó (`minutos_para_pedir_otro`). La hora no se renueva con cada pedido. Uno ya
    usado o cancelado no da otro. En los demás casos responde lo mismo de siempre y no
    sale nada: pasada la hora, la pantalla vuelve sola a la contraseña y lo dice. (Cambio
    del 22-dic-2026: el plan no lo decía. Quien leyera el buzón habría entrado sin
    contraseña, sin cerrar ninguna sesión y sin que saliera ningún aviso: más que el
    riesgo aceptado en la decisión 10.)
  - **Si se pide otro:** el anterior de ese navegador queda reemplazado; el de otro
    navegador, no, porque así un extraño le anularía el suyo a la dueña. Si ya hay uno
    pendiente (la dueña recargó la página), no sale otro. La espera y el «ya se envió» se
    cuentan por la huella del correo con el navegador, tenga cuenta o no: dos pedidos
    seguidos responden igual para cualquier correo. (Cambio del 22-dic-2026: el plan no
    decía ninguna de las dos cosas.)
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
  - Antes del trabajo caro (`identidad.empezar_cambio`), el pedido cuenta en un cupo por
    dirección de internet, y ese navegador tiene que haber pedido un código para ese correo.
    Se mira por la huella en `control.cupo_usado`, tenga cuenta o no: mirarlo en la tabla de
    códigos delataría cuáles sí. La huella dura lo que dura el código, 10 minutos, y no solo
    la espera de 60 segundos. (Cambio del 22-dic-2026: sin esto, cualquiera
    hacía trabajar al servidor sin límite.)
  - Después se revisa la contraseña: largo, frases y robadas. Si no sirve, el código no
    se toca.
  - Por último, en una transacción con el candado de la cuenta
    (`identidad.trabar_gente_y_sesiones_de`): se usa el código y se guarda la contraseña; se
    cierran todas las sesiones de la cuenta en el sistema; se olvidan sus navegadores y se
    confirma este; se cancelan sus otros códigos y se encola el aviso.
  - Lo que tenga abierto en Talento lo cierra la ficha por su camino de vuelta, unos
    minutos después. (Cambio del 22-dic-2026: antes se cerraba en la misma transacción,
    con una sola base.)
  - Al final nace la sesión. Repetir con el mismo `op_id` devuelve lo mismo y crea la
    sesión perdida, pero solo desde ese navegador, mientras el código seguiría vigente y si
    esa contraseña es todavía la vigente. (Cambio del 22-dic-2026: el plan no ponía límite, y
    un código ya usado habría abierto otra sesión días después.)
  - Una entrada comprobada con la contraseña vieja que termina después no deja sesión ni
    código. La credencial comparada viaja con todo lo que nace de ella: `terminar_entrada`
    la rechaza si ya no es la vigente, el código la guarda, y la sesión también
    (`credencial_id`). El disparador es la última barrera, y por eso la sesión dice
    siempre cómo entró (`entro_con`). El disparador toma él mismo el candado de la cuenta
    antes de mirar: los disparadores corren por orden alfabético, y no puede contar con
    que el de «Entrar con Google» ya lo tomó. (Cambio del 22-dic-2026: antes comparaba una
    fecha. Una comparación que empezó antes del cambio y terminó después habría pasado.)
- Se descartó: no entrar al terminar, como sugiere OWASP, porque lo decidió la
  especificación; y no cerrar nunca las de Talento, porque la contraseña no lo abre pero
  una sesión robada ahí seguiría viva.
- Se rompe si: la dueña tenía un borrador sin guardar en la computadora del local. La
  sesión se cierra y el borrador queda cifrado ahí, como al vencer (decisión 6 de
  «Entrar con Google»).

**10. Una cuenta de Google puede tener contraseña: identidad reconoce también por el
correo probado.**
- Se decidió:
  - **El cambio:** `identidad.md` dice hoy «No une cuentas por correo», porque un correo
    puede cambiar de dueño. Desde esta función, quien prueba que recibe el correo de una
    cuenta, con un código que sale del ERP, puede ponerle una contraseña y entrar, desde
    cualquier navegador. El enlace de la invitación no sirve de prueba (decisión 18).
    Sigue siendo una sola cuenta, con dos formas de entrar.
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
  El texto es «No pudimos enviar códigos en este momento. Si usa Google, entre por ahí. Si
  no, inténtelo en unos minutos». Siguen entrando el navegador confirmado, el vendedor y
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
    al viaje a Google. Nunca va en la dirección de la página: quien llega desde `/acceso`,
    que puede vivir en otra dirección, lo escribe otra vez. La contraseña y el código
    viven solo en la memoria.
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
  - Un trabajo diario de identidad borra los cupos cuya ventana y espera ya pasaron, y el
    código que esperan también. Son huellas, como dice BD-18.
  - El mismo trabajo vacía y deja `eliminado` los códigos y los envíos de más de 30 días
    (`dias_de_los_codigos`).
  - El mismo trabajo vacía y deja `eliminado` los navegadores cuyas dos fechas vencieron:
    cada ventana privada suma una fila, y su huella es de una persona.
  - `identidad.olvidar_la_entrada` vacía la contraseña, los navegadores, los códigos y los
    envíos de la persona en el ERP. La llama la ficha al olvidarla. `identidad.olvidar_cuenta`
    no cambia: vive en las dos bases y en la pública no hay nada de esto que vaciar. La ficha le
    quita el acceso y llama a esta puerta en la misma transacción, y la puerta se niega si
    la cuenta todavía lo tiene. Toma el candado de la cuenta, y las demás miran el acceso
    después de tomarlo: así un código pedido en ese instante no deja un dato de alguien ya
    olvidado, y nadie vacía la contraseña de quien sigue trabajando. (Cambio del
    22-dic-2026.)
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
  crece. Se vigila como los demás trabajos. Corre en los trabajos del ERP, que crea el
  paso 11: el servidor de trabajos de Talento no tiene, ni debe tener, una conexión a
  esta base.

**15. Talento no tiene contraseña, y la base lo hace cumplir.** (Cambio del 23-dic-2026,
R47 de Talento: antes decía «Talento no cambia». Desde esa ronda, a Talento se entra
también con un código al correo, sin contraseña. Lo que las dos entradas comparten,
`paquetes/correo`, los componentes y `control.sesion.entro_con`, lo escribe la que llegue
primero: `../../talento/rondas/r47-entrar-con-el-correo/plan.md`.)
- Se decidió: el complemento se monta solo si la aplicación pasa `contrasena`, y Talento
  no la pasa. Además, las puertas de la entrada exigen la llave del portero del sistema.
- Con dos bases (22-dic-2026) la regla se cumple además sola: en la base de Talento no
  existen ni las tablas ni las puertas de la contraseña, y su servidor no tiene ninguna
  llave del ERP.
- Se rompe si: alguien la pasa en Talento. No encuentra la puerta en su base, y una
  prueba lo comprueba.

**16. El código sale al responder, y la bandeja es el respaldo** (DR, 12-dic-2026; el
22-dic-2026 cambia de quién es la bandeja).
- Se decidió: la puerta deja el código, cifrado, en la bandeja del ERP
  (`control.envio_de_la_entrada`), en la misma transacción. El servidor responde y, justo
  después, intenta enviarlo (en el motor, con `EdgeRuntime.waitUntil`; en las pruebas, con
  su versión falsa). Si Resend falla, el envío queda en la bandeja y la vuelta de los
  trabajos del ERP lo reintenta mientras el código vale; la llave de idempotencia impide
  que salga dos veces. La parte cifrada se vacía al enviarse o al vencer el código. El
  asunto del correo nunca lleva el código. (Cambio del 22-dic-2026: antes usaba la bandeja
  de «Dar acceso», que vive en el registro.)
- Son dos bandejas y un solo programa que envía, en `modulos/identidad/servidor/`: toma,
  envía con `paquetes/correo` y anota, con las puertas de la base que le toque. Lo escribe
  quien llegue primero, T20 o la T24 de «Dar acceso».
- La del ERP no recibe los avisos de Resend (un rebote, una queja), desde el 22-dic-2026:
  nadie los miraría, y la pantalla ya ofrece otro código tras la espera.
- Se descartó, el 22-dic-2026: seguir con la bandeja del registro, porque con Talento caído
  ninguna dueña entraría desde un equipo nuevo, que es justo lo que dos bases evitan.
- Se descartó: solo la bandeja, porque la vuelta de los trabajos tarda hasta 5 minutos y
  el código vale 10; y enviar antes de responder, porque lo que tarda Resend delataría
  que la cuenta existe.
- Se rompe si: el motor corta el trabajo después de responder. Entonces sale en la
  vuelta siguiente, y la pantalla ofrece otro tras la espera. Lo prueba T23 en la imagen
  del motor.

**17. Los códigos tienen su propio cupo de correos** (cambia el 22-dic-2026 la decisión
de DR del 12-dic-2026).
- Se decidió: el ERP tiene su propio equipo de Resend, con un cupo solo para códigos y
  avisos de la contraseña. El cupo del día (`correos_por_dia`, 100 en el plan gratis) y el
  aviso (`aviso_del_cupo_de_correos`, 80 %) son filas de `identidad.regla_de_entrada`, y
  el día se cuenta en UTC, como el del proveedor. Encolar toma un candado de ese día y
  cuenta lo que sale ese día, enviado o por enviar: con un solo lugar libre, dos dueñas a
  la vez no encolan las dos. Lo que se reintenta otro día cambia de día y toma un lugar
  ahí. Al llegar al cupo no sale otro, y pedir un código responde lo de la decisión 12. El
  aviso de contraseña cambiada sale solo hasta el 80 %. Después toma un lugar del día
  siguiente, y no ocupa uno de hoy: lo que queda es de los códigos y de «Su tienda está
  lista», que es lo único que le dice a una dueña nueva que ya puede entrar. Si para ese
  correo ya no hay lugar, toma uno del día siguiente, y si no pudo salir se intenta otra
  vez cada día, hasta que la limpieza lo vacía. Nunca se niega: frenaría a la ficha. Al
  pasar el 80 %, la vigía del ERP avisa al equipo (T34).
- Se descartó: la reserva de 30 correos para códigos, que cuidaba a las dueñas de una tanda
  de invitaciones, porque ya no comparten cupo. Con ella se va lo que decía la pestaña del
  equipo en Talento: esa base no ve los códigos, y una invitación ya no espera por ellos.
  También repartir un solo cupo entre las dos bases: quien tenga la llave que vive junto a
  Talento gastaría los correos del día, y ninguna dueña entraría desde un equipo nuevo.
- Se rompe si: los códigos solos llenan el día. Entonces se paga el plan de Resend que
  sigue, y el cupo cambia con una fila.

**18. Sin Google, primero nace el negocio y después se elige la contraseña** (cambia el
22-dic-2026 la decisión de DR del 12-dic-2026; el nombre lo sigue escribiendo la dueña).
- Se decidió:
  - **Los mismos pasos, y otra forma de probar quién es.** En `/acceso`, debajo de «Crear mi
    acceso con Google», la dueña toca «No uso Google», escribe «¿Cómo se llama?» y sigue los
    pasos de todas: el nombre del negocio, cómo conoció Coddvisor y su plan. Al terminar, el
    pedido lleva el enlace en vez de la sesión. En el servidor, las dos rutas llaman a la
    misma función, así que el negocio nace con el mismo plan, la misma situación y su origen
    anotado (`llegada.anotar_nacimiento`). Mientras «Su plan» no exista, vale la regla de la
    decisión 7 de «Dar acceso».
  - **Nacen a la vez la cuenta y el negocio,** en una transacción del registro, con
    `identidad.abrir_negocio_sin_google`. No existe nunca una cuenta sin Google, sin
    contraseña y sin negocio.
  - **Repetir no la deja afuera.** Si la red se corta y vuelve a enviar, recibe el mismo
    negocio, aunque cambie el `op_id`. Y el enlace de toda invitación usada, con Google o sin
    él, ya no dice que pida otra: dice que ese negocio ya se abrió, y lleva a la entrada.
    `ver` ya responde «usada»; cambia el texto.
  - **El ERP le avisa cuando puede seguir.** Al recibir la primera ficha de una dueña sin
    Google y sin contraseña, encola «Su tienda está lista» (`identidad.avisar_tienda_lista`).
    Si no pudo salir, lo dice la vigía. El correo lleva la
    dirección de `/entrar`, sin ningún pase. Ahí es el camino de siempre: un código y la
    contraseña nueva (decisión 9). Así `/acceso` no le pregunta nada al ERP, y sirve también
    a quien cerró la página.
  - **El enlace no abre ninguna sesión, no pone una contraseña y no actúa sobre una cuenta
    que ya existe.** Si ese correo ya tiene cuenta, la pantalla dice «Siga en la entrada con
    su cuenta de siempre. Si no puede entrar o no ve su invitación, escríbanos». No dice de
    qué es esa cuenta. Quien tenga el enlace reenviado igual entiende que existe una.
  - **La cuenta nace con el correo dado por verificado,** porque la base lo exige y el
    enlace llegó a ese buzón. Lo que dice la columna cambia a la vista: hoy es «si el
    proveedor dice que está verificado». Nadie lo usa como prueba: para entrar o para poner
    una contraseña hace falta el código, y «sumar Google a una cuenta» también lo va a pedir.
  - **Antes de crear, se le avisa** a quien sí usa Google y toca «No uso Google» porque está
    caído: desde entonces entra con contraseña, y su Google no le va a servir hasta que
    exista «sumar Google a una cuenta».
  - Los candados van en el mismo orden que nacer, cancelar y vencer en «Dar acceso»: el de
    la invitación y después el de la cuenta.
- Se descartó:
  - Elegir la contraseña en la misma pantalla, como decía este plan. El enlace lo firma el
    registro: quien tome el servidor de Talento fabrica uno bueno al correo de una dueña y
    le pone una contraseña a su cuenta. Además, la contraseña pasaría por ese servidor.
  - Que `/acceso` espere en pantalla hasta que la tienda esté lista: no sirve a quien la
    cierra, y le abre a una página sin sesión una pregunta sobre el ERP.
  - Nacer la cuenta primero y el negocio después, porque la página cerrada en el medio deja
    una cuenta con la que no se puede hacer nada. Y usar como nombre lo que va antes de la
    @, que pone «rosa.mery92» en la lista de su gente.
- Se rompe si: la ficha tarda. La dueña ya tiene negocio y todavía no puede elegir su
  contraseña: `/acceso` le dice que espere el correo, y la alarma de la ficha avisa al
  equipo. O si alguien reenvía el correo de la invitación: esa persona abre el negocio, pero
  no entra, porque «Su tienda está lista» y el código llegan al buzón de la dueña.

**19. La contraseña vive solo en la base del ERP** (22-dic-2026; la respuesta fue «Solo en
el sistema»).
- Se decidió: la contraseña, los navegadores, los códigos, los frenos, los números y la
  bandeja viven en `coddvisor-gestion`. Ni la contraseña ni la llave que la cifra viajan en
  la ficha ni existen en el proyecto de Talento.
- Se descartó: el original en el registro con una copia en el ERP, porque quien tome el
  servidor de Talento, que recibe a desconocidos, se llevaría las huellas con la llave que
  las cifra, y con Talento caído nadie crearía ni recuperaría una. Y una tercera base solo
  para las cuentas: es otra base que cuidar, y si se cae nadie entra con contraseña, salvo
  que el ERP guarde una copia. La propuesta dice cuándo se vuelve a mirar («Cuándo se
  separan las cuentas»).
- Se rompe si: Talento necesita contraseña. Se decide otra vez dónde vive; no se copia a la
  otra base mientras tanto. También si la ficha deja que un correo cambiado en el registro
  llegue solo: por ahí se entra aunque la contraseña esté bien guardada. Por eso está entre
  lo que este plan le pide a la ficha.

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
| RF-NEG-02 | Con el cupo del día lleno no se encola otro código. Pasado el 80 %, un aviso espera al día siguiente y un código sale. Con un solo lugar libre, dos dueñas a la vez encolan uno | B, S, C |
| RF-NEG-02 | Sin haber acertado la contraseña en ese navegador, pedir un código para confirmarlo no envía nada y ninguno abre la sesión. Pedir dos seguidos responde igual con cuenta y sin ella. El pedido de otro navegador no anula el suyo. Con el código vencido o agotado se puede pedir otro durante una hora; con uno ya usado, no | B, S |
| RF-NEG-02 | Repetir el `op_id` crea la sesión perdida en el mismo navegador y mientras el código seguiría vigente; después, no | B, S |
| RF-NEG-02 | Quitarle el acceso y olvidarla mientras pide un código o cambia su contraseña no deja ningún dato suyo. Con acceso vigente, olvidar se niega | B, C |
| RF-NEG-02 | Después de restaurar y de `pedir_codigo_a_todos`, un vendedor con su contraseña de antes pide un código la primera vez en cada navegador, y no en cada entrada. Con una contraseña nueva, ya no | B |
| RF-NEG-02 | Elegir una contraseña sin haber pedido un código desde ese navegador no consulta las robadas ni calcula nada, y responde igual con cuenta y sin ella. Pasado el cupo de la dirección, espera | S |
| RF-NEG-02 | Recuperar cierra todas las sesiones de la cuenta en el sistema en la misma transacción, los demás navegadores vuelven a pedir código, este no, y sale un solo aviso aunque se repita el `op_id` | B, S |
| RF-NEG-02 | Con la contraseña robada o el revisor apagado, el código no se gasta ni suma un intento, no se guarda nada, se dice y no se pierde lo escrito | S, W |
| RF-NEG-02 | Con el correo apagado o el cupo de códigos lleno, la misma respuesta para cualquier correo, con Google a la mano. El navegador confirmado y el vendedor siguen entrando | S, W |
| RF-NEG-02 | Correo con cuenta, sin ella y solo con Google: la misma respuesta al entrar, al pedir código y al confirmar. En 30 intentos de cada uno, las medianas no se separan más del margen | S |
| RF-NEG-02 | Tras 5 contraseñas que no coinciden, un correo con cuenta y uno sin ella esperan lo mismo | B, S |
| RF-NEG-02 | Una dirección de internet que prueba muchos correos espera tras 30 fallos en 5 minutos o 200 en un día. Pasados 10 códigos por hora desde una dirección, no se encola otro | B, S |
| RF-NEG-02 | 15 letras con espacios valen y 14 no. La ñ y las tildes escritas de dos formas dan la misma. 129 no se acepta ni se corta. La frase de ejemplo, con mayúsculas o un punto, no vale, también si cambia en el catálogo; el correo tampoco | S |
| RF-NEG-02 | La base guarda solo la huella cifrada con su versión, y copiada a otra cuenta no abre. La contraseña no es parámetro de ninguna consulta ni sale en ningún registro | B, S |
| RF-NEG-02 | La sesión con contraseña nace como la de Google: del sistema, con su `vence_en`, sin renovarse, y negada a quien no tiene el sistema | S |
| RF-NEG-02 | Dos confirmaciones del mismo código a la vez dan una sola sesión. Diez fallos a la vez cuentan diez y frenan desde el quinto. Dos pedidos de código a la vez mandan un correo. La contraseña vieja mientras se recupera no deja sesión viva, también si la comparación empezó antes del cambio y terminó después, y también si pasa por un código. Un código enviado al responder y en la vuelta de los trabajos sale una vez | C |
| RF-NEG-02 | Una huella en la imagen del motor cabe en su CPU, y cuatro a la vez en su memoria | M |
| RNF-SEG-03 | Una contraseña de la lista de robadas se rechaza. Solo salen cinco letras de la huella SHA-1, con relleno | S |
| RNF-SEG-03 | Un código vencido no abre la sesión | B, S |
| RF-NEG-01 | Google no responde: la pantalla lo dice, ofrece la contraseña, y el correo escrito sigue ahí | W |
| RF-NEG-01 | Abrir el negocio sin Google: con una invitación vigente nacen en una transacción la cuenta, con el nombre que escribió, y su negocio, sin contraseña ni sesión, con el plan, la situación y el origen que eligió. Vencida o cancelada no crea nada. Repetida, con otro `op_id` o en otro celular, da el mismo negocio y dice cómo seguir. Si el correo ya tiene cuenta, no nace nada ni cambia nada de ella | B, S, W |
| RF-NEG-01 | Dos aperturas a la vez desde la misma invitación dejan una cuenta y un negocio. Abrir mientras se cancela o vence deja una sola situación | C |
| RF-NEG-01 | Cuando su tienda está lista, a esa dueña le llega un solo correo que se lo dice, aunque la ficha llegue dos veces. Pide un código en la entrada, elige su contraseña y entra a su negocio | S, W |
| RF-NEG-01 | En la base pública no existen las tablas de la contraseña, y sin `CONTRASENAS_LLAVE` el servidor de Talento arranca igual | B, S |
| RF-NEG-01 | En Talento, las rutas de la contraseña responden 404 y las puertas no existen en su base. Sus pruebas pasan sin tocarlas | B, S |
| RF-NEG-01 | Quien tiene contraseña y toca Google con ese correo lee por dónde entrar | S, W |
| RNF-CFG-01 | Al pasar el aviso del cupo del día, la vigía del ERP falla y dice cuántos correos salieron, nunca a quién | S |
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

- **Dos a la vez.** Confirmar, fallar, pedir y recuperar se cruzan. Los frena un candado
  por cuenta y por huella, y la confirmación en una sola sentencia. Abrir el negocio sin
  Google toma el candado de la invitación, como nacer y cancelar. Lo prueban las carreras.
- **El servidor de Talento tomado.** No encuentra ninguna contraseña ni su llave. Lo que sí
  alcanza es el registro: puede cambiar el correo de una dueña, agregarle otra cuenta de
  Google, sumar a cualquier integrante (que ni siquiera necesita código si no es dueño),
  hacerlo antes de que salga la primera ficha, pedir que se olvide a alguien o fabricar una
  invitación. Las confirmaciones de la ficha (sus puntos 9 y 10) lo reducen, no lo eliminan;
  solo separar las cuentas lo resuelve. Con la invitación solo nace un negocio nuevo y vacío.
- **Los primeros negocios, si entran antes que la ficha.** La propuesta deja abierto llevar
  sus datos al ERP a mano («El primer corte web y sus pilotos»). Con ese camino, las
  confirmaciones de arriba no existen: hay que decirlo el día que se elija.
- **Entre el negocio y la contraseña.** La dueña sin Google puede quedar un rato con su
  negocio abierto y sin poder entrar. `/acceso` le dice que espere el correo, y la entrada
  repite, igual para cualquier correo, que quien acaba de abrir su negocio lo espere. Si
  nunca crea su contraseña, su cuenta queda sin usar: qué se hace con ella es de la ficha.
- **Un extraño que gasta sus códigos.** Quien sepa el correo de una dueña puede pedir los 10
  del día desde una sola dirección de internet. Ella sigue entrando desde sus navegadores
  confirmados y con Google, pero quien no usa Google no entra desde un equipo nuevo hasta el
  día siguiente. Ya estaba así con los topes de RF-NEG-02, y pesa más ahora que la primera
  entrada depende de un código. No se cambian esos números aquí: se mira en el conteo de
  «quedó frenada» y, si pasa, se cuentan aparte los pedidos de cada navegador.
- **Restaurar el ERP a una hora anterior.** Vuelven las contraseñas de esa hora, también una
  que se cambió porque la robaron, con sus navegadores confirmados. Cerrar las sesiones no
  alcanza. Por eso `identidad.pedir_codigo_a_todos` vence todos los navegadores y marca cada
  contraseña: hasta que la persona la cambie, pide un código en cada navegador que no lo
  haya confirmado, tenga el rol que tenga (T7). Correrla es parte de cómo se restaura (el
  punto 6 de la ficha y el paso 13). Ese día los 100 correos pueden no alcanzar: antes se
  paga el plan de Resend que sigue y se sube `correos_por_dia`.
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
- **El cupo del día de correos.** Si se gasta, no sale ningún código hasta que empieza el
  día de Resend: el día UTC, a las 7 de la noche en Lima. Siguen entrando los navegadores
  confirmados, los vendedores y Google. Lo achican el código pendiente que se reusa, el
  minuto de espera, los topes por correo y por dirección, que a un correo sin cuenta no se
  envía nada, y que nada más usa ese cupo. Aun así se puede gastar a propósito: quien
  conozca los correos de unas dueñas y use 4 direcciones de internet pide 4 × 30 = 120
  códigos en un día, más que los 100 gratis. Si pasa, la vigía avisa al 80 %, el conteo de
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

- Talento: sigue sin contraseña, con sus rutas, su cookie y sus pruebas. (Cambio del
  23-dic-2026, R47: antes decía «entra solo con Google».)
- Entrar con Google en el sistema, salvo el texto de `account_not_linked`.
- Un Google con otro identificador sigue sin unirse a la cuenta.
- El segundo paso de lo grave: invitar sigue pidiendo la app de códigos. El código al
  correo nunca anota `segundo_paso_dado`.
- Los tiempos de la sesión de RF-NEG-13.
- El portero, la membresía y los roles. Qué rol entra sin código va en su propio catálogo.
- La tabla de módulos de 05.
- app.coddvisor.com: nada se publica con esta función.

## En qué solicitudes va

| Solicitud | Qué trae | Espera a |
|---|---|---|
| 1. La base y el servidor | Las tablas, los catálogos, las puertas, los topes, la bandeja y su cupo, la contraseña, las robadas, el complemento, la medida en el motor, la limpieza, la vigía y los documentos (T1 a T9, T11 a T17, T19, T21 a T25 y T34). Los correos quedan en la bandeja: los envía la 2 | Nadie: este plan en `main` y la solicitud 1 de «Entrar con Google», que ya está |
| 2. Los correos y la web | Los correos de verdad, los componentes, los textos, el aviso de privacidad y los pasos de `/entrar` (T20, T26 a T31, T33 y T35 a T37) | La 1; `paquetes/correo`, de «Dar acceso»; y `/entrar` y el aviso de privacidad, las T24 y T26 de «Entrar con Google». T26 a T28 no esperan a nadie |
| 3. Abrir el negocio sin Google | La puerta y la ruta del registro, y lo que suma `/acceso` (T10, T18 y T32) | La 1 y la 2, la ficha (pasos 9 y 12), y las solicitudes 1a, 2b y 3 de «Dar acceso». T10 sola espera únicamente a sus T13 y T14 |

(Cambio del 22-dic-2026: eran dos. Se partieron para que lo que espera a otros no frene a
la primera, que se puede unir entera. Mientras la 3 no esté, quien no usa Google no puede
abrir su negocio, y quien entró con Google ya puede crear su contraseña.)

**Antes del primer correo a una persona de verdad,** en el paso 11: el aviso de privacidad
publicado nombra a Resend y lo que recibe, y está hecho el trámite del banco de datos por el
envío fuera del país, el mismo que pide «Dar acceso» (su decisión 13).

## Lo que esto le cambia a otras funciones

- **«Entrar con Google»:** `control.sesion` suma `entro_con` y `credencial_id`; su entrada
  dice «google»; y, en el ERP, un segundo disparador que la revisa; el suyo no cambia;
  `GET /api/entrada` suma los números de la contraseña; `control.entrada_por_dia` suma
  resultados; `/entrar` lleva el formulario bajo la línea «o»; en el sistema,
  `account_not_linked` cambia de texto; y «Salir» no borra la cookie del navegador.
- **«Dar acceso por invitación»:** `/acceso` suma «No uso Google», con su puerta, que usa
  por dentro la misma pieza de `usar_invitacion_al_sistema`, y lo que lee quien abre un
  enlace que ya abrió su negocio así. No le toca la bandeja, el cupo ni la pestaña del
  equipo. Sus llaves del correo pasan a llamarse `ACCESO_CORREO_*`. La lista de RNF-PRI-03
  dice que Resend recibe también los códigos y los avisos.
- **«De dónde llega cada negocio» y «Medios de cobro»:** la pregunta y «Su plan» van también
  en el camino sin Google, porque las dos rutas usan la misma función. Su T17 y su T19, y la
  T17 de «Medios de cobro», lo prueban si T18 y T32 ya están; si no, lo prueban T18 y T32.
- **Talento:** una dueña que abrió su negocio sin Google no entra a Talento con su
  Google (`account_not_linked`) hasta que exista «sumar Google a una cuenta». (Cambio del
  23-dic-2026: esa pieza la trae R47 de Talento, `identidad.sumar_google`. También entra con un
  código al correo.)
- **`empleo`:** no cambia. Olvidar a la persona en el ERP es de la ficha, que llama a
  `identidad.olvidar_la_entrada`.
- **La ficha** (pasos 9 y 12 de `../../propuestas/bases-por-producto.md`): ni la contraseña
  ni el navegador reconocido viajan. Lo que este plan le pide está en «En qué base vive».
- **El paso 11 de esa propuesta:** suma el equipo de Resend del ERP y las llaves de esta
  función, en la bóveda y solo en el proyecto del ERP. Los trabajos, que reintentan un
  código, reciben `GESTION_ENTRADA_SECRETO`, `GESTION_CORREO_LLAVE` y
  `GESTION_CORREO_REMITENTE`; nunca `CONTRASENAS_LLAVE`.
- **«La web se publica sola»:** la función `gestion` recibe esas tres y
  `CONTRASENAS_LLAVE`, y debe pasar la IP del Worker, porque los topes la usan.
- **Los trabajos del ERP** (paso 11): corren la limpieza de cada día,
  `limpiar_la_entrada`, y el reintento de los códigos. Los de Talento (R9) no cambian.
- **Ajustes, cuando exista:** cambiar la contraseña y ver los navegadores usan
  `control.contrasena` y `control.navegador_reconocido`.
- **Las bases:** BD-05 (borrar los cupos vencidos), BD-09 (sellos vacíos sin sesión),
  BD-14 (un rol de puertas que borra, cerrado a una función y una tabla), BD-15 (la regla
  6: lo que aquí es del ERP dentro de `control` e `identidad`, y `control.sesion` y
  `control.entrada_por_dia` en lo común), BD-16 (las cinco tablas de control) y BD-18 (un
  trabajo borra las huellas), en la solicitud 1 del código, cada una con su revisión y su
  prueba.

## Skills y revisores

- **La base:** skill `base-de-datos`, subagentes `revisor-de-base` y
  `revisor-concurrencia`.
- **Las rutas:** `ruta-de-api`.
- **Los números como datos:** `personalizacion`.
- **Los datos de la persona y la lista de RNF-PRI-03:** `revisor-privacidad`.
- **Los pasos:** `revisor-estados-imposibles`.
- **Los componentes y la pantalla:** `sistema-de-diseno`, `design-taste-frontend`,
  `pantalla` y `textos`; subagente `revisor-de-pantallas`.
- **`/revision-adversaria` en las tres solicitudes:** la 1 toca contraseñas,
  sesiones y la unión por correo; la 2, lo que queda en una computadora compartida; la 3,
  lo que puede hacer un enlace sin sesión.
- `pnpm verificar` en la raíz y `npm run verificar` en `sistema/`.
