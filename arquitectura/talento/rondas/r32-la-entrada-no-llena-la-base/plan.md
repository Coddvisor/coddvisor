# R32 La entrada no llena la base: el plan

Autor: FA
Fecha: 2026-12-22
Aprobó: FA, 2026-12-23

Dos solicitudes de código, que no se esperan entre sí: la entrada deja de
escribir (S1) y el freno de empezar a entrar (S2). Después, lo que se hace
fuera del código (S3). No hay migración: la base no cambia.

La aprobación del 23-dic-2026 cubre S1 y S2. Las dos dudas de la especificación
siguen abiertas y esperan su propia respuesta: qué hacer con las filas que ya se
juntaron (T11 y T12) y la regla de Cloudflare (T13).

## Lo que hay hoy

Leído en `main` del 22-dic-2026 y en la librería de cuentas instalada, Better
Auth 1.7.30 (`dist/` del paquete). Las líneas son de ese día.

- **Quién escribe la fila.** Con una base configurada, Better Auth guarda lo
  de la entrada en la base si nadie dice otra cosa
  (`dist/context/create-context.mjs:138`). `crearAutenticacion` no lo dice: su
  bloque `account` no trae la opción
  (`modulos/identidad/servidor/autenticacion.ts:240-255`). Cada
  `POST /api/auth/sign-in/social` crea una fila que vence a los 10 minutos
  (`dist/state.mjs:77-85`).
- **Por qué no se va.** El adaptador cambia todo borrado por `eliminado`
  (`modulos/identidad/servidor/adaptador.ts:2-3`), también la limpieza de
  vencidas que la librería hace cuando alguien vuelve de Google, como mucho una
  vez por minuto (`dist/db/internal-adapter.mjs:836-842`). Y la tabla rechaza
  borrar y vaciar (`paquetes/base/foto/control.sql:1063-1064`).
- **La opción que lo evita existe.** `account.storeStateStrategy: "cookie"`
  (tipo en `@better-auth/core`, `dist/types/init-options.d.mts:1201`). Con
  ella, lo de la entrada va cifrado en la cookie `oauth_state`, de 600
  segundos, con una llave que sale del secreto del servidor
  (`dist/state.mjs:59-74`), y no se llama a la base. Al volver, compara el
  `state`, quita la cookie y revisa el vencimiento que va adentro
  (`dist/state.mjs:95-120` y `143-147`). La documentación oficial dice lo mismo:
  evita escribir en la base al empezar (better-auth.com/docs/reference/options,
  leída el 22-dic-2026).
- **Los frenos que ya hay.** El Worker de Talento cuenta por conexión todo
  `/api`: 600 por minuto (`FRENOS_DE_TALENTO`,
  `sistema/aplicaciones/repartidor/configuracion.ts:595` y `610-612`), con la
  red /64 de una IPv6 (`claveDelFreno`, `repartidor.ts:359`). Si corta, responde
  429 con su clave de texto y `retry-after: 60` (`repartidor.ts:1244-1247`). El
  freno propio de Better Auth no actúa: con la IP apagada
  (`autenticacion.ts:191`) se salta (`dist/api/rate-limiter/index.mjs:243`). Los
  del servidor son solo de los reportes y las visitas
  (`aplicaciones/servidor/src/app.ts:73-74`).
- **Ya hubo un freno de entrar.** `FRENO_DE_ENTRAR`, 30 por minuto, en el
  Worker del panel. Se quitó el 11-dic-2026 porque el panel dejó de tener
  entrada (`sistema/herramientas/repartidor/LEEME.md:303-305`).
- **Unir otra cuenta ya no existe** (punto 4): `autenticacion.ts:177` y
  `aplicaciones/servidor/pruebas/unir-otra-cuenta.test.ts`. No tiene tarea.
