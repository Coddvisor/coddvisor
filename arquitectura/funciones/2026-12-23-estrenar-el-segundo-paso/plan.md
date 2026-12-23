# Plan de «Estrenar el segundo paso»

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Es el plan de la primera entrega. La segunda, el correo (punto 9 de la especificación), se suma
después en modo cambio, sobre `paquetes/correo` y la bandeja que hace R44 de Talento.

Lo preparó el subagente `arquitecto`. Ensayó con el Better Auth instalado (1.7.30) y el Google
falso del repositorio que la prueba de quién es funciona sin una pieza aparte. Lo demás lo leyó
en el código; lo que supone está al final de «Riesgos».

Todo es del módulo `identidad`. La tabla de dependencias no cambia, `empleo` solo suma una fase a
su trabajo `anonimizar_vencidos`, y nada baja al teléfono.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| `control.segundo_paso` suma `confirmada_en`, `vale_desde`, `aviso_hasta`, `quitada_en` y `quitada_por`. La clave queda vacía solo en una app quitada, y una quitada no vuelve | `paquetes/base/migraciones-talento-comunidad/` | RF-NEG-15, RF-TAL-16 |
| `control.prueba_de_quien_es`: sesión nueva (una prueba por sesión), sesión de antes, motivo (`preparar_app` o `pedir_ayuda`), vencimiento, cuándo se gastó y en qué app | La misma | RF-NEG-15 |
| `control.caso_de_la_app`: app, motivo, quién lo abrió, situación (`abierto`, `quitada`, `dejada`, `olvidada`), quién lo resolvió. Uno abierto por app | La misma | RF-NEG-15, RF-TAL-25 |
| `control.confirmacion_de_la_app`: app, sistema, quién confirmó (vacío si fue el flujo) y cuándo | La misma | RF-NEG-15, RF-TAL-06, RF-TAL-25 |
| `identidad.acceso_dado`, un **libro** por negocio: quién lo recibió, quién lo dio, con qué app y cómo (invitación, cambio de rol o reactivación) | La misma | RF-NEG-15, RF-TAL-18 |
| Siete plazos en `identidad.regla` (10 minutos, 48 horas, 7 días, 30 días, 2 veces, 2 días, 2 años) y la parte `apps` para quien administra | La misma | RNF-CFG-01, RF-TAL-25 |
| Las puertas de la base (abajo) y la lista cerrada `PUERTAS_QUE_DAN_ACCESO` | La misma y `paquetes/base/verificador.ts` | RF-NEG-05, RF-NEG-12, RF-TAL-18 |
| La prueba con Google: ganchos de Better Auth | `modulos/identidad/servidor/autenticacion.ts` | RF-NEG-15 |
| Las rutas | `modulos/identidad/contratos/` y `modulos/identidad/servidor/rutas-de-la-app.ts` (nuevo, sale de `rutas.ts`) | RF-NEG-15, EX-04 |
| El aviso arriba, preparar, «Comprobar que es la mía», «No fui yo», las tres salidas y la tarjeta en Mi cuenta | `aplicaciones/talento/src/piezas/app-de-codigos.tsx`, `rutas/{raiz,integrantes,equipo,cuenta,abrir-negocio}.tsx`, `regreso.ts`; `Marco` suma un hueco `aviso` | RNF-USA-01, EX-04, EX-19 |
| El panel: apps por confirmar y casos | `aplicaciones/talento/src/rutas/equipo/` | RF-TAL-06, RF-TAL-25 |
| El guion y el flujo del administrador del repositorio | `aplicaciones/servidor/src/app-del-equipo.ts` y `.github/workflows/app-del-equipo.yml` | RF-NEG-15, RF-TAL-06 |
| La alarma, en la vigía de cada día | `aplicaciones/servidor/src/vigia.ts` | RF-NEG-15 |
| El inventario | `arquitectura/consultas/datos-personales.json` | RNF-PRI-06 |

