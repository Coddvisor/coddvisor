# R16 Entrar en la app del teléfono: las tareas

Autor: DR
Fecha: 2026-12-15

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

Las tareas de `plan.md`, en cuatro solicitudes y en este orden: S0, el taller;
S1, el servidor y la base; S2, la app; S3, los documentos y la prueba con
personas. Ninguna empieza antes de que estén unidos los cimientos de la app
(«La app arranca» S2 y S3, y «Tema y componentes de la app»). El arreglo que
apaga el pase de Google suelto en la web ya está hecho (plan, «Antes de esta
ronda»; cambio del 20-dic-2026, a aprobar por la fundadora). Cada
tarea empieza por su prueba, que nombra RF-TAL-28. Si el ensayo de T1 cambia
algo del plan, se vuelve a `/planear` en modo cambio antes de seguir.

## S0, el taller

- [ ] T1 El ensayo, en `bench/`, fuera del sistema: el módulo de Credential Manager y el de GoogleSignIn 9 compilan con Expo 58 y React Native 0.88; el pase de Android y el del iPhone traen el nonce que se les dio; qué `aud` trae el del iPhone; y si la puerta de Supabase y el repartidor dejan pasar `Authorization` y el encabezado de la app. Cumple: RF-TAL-28.
  Hecho cuando: `bench/r16-ensayo.md` responde las cuatro preguntas con lo que se vio en un Android y en un iPhone, y dice si el plan cambia.
- [ ] T2 `PIDEN_SU_REQUERIMIENTO` suma `aplicaciones/talento-movil/` y los paquetes solo de Talento (principio 1). Cumple: RF-TAL-28.
  Hecho cuando: la prueba «una prueba de la app de Talento sin RF-TAL es una falta» pasa, con su caso de control.
- [ ] T3 Las reglas de Biome y de dependency-cruiser de lo propio del teléfono valen para `aplicaciones/talento-movil`, y dejan a `paquetes/google-movil` y `paquetes/cliente-movil` usar Expo. Cumple: RF-TAL-28, EX-17.
  Hecho cuando: la prueba «lo del teléfono queda en su lugar» rechaza sus casos de control también en la carpeta de Talento.
- [ ] T4 La lista de apps del teléfono, como función pura de `herramientas/`: qué apps hay, su huella y dónde dejan sus resultados. Cumple: RF-TAL-28.
  Hecho cuando: la prueba «con dos apps, cada una tiene su huella y su archivo de resultados» pasa, y su contraria con una sola app también.
- [ ] T5 `turbo.json` y el trabajo «App en Android» de `cimientos.yml` recorren la lista de apps, cada una con su compilación guardada y sus flujos. Necesita: T4. Cumple: RF-TAL-28.
  Hecho cuando: la prueba que lee el flujo comprueba que corre los flujos de cada app que cambió, y en la solicitud S0 el trabajo dice que no hay app de Talento que probar.
- [ ] T6 `app-iphone.yml` recorre la misma lista. Necesita: T4. Cumple: RF-TAL-28.
  Hecho cuando: la prueba que lee el flujo comprueba las dos apps, y lanzado a mano en la rama de S0 dice que no hay app de Talento que probar.

## S1, el servidor y la base

- [ ] T7 Migración nueva: `control.sesion.medio` (`web` o `app`, de fábrica `web`), con su comentario y sus permisos; `identidad.revisar_sesion_del_sistema` no deja cambiar el medio y corta `vence_en` de la app a los días de la regla; la fila `identidad.dias_de_sesion_de_la_app` con 90. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de la base «una sesión no cambia de medio» y «la base corta una sesión de la app de más de 90 días» pasan, y `pnpm foto` rehízo la foto del esquema.
- [ ] T8 En la misma migración, `identidad.olvidar_cuenta` cierra siempre las sesiones de la app, también las de quien es o fue integrante. Necesita: T7. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de la base «olvidar a una integrante cierra sus sesiones de la app» pasa.
- [ ] T9 En la misma migración, `control.entrada_por_dia` e `identidad.contar_entrada` suman el medio y los resultados `sin_alta`, `cuenta_ya_existe`, `pase_invalido` y `actualizar`, sin persona. Necesita: T7. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de la base «la cuenta del día separa la web de la app y no guarda a nadie» pasa.
- [ ] T10 `modulos/identidad/servidor/verificar-pase.ts`: emisor, firma RS256 con las llaves guardadas según su `Cache-Control`, `aud`, `azp` de la app de Talento, `exp`, `iat` de menos de 1 hora y nonce obligatorio. Cumple: RF-TAL-28.
  Hecho cuando: la prueba «un pase vencido, viejo, de otro `aud`, del ERP o sin nonce no se acepta» pasa, y otra comprueba que las llaves se piden una vez mientras valen.
