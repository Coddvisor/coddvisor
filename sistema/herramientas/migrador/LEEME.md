# El camino de las migraciones a la base real

Las migraciones llegan a la base real `coddvisor-sistema` por un solo camino:
GitHub Actions, después de unir el cambio a `main` y de que pasen
`npm run verificar` y los ensayos. Unir es la aprobación: desde el 2-dic-2026 la
corrida no espera a nadie (`arquitectura/propuestas/publicar-al-unir.md`). Nadie las aplica a mano
(decisión D24, y decisión 8 de
`arquitectura/propuestas/donde-corre-el-sistema.md`).

Esta carpeta tiene el migrador, la ceremonia de la llave del portero y esta
guía. No contrata nada: GitHub Actions, sus entornos protegidos y el cliente de
PostgreSQL del runner no cuestan en un repositorio público, y la conexión por el
repartidor de Supabase en modo sesión viene en el plan que ya se paga.

## Qué hay aquí

| Archivo | Qué es |
|---|---|
| `migrador.mjs` | Decide qué se aplica y arma el texto de cada transacción. No habla con la base: lo hace un «ejecutor» que recibe |
| `psql.mjs` | El ejecutor de verdad: `psql`, que trae el runner de GitHub. La cadena de conexión viaja en variables de entorno, nunca en la línea de órdenes |
| `migrar.mjs` | La entrada que corre GitHub: `node herramientas/migrador/migrar.mjs`. Con `--solo-mirar` dice qué aplicaría; con `--exigir-al-dia` falla si falta aplicar algo. Ninguna de las dos toca la base |
| `llave.mjs`, `ceremonia.mjs` | La ceremonia de la llave del portero: crear una llave en la base y guardarla en Supabase, o retirar una vieja |
| `clave.mjs`, `clave-de-entrada.mjs`, `scram.mjs` | La ceremonia de la contraseña de `coddvisor_entrada`. Su guía está en [`CLAVE-DE-ENTRADA.md`](CLAVE-DE-ENTRADA.md) |
| `configuracion.mjs` | Los nombres de las variables, de la tabla del registro y de cada llave, y los límites (cuánto espera por un candado) |
| `pruebas/` | Las pruebas, contra un Postgres en memoria (PGlite) con las migraciones de verdad. Corren dentro de `npm run verificar` |

Los flujos de GitHub están en `.github/workflows/`:

| Flujo | Cuándo corre | Qué hace |
|---|---|---|
| `migraciones.yml`, «Migraciones a la base real» | Al unir a `main` un cambio que toca `sistema/base-de-datos/migraciones/` o su candado, y a mano | Primero, sin secretos: `npm run verificar` y un ensayo del migrador con `psql` contra un Postgres de prueba dentro del runner. Después, en el entorno `base-real`, sin esperar aprobación: el migrador contra la base real |
| `llave-del-portero.yml`, «Llave del portero» | Solo a mano | En el entorno `base-real`: crea una llave del portero y la guarda en los secretos de Supabase, o retira una |
| `clave-de-entrada.yml`, «Contraseña de la entrada» | Solo a mano | En el entorno `base-real`: le pone una contraseña al azar a `coddvisor_entrada` y guarda `CODDVISOR_BASE_DIRECCION` en Supabase ([`CLAVE-DE-ENTRADA.md`](CLAVE-DE-ENTRADA.md)) |
| `desplegar-servicio.yml`, «Desplegar el servicio» | Al unir a `main` un cambio de la función, y a mano | Antes de desplegar, `migrar.mjs` con la misma conexión: aplica las migraciones de `main` que le falten a la base, por si este flujo corre antes que el de las migraciones ([`../desplegar/LEEME.md`](../desplegar/LEEME.md)) |
| `contar-la-base-vieja.yml`, «Contar la base vieja» | Solo a mano | En el entorno `base-real`: cuenta las filas de cada tabla de la comunidad y de las cuentas del sistema anterior, antes de mudar la comunidad a la base nueva. Solo lee (cada consulta va en una transacción de solo lectura) y solo deja números en su resumen. Falla si algo que una persona escribe en la comunidad no da cero; las cuentas del sistema anterior se informan y no frenan ([`../comunidad/contar-la-base-vieja.mjs`](../comunidad/contar-la-base-vieja.mjs)) |

