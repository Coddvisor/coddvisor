# `.claude/`: lo que Claude Code respeta en este repositorio

Aquí vive la configuración que toda sesión de Claude Code sigue al trabajar en
Coddvisor. Es código que corre solo en la computadora de quien trabaja: la
solicitud que cambie algo aquí lo dice en una línea propia, y lo aprueba un
administrador del repositorio (`arquitectura/bases/06-antes-de-unir.md`, «Quién
aprueba»).

| Archivo | Qué hace |
|---|---|
| `settings.json` | Las reglas de permiso: las que niegan, las dos que piden confirmar, el gancho que las respalda y los tres ganchos del monorepo nuevo. |
| `hooks/pared.mjs` | La primera pared. Claude Code la corre antes de cada orden de la terminal, del monitor, de cada herramienta que escribe un archivo y de cada herramienta de un conector. |
| `hooks/pared-reglas.mjs` | Lo que la pared niega, pregunta o deja pasar, y el camino correcto que le dice a la sesión. |
| `hooks/leer-orden.mjs` | Cómo lee la pared una orden de la terminal, sin ejecutarla. |
| `hooks/rea.json` | Las herramientas de REA que la pared pregunta, copiadas de la versión que arranca `../.mcp.json`. |
| `hooks/formato.mjs` y `formato-reglas.ts` | Ordena con Biome cada archivo que Claude edita (abajo, «Los ganchos del monorepo nuevo»). |
| `hooks/plan.mjs` y `plan-reglas.ts` | No deja escribir código del monorepo nuevo sin un plan unido a `main` (abajo, «Los ganchos del monorepo nuevo»). |
| `hooks/verificar-al-terminar.mjs` y `verificar-reglas.ts` | Corre `pnpm verificar` antes de que termine un turno con cambios en el monorepo nuevo (abajo). |
| `skills/` | Las habilidades del proyecto: las del set de desarrollo (abajo), `estudiar-funcion` (cómo resuelve otro sistema una función), `estudiar-estetica` (cómo logra una página su estética y sus animaciones), y `consultar-skills` y `consultar-stack`, que arman las dos páginas de consulta. |
| `agents/` | Los ocho subagentes del set de desarrollo (abajo). |
| `rules/` | Las tres reglas por carpeta del set de desarrollo (abajo). |

Fuera de esta carpeta, `../.mcp.json` registra dos servidores, con versión fija:
REA, que arranca cada sesión, y el conector de la base de Talento, que cada
persona aprueba (abajo, «El conector de la base de Talento»).

Las pruebas de la pared están en `sistema/herramientas/pared.test.mjs` y
`sistema/herramientas/pared-orden.test.mjs`, y corren con `npm run verificar`.
Las de los dos ganchos del monorepo nuevo, en `../herramientas/ganchos.test.ts`,
y corren con `pnpm verificar`.
El porqué está en la decisión 1 de `arquitectura/propuestas/desarrollo-aumentado.md`.

## El set de desarrollo

Activo desde el 3-dic-2026, con F0, los cimientos del monorepo nuevo (decisión
D3). **Vale solo para el monorepo nuevo:** `aplicaciones/`, `paquetes/` y
`modulos/` en la raíz. En `sistema/` mandan sus propias reglas. Así lo dice la
descripción de cada pieza, para que una sesión que trabaja en `sistema/` no lo
cargue.

Desde el 10-dic-2026, usarlo es obligatorio (CLAUDE.md, regla 8): antes de
escribir o cambiar algo, cada sesión lee la skill o el subagente que le toca,
aunque no aparezca en su lista. Sus skills guían también en `arquitectura/` y
en las maquetas de `prototipos/`. La solicitud dice cuáles usó y qué
encontraron.

Antes de usarlo, la computadora tiene que pasar `pnpm preparar`
(`herramientas/LEEME.md`). La versión con todo el detalle, en tarjetas y con lo
que se superpone, la arma «Consultar Skills» (`arquitectura/consultas/skills.html`).

