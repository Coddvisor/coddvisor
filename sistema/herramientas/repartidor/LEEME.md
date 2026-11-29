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
| Las pantallas (`/entrar/`, `/inicio/`, sus estilos y logos) | Los archivos fijos de Cloudflare, sin correr el Worker: no cuestan y no cuentan para el tope diario del plan gratuito |
| `/` | El Worker: lleva a `/entrar/`, como en el modo de prueba de la computadora |
| `/api/...` | El Worker: frena por IP y lo pasa a la función `servicio` de Supabase, en São Paulo |
| En `comunidad.coddvisor.com`, sus estilos, colores y logos (`/comunidad/`, `/marca/`, `/diseno/`) | Los archivos fijos, sin correr el Worker |
| En `comunidad.coddvisor.com`, todo lo demás (las páginas, `/sitemap.xml`, `/robots.txt`) | El Worker: lo que tiene guardado lo sirve sin llamar a nadie, también a un pedido `HEAD`; si no, frena por IP (la búsqueda, además, por su freno) y lo pasa a la función con `/comunidad` delante. Un `HEAD` que no está guardado se lo pide a la función como `GET`, porque Supabase no nombra `HEAD` entre lo que atienden sus funciones: lo guarda igual y responde sin cuerpo. De la consulta pasa solo lo que lee cada página: `vista` y `desde` en el inicio y en cada espacio, `q` en la búsqueda, nada en las demás. Lo que la función marca como igual para todos se guarda hasta 60 segundos, después de responder (nadie espera a que se guarde), y nunca para quien trae una cookie de Coddvisor. Si un freno corta, la función no responde o Supabase responde en su lugar con su propia falla, quien lee ve un aviso de la comunidad, no un código. `/favicon.ico` responde que no existe, sin llamar a la función |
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
Actions, desde `main` y con su aprobación. Arranca solo al unir a `main` un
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
| `herramientas/repartidor/construir.ts`, `desplegar.ts`, `comprobar.ts` | Las tres órdenes que corre el flujo: armar, publicar y comprobar |
| `herramientas/repartidor/wrangler/` | La versión exacta de Wrangler y su candado. El flujo la instala fuera del repositorio, sin correr programas al instalarse |
| `.github/workflows/desplegar-repartidor.yml` | El flujo «Desplegar el repartidor» |

## Lo que el Worker le dice a la función

Es el contrato entre las dos piezas. Cada pedido a `/api/...` llega a
`https://<ref>.supabase.co/functions/v1/servicio/api/...` con:

| Encabezado | Qué lleva |
|---|---|
| `x-region` | La región de `SUPABASE_REGION` (hoy `sa-east-1`): Supabase corre la función en São Paulo, junto a la base (supabase.com/docs/guides/functions/regional-invocation) |
| `x-coddvisor-repartidor` | El secreto `CODDVISOR_REPARTIDOR_SECRETO`, el mismo que tiene la función. Sin él, o con otro, la función responde 403 |
| `x-coddvisor-ip` | La IP de la persona, leída de `cf-connecting-ip`. La función no puede leerla de ahí: en un pedido de un Worker a otro sitio de Cloudflare, `cf-connecting-ip` llega con la IP del Worker (developers.cloudflare.com/fundamentals/reference/http-headers/). La función la cree solo si el secreto vale |

Si la persona manda alguno de esos tres, el Worker lo descarta y pone el suyo.
Lo demás (las cookies, el `origin`, el cuerpo) pasa igual, y la respuesta vuelve
igual: el Worker no sigue las redirecciones, las sigue el navegador.

Y al revés: en lo que responde a la comunidad, la función dice su tipo en
`x-coddvisor-tipo` (`html`, `xml` o `texto`). Supabase cambia a `text/plain` el
`text/html` que responde una función por su dirección
(supabase.com/docs/guides/functions/limits): sin esto, quien entre a la comunidad
vería el código de la página. El Worker pone el tipo de verdad desde su propia
lista, la misma del servicio (una prueba exige que digan igual), y quita ese
encabezado. Si el nombre falta o no está en su lista, deja el tipo que vino.

`/api` solo se reenvía por `https`: un pedido por `http` recibe 403 «origen» (lo
mismo que responde la función cuando el origen no es el del panel). Las páginas
y las respuestas llevan `strict-transport-security: max-age=31536000`, sin
`includeSubDomains` para no tocar a `www` ni al correo: el navegador que entró una
vez por `https` no vuelve a probar `http` en un año. Lo que de verdad cierra
`http` es **Always Use HTTPS** en Cloudflare (paso 5 de
[mudar-el-dns.md](mudar-el-dns.md)).