Los cinco van en la misma fila (`base-real`): una corrida a la vez, y las que
llegan esperan detrás sin cancelar a otra. Solo ellos ven
`CODDVISOR_MIGRAR_CONEXION`.

## Cómo trabaja el migrador

1. Comprueba que cada archivo de `base-de-datos/migraciones/` coincide con su
   huella en `migraciones.candado.json`. Un archivo sin sellar, cambiado o que
   falta lo detiene.
2. Lee de la base el registro de lo aplicado, `control.migracion_aplicada`. Lo
   crea la migración `20261126234000_registro_de_migraciones.sql`. Toda
   migración anotada tiene que existir en el repositorio con la misma huella.
   Si una huella no coincide, se detiene.
3. Aplica en orden solo lo nuevo. **Cada archivo va en su propia transacción**,
   junto con la fila que lo anota. Si un archivo falla, su transacción se
   deshace entera y lo que sigue no se aplica.
4. Antes de aplicar, rechaza un archivo que cierre o abra su transacción
   (`commit`, `begin`...) o que traiga algo que `psql` ejecutaría por su cuenta
   (cualquier `\` fuera de comillas, también a mitad de línea, o un `:nombre`
   fuera de comillas). Conoce los textos `E'...'`, donde `\'` es una comilla
   dentro del texto: un `commit` no se esconde detrás de uno.
5. Como segunda defensa, cada transacción guarda su número al empezar y lo
   compara antes de anotar. Si un archivo la cerró igual, el migrador se corta
   ahí, no anota nada y dice que lo de antes pudo quedar en la base.

**La primera vez fue distinta.** Así fue la primera corrida del 27-nov-2026,
cuando la base real todavía no tenía registro: el migrador aplica las
diecinueve primeras migraciones (hasta la que crea el registro) **en una sola
transacción**, y las anota juntas. Si algo falla, la base queda vacía, como
estaba, y no a medias sin saber qué falta. Desde la segunda vez, cada archivo
nuevo va solo.

Si la base tiene tablas de Coddvisor pero no el registro, alguien la tocó por
otro camino: el migrador no adivina qué tiene y se detiene.

Una migración espera como mucho 10 segundos por un candado (`LIMITES` en
`configuracion.mjs`). Si espera más, falla y no aplica nada: así no deja
encoladas las consultas del sistema detrás de ella.

Al empezar, el migrador escribe la versión de la base («La base es PostgreSQL
...»). El ensayo usa `postgres:17.6`: si la versión mayor de la base real es
otra, cambie la imagen del ensayo en `migraciones.yml` antes de aprobar.

**El registro de cada corrida es público**, como el repositorio. Nada de lo que
se escriba ahí puede llevar datos de un negocio. Por eso `psql` corre con
`VERBOSITY=terse`: de un error dice solo la primera línea, sin el detalle de
Postgres, que puede traer valores de filas (por ejemplo, un correo repetido).
Una migración tampoco debe escribir datos en sus avisos (`raise notice`).

## Antes de la primera corrida

La primera corrida ya ocurrió, el 27-nov-2026. La región de la base está
elegida (D30, São Paulo). El inventario de datos personales (D27) está en
`arquitectura/propuestas/datos-personales.md`, con la lista de quién más trata
esos datos, y un administrador lo aprueba antes de abrir el registro al público
(`arquitectura/bases/02-base-de-datos.md`). Desde el 2-dic-2026 el flujo no
espera aprobación: una migración unida a `main` llega a la base sola.

**El orden importa: primero se crea y se protege el entorno `base-real` (paso 3
de abajo), y solo después se une esta pieza a `main`.** Si se une antes, GitHub
crea el entorno solo, sin revisores ni ramas limitadas, y el paso «Migrar la
base real» correría sin esperar a nadie (hoy fallaría solo porque falta el
secreto). Si eso ya pasó, abra **Settings → Environments → base-real** y
protéjalo como dice el paso 3 antes de agregar ningún secreto.

Desde que se une, cada unión que toque las migraciones las aplica sola. Si una
migración todavía no debe llegar a la base, no se une su solicitud.

## Lo que hace el fundador, una sola vez

Los secretos **nunca pasan por el chat, un correo, un archivo ni el
repositorio**. Se copian de una pestaña del navegador y se pegan en la otra. Los
nombres de los menús son los del 26-nov-2026; si alguno cambió, búsquelo por lo
que hace.

### 1. La cadena de conexión del rol que migra

El rol que migra es `postgres`, el dueño de las tablas en Supabase. No es
superusuario. El servicio nunca entra con él: entra con `coddvisor_entrada`.

1. En Supabase, compruebe arriba a la izquierda que el proyecto abierto es
   **coddvisor-sistema**, no CAYLA ni otro.
2. Toque **Connect**, arriba en la página del proyecto.
3. Elija **Session pooler** (el repartidor en modo sesión). Es IPv4 y no cuesta
   aparte. No elija «Direct connection» (solo IPv6 sin la dirección IPv4, que
   se paga) ni «Transaction pooler» (el modo transacción no sirve para migrar).
4. Copie la dirección. Tiene esta forma:
   `postgresql://postgres.<ref>:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`.
   Compruebe que dice `sa-east-1` (São Paulo).
5. Cambie `[YOUR-PASSWORD]` por la contraseña de la base. Si no la tiene:
   **Project Settings → Database → Reset database password**, y use la que
   genera Supabase (larga, solo letras y números). Hoy nada usa esa contraseña,
   así que cambiarla no corta nada. Si la contraseña tiene signos (`@`, `/`,
   `:`, `%`, `#`, `?`), hay que escribirlos codificados; es más simple generar
   una sin signos.
6. Al final de la dirección agregue `?sslmode=require`. Sin él, el migrador lo
   pone igual: una base fuera del runner se conecta siempre cifrada.

`require` cifra la conexión pero no comprueba que el servidor sea de verdad el
de Supabase. Lo más firme es `verify-full` con el certificado público de
Supabase (**Project Settings → Database → SSL Configuration → Download
certificate**), subido al repositorio y nombrado en la dirección
(`?sslmode=verify-full&sslrootcert=<ruta>`). Queda en `require` hasta comprobar
que el repartidor en modo sesión presenta un certificado que ese archivo valida;
esa comprobación se hace con la primera corrida «solo mirar».

Esa dirección completa es el secreto `CODDVISOR_MIGRAR_CONEXION` (paso 3).

### 2. El token de acceso de Supabase

La ceremonia usa la CLI de Supabase (`supabase secrets set`), que pide un token
de acceso. Es el mismo que usan «Desplegar el servicio» y la ceremonia de la
contraseña de la entrada: queda guardado en el entorno `base-real` como
`SUPABASE_ACCESS_TOKEN`, limitado a `coddvisor-sistema`, con vencimiento de un
año. Cómo se crea y se renueva, y por qué queda guardado, está en un solo
lugar: `herramientas/desplegar/LEEME.md`, «Los tokens que quedan guardados».
(Cambio del 27-nov-2026, aprobado por el fundador: antes se creaba justo antes
de cada ceremonia y se revocaba al terminar.)

Con un token limitado a un proyecto, `supabase whoami` no funciona: no sirve
para probarlo. La ceremonia no lo usa.

El flujo de las migraciones no usa este token.

### 3. El entorno «base-real» en GitHub

En GitHub, en el repositorio `Coddvisor/coddvisor`:

1. **Settings → Environments → New environment**. Nombre, exactamente:
   `base-real`. **Configure environment**.
2. **Required reviewers**: **déjelo sin marcar**. Unir la solicitud es la
   aprobación; una segunda aprobación por corrida solo hace esperar. (Cambio del
   2-dic-2026: antes se marcaba, `arquitectura/propuestas/publicar-al-unir.md`.)
3. **Deployment branches and tags**: elija **Selected branches and tags** y
   agregue `main`. Así una corrida a mano desde otra rama no llega a los
   secretos (el flujo además lo comprueba).
4. Si aparece **Allow administrators to bypass configured protection rules**,
   desmárquelo.
5. **Environment secrets → Add environment secret**:
   - `CODDVISOR_MIGRAR_CONEXION`: la dirección del paso 1.
   - `SUPABASE_ACCESS_TOKEN`: el token del paso 2, que queda guardado.
6. **Environment variables → Add environment variable**:
   - `SUPABASE_PROYECTO_REF`: el identificador del proyecto. Está en Supabase,
     **Project Settings → General → Project ID** (20 letras y números; es la
     misma parte que va después de `postgres.` en la dirección del paso 1). No es
     un secreto, pero tampoco se escribe en el código.

7. Después de guardar todo esto, recién se une esta pieza a `main` (ver «Antes
   de la primera corrida»).

Póngalos siempre en el entorno, **nunca** en **Settings → Secrets and variables
→ Actions → Repository secrets**: un secreto del repositorio lo puede leer
cualquier flujo, también el de una solicitud de revisión desde otra rama.

GitHub tapa en el registro el valor de cada secreto. El migrador, además, tapa
la contraseña sola, y la ceremonia tapa la llave antes de escribir nada.

## Qué pasa en cada corrida de las migraciones

1. Al unir a `main` un cambio con una migración, en **Actions** aparece
   «Migraciones a la base real». Sus dos ensayos corren solos:
   - «Verificar y ensayar», en un Postgres de prueba;
   - «Ensayo en una base como la de Supabase», en la misma base que usa
     Supabase, migrando con su rol `postgres`, que no es superusuario.

   El tercer paso, «Migrar la base real», arranca solo cuando los dos pasan. Si
   alguno falló, no arranca y la base no cambia.
2. En «Ensayo en una base como la de Supabase», el paso «Migrar como postgres,
   dos veces» lista lo que se aplicó en la base de prueba.
3. Al terminar, el registro de «Migrar la base real» dice cada migración
   aplicada y su tiempo, o «No hay migraciones nuevas».

**Para mirar sin tocar** (recomendado la primera vez): **Actions → Migraciones a
la base real → Run workflow**, rama `main`, y marque «Solo mostrar qué se
aplicaría». El registro dice la versión de la base y qué aplicaría, y
la base no cambia. Después corra lo mismo sin la marca.

**Las corridas sobre la base real van en fila, una a la vez**, las de las
migraciones y las de la llave juntas (`concurrency` con `queue: max`). Una
corrida nueva no cancela a otra: espera detrás, en **Pending**, hasta que
termine la que corre. Si alguna vez una corrida aparece cancelada, nada se aplicó:
relánzela a mano con **Run workflow**.

**Si falla**, el registro dice qué archivo, que su transacción se deshizo entera
y qué dijo la base. No se arregla a mano: se corrige con un cambio nuevo, por
solicitud de revisión, y la próxima corrida sigue desde ahí. Si dice que una
huella no coincide o que la base tiene tablas sin registro, alguien tocó la base
o una migración aceptada: no una más migraciones hasta entender qué pasó.

Si la que falló es la migración misma, ella nunca llegó a la base, porque su
transacción se deshizo. Entonces vale la única excepción de BD-15: se corrige
ese archivo y se vuelve a sellar con `npm run candado -- --rehacer archivo.sql`.
En la misma solicitud, el cambio se anota en `migraciones.correcciones.json`,
con la huella de antes y la de después, la fecha, el motivo y quién lo aprobó.
Antes de aprobarla:
1. Corra **Migraciones a la base real** con «solo mirar» y confirme que el
   archivo corregido aparece como «se aplicaría», es decir, que la base real
   no lo tiene.
2. Compruebe que el ensayo en una base como la de Supabase
   (`.github/workflows/ensayo-en-supabase.yml`) pasa con el archivo corregido.

Así pasó el 27-nov-2026 con la primera corrida.

## La ceremonia de la llave del portero

El servicio firma con una llave que nace en la base (`portero.crear_llave`) y
que la base entrega una sola vez. La ceremonia la recibe y la guarda en los
secretos de las funciones de Supabase como `CODDVISOR_PORTERO_LLAVE_NUMERO` y
`CODDVISOR_PORTERO_LLAVE_SECRETO`, los nombres que lee el servicio. La llave no
se escribe nunca en el registro: se tapa apenas llega, va a un archivo temporal
que solo el programa puede leer y se borra al terminar.

Cuándo: después de la primera corrida de las migraciones, y antes de desplegar
la función del servicio (que todavía espera el controlador de Postgres, SV-02).

1. Revise que el token del paso 2 esté en el entorno y no haya vencido.
2. **Actions → Llave del portero → Run workflow**, rama `main`. «Qué hacer»:
   `crear`. «Para qué programa»: `servicio`. **Run workflow**.
3. El registro termina con «Listo: la llave N está en los secretos de Supabase
   como ...». En Supabase, **Edge Functions → Secrets**, aparecen los dos
   nombres (Supabase no muestra el valor).

Si Supabase falla, la llave queda en la base sin que nadie la tenga: no abre
nada. El registro dice su número y el orden para arreglarlo, porque la base no
deja retirar la única llave activa ni tener más de dos:

- **Si era la única activa** (la primera ceremonia): primero corra otra vez
  `crear` (queda guardada la nueva), y después `retirar` con el número de la
  que falló.
- **Si ya había otra activa** (un cambio de llave): primero `retirar` con el
  número de la que falló, y después otra vez `crear`.

**Cambiar la llave sin cortar el servicio:** crear una nueva (quedan dos
activas), volver a desplegar la función para que tome la nueva, y retirar la
vieja: **Run workflow** con «Qué hacer» `retirar` y su número. La base no deja
tener más de dos activas de cada uso, ni retirar la única.

**La llave de los trabajos (`trabajos`) todavía no se crea.** El programa de los
trabajos no existe, y hay algo por resolver antes: en Supabase, los secretos de
las funciones son de todo el proyecto, así que la función del servicio también
vería la llave de los trabajos. La propuesta pide que solo la tenga la función
de los trabajos. La ceremonia ya sabe crearla (con los nombres reservados
`CODDVISOR_TRABAJOS_LLAVE_NUMERO` y `CODDVISOR_TRABAJOS_LLAVE_SECRETO`), pero
no se ofrece hasta resolver eso: el flujo solo muestra `servicio`, y si se
pidiera `trabajos` igual, la ceremonia lo rechaza antes de tocar la base
(`enLaCeremonia` y `porque` en `configuracion.mjs`).

## Lo que no está confirmado

- El ensayo y la primera corrida corrieron por primera vez el 27-nov-2026: la
  primera falló en una migración y se deshizo, y la siguiente aplicó todo con la
  corrección anotada en `base-de-datos/migraciones.correcciones.json`. Las
  pruebas siguen cubriendo el migrador con PGlite; `psql`, el Postgres del
  runner y Supabase se prueban en cada corrida.
- Que todas las migraciones de hoy se apliquen con el rol `postgres` de
  Supabase, que no es superusuario. Se comprobó para los cimientos y el portero
  en una base parecida (`un-solo-comienzo.md`); las de identidad, no. El ensayo
  usa un rol sin superusuario, pero Supabase tiene sus propios roles y permisos.
- Que el repartidor en modo sesión acepte la conexión de `psql` sin ajustes
  (`donde-corre-el-sistema.md` lo deja «por confirmar»).
- El runner trae el cliente de PostgreSQL 16 y la base de Supabase puede ser
  más nueva. `psql` funciona con servidores más nuevos, pero avisa.
- Que `supabase secrets set` no escriba los valores en su salida. La ceremonia
  los tapa igual.
- El permiso mínimo del token que pide `supabase secrets set` (se empieza con
  «Edge Function Secrets: Read-write»).
- Que el repartidor en modo sesión acepte `sslmode=verify-full` con el
  certificado de Supabase.
- La versión de PostgreSQL de `coddvisor-sistema` (la dice la primera corrida
  «solo mirar»; el ensayo usa 17.6).