- **Escribir el camino de otra forma no empieza a entrar.** La librería compara
  el camino tal como llega y responde 404 a una doble barra o a una barra al
  final (`better-call`, `dist/router.mjs:39-50`); con mayúsculas o letras
  codificadas no encuentra la ruta. Se leyó en el código, no se probó.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| **S1. Empezar a entrar no escribe:** `storeStateStrategy: "cookie"` en `account`, y la cookie con nombre `__Host-<prefijo>.oauth_state`. Vale para toda entrada web que monta identidad: Talento y el sistema | `modulos/identidad/servidor/autenticacion.ts` | RF-TAL-01 |
| **S1. El conteo de entradas del sistema no se ensucia:** el código nuevo `state_invalid` (una cookie que no se puede abrir) entra en `SIN_ENTRADA`, para que no cuente como «Google falló» | `autenticacion.ts:115` | RF-TAL-01 |
| **S1. Las pruebas que suponían la fila** («Pruebas», abajo) | `modulos/identidad/pruebas/`, `aplicaciones/servidor/pruebas/` | RF-TAL-01 |
| **S1. Lo que se escribió del código:** la fila de la tabla, «La verificación guarda el estado y el código de PKCE en claro» y su retención pendiente; y el comentario de `disableIdTokenSignIn`, que dice que el `state` «se gasta al volver» | `arquitectura/modulos/identidad.md`, `autenticacion.ts:282-287` | RF-TAL-01 |
| **S2. El freno de empezar a entrar:** `FRENO_DE_ENTRAR` en el Worker de Talento, 30 pedidos en 60 segundos por conexión, con su propio espacio (`1005`), después del freno general. Cuenta `/api/auth/sign-in` y lo que cuelga de él; la vuelta de Google no. Si corta, el mismo 429 de hoy, y una línea en el registro sin la IP | `sistema/aplicaciones/repartidor/configuracion.ts` y `repartidor.ts`. `configuracionDeWranglerDeTalento` lo publica solo, porque recorre `FRENOS_DE_TALENTO` (`sistema/herramientas/repartidor/despliegue.ts:627`) | RF-TAL-01 |
| **S2. Un 429 que no trae clave dice «demasiados intentos»:** es lo que respondería Cloudflare antes del Worker. Hoy la web diría «Algo falló de nuestro lado» (`paquetes/cliente-web/cliente.ts:82-89`). Una clave optativa en el cliente, que Talento llena con `talento.errores.demasiados_pedidos`, que ya existe | `paquetes/cliente-web/cliente.ts`, `aplicaciones/talento/src/cliente.ts` | RF-TAL-01 |
| **S2. La guía del Worker:** el freno nuevo y la regla de Cloudflare propuesta (decisión 6) | `sistema/herramientas/repartidor/LEEME.md` | RF-TAL-01 |

Sin tablas, rutas, pantallas ni textos nuevos.

## Decisiones

1. **La opción de la librería, no un mecanismo propio.**
   - Se decidió: `storeStateStrategy: "cookie"`. Es una línea, y el cifrado, el
     vencimiento y la comparación los hace la librería.
   - Se descartó: que el adaptador guarde las verificaciones en otra parte, o
     una cookie hecha en casa: código de seguridad propio para lo que ya
     existe.
   - Se rompe si: una versión nueva de Better Auth cambia la opción. Las
     pruebas de identidad fijan la versión (`entrar.test.ts:213-217`) y la
     prueba nueva exige cero filas.
