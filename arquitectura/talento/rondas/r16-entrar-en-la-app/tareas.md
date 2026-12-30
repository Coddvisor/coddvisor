# R16 Entrar en la app del teléfono: las tareas

Autor: DR
Fecha: 2026-12-15

Las tareas de `plan.md`, en este orden: S0, el taller; S1, el servidor y la
base; S2, la app; S3, la entrada con el correo y un código; y S4, los
documentos y la prueba con personas. El arreglo que apaga el pase de Google
suelto en la web ya está hecho (plan, «Antes de esta ronda»; cambio del
20-dic-2026, aprobado con el del 23-dic-2026). Cada tarea empieza por su
prueba, que nombra RF-TAL-28. Si el ensayo de T1 cambia algo del plan, se
vuelve a `/especificar` en modo cambio antes de seguir.

(Cambio del 23-dic-2026: se quita la pausa.) La ronda estuvo en pausa desde el
15-dic-2026, y este cambio la retoma; el porqué está en «Aclaraciones» de
`especificacion.md`. Antes, ninguna tarea empezaba hasta que estuvieran unidos
todos los cimientos de la app. Con este cambio en `main`:

- **Empiezan ya,** sin esperar a ninguna otra tarea: T1 a T4, T7 con T8, T10 y
  T11.
- **Van detrás,** apenas estén las que cada una nombra: T5 y T6; T13, T14 y
  T19; y de la app, lo que no dibuja nada en el teléfono, T20 a T26. T21 y T22
  se escriben antes, pero se comprueban y se marcan con T25.
- **Esperan una decisión del plan** («Lo que todavía no se sabe», puntos 5 a
  10), que se toma con `/especificar` en modo cambio junto con lo que responda
  T1: T9, T12, T15, T31, T32, T33, T35 y T36. Detrás de T15 van T16, T17 y
  T18. Cada una lo repite.
- **Esperan a los componentes del teléfono,** `paquetes/ui-movil`, que nace en
  la primera entrega de «Tema y componentes de la app»: T27 a T31 y T34 a T36, y con
  ellas T37 y T38. Cada una dice qué pieza de ese plan espera.
- **Esperan a R47,** «Entrar con el correo y un código»
  (`../r47-entrar-con-el-correo/`): las de S3, T32 a T36. Cada una dice de qué
  tareas de R47 depende. T34 y T35 dependen de sus pantallas, que empiezan con
  R25 en `main` («Cada pantalla al abrirla», 0 de 4 tareas hechas).
- **Lo que una sesión no hace sola.** T1, T21, T22 y T38 piden un Android y un
  iPhone con una cuenta de Google de verdad, y T1, los clientes de Google que
  crea un administrador. Contratar el envío de correos y preparar su dominio
  lo hace un administrador, fuera de las tareas de R47, y encenderlo es su
  solicitud 5 (plan, «Antes de esta ronda», punto 3): hasta entonces, la app
  muestra solo el botón de Google y S3 se prueba con el correo falso.
- **El iPhone se prueba en una Mac del equipo,** no en GitHub («La app
  arranca», decisión 8): quien cambia la app corre los flujos en el simulador
  y lo anota en «Cómo se comprobó» de su solicitud.
- **Qué viaja junto.** Una parte puede ir en una solicitud o en varias. Una
  solicitud con código de `aplicaciones/`, `paquetes/` o `modulos/` no cambia
  `.github/workflows/`: por eso T5 y T6 van sin código, con `herramientas/`.
  T7 y T8 comparten una migración y van juntas.

(Cambio del 23-dic-2026, después de la aprobación de DR.) S3 es nueva: DR
decidió ese día que la app entre también con el correo y un código. Por eso
las tareas de los documentos y de las personas, que eran T32 y T33, pasan a
ser T37 y T38: van después.

## S0, el taller

