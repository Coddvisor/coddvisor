# R16 Entrar en la app del teléfono: el plan

Autor: DR
Fecha: 2026-12-15
Aprobó: DR, 2026-12-15

**En pausa desde el 15-dic-2026.** Se pausó para que las sesiones terminen primero
R9, la base real y la primera publicación de la web de Talento: faltan 29
tareas, y de ellas depende el ensayo cerrado. R16 no acerca ese ensayo, y la
propuesta del 11-dic-2026 pedía no abrir planes nuevos de Talento hasta abrir
(`../../propuestas/talento-primer-lanzamiento.md`). Lo que sigue es lo que se
aprobó antes de la pausa, sin cambios. Para retomarla hace falta que R9 haya
hecho la primera publicación real (su paso A10) y que el ensayo cerrado haya
empezado; entonces se vuelve a `/especificar` en modo cambio y se revisa que
los cimientos de la app del ERP («La app arranca» y «Tema y componentes de la
app») sigan como el plan los espera. Mientras esté en pausa, el gancho y la
revisión «Plan antes del código» no dejan construirla con este plan
(`../LEEME.md`).

(Cambio del 20-dic-2026, papel al día; la fundadora todavía no lo aprobó.) Se
quita una cosa que el código ya hizo: el arreglo del pase suelto (arriba,
«Antes de esta ronda», punto 2). Y se reduce otra: la decisión F, el negocio en
«Su cuenta». La solicitud #538 hizo que, en la web, quien tiene un solo negocio
entre directo, y quien tiene dos o más lo trata R24 (`../r24-elegir-negocio/`).
A R16 le queda lo de la app: que la sesión de la app reciba el mismo negocio
por la misma ruta y que su pantalla lo muestre (decisión F, caso 15 y tarea
T16, con ese alcance menor). Lo demás del plan sigue como estaba al pausarse: al retomarla, `/especificar` en modo cambio revisa también
que las sesiones por rol de RF-NEG-13 (migraciones `20261222090000`,
`20261222100000`, `20261222110000` y `20261227090000`) sigan siendo las que sus
tareas T7 y T9 dicen reemplazar «con la misma firma»: no lo son, esas funciones
cambiaron después del 15-dic-2026, y T7 y T9 se rehacen sobre la versión de
hoy.

El plan sale de la especificación aprobada (`especificacion.md`) y de la
revisión del subagente `arquitecto` sobre el código de hoy. Las decisiones A,
B, D y F las eligió DR el 15-dic-2026; las demás las decide el plan, y quien
aprueba puede cambiarlas.

## Antes de esta ronda

R16 no empieza hasta que estén unidos:

1. **Los cimientos de la app** (HAB-07): «La app arranca», partes S2 y S3
   (`../../../funciones/2026-12-11-la-app-arranca/`), y «Tema y componentes de
   la app», con su plan y su código (`paquetes/tokens` para el teléfono y
   `paquetes/ui-movil`).
2. ~~Un arreglo de la entrada web~~ **Hecho** (quitado el 20-dic-2026). Hoy
   `crearAutenticacion` (`modulos/identidad/servidor/autenticacion.ts`) pone
   `disableIdTokenSignIn: true`: la web de Talento y la del sistema rechazan
   todo pase de Google suelto, y las dos pruebas que entraban así entran con el
   código (`google.codigoPara`). Lo comprueba
   `aplicaciones/servidor/pruebas/pase-suelto.test.ts`. R16 ya no lo pide.

## Lo que se construye

R16 va en cuatro solicitudes: S0, el taller; S1, el servidor y la base; S2, la
app; y S3, los documentos.

