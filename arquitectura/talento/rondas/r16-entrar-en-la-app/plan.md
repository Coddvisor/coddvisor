# R16 Entrar en la app del teléfono: el plan

Autor: DR
Fecha: 2026-12-15
Aprobó: DR, 2026-12-23

(Cambio del 20-dic-2026, papel al día; aprobado con el del 23-dic-2026.) Se
quita una cosa que el código ya hizo: el arreglo del pase suelto (abajo,
«Antes de esta ronda», punto 2). Y se reduce otra: la decisión F, el negocio
en «Su cuenta». La solicitud #538 hizo que, en la web, quien tiene un solo
negocio entre directo, y quien tiene dos o más lo trata R24
(`../r24-elegir-negocio/`). A R16 le queda lo de la app: que la sesión de la
app reciba el mismo negocio por la misma ruta y que su pantalla lo muestre
(decisión F, caso 15 y tarea T16, con ese alcance menor).

(Cambio del 23-dic-2026: se quita la pausa.) La ronda estuvo en pausa desde el
15-dic-2026, y este cambio la retoma. El porqué de la pausa y el de retomarla
están en «Aclaraciones» de `especificacion.md`. Al retomarla se revisó este
plan contra el código de ese día, y lo que cambió está en «Lo que cambió al
retomarla», al final. Cada cambio lleva esa fecha donde ocurre. DR lo aprobó
ese día y decidió además que la app entre también con el correo y un código:
eso se escribió después de su aprobación, y es la decisión M y la parte S3.

El plan sale de la especificación aprobada (`especificacion.md`) y de la
revisión del subagente `arquitecto` sobre el código del 15-dic-2026. El
23-dic-2026 lo revisaron otra vez `arquitecto` y `revisor-de-base`, cada uno
contra el código de ese día. Las decisiones A, B, D y F las eligió DR el
15-dic-2026; las demás las decide el plan, y quien aprueba puede cambiarlas.

## Antes de esta ronda

(Cambio del 23-dic-2026: antes, R16 no empezaba hasta que estuvieran unidos
todos los cimientos de la app.) Qué espera a qué:

1. **Los cimientos de la app** (HAB-07).
   - **«La app arranca»** (`../../../funciones/2026-12-11-la-app-arranca/`)
     está en `main`, salvo dos tareas, sus T31 y T41: las tres corridas de los
     flujos en el simulador de iPhone de una Mac. Están en la solicitud 664,
     en revisión. Desde el 23-dic-2026 el iPhone se prueba así, en una Mac del
     equipo, y ya no en GitHub (su decisión 8). Las necesitan T6, T22, T31 y
     T36, que se comprueban en ese simulador, y T5 parte del programa de los
     flujos que deje la 664.
   - **«Tema y componentes de la app»**
     (`../../../funciones/2026-12-11-tema-y-componentes-de-la-app/`) está
     aprobada, y su primera parte se lanzó el 23-dic-2026: al 29-dic-2026, 11
     de sus tareas están en `main`. `paquetes/ui-movil` nace en su parte S3.
     Antes, en su S1, llegan el tema del teléfono de Talento, sus letras y las
     recetas partidas.
     (Cambio del 29-dic-2026.) Ese plan se une ahora por entregas, y la primera
     trae lo que esta ronda le pide: las recetas partidas, `Tema`, `Titulo`,
     `Parrafo`, `Boton` y `CampoDeTexto` en `ui-movil`, la prueba de la misma
     lista y la lista de lo que una app no importa. Donde esta ronda dice que
     espera «la parte S3», basta esa primera entrega. Lo demás (el menú, los
     estados, la tabla) espera al ERP, que está en pausa, y ninguna tarea de
     R16 lo nombra.
   - **A «Tema y componentes» no lo espera** lo que no dibuja nada en el
     teléfono: S0 y S1 y, de S2, los paquetes `google-movil` y
     `cliente-movil`, el esqueleto de la app y la entrada de sus textos (T20 a
     T26). De S3, tampoco lo que va en el servidor y en el cliente (T32 y
     T33).
   - **Lo esperan** las pantallas y sus piezas (T27 a T31 y T34 a T36), y con
     ellas S4. Cada tarea dice qué pieza de «Tema y componentes» espera.
2. ~~Un arreglo de la entrada web~~ **Hecho** (quitado el 20-dic-2026). Hoy
   `crearAutenticacion` (`modulos/identidad/servidor/autenticacion.ts`) pone
   `disableIdTokenSignIn: true`: la web de Talento y la del sistema rechazan
   todo pase de Google suelto, y las dos pruebas que entraban así entran con el
   código (`google.codigoPara`). Lo comprueba
   `aplicaciones/servidor/pruebas/pase-suelto.test.ts`. R16 ya no lo pide.
3. **R47, «Entrar con el correo y un código»**
   (`../r47-entrar-con-el-correo/`), para la parte S3. Está aprobada, con 2 de
   45 tareas hechas: el envío de correos, que nace apagado. S3 no tiene base,
   correo, números ni textos propios: usa los de R47, y cada tarea dice de
   cuáles de las suyas depende.
   - Las pantallas de R47 (su solicitud 4, de donde salen los componentes y
     los textos que usan T34 y T35) empiezan con R25 en `main`, «Cada pantalla
     al abrirla», que tiene 0 de 4 tareas hechas, y después de su solicitud 3.
   - Lo que no es de las sesiones: contratar el envío de correos y preparar
     su dominio lo hace un administrador, fuera de las tareas de R47 (su
     especificación, «Fuera de alcance»). Encenderlo es su solicitud 5: el
     aviso de privacidad lo nombra (su T42) y las llaves entran al flujo (su
     T43), con toda la web de R47 ya hecha (su T41). Hasta entonces, la app
     muestra solo el botón de Google, y la entrada con el correo se prueba con
     el correo falso.

## Lo que se construye

R16 va en cuatro solicitudes: S0, el taller; S1, el servidor y la base; S2, la
app; y S3, los documentos.

(Cambio del 23-dic-2026.) Son partes, en orden, y una parte puede ir en una
solicitud o en varias: donde una tarea dice «en la solicitud S0», vale la
solicitud que traiga esa tarea. Se suma una parte, S3, la entrada con el
correo y un código, y los documentos y la prueba con personas pasan a ser S4.
Lo que no puede viajar junto lo fija el candado
(`../../../funciones/LEEME.md`): una solicitud con código de `aplicaciones/`,
`paquetes/` o `modulos/` no cambia `.github/workflows/`. S0 no toca esas
carpetas, y por eso sus flujos viajan con `herramientas/`. Las filas que
cambiaron ese día lo dicen al final de su celda, y el detalle está en «Lo que
cambió al retomarla».