### Las skills

| Skill | Para qué |
|---|---|
| `sistema-de-diseno` | Un componente, un diseño, en la web y la app a la vez; tokens y tema del negocio |
| `pantalla` | Armar una pantalla solo con el catálogo, los cuatro patrones y los cuatro estados |
| `design-taste-frontend` | Cómo se ven y se mueven las pantallas: armado, piezas, letras Geist y Geist Mono, sombras, movimiento y modo oscuro, con los colores de la marca. De terceros (taste-skill 2.5.1, licencia MIT), traducida: su origen y lo que se cambió están en su `ORIGEN.md` |
| `personalizacion` | Volver dato lo que varía, en la capa correcta, y lo que no se vuelve configurable |
| `base-de-datos` | Tablas, migraciones, políticas e índices, y cómo afectan a la sincronización |
| `modulo` | La forma de un módulo, su puerta, su registro y quién hace cumplir sus fronteras |
| `ruta-de-api` | Una ruta de Hono con permiso, negocio activo, transacción, `op_id` y errores claros |
| `sin-conexion` | Qué baja al teléfono, cómo sube lo hecho sin red y cómo se prueba |
| `dinero-y-leyes` | Importes con el Dinero del núcleo y leyes como datos con fecha |
| `textos` | Cómo habla el sistema y el catálogo de textos por capas |
| `revision-adversaria` | La revisión de cuatro ángulos con verificador, para cambios de riesgo |
| `grill-me` y `grilling` | Una entrevista por rondas sobre un plan antes de construirlo: busca primero lo ya decidido y pregunta lo demás con opciones, lo que se gana, lo que se paga y una recomendación. `grill-me` se llama a mano. De terceros (mattpocock/skills, licencia MIT), traducidas (D7): su origen y lo que se cambió están en `grilling/ORIGEN.md` |
| `constitucion` | Fase 1 de las siete: la página corta que resume las bases y dice qué hace cumplir cada regla |
| `especificar` | Fase 2: el qué y el porqué de una función, antes de cualquier plan o código. Se carga sola cuando alguien pide construir algo |
| `aclarar` | Fase 3: revisa la especificación como control de calidad y resuelve cada duda con la persona |
| `planear` | Fase 4: el plan, con el subagente `arquitecto` y las skills del tema |
| `tareas` | Fase 5: las tareas en orden, y abre la solicitud del plan |
| `implementar` | Fase 6: código y pruebas, una tarea a la vez, con el plan ya en `main`; o una de las salidas sin plan |
| `validar` | Fase 7: cada código con su prueba, el veredicto y la solicitud de código |

Las siete fases, su formato y cómo preguntan están en
`../arquitectura/funciones/LEEME.md`. Quién hace cada fase no se pregunta: se
lee de la computadora (iniciales de `equipo.json`).

Si una skill de terceros choca con las bases o con una skill propia, manda la
propia. `frontend-design` y `refactoring-ui` no se usan para dar estética:
perdieron la prueba a ciegas.

### Los subagentes

| Subagente | Cuándo |
|---|---|
| `arquitecto` | Antes de una función que toca dos módulos o más. Solo lee y devuelve un plan |
| `revisor-de-pantallas` | Al terminar una pantalla o cambiar un componente |
| `revisor-de-base` | Con toda migración nueva |
| `revisor-estados-imposibles` | En la revisión adversaria |
| `revisor-reglas-del-proyecto` | En la revisión adversaria; también caza valores fijos |
| `revisor-privacidad` | En la revisión adversaria: fugas entre negocios y de datos personales |
| `revisor-concurrencia` | En la revisión adversaria, con un PostgreSQL de verdad |
| `verificador` | Al final de la revisión adversaria: descarta lo que no se reproduce |

Los revisores trabajan en su propia copia (`isolation: worktree`) y demuestran
cada hallazgo con una prueba que falla.

### Las reglas por carpeta