| Solicitud | Qué se toca | Qué hace | Cubre |
|---|---|---|---|
| S0 | `.github/workflows/cimientos.yml`, `app-iphone.yml`, `herramientas/correr-flujos.ts`, `herramientas/requisitos.ts` y `turbo.json` | Los trabajos de Android y de iPhone recorren una lista de apps, con su huella y sus resultados por app, en vez de solo `aplicaciones/movil` | RF-TAL-28 |
| S0 | `biome.json` y `.dependency-cruiser.cjs` | Las reglas de lo propio del teléfono valen para `aplicaciones/talento-movil`, y dejan a `paquetes/google-movil` y `paquetes/cliente-movil` usar Expo | RF-TAL-28, EX-17 |
| S0 | `herramientas/requerimientos.ts` (`PIDEN_SU_REQUERIMIENTO`) | Las pruebas de `aplicaciones/talento-movil/` y de sus paquetes nombran un RF-TAL (principio 1), con su caso de control | RF-TAL-28 |
| S1 | Migración nueva en `paquetes/base/migraciones/`: `control.sesion.medio` | La columna (`web` o `app`, de fábrica `web`), su comentario y sus permisos: el rol de las cuentas la escribe al crear y nunca la cambia | RF-TAL-28 |
| S1 | La misma migración: `identidad.revisar_sesion_del_sistema` | Con la misma firma: una sesión no cambia de medio, y en la app `vence_en` no pasa de hoy más los días de la regla | RF-TAL-28 |
| S1 | La misma migración: `identidad.regla` | La fila `identidad.dias_de_sesion_de_la_app`, con 90 | RF-TAL-28 |
| S1 | La misma migración: `identidad.olvidar_cuenta` | Cierra siempre las sesiones de la app, también las de quien es o fue integrante de un negocio, antes de su salida temprana | RF-TAL-28, RF-TAL-16 |
| S1 | La misma migración: `control.entrada_por_dia` e `identidad.contar_entrada` | Suman el medio y los resultados `sin_alta`, `cuenta_ya_existe`, `pase_invalido` y `actualizar`, sin persona | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/autenticacion.ts` | La entrada de una aplicación tiene dos formas: la web, con su cookie `__Host-`, y la app. La de la app: ruta `/api/app/auth`, el plugin `bearer` con firma, la duración de la regla, renovada a lo más una vez al día, solo con pase de Google, y sin `Set-Cookie` | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/verificar-pase.ts` (nuevo) | Reemplaza la revisión del pase de Better Auth: emisor Google y firma RS256, con las llaves guardadas según su `Cache-Control`; `aud` del cliente web o del de iOS; `azp` de la app de Talento y no de la del ERP; `exp`, `iat` de menos de 1 hora, y el nonce gastado una sola vez | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/adaptador.ts` | Filtra y sella por `medio`, como hoy por sistema; `medio` entra en lo que solo pone la base | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/rutas-de-la-app.ts` (nuevo) | `POST /api/app/entrada`: entrega el nonce (guardado resumido en `control.verificacion`, 10 minutos), con el freno por dirección | RF-TAL-28 |
| S1 | `modulos/identidad/servidor/rutas.ts` y la creación de la sesión | `rutasDeIdentidad` recibe quién lee la sesión. La sesión de la app entra al único negocio vigente de la cuenta como la de la web (decisión F). Cambio del 20-dic-2026: en la web ya lo hace #538 al leer `GET /api/cuenta`; aquí solo se comprueba y se ajusta para la sesión de la app | RF-TAL-28 |
| S1 | `modulos/identidad/contratos/app.ts` (nuevo) | `EntradaDeLaApp` v1 (`{nonce, venceEn}`) y las claves de error de la app, que llegan en JSON | RF-TAL-28, EX-04 |
| S1 | `aplicaciones/servidor/src/talento.ts`, `app.ts` y `entorno.ts` | La entrada de la app de Talento; dos instancias de Better Auth, y quién lee la sesión según el pedido (con `Authorization`, la app; con cookie, la web; con los dos, 400); la puerta de versión, que responde 426 antes de leer la sesión; la revisión del origen no se pide a un pedido de la app sin cookie; los clientes de Google de Android y de iOS | RF-TAL-28 |
| S1 | `aplicaciones/servidor/src/version-minima-de-las-apps.json` | La versión mínima por app y plataforma (decisión E) | RF-TAL-28 |
| S1 | El servidor de prueba | `/__prueba/pase`: el Google falso (`modulos/identidad/pruebas/google-falso.ts`) firma un pase con el nonce que recibe | RF-TAL-28 |
| S2 | `paquetes/google-movil` (nuevo) | Módulo de Expo: en Android, Credential Manager (`GetSignInWithGoogleOption` con `setServerClientId` y `setNonce`); en iPhone, GoogleSignIn 9 o más nuevo, con nonce propio. Devuelve el pase o un error de una lista cerrada (`cancelo`, `sin_cuenta`, `sin_servicios`, `sin_red`, `fallo`), y trae su versión falsa para las pruebas | RF-TAL-28 |
| S2 | `paquetes/cliente-movil` (nuevo) | El token en el almacén protegido (`expo-secure-store`, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`); los pedidos con `Authorization`, el encabezado de la app y su versión, y sin cookies; sin red; el 401 que borra la sesión y vuelve a la entrada, y el 426 que abre la capa de actualizar | RF-TAL-28, EX-04 |
| S2 | `aplicaciones/talento-movil` (nuevo) | Expo, identificador `com.coddvisor.talento`, «Talento» bajo el ícono. Rutas: la entrada, su cuenta y la capa de actualizar. La variante de pruebas con el Google falso. jest-expo, los flujos de Maestro, `revisar-tienda` y su `CLAUDE.md` | RF-TAL-28, EX-10, EX-17, EX-18, EX-20 |
| S2 | `paquetes/ui-movil` y su par en `paquetes/ui-web` | Lo que «Tema y componentes» no traiga: el botón de Google con su logo oficial, el marco de la entrada, el aviso de error, la tarjeta y la lista de datos | EX-17, EX-18 |
| S2 | `paquetes/textos` | La entrada `talento-movil` y las claves `talento.app.*` en `catalogo/es-PE/talento.json` | EX-04 |
| S3 | `arquitectura/modulos/identidad.md`, `empleo.md`, `arquitectura/talento/CLAUDE.md`, los principios 1 y 7 de `RF-TAL.md` y `propuestas/talento.md` | Lo que hace el código: la entrada de la app, las rutas por cookie o encabezado, la app entre lo que es de Talento y los paquetes que comparte, el principio 1 con la carpeta de la app, y que EX-20 en la app aún se mide a mano | RF-TAL-28 |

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
  la obliga a subir.
- Se descartó: una tabla con vigencia, que pide una migración por cada
  versión; y una fila en `identidad.regla`, que no es de identidad.
- Se rompe si: alguien sube la versión mínima sin una app nueva aprobada en
  las tiendas. Toda la app quedaría pidiendo actualizar. La prueba exige que
  la versión mínima no pase de la última publicada, anotada en el mismo
  archivo.

**F. El negocio en «Su cuenta».**
- Se decidió: la sesión entra al negocio activo si la cuenta tiene uno solo
  vigente, en la web y en la app. Con dos o más, no se elige ninguno hasta la
  ronda del negocio. (Cambio del 20-dic-2026, a aprobar por la fundadora: la web ya lo hace, #538, cuando
  se lee `GET /api/cuenta`, y quien tiene dos o más lo trata R24. A R16 le
  queda que la sesión de la app, leída por su `Authorization`, reciba lo mismo
  por esa ruta, y que la pantalla lo muestre.)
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
se cuenta.

## Pruebas

S es Vitest en `aplicaciones/servidor/pruebas/`; B, la base, en
`paquetes/base/pruebas/`; J, jest-expo en la app; M, Maestro, en Android en
GitHub y en el simulador de iPhone a pedido. Toda prueba nombra RF-TAL-28,
también las que cubren un EX (principio 1).

| # | Caso de RF-TAL-28 | Prueba | Dónde |
|---|---|---|---|
| 1 | Sin cuenta: nace solo la cuenta | Un pase falso con su nonce: nacen la cuenta y su proveedor, con el `sub`; no nace ningún negocio; la sesión es de medio `app` | S |
| 2 | La cuenta de la web es la misma en la app | Entra por la web con el código y después por la app: la misma cuenta, con dos sesiones de medios distintos | S |
| 3 | Mismo correo con otro identificador | La respuesta trae `cuenta_ya_existe` y no nace nada; la pantalla dice su texto | S, J |
| 4 | Sin alta, o correo sin verificar | No nace la cuenta, con `sin_alta`; la pantalla lo dice | S, J |
| 5 | Pase usado, vencido o de otra app | Nonce repetido o de más de 10 minutos, `exp` pasado, `iat` de más de 1 hora, otro `aud`, `azp` del ERP, sin nonce: ninguno abre sesión. Y la web y el sistema rechazan todo pase suelto | S |
| 6 | La sesión de la app no abre la web ni el ERP, y al revés | El token de la app como bearer y como cookie en la web de Talento y en el sistema; la cookie de la web como bearer en la app: todos responden 401 | S |
| 7 | La sesión, solo en el almacén protegido | El módulo de la sesión escribe solo ahí, con `WHEN_UNLOCKED_THIS_DEVICE_ONLY`; ninguna respuesta de `/api/app/*` trae `Set-Cookie` | J, S |
| 8 | Dos teléfonos, sale en uno | Dos sesiones de la app; se cierra una; `GET /api/cuenta` con la otra responde 200 | S |
| 9 | Olvidarme desde la web | `olvidar_cuenta` cierra las sesiones de la app, también la de un integrante; el pedido siguiente responde 401, la app borra su token y vuelve a la entrada | B, S, J, M |
| 10 | 90 días | Una sesión sin uso en 90 días no abre; una usada ayer sí; la base corta un `vence_en` de más | B, S |
| 11 | App vieja | 426 antes de leer la sesión; la capa abre la tienda y lo escrito en la pantalla de prueba sigue ahí | S, J, M |
| 12 | Salir | Después, 401, y el almacén ya no tiene la sesión; sin red, queda «por cerrar» y se cierra al volver la red | S, J |
| 13 | Google no responde o no hay red | Sin las llaves de Google, 503 con `google_no_responde`; si falla el módulo o falta la red, la pantalla lo dice y el mismo botón reintenta | S, J, M |
| 14 | Ningún token de Google, sesión resumida | `token_resumido` es el resumen SHA-256; el registro no trae el `sub` ni el pase | S |
| 15 | El negocio en «Su cuenta» | Una dueña con un solo negocio entra en la app: `GET /api/cuenta` con su sesión de la app trae el negocio y «Su cuenta» lo muestra; con dos negocios, ninguno (lo trata R24). En la web ya lo prueban las pruebas de #538 (cambio del 20-dic-2026) | S, M |

Las reglas de experiencia: EX-10, la entrada tiene un solo botón (J); EX-17,
solo componentes del catálogo, que frena la regla de Biome; EX-18, claro y
oscuro con la letra al máximo (J y capturas de M); EX-04, cada clave de error
dice qué hacer, revisada con la skill `textos`; EX-20 todavía no se comprueba
solo: se mide a mano en el aparato de referencia, y el principio 7 lo dice.

Los flujos de Maestro: entra y ve su cuenta; cierra la app, la abre y sigue
dentro; Salir la deja en la entrada; Google caído; app vieja.

## Riesgos

- **Muchas personas.** Cada pedido lee la sesión una vez y la renueva a lo más
  una vez al día. Las sesiones de la app y los nonces vencidos se acumulan:
  pasan a `eliminado` con la retención que ya está en la lista para abrir
  Talento. Las llaves de Google se guardan según su `Cache-Control`, en vez de
  pedirlas en cada entrada como hoy.
- **Dos a la vez.** Dos entradas de la misma persona nueva ya se ordenan por
  correo en el adaptador. El nonce se gasta con un solo `update` que lo marca:
  dos pedidos con el mismo nonce no abren dos sesiones.
- **Sin red o con Google caído.** La app no saca a nadie por falta de red:
  muestra «sin internet». Salir u Olvidarme hechos en otro lado se notan al
  volver la red, con el 401. Si Google no responde, nadie nuevo entra y nadie
  que ya está dentro sale.
- **Una persona sin ayuda.** Un solo botón, la hoja de Google que ya conoce, y
  cada error dice qué hacer. Se prueba con cinco personas que buscan trabajo.
- **Teléfonos sin Google Play.** No instalan desde Google Play: R16 no los
  alcanza.
- **La renovación de fondo.** Si las notificaciones llegan a renovar la sesión
  sin que la persona abra la app, su perfil nunca vencería por falta de uso
  (RF-TAL-20). Solo un pedido con la app abierta renueva.

## Lo que todavía no se sabe

La primera tarea es un ensayo de una tarde que lo responde:

1. Si el pase del iPhone trae como `aud` el cliente de iOS o el de la web.
2. Si el módulo de Credential Manager y el de GoogleSignIn compilan con Expo
   58 y React Native 0.88.
3. Si la puerta de Supabase deja pasar `Authorization` intacto, y si el
   repartidor que atiende `/api` de Talento reenvía `Authorization` y el
   encabezado de la app.

Además, un administrador crea los clientes de Android y de iOS en el proyecto
de Google. No cuesta, pero es su cuenta.

## Qué no cambia

- La entrada web de Talento, su cookie y su duración. (El pase suelto ya se
  apagó; vea «Antes de esta ronda».)
- La entrada del sistema y RF-NEG-13.
- `aplicaciones/movil`, la app del ERP, y su tarea T29.
- Las puertas de `empleo`, la tabla de dependencias de `05-modulos.md` y
  `sistema/`.
- Ninguna publicación en las tiendas.

## Skills y revisores

- Skills: `ruta-de-api`, `base-de-datos`, `sin-conexion` (lo que se guarda en
  el teléfono, aunque no sincroniza nada), `pantalla`, `sistema-de-diseno`,
  `design-taste-frontend`, `textos`, `personalizacion` y `modulo`.
- No se vuelven configurables por negocio la seguridad, la sesión ni el
  proveedor de entrada. Los 90 días y la versión mínima son datos de Coddvisor.
- Subagentes: `arquitecto` (ya revisó este plan), `revisor-de-base`,
  `revisor-privacidad`, `revisor-concurrencia`, `revisor-estados-imposibles`,
  `revisor-de-pantallas`, `revisor-reglas-del-proyecto` y `verificador`.
- `/revision-adversaria`: en el arreglo previo, en S0, porque cambia
  revisiones obligatorias, y en S1, porque toca la entrada, una tabla de
  cuentas y datos personales.
