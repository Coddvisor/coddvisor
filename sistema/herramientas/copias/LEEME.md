# Las copias de respaldo de las tres bases

Cada domingo, GitHub saca una copia de dos bases de Supabase de Coddvisor
(`coddvisor-web`, la del sitio, y `coddvisor-sistema`, la del sistema), y cada
noche una de la tercera (`coddvisor-talento-comunidad`, la de Talento: plan de
R9, tarea T44). Cada copia la restaura en una base de prueba para comprobar que
sirve, la cifra y la guarda en un repositorio privado. El porqué, las opciones y lo descartado están en
[`arquitectura/propuestas/copias-de-respaldo.md`](../../../arquitectura/propuestas/copias-de-respaldo.md).

Es como sacar una fotocopia del cuaderno de ventas cada domingo, comprobar que
se lee entera, meterla en un sobre con candado y guardarla en otra casa. Solo
quien tiene la llave del candado puede abrir el sobre.

**No hace nada hasta que la fundadora carga lo que necesita** (abajo, «Lo que
hace la fundadora, una sola vez»). Mientras tanto, cada domingo la corrida
termina en verde con el aviso «Copias apagadas».

## Qué hay aquí

| Archivo | Qué es |
|---|---|
| `copiar.mjs` | Saca la copia con la herramienta de Supabase, la restaura en la base de prueba del runner, compara lo que dice cada fila, los dueños y los permisos, y la cifra |
| `restaurar.mjs` | La restauración: la usa `copiar.mjs` cada semana y la prueba de cada trimestre. Solo restaura en una base de prueba |
| `guardar.mjs` | Sube la copia cifrada al repositorio privado, la vuelve a bajar para comprobarla y recién entonces destruye las vencidas |
| `encendidas.mjs` | Dice si las copias están encendidas, apagadas o a medias |
| `cuales.mjs` | Dice qué bases copia cada reloj: el de cada noche, Talento; el de cada domingo, las otras dos; a mano, las tres |
| `base-de-prueba.mjs` | Arranca la base de prueba donde se restaura la copia, sin registro: lo que anota un «servicio» del flujo, GitHub lo publica |
| `copia.mjs` | Las decisiones, sin hablar con nadie: qué trae la copia, qué le falta, qué se destruye, qué se puede escribir en el registro |
| `configuracion.mjs` | Los nombres de las variables, las tres bases, sus relojes y cuánto se guarda cada copia |
| `ensayo-talento.sql` | Gente inventada para el ensayo de Talento: cuatro cuentas, un aviso publicado y una postulación respondida. Nunca para una base real |
| `pruebas/` | Sus pruebas. Corren dentro de `npm run verificar` |

El flujo es `.github/workflows/copias-de-respaldo.yml`, «Copias de respaldo».

## Qué se guarda y qué no