- [ ] T1 El ensayo, en `bench/`, fuera del sistema: el módulo de Credential Manager y el de GoogleSignIn 9 compilan con Expo 58 y React Native 0.88; el pase de Android y el del iPhone traen el nonce que se les dio; qué `aud` trae el del iPhone; y si la puerta de Supabase y el repartidor dejan pasar `Authorization` y el encabezado de la app. Cumple: RF-TAL-28.
  Hecho cuando: `bench/r16-ensayo.md` responde las cuatro preguntas con lo que se vio en un Android y en un iPhone, y dice si el plan cambia.
  (Cambio del 23-dic-2026) Suma una quinta pregunta: si un pedido de la web llega a la función sin `Authorization` (plan, «Lo que todavía no se sabe», punto 4). Lo del repartidor ya se lee en su código, y falta verlo en la publicación real. Con sus respuestas se vuelve a `/especificar` en modo cambio, que decide también los puntos 5 a 10.
- [ ] T2 `PIDEN_SU_REQUERIMIENTO` suma `aplicaciones/talento-movil/` y los paquetes solo de Talento (principio 1). Cumple: RF-TAL-28.
  Hecho cuando: la prueba «una prueba de la app de Talento sin RF-TAL es una falta» pasa, con su caso de control.
- [ ] T3 Las reglas de Biome y de dependency-cruiser de lo propio del teléfono valen para `aplicaciones/talento-movil`, y dejan a `paquetes/google-movil` y `paquetes/cliente-movil` usar Expo. Cumple: RF-TAL-28, EX-17.
  Hecho cuando: la prueba «lo del teléfono queda en su lugar» rechaza sus casos de control también en la carpeta de Talento.
  (Cambio del 23-dic-2026) Esa prueba cubre las reglas de Biome. Las de dependency-cruiser se prueban en `herramientas/fronteras.test.ts`, que rechaza también sus casos de control en la carpeta de Talento. «Tema y componentes de la app» cambia después estas mismas reglas (sus tareas T24, T36 y T37): la que llegue segunda parte de la otra.
- [ ] T4 La lista de apps del teléfono, como función pura de `herramientas/`: qué apps hay, su huella y dónde dejan sus resultados. Cumple: RF-TAL-28.
  Hecho cuando: la prueba «con dos apps, cada una tiene su huella y su archivo de resultados» pasa, y su contraria con una sola app también.
  (Cambio del 23-dic-2026) La lista dice también dónde deja cada app lo compilado, que los dos trabajos necesitan.
- [ ] T5 `turbo.json` y el trabajo «App en Android» de `cimientos.yml` recorren la lista de apps, cada una con su compilación guardada y sus flujos. Necesita: T4. Cumple: RF-TAL-28.
  Hecho cuando: la prueba que lee el flujo comprueba que corre los flujos de cada app que cambió, y en la solicitud S0 el trabajo dice que no hay app de Talento que probar.
  (Cambio del 23-dic-2026) Por app van también el paso de `revisar-tienda`, el paquete con los resultados de los flujos y la salida que lee la verificación, que hoy son de una sola app. En `turbo.json` entra a la huella lo que lea la lista: las dos entradas de la app de Talento llegan con T25, porque su prueba exige que el paquete exista. Con el flujo cambian `herramientas/flujos-en-el-aparato.mjs`, donde hoy está fija la app, `correr-flujos` y `herramientas/app-en-github.test.ts`. No toca `aplicaciones/movil/` ni ninguna otra carpeta de código. Parte del programa de los flujos que deje la solicitud 664, que lo hace correr las tres corridas en el simulador de una Mac.
- [ ] T6 `app-iphone.yml` recorre la misma lista. Necesita: T4. Cumple: RF-TAL-28.
  Hecho cuando: la prueba que lee el flujo comprueba las dos apps, y el programa de los flujos, corrido en el simulador de una Mac del equipo, dice que no hay app de Talento que probar.
  (Cambio del 23-dic-2026: decía «lanzado a mano en la rama de S0». Desde ese día el flujo de GitHub arranca únicamente con el botón, que una sesión no puede tocar, y el iPhone se prueba en una Mac: «La app arranca», decisión 8.) Si el programa de los flujos pasa a leer el archivo de la lista de T4, la prueba del flujo lo tiene que saber. Espera a que esté unida la solicitud 664, que cierra «La app arranca» y hace que el programa corra en el simulador de una Mac.