2. **El único uso lo cuidan el navegador y Google, y la prueba cambia a la
   vista.**
   - Se decidió: al volver, la cookie se quita, y Google da cada código para
     una sola vez (lo llama «one-time» en
     developers.google.com/identity/openid-connect/openid-connect, leída el
     22-dic-2026). Las dos pruebas de «no se puede usar dos veces» arman hoy la
     segunda vuelta con un código **nuevo** y la cookie vieja puesta otra vez
     (`modulos/identidad/pruebas/entrar.test.ts:174-191`,
     `aplicaciones/servidor/pruebas/entrar.test.ts:80-89`). Con la cookie, eso
     entraría. Pasan a presentar **la misma vuelta** dos veces: una con el
     navegador, que ya no tiene la cookie, y otra con la cookie copiada a mano y
     el mismo código, que Google rechaza. Las dos sin sesión.
   - Qué se pierde: quien copie su propia cookie y vuelva a pasar por Google
     antes de 10 minutos abre otra sesión **suya**. No entra a la cuenta de
     nadie: necesita un código que Google le da a él.
   - Qué cambia en RF-TAL-01: su caso «una verificación de entrada ya usada,
     cuando se presenta otra vez, no abre la sesión» deja de ser cierto con un
     código nuevo. S1 lo precisa: «la misma vuelta de Google, presentada otra
     vez». FA aprobó que el único uso lo asegure Google; las palabras nuevas del
     caso se aprueban con este plan.
   - Se descartó: anotar en la base qué entradas se usaron. Es volver a la fila
     por intento.
   - Se rompe si: un proveedor nuevo acepta dos veces el mismo código. Con uno
     que no sea Google, esta decisión se revisa.
3. **La cookie lleva `__Host-`.**
   - Se decidió: nombrarla con `advanced.cookies`, como ya se hace con la
     sesión (`autenticacion.ts:201`). Desde ahora es lo único que ata la vuelta
     de Google al navegador que empezó, y `__Host-` impide que otra dirección de
     `coddvisor.com`, como la comunidad, ponga una con ese nombre.
   - Se descartó: dejar el nombre de fábrica, `<prefijo>.oauth_state`.
     Funciona, y es lo que pasa hoy con la cookie `state`.
   - Se rompe si: la cookie sale sin Secure o con otro Path: el navegador la
     rechaza y nadie entra. Una prueba revisa sus atributos y la de punta a
     punta entra de verdad.
4. **El freno va en el Worker, no en la función.**
   - Se decidió: el mismo enlace de Cloudflare del freno general, con su propio
     espacio. Corta antes de llegar a la función y a la base, y ya cuenta la red
     /64.
   - Se descartó: `crearFrenoPorIp`, el de los reportes
     (`modulos/empleo/servidor/freno.ts`): vive en la memoria de cada copia de
     la función, no se comparte y el pedido ya llegó. También un cupo en la
     base: escribiría por cada intento, que es lo que se quiere evitar.
   - Se rompe si: alguien manda desde muchas conexiones a la vez. El freno no
     lo ve, pero la base tampoco crece: por eso S1 es lo que protege, y el freno
     es la segunda capa.
   - Va en `sistema/` porque el Worker de Talento vive ahí. Solo cambia el
     Worker de Talento: el del panel no recibe el freno, como dice «Fuera de
     alcance».
5. **Cada corte deja una línea en el registro del Worker, sin la IP.**
   - Se decidió: «El freno FRENO_DE_ENTRAR cortó un pedido». Contar las líneas
     es contar los cortes, sin guardar nada nuevo.
   - Se descartó: contarlos en la base, que volvería a escribir por intento.
   - Se rompe si: un ataque llena el registro del día. La guía del Worker hace
     la cuenta: con el plan gratuito, 100 000 pedidos a 2 KB son 0,2 GB de los
     0,5 GB del día (`LEEME.md:270-280`).
6. **La regla de Cloudflare se propone para el plan gratuito.** La decide
   quien administra Cloudflare (segunda duda).
   - Se propone: camino `/api/auth/sign-in/social`, por IP, 30 pedidos en 10
     segundos, corte de 10 segundos. Con ese ritmo, el freno del Worker ya
     cortó: la regla solo ahorra lo que pasa de ahí.
   - Por qué así: el plan gratuito trae **una** regla por zona, cuenta y corta
     de a 10 segundos y solo mira el camino. El plan Pro trae dos, cuenta hasta
     1 minuto y corta hasta 1 hora
     (developers.cloudflare.com/waf/rate-limiting-rules/, leída el
     22-dic-2026). Qué plan tiene la zona no se ve desde el repositorio.
   - Lo que cuesta: gasta la única regla gratuita, que la guía del Worker guarda
     como alternativa para la búsqueda de la comunidad (`LEEME.md:367-374`), y
     como no mira la dirección, valdría también para el sistema en
     `app.coddvisor.com`.
   - Se rompe si: alguien la da por hecha. Nada del código depende de ella.