Si al Worker le falta algo de su configuración (el secreto, la dirección de la
función, la región o los frenos), **no reenvía nada**: responde 503 y anota en
su registro qué falta, sin escribir ningún valor.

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

## El freno por IP

Antes de reenviar, el Worker cuenta los pedidos de cada IP con el enlace de
límite de velocidad de Workers (rate limiting binding):

| Freno | A qué | Cuántos, por minuto |
|---|---|---|
| `FRENO_DE_LA_API` | Todo `/api` | 600 |
| `FRENO_DE_ENTRAR` | Además, `/api/entrar` y `/api/abrir`, solos o con lo que cuelga de ellos (`/api/entrar/correo`) | 30 |
| `FRENO_DE_BUSCAR` | Además, `/buscar` de la comunidad, cuando no está guardada: es la página que más le cuesta a la base | 60 |

En la comunidad, el freno ancho (`FRENO_DE_LA_API`) cuenta cada página que no
está guardada; lo guardado no gasta ningún freno.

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
Solo actúan antes del Worker una regla del WAF de Cloudflare (el plan gratuito
trae una) o el plan de pago, que no corta: cobra lo que pase de 10 millones al
mes. Lo decide usted («Lo que decide usted», abajo).

**Si el enlace no estuviera en el plan gratuito**, la alternativa sin costo es una
regla de límite de velocidad del WAF: el plan gratuito trae **una** regla, que
cuenta por IP en 10 segundos y bloquea 10 segundos, y puede mirar el camino
(developers.cloudflare.com/waf/rate-limiting-rules/, leída el 27-nov-2026). Se
haría una sola, para `/api/entrar/` y `/api/abrir/`, en **Security → WAF → Rate
limiting rules**, y se quitarían los dos frenos del código en el mismo cambio.
Esa regla vive en el panel, no en el repositorio: por eso no es la primera opción.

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
2. Cuando «Revisar el sistema» termine bien, apruebe la corrida (**Review
   deployments**, marque `base-real`, **Approve and deploy**).
3. El flujo tiene dos trabajos. «Revisar el sistema» corre `npm run verificar`
   sin ver ningún secreto. Solo si pasa, «Desplegar el repartidor» le pide su
   aprobación, instala Wrangler, arma las páginas, hace un ensayo sin publicar,
   publica y comprueba que el panel responde como el panel. Ese segundo trabajo
   no instala las dependencias del sistema: así ninguna de ellas puede leer los
   tokens. Con «nuevo»:
   1. genera en la máquina de GitHub 32 bytes al azar y le pide a GitHub que los
      tape en el registro;
   2. los guarda en Supabase como `CODDVISOR_REPARTIDOR_SECRETO` (desde ese
      momento la función rechaza al Worker viejo);
   3. publica el Worker con el mismo valor (vuelve a pasar).

   Nadie ve el secreto: ni usted, ni el registro, ni el repositorio. Viaja por
   dos archivos temporales que solo lee el programa y que se borran al terminar.
4. «Publicar» termina con «Listo: el repartidor está publicado, y el Worker y
   la función comparten un secreto nuevo».
5. Después viene el paso «Comprobar», que pide `app.coddvisor.com`. **La
   primera vez termina en rojo**, porque el dominio todavía no está en el Worker
   (es el paso 6): es lo esperado, y lo dice el mensaje. Agregue el dominio y
   corra el flujo otra vez, con «conservar»: esa corrida tiene que terminar en
   verde.

**Si falla en el paso 2** (Supabase), nada cambió. **Si falla en el paso 3**
(Wrangler), Supabase ya tiene el secreto nuevo y el Worker no: `/api` responde
403 hasta que corra otra vez el flujo con «nuevo». El error lo dice. **Si falla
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
«Comprobar»: la raíz y `/entrar/`). Esto es lo demás, una vez, desde una
terminal cualquiera:

```bash
curl -sI https://app.coddvisor.com/entrar/
```

Tiene que responder 200 con `content-security-policy`, `x-content-type-options:
nosniff`, `referrer-policy: same-origin` y `strict-transport-security`. La
política deja cargar solo lo de `app.coddvisor.com` y, para la prueba de que es
una persona (Turnstile, `sistema/supabase/turnstile.md`),
`https://challenges.cloudflare.com` en `script-src` y `frame-src`.