## S1, el servidor y la base

- [x] T7 Dos migraciones nuevas. En `paquetes/base/migraciones-comun/`: `control.sesion.medio` (`web` o `app`, de fábrica `web`), con su comentario y sus permisos, e `identidad.revisar_sesion_del_sistema`, que no deja cambiar el medio y corta `vence_en` de la app a los días de la regla, leyéndola solo para una sesión de la app. En `paquetes/base/migraciones-talento-comunidad/`, con fecha posterior: la fila `identidad.dias_de_sesion_de_la_app` con 90. Con la columna cambia `modulos/identidad/base/esquema.ts`. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de la base «una sesión no cambia de medio» y «la base corta una sesión de la app de más de 90 días» pasan, `pnpm candado` selló cada migración en el sello de cada base que la recibe y `pnpm foto` rehízo las dos fotos.
  (Cambio del 23-dic-2026: era una sola migración en `paquetes/base/migraciones/`, cerrada desde el 20-dic-2026, y pedía una sola foto. La columna llega a las dos bases, porque el servidor del sistema usa el mismo adaptador sobre la del ERP. La fila va aparte, porque una común no llena una tabla de las cuentas, regla 6 de BD-15. La función lee la regla solo para una sesión de la app, porque esa fila vive solo en la base de Talento. El esquema va aquí y no en T13, porque su prueba lo compara con la base columna por columna. Si «Dar acceso por invitación» llega antes y anota la función del disparador entre las que cada base tiene a su manera, esa función ya no puede ir en la común: va en la de Talento, con su línea en `DERIVA_PERMITIDA`. R47 y «Correo y contraseña» suman otras columnas a la misma tabla: la que llegue segunda parte de la otra.) (hecha por DR, 2026-12-23)
- [x] T8 En la migración de `migraciones-talento-comunidad/` de T7, `identidad.olvidar_cuenta` cierra siempre las sesiones de la app, también las de quien es o fue integrante. Necesita: T7. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de la base «olvidar a una integrante cierra sus sesiones de la app» pasa, y la de la deriva pasa con su línea nueva.
  (Cambio del 23-dic-2026: decía «en la misma migración». La función llena tablas de las cuentas, así que se reemplaza solo en la base de Talento, y suma su línea, con su porqué, a `DERIVA_PERMITIDA` en `paquetes/base/deriva.ts`, a la lista de `paquetes/base/pruebas/deriva.test.ts` y a BD-15 en `arquitectura/bases/02-base-de-datos.md`. «Dar acceso por invitación» planea reemplazar esta función y la del disparador de T7 solo en esa base: la que llegue segunda parte de la otra.) (hecha por DR, 2026-12-23)
- [ ] T9 En la misma migración, `control.entrada_por_dia` e `identidad.contar_entrada` suman el medio y los resultados `sin_alta`, `cuenta_ya_existe`, `pase_invalido` y `actualizar`, sin persona. Necesita: T7. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de la base «la cuenta del día separa la web de la app y no guarda a nadie» pasa.
  (Cambio del 23-dic-2026) Espera el punto 6 de «Lo que todavía no se sabe» del plan: con dos bases no puede ir «en la misma migración» ni como estaba. Ninguna otra tarea la espera.
- [ ] T10 `modulos/identidad/servidor/verificar-pase.ts`: emisor, firma RS256 con las llaves guardadas según su `Cache-Control`, `aud`, `azp` de la app de Talento, `exp`, `iat` de menos de 1 hora y nonce obligatorio. Cumple: RF-TAL-28.
  Hecho cuando: la prueba «un pase vencido, viejo, de otro `aud`, del ERP o sin nonce no se acepta» pasa, y otra comprueba que las llaves se piden una vez mientras valen.