### Dónde vive la situación

No se guarda: la dice una sola función, `identidad.app_de(cuenta)`, y todas las puertas la usan.

| Situación | De dónde sale, en este orden |
|---|---|
| En un caso | La app tiene un caso `abierto` |
| No tiene | No hay app viva, o falta su primer código |
| Espera | Tiene primer código, y `vale_desde` está vacío o no llegó |
| Vale | `vale_desde` ya pasó |

Lo que la base impide:

- Dos apps vivas en una cuenta (el índice `segundo_paso_uno_por_cuenta` ya existe).
- Dos casos abiertos.
- Un caso sobre una app que espera.
- Una app quitada con su clave o con un caso abierto.
- Mover `vale_desde` una vez puesto.

### La lista cerrada de puertas que dan acceso

| Puerta | Qué revisa |
|---|---|
| `identidad.invitar`, `cambiar_rol`, `cambiar_situacion` hacia activa | `exigir_permiso` llama a `exigir_app_que_vale` con quien actúa |
| `identidad.aceptar_invitacion` y `ver_invitacion` | Quien invitó no está en un caso, y la app con que invitó no se quitó (dentro de `puede_dar`) |
| `identidad.pedir_acceso` y `decidir_pedido` al aceptar | La app de quien actúa vale |
| `identidad.responder_pedido` al aceptar | La app propia ya dio su primer código y no está en un caso; quien pidió y quien decidió tampoco |
| `identidad.confirmar_app` y `resolver_caso` | `exigir_codigo_del_equipo`: un código en ese momento |
| R44: invitar, enviar otra vez, cambiar rol, devolver; y aceptar | `exigir_codigo_del_equipo`; al aceptar, lo mismo que una invitación de negocio: quien invitó no está en un caso, y la app con que invitó no se quitó |
| Las que vienen: ceder el principal, reconocer a alguien de una ficha, vincular un aparato, pasar un negocio (RF-TAL-38), dar el sistema a un negocio | La máquina las frena hasta que digan cuál de las dos revisiones usan |

**No dan acceso a otro:** abrir un negocio, sumar un local, encender un módulo, cancelar, suspender y dar de baja. **Exentos:** migraciones y flujos revisados.

La prueba recorre toda función que escribe `identidad.{membresia,asignacion,invitacion}` o `control.{equipo_coddvisor,pedido_de_acceso,alta_permitida,sistema_del_negocio}`. Si no está en la lista, falla.

### Rutas

- `POST /api/auth/sign-in/social` (ya existe), con `additionalData: { probar: "preparar_app" | "pedir_ayuda" }`.
- `POST /api/cuenta/segundo-paso/app` y su par `/api/equipo/…` (ya existen): ahora piden la prueba.
- `POST /api/cuenta/segundo-paso/comprobar` y `/no-fui-yo` (con el `appId` que se vio).
- `POST /api/cuenta/segundo-paso/ayuda`, `GET /accesos` y `POST /accesos/{negocio}/{integrante}/quitar`.
- `GET /api/equipo/apps` y `POST /api/equipo/apps/{app}/confirmar` (`opId`, `codigo`, `esSuya`).
- `GET /api/equipo/casos-de-apps`, `POST /{caso}/ruc` y `POST /{caso}/resolver`.
- `GET /api/cuenta` suma `appDeCodigos`, un campo opcional.
- Las rutas nuevas entran en `LIBRES_DE_IDENTIDAD` (`modulos/identidad/servidor/pestana.ts`).

### Códigos de error: CV360 a CV369

R44 usa CV350 a CV359, y no encontré CV36x en las 80 ramas más recientes.