Se cargan solas cuando una sesión toca su carpeta.

| Regla | Se carga al tocar | Qué recuerda |
|---|---|---|
| `rules/pantallas.md` | `aplicaciones/web/`, `aplicaciones/movil/`, `paquetes/ui-*/`, `paquetes/tokens/` | Catálogo de componentes, `sistema-de-diseno`, `textos` y `revisor-de-pantallas` |
| `rules/base-de-datos.md` | `paquetes/base/`, la base de cada módulo, sus migraciones y streams | `base-de-datos`, `sin-conexion` y `revisor-de-base`; una migración aceptada no se edita |
| `rules/servidor.md` | `aplicaciones/servidor/`, el servidor y los contratos de cada módulo | `ruta-de-api`, contratos con versión, `dinero-y-leyes` y `sin-conexion` |

### Los ganchos del monorepo nuevo

Los aprobó el fundador el 3-dic-2026. Las reglas de cada uno son código puro en
`hooks/*-reglas.ts`, con sus pruebas en `../herramientas/ganchos.test.ts`, y
corren con `pnpm verificar`.

| Gancho | Cuándo corre | Qué hace |
|---|---|---|
| Formato al editar (`hooks/formato.mjs`) | Después de cada Edit, Write o MultiEdit de Claude | Corre el Biome de esa copia sobre el archivo, con `biome.json`. Biome deja como están los archivos que no son suyos, como los de `sistema/`. Si quedan avisos que no arregla solo, se los muestra a Claude, que sigue trabajando. Tarda unos 0.03 s (medido). Si Biome cambió el archivo, Claude lo vuelve a leer antes de editarlo otra vez. Si Biome no está instalado, no hace nada |
| Verificar al terminar (`hooks/verificar-al-terminar.mjs`) | Al final de cada turno | Si la copia tiene cambios en el monorepo nuevo (sin guardar, o en la rama y todavía no en `main`), corre `pnpm verificar`. Si falla, Claude sigue trabajando con el error a la vista. El tope es una vuelta: si vuelve a fallar, el turno termina y la persona ve el aviso de que el cambio no está terminado. Hoy tarda 1.1 s (medido); crece con cada paquete. Espera hasta 280 s; si no alcanza, corta lo que arrancó y no solo `pnpm` (`hooks/correr-con-tope.ts`), también lo que abre su propio grupo de procesos, como el navegador de las pruebas. No corta nada que no haya arrancado él. Se le escapa lo que un paso anidado dejó corriendo antes de terminar |
| Plan antes del código (`hooks/plan.mjs` y `plan-reglas.ts`, desde el 8-dic-2026) | Antes de cada Edit, Write, MultiEdit o NotebookEdit de Claude | Niega escribir en `aplicaciones/`, `paquetes/` o `modulos/` si la copia no tiene un plan en curso (una función o una ronda de Talento) completo en `origin/main` y con tareas en curso pendientes, o una salida declarada en la rama actual (las deja `/implementar` en `.funcion-en-curso.json`; `/validar` la borra). Dice el camino: `/especificar` o `/implementar`. Los subagentes de la revisión adversaria pueden escribir pruebas, no código. Si falla adentro o no puede leer `main`, niega. Sus pruebas están en `../herramientas/plan-gancho.test.ts`. Lo que se escribe con la terminal lo frena GitHub, con la revisión del mismo nombre (`../arquitectura/funciones/LEEME.md`) |

**Lo que se dejó fuera:** negar los cambios a una migración ya sellada. Lo sigue
cuidando el candado de `sistema/` (`npm run candado`, dentro de
`npm run verificar`).

Si uno de estos ganchos falla por dentro, no frena el trabajo: la solicitud de
revisión corre `pnpm verificar` igual, y `main` no deja unir si falla.

### Los plugins personales (D8)