| Solicitud | Qué se toca | Qué hace | Cubre |
|---|---|---|---|
| S0 | `.github/workflows/cimientos.yml`, `app-iphone.yml`, `herramientas/correr-flujos.ts` y `.mjs`, `herramientas/flujos-en-el-aparato.mjs`, `herramientas/app-en-github.test.ts` y `turbo.json` | Los trabajos de Android y de iPhone recorren una lista de apps, cada una con su compilación, su `revisar-tienda`, su huella y sus resultados, en vez de solo `aplicaciones/movil`. En `turbo.json` entra a la huella lo que lea esa lista; las tareas de Turbo de la app de Talento llegan con su esqueleto (23-dic-2026: decía `herramientas/requisitos.ts`, que revisa la computadora y no sabe de apps; la app fija está en `flujos-en-el-aparato.mjs`) | RF-TAL-28 |
| S0 | `biome.json` y `.dependency-cruiser.cjs` | Las reglas de lo propio del teléfono valen para `aplicaciones/talento-movil`, y dejan a `paquetes/google-movil` y `paquetes/cliente-movil` usar Expo | RF-TAL-28, EX-17 |
| S0 | `herramientas/requerimientos.ts` (`PIDEN_SU_REQUERIMIENTO`) | Las pruebas de `aplicaciones/talento-movil/` y de sus paquetes nombran un RF-TAL (principio 1), con su caso de control | RF-TAL-28 |
| S1 | Migración nueva en `paquetes/base/migraciones-comun/`: `control.sesion.medio` | La columna (`web` o `app`, de fábrica `web`), su comentario y sus permisos: el rol de las cuentas la escribe al crear y nunca la cambia. Llega a las dos bases, porque el servidor del sistema usa el mismo adaptador sobre la base del ERP. Con ella cambia `modulos/identidad/base/esquema.ts`, que su prueba compara con la base columna por columna (23-dic-2026: decía `paquetes/base/migraciones/`, cerrada desde el 20-dic-2026) | RF-TAL-28 |
| S1 | La misma migración: `identidad.revisar_sesion_del_sistema` | Con la misma firma: una sesión no cambia de medio, y en la app `vence_en` no pasa de hoy más los días de la regla. Lee esa regla solo para una sesión de la app, porque su fila vive solo en la base de Talento. Va en la común salvo que «Dar acceso por invitación» ya la haya anotado entre las funciones que cada base tiene a su manera (`DE_CADA_BASE`): entonces va en la de Talento, con su línea en `DERIVA_PERMITIDA` (23-dic-2026) | RF-TAL-28 |
| S1 | Otra migración, en `paquetes/base/migraciones-talento-comunidad/`, con fecha posterior: `identidad.regla` | La fila `identidad.dias_de_sesion_de_la_app`, con 90 (23-dic-2026: iba en la misma migración; una común no llena una tabla de las cuentas, regla 6 de BD-15) | RF-TAL-28 |
| S1 | Esa migración de `migraciones-talento-comunidad/`: `identidad.olvidar_cuenta`, con `paquetes/base/deriva.ts` y su prueba | Cierra siempre las sesiones de la app, también las de quien es o fue integrante de un negocio, antes de su salida temprana. Su cuerpo llena tablas de las cuentas, así que se reemplaza solo en la base de Talento y suma su línea a la lista de lo que puede decir distinto en las dos bases, `DERIVA_PERMITIDA` (23-dic-2026) | RF-TAL-28, RF-TAL-16 |
| S1 | Por decidir («Lo que todavía no se sabe», punto 6): `control.entrada_por_dia` e `identidad.contar_entrada` | Suman el medio y los resultados `sin_alta`, `cuenta_ya_existe`, `pase_invalido` y `actualizar`, sin persona (23-dic-2026: con dos bases no puede ir como estaba) | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/autenticacion.ts` | La entrada de una aplicación tiene dos formas: la web, con su cookie `__Host-`, y la app. La de la app: ruta `/api/app/auth`, el plugin `bearer` con firma, la duración de la regla, renovada a lo más una vez al día, solo con pase de Google, y sin `Set-Cookie`. Con S3 deja de ser «solo con pase»: suma el código de R47 (23-dic-2026) | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/verificar-pase.ts` (nuevo) | Reemplaza la revisión del pase de Better Auth: emisor Google y firma RS256, con las llaves guardadas según su `Cache-Control`; `aud` del cliente web o del de iOS; `azp` de la app de Talento y no de la del ERP; `exp`, `iat` de menos de 1 hora, y el nonce gastado una sola vez | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/adaptador.ts` | Filtra y sella por `medio`, como hoy por sistema; `medio` entra en lo que solo pone la base. El adaptador es el mismo para Talento y para el sistema, cada uno sobre su base (23-dic-2026) | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/rutas-de-la-app.ts` (nuevo) | `POST /api/app/entrada`: entrega el nonce, que vence a los 10 minutos, sin escribir en la base, como pide R32. Cómo se gasta una sola vez, cuándo deja de guardarse lo gastado y dónde va su freno están por decidir («Lo que todavía no se sabe», punto 5) (23-dic-2026: antes se guardaba al darlo, resumido en `control.verificacion`, con el freno por dirección) | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/rutas.ts` y `unico-negocio.ts` | `rutasDeIdentidad` recibe, según el pedido, quién lee la sesión, quién anota en ella el negocio y quién olvida lo leído: hoy los tres salen de la instancia de la web, que no ve la sesión de la app. La sesión de la app entra al único negocio vigente de la cuenta como la de la web (decisión F). Cambio del 20-dic-2026: en la web ya lo hace #538 al leer `GET /api/cuenta`; aquí solo se comprueba y se ajusta para la sesión de la app (23-dic-2026: decía «recibe quién lee la sesión» y «la creación de la sesión»; el negocio se anota al leer la cuenta, no al crear la sesión) | RF-TAL-28 |
| S1 | `modulos/identidad/contratos/app.ts` (nuevo) | `EntradaDeLaApp` v1 (`{nonce, venceEn}`) y las claves de error de la app. Llegan como problema (`application/problem+json`, con su `clave`): el Worker de Talento reemplaza todo error 500 o mayor que llegue de otra forma. La app entiende también las tres claves que el Worker responde por su cuenta: demasiados pedidos, sin servicio y datos que no valen (23-dic-2026: decía «que llegan en JSON») | RF-TAL-28, EX-04 |
| S1 | `aplicaciones/servidor/src/talento.ts`, `app.ts` y `entorno.ts` | La entrada de la app de Talento; dos instancias de Better Auth, y quién lee la sesión según el pedido (con `Authorization`, la app; con cookie, la web; con los dos, 400), en los cuatro montajes que hoy la leen: la pestaña, identidad, los negocios y empleo; la puerta de versión, que responde 426 antes de leer la sesión; la revisión del origen no se pide a un pedido de la app sin cookie; los clientes de Google de Android y de iOS. La puerta de versión y el 400 van antes de la comprobación de la pestaña, que desde R24 puede leer la sesión. Las rutas nuevas se anotan como libres para la pestaña y como públicas en la prueba de las puertas. Cómo llegan esos dos clientes al servidor publicado está por decidir («Lo que todavía no se sabe», punto 7) (23-dic-2026) | RF-TAL-28 |
| S1 | `aplicaciones/servidor/src/version-minima-de-las-apps.json` | La versión mínima por app y plataforma (decisión E) | RF-TAL-28 |
| S1 | El servidor de prueba | `/__prueba/pase`: el Google falso (`modulos/identidad/pruebas/google-falso.ts`) firma un pase con el nonce que recibe | RF-TAL-28 |
| S2 | `paquetes/google-movil` (nuevo) | Módulo de Expo: en Android, Credential Manager (`GetSignInWithGoogleOption` con `setServerClientId` y `setNonce`); en iPhone, GoogleSignIn 9 o más nuevo, con nonce propio. Devuelve el pase o un error de una lista cerrada (`cancelo`, `sin_cuenta`, `sin_servicios`, `sin_red`, `fallo`), y trae su versión falsa para las pruebas | RF-TAL-28 |
| S2 | `paquetes/cliente-movil` (nuevo) | El token en el almacén protegido (`expo-secure-store`, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`); los pedidos con `Authorization`, el encabezado de la app y su versión, y sin cookies; sin red; el 401 que borra la sesión y vuelve a la entrada, y el 426 que abre la capa de actualizar. Los dos encabezados llevan nombres que no usen ya el Worker de Talento ni la pestaña (23-dic-2026) | RF-TAL-28, EX-04 |
| S2 | `aplicaciones/talento-movil` (nuevo), con `herramientas/revisar-tienda.ts`, `.gitignore`, `turbo.json`, `aplicaciones/LEEME.md` y `paquetes/LEEME.md` | Expo, identificador `com.coddvisor.talento`, «Talento» bajo el ícono. Rutas: la entrada, su cuenta y la capa de actualizar. La variante de pruebas con el Google falso. jest-expo, los flujos de Maestro, `revisar-tienda` y su `CLAUDE.md`. `revisar-tienda` prohíbe hoy los textos de Talento a toda app: lo prohibido pasa a decirse por app (23-dic-2026: se suman los archivos que nacieron con la app del ERP) | RF-TAL-28, EX-10, EX-17, EX-18, EX-20 |
| S2 | `paquetes/ui-movil` y su par en `paquetes/ui-web` | Lo que «Tema y componentes» no traiga: el botón de Google con su logo oficial, el marco de la entrada, el aviso de error, la tarjeta y la lista de datos. Espera a la primera entrega de «Tema y componentes», donde nace `ui-movil`; los cinco pares de la web ya existen (23-dic-2026) | EX-17, EX-18 |
| S2 | `paquetes/textos` | La entrada `talento-movil`, la quinta del paquete, y las claves `talento.app.*` en su propio archivo del catálogo, como las del CV. Una entrada junta archivos enteros: con `talento.json`, la app cargaría todo el catálogo de la web (23-dic-2026: decía `catalogo/es-PE/talento.json`) | EX-04 |
| S3 | `modulos/identidad/servidor/` y `aplicaciones/servidor/src/` | La entrada de la app sirve también el código de R47: pedir, comprobar, decir el nombre y `GET /api/entrada`, en la instancia de la app, con la sesión de medio `app` y sin `Set-Cookie`. El Google que llega después vale igual para el pase de la app. Qué ata el código al teléfono que lo pidió está por decidir («Lo que todavía no se sabe», punto 9) (23-dic-2026: nueva) | RF-TAL-28, RF-TAL-55 |
| S3 | `paquetes/cliente-movil` | Pide el código, lo comprueba y dice el nombre, y entiende las respuestas de R47: cuántos intentos quedan, cuánto esperar, vencido y el envío apagado. Con `GET /api/entrada` sabe si ofrecer el correo (23-dic-2026: nueva) | RF-TAL-28, RF-TAL-55, EX-04 |
| S3 | `paquetes/ui-movil` | Los pares de `CampoDeCodigo`, `Separador` y la espera del `Boton`, que la web suma en R47 (23-dic-2026: nueva) | EX-10, EX-17, EX-18 |
| S3 | `aplicaciones/talento-movil` y `paquetes/textos` | Los tres pasos, en la pantalla de entrada: el correo, debajo del botón de Google; el código; y el nombre, la primera vez. Con los textos de R47. Dónde viven para que la web y la app usen los mismos está por decidir (punto 10) (23-dic-2026: nueva) | RF-TAL-28, RF-TAL-55, EX-04, EX-10, EX-18 |
| S4 | `arquitectura/modulos/identidad.md`, `empleo.md`, `arquitectura/talento/CLAUDE.md`, los principios 1 y 7 de `RF-TAL.md` y `propuestas/talento.md` | Lo que hace el código: la entrada de la app, las rutas por cookie o encabezado, la app entre lo que es de Talento y los paquetes que comparte, el principio 1 con la carpeta de la app, y que EX-20 en la app aún se mide a mano (23-dic-2026: era S3) | RF-TAL-28 |