## Pruebas

Primero cada prueba, que falla; después el código.

| Prueba | Archivo | Cubre |
|---|---|---|
| Empezar y no terminar, y entrar entera: cero filas en `control.verificacion`, en Talento y en el sistema. La cookie de la entrada es `__Host-`, HttpOnly, Secure, SameSite Lax, sin Domain, dura 600 segundos y mide menos de 4096 caracteres; lo que lleva no se lee sin el secreto | `modulos/identidad/pruebas/entrar.test.ts`, `aplicacion.test.ts` | RF-TAL-01 |
| La misma vuelta dos veces no abre otra sesión (decisión 2) | `entrar.test.ts` de identidad y del servidor | RF-TAL-01 |
| La vencida: hoy la prueba corre hacia atrás la fila (`entrar-verificacion-vencida.test.ts:84-93`). Pasa a adelantar el reloj 11 minutos con la cookie todavía puesta, y a los 9 minutos sí entra | `aplicaciones/servidor/pruebas/entrar-verificacion-vencida.test.ts` | RF-TAL-01 |
| Un secreto cambiado a mitad de entrar: vuelve a la entrada con su error, sin sesión, y no suma «Google falló» | `modulos/identidad/pruebas/revision-reglas-conteo.test.ts` | RF-TAL-01 |
| El intento 31 en un minuto recibe 429, la clave de «demasiados intentos» y `retry-after`, y la función no se llama; otra IP entra; dos IPv6 de la misma /64 comparten el tope; la vuelta de Google y el resto de `/api` no lo gastan; si el freno falla, 503; el registro no lleva la IP | `sistema/aplicaciones/repartidor/pruebas/talento.test.ts` | RF-TAL-01 |
| El Worker publicado lleva el freno con 30 y 60, y sin él dice qué falta | `sistema/herramientas/repartidor/pruebas/talento.test.ts` y la lista `FALTAS` de la de arriba | RF-TAL-01 |
| Un 429 con HTML, como el del borde, se lee «demasiados intentos» en Entrar y en «Para negocios»; un 429 con clave sigue diciendo la suya | `paquetes/cliente-web/pruebas/cliente.test.ts`, `aplicaciones/talento/pruebas-e2e/entrar.e2e.ts` | RF-TAL-01 |

**Pruebas de hoy que dejan de probar algo y se corrigen, sin borrarlas:**

- `modulos/identidad/pruebas/entrar.test.ts:200-202` espera la fila usada en
  `eliminado`, y la `233` una fila en cada tabla: `verificacion` pasa a esperar
  cero. La `242` mira los ids de cada tabla, y sin filas no mira nada: deja
  fuera `verificacion`, a la vista. En la `303`, borrar como dueño ya no
  fallaría con la tabla vacía, porque su candado mira fila por fila: la prueba
  siembra una antes.
- `entrar.test.ts:330-338` («sin el adaptador envuelto, Better Auth intenta
  borrar y la base lo detiene») se apoya en que la librería borra la
  verificación al volver, y eso ya no ocurre. Pasa a pedirle ese borrado
  directamente (`$context.internalAdapter.deleteVerificationByIdentifier`; la
  línea 141 ya usa ese adaptador) y a esperar que la base lo rechace.
- `modulos/identidad/pruebas/aplicacion.test.ts:92` solo acepta las cookies
  `__Host-coddvisor-gestion` y `coddvisor-gestion.…`: suma
  `__Host-coddvisor-gestion.oauth_state`.
- `modulos/identidad/pruebas/estados-imposibles-de-la-entrada.test.ts:81-86`
  repite la misma vuelta con la cookie puesta otra vez y espera que el día
  cuente solo `entro: 1`. Sin la fila, Google rechaza el código
  (`invalid_code`) y se sumaría un «Google falló». La prueba pasa a recargar
  como un navegador, ya sin la cookie: vuelve con `state_mismatch`, que no se
  cuenta. Lo que se pierde: una recarga que sale antes de que llegue la primera
  respuesta todavía lleva la cookie, y suma ese fallo en el conteo del sistema.