El 3-dic-2026 el fundador decidió que cada persona decide qué plugins
personales usa mientras trabaja en Coddvisor, también los que traen ganchos.
Lo que esto cambia: dos sesiones con el mismo pedido pueden comportarse
distinto. Si un resultado sale raro o choca con las bases, lo primero es
preguntar qué plugins tenía activos esa sesión. Un plugin no quita lo de este
repositorio: la pared y los ganchos de aquí siguen corriendo, y las revisiones
de `main` deciden igual qué se une.

### Lo que todavía falta del set

- **Medir cada skill** con `skill-creator`: al menos tres casos con y sin la
  skill, antes de confiar en ella.
- **Comprobar con `/memory`** que cada regla carga al tocar su carpeta. El
  formato de `paths` tuvo fallas silenciosas en algunas versiones de Claude Code.
- **Las revisiones automáticas** que hacen cumplir las reglas de verdad (Biome
  con elementos e importaciones prohibidas, prueba de paridad entre la web y la
  app, dependency-cruiser, tbls y Squawk). Se suman a `pnpm verificar` a medida
  que nace cada paquete. La primera ya está: la guardia de valores fijos, con
  complementos GritQL de Biome (`herramientas/valores-fijos/`, desde el
  3-dic-2026).

Las notas de investigación que citan las skills están en
`arquitectura/research_notes/`, con su entrada en
`investigacion-del-stack-indice.md`, y las mediciones en `bench/`.

## Lo que la pared niega

- Unir una solicitud, aprobarla, activar la unión automática y subir directo a `main`.
- Cambiar la protección de `main`, los flujos, los secretos, la configuración
  del repositorio o la cuenta de GitHub de la computadora.
- Llegar a una base que no está en esta computadora: `psql`, `pg_dump` o una
  dirección `postgres://` hacia otro lugar que no sea `localhost`, y la
  terminal de Supabase contra un proyecto real (`db push`, `functions deploy`,
  `link`, `login`, `secrets`).
- Publicar en Cloudflare o Vercel desde la terminal, y escribir por internet en
  GitHub, Cloudflare, Vercel o lo publicado de Coddvisor.
- De los conectores, todo lo que no sea leer (`list_`, `get_`, `search_`,
  `find_`, `read_`) o seguir una solicitud de GitHub desde la sesión
  (`subscribe_pr_activity` y `unsubscribe_pr_activity` de claude-code-remote,
  desde el 12-dic-2026). Aplicar una migración o subir una función pide
  confirmación, hasta que la base del sitio tenga su camino por GitHub
  (decisión 2). En el conector de la base de Talento no se pide: se niega.
- Por `gh api`, toda escritura salvo comentar, responder, revisar sin aprobar,
  reaccionar, pedir revisión y la solicitud propia: abrirla solo en borrador
  (`-F draft=true`) desde una rama `claude/…`, con `head`, `base`, `title` y
  `body`, y cambiarle solo el título y la descripción (`-X PATCH` con `title`
  y `body`). Cada campo va escrito en la orden, sin variables; el texto largo,
  de un archivo de la copia de trabajo que el repositorio no ignore
  (`-F body=@cuerpo.md`), para que una llave de `.env` o de `*.local.md` no
  termine en una solicitud pública. Cerrarla, reabrirla o cambiar su base, no.
  Es el camino de las sesiones en la nube, donde `gh pr` no anda porque usa
  GraphQL (desde el 12-dic-2026, con
  `arquitectura/propuestas/sesiones-abren-solicitudes.md`).
- Abrir otra sesión de Claude Code sin la pared o con más permisos
  (`--dangerously-skip-permissions`, `--permission-mode bypassPermissions` o
  `auto`, `--settings`, `--allowedTools`, `--setting-sources` sin `project`,
  `--permission-prompt-tool`), o con otra carpeta de ajustes (`HOME`,
  `CLAUDE_CONFIG_DIR`). También con su nombre de archivo (`claude.exe`), desde
  `node` o detrás de `screen`, `script` o los atajos de zsh.