```bash
curl -sI http://app.coddvisor.com/entrar/ | head -3
```

Tiene que responder 301 (o 308) hacia `https://app.coddvisor.com/entrar/`. Si
responde 200, falta encender **Always Use HTTPS** (paso 5 de
[mudar-el-dns.md](mudar-el-dns.md)).

```bash
curl -sI https://app.coddvisor.com/
```

Tiene que responder 303 hacia `/entrar/`.

Cuando la función `servicio` esté desplegada:

```bash
curl -s -D - https://app.coddvisor.com/api/negocios -o /dev/null
```

Tiene que traer `x-sb-edge-region: sa-east-1` (la función corrió en São Paulo) y
responder 401 (no hay sesión). Y la función llamada directo, sin pasar por el
Worker, tiene que responder 403:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<ref>.supabase.co/functions/v1/servicio/api/negocios
```

Estos dos solo prueban que el Worker llega a la función con su secreto: el 401 de
`/api/negocios` sale antes de tocar la base. Que la función llegue a la base y a
Supabase Auth lo prueba la comprobación del final del flujo «Desplegar el
servicio», que entra con contraseña por `app.coddvisor.com`
(`herramientas/desplegar/LEEME.md`, «Qué hace el flujo», paso 2, punto 7). Esa es la que
vale antes de abrir el registro.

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
**Run workflow**, y apruebe la corrida (**Review deployments**, marque
`base-real`, **Approve and deploy**). Su paso «Revisar las variables del entorno»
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
deja en el resumen un aviso de que la comunidad no responde como página: es lo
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

**Qué hacer.** Desde una terminal cualquiera y desde el navegador, lo de abajo.
Si prefiere no leer encabezados, pídale a una sesión de Claude que corra estas
órdenes y le diga, en palabras simples, si todo salió como dice aquí: solo
leen, no cambian nada. Cada página responde «La comunidad abre pronto», y cada comprobación funciona
igual que con la comunidad abierta. Lo que depende de Cloudflare o de Supabase
de verdad (el tipo que cambia Supabase, la memoria de 60 segundos, el aislamiento
de `/entrar/`, el `HEAD`) se ve así antes de abrir.

**Cómo saber que salió bien, y si falla**, comprobación por comprobación:

```bash
curl -s -D - -o /dev/null https://comunidad.coddvisor.com/espacios
```

Muestra solo los encabezados de la respuesta (`-o /dev/null` tira el cuerpo).
Con la comunidad cerrada, tiene que responder 404 con `content-type: text/html;
charset=utf-8`, `content-security-policy: default-src 'none'; ...` y
`strict-transport-security`: es la página «La comunidad abre pronto». Ya
abierta, lo mismo con 200. Si sale otra cosa:

- `content-type: text/plain`: el Worker no está poniendo el tipo, y quien entre
  verá el código de la página. No siga: corra otra vez el paso 8.3 y avise.
- `content-type: application/json` (con `content-security-policy`): el
  servicio no atiende la comunidad. Revise las tres variables (paso 8.1) y que
  el paso 8.2 haya terminado bien. El registro del servicio (**Edge Functions →
  servicio → Logs**) dice cuál falta o está mal escrita.
- 500 o más, con `content-type: text/html`: es el aviso «Algo falló de nuestro
  lado». Lo más común es que la función no arranque (por ejemplo, le falta una
  variable o un secreto) y responda Supabase en lugar del servicio. El registro
  del servicio dice por qué; si no dice nada, mire el del Worker (abajo).
- 404 con `content-type: application/json` y sin `content-security-policy` ni
  `strict-transport-security`: el Worker no reconoce la dirección. Casi siempre
  es `CODDVISOR_COMUNIDAD_ORIGEN` mal escrita (por ejemplo, `codvisor`), y
  mientras tanto las pantallas del panel salen por esa dirección sin su
  aislamiento. En este orden: quite el dominio («Para dejar de atender la
  comunidad»), corrija la variable (paso 8.1), corra los pasos 8.2 y 8.3 (el
  servicio también guardó la dirección mala) y vuelva a agregar el dominio
  (paso 8.5). El registro en vivo del Worker (**Workers & Pages → coddvisor-app
  → Logs**) dice por qué mientras lo tiene abierto: el Worker todavía no guarda
  su registro para mirarlo después. El texto del error va en el cuerpo, que
  este `curl` no muestra: se ve con el de abajo.

```bash
curl -s https://comunidad.coddvisor.com/espacios
```

Escribe el cuerpo, sin los encabezados: la página entera o, en el último caso
de arriba, `{"error":"no_existe"}`.

Abra `https://comunidad.coddvisor.com` en el navegador, en la computadora y en
un celular. Tiene que verse la página «La comunidad abre pronto» (ya abierta,
la de la comunidad), con su logo y sus colores. Si ve letras y signos (el
código de la página), es el caso `text/plain` de arriba.