- Las cuatro pruebas que arman el Worker de Talento suman el freno nuevo: sin
  él, responde 503 en toda la web. Son `talento.test.ts:60`,
  `talento-adversaria.test.ts:17` y `talento-cabecera.test.ts:42` del
  repartidor, y `sistema/herramientas/repartidor/pruebas/talento.test.ts:115`.
- `aplicaciones/servidor/pruebas/puerta.test.ts:79-80` usa empezar a entrar
  como ejemplo de «lo que usa la base». Pasa a la lista pública de avisos.
- `registro-sin-datos.test.ts` y `motor/registro-del-motor.test.ts` empiezan a
  entrar con la base caída y esperan un error, para comprobar que el registro
  no lleva el código de PKCE. Sin base de por medio, esperan que empiece bien y
  que el registro siga sin llevarlo. [HIPÓTESIS: que empezar a entrar ya no
  abra ninguna conexión sale de leer la librería; lo confirma esta prueba]

## Riesgos

- **Dos pestañas a la vez.** Vale la última que empezó, igual que hoy: la
  cookie `state` de hoy también es una sola (`dist/state.mjs:75` y `135`). La
  otra vuelve con su error y se reintenta, pero ahora a la página de error de
  la última, que es la única que la cookie recuerda.
- **Volver tarde.** Hoy la cookie `state` dura 5 minutos aunque la fila dure 10
  (`dist/state.mjs:75-77`): quien vuelve a los 7 ya no entra. Con el cambio
  tiene los 10 completos. Pasados los 10, el navegador ya soltó la cookie, y con
  ella la página a la que volver: quien salió de «Para negocios», o de un aviso
  (R30, solicitud 671), cae en Entrar sin ese dato. Hoy suele recordarlo la fila. Si
  Google falla o la persona cancela antes de los 10, vuelve adonde estaba, como
  pide R30.
- **Al publicar S1.** Quien esté a mitad de entrar en ese momento vuelve a
  empezar una vez. Lo mismo si se vuelve a la versión de antes o se cambia el
  secreto.
- **La base caída.** Empezar a entrar deja de depender de ella: la persona
  llega a Google y el fallo sale al volver, donde sí se lee la cuenta. Hoy sale
  antes de ir. Vuelve a Entrar con `internal_server_error`
  (`dist/oauth2/link-account.mjs:114-118`), y la pantalla dice «Algo falló de
  nuestro lado», también cuando hoy diría «Inténtelo otra vez» porque la base no
  dio turno.
- **Otras solicitudes abiertas que tocan lo mismo** (vistas el 22-dic-2026). La
  671 (R30) cambia `paquetes/cliente-web/cliente.ts`,
  `aplicaciones/talento/src/cliente.ts` y
  `aplicaciones/servidor/pruebas/entrar.test.ts`; la 669 cambia `repartidor.ts`,
  su `talento.test.ts` y la guía del Worker. La que se construya después parte
  de la otra.
- **Una operadora de celular.** Muchas personas comparten una IP, y Cloudflare
  no recomienda contar por ella
  (developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/, leída
  el 22-dic-2026). Si 31 personas detrás de la misma IP empiezan a entrar en un
  minuto, la 31 espera uno. Se mira en el registro (decisión 5) y el número se
  cambia en un solo lugar.
- **El tope no es exacto.** Cada centro de datos de Cloudflare cuenta lo suyo y
  se pone al día de a poco: puede dejar pasar algo más de 30. No importa para la
  base, que ya no recibe nada.
- **Lo que esta ronda no evita.** El freno corre dentro del Worker: un pedido
  cortado ya contó para el tope diario del plan gratuito, 100 000 pedidos
  (`LEEME.md:352-364`). Solo lo evita algo que corra antes, como la regla del
  borde, o el plan de pago. Es para quien administra Cloudflare.