La tabla de dependencias de `05-modulos.md` no cambia: `identidad` sigue
usando solo `nucleo` y `configuracion`. La app importa los `contratos` de
`identidad` y de `empleo`, nunca su `base` ni su `servidor`.

## Decisiones

**A. Dónde vive la app.**
- Se decidió: un proyecto propio, `aplicaciones/talento-movil`, con
  identificador `com.coddvisor.talento`, sobre `ui-movil`, `tokens` y
  `textos`. Lo común del teléfono que no es de pantalla va en
  `paquetes/cliente-movil`, como `paquetes/cliente-web`.
- Se descartó: una segunda variante de `aplicaciones/movil`. Lo nativo del ERP
  (la base del teléfono, la cámara, Bluetooth) y sus permisos se colarían en
  Talento, y `revisar-tienda` tendría que revisar las dos en los dos sentidos.
- Se rompe si: el identificador cambia después de publicar. Ata el cliente de
  Android de Google a sus huellas de firma, y una app publicada no lo cambia.

**B. Cómo se entra con Google.**
- Se decidió: la hoja de Google del teléfono, con un módulo propio
  (`paquetes/google-movil`), y el servidor revisa el pase con un nonce que da
  él, que se gasta una vez y vence a los 10 minutos.
- (Cambio del 23-dic-2026.) Dar el nonce no escribe en la base. R32 decidió
  que empezar a entrar no guarda nada, y dejó escrito que la entrada de la app
  lo sigue (`../r32-la-entrada-no-llena-la-base/especificacion.md`, «Fuera de
  alcance»). En la web, el único uso lo aseguran el navegador y el código de
  Google. En la app no hay cookie ni código: un pase de Google sirve hasta que
  vence, así que el único uso lo sigue asegurando el servidor, al gastar el
  nonce. Cómo, sin una fila por intento, es el punto 5 de «Lo que todavía no
  se sabe».
