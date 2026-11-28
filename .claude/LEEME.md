# `.claude/`: lo que Claude Code respeta en este repositorio

Aquí vive la configuración que toda sesión de Claude Code sigue al trabajar en
Coddvisor. Es código que corre solo en la computadora de quien trabaja: la
solicitud que cambie algo aquí lo dice en una línea propia, y lo aprueba la
fundadora.

| Archivo | Qué hace |
|---|---|
| `settings.json` | Las reglas de permiso: las que niegan, las dos que piden confirmar, y el gancho que las respalda. |
| `hooks/pared.mjs` | La primera pared. Claude Code la corre antes de cada orden de la terminal, del monitor y de cada herramienta de un conector. |
| `hooks/pared-reglas.mjs` | Lo que la pared niega, pregunta o deja pasar, y el camino correcto que le dice a la sesión. |
| `hooks/leer-orden.mjs` | Cómo lee la pared una orden de la terminal, sin ejecutarla. |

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

Lo que no puede saber, lo niega cuando podría ser algo de lo de arriba: una
orden, una rama o una dirección que sale de una variable o de lo que imprime
otra orden. Lo que no sabe leer, también. Si el gancho falla o no arranca,
niega.

## Dónde la lee cada sesión

- **La app de escritorio, en una copia de trabajo** (`.claude/worktrees/...`):
  lee este ajuste y estos ganchos **de la copia principal** del repositorio, la
  carpeta donde se clonó, no de su copia. La pared vale ahí cuando la copia
  principal tiene estos archivos: después de unir un cambio de `.claude/`,
  actualice la copia principal con `git pull` en `main`.
- **La terminal** (`claude`) y **las sesiones en la nube**: leen el de la
  carpeta donde trabajan.

## Lo que no ve

Es una red, no un muro. No ve un programa propio que llega a la base o a GitHub
(un `node` o un `python` con su propia conexión), una orden guardada en un
archivo y corrida después, ni lo que se hace en un navegador donde alguien
inició sesión en GitHub o en Supabase. El muro es la segunda pared: una cuenta
de GitHub propia para las sesiones, sin permiso de administrar.

Todavía no se protege a sí misma: una sesión podría apagarla editando estos
archivos en la copia principal. Eso lo cierra la solicitud que sigue.

## Si la pared se traba

Si la pared negara todo (por ejemplo, si esta computadora se queda sin Node),
la fundadora la apaga mientras lo arregla: en la copia principal, en
`.claude/settings.local.json`, escribe `{ "disableAllHooks": true }`. Las
reglas de `settings.json` siguen negando lo más común. Se borra esa línea
apenas se arregle.