- **Las filas ya juntadas.** No crecen más, y las abandonadas que queden
  `activo` siguen así: la entrada web ya no llama a la limpieza de la librería.
  Alguna podría llevar un correo, si alguien usó `/link-social` antes de
  cerrarse; ninguna pantalla lo hacía. Queda en la primera duda.

## Lo que encontró el arquitecto (23-dic-2026)

El subagente `arquitecto` contrastó el plan con `main` y con Better Auth
1.7.30, corriendo S1 en una copia fuera del repositorio, y otro agente revisó
cada punto. Ninguna decisión aprobada cambia, y al sistema de gestión le sirve
igual. Donde dice otra cosa que el texto de arriba, vale esto.

- **Confirmado corriéndolo:** cero filas al empezar, en Talento y en el
  sistema, y con la base cerrada empezar responde 200. Eso confirma la
  hipótesis de «Pruebas» con PGlite; falta verlo en el motor de Supabase. La
  vencida, la repetida y el secreto cambiado se portan como dice el plan.
- **El largo de la cookie depende del regreso** (T1): con «/» mide 595
  caracteres y cada carácter del regreso suma dos. La prueba usa el regreso más
  largo de verdad, el de R30 si ya está en `main`.
- **Decisión 2, un efecto más.** La misma cookie sirve 10 minutos con códigos
  inventados: cada vuelta llama a Google y, en el sistema, suma un «Google
  falló». Hoy ya se puede inflar ese conteo con dos pedidos por fallo; con S1
  basta uno. No abre sesiones ni crea filas, y lo acota el freno general.
- **Comentarios que S1 también corrige:** el de `EntradaDeLaAplicacion.cookie`
  (`autenticacion.ts:28-32`), que da la cookie del `state` como ejemplo de las
  que llevan solo el prefijo, y la versión 1.7.29 de `autenticacion.ts:1` y de
  `identidad.md:158`.
- **Los códigos de las pruebas:** las del sistema de gestión nombran RF-NEG-01,
  como dice la especificación, no RF-TAL-01.
- **Una prueba más que deja de probar algo** (T3):
  `aplicaciones/servidor/pruebas/unir-otra-cuenta.test.ts` cuenta filas que ya
  no existirían aunque se reabriera. Suma que la respuesta no trae la cookie
  `oauth_state`.
- **S2, un tercer lugar que empieza a entrar:** la invitación
  (`rutas/invitacion.tsx:64`). Usa la misma función del cliente y la cubre
  `cliente.test.ts`.
- **Otras solicitudes:** la 669 ya está en `main`, y las líneas del repartidor
  y de su guía que cita este plan se corrieron sin cambiar de contenido. R24
  (#680) cambia los mismos dos archivos que T8: no se construyen a la vez.

## Qué no cambia

- La base: ni la tabla, ni sus candados, ni sus permisos, ni la foto. BD-10 y
  BD-18 quedan como están. El comentario de la tabla sigue describiendo una
  fila de un solo uso: vale para quien la use después.
- La sesión, su cookie, el alta permitida y lo que se pide a Google.
- El freno general de Talento, y ningún freno del panel ni de la comunidad.
- Los plazos de otras funciones que guarden en esa tabla, como el pase de la app
  (R16, que se retoma con el cambio del 23-dic-2026; antes decía «en pausa»):
  cada una trae cuándo deja de guardar lo suyo.

## Skills y revisores

- `ruta-de-api` para la entrada y `textos` para comprobar que la clave que ya
  existe sirve en los dos casos.
- `/revision-adversaria` en S1 y S2: tocan la entrada, y S1 los datos de una
  persona. Que intenten entrar con la cookie de otro, con una vencida o
  alterada, con la de Talento en el sistema, y saltarse el freno escribiendo la
  dirección de otra forma (doble barra, mayúsculas, letras codificadas).
- El subagente `arquitecto` revisó el plan el 23-dic-2026, antes de T1 (vea «Lo
  que encontró el arquitecto»).