- Se descartó: el navegador del teléfono con el flujo de la web, más lento en
  gama baja y con enlaces verificados en `talento.coddvisor.com`; la librería
  gratis de React Native, que usa lo viejo de Google en Android; la de pago,
  que es una compra; y el plugin de Expo de Better Auth tal como viene, que
  pone la cookie de la sesión en la dirección de regreso, donde otra app con
  el mismo esquema la puede leer.
- Se rompe si: Google deja de copiar el nonce en el pase, o el pase del iPhone
  trae otro `aud`. Lo comprueba la primera tarea, en los dos sistemas.

**C. Cómo viaja la sesión.**
- Se decidió: un token firmado en `Authorization: Bearer`, con el plugin
  `bearer` de Better Auth solo en la instancia de la app. El teléfono lo guarda
  en el almacén protegido, solo para ese aparato, para que no pase a otro al
  restaurar una copia. Ninguna respuesta de la app trae `Set-Cookie`, y la app
  pide sin cookies, porque la red de React Native las guarda sola.
- Se descartó: la cookie guardada por el cliente de Expo de Better Auth, que
  mezcla la forma del navegador; y un token propio, que duplica la sesión.
- Se rompe si: Better Auth emite la cookie por otro camino. Una prueba revisa
  todas las respuestas de `/api/app/*`.

**D. Web o app, en la base.**
- Se decidió: la columna `control.sesion.medio`, que la base sella al crear y
  no deja cambiar. Todo lo que ya cuida las sesiones (vencimiento, Olvidarme,
  permisos por columna) sirve igual.
- Se descartó: un sistema nuevo `talento_app` en `control.sistema_del_equipo`,
  que aparecería en los roles del equipo, en pedir acceso y en el panel; y una
  tabla aparte, que duplica disparadores, índices, permisos y `olvidar_cuenta`.
- Se rompe si: alguien crea sesiones por fuera del adaptador. La base lo
  rechaza: el medio es de fábrica `web` y una sesión de la app solo nace por la
  entrada de la app.

**E. Dónde vive la versión mínima.**
- Se decidió: `aplicaciones/servidor/src/version-minima-de-las-apps.json`, por
  app y plataforma, con una prueba de que solo sube frente a `main`, como el
  techo de RF-TAL-27. Va en la misma solicitud que el cambio del servidor que
  la obliga a subir. (Cambio del 23-dic-2026: el techo de RF-TAL-27 es un
  número fijo y no se compara con `main`. La prueba que sí lee `main` es la de
  los sellos, `paquetes/base/pruebas/sellos-por-base.test.ts`, que lleva el
  valor de `main` en el entorno para que Turbo no reuse su memoria. La de la
  versión mínima vive en `herramientas/`, que corre sin esa memoria. Se
  descartó ponerla en el servidor: tendría que llevar el valor de `main` como
  la de los sellos, y eso toca `cimientos.yml`, que no viaja con código.)
- Se descartó: una tabla con vigencia, que pide una migración por cada
  versión; y una fila en `identidad.regla`, que no es de identidad.
- Se rompe si: alguien sube la versión mínima sin una app nueva aprobada en
  las tiendas. Toda la app quedaría pidiendo actualizar. La prueba exige que
  la versión mínima no pase de la última publicada, anotada en el mismo
  archivo.

**F. El negocio en «Su cuenta».**
- Se decidió: la sesión entra al negocio activo si la cuenta tiene uno solo
  vigente, en la web y en la app. Con dos o más, no se elige ninguno hasta la
  ronda del negocio. (Cambio del 20-dic-2026, que se aprueba junto con el del
  23-dic-2026: la web ya lo hace, #538, cuando se lee `GET /api/cuenta`, y
  quien tiene dos o más lo trata R24. A R16 le queda que la sesión de la app,
  leída por su `Authorization`, reciba lo mismo por esa ruta, y que la pantalla
  lo muestre.)
- (Cambio del 23-dic-2026.) R24 ya dejó en el servidor la lista de los
  negocios y la ruta para elegir, y `GET /api/cuenta` dice además si falta
  elegir. Sus pantallas todavía no están. R24 dejó escrito que la app, al
  retomarse, «elige el negocio igual que aquí». DR respondió ese día que
  todavía no: vale lo de arriba, y la lista llega con la primera ronda de la
  app que traiga algo del negocio.
- Se descartó: una pantalla para elegir el negocio en R16, y no mostrarlo, que
  cambia la especificación aprobada.
- Se rompe si: el negocio deja de estar vigente mientras la sesión vive. Ya lo
  cuida la lectura de hoy: `GET /api/negocio` responde 404 y la pantalla no lo
  muestra.

**G. El nonce, obligatorio.** Se decidió revisar también `azp`, para que un
pase de la app del ERP, del mismo proyecto de Google, no abra Talento. Se
descartó el nonce optativo de Better Auth y la revisión del `aud` sola.

**H. Salir sin red.** Se decidió: borra la sesión del teléfono enseguida,
guarda el token «por cerrar» en el almacén protegido y pide el cierre al
volver la red. Se descartó no dejar salir sin red. Se rompe si se desinstala la
app antes de volver la red: la sesión queda viva en el servidor sin nadie que
tenga su token, y vence a los 90 días.

**I. El iPhone guarda el almacén protegido al desinstalar.** Se decidió una
marca de primera vez fuera del almacén. Si falta, la app cierra en el servidor
la sesión que encuentre y la borra.

**J. Una sesión por teléfono, sin columna de aparato.** Al entrar, la app
cierra su sesión anterior si la tiene. La columna del aparato llega con las
notificaciones.

**K. Las pruebas no entran con un Google de verdad.** La variante de pruebas
usa el Google falso por `/__prueba/pase`, y `revisar-tienda` frena una versión
para las tiendas que lo traiga. El Google de verdad se prueba a mano en un
Android y en un iPhone, y en la prueba con cinco personas.

