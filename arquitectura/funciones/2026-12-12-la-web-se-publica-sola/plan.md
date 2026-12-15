# La web se publica sola

Autor: DR
Fecha: 2026-12-12
Aprobó: DR, 2026-12-14

Lo arma la misma sesión que planeó «Entrar con Google», con el código de `main` del
12-dic-2026 (`7400be2a`) y la documentación de Cloudflare y de Supabase leída ese
día. Está escrito para que otra sesión lo construya sin más contexto que esta
carpeta y lo que aquí se enlaza.

Corregido el 14-dic-2026: el proyecto `coddvisor-talento` ya existe (paso A1 de
R9, hecho), y ya no hay una dirección provisional de Talento: la web real de
Talento irá directo a talento.coddvisor.com
(`../../talento/rondas/r9-entorno-de-prueba/plan.md`, decisión 17). Lo que
aquí se construye no cambia; cambia una espera (A1 está hecho).

## Lo que hay que saber antes de empezar

**Qué es qué.**

| Pieza | Qué es hoy |
|---|---|
| `coddvisor-app` | El Worker de Cloudflare que atiende app.coddvisor.com y comunidad.coddvisor.com. Su código está en `sistema/aplicaciones/repartidor/` y lo que lo arma y lo publica, en `sistema/herramientas/repartidor/`. La guía es su `LEEME.md` |
| «Desplegar el repartidor» | `.github/workflows/desplegar-repartidor.yml`. Publica ese Worker al unir a `main`, en el entorno de GitHub `base-real` |
| La página de espera | `/pronto/`. La raíz lleva ahí, y `/api` responde 410 (`arquitectura/propuestas/retirar-la-entrada-vieja.md`) |
| `aplicaciones/web` | La web nueva. La crea «Entrar con Google» en su solicitud 2 |
| `aplicaciones/servidor` | El servidor nuevo, en Hono. Ya corre en el motor de Supabase para Talento (`src/edge/`), con la puerta que solo deja pasar lo que reenvía el Worker (`src/puerta.ts`) |
| La base real | El proyecto `coddvisor-talento`, en São Paulo, en la organización gratuita «CODDVISOR Talento». Existe desde el 14-dic-2026 (A1 de R9, hecho), todavía sin migrar. La prepara la ronda R9 (`arquitectura/talento/rondas/r9-entorno-de-prueba/`), con el entorno de GitHub `talento` |

**Qué espera a qué.**

- T1 a T3 no esperan a nadie.
- T4 a T9, el servidor, piden la solicitud 1 de «Entrar con Google» en `main`.
- T10 a T12, la web en los flujos, piden además su solicitud 2 entera.
- Encender (T14 y T15) espera además a la ronda R10 (solicitudes 1, 2, 3, 4 y 6), a
  el paso A2 de R9 (A1 está hecho desde el 14-dic-2026), a sus tareas T33 a T35 y T41, a la dirección
  app.coddvisor.com en el acceso de Google y a la revisión legal del aviso.
- R9 T36 a T38 tocan los mismos archivos del Worker. Quien llegue segundo trae
  `main` antes de empezar.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| **El interruptor.** Dos variables opcionales del Worker: la dirección de la función `gestion` y su región. Sin las dos, todo responde como hoy. Con una sola, el armado se detiene y dice cuál falta | `sistema/aplicaciones/repartidor/configuracion.ts`, `sistema/herramientas/repartidor/despliegue.ts` | RF-NEG-01 |
