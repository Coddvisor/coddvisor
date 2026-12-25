# El repartidor: el Worker de Cloudflare de `app.coddvisor.com` y `comunidad.coddvisor.com`

El repartidor es el programa chico de Cloudflare que recibe todo lo que llega a
`app.coddvisor.com`, y a `comunidad.coddvisor.com` cuando se abra, y lo reparte
(`arquitectura/propuestas/donde-corre-el-sistema.md`, decisión 1, y
`comunidad-etapa-2.md`, sección 1). No consulta la base: solo cuenta los pedidos
de cada IP durante un minuto, para el freno, y guarda hasta 60 segundos las
páginas de la comunidad que son iguales para todos. Atiende cada parte solo en
su dirección: a cualquier otro dominio que se le conecte le responde que no
existe.

| Lo que se pide | Quién lo atiende |
|---|---|
| Las páginas: la de espera (`/pronto/`) y el aviso de privacidad (`/privacidad/`), con sus estilos y logos | Los archivos fijos de Cloudflare, sin correr el Worker: no cuestan y no cuentan para el tope diario del plan gratuito. Las pantallas de entrar (`/entrar/`) y el inicio (`/inicio/`) se retiraron el 11-dic-2026 (`arquitectura/propuestas/retirar-la-entrada-vieja.md`) |
| `/` | El Worker: lleva a la página de espera, `/pronto/`, mientras se prepara la nueva entrada |
| `/api/...` | El Worker: desde el 11-dic-2026 responde 410 «no_disponible», sin llamar a la función ni pasar por el freno, y a una navegación (como la vuelta de Google) la lleva a `/pronto/`. Hasta entonces, la frenaba por IP y la pasaba a la función `servicio` de Supabase, en São Paulo |
| En `comunidad.coddvisor.com`, sus estilos, colores y logos (`/comunidad/`, `/marca/`, `/diseno/`) | Los archivos fijos, sin correr el Worker |
| En `comunidad.coddvisor.com`, todo lo demás (las páginas, `/sitemap.xml`, `/robots.txt`) | El Worker: lo que tiene guardado lo sirve sin llamar a nadie, también a un pedido `HEAD`; si no, frena por IP (la búsqueda, además, por su freno) y lo pasa a la función con `/comunidad` delante. Un `HEAD` que no está guardado se lo pide a la función como `GET`, porque Supabase no nombra `HEAD` entre lo que atienden sus funciones: lo guarda igual y responde sin cuerpo. De la consulta pasa solo lo que lee cada página: `vista` y `desde` en el inicio y en cada espacio, `q` en la búsqueda, nada en las demás. Lo que la función marca como igual para todos se guarda hasta 60 segundos, después de responder (nadie espera a que se guarde), y nunca para quien trae una cookie de Coddvisor. Lo que responde sale, y se guarda, sin lo que agrega Supabase (su proyecto, su región, su versión y los números de cada pedido: `ENCABEZADOS_DE_SUPABASE`, desde el 22-dic-2026); a quien la pregunta con `x-coddvisor-que-region`, le dice la región con su propio encabezado, sin guardarla. Si un freno corta, la función no responde o Supabase responde en su lugar con su propia falla, quien lee ve un aviso de la comunidad, no un código. `/favicon.ico` responde que no existe, sin llamar a la función. A lo que la comunidad no atiende (hoy, todo lo que no es `GET` ni `HEAD`) le responde lo mismo que el servicio, 405 con la página «no existe», sin leer el cuerpo, sin frenar y sin llamar a la función («Lo que la comunidad no atiende», abajo) |
| Cualquier otra dirección | El Worker responde que no existe (404) a todo lo que pasa por él (la raíz, `/api`, las páginas de la comunidad), sin llamar a nadie. Las carpetas de archivos fijos no pasan por el Worker y salen en cualquier dominio conectado: en la comunidad las aísla `_headers`, que solo conoce la dirección de su variable. Por eso un dominio se conecta después de poner su variable, y se quita antes que ella (paso 8) |

Sin la variable de la comunidad (paso 8), el Worker atiende solo
`app.coddvisor.com`, como antes. Con ella, **toda** página de la comunidad corre
el Worker, también la que sale de lo guardado, y cada una cuenta para el tope
diario del plan gratuito: 100 000 pedidos al día para toda la cuenta, los de la
comunidad y los de `/api` juntos
(developers.cloudflare.com/workers/static-assets/billing-and-limitations/). Lo
guardado ahorra viajes a São Paulo, no pedidos del Worker. Por eso la sección 19
de la propuesta pide el plan de pago antes de abrir para leer (paso 8.7).

Todo esto se publica **solo** con el flujo «Desplegar el repartidor» de GitHub
Actions, desde `main`, sin esperar aprobación desde el 2-dic-2026 (unir es la
aprobación). Arranca solo al unir a `main` un
cambio del Worker o de las pantallas (una guía `.md` sola no cuenta), y también
a mano desde la pestaña Actions (cambio del 27-nov-2026, aprobado por el
fundador). Nadie lo publica desde su
computadora (decisión 8). Para `app.coddvisor.com` no se contrata nada: el
Worker va en el plan gratuito de Cloudflare. La comunidad sí pide el plan de pago
antes de abrir para leer (paso 8.7).

Antes del primer despliegue, `coddvisor.com` tiene que estar en Cloudflare: la
guía para mudar el DNS sin cortar el correo está en
[mudar-el-dns.md](mudar-el-dns.md).

## Qué hay aquí y dónde

| Archivo | Qué es |
|---|---|
| `aplicaciones/repartidor/repartidor.ts` | El Worker. Código portátil (PO-01), con sus pruebas en Node |
| `aplicaciones/repartidor/configuracion.ts` | Los nombres que acuerda con Cloudflare y con la función, los encabezados de seguridad de las páginas, los frenos y los límites |
| `aplicaciones/repartidor/publico.ts` | Su puerta y su archivo de entrada (`export default { fetch }`) |
| `herramientas/repartidor/despliegue.ts` | Arma lo que recibe Cloudflare (las páginas, los avisos de la comunidad, `_headers` y `wrangler.json`), lo publica con Wrangler y comprueba lo publicado. Ya no arma `_redirects`: la raíz corre el Worker, y Cloudflare no aplica `_redirects` a lo que él responde |
| `herramientas/repartidor/construir.ts`, `desplegar.ts`, `comprobar.ts` | Las tres órdenes que corre el flujo: armar, publicar y comprobar. `comprobar.ts --comunidad` se corre también a mano: solo lee (paso 8.6) |
| `herramientas/repartidor/wrangler/` | La versión exacta de Wrangler y su candado. El flujo la instala fuera del repositorio, sin correr programas al instalarse |
| `.github/workflows/desplegar-repartidor.yml` | El flujo «Desplegar el repartidor» |

## Lo que el Worker le dice a la función

Es el contrato entre las dos piezas. Cada pedido de la comunidad llega a
`https://<ref>.supabase.co/functions/v1/servicio/comunidad/...` con lo de
abajo. Hasta el 11-dic-2026, también cada pedido a `/api/...` del panel, a
`.../servicio/api/...`:

| Encabezado | Qué lleva |
|---|---|
| `x-region` | La región de `SUPABASE_REGION` (hoy `sa-east-1`): Supabase corre la función en São Paulo, junto a la base (supabase.com/docs/guides/functions/regional-invocation) |
| `x-coddvisor-repartidor` | El secreto `CODDVISOR_REPARTIDOR_SECRETO`, el mismo que tiene la función. Sin él, o con otro, la función responde 403 |
| `x-coddvisor-ip` | La IP de la persona, leída de `cf-connecting-ip`. La función no puede leerla de ahí: en un pedido de un Worker a otro sitio de Cloudflare, `cf-connecting-ip` llega con la IP del Worker (developers.cloudflare.com/fundamentals/reference/http-headers/). La función la cree solo si el secreto vale |

Si la persona manda alguno de esos tres, el Worker lo descarta y pone el suyo.
Lo demás (las cookies, el `origin`, el cuerpo) pasa igual. Hoy ningún cuerpo
llega a la función: la comunidad solo tiene páginas para leer, y lo que trae
uno lo responde el Worker («Lo que la comunidad no atiende», abajo). Cuando el
servicio tenga rutas que escriben, el cuerpo pasa hasta 1 MB (`largoMaximoDelPedido`): uno más largo recibe 413
«pedido_invalido» sin llegar a la función, y uno que se corta a mitad de la
lectura, 400 con la misma clave, sin tumbar al Worker; el registro anota solo el
nombre del error. La respuesta
vuelve igual: el Worker no sigue las redirecciones, las sigue el navegador. Hay
dos excepciones. La primera: el Worker quita de la respuesta lo que agrega
Supabase (`sb-*`, `x-sb-*`, `x-deno-*`, `x-served-by` y `endpoint-load-metrics`:
el proyecto, la región, la versión y los números de cada pedido), que no es del
servicio y dice detrás de qué proyecto está la función. Como lo guardado se
sirve a todos, también lo guardado sale sin ello (desde el 22-dic-2026, como ya
lo hacía en `/api` de gestion y de Talento). La región tampoco: a quien la
pregunta con `x-coddvisor-que-region`, el Worker le dice en qué región corrió la
función con su propio encabezado, `x-coddvisor-region`, solo en lo que llegó de
la función y sin guardarla. Así la comprueba «Desplegar el servicio»; no es
reservada (este repositorio, que es público, la dice), y el proyecto no sale
nunca. En la comunidad, que no salga lo comprueba «Comprobar» después de cada
publicación (paso 8.6). Si la función repitiera el secreto o la IP, tampoco
salen. La segunda: el
Worker quita de la respuesta las cookies que el navegador rechazaría porque su
`Domain` no es la dirección pedida ni una que la contiene. Hoy es la cookie de
bots que pone el frente de Cloudflare de Supabase en cada respuesta de la
función (`__cf_bm`, `Domain=supabase.co`). No es del servicio, ningún navegador
la guarda, y como el Worker no guarda nada que ponga una cookie, con ella
ninguna página de la comunidad se guardaba. Las cookies de Coddvisor (sin
`Domain`, o con el de la dirección) pasan iguales y siguen impidiendo que se
guarde la página (corrección del 30-nov-2026).

Y al revés: en lo que responde a la comunidad, la función dice su tipo en
`x-coddvisor-tipo` (`html`, `xml` o `texto`). Supabase cambia a `text/plain` el
`text/html` que responde una función por su dirección
(supabase.com/docs/guides/functions/limits): sin esto, quien entre a la comunidad
vería el código de la página. El Worker pone el tipo de verdad desde su propia
lista, la misma del servicio (una prueba exige que digan igual), y quita ese
encabezado. Si el nombre falta o no está en su lista, deja el tipo que vino.

En la comunidad, lo que cambia algo solo se reenvía por `https`: por `http`
recibe 403 «origen» (lo mismo que responde la función cuando el origen no es el
suyo), y una página para leer va a la misma por `https`. Las páginas
y las respuestas llevan `strict-transport-security: max-age=31536000`, sin
`includeSubDomains` para no tocar a `www` ni al correo: el navegador que entró una
vez por `https` no vuelve a probar `http` en un año. Lo que de verdad cierra
`http` es **Always Use HTTPS** en Cloudflare (paso 5 de
[mudar-el-dns.md](mudar-el-dns.md)).

Si al Worker le falta algo de su configuración (el secreto, la dirección de la
función, la región o los frenos), **no reenvía nada**: responde 503 y anota en
su registro qué falta, sin escribir ningún valor.

Un secreto con algo que no es una letra visible de ASCII (un salto de línea, un
espacio, una letra con tilde) cuenta como uno que falta. Son las mismas letras
que pide para el suyo el servidor de Talento: pasan los que genera el flujo con
«nuevo» (base64url) y, desde 43 letras, todos los que acepta la función
(base64, base64url o hex). Vale para los tres secretos: el de la comunidad, el
de Talento y el de `gestion`, que sin el suyo responde como dice la tabla de
«El Worker encendido». Hasta el 22-dic-2026 el Worker miraba solo el largo, y
un secreto con un salto de línea adentro lo hacía caer en cada pedido que iba a
la función y en cada vuelta del reloj.