**L. Lo que se mide.** Conteos sin persona: entró, Google falló, sin alta,
cuenta ya existe y tuvo que actualizar. «Sin red» no llega al servidor, y no
se cuenta. (Cambio del 23-dic-2026: hoy cuenta solo la entrada del sistema, y
Talento no cuenta nada. Cómo cuenta la app, con dos bases, es el punto 6 de
«Lo que todavía no se sabe».)

**M. La app entra también con el correo y un código.** (Decisión de DR del
23-dic-2026, escrita después de su aprobación.)
- Se decidió: las dos formas de entrar desde la primera versión, con todo lo
  de R47 (`../r47-entrar-con-el-correo/`): su tabla de códigos, su correo, sus
  números, sus reglas y sus textos. Aquí va solo el lado de la app: que su
  entrada sirva las mismas rutas, que el cliente del teléfono las pida y que
  la pantalla tenga los tres pasos. La app no tiene otra forma propia de hacer
  lo mismo.
- Se descartó: que quien creó su cuenta con un código entrara desde la web
  hasta que la app tuviera esa entrada en su propia ronda, que era lo que la
  sesión recomendaba; y un código propio de la app, con otra tabla y otros
  números.
- Se rompe si: R47 cambia sus rutas, sus respuestas o sus textos sin mirar a
  la app, porque los dos lados usan lo mismo. Y si el envío de correos no se
  contrata y se enciende: lo hace un administrador («Antes de esta ronda»,
  punto 3), y hasta entonces la app muestra solo el botón de Google.

## Pruebas

S es Vitest en `aplicaciones/servidor/pruebas/`; B, la base, en
`paquetes/base/pruebas/`; J, jest-expo en la app; M, Maestro, en Android en
GitHub y en el simulador de iPhone a pedido. Toda prueba nombra RF-TAL-28,
también las que cubren un EX (principio 1). (Cambio del 23-dic-2026: el
simulador de iPhone ya no corre en GitHub. Desde ese día los flujos se corren
en una Mac del equipo, con el mismo programa que en Android, y el resultado va
en «Cómo se comprobó» de la solicitud, como dice la decisión 8 de «La app
arranca». El flujo de GitHub queda con un botón, que una sesión no puede
tocar: donde una tarea decía «lanzado a mano», vale la corrida en una Mac. Las
pruebas de S3 nombran también RF-TAL-55.)

| # | Caso de RF-TAL-28 | Prueba | Dónde |
|---|---|---|---|
| 1 | Sin cuenta: nace solo la cuenta | Un pase falso con su nonce: nacen la cuenta y su proveedor, con el `sub`; no nace ningún negocio; la sesión es de medio `app` | S |
| 2 | La cuenta de la web es la misma en la app | Entra por la web con el código y después por la app: la misma cuenta, con dos sesiones de medios distintos | S |
| 3 | Mismo correo con otro identificador | La respuesta trae `cuenta_ya_existe` y no nace nada; la pantalla dice su texto | S, J |
| 4 | Sin alta, o correo sin verificar | No nace la cuenta, con `sin_alta`; la pantalla lo dice | S, J |
| 5 | Pase usado, vencido o de otra app | Nonce repetido o de más de 10 minutos, `exp` pasado, `iat` de más de 1 hora, otro `aud`, `azp` del ERP, sin nonce: ninguno abre sesión. Que la web y el sistema rechazan todo pase suelto ya lo prueba `pase-suelto.test.ts`, con RF-TAL-01, y tiene que seguir pasando (23-dic-2026: decía que lo probaba esta ronda) | S |
| 6 | La sesión de la app no abre la web ni el ERP, y al revés | El token de la app como bearer y como cookie en la web de Talento y en el sistema; la cookie de la web como bearer en la app: todos responden 401. Desde el 20-dic-2026 el sistema corre sobre otra base, donde la sesión de la app no existe: para que la prueba vea el filtro por medio y no solo una sesión que falta, va en la prueba del módulo o con los dos servidores sobre la misma base (23-dic-2026) | S |
| 7 | La sesión, solo en el almacén protegido | El módulo de la sesión escribe solo ahí, con `WHEN_UNLOCKED_THIS_DEVICE_ONLY`; ninguna respuesta de `/api/app/*` trae `Set-Cookie` | J, S |
| 8 | Dos teléfonos, sale en uno | Dos sesiones de la app; se cierra una; `GET /api/cuenta` con la otra responde 200 | S |
| 9 | Olvidarme desde la web | `olvidar_cuenta` cierra las sesiones de la app, también la de un integrante; el pedido siguiente responde 401, la app borra su token y vuelve a la entrada | B, S, J, M |
| 10 | 90 días | Una sesión sin uso en 90 días no abre; una usada ayer sí; la base corta un `vence_en` de más | B, S |
| 11 | App vieja | 426 antes de leer la sesión; la capa abre la tienda y lo escrito en la pantalla de prueba sigue ahí | S, J, M |
| 12 | Salir | Después, 401, y el almacén ya no tiene la sesión; sin red, queda «por cerrar» y se cierra al volver la red | S, J |
| 13 | Google no responde o no hay red | Sin las llaves con que Google firma sus pases, 503 con `google_no_responde`, como problema, para que el Worker de Talento no la reemplace (23-dic-2026); si falla el módulo o falta la red, la pantalla lo dice y el mismo botón reintenta | S, J, M |
| 14 | Ningún token de Google, sesión resumida | `token_resumido` es el resumen SHA-256; el registro no trae el `sub` ni el pase | S |
| 15 | El negocio en «Su cuenta» | Una dueña con un solo negocio entra en la app: `GET /api/cuenta` con su sesión de la app trae el negocio y «Su cuenta» lo muestra; con dos negocios, ninguno (lo trata R24). En la web ya lo prueban las pruebas de #538 (cambio del 20-dic-2026). Con dos negocios no muestra ninguno: DR respondió el 23-dic-2026 que la app todavía no deja elegir | S, M |
| 16 | Entra con su correo y un código (23-dic-2026) | El código acertado abre una sesión de medio `app` que entró con un código; quien no tenía cuenta dice su nombre y nace solo su cuenta; es la misma cuenta que en la web | S, J, M |
| 17 | El código es del teléfono que lo pidió (23-dic-2026) | Un código pedido en un teléfono no abre en otro; al volver a la app, la pantalla sigue en el paso del código, con el correo puesto | S, J |
| 18 | Nació con un código y llega con Google (23-dic-2026) | Si Google asegura ese correo, entra a la misma cuenta; si no, no entra ni se une, y la pantalla le ofrece el código | S, J |
| 19 | El envío de correos, apagado (23-dic-2026) | `GET /api/entrada` dice que no se puede entrar con el correo, y la app muestra solo el botón de Google | S, J |