| **La web en app.coddvisor.com.** Sus archivos van en la carpeta `/web/` de lo publicado. Encendida, toda página del panel que no es de otro recibe su `index.html`; `/pronto` e `/inicio` llevan a la entrada. `/privacidad/`, la comunidad y la marca siguen igual | `sistema/aplicaciones/repartidor/repartidor.ts` | RF-NEG-01, RNF-POR-01 |
| **El camino al servidor.** Encendida, `/api` del panel va a la función `gestion` con la región, la IP y su propio secreto, con el freno por IP que ya existe. Si la función no responde, la web recibe un error con su clave de texto, y una navegación vuelve a la entrada | `sistema/aplicaciones/repartidor/repartidor.ts` | RNF-SEG-01, RNF-DIS-03 |
| **La función `gestion`.** El arranque del servidor del sistema en el motor de Supabase. El nombre de la función deja de estar fijo en `servir.ts`. Sus llaves llevan nombre propio (`GESTION_…`), porque en Supabase las llaves son de todo el proyecto y Talento vive en el mismo | `aplicaciones/servidor/src/edge/`, `vite.edge.config.ts`, `supabase/config.toml` | RF-NEG-01, RNF-SEG-02 |
| **La puerta acepta el secreto que sigue.** Así se cambia sin que nadie reciba un error | `aplicaciones/servidor/src/puerta.ts` | RNF-SEG-01, RNF-SEG-02 |
| **`GET /api/salud/base`.** Dice si el servidor llega a la base, sin decir nada más. Guarda su respuesta unos segundos en la memoria, para que nadie la use contra la base | `aplicaciones/servidor/src/app.ts` | RNF-DIS-03 |
| **El flujo del servidor.** «Desplegar la gestión»: espera a las migraciones, revisa, empaqueta sin ninguna llave, publica y comprueba. Si falla, vuelve a publicar la versión anterior. A mano, genera el secreto que comparte con el Worker. Sin las llaves de su entorno, que llegan con R9, no publica, termina en gris y lo dice: el repartidor no queda frenado | `.github/workflows/desplegar-gestion.yml`, `herramientas/` | RF-NEG-01, RNF-SEG-02, RNF-SEG-06, RNF-PRI-04 |
| **El flujo de la web.** «Desplegar el repartidor» suma un trabajo sin llaves que arma la web, espera al servidor, y publica en dos pasos: primero a nadie, y a todos si respondió bien | `.github/workflows/desplegar-repartidor.yml`, `sistema/herramientas/repartidor/` | RF-NEG-01, RNF-SEG-02 |
| **El aviso al equipo.** Si una publicación falla, un comentario en la solicitud que la causó dice qué pasó, qué quedó en línea y qué hacer | Los dos flujos | RNF-DIS-03 |
| **Las guías.** Encender, apagar, cambiar el secreto y volver atrás. Además, lo que cambia en las comprobaciones de «Desplegar el servicio» | `sistema/herramientas/repartidor/LEEME.md`, `aplicaciones/web/LEEME.md` | RNF-SEG-06 |

No hay tablas, migraciones, componentes ni textos nuevos, salvo las claves de los dos
errores que pone el Worker.

## Decisiones

**1. El mismo Worker, con un interruptor.**
- Se decidió: la web sale por `coddvisor-app`. Se une apagada, y un administrador la
  enciende poniendo dos variables en `base-real` y corriendo el flujo. Se apaga
  quitándolas. El código queda en `sistema/`, donde está el Worker hoy.
- Se descartó: un Worker nuevo para app.coddvisor.com. Separa mejor, pero obliga a
  mudar el dominio, con un momento sin nadie que responda, y deja dos flujos.
- Se descartó: publicar ya la web sin su servidor. El botón de Google no andaría.
- Se rompe si: la comunidad y la web necesitan reglas distintas para la misma
  carpeta. Entonces se separan.

**2. Primero a nadie, después a todos.**
- Se decidió: cada versión del Worker se sube y se pone en línea con el 0 % de las
  visitas. El flujo la prueba en app.coddvisor.com con el encabezado de Cloudflare
  que pide una versión
  (developers.cloudflare.com/workers/versions-and-deployments/version-overrides/,
  leída el 12-dic-2026). Si responde bien, pasa al 100 %. Si no, se retira y nadie la
  vio. Después del 100 % se comprueba otra vez, sin el encabezado; si falla, vuelve
  sola con `wrangler rollback`.
- Se descartó: publicar y volver atrás si falla, que es lo de hoy. Entre una cosa y
  otra, las dueñas ven la versión rota.
- Por comprobar en T2, porque la documentación no lo dice: que el encabezado sirva en
  un dominio propio y también para los archivos fijos, y que el reloj de la comunidad
  siga con este modo de publicar (`wrangler triggers deploy`). Para saberlo, el Worker
  dice qué versión respondió, solo cuando el pedido trae el encabezado, y la prueba
  exige esa versión. Si responde otra, o algo de lo demás no anda, se publica directo
  y se vuelve atrás sola.