| Código | Qué dice |
|---|---|
| CV360 | No tiene app que sirva |
| CV361 | Espera (con la fecha) |
| CV362 | En un caso |
| CV363 | La prueba falta, venció o ya se usó |
| CV364 | La app ya vale: «No fui yo» llegó tarde |
| CV365 | La app cambió mientras tanto |
| CV366 | Falta que otra persona la confirme |
| CV367 | Es lo propio |
| CV368 | Invitación en pausa |
| CV369 | Caso ya resuelto |

### Qué puede cambiar el negocio

Nada. El aislamiento, los permisos graves y el segundo paso no se vuelven configurables (skill `personalizacion`). Tampoco es una traba que la tienda prenda: cuida la cuenta.

## Decisiones

1. **Vive solo en la base de Talento por ahora.** Se decidió: la migración va en
   `migraciones-talento-comunidad/`, con su línea en `DERIVA_PERMITIDA` por cada diferencia,
   porque la regla 6 de BD-15 no deja que una migración común llene tablas de las cuentas. Se
   descartó: cambiar ahora esa regla, que adelantaría la decisión 5 de
   `../../propuestas/la-ficha-entre-las-dos-bases.md`, sin aprobar. Se rompe si: alguien abre el
   sistema sin traer esto. Una prueba de la base del ERP lo deja dicho. Esa base todavía no
   existe.
2. **R44 enciende las invitaciones con las solicitudes 1 a 5** (FA, 23-dic-2026). Se decidió: con
   ellas el hueco ya está cerrado. Se descartó: esperar las siete, 17 tareas más. Se rompe si:
   alguien del equipo pierde su celular antes de la solicitud 6. Un administrador del repositorio
   le quita la app por el flujo.
3. **La alarma suena en la revisión de cada día** (FA, 23-dic-2026). Se decidió: la vigía que hoy
   mira el padrón falla si hay algo, GitHub avisa por correo, y el registro, que es público, dice
   solo cuántos. Se descartó: un flujo cada hora, otro proceso que cuidar; y esperar al correo,
   porque hasta entonces nadie se enteraría. Se rompe si: pasa algo justo después de la revisión.
   Se sabe al día siguiente, dentro de las 48 horas.
4. **La situación se deduce.** Se descartó: guardarla en una columna, porque pasar de «espera» a «vale» pediría un trabajo que puede fallar. Se rompe si: una puerta lee las columnas directo; lo cuida la prueba de la lista.
5. **La fecha prometida se guarda una vez.** `vale_desde` se fija al dar el primer código o, si la cuenta aún no da accesos, la primera vez que `identidad.mi_app` ve que ya puede. Se descartó: calcularla siempre, porque cambiar 48 por 72 invalidaría apps que ya valían. Se rompe si: una migración le da un permiso grave a otro rol; la espera empieza en su siguiente entrada.
6. **La prueba va en Better Auth, no en una ruta aparte.**
   - Un gancho `before` en `/sign-in/social` lee la sesión y guarda la cuenta y la sesión con `addOAuthServerContext`, que el navegador no puede falsificar. Suma `login_hint` y `prompt=select_account`.
   - `session.create.before` rechaza con `otro_google` si vuelve otra cuenta. `user.create.before` también, para que un Google desconocido no deje una cuenta.
   - `session.create.after` llama a `identidad.anotar_prueba`, que en una operación anota la prueba, copia el negocio activo y cierra la sesión de antes.
   - Se descartó: `freshAge` de la librería, porque una sesión reciente no es una prueba de un solo uso. Se rompe si: una versión nueva cambia esos ganchos; lo frenan sus pruebas.
7. **La clave se muestra una sola vez.** Si la respuesta se pierde, Rosa prueba otra vez quién es. Se descartó: devolverla al repetir, porque quien tuviera la sesión la copiaría. Se rompe si: la red falla seguido; cuesta otro toque de Google.
8. **Dar un acceso y abrir un caso van en fila.** Quien da toma compartido el candado `segundo_paso|cuenta`; abrir un caso o quitar la app lo toma entero.
   - Orden: persona, integrantes del negocio, operación, filas, `segundo_paso|cuenta`.
   - `exigir_permiso` y `puede_dar` dejan de ser `STABLE`: si no, tras la espera no verían el caso.
   - Se rompe si: una puerta los toma en otro orden; lo buscan las carreras.