```bash
curl -sI https://comunidad.coddvisor.com/entrar/
```

Tiene que traer `sandbox` en `content-security-policy` (después de la política
del panel, separada por una coma) y `x-robots-tag: noindex`. Es lo único que
aísla las pantallas del panel cuando alguien las pide por la dirección de la
comunidad. Si no los trae, no siga y avise.

```bash
curl -sI "https://comunidad.coddvisor.com/comprobar-$(date +%s)"
```

Es un pedido `HEAD`, como los de quienes revisan si un enlace sirve, a una
dirección nueva cada vez, que no puede estar guardada. Tiene que responder 404
con `content-type: text/html; charset=utf-8`: es la página «Esta página no
existe», que el Worker le pidió a la función como `GET`. Si responde 405, el
`HEAD` llegó hasta Supabase: avise.

```bash
curl -s -D - -o /dev/null https://comunidad.coddvisor.com/espacios | grep -i -e cache-control -e x-coddvisor-guardada
curl -s -D - -o /dev/null https://comunidad.coddvisor.com/espacios | grep -i -e cache-control -e x-coddvisor-guardada
```

Pida dos veces seguidas la misma página: la segunda tiene que traer
`x-coddvisor-guardada: si` (salió de lo guardado, sin llamar a São Paulo), y
las dos, `cache-control` con `max-age=0`. Si la segunda nunca trae la marca, la
memoria no guarda y cada lector llama a la función: avise. Si `max-age` no es
0, el navegador guardaría la página: lo retirado seguiría a la vista para quien
ya la abrió.

```bash
curl -s https://comunidad.coddvisor.com/robots.txt
```

Tiene que decir `Disallow: /buscar` y la dirección de `sitemap.xml` con
`https://comunidad.coddvisor.com`. Si dice otra, el servicio guardó otro
`CODDVISOR_COMUNIDAD_ORIGEN` que el que usó el repartidor (por ejemplo, se
corrigió en `base-real` y se corrió solo el paso 8.3): corra otra vez el paso
8.2.

Abra `https://comunidad.coddvisor.com/comunidad/avisos/demasiados`. Tiene que
verse el aviso «Hay mucha gente consultando», con el pie del sitio: es lo que ve
quien lee cuando el freno corta.

Si todo salió como dice aquí, lo técnico está listo. Lo que queda es su
decisión (8.7), lo legal (8.8) y abrir (8.9).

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
| 5. La corrección del sitio: sus funciones públicas devuelven solo lo que muestra la página | **Hecho.** Unida en Coddvisor/coddvisor#113 y aplicada en la base del sitio el 28-nov-2026 (`web/LEEME.md`, «Preguntas en las guías», «Para encenderlo», paso 4) |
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
  `web/LEEME.md`, «Preguntas en las guías», «Para encenderlo», pasos 5 y 6 (el
  paso 5 pide antes el aviso de privacidad, punto 4). Después, en `base-real`
  (paso 8.1), las dos variables de la copia, juntas:
  `CODDVISOR_SITIO_BASE_DIRECCION` y `CODDVISOR_SITIO_BASE_CLAVE_PUBLICA`. Qué
  valor lleva cada una lo dice `herramientas/desplegar/LEEME.md`, en la tabla
  de las variables de la comunidad. Y corra otra vez el paso 8.2.
