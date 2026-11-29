# Las copias de respaldo de las dos bases

Cada domingo, GitHub saca una copia de cada base de Supabase de Coddvisor
(`coddvisor-web`, la del sitio, y `coddvisor-sistema`, la del sistema), la
restaura en una base de prueba para comprobar que sirve, la cifra y la guarda en
un repositorio privado. El porqué, las opciones y lo descartado están en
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
| `copiar.mjs` | Saca la copia con la herramienta de Supabase, la restaura en la base de prueba del runner, compara filas, dueños y permisos, y la cifra |
| `restaurar.mjs` | La restauración: la usa `copiar.mjs` cada semana y la prueba de cada trimestre. Solo restaura en una base de prueba |
| `guardar.mjs` | Sube la copia cifrada al repositorio privado, la vuelve a bajar para comprobarla y recién entonces destruye las vencidas |
| `encendidas.mjs` | Dice si las copias están encendidas, apagadas o a medias |
| `copia.mjs` | Las decisiones, sin hablar con nadie: qué trae la copia, qué le falta, qué se destruye, qué se puede escribir en el registro |
| `configuracion.mjs` | Los nombres de las variables, las dos bases y cuánto se guarda cada copia |
| `pruebas/` | Sus pruebas. Corren dentro de `npm run verificar` |

El flujo es `.github/workflows/copias-de-respaldo.yml`, «Copias de respaldo».

## Qué se guarda y qué no