- [ ] T11 `modulos/identidad/contratos/app.ts`: `EntradaDeLaApp` v1 y las claves de error de la app, con sus textos en el catálogo. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba del contrato pasa y la prueba de textos encuentra cada clave en `es-PE`.
  (Cambio del 23-dic-2026) Las claves van en su propio archivo del catálogo, como las del CV, y no en `talento.json` (plan, fila de `paquetes/textos`). Llegan como problema, porque el Worker de Talento reemplaza un error 500 o mayor que llegue de otra forma, y la lista cuenta también las tres claves que el Worker responde por su cuenta.
- [ ] T12 `POST /api/app/entrada` en `modulos/identidad/servidor/rutas-de-la-app.ts`: el nonce, que vence a los 10 minutos, se da sin escribir en la base y se gasta una sola vez, con su freno. Necesita: T7, T11. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas «un nonce se gasta una sola vez, también con dos pedidos a la vez», «un nonce de más de 10 minutos no sirve» y «pedir un nonce no deja ninguna fila» pasan.
  (Cambio del 23-dic-2026: decía «guardado resumido en `control.verificacion` por 10 minutos, gastado con un solo `update`, con el freno por dirección», y R32 no deja guardar nada al empezar a entrar.) Espera el punto 5 de «Lo que todavía no se sabe» del plan: cómo se gasta una sola vez sin una fila por intento, cuándo deja de guardarse lo gastado y dónde va el freno se deciden antes de empezarla.
- [ ] T13 El adaptador filtra y sella por `medio`, y `medio` entra en lo que solo pone la base. Necesita: T7. Cumple: RF-TAL-28.
  Hecho cuando: la prueba «el adaptador de la app no ve una sesión de la web, ni al revés» pasa.
  (Cambio del 23-dic-2026) El adaptador sirve también al sistema, sobre la base del ERP: por eso la columna de T7 llega a las dos. R47 cambia este mismo archivo: la que llegue segunda parte de la otra.
- [ ] T14 La entrada de la app en `autenticacion.ts`: `/api/app/auth`, el plugin `bearer` con firma, la duración de la regla renovada a lo más una vez al día, solo con pase y sin `Set-Cookie`. Necesita: T10, T13. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de los casos 1, 7 y 14 del plan pasan: nace solo la cuenta, ninguna respuesta de `/api/app/*` trae `Set-Cookie`, y la base no guarda el pase ni el token.
  (Cambio del 23-dic-2026) «Solo con pase» vale hasta T32, que le suma a esta entrada el código de R47.
- [ ] T15 `aplicaciones/servidor/src/app.ts`, `talento.ts` y `entorno.ts`: las dos instancias, quién lee la sesión según el pedido (400 con cookie y bearer a la vez), la revisión del origen y los clientes de Google de Android y de iOS. Necesita: T14. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de los casos 2, 3, 4, 5 y 6 del plan pasan, y `pase-suelto.test.ts` sigue pasando.
  (Cambio del 23-dic-2026: decía «también “la web y el sistema rechazan todo pase suelto”», que es esa prueba y está hecha desde el 15-dic-2026.) Espera los puntos 5 y 7 de «Lo que todavía no se sabe» del plan: el caso 5 pide el nonce de T12, y unir esta tarea publica el servidor real, que hoy no arranca si le falta un valor de su configuración, como los dos clientes de Google. Quién lee la sesión se decide en los cuatro montajes que hoy la leen, y el 400 va antes de la comprobación de la pestaña. Las rutas nuevas se anotan como libres para la pestaña y como públicas en la prueba de las puertas.