Cada copia es un solo archivo, `coddvisor-<base>-<fecha>.tar.gz.age`, cifrado
con [age](https://age-encryption.org). Adentro:

| Archivo | Qué trae |
|---|---|
| `roles.sql` | Los roles de la base, sin contraseñas |
| `esquema.sql` | Las tablas, funciones, permisos y reglas |
| `datos.sql` | Todas las filas, también las cuentas de Supabase Auth (correos), salvo las de las tablas que no se copian (abajo) |
| `esquemas-de-proveedor.sql` | En la de Talento, el esquema de la cola (`pgmq`), que la herramienta de Supabase deja fuera del esquema porque se llama como uno suyo. En las otras dos, solo una línea que dice que no tienen |
| `estructura-de-supabase.sql` | La forma de Supabase Auth y Storage, para restaurar en una base de prueba |
| `conteo.json` | Cuántas filas trae cada tabla, en qué zona horaria están sus fechas, y los dueños y permisos de cada objeto |
| `LEEME.txt` | Qué es y cómo se restaura |

**No trae** (se vuelve a poner a mano después de una restauración): las
contraseñas de los roles (la de `coddvisor_entrada` se pone con su ceremonia),
la bóveda de Supabase (la clave de Resend del sitio), los secretos de las
funciones (las llaves del portero: se rotan, como dice
`arquitectura/propuestas/donde-corre-el-sistema.md`), los archivos de Storage
(hoy no hay) ni la configuración de Supabase Auth (Google, el gancho).

La de Talento, además, **no trae las filas** de (`configuracion.mjs`, `BASES.talento`):

- El padrón de la SUNAT y su carga (`control.padron_bloque` y
  `control.padron_carga`), los dos juntos. SUNAT lo vuelve a dar cada día. Al
  restaurar, la consulta del RUC no responde y no pausa ningún aviso hasta la
  carga siguiente de «Padrón de la SUNAT» (plan de R9, decisión 10). Si
  faltaran solo los bloques, la base creería tener un padrón vigente vacío y
  pausaría todos los avisos: por eso van juntos, y una prueba lo exige.
- El reloj de los trabajos (`cron.job` y su registro, y las llamadas de
  `pg_net`). Después de restaurar se vuelve a programar con «Preparar la base de
  Talento», que corre el guion del reloj (plan de R9, decisión 12). Copiado,
  despertaría a la función de verdad desde la base de prueba.

Cada copia se destruye en la primera corrida buena después de cumplir **56
días**: si todo corre cada domingo, dura **a lo más 63 días** (las de Talento,
que corren cada noche, a lo más 57). Las **4 más
nuevas** se quedan siempre, aunque sean viejas, y si las copias dejan de salir
(una falla que nadie arregla), las que ya están no se destruyen hasta que salga
una buena (`configuracion.mjs`, `LIMITES`). Una persona que pidió que la borren
sigue en las copias hasta que salen. El aviso de privacidad del sitio y del
sistema lo dice; **el de Talento todavía no**: hay que sumarlo antes de invitar a
nadie de fuera del equipo, con lo legal de D1
(`arquitectura/talento/rondas/r9-entorno-de-prueba/especificacion.md`). Hasta
entonces, no le responda a nadie de Talento que el aviso ya se lo decía.

## Cómo se restaura sin que las protecciones estorben

Muchas tablas tienen **protecciones siempre encendidas**: reglas que la base
revisa sola cada vez que alguien escribe, por ejemplo «nadie crea una cuenta sin
su invitación vigente», o el sello que anota cuándo nació cada fila. En la base
de Talento son 232 (contadas el 22-dic-2026). Corren también mientras se restaura
una copia, y ahí hacían daño: una cuenta cuya invitación ya había vencido no
entraba, un aviso publicado pedía otra dirección, y los sellos le ponían a cada
fila la fecha de hoy. Es como pasar en limpio el cuaderno de ventas con alguien
que le pone la fecha de hoy a cada venta vieja.

Por eso `restaurar.mjs` hace esto, todo en **una sola operación**:

1. Crea las tablas con sus protecciones, sin dejarlas todavía «siempre» encendidas.
2. Pone las filas como estaban. Ya pasaron por sus protecciones al nacer.
3. Enciende las que la base tenía siempre encendidas.

Si algo falla en el medio, se deshace entero: no queda ninguna tabla, así que
tampoco queda una sin su protección. El ensayo falla a propósito en el peor
momento (con los datos puestos y las protecciones sin encender) y mira que no
quede nada.

Después de restaurar se comprueban dos cosas, y si una falla la copia no se guarda:

- **Que cada protección quedó como en la base copiada**: encendida, y del mismo modo.
- **Que cada fila dice lo mismo que en la copia**, no solo que hay la misma
  cantidad. Con solo contar, una fecha cambiada no se notaba.

**Si alguien restaura a mano** con la guía de Supabase, sin `restaurar.mjs`, le
pasa lo de antes: la base de Talento se detiene con `CV039`, o entra con las
fechas cambiadas.

Se descartó apagar las protecciones una por una y volver a encenderlas: habría
que recordar en qué modo estaba cada una, y olvidar una la dejaría apagada sin
que nada falle. Aquí nunca se apagan: se encienden una sola vez, al final.

## Qué pasa si algo falla

La regla: **una copia que no se pudo comprobar no se guarda, y nunca se
destruye una copia vieja si la nueva no quedó entera.** Cuando algo falla, la
corrida termina en rojo y GitHub le manda un correo (paso 7).

| Lo que dice la corrida | Qué pasó | Qué hacer |
|---|---|---|
| «Copias apagadas» (en verde) | No hay nada cargado en el entorno `copias` | Si ya debían estar encendidas, haga los pasos de abajo |
| «Copias a medias» | Falta alguno de los nombres que dice | Cárguelo en el entorno `copias` |
| «la conexión no es de coddvisor-web» (o de sistema, o de Talento) | Los secretos de conexión están cruzados | Revise cuál es cuál (paso 5) |
| «La copia trae control.padron_...» | La herramienta de Supabase no dejó fuera una tabla que no se copia | **No se guardó**. Pásele el registro de la corrida al equipo |
| «Reloj desconocido» | Alguien cambió un reloj del flujo y no el de `configuracion.mjs` | Que los dos digan lo mismo, en una solicitud |
| «no se salta la seguridad por fila» | La conexión no es del rol `postgres` | Use la dirección del rol `postgres` (paso 5) |
| «La copia no trae ... tablas» o «no quedó igual» | La copia no sirve: le falta algo o no se restaura igual | **No se guardó**, y las anteriores siguen ahí. Pásele el registro de la corrida al equipo. Mientras tanto, siguen las copias diarias de Supabase (7 días) |
| «... sin las mismas filas» | Las filas entraron, pero alguna no dice lo mismo que en la copia: casi siempre, una regla nueva de la base que corre al restaurar | **No se guardó**. Pásele al equipo los nombres de tablas que dice la corrida |
| «no es privado» | Alguien volvió público el repositorio de las copias | Vuélvalo privado. No se subió nada |
| «gh repo view ... 401» o «Bad credentials» | El token venció o se revocó | Haga otro (paso 3) y reemplácelo |
| «gh repo view ... Could not resolve to a Repository» | El token no llega a `coddvisor-copias`: falta aprobarlo en la organización, o al hacerlo no se eligió ese repositorio | Paso 3: elija el repositorio y apruebe el token |
| «psql terminó con el código 2» al mirar la base | Supabase no respondió o la contraseña cambió | Si Supabase está caído, la de la semana que viene la toma. Si cambió la contraseña, reemplace el secreto |
| No corrió ningún domingo | GitHub apaga los relojes de un repositorio público que pasa 60 días sin cambios | Actions → «Copias de respaldo» → **Enable workflow** |

El registro de cada corrida es público, como el repositorio. Los programas
escriben nombres de tablas y nunca filas: lo que dicen psql y la herramienta de
Supabase se guarda en archivos del runner, y al registro llega solo una versión
tapada (sin las líneas de detalle de Postgres, sin lo que va entre comillas,
sin correos ni direcciones). La base de prueba donde se restaura la copia
arranca sin registro y se comprueba antes de usarla: GitHub publica lo que anota
un «servicio» del flujo, y por eso no lo es.

## Lo que hace la fundadora, una sola vez

Los secretos **nunca pasan por el chat, un correo ni un archivo del
repositorio**. Se copian de una pestaña del navegador y se pegan en la otra. Los
nombres de los menús son los del 29-nov-2026; si alguno cambió, búsquelo por lo
que hace.

### 1. Las dos llaves del candado

Se hacen en su computadora. Una es suya; la otra es de reserva, por si la suya
se pierde. Sin una de las dos, **ninguna copia se puede abrir nunca**.

1. Instale age: en una terminal, `brew install age`.
2. Haga su llave: `age-keygen -o ~/llave-copias-fundadora.txt`. La terminal
   escribe `Public key: age1...`: esa es la parte pública.
3. Haga la de reserva: `age-keygen -o ~/llave-copias-reserva.txt`.
4. Abra cada archivo y guarde **todo su contenido** (la línea
   `AGE-SECRET-KEY-1...` es la privada) en su gestor de contraseñas, una nota
   segura por llave. La de reserva, además, imprímala y guárdela en un sobre
   cerrado, en un lugar distinto de su computadora.
5. Copie aparte **solo** las dos líneas públicas: en cada archivo, la que dice
   `# public key: age1...`, desde `age1` hasta el final. Van en el paso 5.
6. Borre los dos archivos de la computadora (`rm ~/llave-copias-*.txt`) solo
   cuando las dos estén guardadas. Para la prueba de cada trimestre las vuelve
   a sacar del gestor.

La llave privada **nunca** va a GitHub. Si alguna vez la pega ahí por error, la
corrida se detiene antes de cifrar nada y avisa. Entonces: borre ese secreto,
borre los registros de esa corrida (Actions → la corrida → **Delete all logs**),
haga una llave nueva como en este paso y ponga su línea pública.

### 2. El repositorio privado

En GitHub, **New repository**:

- **Owner**: `Coddvisor`. **Repository name**: `coddvisor-copias`.
- **Private**. Esto es lo que importa: el programa se niega a subir a un
  repositorio que no sea privado.
- Marque **Add a README file** (las copias necesitan que tenga al menos un
  cambio).
- **Create repository**. No agregue a nadie más.

### 3. El token que solo escribe en ese repositorio

En GitHub, arriba a la derecha, su foto → **Settings** → **Developer settings** →
**Personal access tokens** → **Fine-grained tokens** → **Generate new token**:

- **Token name**: `copias de Coddvisor`.
- **Expiration**: un año. Anote en su calendario renovarlo dos semanas antes.
- **Resource owner**: `Coddvisor`.
- **Repository access**: **Only select repositories** → `coddvisor-copias`.
- **Permissions** → **Repository permissions** → **Contents**: **Read and write**.
  Nada más (**Metadata: Read** viene solo).
- **Generate token** y cópielo: va en el paso 5. GitHub no lo vuelve a mostrar.

Si la organización pide aprobar los tokens, apruébelo en **Coddvisor** →
**Settings** → **Personal access tokens** → **Pending requests**.

Con este token se puede subir y borrar copias en `coddvisor-copias`, y nada
más. No sirve para abrirlas: están cifradas.

### 4. El entorno «copias» en GitHub

En el repositorio `Coddvisor/coddvisor`: **Settings** → **Environments** →
**New environment**. Nombre, exactamente: `copias`. **Configure environment**:

- **Deployment branches and tags**: **Selected branches and tags** → agregue
  `main`. Así ninguna otra rama llega a los secretos.
- **Required reviewers**: **déjelo sin marcar**, igual que `base-real` desde el
  2-dic-2026: una copia que espera a que alguien la apruebe deja de ser
  semanal. Lo que protege es que solo `main` llega, y a `main` solo llega lo que
  se aprueba al unir.

Si este cambio ya está unido y una corrida creó el entorno sola, configúrelo
así antes de cargar ningún secreto.

### 5. Lo que se carga en el entorno «copias»

En **Environment secrets** → **Add environment secret**:

| Nombre | Valor |
|---|---|
| `CODDVISOR_COPIA_SISTEMA_CONEXION` | La dirección de `coddvisor-sistema` con el rol `postgres`, por el **Session pooler**, con `?sslmode=require` al final. Es la misma que `CODDVISOR_MIGRAR_CONEXION` del entorno `base-real`: cómo se arma está en `herramientas/migrador/LEEME.md`, paso 1 |
| `CODDVISOR_COPIA_TALENTO_CONEXION` | Lo mismo, pero del proyecto **coddvisor-talento-comunidad**: el rol `postgres`, por el **Session pooler**, con `?sslmode=require`. Es la misma dirección que `TALENTO_MIGRAR_CONEXION` del entorno `talento`, pegada aquí aparte: cada entorno guarda la suya (paso A7 del plan de R9). Compruebe arriba a la izquierda que el proyecto abierto es ese |
| `CODDVISOR_COPIA_SITIO_CONEXION` | Lo mismo, pero del proyecto **coddvisor-web**. Compruebe arriba a la izquierda que el proyecto abierto es ese. Si no tiene su contraseña, **Project Settings → Database → Reset database password**: el sitio no entra con ella (usa las llaves de la API), así que cambiarla no corta nada |
| `CODDVISOR_COPIA_TOKEN` | El token del paso 3 |
| `CODDVISOR_COPIA_DESTINATARIOS` | Las dos líneas públicas del paso 1 (`age1...`), una por línea. Van como secreto aunque no lo sean: si alguna vez se pega una privada por error, GitHub la tapa en el registro |

En **Environment variables** → **Add environment variable** (no son secretas):

| Nombre | Valor |
|---|---|
| `CODDVISOR_COPIA_REPOSITORIO` | `Coddvisor/coddvisor-copias` |

Póngalos siempre en el entorno, **nunca** en **Settings → Secrets and variables →
Actions** del repositorio: lo del repositorio lo lee cualquier flujo.

### 5 bis. Que las dos bases exijan la conexión cifrada

La herramienta de Supabase saca la copia con su propio cliente, que no recibe
el `?sslmode=require` de la dirección: si la base acepta conexiones sin cifrar,
la copia podría viajar sin cifrar. En **cada** proyecto (`coddvisor-sistema`,
`coddvisor-web` y `coddvisor-talento-comunidad`): **Project Settings → Database → SSL Configuration** → encienda
**Enforce SSL on incoming connections**. Si algo del sistema o del sitio se
conectara sin cifrar, dejaría de entrar; hoy todo entra cifrado (el migrador, el
servicio y la ceremonia lo exigen).

### 6. La primera copia

**Actions** → **Copias de respaldo** → **Run workflow** → rama `main` → **Run
workflow**. Tarda unos diez minutos. A mano se copian las tres: tienen que quedar
en verde «Copiar sitio», «Copiar sistema» y «Copiar talento», y en
`coddvisor-copias` → **Releases** tienen que aparecer tres copias, cada una con sus notas: la fecha, las dos huellas y cuántas tablas
y filas trae.

Después, haga la prueba de cada trimestre (abajo) con esa primera copia. **Hasta
que no la abra con su llave, la copia no cuenta.**

### 7. Que GitHub le avise cuando falle

Su foto → **Settings** → **Notifications** → **Actions**: marque **Email** y
**Only notify for failed workflows**.

Ojo: cuando falla una corrida **del reloj** (la del domingo o la de cada noche),
GitHub le avisa solo a quien cambió por última vez esa línea del reloj en el
flujo (hoy, la cuenta de las sesiones que firmó el cambio), no a quien marcó la
casilla. La casilla sirve para las corridas que usted lanza a mano. Así que una
copia que falla cada noche puede no avisarle a nadie que decida: la alarma de
verdad son los chequeos de su calendario, abajo. Con solo el del primer lunes,
una falla que empieza el día después pasa casi un mes sin que nadie la vea; por
eso la de Talento, que tiene datos personales, se mira cada lunes.

Y en su calendario:

- **Cada lunes**: abra `coddvisor-copias` → **Releases** y mire que la copia
  más nueva de Talento tenga menos de 2 días. Si no, falla desde hace días sin
  avisar: mire la última corrida de «Copias de respaldo».
- **El primer lunes de cada mes**: en el mismo lugar, mire que la copia más
  nueva del sitio y del sistema tenga menos de 8 días. Si no, algo dejó de
  correr sin avisar (la última fila de la tabla de arriba).
- **Cada tres meses**: la prueba de cada trimestre.
- **Dos semanas antes de que venza el token**: hacer otro y reemplazarlo.

## La prueba de cada trimestre

La de cada semana comprueba que la copia se restaura. Esta comprueba lo que
aquella no puede: que **el archivo guardado se abre con su llave**. Hágala en
su computadora, con la llave que guardó en el paso 1.

1. En `coddvisor-copias` → **Releases**, baje la copia más nueva de una base (el
   archivo `.tar.gz.age`) a su carpeta de Descargas, nunca a la del repositorio.
2. En una terminal, en Descargas (`cd ~/Downloads`), saque su llave del gestor a un
   archivo (`~/llave-copias-fundadora.txt`) y escriba:

   ```bash
   shasum -a 256 coddvisor-*.tar.gz.age
   ```

   El número tiene que ser la «Huella SHA-256 del archivo cifrado» de las notas.

3. Ábrala:

   ```bash
   age --decrypt --identity ~/llave-copias-fundadora.txt --output copia.tar.gz coddvisor-*.tar.gz.age
   ```

   ```bash
   shasum -a 256 copia.tar.gz
   ```

   El número tiene que ser la «Huella SHA-256 de lo que tiene adentro». Y
   `tar -tzf copia.tar.gz` tiene que listar los siete archivos de la tabla de
   arriba.

4. Borre lo abierto y la llave: `rm ~/Downloads/copia.tar.gz ~/llave-copias-fundadora.txt`.
5. Anote en el `README.md` de `coddvisor-copias` la fecha, qué copia probó y si
   coincidieron las dos huellas. Ese registro es la prueba, ante la autoridad,
   de que las copias se verifican (reglamento de la Ley 29733, art. 51.2). La
   primera vez, empiece la tabla así:

   ```text
   | Fecha | Copia | Llave | ¿Coincidieron las dos huellas? | ¿Se restauró entera? |
   |---|---|---|---|---|
   | 2026-12-06 | sistema-20261206-0917 | la de la fundadora | Sí | No se probó |
   ```

Haga la prueba una vez con cada llave: la suya y la de reserva.

**Si quiere restaurarla entera** en su computadora (lo que hace la copia de
cada semana), hágalo antes del paso 4, con `copia.tar.gz` todavía en
Descargas. Necesita Docker encendido, Node y el cliente de PostgreSQL:
`brew install libpq && brew link --force libpq` (con `postgresql@17` el
programa no queda a mano y sale «No se encontró psql»). Trabaje siempre en una carpeta **fuera** del
repositorio: una copia abierta tiene datos personales y el repositorio es
público.

```bash
docker run -d --name copia-de-prueba -e POSTGRES_PASSWORD=solo-en-esta-computadora -p 54329:5432 ghcr.io/supabase/postgres:17.12.0.005 postgres -c config_file=/etc/postgresql/postgresql.conf
```

El final (`postgres -c config_file=...`) arranca la base como un proyecto de
Supabase, con pg_cron y pg_net: sin él, la copia de Talento no se restaura.

Espere a que esté lista (tarda unos segundos; si no, sale «psql terminó con el
código 2»):

```bash
until docker exec copia-de-prueba pg_isready -U postgres -h 127.0.0.1; do sleep 2; done
```

```bash
mkdir -m 700 ~/prueba-de-copia && tar -xzf ~/Downloads/copia.tar.gz -C ~/prueba-de-copia
```

Desde la carpeta del repositorio:

```bash
CODDVISOR_COPIA_RESTAURAR_ADMINISTRADOR=postgresql://supabase_admin:solo-en-esta-computadora@localhost:54329/postgres?sslmode=disable CODDVISOR_COPIA_RESTAURAR=postgresql://postgres:solo-en-esta-computadora@localhost:54329/postgres?sslmode=disable node sistema/herramientas/copias/restaurar.mjs --carpeta ~/prueba-de-copia --es-una-base-de-prueba
```

Tiene que terminar con «✔ La copia se restauró entera». Al final borre todo:
`docker rm -f copia-de-prueba` y `rm -r ~/prueba-de-copia`, y siga con el paso 4. El
ensayo del flujo hace exactamente esto en cada solicitud que toca las copias.

## Si hay que restaurar de verdad

1. **Si Supabase y la cuenta siguen bien**, use primero las copias diarias de
   Supabase (las da el plan Pro, 7 días): en el proyecto, **Database →
   Backups**. Restaurar ahí es de todo el proyecto y lo deja fuera de servicio
   mientras dura; **Restore to a new project** hace una copia aparte sin tocar
   el proyecto.
2. **Si eso no está** (se borró el proyecto, se perdió la cuenta, Supabase no
   responde por días), se usa esta copia, en un proyecto nuevo de Supabase. En
   el de Talento, después hay que correr «Preparar la base de Talento» (las
   claves, la llave del portero y el reloj de los trabajos) y «Padrón de la
   SUNAT» (el padrón, que la copia no trae); hasta esa carga, publicar un aviso
   responde «no disponible». Esa
   ceremonia todavía no tiene su flujo: es la siguiente pieza de la propuesta
   («Lo que queda para después»). `restaurar.mjs` ya sabe restaurar como
   postgres, que es lo que habría en un proyecto nuevo, pero hoy solo acepta una
   base de prueba, a propósito.