Las reglas de experiencia: EX-10, la entrada tiene un solo botón (J), y desde
S3, un solo botón principal en cada paso, junto al de Google, como en la web
(23-dic-2026); EX-17, solo componentes del catálogo, que frena la regla de
Biome; EX-18, claro y oscuro con la letra al máximo (J y capturas de M); EX-04,
cada clave de error dice qué hacer, revisada con la skill `textos`; EX-20
todavía no se comprueba solo: se mide a mano en el aparato de referencia, y el
principio 7 lo dice.

Los flujos de Maestro: entra y ve su cuenta; cierra la app, la abre y sigue
dentro; Salir la deja en la entrada; Google caído; app vieja. Con S3, uno más:
entra con su correo y un código.

## Riesgos

- **Muchas personas.** Cada pedido lee la sesión una vez y la renueva a lo más
  una vez al día. Las sesiones vencidas de la app se acumulan, como las de la
  web: hoy nadie las limpia. (Cambio del 23-dic-2026: decía que pasaban a
  `eliminado`, junto con los nonces vencidos, «con la retención que ya está en
  la lista para abrir Talento». Esa retención ya no existe: R32 la retiró, y
  pide que quien guarde en `control.verificacion` diga cuándo deja de guardar
  lo suyo. Eso, y qué pasa con las sesiones vencidas, que hoy no tiene dueño,
  es parte del punto 5 de «Lo que todavía no se sabe».) Las llaves con que
  Google firma sus pases se guardan según su `Cache-Control`, en vez de
  pedirlas en cada entrada como hoy.
- **Dos a la vez.** Dos entradas de la misma persona nueva ya se ordenan por
  correo en el adaptador. El nonce se gasta con un solo `update` que lo marca:
  dos pedidos con el mismo nonce no abren dos sesiones. (Cambio del
  23-dic-2026: el «solo `update`» suponía una fila guardada al dar el nonce,
  que R32 ya no deja. Lo que no cambia es el resultado: dos pedidos con el
  mismo nonce no abren dos sesiones. El cómo es el punto 5 de «Lo que todavía
  no se sabe».)
- **Sin red o con Google caído.** La app no saca a nadie por falta de red:
  muestra «sin internet». Salir u Olvidarme hechos en otro lado se notan al
  volver la red, con el 401. Si Google no responde, nadie nuevo entra y nadie
  que ya está dentro sale.
- **Una persona sin ayuda.** Un solo botón, la hoja de Google que ya conoce, y
  cada error dice qué hacer. Se prueba con cinco personas que buscan trabajo.
  (Cambio del 23-dic-2026: con S3 son dos formas de entrar, como en la web, y
  la del correo tiene tres pasos.)
- **Teléfonos sin Google Play.** No instalan desde Google Play: R16 no los
  alcanza.
- **La renovación de fondo.** Si las notificaciones llegan a renovar la sesión
  sin que la persona abra la app, su perfil nunca vencería por falta de uso
  (RF-TAL-20). Solo un pedido con la app abierta renueva.

## Lo que todavía no se sabe

La primera tarea es un ensayo de una tarde que lo responde:

1. Si el pase del iPhone trae como `aud` el cliente de iOS o el de la web.
2. Si el módulo de Credential Manager y el de GoogleSignIn compilan con Expo
   58 y React Native 0.88. (Comprobado el 23-dic-2026: sigue siendo la línea
   de `main`. La decisión 13 de «La app arranca» la fija y dice cómo sube.)
3. Si la puerta de Supabase deja pasar `Authorization` intacto, y si el
   repartidor que atiende `/api` de Talento reenvía `Authorization` y el
   encabezado de la app. (Cambio del 23-dic-2026: lo del repartidor ya se lee
   en su código. Reenvía todos los encabezados del pedido salvo los cuatro de
   su contrato y `host`, y la función se publica sin pedir el pase de
   Supabase. Falta verlo en la publicación real.)
4. (Nuevo, 23-dic-2026.) Si un pedido de la web llega a la función sin
   `Authorization`. «Con los dos, 400» lo supone: si la puerta de Supabase lo
   agregara, toda la web respondería 400.

Además, un administrador crea los clientes de Android y de iOS en el proyecto
de Google. No cuesta, pero es su cuenta.

(Cambio del 23-dic-2026.) Al retomar la ronda quedaron seis puntos del cómo
sin decidir: los cuatro primeros, de la revisión; los dos últimos, de la
entrada con el correo y un código. Ninguno frena el plan: solo esperan las
tareas que se nombran. Se deciden con `/especificar` en modo cambio, junto con
lo que responda T1.

5. **El nonce, sin guardar nada al empezar (R32).** Falta decidir cómo se
   gasta una sola vez sin una fila por intento. Lo que se sabe:
   `control.verificacion` no tiene índice único por `identificador`;
   `consumeOne`, del adaptador, cambia una fila que ya existe; y lo que hoy
   ordena dos pedidos a la vez es el candado por clave del adaptador. R47 trae
   otro antecedente: guarda cada código pedido en su propia tabla, con topes
   por correo y por conexión y un trabajo diario que limpia. Falta decir
   también cuándo deja de guardarse lo gastado, qué pasa con las sesiones
   vencidas de la app, que hoy nadie limpia, y dónde va el freno de empezar a
   entrar. Identidad no tiene ninguno. El de memoria es de `empleo`, y R47
   planea pasar su clave a `paquetes/nucleo`. R32 puso el suyo en el Worker de
   Talento (`sistema/aplicaciones/repartidor/`), con su parte S2 todavía sin
   hacer y contando solo la entrada de la web. Esperan T12 y, en T15, el caso
   5.
6. **La cuenta del día de la app, con dos bases.** `identidad.contar_entrada`
   llena `control.entrada_por_dia`, una tabla de las cuentas: hoy la regla 6
   de BD-15 solo deja reemplazarla en la base de Talento. La llama solo la
   entrada del sistema, que corre sobre la base del ERP. Si la tabla cambia de
   forma en las dos bases y la función en una sola, el sistema deja de contar,
   y este plan dice que su entrada no cambia. «Correo y contraseña»
   (`../../../funciones/2026-12-12-correo-y-contrasena/plan.md`, aprobado y
   sin empezar) cambia las opciones: pasa `control.sesion` y
   `control.entrada_por_dia` de «las cuentas» a «lo común» en la regla 6, y
   desde entonces una función que solo cuenta entradas cabe en una común,
   igual en las dos bases. Además ensancha esos mismos resultados. Espera T9;
   ninguna otra tarea espera a T9.