- [ ] T16 La sesión de la app entra al único negocio vigente de la cuenta, como la de la web. Necesita: T15. Cumple: RF-TAL-28.
  Hecho cuando: la prueba del caso 15 del plan pasa en el servidor: `GET /api/cuenta` con la sesión de la app (con `Authorization`), con un negocio, lo trae y lo anota en la sesión; con dos, ninguno. (Cambio del 20-dic-2026: la web ya lo hace, #538, y quien tiene dos o más lo trata R24; esta tarea solo lo comprueba y lo ajusta para la sesión de la app.)
  (Cambio del 23-dic-2026) Para eso `rutasDeIdentidad` recibe, según el pedido, quién lee la sesión, quién anota en ella el negocio y quién olvida lo leído. Con solo cambiar quién lee, el negocio se anotaría con la instancia de la web, que no ve la sesión de la app.
- [ ] T17 `version-minima-de-las-apps.json` y la puerta que responde 426 con `talento.app.actualizar` antes de leer la sesión; la prueba de que solo sube frente a `main` y no pasa de la última publicada. Necesita: T15. Cumple: RF-TAL-28.
  Hecho cuando: la prueba del caso 11 del plan pasa en el servidor, y la de la versión frena una que baja.
  (Cambio del 23-dic-2026) La puerta va antes de la comprobación de la pestaña, que desde R24 puede leer la sesión. La prueba que compara con `main` vive en `herramientas/` (plan, decisión E).
- [ ] T18 Salir, dos teléfonos, Olvidarme y los 90 días, de punta a punta en el servidor. Necesita: T8, T15. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de los casos 8, 9, 10 y 12 del plan pasan en el servidor.
- [ ] T19 `/__prueba/pase` en el servidor de prueba, con el Google falso, y la respuesta 503 `google_no_responde`, como problema, sin las llaves con que Google firma sus pases. Necesita: T14. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba del caso 13 del plan pasa en el servidor, y `aplicaciones/servidor/pruebas/empaquetado.test.ts` comprueba que el paquete publicado no trae `/__prueba/`.
  (Cambio del 23-dic-2026: decía «la prueba de `revisar-tienda` del servidor», que no existe. `revisar-tienda` es de la app.)

## S2, la app

- [ ] T20 `paquetes/google-movil`: la interfaz, la lista cerrada de errores y la versión falsa. Necesita: T1, T3. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de jest-expo «cada error del módulo es uno de la lista» pasa con la versión falsa.
  (Cambio del 23-dic-2026: suma T3 a lo que necesita. Sin ella, Biome no deja que un paquete use Expo.)
- [ ] T21 `google-movil` en Android, con Credential Manager, `setServerClientId` y `setNonce`. Necesita: T20. Cumple: RF-TAL-28.
  Hecho cuando: compila en el trabajo «App en Android» y, a mano en un Android, devuelve un pase con el nonce dado.
  (Cambio del 23-dic-2026) El trabajo compila apps, no paquetes: esto se comprueba cuando la app de T25 ya usa el módulo y T5 está unida. Hasta entonces la tarea no se marca.
- [ ] T22 `google-movil` en iPhone, con GoogleSignIn 9 o más nuevo y nonce propio. Necesita: T20. Cumple: RF-TAL-28.
  Hecho cuando: compila para el simulador de iPhone en una Mac del equipo y, a mano en un iPhone, devuelve un pase con el nonce dado.
  (Cambio del 23-dic-2026: decía «compila en `app-iphone.yml`». El iPhone ya no se prueba en GitHub.) Como T21, se comprueba cuando la app de T25 ya usa el módulo.
- [ ] T23 `paquetes/cliente-movil`: el token en el almacén protegido con `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, los encabezados de la app y de su versión, y los pedidos sin cookies. Necesita: T3. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de jest-expo del caso 7 del plan pasa: el token solo vive en el almacén protegido.
  (Cambio del 23-dic-2026: suma T3 a lo que necesita, por lo mismo que T20. Los dos encabezados llevan nombres que no usen ya el Worker de Talento, `x-coddvisor-version` y `x-coddvisor-que-version`, ni la pestaña, `x-coddvisor-cuenta` y `x-coddvisor-negocio`.)
- [ ] T24 `cliente-movil`: el 401 que borra la sesión y vuelve a la entrada, el 426 que abre la capa de actualizar, sin red, y Salir sin red con «por cerrar». Necesita: T23. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: las pruebas de jest-expo de los casos 9, 11, 12 y 13 del plan pasan en el cliente.
- [ ] T25 El esqueleto de `aplicaciones/talento-movil`: `app.config.ts` con `com.coddvisor.talento` y «Talento» bajo el ícono, Expo Router, la variante de pruebas con el Google falso, sus tareas de Turbo y su `CLAUDE.md`. Necesita: T2, T3, T5. Cumple: RF-TAL-28, EX-17.
  Hecho cuando: `pnpm verificar` revisa los tipos y las pruebas de la app, y la prueba «la app de Talento no nombra ningún país» pasa.
  (Cambio del 23-dic-2026) Nace sin pantallas y sin el tema: por eso no espera a `paquetes/ui-movil`. `aplicaciones/movil` también nació sin el tema, pero con una pantalla de muestra que tiene su excepción de Biome; aquí no hay muestra ni excepción. Trae sus dos entradas de `turbo.json` y lo suyo en `.gitignore`, y pone al día `aplicaciones/LEEME.md` y `paquetes/LEEME.md`. La prueba del país es nueva: la de hoy mira solo `aplicaciones/movil`. El Google falso de la variante de pruebas no vive en una carpeta `pruebas/`, que las fronteras no dejan importar desde la app.
- [ ] T26 `paquetes/textos`: la entrada `talento-movil`, que junta la identidad, el formato y el archivo de las claves `talento.app.*` que dejó T11, revisadas con la skill `textos`. Necesita: T11. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba «la entrada de la app de Talento no trae textos del ERP» pasa, la que fija las entradas del paquete pasa con cinco, y cada error dice qué hacer.
  (Cambio del 23-dic-2026: decía «las claves `talento.app.*` en `catalogo/es-PE/talento.json`». Van en su propio archivo, como las del CV, y las de error las trae T11 con el contrato. El catálogo no admite claves sin uso: cada clave de pantalla entra con la pantalla que la usa, T28 a T30.)
- [ ] T27 Lo que falte en `paquetes/ui-movil`, con su par en `ui-web`: el botón de Google con su logo oficial, el marco de la entrada, el aviso de error, la tarjeta y la lista de datos. Cumple: RF-TAL-28, EX-17, EX-18.
  Hecho cuando: la prueba de paridad entre `ui-movil` y `ui-web` pasa, y cada componente tiene su historia en claro y en oscuro.
  (Cambio del 23-dic-2026) Espera a la primera entrega de «Tema y componentes de la app»: `paquetes/ui-movil` nace en su T26, y la prueba de paridad es su «prueba de la misma lista», `herramientas/paridad-de-componentes.test.ts`, de su T33. Espera también sus recetas partidas (sus T10 a T12) y `Tema`, `Titulo`, `Parrafo` y `Boton` (sus T27 y T28). Los cinco pares de la web ya existen: falta el lado del teléfono.
- [ ] T28 La pantalla de entrada: título, línea y el botón de Google, única acción; los errores con su texto y el mismo botón para reintentar. Necesita: T20, T24, T25, T26, T27. Cumple: RF-TAL-28, EX-04, EX-10, EX-18.
  Hecho cuando: las pruebas de jest-expo de los casos 3, 4 y 13 del plan pasan, y la de «un solo botón».
  (Cambio del 23-dic-2026) Con esta pantalla la app conecta el tema de Talento: el tema del teléfono, sus letras y `Tema` en la raíz, como hace la T35 de «Tema y componentes de la app» con la app del ERP. Ninguna tarea lo decía. Espera de ese plan el tema del teléfono de Talento y sus letras (sus T5 a T7) y `Tema`, `Titulo`, `Parrafo` y `Boton` (sus T27 y T28). El botón de Google es su única acción hasta T35, que le suma el correo y el código.
- [ ] T29 «Su cuenta»: nombre, correo y, si lo tiene, el nombre de su negocio; y Salir. Necesita: T28. Cumple: RF-TAL-28, EX-18.
  Hecho cuando: las pruebas de jest-expo de los casos 12 y 15 del plan pasan en la pantalla: con la cuenta de un negocio, «Su cuenta» muestra su nombre; con dos negocios y con ninguno, no muestra nada.
  (Cambio del 23-dic-2026) DR respondió ese día que la app todavía no deja elegir el negocio a quien trabaja en dos o más: vale lo de arriba.
- [ ] T30 La capa de actualizar, que no desmonta la pantalla y abre la tienda, y la marca de primera vez del iPhone. Necesita: T24, T25. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba de jest-expo del caso 11 del plan pasa con lo escrito intacto en la pantalla de prueba, y la de «sin la marca, la app cierra la sesión que encuentra».
  (Cambio del 23-dic-2026) La capa y su pantalla de prueba esperan a `paquetes/ui-movil`, de donde salen su botón y su campo (las T28 y T29 de «Tema y componentes de la app»). La marca de primera vez del iPhone, no.
- [ ] T31 Los cinco flujos de Maestro (entra, sigue dentro, Salir, Google caído, app vieja), con capturas en claro y en oscuro, y `revisar-tienda` frena una versión para las tiendas con el Google falso. Necesita: T6, T28, T29, T30. Cumple: RF-TAL-28, EX-18.
  Hecho cuando: en su solicitud el trabajo «App en Android» corre los cinco flujos y el informe por ola los muestra, y corridos en el simulador de iPhone de una Mac del equipo pasan, con el resultado en «Cómo se comprobó».
  (Cambio del 23-dic-2026: decía «lanzados a mano pasan en el simulador de iPhone». Ya no se lanzan en GitHub: se corren en una Mac, como dice la decisión 8 de «La app arranca».) Espera el punto 8 de «Lo que todavía no se sabe» del plan: quién arranca en GitHub el servidor de prueba que piden los flujos, y cómo suben las capturas. Las capturas en oscuro esperan la T39 de «Tema y componentes de la app», que trae cómo pedirlas. (Cambio del 29-dic-2026) Esta tarea suma la corrida de Talento en oscuro y con la letra al máximo, y la lista de corridas dice de qué app es cada una: una corrida con etiqueta falla en la app que no tenga flujos con ella. `herramientas/revisar-tienda.ts` prohíbe hoy los textos de Talento a toda app: con esta tarea, lo prohibido se dice por app.

## S3, la entrada con el correo y un código

(Parte nueva del 23-dic-2026, por decisión de DR, escrita después de su
aprobación.) Reusa todo lo de R47 (`../r47-entrar-con-el-correo/`): su tabla
de códigos, su correo, sus números, sus reglas y sus textos. Aquí va solo el
lado de la app. Sus pruebas nombran RF-TAL-28 y RF-TAL-55.

- [ ] T32 La entrada de la app sirve el código de R47: pedir, comprobar y decir el nombre, y `GET /api/entrada`, en la instancia de la app, con la sesión de medio `app` y sin `Set-Cookie`. El Google que llega después vale igual para el pase de la app. Necesita: T15. Cumple: RF-TAL-28, RF-TAL-55.
  Hecho cuando: las pruebas de los casos 16, 17, 18 y 19 del plan pasan en el servidor, y ninguna respuesta de la app trae `Set-Cookie`.
  (Nueva el 23-dic-2026.) Espera de R47 sus tareas T10 y T16 a T21: del código a la sesión, sus rutas y el Google que llega después. Y espera el punto 9 de «Lo que todavía no se sabe» del plan: qué ata en la app el código al teléfono que lo pidió, que en la web es una cookie. Se une antes que T43 de R47, que enciende el envío, o después: sin envío, la entrada con el correo queda apagada también en la app.
- [ ] T33 `paquetes/cliente-movil` pide el código, lo comprueba y dice el nombre, lleva lo que ata el código a ese teléfono como lo decida el punto 9 del plan, y entiende las respuestas de R47: cuántos intentos quedan, cuánto esperar, vencido y el envío apagado. Necesita: T24, T32. Cumple: RF-TAL-28, RF-TAL-55, EX-04.
  Hecho cuando: las pruebas de jest-expo «pide, comprueba y entra», «al volver a la app sigue en el paso del código» y «con el envío apagado no ofrece el correo» pasan.
  (Nueva el 23-dic-2026.) Espera el punto 9 del plan, como T32.
- [ ] T34 En `paquetes/ui-movil`, los pares de `CampoDeCodigo`, `Separador` y la espera del `Boton`. Necesita: T27. Cumple: RF-TAL-28, EX-10, EX-17, EX-18.
  Hecho cuando: la prueba de la misma lista pasa con los tres, y cada uno tiene su historia en claro y en oscuro.
  (Nueva el 23-dic-2026.) Espera de R47 sus tareas T30 y T31, que dejan las recetas y el lado de la web y empiezan con R25 en `main`. De «Tema y componentes de la app» espera lo mismo que T27, más su `CampoDeTexto` (su T29), para el correo y el nombre. La espera se le suma al `Boton` que ese plan deja en `ui-movil` (su T28).
- [ ] T35 Los tres pasos en la pantalla de entrada: el correo, debajo del botón de Google; el código; y el nombre, la primera vez. Con sus errores, con volver sin perder lo escrito y con el aviso a quien llega con un Google que no asegura su correo. Los textos son los de R47. Necesita: T28, T33, T34. Cumple: RF-TAL-28, RF-TAL-55, EX-04, EX-10, EX-18.
  Hecho cuando: las pruebas de jest-expo de los casos 16 a 19 del plan pasan en la pantalla, y la de «un solo botón principal en cada paso».
  (Nueva el 23-dic-2026.) Espera de R47 su tarea T32, que escribe esos textos y empieza con R25 en `main`, y el punto 10 del plan: dónde viven para que la web y la app lean los mismos.
- [ ] T36 El flujo de Maestro «entra con su correo y un código», con el correo falso de `paquetes/correo`. Necesita: T31, T35. Cumple: RF-TAL-28, RF-TAL-55, EX-18.
  Hecho cuando: en su solicitud el trabajo «App en Android» corre el flujo y el informe por ola lo muestra, y corrido en el simulador de iPhone de una Mac del equipo pasa, con el resultado en «Cómo se comprobó».
  (Nueva el 23-dic-2026.) Espera el punto 8 del plan: el servidor de prueba de los flujos tiene que dejar leer el código que salió.

## S4, los documentos y las personas

- [ ] T37 `arquitectura/modulos/identidad.md`, `empleo.md`, `arquitectura/talento/CLAUDE.md`, los principios 1 y 7 de `RF-TAL.md` y `propuestas/talento.md` dicen lo que hace el código. Necesita: T31, T36. Cumple: RF-TAL-28.
  Hecho cuando: la revisión de reglas del proyecto no encuentra nada y `pnpm verificar` pasa.
  (Cambio del 23-dic-2026: era T32, y suma T36 a lo que necesita.)
- [ ] T38 La prueba con cinco personas que buscan trabajo, con el Google de verdad en un Android y en un iPhone, y el tiempo de abrir la app medido en el aparato de referencia. Necesita: T31, T36. Cumple: RF-TAL-28, EX-20.
  Hecho cuando: al menos cuatro de cinco entran solas, anotado sin datos de nadie en la solicitud de S4, con el tiempo medido.
  (Cambio del 23-dic-2026: era T33, decía «en la solicitud de S3» y suma T36 a lo que necesita.) Son personas de fuera del equipo que entran a Talento de verdad: esperan lo que `../../propuestas/talento-ensayo-de-salida.md`, «Cuándo se hace», pide antes de la primera (lo legal, la primera entrega de R21 y la copia de cada noche), y su alta permitida. Prueban las dos formas de entrar si el envío de correos ya está encendido; si no, con Google.