- **Cómo saber que salió bien.** El paso 8.2 termina en verde. Después abra el
  registro en vivo del Worker (**Workers & Pages → coddvisor-app → Logs**) y
  déjelo abierto 15 minutos, hasta la vuelta siguiente del reloj: ya no aparece
  «La copia de las guías respondió...». El Worker todavía no guarda su registro,
  así que hay que mirarlo mientras pasa. Lo copiado se ve al abrir (paso 8.9).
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
3. **Apruebe la migración.** Ese flujo espera su aprobación (**Review
   deployments**, `base-real`, **Approve and deploy**). La comunidad abre en el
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
  el flujo arranca solo con «conservar» y espera su aprobación. El Worker guarda
  su secreto entre despliegues. Si el mismo cambio toca también la función,
  apruebe primero «Desplegar el servicio»: las pantallas nuevas pueden llamar a
  algo que la función vieja todavía no tiene. Si mientras espera se une a `main`
  otro cambio del Worker o de las pantallas, esa corrida no publica, se cancela
  sola (queda en gris, no en rojo) y la del cambio nuevo publica lo último; si el cambio nuevo es de otra cosa,
  sigue (`herramientas/desplegar/LEEME.md`, «En cada despliegue»).
- **Cambiar el secreto** (por ejemplo, si cree que se filtró): el flujo a mano
  con «nuevo» (usa el token de Supabase del paso 4). Mientras corre, `/api` puede
  responder 403 unos segundos, entre que Supabase guarda el nuevo y el Worker
  se publica. Para cambiarlo sin ese corte haría falta que la función acepte dos
  secretos a la vez por un rato; hoy no lo hace.
- **El token de Cloudflare vence** en la fecha del paso 2: cree otro igual, por
  un año, y reemplace el secreto en `base-real` (el lápiz junto a su nombre).
  Los pasos, y qué hacer si cree que se filtró, están en
  `herramientas/desplegar/LEEME.md`, «Renovar o cambiar el token de
  Cloudflare».

## Si el paso Comprobar termina en rojo

El último paso del flujo, «Comprobar», pide el panel como cualquiera desde
afuera, sin ningún secreto, en la dirección con que se publicó el Worker (la
que sale de `CODDVISOR_ORIGEN`). La raíz tiene que llevar con 303 a `/entrar/`,
y `/entrar/` tiene que responder 200 con una página. Primero espera 30
segundos, porque la publicación tarda en llegar a todo Cloudflare, y después
prueba hasta 6 veces, con 10 segundos entre una y otra. Si el panel nunca
responde bien, tarda como mucho 200 segundos en terminar en rojo: 30 de
espera, 50 entre los 6 intentos (5 esperas de 10) y hasta 120 en los pedidos (2
por intento, de hasta 10 segundos cada uno). Si la comunidad está publicada,
también pide `/espacios` en su dirección, pero eso solo deja un aviso en el
resumen de la corrida, nunca la pone en rojo: su dirección se conecta aparte
(paso 8.5) y se comprueba a mano (paso 8.6).

Si termina en rojo, el Worker nuevo **ya está publicado**, y puede que ningún
negocio pueda entrar al panel. En este orden:

1. **Vuelva a la versión anterior**, sin esperar: en Cloudflare, **Workers &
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
Después de volver, si `/api/negocios` responde 403 (paso 7), el Worker y la
función ya no comparten el secreto: cuando el panel ande, corra el flujo con
«nuevo».

La vuelta atrás no la hace el flujo solo, a propósito: si el rojo viniera de la
comprobación y no del Worker (el caso del 403), una vuelta automática desharía
un cambio bueno, quizá con su secreto nuevo, sin que nadie lo mire.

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

- Que la caché del centro de datos (`caches.default`) guarde de verdad lo que
  el Worker le pone en `comunidad.coddvisor.com`: las pruebas usan una caché de
  prueba en Node. Se ve con `x-coddvisor-guardada` (paso 8.6). Si no guardara,
  cada página llamaría a la función.
- Que Cloudflare sirva los avisos de la comunidad (`/comunidad/avisos/demasiados`)
  desde su archivo `.html`, como sirve `/entrar/segundo-paso`. Si no, quien lee
  vería el freno en JSON y el Worker lo anota en su registro. Se ve en el paso
  8.6.
- Que el «Browser Cache TTL» de la zona no cambie el `max-age=0` de las páginas
  de la comunidad (developers.cloudflare.com/cache/how-to/edge-browser-cache-ttl/).
  Se ve en el paso 8.6.
- Que el enlace de límite de velocidad esté en el plan gratuito (ver «El freno
  por IP»).
- Que «Workers Scripts: Edit» alcance para todo lo que hace `wrangler deploy`
  aquí (archivos fijos, frenos, apagar `*.workers.dev`). El primer despliegue lo
  dice.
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