7. **Los clientes de Google de Android y de iOS, en el servidor publicado.**
   Son dos valores de configuración, distintos de las llaves con que Google
   firma sus pases. Desde el 17-dic-2026, unir a `main` un cambio del servidor
   o de un módulo publica sola la función real. El servidor no arranca si le
   falta un valor de su esquema, y la lista de los que recibe está fija en el
   flujo de publicar (`.github/workflows/desplegar-talento-real.yml`), en su
   prueba y en la guía del administrador. Ese flujo no viaja con código.
   Recomendado: que los dos sean optativos al arrancar y que, sin ellos, la
   entrada de la app responda que no está disponible. El flujo y su prueba los
   suman después, en una solicitud sin código, y un administrador los carga en
   el entorno `talento`. La guía vive en `aplicaciones/` y va con el código.
   Espera T15.
8. **Los flujos de Maestro de Talento en GitHub.** Piden un servidor con
   `/__prueba/pase`, y hoy ningún trabajo de la app arranca uno: el único con
   el Google falso es el de las pruebas de la web, que arranca Playwright.
   Piden también capturas en claro y en oscuro: los trabajos suben solo los
   resultados. La T39 de «Tema y componentes» trae cómo pedir una corrida en
   oscuro y con la letra al máximo; la corrida de Talento la suma T31
   (cambio del 29-dic-2026). Y el flujo del correo y el código tiene que poder leer el
   código que salió por el correo falso. Esperan T31 y T36. Lo que pida
   cambiar los trabajos va en una solicitud sin código.
9. **Qué ata el código al teléfono que lo pidió.** En la web es una cookie
   cifrada que la página no puede leer (R47, decisión 2 y su T16): por ella un
   extraño no gasta los intentos de otra persona ni le anula el código. La app
   pide sin cookies (decisión C). Falta decidir qué la reemplaza y dónde se
   guarda en el teléfono, de modo que R47 y la app sigan usando la misma tabla
   y las mismas reglas. Esperan T32 y T33.
10. **Dónde viven los textos de los tres pasos,** para que la web y la app
    lean los mismos. Los escribe R47 (su T32), y una entrada de
    `paquetes/textos` junta archivos enteros: si quedan en `talento.json`, la
    app cargaría todo el catálogo de la web. Espera T35.

## Qué no cambia

- La entrada web de Talento, su cookie y su duración. (El pase suelto ya se
  apagó; vea «Antes de esta ronda».)
- La entrada del sistema y RF-NEG-13.
- `aplicaciones/movil`, la app del ERP, y su tarea T29.
- Las puertas de `empleo`, la tabla de dependencias de `05-modulos.md` y
  `sistema/`. (Cambio del 23-dic-2026: `sistema/` sí cambia si el freno de
  empezar a entrar de la app va en el Worker de Talento, como el de R32. Es
  parte del punto 5 de «Lo que todavía no se sabe».)
- Ninguna publicación en las tiendas.

(Cambio del 23-dic-2026.) Lo que sí pasa al unir, y el 15-dic-2026 no pasaba:
desde el 17-dic-2026, unir a `main` un cambio del servidor, de un módulo o de
un paquete publica solo en talento.coddvisor.com. La entrada de la app queda
respondiendo en el servidor real desde que se une S1, antes de que exista la
app: tiene que quedar cerrada mientras no tenga sus clientes de Google (punto
7 de «Lo que todavía no se sabe»). Los paquetes que son solo del teléfono
también disparan esa publicación, aunque la web no los use. Y las migraciones
de T7 y T8 llegan a la base real de Talento al unirse.

(Cambio del 23-dic-2026, con la parte S3.) De R47 no cambia nada por la app:
ni su tabla de códigos, ni sus rutas de la web, ni sus números, ni sus textos.
Lo que la app necesite distinto se decide con R47, no aparte (punto 9).

## Skills y revisores

- Skills: `ruta-de-api`, `base-de-datos`, `sin-conexion` (lo que se guarda en
  el teléfono, aunque no sincroniza nada), `pantalla`, `sistema-de-diseno`,
  `design-taste-frontend`, `textos`, `personalizacion` y `modulo`.
- No se vuelven configurables por negocio la seguridad, la sesión ni el
  proveedor de entrada. Los 90 días y la versión mínima son datos de Coddvisor.
- Subagentes: `arquitecto` (ya revisó este plan), `revisor-de-base`,
  `revisor-privacidad`, `revisor-concurrencia`, `revisor-estados-imposibles`,
  `revisor-de-pantallas`, `revisor-reglas-del-proyecto` y `verificador`.
- `/revision-adversaria`: en S0, porque cambia revisiones obligatorias, y en
  S1, porque toca la entrada, una tabla de cuentas y datos personales. (Cambio
  del 23-dic-2026: decía también «en el arreglo previo», que ya está hecho. Y
  se suma S3, que toca la entrada.)

## Lo que cambió al retomarla (23-dic-2026)

Al quitar la pausa, `/especificar` en modo cambio revisó este plan contra
`main` de ese día, tres veces. Primero contra el commit `a26828ad`:
`arquitecto` miró el servidor, `revisor-de-base` la base, y una tercera
lectura, el taller y la app. Después, con `revisor-reglas-del-proyecto`,
contra `26dff41d`, al que ya le habían entrado R47 y el arreglo del conteo de
entradas del sistema. Y, con las respuestas de DR, contra `95a8c494`, que trae
el envío de correos de R47 y el iPhone en una Mac. Lo que sigue es lo que ya
no era cierto y dónde quedó corregido. `main` se mueve varias veces por hora:
quien tome una tarea mira antes qué cambió en sus archivos.

- **Cuándo empieza.** Ya no espera a que estén hechos todos los cimientos de
  la app: lo que no dibuja nada en el teléfono se adelanta, y las pantallas
  esperan a los componentes del teléfono («Antes de esta ronda»).
- **Qué viaja junto.** El candado no deja que una solicitud con código cambie
  un flujo de GitHub. S0 pasa porque no toca carpetas de código.
- **El iPhone, en una Mac.** Una sesión no lanza flujos de GitHub. El 22 y el
  23-dic-2026 «App en iPhone» arrancó solo en las solicitudes de la app, y
  GitHub muchas veces no tuvo una máquina que darle. Desde el 23 los flujos se
  corren en el simulador de una Mac del equipo, y el de GitHub queda con un
  botón («Pruebas», T6, T22, T31 y T36).