- Toda versión del Worker pasa por los dos pasos: también la que cambia el secreto
  (T9) y la del modo «nuevo» de hoy.
- Se rompe si: dos publicaciones corren a la vez. Todo lo que toca el Worker va en la
  misma fila (`concurrency: repartidor`).

**3. El servidor sale antes, y convive con la web anterior.**
- Se decidió: el orden es migraciones, función y web, con el mismo
  `esperar-al-flujo.mjs` de hoy. Una ruta nueva nunca quita ni cambia lo que usa la
  web que ya está en línea. Si una pestaña abierta pide un archivo de la versión
  anterior, la web se recarga una vez.
- Se descartó: publicar las dos cosas juntas. Son dos servicios, y no hay forma de
  que cambien en el mismo instante.
- Se rompe si: un cambio le quita a una ruta algo que la web anterior lee. Va en dos
  solicitudes.

**4. La función vuelve atrás volviendo a publicar.**
- Se decidió: la documentación de Supabase no ofrece volver a una versión anterior de
  una función. El flujo arma otra vez el commit de la última corrida en verde, con sus
  mismas dependencias, y lo publica.
- Se descartó: tener dos funciones y cambiar de una a la otra. Es más seguro, pero
  duplica las conexiones a la base.
- Se rompe si: la versión anterior no entiende la base ya migrada. Por eso las
  migraciones solo agregan (BD-15).

**5. El que tiene las llaves no instala nada.**
- Se decidió: un trabajo sin llaves instala, revisa, arma y entrega un paquete con su
  huella. El que publica compara la huella y solo usa Node y Wrangler en la versión
  exacta de su candado, como hoy.
- Se descartó: armar y publicar en el mismo trabajo. Una dependencia dañada vería las
  llaves.
- Se rompe si: alguien suma un paso que instala en el trabajo que publica. Lo mira una
  prueba del flujo.

**6. El secreto entre el Worker y la función lo genera la máquina.**
- Se decidió: «Desplegar la gestión», a mano y con «nuevo», corre en el entorno
  `talento`, que según R9 (A2) tiene la llave de Supabase de ese proyecto y la de
  Cloudflare. Pone el valor nuevo como «el que sigue» en la función, después en el
  Worker y al final lo deja como único. Nunca se escribe en el registro.
- Se descartó: que un administrador lo copie a mano en dos lados; y usar el secreto de
  la comunidad, porque quien tenga uno abriría las dos.
- Se rompe si: la llave de Cloudflare de A2 no alcanza a `coddvisor-app`. Se revisa al
  crear el entorno.

**7. Comprueba desde afuera, sin llaves.**
- Se decidió: la entrada abre y sus archivos cargan; `/api/salud/base` dice que llega
  a la base; la función llamada directo responde 403; lo que responde `/api` va con
  `private, no-store`; `/privacidad/`, la comunidad y la marca responden como antes.
  Cada falla se dice en palabras, con qué hacer.
- Se descartó: entrar con una cuenta de prueba. Haría falta guardar su llave y dejar
  una cuenta de mentira en la base real.
- Se rompe si: Cloudflare le pide a la máquina de GitHub que pruebe que es una
  persona. La guía del repartidor ya dice cómo reconocerlo.

## Pruebas

R es el Worker (`sistema/aplicaciones/repartidor/pruebas/`); H, las herramientas y los
flujos; S, el servidor; M, el servidor en la imagen del motor de Supabase; W, la web
armada con el Worker, en el navegador; E, encendida, en la dirección de verdad.