- [ ] T11 `modulos/identidad/contratos/app.ts`: `EntradaDeLaApp` v1 y las claves de error de la app, con sus textos en el catálogo. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba del contrato pasa y la prueba de textos encuentra cada clave en `es-PE`.
- [ ] T12 `POST /api/app/entrada` en `modulos/identidad/servidor/rutas-de-la-app.ts`: el nonce, guardado resumido en `control.verificacion` por 10 minutos, gastado con un solo `update`, con el freno por dirección. Necesita: T7, T11. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas «un nonce se gasta una sola vez, también con dos pedidos a la vez» y «un nonce de más de 10 minutos no sirve» pasan.
- [ ] T13 El adaptador filtra y sella por `medio`, y `medio` entra en lo que solo pone la base. Necesita: T7. Cumple: RF-TAL-28.
  Hecho cuando: la prueba «el adaptador de la app no ve una sesión de la web, ni al revés» pasa.
- [ ] T14 La entrada de la app en `autenticacion.ts`: `/api/app/auth`, el plugin `bearer` con firma, la duración de la regla renovada a lo más una vez al día, solo con pase y sin `Set-Cookie`. Necesita: T10, T13. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de los casos 1, 7 y 14 del plan pasan: nace solo la cuenta, ninguna respuesta de `/api/app/*` trae `Set-Cookie`, y la base no guarda el pase ni el token.
- [ ] T15 `aplicaciones/servidor/src/app.ts`, `talento.ts` y `entorno.ts`: las dos instancias, quién lee la sesión según el pedido (400 con cookie y bearer a la vez), la revisión del origen y los clientes de Google de Android y de iOS. Necesita: T14. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de los casos 2, 3, 4, 5 y 6 del plan pasan, también «la web y el sistema rechazan todo pase suelto».
- [ ] T16 La sesión de la app entra al único negocio vigente de la cuenta, como la de la web. Necesita: T15. Cumple: RF-TAL-28.
  Hecho cuando: la prueba del caso 15 del plan pasa en el servidor: `GET /api/cuenta` con la sesión de la app (con `Authorization`), con un negocio, lo trae y lo anota en la sesión; con dos, ninguno. (Cambio del 20-dic-2026: la web ya lo hace, #538, y quien tiene dos o más lo trata R24; esta tarea solo lo comprueba y lo ajusta para la sesión de la app.)
- [ ] T17 `version-minima-de-las-apps.json` y la puerta que responde 426 con `talento.app.actualizar` antes de leer la sesión; la prueba de que solo sube frente a `main` y no pasa de la última publicada. Necesita: T15. Cumple: RF-TAL-28.
  Hecho cuando: la prueba del caso 11 del plan pasa en el servidor, y la de la versión frena una que baja.
- [ ] T18 Salir, dos teléfonos, Olvidarme y los 90 días, de punta a punta en el servidor. Necesita: T8, T15. Cumple: RF-TAL-28.
  Hecho cuando: las pruebas de los casos 8, 9, 10 y 12 del plan pasan en el servidor.
- [ ] T19 `/__prueba/pase` en el servidor de prueba, con el Google falso, y la respuesta 503 `google_no_responde` sin las llaves de Google. Necesita: T14. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba del caso 13 del plan pasa en el servidor, y la prueba de `revisar-tienda` del servidor no encuentra `/__prueba/` en producción.

## S2, la app

- [ ] T20 `paquetes/google-movil`: la interfaz, la lista cerrada de errores y la versión falsa. Necesita: T1. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de jest-expo «cada error del módulo es uno de la lista» pasa con la versión falsa.
- [ ] T21 `google-movil` en Android, con Credential Manager, `setServerClientId` y `setNonce`. Necesita: T20. Cumple: RF-TAL-28.
  Hecho cuando: compila en el trabajo «App en Android» y, a mano en un Android, devuelve un pase con el nonce dado.
- [ ] T22 `google-movil` en iPhone, con GoogleSignIn 9 o más nuevo y nonce propio. Necesita: T20. Cumple: RF-TAL-28.
  Hecho cuando: compila en `app-iphone.yml` y, a mano en un iPhone, devuelve un pase con el nonce dado.
- [ ] T23 `paquetes/cliente-movil`: el token en el almacén protegido con `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, los encabezados de la app y de su versión, y los pedidos sin cookies. Cumple: RF-TAL-28.
  Hecho cuando: la prueba de jest-expo del caso 7 del plan pasa: el token solo vive en el almacén protegido.
- [ ] T24 `cliente-movil`: el 401 que borra la sesión y vuelve a la entrada, el 426 que abre la capa de actualizar, sin red, y Salir sin red con «por cerrar». Necesita: T23. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: las pruebas de jest-expo de los casos 9, 11, 12 y 13 del plan pasan en el cliente.
- [ ] T25 El esqueleto de `aplicaciones/talento-movil`: `app.config.ts` con `com.coddvisor.talento` y «Talento» bajo el ícono, Expo Router, la variante de pruebas con el Google falso, sus tareas de Turbo y su `CLAUDE.md`. Necesita: T2, T3, T5. Cumple: RF-TAL-28, EX-17.
  Hecho cuando: `pnpm verificar` revisa los tipos y las pruebas de la app, y la prueba «la app de Talento no nombra ningún país» pasa.
- [ ] T26 `paquetes/textos`: la entrada `talento-movil` y las claves `talento.app.*` en `catalogo/es-PE/talento.json`, revisadas con la skill `textos`. Necesita: T11. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba «la entrada de la app de Talento no trae textos del ERP» pasa, y cada error dice qué hacer.
- [ ] T27 Lo que falte en `paquetes/ui-movil`, con su par en `ui-web`: el botón de Google con su logo oficial, el marco de la entrada, el aviso de error, la tarjeta y la lista de datos. Cumple: RF-TAL-28, EX-17, EX-18.
  Hecho cuando: la prueba de paridad entre `ui-movil` y `ui-web` pasa, y cada componente tiene su historia en claro y en oscuro.
- [ ] T28 La pantalla de entrada: título, línea y el botón de Google, única acción; los errores con su texto y el mismo botón para reintentar. Necesita: T20, T24, T25, T26, T27. Cumple: RF-TAL-28, EX-04, EX-10, EX-18.
  Hecho cuando: las pruebas de jest-expo de los casos 3, 4 y 13 del plan pasan, y la de «un solo botón».
- [ ] T29 «Su cuenta»: nombre, correo y, si lo tiene, el nombre de su negocio; y Salir. Necesita: T28. Cumple: RF-TAL-28, EX-18.
  Hecho cuando: las pruebas de jest-expo de los casos 12 y 15 del plan pasan en la pantalla: con la cuenta de un negocio, «Su cuenta» muestra su nombre; con dos negocios y con ninguno, no muestra nada.
- [ ] T30 La capa de actualizar, que no desmonta la pantalla y abre la tienda, y la marca de primera vez del iPhone. Necesita: T24, T25. Cumple: RF-TAL-28, EX-04.
  Hecho cuando: la prueba de jest-expo del caso 11 del plan pasa con lo escrito intacto en la pantalla de prueba, y la de «sin la marca, la app cierra la sesión que encuentra».
- [ ] T31 Los cinco flujos de Maestro (entra, sigue dentro, Salir, Google caído, app vieja), con capturas en claro y en oscuro, y `revisar-tienda` frena una versión para las tiendas con el Google falso. Necesita: T6, T28, T29, T30. Cumple: RF-TAL-28, EX-18.
  Hecho cuando: en la solicitud S2 el trabajo «App en Android» corre los cinco flujos y el informe por ola los muestra, y lanzados a mano pasan en el simulador de iPhone.

## S3, los documentos y las personas

- [ ] T32 `arquitectura/modulos/identidad.md`, `empleo.md`, `arquitectura/talento/CLAUDE.md`, los principios 1 y 7 de `RF-TAL.md` y `propuestas/talento.md` dicen lo que hace el código. Necesita: T31. Cumple: RF-TAL-28.
  Hecho cuando: la revisión de reglas del proyecto no encuentra nada y `pnpm verificar` pasa.
- [ ] T33 La prueba con cinco personas que buscan trabajo, con el Google de verdad en un Android y en un iPhone, y el tiempo de abrir la app medido en el aparato de referencia. Necesita: T31. Cumple: RF-TAL-28, EX-20.
  Hecho cuando: al menos cuatro de cinco entran solas, anotado sin datos de nadie en la solicitud de S3, con el tiempo medido.