- **El taller.** La app fija no está en `herramientas/requisitos.ts`, sino en
  `herramientas/flujos-en-el-aparato.mjs`. `turbo.json` no recorre ninguna
  lista: tiene dos entradas con el nombre de la app del ERP. Y el trabajo de
  Android es de una sola app en tres cosas más: el paso de `revisar-tienda`,
  el paquete con los resultados de los flujos y la salida que lee la
  verificación (fila de S0, T4 y T5).
- **Las dos bases.** `paquetes/base/migraciones/` está cerrada desde el
  20-dic-2026. La migración se parte en dos: la forma de la tabla va en
  `migraciones-comun/`, con el esquema de `modulos/identidad`, y la fila de la
  regla y `identidad.olvidar_cuenta`, en `migraciones-talento-comunidad/`, con
  su línea en `DERIVA_PERMITIDA`. Cada base tiene su sello y su foto (filas de
  S1, T7 y T8). La cuenta del día no cabe en ninguna de las dos como estaba
  (punto 6).
- **Lo que no cambió, aunque el plan lo decía.** La nota del 20-dic-2026
  afirmaba que las sesiones por rol de RF-NEG-13 habían cambiado las funciones
  de T7 y T9 después del 15-dic-2026. No es así: sus cuatro migraciones ya
  estaban el día del plan, y `identidad.revisar_sesion_del_sistema`,
  `identidad.olvidar_cuenta` e `identidad.contar_entrada` dicen hoy lo mismo
  que en la foto de entonces. Lo único nuevo es el nombre de una columna de la
  sesión, que pasó de `negocio_activo` a `negocio_activo_id`. La nota se quitó
  de arriba.
- **Otros dos planes tocan esas mismas funciones.** «Dar acceso por
  invitación» reemplaza la del disparador de la sesión y `olvidar_cuenta` solo
  en la base de Talento, y las anota para que ninguna común las pise. «Correo
  y contraseña» pasa la sesión y la cuenta del día a «lo común». Los dos están
  aprobados y sin empezar: la que llegue segunda parte de la otra (T7, T8 y
  punto 6).
- **R32, la entrada no llena la base.** Dar el nonce ya no guarda una fila, la
  retención en que se apoyaba el plan ya no existe y el freno por dirección no
  tiene dónde vivir en identidad (decisión B, «Riesgos» y punto 5).
- **R24, elegir negocio.** La sesión se lee una sola vez por pedido y la
  pestaña puede leerla antes que la ruta: por eso la puerta de versión y el
  400 van antes. Hay pruebas que frenan una ruta de `/api` sin anotar. El
  negocio se anota con la instancia que leyó la sesión (filas de `rutas.ts` y
  de `app.ts`, y decisión F).
- **R47, entrar con el correo y un código,** aprobada el 23-dic-2026, con su
  envío de correos ya en `main`, apagado. Deja fuera la app. Toca los mismos
  tres archivos de identidad que S1 y suma otra columna a la sesión, también
  en una común: la que se construya segunda parte de la otra. Cambia la regla
  de la cuenta. DR decidió ese día que la app entre también así: es la
  decisión M y la parte S3, que se apoya en R47 tarea por tarea.
- **El Worker de Talento,** que nació después del plan. Reemplaza los errores
  que no llegan como problema y responde tres claves propias (fila de
  `contratos/app.ts`, caso 13 y T11).
- **Publicar al unir.** Unir S1 publica el servidor real: los clientes de
  Google de la app tienen que estar previstos antes (punto 7 y «Qué no
  cambia»).
- **La app.** `revisar-tienda` prohíbe hoy los textos de Talento a toda app.
  Los textos tienen cuatro entradas, no tres, y cada una junta archivos
  enteros. El catálogo no admite claves sin uso. Los trabajos compilan apps,
  no paquetes. Y dos pruebas se llaman distinto: la de paridad es «la misma
  lista», de «Tema y componentes», y en el servidor no hay `revisar-tienda`,
  sino `empaquetado.test.ts` (filas de S2, T19, T21, T22 y T25 a T27).
- **El pase suelto,** hecho desde el 15-dic-2026: lo seguían pidiendo el caso
  5, T15 y «Skills y revisores».
- **La prueba con cinco personas** espera lo que hoy se pide antes de la
  primera persona de fuera del equipo (T38).

**Lo que este cambio decide del cómo.** Va junto para que quien aprueba lo
vea, y puede cambiarlo:

- La migración va en dos archivos y `identidad.olvidar_cuenta` cambia solo en
  la base de Talento. Lo pide la regla 6 de BD-15; no había otra forma de que
  pasara su revisión.
- La columna `medio` llega a las dos bases, y la función del disparador lee la
  regla de los 90 días solo para una sesión de la app. Se descartó dejar la
  columna solo en la base de Talento: el sistema usa el mismo adaptador sobre
  la otra. Se rompe si la app del ERP llega a tener su propia entrada: su base
  no tiene esa regla.
- Las claves `talento.app.*` van en su propio archivo del catálogo, como las
  del CV. Se descartó `talento.json`: la app cargaría todo el catálogo de la
  web.
- El esqueleto de la app nace sin pantallas y sin el tema, para no esperar a
  los componentes del teléfono. La app del ERP también nació sin el tema, pero
  con una pantalla de muestra que tiene su excepción de Biome: aquí no hay
  muestra ni excepción. Se rompe si alguien le dibuja una pantalla antes de
  que existan los componentes: lo frena la regla de Biome del teléfono.
- La prueba de la versión mínima que compara con `main` vive en
  `herramientas/` (decisión E).
- T20 y T23 suman T3 a lo que necesitan.

**Lo que decidió DR el 23-dic-2026,** al responder las tres dudas de la
especificación:

- La app nativa y aparte ya la había aprobado la fundadora.
- La app todavía no deja elegir negocio (decisión F).
- La app entra también con el correo y un código (decisión M). Esto se
  escribió después de su aprobación: son la parte S3, con las tareas T32 a
  T36, los casos 16 a 19 y los puntos 9 y 10. Los documentos y la prueba con
  personas pasan a ser S4, y sus tareas, de T32 y T33 a T37 y T38, porque van
  después.

Quedan sin decidir los puntos 5 a 10 de «Lo que todavía no se sabe».

Sigue como estaba, comprobado ese día: las decisiones A, C, D, G, H, I, J, K y
L; los casos 1 a 4, 7 a 10, 12 y 14; la línea de Expo 58 con React Native
0.88, que `main` dejó por unas horas el 22-dic-2026 y a la que volvió ese
mismo día; `PIDEN_SU_REQUERIMIENTO` y las reglas del teléfono de Biome, que no
cambiaron; y el adaptador, que filtra y sella por sistema como dice el plan.