Antes de revisar una orden, expande las llaves sin comillas como la terminal
(`{-XPUT,ruta}` son dos palabras; `{gh,pr,merge}` es una orden). Unas llaves
con algo citado adentro quedan como una palabra que no conoce. Mira adentro de
los programas que corren otra orden: `sudo`, `env`, `nice`, `timeout`,
`nohup`, `time`, `xargs` (con las opciones de GNU que llevan su valor pegado o
ninguno: `-e`, `-l`, `-i`, `--replace`), `setsid`, `taskset`, `chrt`,
`ionice`, `flock` y `unbuffer`, entre otros, con sus banderas cortas juntas
separadas como getopt. Niega `strace` y la familia de `parallel` (`sem`,
`niceload`, `env_parallel`) delante de una orden: tienen demasiadas opciones
para leerlas. Y niega un subcomando de git que no ve (desde el 12-dic-2026).

Un script de `package.json` se revisa por lo que corre, en el paquete donde
corre: con `--filter` (`-F`), `-r` o `-w` de pnpm, en los paquetes del espacio
de trabajo que elige. Un filtro con patrón los revisa todos.

Lo que no puede saber, lo niega cuando podría ser algo de lo de arriba: una
orden, una rama o una dirección que sale de una variable o de lo que imprime
otra orden. Lo que no sabe leer, también. En `gh api` separa las banderas
cortas juntas como gh (`-iXPUT` es `-i -X PUT`), y niega una palabra que sale
de una variable, de otra orden o de `xargs`, una segunda dirección y una
cabecera que cambia el método: por ahí se podía unir sin que la viera (desde
el 12-dic-2026). Por eso la dirección se escribe entera, también al leer
(`pulls/101`, no `pulls/$N`). Si el gancho falla o no arranca,
niega.

## Lo que la pared pregunta

La pared se cuida sola: antes de lo que la cambiaría para todas las sesiones,
le pregunta a la persona.

- Cambiar los archivos que deciden qué puede hacer cada sesión o qué corre
  solo: en la copia principal, `.claude/settings.json`,
  `.claude/settings.local.json`, `.claude/hooks/` y `.mcp.json`; los ajustes,
  ganchos y complementos de Claude Code de la computadora (`~/.claude/settings.json`,
  `~/.claude/hooks/`, `~/.claude/plugins/`); y los ganchos y la configuración
  de git (`.git/hooks/`, `.git/config`, `~/.gitconfig`), que corren con el
  `git pull` de quien trabaja. Vale para las herramientas que escriben
  archivos y para las órdenes que escriben, mueven, borran, copian encima o
  descomprimen (`cp`, `mv`, `rm`, `ln`, `tee`, `sed -i`, `tar -x`, `unzip`,
  `> archivo`), también con `~`, variables de la misma orden, comodines
  (`*`, `?`) y llaves (`{a,b}`). Leerlos sigue abierto.
- Cambiar con git lo que tiene la copia principal (`pull`, `checkout`,
  `reset`, `stash`...), también con `-C ~/...`, `--work-tree` o una carpeta
  que sale de una variable. Mirar y traer (`status`, `log`, `diff`, `fetch`)
  sigue abierto.
- Cambiar la configuración de git (`git config`, `git remote add` o
  `set-url`): la comparten todas las copias, y de ahí sale de dónde trae los
  cambios la copia principal.
- Abrir otra sesión de Claude Code (`claude -p`): esa sesión obedece la pared
  de la carpeta donde corre, y una sesión puede cambiarla en su copia de
  trabajo sin solicitud. Lo mismo una sesión de la app fuera de la carpeta del
  proyecto, y crear o correr una tarea programada.
- En la nube, crear una sesión hija (`create_session`) que podría no traer la
  pared: sin este repositorio, desde otra rama que no sea `main`, con una copia
  recortada (`sparse_checkout_paths`), en otro entorno o subiendo a `main`. La
  que sale entera de `main` de este repositorio pasa sin preguntar, y también
  escribirle a otra sesión (`send_message`); un mensaje que sale a un canal de
  Slack o lleva archivos se pregunta (desde el 12-dic-2026).
