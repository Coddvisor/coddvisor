# `.claude/`: lo que Claude Code respeta en este repositorio

Aquí vive la configuración que toda sesión de Claude Code sigue al trabajar en
Coddvisor. Es código que corre solo en la computadora de quien trabaja: la
solicitud que cambie algo aquí lo dice en una línea propia, y lo aprueba un
administrador del repositorio (`arquitectura/bases/06-antes-de-unir.md`, «Quién
aprueba»).

| Archivo | Qué hace |
|---|---|
| `settings.json` | Las reglas de permiso: las que niegan, las dos que piden confirmar, y el gancho que las respalda. |
| `hooks/pared.mjs` | La primera pared. Claude Code la corre antes de cada orden de la terminal, del monitor, de cada herramienta que escribe un archivo y de cada herramienta de un conector. |
| `hooks/pared-reglas.mjs` | Lo que la pared niega, pregunta o deja pasar, y el camino correcto que le dice a la sesión. |
| `hooks/leer-orden.mjs` | Cómo lee la pared una orden de la terminal, sin ejecutarla. |
| `hooks/rea.json` | Las herramientas de REA que la pared pregunta, copiadas de la versión que arranca `../.mcp.json`. |
| `skills/` | Las habilidades del proyecto: `estudiar-funcion` (cómo resuelve otro sistema una función) y `estudiar-estetica` (cómo logra una página su estética y sus animaciones). |

Fuera de esta carpeta, `../.mcp.json` registra los servidores que arranca cada
sesión. Hoy es uno: REA, con versión fija.

Las pruebas están en `sistema/herramientas/pared.test.mjs` y
`sistema/herramientas/pared-orden.test.mjs`, y corren con `npm run verificar`.
El porqué está en la decisión 1 de `arquitectura/propuestas/desarrollo-aumentado.md`.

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
  `find_`, `read_`). Aplicar una migración o subir una función pide
  confirmación, hasta que la base del sitio tenga su camino por GitHub
  (decisión 2).
- Abrir otra sesión de Claude Code sin la pared o con más permisos
  (`--dangerously-skip-permissions`, `--permission-mode bypassPermissions` o
  `auto`, `--settings`, `--allowedTools`, `--setting-sources` sin `project`,
  `--permission-prompt-tool`), o con otra carpeta de ajustes (`HOME`,
  `CLAUDE_CONFIG_DIR`). También con su nombre de archivo (`claude.exe`), desde
  `node` o detrás de `screen`, `script` o los atajos de zsh.

Lo que no puede saber, lo niega cuando podría ser algo de lo de arriba: una
orden, una rama o una dirección que sale de una variable o de lo que imprime
otra orden. Lo que no sabe leer, también. Si el gancho falla o no arranca,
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