9. **La pausa y la cancelación se leen de la app de quien invitó.** Al quitarla, además, se cancelan las invitaciones y se vacían sus correos. Se rompe si: quien fue invitado lee «ya no vale» y la bota; por eso la pausa tiene su texto y no nombra el caso.
10. **«Con qué app se dio» se anota desde la solicitud 6.** Lo de antes se rellena, porque cada cuenta tuvo una sola app. Se descartó: deducirlo siempre, porque una reactivación no deja quién la hizo.
11. **La confirmación es de esa app y de esa estancia en el equipo.** Cambiar de rol no la pide otra vez; salir y volver sí, como dice R44. Se rompe si: R44 deja un hueco entre la fila que cierra y la que abre; tienen que llevar la misma hora.
12. **`identidad.exigir_codigo_del_equipo(p_paso bigint)` es una sola.** La crea quien llegue primero, y el otro la reemplaza. Se rompe si: las dos rondas la crean con otra firma.
13. **Resolver tiene tres respuestas,** también en el guion del administrador desde la solicitud 3: dejarla, quitarla porque cambió de celular, o quitarla porque no era suya. Solo la última cierra el acceso del equipo que se aceptó con ella. Lo dice quien revisa, no quien abrió el caso, que pudo ser Luis.
14. **Los 2 años tienen un solo reloj: `quitada_en`.** Valen para la app, sus casos y sus confirmaciones. `nucleo.sellar_fila_de_control` no deja vaciar `creado_por`, así que estas tablas llevan sellos sin quién (excepción a BD-09, como `control.lectura_del_equipo`).
15. **Al restaurar una copia.** La app quitada y el caso abierto son un tipo más de `control.acceso_retirado`, de R21.
    - Se vuelve a quitar la app, o se abre otra vez el caso, y la cuenta queda detenida.
    - Un caso que se había dejado sin quitar también se reabre: el equipo lo mira otra vez.
    - Se rompe si: R21 no está; mientras tanto nadie restaura con ese flujo.
16. **Primero se suma, después se exige.** La base entra sin cerrar nada. La web nueva llega con el cierre de la puerta vieja, que en esos minutos responde «intente de nuevo». El panel exige la confirmación en su propia solicitud, cuando todo el equipo ya la tiene. Se rompe si: la solicitud 5 se une antes de T46; el panel queda cerrado para todos.

## Las solicitudes

| # | Qué trae | Qué se puede usar al unirla | R44 |
|---|---|---|---|
| 1 | La base | Una app nueva ya espera 48 horas | Sí |
| 2 | Estrenar | Preparar con Google, el aviso y «No fui yo» | Sí |
| 3 | Confirmar | El panel confirma apps, todavía sin exigirlo | Sí |
| 4 | El flujo | Un administrador del repositorio confirma o quita | Sí |
| 5 | El panel lo exige | Sin confirmar no se entra | Sí |
| 6 | Los casos | Recuperar la app, y ver a quién se le dio acceso | No |
| 7 | Olvidar, plazos y copias | Nada a la vista | No |

La 4 va aparte porque `.github/workflows/` no puede ir con código (`PROTEGIDOS`, en `herramientas/plan-en-la-solicitud.ts`).

### Para no chocar con R44

- **Migraciones:** `20270116…` y `20270117…` para las solicitudes 1 a 5. R44 empieza en `20270118`, y una rama abierta de R21 usa `20270115…`. Las 6 y 7, desde `20270125…`. Son lugares apartados: si otra ya se unió con una fecha mayor, se pone una nueva al unir, porque la base solo acepta fechas que avanzan. La segunda en unirse rehace sellos y fotos.
- **Su T5** usa `exigir_codigo_del_equipo`.
- **Su T28 y su T36** quedan hechas en lo que tocan nuestras T18 y T26.
- **Su T19** pone un flujo, que va en su propia solicitud. Ya se anotó en sus tareas.
- **Su T45** recorre también la lista `PUERTAS_QUE_DAN_ACCESO`.