### Lo que la comunidad no atiende

Hoy la comunidad solo tiene páginas para leer: atiende `GET` y `HEAD`
(`METODOS_DE_LA_COMUNIDAD`).
A cualquier otro método, el servicio responde 405, con esa lista en `allow` y su
página «no existe». Desde el 22-dic-2026, el Worker responde ese mismo 405 sin
llamarlo, con la misma página: el aviso `/comunidad/avisos/no-existe`, que arma
el despliegue con la página del servicio. Lo responde antes de lo guardado y del
freno: no lee el cuerpo, no gasta ningún freno, no llama a la función y no deja
nada en el registro. Hasta entonces leía hasta 1 MB de cada uno de esos pedidos,
se lo pasaba a la función y devolvía su 405; si el cuerpo se cortaba a mitad,
dejaba una línea en el registro (lo encontró la revisión de seguridad de la
#651). Si el aviso no está entre los archivos fijos, el mismo 405 sale en JSON,
`{"error":"metodo"}`, y el registro lo anota.

La lista está en dos lugares, el Worker (`aplicaciones/repartidor/configuracion.ts`)
y el servicio (`aplicaciones/servicio/comunidad/rutas.ts`), porque una aplicación
no importa a otra (`herramientas/guardia/capas.json`). Una prueba exige que digan
igual (`herramientas/repartidor/pruebas/comunidad-y-servicio.test.ts`). Cuando el
servicio tenga rutas que escriben, su método entra en las dos, y el Worker lo
reenvía con su cuerpo y su tope. La lista dice qué sabe atender el código, no
dónde se puede escribir: abrir la comunidad para escribir en cada país sigue
siendo una fila de `comunidad.apertura` (`comunidad-etapa-2.md`, sección 3).

Sin cifrar no cambia nada: lo que no es para leer recibe 403 «origen», como
antes.

### El reloj de la copia de las guías

Con la comunidad puesta (`CODDVISOR_COMUNIDAD_ORIGEN` en `base-real` al
desplegarlo; sin ella, el Worker sale sin reloj, y uno que ya estaba se borra),
el Worker tiene un reloj (un Cron Trigger de
Cloudflare, cada 15 minutos, `DESPLIEGUE.relojDeLaCopia`). En cada vuelta le pide
a la función, por `POST`, `/comunidad/copia-de-las-guias`, con la región, el
secreto y `sin-ip` en lugar de la IP de alguien. La función le pregunta a la
base si toca: la base dice que sí una vez por hora (su ajuste
`copia_de_guias_cada_minutos`), y entonces la copia corre entera antes de
responder. Si se corta después de tomarla (el sitio no responde, por ejemplo),
la función responde 503 y el Worker lo anota: la base ya la dio por tomada, y se
intenta de nuevo pasada la hora. Si se corta antes (la base no respondió al
tomarla) o la función ni siquiera respondió, la vuelta siguiente, en 15 minutos,
vuelve a probar. La toma tiene una holgura de 2 minutos (ajuste
`copia_de_guias_holgura_minutos`): la vuelta que llega unos segundos antes que la
anterior no espera otra vuelta entera. Desde afuera, ese camino no
existe: el Worker responde 404 sin llamar a la función, y descarta el encabezado
`x-coddvisor-reloj`, sin el cual la función tampoco corre la copia. Es
decisión de la fundadora del 29-nov-2026: el servicio no deja trabajos
corriendo después de responder (regla PR-01), así que lo despierta el reloj.

Los Cron Triggers vienen con el plan gratuito de Workers y no cuentan como
pedidos de nadie. La copia necesita, además, las dos variables de la base del
sitio en el servicio (`herramientas/desplegar/LEEME.md`): sin ellas, la función
responde que ese camino no existe, y el Worker lo anota en cada vuelta.

## La web nueva

La web del sistema nuevo («Entrar con Google») sale por este mismo Worker
(`arquitectura/funciones/2026-12-12-la-web-se-publica-sola/`, decisión 1).
Se une **apagada**: lo que ve el público no cambia hasta que un administrador
la enciende. La guía para encenderla, apagarla, cambiar su secreto y volver
atrás llega con la solicitud 3 de esa función (su tarea T13). Hasta entonces,
estas dos variables no se ponen.

### El interruptor

Son dos variables de `base-real`, que el armado le pasa al Worker con el mismo
nombre. Ninguna es un secreto:

| Variable | Qué lleva |
|---|---|
| `CODDVISOR_GESTION_DIRECCION` | La dirección de la función `gestion` del sistema nuevo: `https://<proyecto>.supabase.co/functions/v1/gestion`, sin barra al final |
| `CODDVISOR_GESTION_REGION` | Su región: la misma de `SUPABASE_REGION`, la de la base |

- **Sin las dos**, el panel responde como hoy: la raíz lleva a la página de
  espera y `/api` responde 410.
- **Con una sola**, el paso «Armar las páginas y la configuración» se detiene y
  dice cuál falta, nunca su valor. Nada se publica.
- **El armado se niega** si la dirección no es la de la función `gestion` de un
  proyecto de Supabase, si es del mismo proyecto que `SUPABASE_PROYECTO_REF`
  (la base vieja) o del proyecto de la base del sitio, o si la región no es la
  de `SUPABASE_REGION`. Ningún proyecto ni región está escrito en el código: la
  base vieja y la región salen de `base-real`, y el proyecto del sitio, de su
  propia configuración (`servidor/supabase.js` de Coddvisor/web). Por eso, con
  alguna de las dos variables puesta, el trabajo que publica baja una copia del
  sitio, sin dejar credenciales guardadas y sin correr nada de ella. Si el sitio
  mueve ese archivo, un acuerdo con el sitio lo dice
  (`herramientas/repartidor/pruebas/proyecto-del-sitio.test.ts`). Lo que se lee
  es el valor escrito en ese archivo: el sitio puede reemplazarlo en Cloudflare
  con su variable `SUPABASE_URL`, y eso el armado no lo ve. Quien enciende
  confirma, en el paso de la guía, que la función es del proyecto
  `coddvisor-talento-comunidad`, que hasta el 20-dic-2026 se llamó
  `coddvisor-talento`. (Cambio del 20-dic-2026: según
  `arquitectura/propuestas/bases-por-producto.md`, la función `gestion` va en
  `coddvisor-gestion`, la base del ERP, que todavía no existe. Este paso espera
  a que se corrija su plan, pasos 8 y 10 de esa propuesta, y no se enciende
  así.)
- Si alguien pusiera a mano en Cloudflare una sola de las dos, o una mal
  escrita, el Worker sigue como hoy y anota en su registro cuál falta, sin su
  valor.

### El Worker encendido

Con las dos variables, en `app.coddvisor.com`:

| Lo que se pide | Qué responde |
|---|---|
| `/api/...` | La función `gestion`, con `x-region` (su región), `x-coddvisor-ip` (la IP de la persona) y `x-coddvisor-repartidor` con **su propio secreto**, `CODDVISOR_GESTION_SECRETO`, no el de la comunidad: quien tuviera uno no abre las dos (si fueran iguales, el Worker no lo usa). Antes, el freno de `/api` por IP (`FRENO_DE_LA_API`). Lo que la persona mande en esos encabezados se descarta, y de la consulta, el parámetro `forceFunctionRegion`, con que Supabase también deja elegir la región. El cuerpo se lee hasta 512 KB, el tope del servidor del sistema (`largoMaximoDelPedidoDeGestion`, desde el 22-dic-2026): lo que pasa no llega a `gestion`. Es más ancho que los 64 KB de Talento por el pedido más largo del sistema, ordenar los medios de cobro; la cuenta está junto a `LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA`, en `aplicaciones/servidor/src/sistema.ts`. Un `HEAD` se pide como `GET`, porque Supabase no atiende `HEAD`. Todo sale con `cache-control: private, no-store`, también los errores, sin `CDN-Cache-Control` ni los otros encabezados de las cachés, sin lo que agrega Supabase (su proyecto, su región, su versión y los números de cada pedido: `ENCABEZADOS_DE_SUPABASE`, desde el 22-dic-2026), sin la cookie de bots de Supabase y sin ninguna cookie con `Domain`: las del panel son solo de su dirección. Sin cifrar, lleva con 308 a la misma dirección por `https` |
| `/pronto`, `/inicio` y lo que cuelga de ellas | Llevan con 303 a la entrada, `/entrar`. Para eso, encendida, la carpeta de la espera corre el Worker; por la dirección de la comunidad sigue saliendo como hoy, la página fija aislada |
| Un archivo fijo que existe (`/privacidad/`, la marca) | El mismo de hoy, con su seguridad |
| `/` y toda otra página | El `index.html` de la web, de la carpeta `/web/` de lo publicado, con la política de seguridad de las páginas |

Cuando el Worker no puede llevar un pedido a `gestion`, responde como el
servidor, un problema (`application/problem+json`) con la clave de su texto:

| Qué pasó | Estado | Clave |
|---|---|---|
| La función no respondió, respondió Supabase en su lugar (500 o más sin ser un problema del servidor), el freno mismo falló, o falta `CODDVISOR_GESTION_SECRETO` o no sirve | El que corresponda (502, 503...) | `oficina.errores.sin_servidor` |
| El freno cortó | 429, con `retry-after: 60` | `oficina.errores.demasiados_pedidos` |
| El cuerpo pasa de 512 KB, o se cortó a mitad de la lectura | 413; 400 si se cortó | `identidad.errores.datos_invalidos`, la que da el servidor del sistema a un cuerpo de más de su tope |

A una navegación (como la vuelta de Google), en vez del problema, y en vez de
cualquier respuesta de 400 o más de `gestion` (la suya, o la que Supabase da en
su lugar: 404 si la función no está, 401 si pide un JWT), la lleva a `/entrar`:
una persona nunca ve un JSON. A lo que pide la web, un 4xx de `gestion` pasa
como vino, porque Better Auth responde los suyos en JSON propio. Las dos
primeras claves entran al catálogo de textos, con su frase, en la tarea T10; la
de «revise los datos» ya está.

**Lo que todavía falta para encender**, y por eso estas variables no se ponen
antes de la solicitud 3: la web armada en `/web/` (T10), el secreto de `gestion`
en el Worker (T9) y la comprobación de la web encendida (T11 y T13). Si alguien
las pusiera antes, la publicación en dos pasos la frena: espera la página de
espera, la versión encendida no responde así, y se retira con el 0 % sin que
nadie la vea. Solo si Cloudflare no respetara el encabezado («Publicar en dos
pasos») llegaría al 100 % unos minutos, hasta volver sola a la anterior.

Con la web encendida, cada página del panel corre el Worker (su `index.html` lo
sirve él), y cuenta para el tope diario de pedidos de Workers, como hoy la
comunidad. Antes de encender, el plan de pago de Workers (paso 8.7) tiene que
estar contratado.

## El registro del Worker

Lo que el Worker anota cuando algo falla queda guardado en Cloudflare, en
**Workers Logs**, para mirarlo después: le falta algo de su configuración, la
función o un freno no respondieron, una vuelta del reloj de la copia falló, o
llegó un pedido a una dirección que no atiende. Se mira en **Workers & Pages →
coddvisor-app → Observability**
(developers.cloudflare.com/workers/observability/logs/workers-logs/, leída el
29-nov-2026). Lo enciende la configuración que arma el despliegue
(`DESPLIEGUE.registro`, en `despliegue.ts`) en cada publicación: no se toca en
el panel de Cloudflare. Hasta el 29-nov-2026 no estaba encendido, y el registro
solo se veía en vivo, mientras alguien lo tenía abierto.

- **Cuánto guarda.** Viene con el plan gratuito. Desde el 1-dic-2026, el plan
  gratuito guarda hasta 0,5 GB al día para toda la cuenta, y cada línea siete
  días. Al llegar al tope del día, Cloudflare deja de guardar líneas nuevas
  hasta las 00:00 UTC, las 7 p. m. de Lima; la página habla solo de lo que
  guarda, no de los pedidos. El plan de pago trae 50 GB al mes, y cada GB de
  más cuesta 0,25 USD (developers.cloudflare.com/observability/pricing/, leída
  el 29-nov-2026). Hasta el 30-nov-2026 eran 200 000 líneas al día y tres días
  en el plan gratuito. No se llega al tope: el Worker anota solo cuando algo
  falla, o cuando el freno de entrar de Talento corta un pedido. Aun si cada uno de los 100 000 pedidos que permite el plan gratuito
  en un día dejara una línea de 2 KB, serían 0,2 GB.
- **Lo que no guarda.** Cloudflare puede escribir sola, además, una línea por
  cada pedido, con la dirección pedida (y con ella lo que alguien busca en la
  comunidad) y lo que sabe del pedido, y guardarla en sus centros de datos de
  cualquier país. Esa línea está apagada (`invocation_logs: false`), y también
  las trazas, que anotarían cada pedido del Worker a la función, con su
  consulta (`traces`). El registro tiene solo lo que anota el Worker, que no
  lleva la IP, las cookies, lo buscado ni ningún secreto: una prueba lo exige
  con cada falla que el Worker anota. Lo que no se sabe es si Cloudflare le
  agrega a cada una de esas líneas la dirección del pedido en que pasó («Lo que
  no está confirmado», abajo). Una página que salió bien no deja rastro en el
  registro: lo que se ve son las fallas y los cortes del freno de entrar de
  Talento. Para contar pedidos están las métricas
  (paso 8.7, «Una mirada cada lunes»).

## El freno por IP

Antes de reenviar, el Worker cuenta los pedidos de cada IP con el enlace de
límite de velocidad de Workers (rate limiting binding):

| Freno | A qué | Cuántos, por minuto |
|---|---|---|
| `FRENO_DE_LA_API` | Cada página de la comunidad que no está guardada (hasta el 11-dic-2026, también todo `/api` del panel) | 600 |
| `FRENO_DE_BUSCAR` | Además, `/buscar` de la comunidad, cuando no está guardada: es la página que más le cuesta a la base | 60 |

Hasta el 11-dic-2026 había un tercero, `FRENO_DE_ENTRAR` (30 por minuto), para
`/api/entrar` y `/api/abrir`. Se fue con `/api` del panel
(`arquitectura/propuestas/retirar-la-entrada-vieja.md`).

En la comunidad, el freno ancho (`FRENO_DE_LA_API`) cuenta cada página que no
está guardada; lo guardado no gasta ningún freno, ni lo que la comunidad no
atiende («Lo que la comunidad no atiende»).

Quien pasa el freno recibe 429 con `{"error":"demasiados_intentos"}` (lo mismo
que responde el servicio, así la pantalla ya sabe qué decir) y `retry-after: 60`.
En la comunidad, que no tiene un programa que traduzca ese código, recibe el
mismo 429 con el aviso «Hay mucha gente consultando. Vuelva a intentar en un
minuto.», una página con el marco y el pie de la comunidad; y si la función o el
freno no responden, el aviso «Algo falló de nuestro lado» con 502 o 503. Ese
mismo aviso sale, con el estado que dio Supabase, cuando Supabase responde en
lugar del servicio una falla de 500 o más: la función no arrancó (503), o se
pasó de su tiempo (504) o de sus recursos (546)
(supabase.com/docs/guides/functions/status-codes, leída el 28-nov-2026). Se
reconoce porque no trae `x-coddvisor-tipo`, que el servicio pone en todo lo
suyo, también en su propia página de falla. Lo de menos de 500 sale como viene.
Los avisos los arma el despliegue con las páginas del servicio y el catálogo de
textos, entre los archivos fijos de la comunidad (`/comunidad/avisos/`). Los
números están en `aplicaciones/repartidor/configuracion.ts` (`FRENOS`).

Con IPv4 el freno cuenta por la dirección entera. Con IPv6 cuenta por la red
`/64` (las cuatro primeras partes de la dirección): una casa, un celular o un
servidor alquilado suelen tener una red así entera, con millones de direcciones,
y un programa podría estrenar una en cada pedido para no llegar nunca al tope.
Una IPv4 escrita como IPv6 (`::ffff:192.0.2.1`) cuenta como la IPv4. A la
función le llega siempre la IP entera. Si el freno mismo falla, el Worker
responde 503 «interno» y lo anota, en vez de la página de error de Cloudflare.

Lo que este freno es y lo que no es, según la documentación de Cloudflare
(developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/, leída el
27-nov-2026):

- Cuenta **por centro de datos de Cloudflare**, no en todo el mundo, y se pone al
  día de a poco: puede dejar pasar algo más del número. Frena a un programa que
  insiste desde un lugar; no es un tope exacto.
- Cloudflare **no recomienda contar por IP**, porque muchas personas pueden
  compartir una. En el Perú las operadoras móviles ponen a muchos clientes
  detrás de la misma IP. Por eso los números son altos: el freno corta ataques,
  no personas. Los cupos por correo y por día van en la base (paso 22 del plan),
  que es lo único que ven todas las copias.
- **La página no dice si el enlace está en el plan gratuito.** El precio de
  Workers no lo cobra aparte ni lo menciona. Se confirma en el primer despliegue:
  si Cloudflare rechaza el enlace, el flujo falla en «Publicar» con su motivo y
  nada cambia.

**Lo que el freno no protege: el tope diario.** El freno corre dentro del
Worker, así que un pedido que el freno corta ya contó como pedido del Worker. En
el plan gratuito, 100 000 pedidos en un día (de un programa que insiste, o de un
enlace a la comunidad que circula por WhatsApp) dejan sin `/api` a todos los
negocios hasta la medianoche UTC, las 7 p. m. en Lima: Cloudflare responde su
error 1027 (developers.cloudflare.com/workers/platform/limits/). Esto ya podía
pasar con `/api`; la comunidad lo vuelve público y fácil de disparar sin querer.
Desde el 11-dic-2026, `/api` del panel ya no llega a la función
(`arquitectura/propuestas/retirar-la-entrada-vieja.md`): donde esta guía dice
que el tope deja «sin `/api` a los negocios», hoy deja sin la comunidad y sin la
raíz del panel, que corren el Worker.
Solo actúan antes del Worker una regla del WAF de Cloudflare (el plan gratuito
trae una) o el plan de pago, que no corta: cobra lo que pase de 10 millones al
mes. Lo decide usted («Lo que decide usted», abajo).

**Si el enlace no estuviera en el plan gratuito**, la alternativa sin costo es una
regla de límite de velocidad del WAF: el plan gratuito trae **una** regla, que
cuenta por IP en 10 segundos y bloquea 10 segundos, y puede mirar el camino
(developers.cloudflare.com/waf/rate-limiting-rules/, leída el 27-nov-2026). Se
haría una sola, para la búsqueda de la comunidad, en **Security → WAF → Rate
limiting rules**, y se quitarían los frenos del código en el mismo cambio. (Hasta
el 11-dic-2026 habría sido para `/api/entrar/` y `/api/abrir/`.)
Esa regla vive en el panel, no en el repositorio: por eso no es la primera opción.

### Los dos frenos de Talento

El Worker `coddvisor-talento` es otro programa, con sus propios números
(`FRENOS_DE_TALENTO`, en `aplicaciones/repartidor/configuracion.ts`):

| Freno | A qué | Cuántos, por minuto |
|---|---|---|
| `FRENO_DE_LA_API` | Todo `/api` | 600 |
| `FRENO_DE_ENTRAR` | Además, empezar a entrar: `/api/auth/sign-in` y lo que cuelga de él (R32, RF-TAL-01, desde el 25-dic-2026) | 30 |

A esos caminos solo llega un `POST` de la propia web. Antes de contar en ningún
freno y sin llamar a la función, el Worker rechaza lo que no es `POST` (405) y lo
que trae un `Sec-Fetch-Site` que no es `same-origin` o un `Origin` que no es el
de Talento (403), con la clave `identidad.errores.otro_origen`: así otra web no
gasta el cupo de quien la visita con imágenes o formularios. Sin esos dos
encabezados, el pedido sigue.

A todo lo demás de `/api` de Talento, desde el 25-dic-2026, tampoco le cuenta lo
que otra web pide por detrás (una imagen, un marco, un formulario o un programa de
su página): sale 403 antes de contar. Una página entera pedida con `GET` desde
fuera (un enlace, la vuelta de Google) pasa y cuenta. La página de un aviso
(`/aviso/...`) sigue la misma regla: a lo pedido por detrás le sale la web sin
cabecera, sin gastar el cupo. Quedan fuera los navegadores que no mandan
`Sec-Fetch-Site` y `/api` del panel.

El de entrar corre después del general y cuenta igual: la IPv4 entera o la red
`/64` de una IPv6. La vuelta de Google (`/api/auth/callback`) no lo gasta. Quien
pasa el tope recibe 429, con `retry-after: 60` y la clave
`talento.errores.demasiados_pedidos`, y el pedido no llega a la función. Cada
corte deja en el registro del Worker una línea sin la IP, «El freno
FRENO_DE_ENTRAR cortó un pedido.» (**Workers & Pages → coddvisor-talento →
Observability**): contarlas es contar los cortes. El número se cambia en un solo
lugar, si se ve que corta a personas detrás de la IP compartida de una operadora.
Sin alguno de los dos frenos, el Worker responde 503 y anota cuál falta.

**La regla de Cloudflare que se propone** (R32, decisión 6) es una capa más,
antes del Worker. Nada del código depende de ella. La decide y la pone quien
administra Cloudflare, en **Security → WAF → Rate limiting rules**:

| Qué | Valor |
|---|---|
| Camino | `/api/auth/sign-in/social` |
| Cuenta por | IP |
| Cuántos pedidos | 30 en 10 segundos |
| Qué hace | Bloquear 10 segundos |

Lo que cuesta: en el plan gratuito no se paga, pero es la **única** regla de la
zona, la misma que arriba se guarda como alternativa para la búsqueda de la
comunidad; y como mira solo el camino, vale también para `app.coddvisor.com`.
Con ese ritmo el freno del Worker ya cortó: la regla solo evita que lo que pasa
de ahí cuente para el tope diario. Si corta, la pantalla dice «demasiados
intentos» (el 429 llega sin clave y la web de Talento lo lee así). Falta
confirmar qué plan tiene la zona y qué anota Cloudflare de cada pedido que corta
(la IP y por cuánto tiempo); eso entra en la lista de quién recibe datos
(RNF-PRI-03). Los límites del plan gratuito se leyeron el 22-dic-2026
(developers.cloudflare.com/waf/rate-limiting-rules/).

## Lo que hace el fundador

Los secretos **nunca pasan por el chat, un correo, un archivo ni el
repositorio**. Se copian de una pestaña del navegador y se pegan en la otra. Los
nombres de los menús son los de la documentación del 27-nov-2026; si alguno
cambió, búsquelo por lo que hace.

### 1. Mudar el DNS

Siga [mudar-el-dns.md](mudar-el-dns.md) hasta el final, con el correo probado.

### 2. El token de Cloudflare

1. En Cloudflare, arriba a la derecha, su perfil → **API Tokens** (o, en la
   cuenta, **Manage Account → Account API Tokens**) → **Create Token** →
   **Create Custom Token** (crear uno a medida). No use la plantilla «Edit
   Cloudflare Workers»: trae muchos permisos que esto no necesita.
2. Nombre: `github-coddvisor-repartidor`.
3. **Permissions** (permisos): una sola fila, **Account → Workers Scripts →
   Edit**. Nada más.
4. **Account Resources** (a qué cuenta llega): **Include →** la cuenta de
   Coddvisor, solo esa.
5. **TTL** (vencimiento): un año desde hoy. Queda guardado en `base-real`, como
   el de Supabase, y se renueva una vez al año
   (`herramientas/desplegar/LEEME.md`, «Los tokens que quedan guardados»). El
   primero, del 27-nov-2026, se creó por 90 días y vence el 25-feb-2027: antes
   de esa fecha se renueva por un año.
6. **Continue to summary → Create Token**. Cloudflare lo muestra una sola vez:
   cópielo directo al secreto `CLOUDFLARE_API_TOKEN` del paso 3.

Si el primer despliegue falla por un permiso, el error de Wrangler dice cuál
falta: agregue solo ese y anótelo aquí. (Por confirmar: que «Workers Scripts:
Edit» alcance para subir los archivos fijos y apagar la dirección
`*.workers.dev`.)

### 3. Lo que va en el entorno «base-real» de GitHub

El entorno ya existe y ya está protegido: usted es su revisor obligatorio, solo
acepta `main` y los administradores no se saltan sus reglas. Por eso este flujo
usa ese mismo entorno y no uno nuevo: un entorno nuevo nace sin protección.

En GitHub, `Coddvisor/coddvisor` → **Settings → Environments → base-real**:

- **Add environment secret**: `CLOUDFLARE_API_TOKEN`, el token del paso 2.
- **Add environment variable**: `CLOUDFLARE_ACCOUNT_ID`, el identificador de la
  cuenta de Cloudflare (no es secreto). Está en Cloudflare, **Workers & Pages**,
  a la derecha («Account ID»), o en la página de inicio de la cuenta.
- `SUPABASE_PROYECTO_REF` ya está, y `SUPABASE_REGION` la pone la guía del
  servicio (`herramientas/desplegar/LEEME.md`, punto 1). El flujo lee las dos:
  con ellas le dice al Worker adónde llamar y qué región pedir, las mismas que
  comprueba «Desplegar el servicio».
- `CODDVISOR_ORIGEN` (`https://app.coddvisor.com`) también la pone la guía del
  servicio, en el mismo punto. El flujo saca de ahí la única dirección en que el
  Worker atiende el panel: sin ella, o mal escrita, no arma nada y lo dice.

Nunca en **Repository secrets**: un secreto del repositorio lo lee cualquier
flujo, sin aprobación.

### 4. El token de Supabase, solo para un secreto nuevo

El flujo guarda el secreto compartido en Supabase con la CLI, igual que la
ceremonia de la llave del portero. Usa el token de Supabase que queda guardado
en `base-real` como `SUPABASE_ACCESS_TOKEN` (`herramientas/desplegar/LEEME.md`,
«Los tokens que quedan guardados»). Con «conservar» no lo usa.

### 5. La primera vez: desplegar con un secreto nuevo

1. **Actions → Desplegar el repartidor → Run workflow**, rama `main`. «El
   secreto»: **nuevo**. **Run workflow**.
2. El flujo tiene dos trabajos. «Revisar el sistema» corre `npm run verificar`
   sin ver ningún secreto. Solo si pasa, «Desplegar el repartidor» instala Wrangler, arma las páginas, hace un ensayo sin publicar,
   publica y comprueba que el panel responde como el panel. Ese segundo trabajo
   no instala las dependencias del sistema: así ninguna de ellas puede leer los
   tokens. Publica en dos pasos («Publicar en dos pasos», abajo). Con «nuevo»
   (desde el 12-dic-2026):
   1. genera en la máquina de GitHub 32 bytes al azar y le pide a GitHub que los
      tape en el registro;
   2. sube la versión nueva del Worker con ese valor, sin ponerla en línea, y la
      prueba con el 0 % de las visitas;
   3. recién si respondió bien, los guarda en Supabase como
      `CODDVISOR_REPARTIDOR_SECRETO` (desde ese momento la función rechaza a la
      versión anterior);
   4. pasa la versión nueva al 100 % (vuelve a pasar).

   Nadie ve el secreto: ni usted, ni el registro, ni el repositorio. Viaja por
   dos archivos temporales que solo lee el programa y que se borran al terminar.
   Hasta el 12-dic-2026 el orden era otro: primero Supabase, después el Worker.
3. «Publicar» termina con «Listo: el repartidor está publicado, y el Worker y
   la función comparten un secreto nuevo».
4. Después viene el paso «Comprobar», que pide `app.coddvisor.com`. **La
   primera vez termina en rojo**, porque el dominio todavía no está en el Worker
   (es el paso 6): es lo esperado, y lo dice el mensaje. Agregue el dominio y
   corra el flujo otra vez, con «conservar»: esa corrida tiene que terminar en
   verde.

**Si falla antes del paso 3**, o en él (Supabase), la versión nueva se retira y
nada cambió. **Si falla después** (Wrangler no la pasa al 100 %, o no anda con
todas las visitas y vuelve sola), Supabase ya tiene el secreto nuevo y la versión
en línea el viejo: la comunidad responde 403 hasta que corra otra vez el flujo
con «nuevo». El error lo dice. Si Wrangler no deja subir la versión, publica
directo, con el orden de antes. **Si falla
«Comprobar»** después de la primera vez, siga
[Si el paso Comprobar termina en rojo](#si-el-paso-comprobar-termina-en-rojo).

### 6. El dominio `app.coddvisor.com`

Una sola vez, después del primer despliegue: en Cloudflare, **Workers & Pages →
coddvisor-app → Settings → Domains & Routes → Add → Custom Domain**, escriba
`app.coddvisor.com` y guarde (developers.cloudflare.com/workers/configuration/routing/custom-domains/).
Cloudflare crea el registro del DNS y el certificado. No debe existir antes un
registro `app` en el DNS: hoy no existe. El Worker atiende el panel solo en la
dirección de `CODDVISOR_ORIGEN`: a cualquier otro dominio que se le agregue le
responde que no existe (404).

El dominio se agrega en el panel y no en la configuración del Worker a
propósito: así el token de GitHub no necesita permisos sobre el DNS.

### 7. Comprobar a mano

Cada corrida del flujo ya termina comprobando lo más importante (su paso
«Comprobar»: la raíz y `/pronto/`). Esto es lo demás, una vez, desde una
terminal cualquiera:

```bash
curl -sI https://app.coddvisor.com/pronto/
```

Tiene que responder 200 con `content-security-policy`, `x-content-type-options:
nosniff`, `referrer-policy: same-origin` y `strict-transport-security`. La
política deja cargar solo lo de `app.coddvisor.com`. Hasta el 11-dic-2026
dejaba pasar también `https://challenges.cloudflare.com`, para la prueba de que
es una persona (Turnstile) de las pantallas de entrar, que se retiraron.

```bash
curl -sI http://app.coddvisor.com/pronto/ | head -3
```

Tiene que responder 301 (o 308) hacia `https://app.coddvisor.com/pronto/`. Si
responde 200, falta encender **Always Use HTTPS** (paso 5 de
[mudar-el-dns.md](mudar-el-dns.md)).

```bash
curl -sI https://app.coddvisor.com/
```

Tiene que responder 303 hacia `/pronto/`.

Y `/api` del panel:

```bash
curl -s -D - https://app.coddvisor.com/api/negocios -o /dev/null
```

Tiene que responder 410 con `{"error":"no_disponible"}` y sin
`x-sb-edge-region`: desde el 11-dic-2026, `/api` del panel no llega a la
función. Que el Worker llegue a la función con su secreto se ve por la
comunidad:

```bash
curl -s -D - -H 'cookie: __Host-coddvisor-comprobacion=1' https://comunidad.coddvisor.com/espacios -o /dev/null
```

Tiene que responder como página (`text/html`), 200, o 404 con la comunidad
cerrada, y sin ninguno de los encabezados que agrega Supabase (`sb-*`,
`x-sb-*`, `x-deno-*`, `x-served-by` ni `endpoint-load-metrics`, la lista
`ENCABEZADOS_DE_SUPABASE`): desde el 22-dic-2026 el Worker los quita, también
`x-sb-edge-region`. La cookie hace que el Worker no la sirva de lo guardado.
Para ver la región, pregúntela:

```bash
curl -s -D - -H 'cookie: __Host-coddvisor-comprobacion=1' -H 'x-coddvisor-que-region: si' https://comunidad.coddvisor.com/espacios -o /dev/null
```

Tiene que traer `x-coddvisor-region: sa-east-1` (la función corrió en São
Paulo). Y la función llamada directo, sin pasar por el Worker, tiene que
responder 403:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<ref>.supabase.co/functions/v1/servicio/api/negocios
```

La página de la comunidad lee la base: si responde así, la función llega a ella
por el Worker. Lo mismo hace la comprobación del final del flujo «Desplegar el
servicio» (`herramientas/desplegar/LEEME.md`, «Qué hace el flujo», paso 2,
puntos 7 y 8), salvo una cosa: que no salga lo de Supabase lo mira «Comprobar»
(paso 8.6), desde el 22-dic-2026, en todo lo que pide a la comunidad. Mira lo
mismo que esta orden: lo de la lista, con la regla con que el Worker lo quita.
Un encabezado nuevo de Supabase con otro nombre no lo quita el Worker ni lo ve
ninguna de las dos. «Desplegar el servicio» no lo mira: cuando una misma unión
publica los dos, corre antes que el repartidor y vería el Worker de antes.
Supabase Auth ya no se prueba por el Worker: desde que se retiró la entrada
vieja, ninguna ruta pública llega a él.

Lo que la comunidad no atiende lo responde el Worker, sin la función. Se mira
con `OPTIONS`, que no escribe nada; un `POST` responde igual:

```bash
curl -s -D - -X OPTIONS -H 'x-coddvisor-que-region: si' https://comunidad.coddvisor.com/espacios -o /dev/null
```

Tiene que responder 405 como página (`text/html`), con `allow: GET, HEAD`, sin
`x-coddvisor-region` y sin ningún encabezado `sb-*` ni `x-sb-*`: el Worker dice
la región solo en lo que llegó de la función, y lo de Supabase solo puede venir
de ella. Si trae alguno, el Worker publicado es anterior a la #662 y todavía se
lo pasa a la función. Uno anterior a la #651 no dice la región, pero deja ver lo
de Supabase. El 22-dic-2026, con la versión que publicó la #662, respondió así.
Esto tampoco lo mira ninguna comprobación.

### 8. La comunidad, para abrirla a la lectura

Son los pasos que pide la sección 20 de
`arquitectura/propuestas/comunidad-etapa-2.md` antes de abrir
`comunidad.coddvisor.com` para leer. Van en orden y de a uno: no empiece un paso
si el anterior no salió bien. Cada uno dice qué hacer, cómo saber que salió bien
y qué pasa si falla.

**Todo se hace con la comunidad cerrada.** Mientras la base no tenga la fila que
la abre (paso 8.9), cada página responde «La comunidad abre pronto» y le pide a
Google que no la guarde. Así lo que depende de Cloudflare y de Supabase de verdad
se comprueba antes de que llegue la primera persona que lea, y si algo sale mal no lo ve
nadie.

**Dónde está cada paso**, leído el 29-nov-2026 con `dig`, `curl` y la lista de
variables de `base-real`, sin cambiar nada:

| Paso | Estado | Cómo se supo |
|---|---|---|
| El DNS de `coddvisor.com` en Cloudflare ([mudar-el-dns.md](mudar-el-dns.md)) | **Hecho** | `dig +short NS coddvisor.com` da `ajay.ns.cloudflare.com.` y `hadlee.ns.cloudflare.com.`; `app.coddvisor.com` responde por el Worker, y por `http` lleva a `https` con 301 |
| 8.1 Las tres variables | Falta | `base-real` no tiene ninguna de las tres |
| 8.2 a 8.6 El servicio, el repartidor, el nombre, el dominio y la comprobación | Falta | `comunidad.coddvisor.com` no existe en el DNS |
| 8.7 El plan de Workers | Falta: lo contrata usted, y puede ser hoy | Decidido el 29-nov-2026: entra en el presupuesto aprobado |
| 8.8 Lo de la sección 3 de la propuesta | En revisión | Cada punto tiene su solicitud o ya está hecho: en el paso 8.8 |
| 8.9 Abrir | Falta: va al final | La migración espera en Coddvisor/coddvisor#160, con «No unir todavía» en su título; antes se une Coddvisor/coddvisor#166, la de las pruebas |

#### 8.1 Las tres variables

**Qué hacer.** En GitHub, `Coddvisor/coddvisor` → **Settings → Environments →
base-real** (directo:
<https://github.com/Coddvisor/coddvisor/settings/environments/28766945274/edit>).
En **Environment variables**, **Add environment variable** (agregar variable del
entorno), una por cada fila. Ninguna es un secreto. Copie el nombre y el valor
tal cual, sin espacios antes ni después.

| Nombre | Valor | La lee |
|---|---|---|
| `CODDVISOR_COMUNIDAD_ORIGEN` | `https://comunidad.coddvisor.com` (sin barra al final) | El repartidor (de aquí saca la dirección que atiende como la comunidad, como saca la del panel de `CODDVISOR_ORIGEN`) y el servicio (la dirección única de cada página para Google) |
| `CODDVISOR_SITIO_ORIGEN` | `https://www.coddvisor.com` | El repartidor (el pie de sus avisos) y el servicio (el pie de cada página, las guías, el libro de reclamaciones y la privacidad) |
| `CODDVISOR_COMUNIDAD_PAIS` | `PE` | El servicio: sin ella, no atiende la comunidad |

Solo estas tres. Las dos de la copia de las guías
(`CODDVISOR_SITIO_BASE_DIRECCION` y `CODDVISOR_SITIO_BASE_CLAVE_PUBLICA`, que
están en la misma tabla de `herramientas/desplegar/LEEME.md`) van mucho
después, en el paso 8.8: encienden la copia de datos personales. Nunca en
**Repository variables**, y nunca a mano en el panel de Supabase: las guarda el
flujo del servicio (paso 8.2). El repartidor y el servicio leen las
mismas, con las mismas reglas: una sola dirección de la comunidad para los dos.

**Cómo saber que salió bien.** La página de `base-real` muestra las tres entre
sus variables, con esos valores. Todavía no cambia nada para nadie: ningún
programa las lee hasta el paso 8.2.

**Si falla.** Si escribió mal una, corríjala con el lápiz junto a su nombre. No
hay apuro: el paso 8.2 las revisa antes de tocar nada y dice cuál está mal.

#### 8.2 El servicio

**Qué hacer.** **Actions → Desplegar el servicio → Run workflow**, rama `main`,
**Run workflow**. Su paso «Revisar las variables del entorno»
revisa las tres del servicio con las mismas reglas que él usa al arrancar. Su
paso «Guardar las variables...» las guarda en **Edge Functions → Secrets** de
Supabase (`herramientas/desplegar/LEEME.md`, «Qué hace el flujo»). Como todo
despliegue, publica lo que hoy está en `main`: si `main` trae otros cambios del
servicio que todavía no se publicaron, salen también.

**Cómo saber que salió bien.** La corrida termina en verde. En Supabase, en el
proyecto **coddvisor-sistema**, **Edge Functions → Secrets** muestra los tres
nombres. El panel sigue igual: `curl -sI https://app.coddvisor.com/` responde
303.

**Si falla.** Si una variable está mal escrita, la corrida termina en «Revisar
las variables del entorno», dice cuál y no toca nada: corríjala (paso 8.1) y
corra otra vez. Una variable de la comunidad mal escrita nunca deja sin `/api` a
los negocios: el servicio no atiende la comunidad y lo anota en su registro. Si
falla en otro paso, siga lo que dice `herramientas/desplegar/LEEME.md` para ese
paso.

#### 8.3 El repartidor

**Qué hacer.** **Actions → Desplegar el repartidor → Run workflow**, rama `main`,
«El secreto»: **conservar**, **Run workflow**, y apruebe la corrida. El armado
saca la dirección de la comunidad de `CODDVISOR_COMUNIDAD_ORIGEN`, leída igual
que la lee el servicio, revisa que no sea la del panel ni la del sitio, y arma
los avisos de la comunidad. Sin `CODDVISOR_COMUNIDAD_ORIGEN`, ni mira
`CODDVISOR_SITIO_ORIGEN`: una variable de la comunidad mal puesta no detiene los
cambios del panel.

**Cómo saber que salió bien.** La corrida termina en verde. Su paso «Comprobar»
deja en el resumen un aviso, «La comunidad todavía no responde...»: es lo
esperado hasta el paso 8.5.

**Si falla.** Si falla antes de «Publicar», nada cambió: el mensaje dice por qué.
Si «Comprobar» termina en rojo, puede que el panel no responda: siga
[Si el paso Comprobar termina en rojo](#si-el-paso-comprobar-termina-en-rojo),
que empieza por volver a la versión anterior.

#### 8.4 El nombre libre

**Qué hacer.** En Cloudflare, `coddvisor.com` → **DNS → Records**: busque
`comunidad`.

**Cómo saber que salió bien.** No hay ningún registro con ese nombre. El
29-nov-2026, `dig +short comunidad.coddvisor.com` no devolvía nada.

**Si falla.** Si hay uno, no lo borre sin saber de qué es: anótelo y pregunte.
El dominio de un Worker crea su propio registro, y uno anterior lo estorba: la
documentación de Cloudflare dice que no se puede crear sobre un nombre que ya
tiene un CNAME; de un A o un AAAA no dice nada
(developers.cloudflare.com/workers/configuration/routing/custom-domains/, leída
el 29-nov-2026).

#### 8.5 El dominio

**Qué hacer.** Igual que el paso 6: **Workers & Pages → coddvisor-app → Settings
→ Domains & Routes → Add → Custom Domain**, escriba `comunidad.coddvisor.com` y
toque **Add Custom Domain**. Cloudflare crea el registro del DNS y el
certificado. Va después de los pasos 8.1 a 8.3 a propósito: cuando la dirección
empieza a responder, el servicio y el Worker ya la conocen. Al revés, con el
dominio puesto y sin la variable, las pantallas del panel saldrían por esa
dirección sin su aislamiento.

**Cómo saber que salió bien.** En **Domains & Routes** aparece
`comunidad.coddvisor.com` junto a `app.coddvisor.com`, y en unos minutos
`dig +short comunidad.coddvisor.com` devuelve direcciones de Cloudflare. Si en
los primeros minutos el navegador dice que la conexión no es segura, espere: el
certificado tarda en salir. Si sigue así después de una hora, avise.

**Si falla.** Si Cloudflare no deja agregarlo, su mensaje dice por qué; casi
siempre es un registro que ya existe (paso 8.4). Para quitar el dominio, vea
«Para dejar de atender la comunidad», al final de este paso.

#### 8.6 Comprobar, con la comunidad cerrada

**Qué hacer.** **Actions → Desplegar el repartidor → Run workflow**, rama `main`,
«El secreto»: **conservar**, **Run workflow**, y apruebe la corrida, igual que
en el paso 8.3. Publica otra vez el mismo Worker, y su paso «Comprobar» pide la
comunidad como cualquiera desde afuera: la página `/espacios`, la página de
espera del panel (`/pronto/`) por la dirección de la comunidad, un pedido `HEAD` a una dirección
nueva, la misma página otra vez (para ver que la memoria de 60 segundos
guarda), `robots.txt` y el aviso del freno. En todo lo que responde, también
en cada intento, mira además que no venga nada de lo que el Worker quita de lo
que agrega Supabase: el proyecto, la región, la versión y el número de cada
pedido. La lista y su regla están en el paso 7. Al final dice un solo veredicto
en palabras simples: no hace falta leer encabezados. La corrida tarda unos
minutos.

Hágalo con la comunidad todavía cerrada: cada página responde «La comunidad
abre pronto», y cada comprobación funciona igual que con la comunidad abierta.
Lo que depende de Cloudflare o de Supabase de verdad (el tipo que cambia
Supabase, la memoria de 60 segundos, el aislamiento de `/pronto/`, el `HEAD`) se
ve así antes de abrir.

Lo mismo, sin publicar: una sesión de Claude puede correr, dentro de `sistema/`,
`node herramientas/repartidor/comprobar.ts --comunidad https://comunidad.coddvisor.com`.
Solo lee, no cambia nada y dice el mismo veredicto. Sirve también después de
cambiar algo en el panel de Cloudflare, que no publica el Worker, y para ver un
caso que el flujo no puede ver (abajo, la variable mal escrita).

**Cómo saber que salió bien.** La corrida termina en verde. Ábrala: arriba, en
su resumen, una nota titulada «La comunidad» dice **«La comunidad está lista:
pasó las 7 comprobaciones del paso 8.6...»**. Falta solo lo que se mira en el
navegador:

- Abra `https://comunidad.coddvisor.com` en la computadora y en un celular.
  Tiene que verse la página «La comunidad abre pronto» (ya abierta, la de la
  comunidad), con su logo y sus colores. Si ve letras y signos (el código de la
  página), no siga y avise.
- Abra `https://comunidad.coddvisor.com/comunidad/avisos/demasiados`. Tiene que
  verse el aviso «Hay mucha gente consultando», con el pie del sitio: es lo que
  ve quien lee cuando el freno corta.

Si todo salió así, lo técnico está listo. Lo que queda es su decisión (8.7), lo
legal (8.8) y abrir (8.9).

**Si falla.** La corrida sigue en verde, a propósito: el panel está bien. En el
resumen, en lugar de la nota, hay un aviso titulado «La comunidad» que dice qué
pasó y qué hacer. Si salió mal más de una cosa, dice primero la que pide no
seguir. Es uno de estos casos:

| Si el aviso dice... | Qué pasó | Qué hacer |
|---|---|---|
| «todavía no responde» | La dirección no existe todavía, su certificado no salió, o `CODDVISOR_COMUNIDAD_ORIGEN` está mal escrita | Si no hizo el paso 8.5, es lo esperado. Si lo hizo, compare primero la dirección que dice el aviso con la que agregó: si no son iguales, es el caso de «no reconoce la dirección», abajo, y no espere. Si son iguales, espere unos minutos, que el certificado tarda, y compruebe otra vez |
| «salen como texto» | El Worker no pone el tipo: quien entre vería el código de la página | No siga: corra otra vez el paso 8.3 y avise |
| «El servicio no atiende la comunidad» | Al servicio le falta una de las tres variables, o tiene una mal escrita | Revise las tres (paso 8.1) y que el paso 8.2 haya terminado bien. El registro del servicio (**Edge Functions → servicio → Logs**) dice cuál falta o está mal escrita |
| «Algo falló de nuestro lado» | Lo más común: la función no arranca (por ejemplo, le falta una variable o un secreto) y responde Supabase en su lugar | El registro del servicio dice por qué; si no dice nada, el del Worker («El registro del Worker», arriba) |
| «El Worker no reconoce la dirección» | Casi siempre, `CODDVISOR_COMUNIDAD_ORIGEN` mal escrita (por ejemplo, `codvisor`). Mientras tanto, las pantallas del panel salen por esa dirección sin protección | En este orden: quite el dominio («Para dejar de atender la comunidad», abajo), corrija la variable (paso 8.1), corra los pasos 8.2 y 8.3 (el servicio también guardó la dirección mala) y vuelva a agregar el dominio (paso 8.5). El registro del Worker anota «Llegó un pedido a una dirección que este Worker no atiende» |
| «sin su aislamiento» | Las pantallas del panel salen por la dirección de la comunidad sin lo que las aísla | No siga: quite el dominio («Para dejar de atender la comunidad») y avise |
| «robots.txt les da a los buscadores otra dirección» | El servicio guardó otro `CODDVISOR_COMUNIDAD_ORIGEN` que el repartidor (por ejemplo, se corrigió en `base-real` y se corrió solo el paso 8.3) | Corra otra vez el paso 8.2 |
| «dejó de responder a mitad» | La dirección respondió y después no | Compruebe otra vez en unos minutos; si vuelve a pasar, avise |
| «la memoria no guarda porque las páginas traen una cookie que pone Supabase» | El Worker que responde es anterior al que quita la cookie de bots de Supabase (`__cf_bm`, `Domain=supabase.co`), o recién se está publicando | Si acaba de publicar, espere un minuto y compruebe otra vez. Si sigue igual, corra «Desplegar el repartidor» |
| «la memoria no guarda porque las páginas traen una cookie de esta dirección» | Una página igual para todos pone una cookie de Coddvisor: el Worker nunca guarda lo que pone una cookie, a propósito | Avise |
| «le dicen al navegador que las guarde»: «Browser Cache TTL» | Las páginas que salen de la memoria llegan al navegador con las 4 horas que la zona pone por defecto. Lo que se retire seguiría a la vista para quien ya lo abrió | Si acaba de publicar, espere un minuto y compruebe otra vez. Si sigue igual, corra «Desplegar el repartidor». Si después sigue igual, avise («Lo que no está confirmado», abajo, dice lo que se sabe) |
| «dejan ver datos de Supabase que el Worker debería quitar» | Todavía responde una versión anterior, porque la publicación tarda en llegar a todo Cloudflare. O alguien volvió atrás a mano a una de antes del 22-dic-2026, o el Worker dejó de quitarlos en alguna respuesta. Quien lee no nota nada; quien mire los encabezados ve, por ejemplo, detrás de qué proyecto de Supabase está la función | Si acaba de publicar, espere un minuto y compruebe otra vez. Si sigue igual, avise. No hace falta volver atrás («Publicar en dos pasos», abajo, dice por qué). Mientras tanto puede seguir con 8.7 y 8.8; para abrir (8.9), el veredicto tiene que decir «lista» |
| Cualquier otra cosa (el `HEAD`, la memoria, el aviso del freno, o el navegador cuando no es la zona) | Algo de Cloudflare o de Supabase no hace lo que dice su documentación | Avise: el aviso dice qué |

El flujo comprueba la dirección con que se publicó el Worker: si
`CODDVISOR_COMUNIDAD_ORIGEN` está mal escrita, pide la dirección mal escrita,
que no existe, y dice «todavía no responde» con esa dirección. Por eso se
comparan las dos antes de esperar. La orden a mano, con la dirección de verdad,
dice directamente «El Worker no reconoce la dirección».

Si además dice que otras comprobaciones no salieron bien, arregle primero lo
que dice y compruebe otra vez: el aviso siguiente dice lo que quede. Cada
comprobación está en el registro del paso «Comprobar» de la corrida, en una
línea con ✔ si salió bien, o con ✘ y lo que se vio. Son para quien revisa, o
para una sesión de Claude: usted no necesita leerlas.

#### 8.7 El plan de Workers de 5 USD al mes

**Lo decidió usted el 29-nov-2026**: entra en el presupuesto aprobado, y lo
contrata usted (sección 19 de la propuesta). **Sin el plan de pago, la
comunidad no se abre para leer** (paso 8.9):
un pico de lectores dejaría sin `/api` a los negocios hasta la medianoche UTC
(«Lo que el freno no protege», arriba). Con el plan de pago no se corta nada:
trae 10 millones de pedidos al mes, y cada millón de más cuesta 0,30 USD
(developers.cloudflare.com/workers/platform/pricing/, leída el 29-nov-2026).

**Cuándo: en cualquier momento antes de abrir (8.9), también hoy, antes que
los otros pasos.** No hace falta tenerlo para conectar el dominio: cerrada, la
comunidad no tiene ninguna página que alguien quiera compartir, y quien quiera
gastar el tope diario a propósito ya puede hacerlo hoy con `/api`. Sí hace falta
antes de abrir: abierta, un enlace que circule por WhatsApp puede pasar el tope
diario del plan gratuito. (Hasta el 28-nov-2026 este paso decía «sin el plan de
pago, no se conecta el dominio».)

**Qué hacer.**

1. **El plan.** Con la cuenta de Coddvisor abierta en Cloudflare, abra
   <https://dash.cloudflare.com/?to=/:account/workers/plans>: es **Workers &
   Pages → Plans** (a veces hay que bajar en la página para verlo). Si le
   pregunta qué cuenta, elija la de Coddvisor. Elija **Workers Paid** y
   confirme la compra. La documentación de precios no dice el camino (leída el
   29-nov-2026); el enlace es el que da la comunidad de Cloudflare
   (community.cloudflare.com, «How to subscribing to the Workers Paid plan?»).
   Si el menú cambió, búsquelo por lo que hace.
2. **Una alerta de gasto**, en lugar de la alerta diaria de pedidos que pedía la
   propuesta, que Cloudflare no tiene para Workers: su lista de avisos no trae
   ninguno de Workers, y el aviso de uso por producto (en **Notifications**, el
   de «Usage Based Billing») es para los planes Pro o más
   (developers.cloudflare.com/notifications/notification-available/, leída el
   29-nov-2026). La alerta de gasto sí existe: **Manage Account → Billing →
   Billable Usage → Create budget alert**, con su correo y un monto de 1 USD, y
   **Save** (developers.cloudflare.com/billing/manage/budget-alerts/, leída el
   29-nov-2026). Mira lo que se cobra por uso, aparte de los 5 USD del plan, y
   avisa con un solo correo en cada periodo de cobro (un mes), cuando eso pasa
   del monto. No corta nada. 1 USD son unos 3,3 millones de pedidos de más en
   el mes (1 ÷ 0,30 = 3,3). Según el anuncio de Cloudflare del 21-abr-2026
   (developers.cloudflare.com/changelog), la calcula una vez al día: avisa al
   día siguiente, no en el momento. Es solo para cuentas que pagan por uso
   («Pay-as-you-go»); si en su cuenta no aparece «Create budget alert», queda
   la mirada de los lunes.
3. **Una mirada cada lunes** a los pedidos de la semana: **Workers & Pages →
   coddvisor-app**, sus métricas, que se ven de a una semana
   (developers.cloudflare.com/workers/observability/metrics-and-analytics/).
   Si en la semana pasan de 2,3 millones, el mes va camino de pasar los 10
   millones del plan: 10 millones ÷ 4,3 semanas que tiene un mes = 2,3
   millones por semana. Avise: hay que ver de dónde salen.
4. **No ponga un tope de gasto** (**Billing → Spend Management**): al llegar al
   tope, Cloudflare corta todos los Workers de la cuenta hasta el periodo
   siguiente, también el `/api` de los negocios
   (developers.cloudflare.com/workers/platform/spend-management/, leída el
   28-nov-2026). Es justo lo que el plan de pago viene a evitar.

**Cómo saber que salió bien.** En **Workers & Pages**, el plan dice que es el de
pago. En **Manage Account → Billing** aparece la suscripción de 5 USD al mes, y
en **Billable Usage**, la alerta de 1 USD.

**Si falla.** Si el pago no pasa, nada cambia: el Worker sigue en el plan
gratuito y la comunidad sigue cerrada. No siga al paso 8.9.

#### 8.8 Lo de la sección 3 de la propuesta

**Qué hacer.** Nada aquí: cada punto tiene su propio camino. Esta es la lista
que la solicitud de la migración (paso 8.9) pide completa antes de unirla. Al
29-nov-2026:

| Lo que tiene que estar | Dónde está |
|---|---|
| 1. Usted aprueba las respuestas de ejemplo, y un contador revisa las de SUNAT y planilla | En revisión: la carga («Lo que carga el equipo», 4 de 4) espera en Coddvisor/coddvisor#164. Unirla es aprobar su texto |
| 2. Las copias de respaldo semanales (reglamento de datos, art. 51.1) | En revisión: Coddvisor/coddvisor#165 (nace apagada) |
| 3. El banco de datos inscrito y el envío a Brasil comunicado (arts. 42.1 y 21.2) | En revisión: la guía para hacerlo, en Coddvisor/coddvisor#161 |
| 4. El aviso de privacidad del sitio dice que las preguntas de las guías se muestran también en la comunidad, y dónde | En revisión: Coddvisor/coddvisor#162 |
| 5. La corrección del sitio: sus funciones públicas devuelven solo lo que muestra la página | **Hecho.** Unida en Coddvisor/coddvisor#113 y aplicada en la base del sitio el 28-nov-2026 (`LEEME.md` de Coddvisor/web, «Preguntas en las guías», «Para encenderlo», paso 4) |
| 6. Un camino para quien aparece en una pregunta y quiere que se quite: el correo del equipo y el libro de reclamaciones, al pie de cada página | En las páginas desde la segunda solicitud de la etapa 2 (sección 22 de la propuesta). Si el abogado pide algo más para abrir solo para leer, se suma |
| 7. El plan de Workers y la dirección conectada | Pasos 8.5 y 8.7 |

Y lo que se lee: sin las preguntas de ejemplo (punto 1) ni la copia de las
preguntas de las guías (abajo), la comunidad abriría vacía.

**Cómo saber que salió bien.** Cada punto está unido a `main` o aprobado por
usted, y la solicitud de la migración lo marca.

**Si falla.** Si falta uno, no se abre: la comunidad sigue cerrada, sin costo
ni riesgo.

**Y después, encender la copia de las guías.** La copia ya está en `main`
(Coddvisor/coddvisor#158): el reloj del Worker la despierta cada 15 minutos y
corre una vez por hora («El reloj de la copia de las guías», arriba). Trae a la
base del sistema las preguntas de las guías con su firma, así que va recién
cuando estén los puntos 2 a 5. Mientras tanto, cada vuelta del reloj deja en el
registro del Worker «La copia de las guías respondió 404»: es lo esperado.

- **Qué hacer.** Primero, una sesión de Claude aplica en la base del sitio,
  con el conector de Supabase y su visto bueno, las dos migraciones de
  `LEEME.md` de Coddvisor/web, «Preguntas en las guías», «Para encenderlo», pasos 5 y 6 (el
  paso 5 pide antes el aviso de privacidad, punto 4). Después, en `base-real`
  (paso 8.1), las dos variables de la copia, juntas:
  `CODDVISOR_SITIO_BASE_DIRECCION` y `CODDVISOR_SITIO_BASE_CLAVE_PUBLICA`. Qué
  valor lleva cada una lo dice `herramientas/desplegar/LEEME.md`, en la tabla
  de las variables de la comunidad. Y corra otra vez el paso 8.2.
- **Cómo saber que salió bien.** El paso 8.2 termina en verde. Pasados 15
  minutos, hasta la vuelta siguiente del reloj, abra el registro del Worker
  (**Workers & Pages → coddvisor-app → Observability**, «El registro del
  Worker», arriba): después de la hora de la corrida, ya no aparece «La copia de
  las guías respondió...». No hace falta mirarlo mientras pasa: guarda cada
  línea siete días. Lo copiado se ve al abrir (paso 8.9).
- **Si falla.** Si el registro anota otro número, la copia se cortó: se vuelve
  a intentar pasada la hora, y el registro del servicio (**Edge Functions →
  servicio → Logs**) dice por qué. Nada de lo que ya se copió se pierde, y la
  comunidad sigue cerrada.

#### 8.9 Abrir

**Qué hacer.** Cuando los pasos 8.1 a 8.8 estén listos, se une la solicitud de
la migración que abre la comunidad para leer en Perú,
[Coddvisor/coddvisor#160](https://github.com/Coddvisor/coddvisor/pull/160). Es
la que lleva en su título «No unir todavía» y trae una fila nueva en
`comunidad.apertura`. Su descripción tiene la lista de lo que debe estar antes.

1. **Que la pongan al día.** Pídale a una sesión de Claude que ponga al día la
   #160: si en `main` hay una migración con un nombre posterior al suyo, la
   renombra con uno posterior a la última, y vuelve a sellarla. Casi seguro va a
   hacer falta, porque la carga de las preguntas de ejemplo (8.8, punto 1)
   llega después. **No use el botón «Update branch» de GitHub**: no cambia el
   nombre. Una migración que queda antes de la última ya aplicada no se aplica,
   y además traba todo despliegue del servicio y toda migración siguiente, y
   sacarla de `main` pide un cambio de reglas.
2. **Únala.** En la #160, **Ready for review** (está en borrador para que nadie
   la una sin querer) y después **Merge pull request**. Antes tiene que estar
   unida la de las pruebas,
   [Coddvisor/coddvisor#166](https://github.com/Coddvisor/coddvisor/pull/166): así unir la #160 arranca solo
   «Migraciones a la base real».
3. **La migración se aplica sola** al terminar ese flujo (desde el 2-dic-2026
   no espera aprobación). La comunidad abre en el
   instante en que la migración se aplica; escribir sigue cerrado hasta la
   etapa 4.

**Cómo saber que salió bien.** La corrida termina en verde. Abra
`https://comunidad.coddvisor.com/espacios`: en lugar de «La comunidad abre
pronto», se ven los espacios. Puede tardar hasta 60 segundos, lo que el Worker
guarda una página. Y desde una terminal:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://comunidad.coddvisor.com/espacios
```

Tiene que responder `200`.

**Si falla.** Si la migración falla, su transacción se deshace entera, la
comunidad sigue cerrada y el registro de la corrida dice por qué. Para cerrarla
otra vez después de abrir, lo más rápido es quitar el dominio («Para dejar de
atender la comunidad», abajo). Para cerrarla en la base hace falta otra
migración, con una fila nueva que diga que no se lee: la fila que abrió no se
borra, porque la tabla solo se anexa.

#### Lo que no hace falta para leer: Google y Turnstile

La sección 20 de la propuesta pide también permitir en Supabase la vuelta de
Google a `comunidad.coddvisor.com`, y el dominio en Turnstile. Los dos sirven
para «Entrar a la comunidad», la tercera solicitud de la etapa 2, que todavía no
existe: para leer no hay botón «Entrar» ni nada que pida Google o la prueba de
que es una persona (sección 3 de la propuesta). Por eso no van ahora, sino con
esa solicitud:

- **La vuelta de Google.** Su dirección exacta la fija esa solicitud. Agregar
  hoy `https://comunidad.coddvisor.com/**` en **Authentication → URL
  Configuration → Redirect URLs** dejaría que Supabase mande la vuelta de
  Google a cualquier página de la comunidad sin que nada la necesite. Va con su
  camino exacto, como las dos de `app.coddvisor.com` (`sistema/supabase/LEEME.md`,
  paso 2).
- **Turnstile.** Esa solicitud decide si la comunidad usa el widget de
  `app.coddvisor.com` o uno propio. Si usa el mismo, se agrega
  `comunidad.coddvisor.com` a sus dominios (**Hostname management** del widget
  `Coddvisor app`, `sistema/supabase/turnstile.md`, paso 1).

#### Para dejar de atender la comunidad

Quite el dominio del Worker (**Workers & Pages → coddvisor-app → Settings →
Domains & Routes**, el menú junto a `comunidad.coddvisor.com`). Con eso basta:
la dirección deja de llegar al Worker, y el panel sigue igual. Si además quiere
sacar la comunidad del armado, después quite de `base-real` las tres variables
del paso 8.1, las tres juntas, y corra el paso 8.3. Juntas, porque el servicio
las lee juntas: con el país y sin el origen, «Desplegar el servicio» se niega en
su paso «Revisar las variables del entorno». Y en ese orden, primero el dominio:
con el dominio puesto y sin la variable, las pantallas del panel saldrían por
esa dirección sin su aislamiento. Quitarlas de `base-real` no las borra de
Supabase, pero sin el dominio nadie llega a esas páginas.

## Después

- **Un cambio de código** del repartidor o de las pantallas: al unirlo a `main`,
  el flujo arranca solo con «conservar» y publica sin esperar aprobación. El
  Worker guarda su secreto entre despliegues. Si el mismo cambio toca también la
  función, los dos flujos arrancan a la vez, pero el repartidor espera a que
  «Desplegar el servicio» de esa misma versión termine (su trabajo «Esperar a
  que se publique el servicio»): así las pantallas nuevas no salen antes que la
  función que llaman. Si el servicio falla, el repartidor tampoco publica:
  termina en rojo y dice qué hacer. Cuando el servicio publique, corra este
  flujo a mano (**Run workflow**, rama `main`). Si mientras espera se une a `main`
  otro cambio del Worker o de las pantallas, esa corrida no publica, se cancela
  sola (queda en gris, no en rojo) y la del cambio nuevo publica lo último; si el cambio nuevo es de otra cosa,
  sigue (`herramientas/desplegar/LEEME.md`, «En cada despliegue»).
- **Cambiar el secreto** (por ejemplo, si cree que se filtró): el flujo a mano
  con «nuevo» (usa el token de Supabase del paso 4). Mientras corre, la comunidad
  puede responder 403 unos segundos, entre que Supabase guarda el nuevo y el Worker
  se publica. Para cambiarlo sin ese corte haría falta que la función acepte dos
  secretos a la vez por un rato; hoy no lo hace.
- **El token de Cloudflare vence** en la fecha del paso 2: cree otro igual, por
  un año, y reemplace el secreto en `base-real` (el lápiz junto a su nombre).
  Los pasos, y qué hacer si cree que se filtró, están en
  `herramientas/desplegar/LEEME.md`, «Renovar o cambiar el token de
  Cloudflare».

## Publicar en dos pasos

Desde el 12-dic-2026, toda versión del Worker sale primero a nadie
(`arquitectura/funciones/2026-12-12-la-web-se-publica-sola/`, decisión 2). Es
el paso «Publicar» del flujo (`despliegue.ts`, `publicarEnDosPasos`), con
«conservar» y con «nuevo»:

1. **Qué versión está en línea, y cómo anda.** `wrangler deployments status
   --json` dice la versión con el 100 %: es a la que se vuelve si algo sale mal.
   Antes de tocar nada, se pide el panel y la comunidad como cualquiera, sin
   esperar: si con esa versión el panel ya no respondía como el panel (por
   ejemplo, Cloudflare le pide a la máquina de GitHub que pruebe que es una
   persona), los errores lo dicen; y la comunidad de la nueva se compara con
   cómo andaba.
2. **Subir sin publicar.** `wrangler versions upload` sube la versión nueva,
   con sus archivos fijos, sin ponerla en línea. Con «nuevo», con el secreto
   nuevo (`--secrets-file`, que se suma a los que ya tiene). Su número lo deja
   Wrangler en el archivo de `WRANGLER_OUTPUT_FILE_PATH`.
3. **El 0 %.** `wrangler versions deploy <anterior>@100% <nueva>@0%`: la nueva
   está en línea, pero solo la recibe quien pide su número.
4. **Probarla.** «Publicar» pide `app.coddvisor.com` con el encabezado
   `Cloudflare-Workers-Version-Overrides: coddvisor-app="<nueva>"`, que elige
   esa versión aunque tenga el 0 %
   (developers.cloudflare.com/workers/versions-and-deployments/version-overrides/,
   leída el 12-dic-2026). Mira lo mismo que «Comprobar»: la raíz, la página de
   espera y `/api`. El Worker dice qué versión respondió en
   `x-coddvisor-version` solo cuando el encabezado pide esa misma versión, y la
   prueba exige la pedida. Un pedido con ese encabezado no lee ni deja nada en
   lo guardado de la comunidad: las versiones comparten esa memoria. Con la
   comunidad, si andaba con la versión en línea, tiene que andar con la nueva.
   Con «nuevo» la comunidad no se prueba aquí: Supabase todavía no tiene el
   secreto.
   - **Si no responde bien**, se retira (`versions deploy <anterior>@100%`):
     nadie la vio sin pedirla. El flujo termina en rojo y lo dice; si respondió
     403, con la pista de Security → Events, y si con la anterior el panel
     tampoco andaba, también lo dice: puede que no sea culpa de la nueva. Así un
     arreglo no pasa mientras el panel falle con cualquier versión: se arregla
     primero la causa (decisión 2 del plan).
   - **Si responde bien pero otra versión**, puede que el reparto todavía no
     llegue a todo Cloudflare: se prueba otra vez. Si sigue así (Cloudflare no
     respeta el encabezado), pasa al 100 % y se comprueba con todas las visitas,
     con la vuelta atrás. Una versión que en algún intento respondió y anduvo
     mal no pasa por «otra versión».
5. **Con «nuevo», Supabase.** Si la versión respondió bien con el 0 %, recién
   ahora se guarda el secreto en Supabase; si no puede, retira la versión nueva
   y nada cambió. Si no se la pudo probar con el 0 %, el secreto se guarda
   después de comprobarla con el 100 %.
6. **El 100 %.** `wrangler versions deploy <nueva>@100%`, que además pone el
   registro del Worker (`observability`), y `wrangler triggers deploy`, que pone
   el reloj de la comunidad y lo demás que no va en una versión. Si `triggers
   deploy` falla, publica directo (`wrangler deploy`), que lo pone; si eso
   también falla, vuelve sola a la anterior.
7. **Comprobar otra vez**, ahora que la nueva tiene todas las visitas, sin
   elegirla: el encabezado `x-coddvisor-que-version` le pregunta al Worker qué
   versión responde, y la comprobación exige la nueva, como la recibe cualquiera.
   Mientras el reparto llega a todo Cloudflare puede responder la anterior: se
   reintenta. Con la comunidad, si andaba, también. Si el panel o la comunidad no
   responden como deben, o al final sigue respondiendo otra versión, **vuelve
   sola** a la anterior (`wrangler rollback <anterior>`), lo confirma con
   `deployments status` y termina en rojo diciéndolo. Si con la anterior el
   panel tampoco andaba al empezar (por ejemplo, la dejó una corrida que se
   cortó), lo dice: el panel sigue sin andar.

Antes de cada cambio en Cloudflare (el 0 %, el retiro, el 100 % y la vuelta
atrás), «Publicar» lee otra vez qué versión está en línea. Si no es la que dejó
esta corrida (por ejemplo, alguien volvió atrás a mano en el panel de
Cloudflare), se detiene sin tocar nada y lo dice. Por eso, antes de volver
atrás a mano, se cancela la corrida que esté en curso («Si el paso Comprobar
termina en rojo»).

Si Wrangler no sube la versión o no la pone con el 0 %, «Publicar» publica
directo (`wrangler deploy`) y comprueba con todas las visitas, con la misma
vuelta atrás. Si Wrangler no dice qué versión está en línea, publica directo,
como antes, y lo dice: sin la anterior no hay a qué volver. Las pruebas de todo
esto corren contra un Wrangler de ensayo (`pruebas/wrangler-de-ensayo.ts`,
`pruebas/dos-pasos.test.ts` y las de la revisión adversaria,
`pruebas/dos-pasos-*.test.ts`).

Después de «Publicar» sigue el paso «Comprobar», como antes: mira el panel
otra vez y deja el veredicto de la comunidad.

Que la comunidad deje salir lo que agrega Supabase lo dice ese veredicto (paso
8.6), y **no hace retirar la versión nueva ni volver atrás**: «Publicar» mira
solo que la página de la comunidad ande. Por tres razones:

- Lo que sale no es un secreto ni un dato personal: la función exige su propio
  secreto, y saber detrás de qué proyecto está no la abre.
- Un Worker que deja de quitarlo no llega a publicarse: lo atrapan antes de
  unir sus pruebas (`aplicaciones/repartidor/pruebas/comunidad-supabase.test.ts`)
  y las de «Comprobar» (`pruebas/comprobar.test.ts`), con un Supabase de prueba
  que lo agrega. Lo que queda por ver después de publicar es sobre todo una
  versión anterior que todavía responde, y volver atrás no lo arregla.
- Retirar la nueva o volver atrás detiene toda la versión, con lo demás que
  traiga, por algo que quien lee no nota.

Se podría volver atrás solo cuando la nueva lo deja salir y la anterior no, con
un dato aparte del de «anda»; no se hizo, por lo de arriba.

Si todo falla y se reintenta, las
comprobaciones de un trabajo tardan hasta 27 minutos, y el tope del trabajo es
de 60 minutos: el doble y algo más, para instalar, armar y publicar (una
prueba, `pruebas/tiempos-del-flujo.test.ts`, exige que alcance).

**Lo que mostró la primera publicación en `main`** (13-dic-2026, corrida
49046591485, con «conservar»):

- El encabezado eligió la versión en `app.coddvisor.com` y en
  `comunidad.coddvisor.com`, que son dominios propios: con el 0 % de las visitas
  respondió la nueva.
- `versions deploy` dejó puesto el registro del Worker (`observability`).
- `triggers deploy` dejó el reloj de la comunidad, cada 15 minutos.
- Después del 100 %, «Comprobar» salió bien y la comunidad pasó las 6
  comprobaciones del paso 8.6. No hubo que volver atrás.

**Lo que esa publicación no mostró:**

- Si el encabezado elige también los archivos fijos: su respuesta no dice qué
  versión los sirvió (la documentación dice que elige «la versión y sus
  archivos», y no nombra los dominios propios).
- Que el reloj corra: se ve en el registro del Worker en Cloudflare, no en la
  corrida.
- Que `versions upload --secrets-file` deje los demás secretos, como dice su
  ayuda («se suma a los de antes»): solo se usa con «nuevo».

Si alguna vez el encabezado no anduviera, «Publicar» lo dice («sigue respondiendo
otra versión que la pedida») y se comprueba con el 100 %: no hace falta hacer
nada.

## Si el paso Comprobar termina en rojo

El último paso del flujo, «Comprobar», pide el panel como cualquiera desde
afuera, sin ningún secreto, en la dirección con que se publicó el Worker (la
que sale de `CODDVISOR_ORIGEN`). La raíz tiene que llevar con 303 a `/pronto/`,
`/pronto/` tiene que responder 200 con una página, y `/api/` del panel, 410
«no_disponible», sin llegar a la función: desde el 11-dic-2026 la entrada vieja
está retirada (`arquitectura/propuestas/retirar-la-entrada-vieja.md`). Esa
última la exige solo este flujo: «Desplegar el servicio» corre antes, y este lo
espera. Primero espera 30
segundos, porque la publicación tarda en llegar a todo Cloudflare, y después
prueba hasta 6 veces, con 10 segundos entre una y otra. Si el panel nunca
responde bien, tarda como mucho 260 segundos en terminar en rojo: 30 de
espera, 50 entre los 6 intentos (5 esperas de 10) y hasta 180 en los pedidos (3
por intento, de hasta 10 segundos cada uno). Si la comunidad está publicada,
después hace en su dirección las comprobaciones del paso 8.6, con la página
hasta 6 veces y la memoria hasta 3, y deja su veredicto en el resumen de la
corrida: con la comunidad, tarda hasta 200 segundos más. Nunca la pone en
rojo: su dirección se conecta aparte (paso 8.5).

Si termina en rojo, el Worker nuevo **ya está publicado**, y puede que el panel
no muestre su página de espera, o que `/api` del panel llegue otra vez a la
función. En este orden:

1. **Vuelva a la versión anterior**, sin esperar. Primero cancele la corrida de
   «Desplegar el repartidor» que esté en curso, si hay una (**Actions →** la
   corrida **→ Cancel workflow**): si no, al ver que alguien cambió la versión en
   línea se detiene sin tocar nada, pero puede haber dejado su versión con el
   0 %. Después, en Cloudflare, **Workers &
   Pages → coddvisor-app → Deployments**, el ícono de tres puntos a la derecha
   de la versión que estaba antes de esta corrida → **Rollback**
   (developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/,
   leída el 28-nov-2026). La vuelta también tarda unos segundos en llegar a
   todo Cloudflare. Después, `curl -sI https://app.coddvisor.com/` (paso 7)
   tiene que volver a responder 303.
2. **Revise `CODDVISOR_ORIGEN`** en `base-real` (paso 3): tiene que ser
   exactamente `https://app.coddvisor.com`. Con una letra cambiada, el armado la
   acepta, el Worker atiende el panel en otra dirección y a `app.coddvisor.com`
   le responde que no existe (404).
3. **Publique otra vez**: **Actions → Desplegar el repartidor → Run workflow**,
   rama `main`, «conservar». Tiene que terminar en verde.

Dos casos en que el rojo no viene del Worker, y no hace falta volver atrás:

- **La primera vez** (paso 5), antes de agregar el dominio (paso 6): no hay
  versión anterior y `app.coddvisor.com` todavía no existe. Agregue el dominio y
  publique otra vez.
- **Si el mensaje dice 403**: mire en Cloudflare, **Security → Events**, si le
  pidió a la máquina de GitHub que pruebe que es una persona. Entonces el panel
  puede estar bien: compruébelo a mano (paso 7) antes de volver atrás.

Si la corrida que terminó en rojo era con «nuevo», la versión anterior puede
traer el secreto viejo: Cloudflare crea una versión nueva cada vez que cambia
un secreto, y no dice qué hace con él la vuelta atrás (leída el 28-nov-2026).
Después de volver, si la página de la comunidad del paso 7 responde 403, el
Worker y la función ya no comparten el secreto: cuando el panel ande, corra el flujo con
«nuevo».

Este paso no vuelve atrás solo: «Publicar» ya probó la versión con el 0 % y con
el 100 %, y si fallaba volvió sola («Publicar en dos pasos», arriba). Si el rojo
llega recién aquí, lo más probable es que venga de la comprobación y no del
Worker (el caso del 403), y una vuelta automática desharía un cambio bueno, quizá
con su secreto nuevo, sin que nadie lo mire. Hasta el 12-dic-2026, ningún paso
volvía atrás solo.

## Lo que decide usted

- **El plan de Workers de 5 USD al mes, antes de abrir la comunidad** (paso 8.7).
  Decidido el 29-nov-2026: entra en el presupuesto aprobado y lo contrata usted,
  en cualquier momento antes de abrir. Sin él, la comunidad no se abre para
  leer. Con él, la alerta de gasto y la mirada de los lunes del mismo paso, en
  vez de la alerta diaria de pedidos que pedía la propuesta y que Cloudflare no
  tiene.
- **Qué protege el tope diario.** El freno no lo protege: corre dentro del
  Worker, y lo que corta ya contó («Lo que el freno no protege», arriba). En el
  plan gratuito, 100 000 pedidos en un día dejan sin `/api` a todos los negocios
  hasta las 7 p. m. de Lima. Lo que actúa antes del Worker es una regla del WAF
  de Cloudflare, en **Security → WAF**, o el plan de pago, que no corta y cobra
  lo que pase de 10 millones al mes. Esta guía no configura ni contrata ninguna
  de las dos. Si elige la regla, vive en el panel y no en el repositorio:
  anótela en esta guía.

## Lo que no está confirmado

- **Con la web nueva encendida**, lo que dijo la revisión adversaria de la
  solicitud 1 y que se mira antes de encender (tareas T11 y T14): un camino de
  `/api` con una barra escrita como `%2F` llega a `gestion` tal cual, con su
  secreto. Si el enrutador de Supabase la leyera como barra y juntara los `..`,
  el pedido iría a otra función del mismo proyecto (Talento), que lo rechaza
  porque su secreto es otro. No se sabe si lo hace. La otra cosa que dijo, los
  encabezados que pone Supabase (como `x-sb-edge-region`), se cerró el
  22-dic-2026: el Worker los quita de lo que responde `gestion`, Talento y la
  comunidad. En la comunidad, una comprobación que necesite la región se la
  pregunta al Worker (`x-coddvisor-que-region`), como «Desplegar el servicio»;
  en `gestion` y Talento, todavía no la dice.

- Que la caché del centro de datos (`caches.default`) guarde de verdad lo que
  el Worker le pone en `comunidad.coddvisor.com`: las pruebas usan una caché de
  prueba en Node. Lo comprueba «Comprobar» (paso 8.6). Si no guardara,
  cada página llamaría a la función.
- Que Cloudflare sirva los avisos de la comunidad (`/comunidad/avisos/demasiados`)
  desde su archivo `.html`, sin la extensión en la dirección. Si no, quien lee
  vería el freno en JSON y el Worker lo anota en su registro. Lo comprueba
  «Comprobar» (paso 8.6).
- **Lo guardado y el navegador: confirmado el 1-dic-2026, salvo una medición.**
  El 30-nov-2026, lo que salía de lo guardado llegaba al navegador con
  `max-age=14400`, las 4 horas del «Browser Cache TTL» de la zona `coddvisor.com`.
  Desde la #183, el Worker vuelve a poner `max-age=0` en todo lo que sale de lo
  guardado (`deLoGuardado`). Con el Worker de `main` 2964449 (la #183 y la #185,
  publicado por la corrida 46556953077), se midió el 1-dic-2026:
  - `node herramientas/repartidor/comprobar.ts --comunidad https://comunidad.coddvisor.com`
    pasa las 6 comprobaciones del paso 8.6, también «sale de lo guardado, y el
    navegador no la guarda».
  - `/espacios`, pedida dos veces: la segunda sale con `cf-cache-status: HIT`,
    `x-coddvisor-guardada: si` y `public, max-age=0, s-maxage=60`.
  - `/espacios` con un parámetro nuevo, que solo el Worker descarta de la llave de
    lo guardado: sale de lo guardado y con `max-age=0`. La marca la pone el Worker,
    y Cloudflare no la cambia después.

  **Lo que no se explica.** Un rato antes, la misma prueba con un parámetro nuevo
  dio `max-age=14400`. Lo más probable es que respondiera todavía un Worker
  anterior a la #183, pero no se puede confirmar: Cloudflare no dice en la
  respuesta qué versión respondió. Si «Comprobar» vuelve a decir «Browser Cache
  TTL» después de publicar el repartidor, espere unos minutos y compruebe otra vez.
  Si sigue igual, avise: no hay un ajuste de la zona probado para esto.

  **Lo que no sirve.** Una regla de caché solo para `comunidad.coddvisor.com`
  (**Cache Rules**, **Browser TTL: Respect origin**), que la #183 dejaba como plan
  B, probablemente no haría nada. Con un Worker, las Cache Rules se comparan con
  los pedidos que hace el Worker (a `supabase.co`), no con el del visitante
  (developers.cloudflare.com/cache/interaction-cloudflare-products/workers-cache-rules/,
  leída el 1-dic-2026). Tampoco se cambia el «Browser Cache TTL» de toda la zona:
  no hace falta, y tocaría también `www`, `app` y `talento`.
- Que el enlace de límite de velocidad esté en el plan gratuito (ver «El freno
  por IP»).
- Que «Workers Scripts: Edit» alcance para todo lo que hace `wrangler deploy`
  aquí (archivos fijos, frenos, apagar `*.workers.dev`, encender el registro).
  El primer despliegue lo dice. Para el registro, el primero que lo trae: si el
  permiso no alcanza, «Publicar» falla con el permiso que falta y el Worker
  sigue como estaba. Agregue solo ese permiso al token (paso 2) y anótelo aquí.
- Que Wrangler lea `invocation_logs` dentro de `observability.logs`, como dice
  la documentación de su configuración. Si no lo conociera, lo diría como
  advertencia («Unexpected fields») en el paso «Ensayo sin publicar», y Cloudflare
  guardaría la línea de cada pedido («El registro del Worker»).
- Que Cloudflare no les agregue a las líneas que anota el Worker la dirección del
  pedido en que pasaron. La documentación no lo dice. Si se la agrega, una falla
  durante una búsqueda dejaría guardado lo buscado, siete días, en Cloudflare.
  Se ve abriendo en **Observability** una línea que el Worker anotó al atender
  un pedido (no una del reloj, que no atiende a nadie): abajo de cada una están
  sus datos. Si la trae, lo tiene que saber quien revisa la privacidad antes de
  abrir (paso 8.8, puntos 3 y 4): se decide si se deja así o se apaga el
  registro guardado.
- Que `traces: { enabled: false }` apague las trazas, que anotan la dirección
  entera de cada pedido del Worker a la función, con su consulta. La página dice
  cómo encenderlas, no cómo apagarlas. Hoy «enabled» enciende solo el registro,
  porque las trazas están en prueba, pero Cloudflare anuncia que más adelante
  las encenderá también
  (developers.cloudflare.com/workers/observability/traces/, leída el
  29-nov-2026). Apagadas por su nombre, eso no debería cambiar nada.
- Que un `wrangler deploy` sin rutas en la configuración no le quite al Worker
  el dominio que se agregó en el panel. La documentación no lo dice. Si pasara,
  `app.coddvisor.com` dejaría de responder después de un despliegue: el paso
  «Comprobar» del flujo terminaría en rojo, y la salida es declarar el dominio en la
  configuración (`routes` con `custom_domain: true`), con un token que además
  tenga permiso sobre la zona.
- Que Wrangler funcione instalado sin sus programas de instalación
  (`--ignore-scripts`: `esbuild` y `workerd` traen uno). El ensayo sin publicar
  lo dice antes de tocar nada.
- Que `_headers` también se aplique a lo que el Worker sirve con
  `env.ASSETS.fetch`. No hace falta: si una página llega al Worker, él mismo le
  pone los encabezados.
- Que `wrangler deploy --secrets-file` deje intactos otros secretos del Worker.
  Hoy el Worker tiene uno solo.
- Que **Always Use HTTPS** venga encendido en una zona nueva. La documentación no
  lo dice: por eso la guía del DNS pide encenderlo y comprobarlo con `curl`.
- Que el Worker vea `http:` en la dirección de un pedido sin cifrar (la prueba lo
  supone, como lo dice la documentación de `request.url`). Con **Always Use
  HTTPS** encendido, ese pedido ni siquiera llega al Worker.