- Arrancar con `preview_start` algo que la pared no encuentra en
  `.claude/launch.json`. Lo que sí encuentra lo revisa como cualquier orden.

Cuándo aprobar: solo si usted lo pidió. Lo de siempre es actualizar la copia
principal después de unir una solicitud de la pared. Si la pregunta llega sin
que usted haya pedido nada, la respuesta es no.

Lo que cambia la pared va por una solicitud: se edita `.claude/` en la copia de
trabajo de la sesión, que no pregunta, y entra en vigor cuando se une y se
actualiza la copia principal.

## REA, el servidor de análisis

REA ([github.com/morluto/rea](https://github.com/morluto/rea)) inspecciona
páginas, aplicaciones de JavaScript, APK y otros programas sin su código
fuente. Analiza en esta computadora y no llega a una base, a GitHub ni a una
compra, así que la pared lo deja abierto, con dos excepciones que pregunta:

- Las herramientas que el propio REA marca como destructivas
  (`destructiveHint` en su lista): corren el programa que se analiza, cambian
  un teléfono conectado o borran lo que REA guardó. La lista está en
  `hooks/rea.json`, con lo que declara la versión fijada en `.mcp.json`.
- Cualquier ruta que reciba y sea de la pared o la contenga, porque varias de
  sus herramientas escriben en la carpeta que se les da.

Con otro nombre de servidor (por ejemplo, instalado como complemento), REA cae
en la regla de los conectores y se niega: se usa el de `.mcp.json`.

**Para todos.** `settings.json` aprueba el servidor `rea` de `.mcp.json`
(`enabledMcpjsonServers`): arranca sin preguntar en toda sesión que abra el
repositorio, si la carpeta es de confianza (Claude Code lo pregunta la primera
vez que se abre). La primera vez baja REA, unos 200 MB.

**El Node que pide.** Está en `node` de `hooks/rea.json`, el que declara la
versión fijada. `npm run verificar` avisa, sin fallar, si el de la computadora
no alcanza: REA no arranca y el resto funciona igual. Se actualiza con la
versión LTS más nueva de nodejs.org o con el administrador de versiones que
use.

**Al día.** Cada lunes, el flujo «REA al día»
(`.github/workflows/rea-al-dia.yml`) mira si hay una versión nueva publicada
hace al menos los días de `min-release-age` (`sistema/.npmrc`, la misma espera
de todo paquete del sistema). Si la hay, abre una solicitud que cambia la
versión de `.mcp.json` y, en `hooks/rea.json`, la lista y el Node, y dice qué
herramientas se agregan y cuáles se quitan. La une un administrador del
repositorio. Si REA deja de marcar alguna o pide otro Node, la solicitud lo
pone como casilla para decidir. Una versión cuya solicitud se cerró sin unir
no se vuelve a pedir: se espera a la siguiente.

REA corre ahí en un trabajo que solo lee. El trabajo que abre la solicitud no
lo corre ni instala nada, y revisa la lista antes de escribir con ella.

El flujo necesita que un administrador active una vez, en GitHub, Settings >
Actions > General, «Allow GitHub Actions to create and approve pull requests».
También se corre a mano desde Actions, «REA al día», «Run workflow».

Para hacerlo en la computadora (otra versión, o rehacer la lista), dentro de
`sistema/`:

```bash
npm run rea:al-dia
```

```bash
npm run rea:al-dia -- 7.1.0
```

El primero toma la más nueva que ya esperó; el segundo, una versión dada, que
también tiene que haber esperado. Los dos cambian `.mcp.json` y
`hooks/rea.json` juntos, y van en una solicitud. La prueba de la pared falla si
las dos versiones no coinciden.

## El conector de la base de Talento

`base-de-talento`, en `.mcp.json`, deja que un asistente mire la base de Talento
sin poder cambiarla (RNF-SEG-05, R9): sus tablas, sus migraciones y sus funciones.
No consulta filas (`execute_sql` está negado) ni lee los registros, que pueden
traer correos de quienes buscan trabajo. Lleva tres candados:

- `--read-only`: el servidor de Supabase rechaza aplicar migraciones y subir
  funciones.
- `--project-ref` y `--features`: queda en el proyecto de Talento, y sin las
  herramientas de la cuenta, de registros, de ramas ni de almacenamiento.
- `settings.json` y la pared niegan, además, las herramientas que escriben,
  sin preguntar.

Los dos primeros y el bloqueo de `settings.json` los vigila
`herramientas/conector-solo-lectura.test.ts`; el de la pared,
`sistema/herramientas/pared.test.mjs`.

No arranca solo: la primera vez, Claude Code pregunta si lo aprueba. Y no sirve
sin estas dos variables en su computadora (ninguna va al repositorio):

| Variable | Qué es |
|---|---|
| `TALENTO_SUPABASE_PROYECTO` | La referencia del proyecto de Talento, la misma del entorno `talento` de GitHub. |
| `SUPABASE_TOKEN_DE_LECTURA` | Una llave de Supabase creada solo para esto, limitada a ese proyecto y con permisos de lectura. No sirve la llave que publica ni la general de la cuenta. |

La llave queda en el entorno de su terminal, donde los candados del conector no
llegan: por eso tiene que ser de solo lectura en Supabase.

Los candados son de este conector. El de Supabase que cada persona puede tener
conectado a su cuenta de Claude no vive en el repositorio y no es de solo
lectura: desconéctelo en las sesiones que trabajen en Coddvisor.

Al subir la versión de `.mcp.json`, se revisa en el código de la versión nueva
qué herramientas escriben y se ponen al día `settings.json` y la prueba.

## Dónde la lee cada sesión

- **La app de escritorio, en una copia de trabajo** (`.claude/worktrees/...`):
  lee este ajuste y estos ganchos **de la copia principal** del repositorio, la
  carpeta donde se clonó, no de su copia. La pared vale ahí cuando la copia
  principal tiene estos archivos: después de unir un cambio de `.claude/`,
  actualice la copia principal con `git pull` en `main`. Lo que cambia ahí
  vale al instante en las sesiones abiertas, sin reiniciarlas.
- **La terminal** (`claude`) y **las sesiones en la nube**: leen el de la
  carpeta donde trabajan.

## Lo que no ve

Es una red, no un muro. Atrapa lo que una sesión confundida haría, no lo que
una decidida a rodearla puede armar. No ve:

- un programa propio que llega a la base o a GitHub, o que escribe los
  archivos de la pared (un `node`, un `python`, un AppleScript), ni una orden
  guardada en un archivo y corrida después;
- lo que una orden recibe por una tubería (`... | xargs rm`), una variable de
  un `for`, una función o un alias que se definen en la misma orden, un enlace
  que se crea y se usa en la misma orden, ni la carpeta de otro programa
  dentro de `docker` o de `tmux`;
- lo que se hace en un navegador donde alguien inició sesión en GitHub o en
  Supabase.

El muro es la segunda pared: una cuenta de GitHub propia para las sesiones, sin
permiso de administrar. Y los archivos de la pared quedarían cerrados de verdad
si se guardan donde solo un administrador de la computadora puede escribir (los
ajustes de sistema de Claude Code).

## Si la pared se traba

Si la pared negara todo (por ejemplo, si esta computadora se queda sin Node),
quien trabaja en esa computadora la apaga mientras lo arregla: en la copia principal, en
`.claude/settings.local.json`, escribe `{ "disableAllHooks": true }` con un
editor de texto o en su propia terminal. Una sesión no puede hacerlo: la pared
también frena esa escritura. Las reglas de `settings.json` siguen negando lo
más común. Se borra esa línea apenas se arregle.