### Para no chocar con R47, «Entrar con el correo y un código»

- **Probar quién es sin Google.** R47 deja que nazca una cuenta con un código al correo. Esa persona prueba quién es con otro código, pedido solo para eso: el de entrar no sirve. Lo suma la que llegue segunda: esta función en T17, si R47 ya está en `main`; si no, R47 en su solicitud 3. Sin eso, quien no usa Google no podría preparar su app ni sumar gente.
- **`portero.abrir_equipo_de`** la cambian las dos: R47 exige haber entrado con Google, y nuestra T47, que otra persona haya confirmado la app. La que llegue segunda conserva las dos condiciones.
- **`modulos/identidad/servidor/autenticacion.ts` y `vigia.ts`** también los tocan las dos. Cada una suma lo suyo, y corre las pruebas de la otra.

## Pruebas

Cada una nombra RF-NEG-15. «Base» es `paquetes/base/pruebas/`; «Identidad», `modulos/identidad/pruebas/`; «Servidor», `aplicaciones/servidor/pruebas/`; «Carreras», su carpeta `carreras/`; «Web», `aplicaciones/talento/pruebas-e2e/`.

| Caso de RF-NEG-15 | Prueba |
|---|---|
| Anotar sin probar quién es: dueña, equipo y pedido | Base `app-prueba`, Servidor `estrenar-la-app`, Base `responder-pedido` |
| Con el Google de otra persona | Identidad `probar-quien-es`, Web `app-de-codigos` |
| Prueba de hace 11 minutos, usada, o desde la sesión de antes | Base `app-prueba`, Identidad `probar-quien-es` |
| Lunes, martes no, miércoles sí; también en una cuenta nueva | Base `app-espera`, Servidor `estrenar-la-app` |
| Mientras espera: publica y quita accesos; vender y cobrar no pasan por estas puertas | Base `app-espera` y `puertas-que-dan-acceso` |
| «No fui yo», y la segunda vez | Base `app-no-fui-yo`, Servidor `vigia` (en `carreras/`), Web `app-de-codigos` |
| Nadie esconde el aviso; dice si hubo otra app | Base `app-espera`, Web `app-de-codigos` |
| Tenía app desde antes de tener negocio | Base `app-espera` |
| Equipo sin confirmar, uno mismo, «No fue él» | Base `app-confirmar`, Servidor `equipo-confirma-apps`, Web `equipo-confirma-apps` |
| Confirmada que espera no confirma, no resuelve ni da | Base `app-confirmar` y `app-casos` |
| Perdió su celular | Base `app-casos`, Servidor y Web `casos-de-apps` |
| Con un caso abierto nadie da ni acepta; repetir no cambia nada | Base `app-casos`, Carreras `casos-a-la-vez` |
| Quien resuelve solo quita o deja, nunca lo suyo; cierra el acceso | Base `app-casos`, Servidor `casos-de-apps` |
| A quién se le dio acceso, y a nadie de otra tienda | Base `app-accesos-dados`, Web `casos-de-apps` |
| Cuenta olvidada | Base `app-olvidar-y-vaciar` |
| Copia restaurada | Base `volver-a-olvidar` (de R21) y su ensayo |
| App de antes: vale, 7 días de aviso; sin primer código se quita | Base `app-de-antes` |
| Código bloqueado, y aun así «No fui yo» o pedir ayuda | Base `app-no-fui-yo` y `app-casos` |
| Google no responde | Identidad `probar-quien-es` |
| Dos apps a la vez | Carreras `app-de-codigos-a-la-vez` |