Cada copia es un solo archivo, `coddvisor-<base>-<fecha>.tar.gz.age`, cifrado
con [age](https://age-encryption.org). Adentro:

| Archivo | Qué trae |
|---|---|
| `roles.sql` | Los roles de la base, sin contraseñas |
| `esquema.sql` | Las tablas, funciones, permisos y reglas |
| `datos.sql` | Todas las filas, también las cuentas de Supabase Auth (correos) |
| `estructura-de-supabase.sql` | La forma de Supabase Auth y Storage, para restaurar en una base de prueba |
| `conteo.json` | Cuántas filas trae cada tabla, y los dueños y permisos de cada objeto |
| `LEEME.txt` | Qué es y cómo se restaura |

**No trae** (se vuelve a poner a mano después de una restauración): las
contraseñas de los roles (la de `coddvisor_entrada` se pone con su ceremonia),
la bóveda de Supabase (la clave de Resend del sitio), los secretos de las
funciones (las llaves del portero: se rotan, como dice
`arquitectura/propuestas/donde-corre-el-sistema.md`), los archivos de Storage
(hoy no hay) ni la configuración de Supabase Auth (Google, el gancho).

Cada copia se guarda **56 días** y después se destruye, pero las **4 más
nuevas** se quedan siempre, aunque sean viejas (`configuracion.mjs`, `LIMITES`).
Una persona que pidió que la borren sigue en las copias hasta que salen: a lo
más, 56 días.

## Qué pasa si algo falla

La regla: **una copia que no se pudo comprobar no se guarda, y nunca se
destruye una copia vieja si la nueva no quedó entera.** Cuando algo falla, la
corrida termina en rojo y GitHub le manda un correo (paso 7).

| Lo que dice la corrida | Qué pasó | Qué hacer |
|---|---|---|
| «Copias apagadas» (en verde) | No hay nada cargado en el entorno `copias` | Si ya debían estar encendidas, haga los pasos de abajo |
| «Copias a medias» | Falta alguno de los nombres que dice | Cárguelo en el entorno `copias` |
| «la conexión no es de coddvisor-web» (o de sistema) | Los dos secretos de conexión están cruzados | Revise cuál es cuál (paso 5) |
| «no se salta la seguridad por fila» | La conexión no es del rol `postgres` | Use la dirección del rol `postgres` (paso 5) |
| «La copia no trae ... tablas» o «no quedó igual» | La copia no sirve: le falta algo o no se restaura igual | **No se guardó**, y las anteriores siguen ahí. Pásele el registro de la corrida al equipo. Mientras tanto, siguen las copias diarias de Supabase (7 días) |
| «no es privado» | Alguien volvió público el repositorio de las copias | Vuélvalo privado. No se subió nada |
| «gh release ... 401» o «Bad credentials» | El token venció o se revocó | Haga otro (paso 3) y reemplácelo |
| «psql terminó con el código 2» al mirar la base | Supabase no respondió o la contraseña cambió | Si Supabase está caído, la de la semana que viene la toma. Si cambió la contraseña, reemplace el secreto |
| No corrió ningún domingo | GitHub apaga los relojes de un repositorio público que pasa 60 días sin cambios | Actions → «Copias de respaldo» → **Enable workflow** |

El registro de cada corrida es público, como el repositorio. Los programas
escriben nombres de tablas y nunca filas: lo que dicen psql y la herramienta de
Supabase se guarda en archivos del runner, y al registro llega solo una versión
tapada (sin lo que va entre comillas, sin correos ni direcciones).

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
5. Copie aparte las dos líneas públicas (`age1...`): van en el paso 5.
6. Borre los dos archivos de la computadora (`rm ~/llave-copias-*.txt`) solo
   cuando las dos estén guardadas. Para la prueba de cada trimestre las vuelve
   a sacar del gestor.

La llave privada **nunca** va a GitHub. Si alguna vez la pega ahí por error, la
corrida se detiene y avisa: haga una llave nueva y cambie la pública.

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
- **Required reviewers**: **déjelo sin marcar**. A diferencia de `base-real`,
  aquí no se aprueba cada corrida: una copia que espera a que alguien la apruebe
  deja de ser semanal. Lo que protege es que solo `main` llega, y a `main` solo
  llega lo que usted aprueba.

Si este cambio ya está unido y una corrida creó el entorno sola, configúrelo
así antes de cargar ningún secreto.

### 5. Lo que se carga en el entorno «copias»

En **Environment secrets** → **Add environment secret**:

| Nombre | Valor |
|---|---|
| `CODDVISOR_COPIA_SISTEMA_CONEXION` | La dirección de `coddvisor-sistema` con el rol `postgres`, por el **Session pooler**, con `?sslmode=require` al final. Es la misma que `CODDVISOR_MIGRAR_CONEXION` del entorno `base-real`: cómo se arma está en `herramientas/migrador/LEEME.md`, paso 1 |
| `CODDVISOR_COPIA_SITIO_CONEXION` | Lo mismo, pero del proyecto **coddvisor-web**. Compruebe arriba a la izquierda que el proyecto abierto es ese. Si no tiene su contraseña, **Project Settings → Database → Reset database password**: el sitio no entra con ella (usa las llaves de la API), así que cambiarla no corta nada |
| `CODDVISOR_COPIA_TOKEN` | El token del paso 3 |

En **Environment variables** → **Add environment variable** (no son secretas):

| Nombre | Valor |
|---|---|
| `CODDVISOR_COPIA_REPOSITORIO` | `Coddvisor/coddvisor-copias` |
| `CODDVISOR_COPIA_DESTINATARIOS` | Las dos llaves públicas del paso 1 (`age1...`), una por línea |

Póngalos siempre en el entorno, **nunca** en **Settings → Secrets and variables →
Actions** del repositorio: lo del repositorio lo lee cualquier flujo.

### 6. La primera copia

**Actions** → **Copias de respaldo** → **Run workflow** → rama `main` → **Run
workflow**. Tarda unos diez minutos. Tienen que quedar en verde «Copiar sitio» y
«Copiar sistema», y en `coddvisor-copias` → **Releases** tienen que aparecer
dos copias, cada una con sus notas: la fecha, las dos huellas y cuántas tablas
y filas trae.

Después, haga la prueba de cada trimestre (abajo) con esa primera copia. **Hasta
que no la abra con su llave, la copia no cuenta.**

### 7. Que GitHub le avise cuando falle

Su foto → **Settings** → **Notifications** → **Actions**: marque **Email** y
**Only notify for failed workflows**.

Y en su calendario:

- **El primer lunes de cada mes**: abra `coddvisor-copias` → **Releases** y mire
  que la copia más nueva de cada base tenga menos de 8 días. Si no, algo dejó de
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
   `tar -tzf copia.tar.gz` tiene que listar los seis archivos de la tabla de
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
Descargas. Necesita Docker encendido, Node y el cliente de PostgreSQL 17
(`brew install postgresql@17`). Trabaje siempre en una carpeta **fuera** del
repositorio: una copia abierta tiene datos personales y el repositorio es
público.

```bash
docker run -d --name copia-de-prueba -e POSTGRES_PASSWORD=solo-en-esta-computadora -p 54329:5432 ghcr.io/supabase/postgres:17.12.0.005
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
   responde por días), se usa esta copia, en un proyecto nuevo de Supabase. Esa
   ceremonia todavía no tiene su flujo: es la siguiente pieza de la propuesta
   («Lo que queda para después»). `restaurar.mjs` ya sabe restaurar como
   postgres, que es lo que habría en un proyecto nuevo, pero hoy solo acepta una
   base de prueba, a propósito.