| Código | Caso | Dónde |
|---|---|---|
| RF-NEG-01 | Apagada: la raíz, `/pronto/`, `/api`, `/privacidad/` y la comunidad responden igual que hoy, con las pruebas de hoy sin tocar | R |
| RF-NEG-01 | Encendida: `/`, `/entrar` y una página cualquiera reciben la web; `/pronto` lleva a la entrada; la comunidad no ve la web | R |
| RF-NEG-01 | Entrar con el Google falso, del principio al fin, en la imagen del motor | M |
| RF-NEG-01 | Un Google sin acceso lee su mensaje y no queda ninguna cuenta | E |
| RNF-POR-01 | Cada respuesta de la web lleva la política de seguridad, y la web armada anda con ella en Chrome y Edge | R, W, E |
| RNF-SEG-01 | La función llamada directo responde 403, también con encabezados inventados | M, E |
| RNF-SEG-01 | Nada de `/api` se guarda en el camino, y lo que manda la persona no reemplaza la IP, la región ni el secreto | R, E |
| RNF-SEG-02 | Ningún flujo escribe una llave en el registro, y el trabajo que las tiene no instala | H |
| RNF-SEG-02 | Cambiar el secreto: en cada paso, el Worker y la función se entienden | S, H |
| RNF-SEG-02 | Ningún flujo publica fuera de `main` ni desde una solicitud | H |
| RNF-SEG-06 | El armado se niega si la función es del proyecto del sitio o de la base vieja, o si la región no es la de São Paulo. Los proyectos y la región se leen de la configuración, no del código | H |
| RNF-PRI-04 | Se acredita con su constancia (el aviso y el trámite antes de la primera tienda), no con una prueba | Constancia |
| RNF-DIS-03 | La función no responde, el freno corta, o la base no llega: cada uno con su mensaje | R, S |
| RNF-DIS-03 | Una versión que falla con el 0 % no llega a nadie; una que falla después vuelve sola. Las dos dejan su comentario | H |

## Riesgos

- **Dos publicaciones a la vez.** Una fila para el trabajo que publica el Worker,
  también el cambio de secreto, y `sigue-vigente.mjs` para no poner lo viejo encima
  de lo nuevo, también al volver atrás. Esperar a la gestión queda fuera de la fila,
  para que dos publicaciones no se frenen entre sí.
- **La comunidad comparte el Worker.** Un error aquí la puede tumbar. Por eso la
  comprobación con el 0 % la incluye, y sus pruebas no se tocan.
- **La función cae o Supabase no responde.** La entrada se ve igual, porque la sirve
  Cloudflare, y dice que no se pudo. Lo que ya estaba escrito queda en el navegador.
- **Las conexiones a la base.** Dos funciones comparten el mismo tope. `gestion`
  empieza con pocas por copia (`BASE_DE_DATOS_CONEXIONES`), y la prueba de carga que
  pide «Retirar la entrada vieja» lo mide antes de la primera tienda.
- **Una pestaña abierta desde ayer.** Pide un archivo que ya no está: se recarga una
  vez y no pierde lo escrito.
- **Una persona sin ayuda.** Quien enciende sigue una guía de cinco pasos, y cada uno
  dice cómo saber que salió bien.

## Qué no cambia

- Lo que ve el público, hasta que un administrador encienda la web.
- La comunidad, la función `servicio` y su base.
- El aviso de privacidad viejo, hasta febrero de 2027.
- Talento y su publicación.
- El sitio www.coddvisor.com.
- Lo que cuesta: S/ 0 más. El proyecto de la base ya lo pide R9.

## En qué solicitudes va

| Solicitud | Qué trae | Espera a |
|---|---|---|
| 1. El camino, apagado | El ensayo de la publicación en dos pasos, el interruptor y el Worker | Este plan en `main` |
| 2a. El servidor | La función `gestion`, sus llaves, su publicación, la vuelta atrás y el cambio del secreto (T4 a T9) | La 1, y la solicitud 1 de «Entrar con Google» |
| 2b. La web en los flujos | El flujo de la web, la comprobación desde afuera y el aviso al equipo (T10 a T12) | La 2a, y «Entrar con Google» entera |
| 3. Encender | La comprobación de verdad, la guía y lo que deja de hacer falta | La 2b, R10 y R9, y los pasos de un administrador |

Entre la 2a y la 2b, «Desplegar la gestión» comprueba solo que la función arranca y
que, llamada directo, responde 403. Que llega a la base se comprueba con la 2b (T11),
que trae también el aviso al equipo. Nadie lo ve, porque la web sigue apagada.

## Skills y revisores

- `ruta-de-api` y `textos` para lo del servidor; las reglas de `sistema/` para el
  Worker.
- `/revision-adversaria` en las solicitudes 1, 2a y 2b: tocan quién puede llamar al
  servidor y dónde quedan las llaves.
- `pnpm verificar` en la raíz y `npm run verificar` en `sistema/`.
- Las solicitudes que cambian `aplicaciones/` llevan la línea
  `Plan: arquitectura/funciones/2026-12-12-la-web-se-publica-sola`.