**Los demás códigos:**

- RF-NEG-05 y RF-TAL-18: `integrantes.test.ts` (base y servidor) sigue pasando.
- RF-NEG-12: `responder-pedido.test.ts` y `decidir-pedido.test.ts`.
- RF-TAL-06: `portero-del-equipo-con-sistema.test.ts`.
- RF-TAL-25: `panel-del-equipo.test.ts`.
- RF-TAL-16: las pruebas de olvidar.
- RNF-PRI-06: `inventario-de-datos-personales.test.ts`.
- RNF-CFG-01: la guardia de valores fijos.
- RNF-USA-01, EX-04 y EX-19: las de punta a punta, axe y las diez personas de T23.

**Pruebas que cambian a la vista:** las ayudas que hoy insertan una app activa o un código dado sin app (`paquetes/base/pruebas/talento.ts`, `modulos/empleo/pruebas/apoyo.ts`, `aplicaciones/servidor/pruebas/{integrantes,postulaciones}-apoyo.ts` y `aplicaciones/talento/pruebas-e2e/escenario.ts`), y el caso de `responder-pedido.test.ts` que anota la app al aceptar.

## Riesgos

- **Dos cosas a la vez:** vale una, entera, y la otra lee lo que quedó. Cada par se prueba con dos conexiones en PostgreSQL de verdad.
- **Google caído:** no nace la sesión y la de antes sigue. Se dice y se reintenta.
- **El día del cambio:** hoy nadie del equipo tiene en la base el rol de administrar (lo dice R44, decisión 10). Todas las apps se confirman por el flujo hasta que R44 nombre a quien administra (sus T18 y T19).
- **El flujo es público:** el correo va como secreto del entorno. Se escribe también a qué hora se preparó la app, y el guion se niega si no coincide: así no confirma otra app.
- **Quien lanza el flujo podría confirmarse a sí mismo.** La base no lo puede saber; por eso su flujo va en un entorno de GitHub propio, que exige que otra persona lo apruebe. No puede ser `talento`: frenaría la carga diaria del padrón. Lo crea un administrador (T45).
- **Cien mil negocios:** `GET /api/cuenta` suma una lectura por índice. Mirar si la cuenta da accesos recorre sus negocios solo mientras la fecha está vacía.
- **Un millón de filas:** las colas del panel van por cursor y con índice de lo abierto.
- **Un segundo país:** nada es del Perú, salvo la forma del RUC, que ya es una regla por país.
- **Tres días sin red:** todo es en línea. La espera corre igual y el aviso sale al volver.
- **Una persona sin ayuda:** «Comprobar que es la mía» falla justo cuando la app no es suya. El texto lo dice y ofrece «No fui yo».
- **Lo que se supone y se comprueba al construir:** que los ganchos de Better Auth se portan igual
  con nuestra base (T16); que Google respeta el correo sugerido junto con elegir la cuenta; que el
  rol de los trabajos puede ejecutar la función de la alarma (T30), y que nadie en la base real
  tiene hoy el rol de administrar.

## Qué no cambia

- Cómo se entra a Talento, y las horas que vale un código.
- Suspender, dar de baja y cancelar, que siguen sin pedir código.
- La cola de avisos, los roles del negocio, el módulo `tesoreria`, el sitio y `sistema/`.
- La base del ERP (decisión 1).

## Skills y revisores

- **Skills:** `base-de-datos`, `ruta-de-api`, `personalizacion`, `textos`, `pantalla`, y `sistema-de-diseno` con `design-taste-frontend`.
- **Revisores:** `revisor-de-base`, `revisor-concurrencia`, `revisor-estados-imposibles`, `revisor-privacidad`, `revisor-de-pantallas` y `revisor-reglas-del-proyecto`.
- **`/revision-adversaria`** en las solicitudes 1, 2, 3, 5, 6 y 7.
