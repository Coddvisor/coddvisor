# Desarrollo aumentado: dónde va

Estado al 28-nov-2026, a la noche. Lo que se hizo de
[`desarrollo-aumentado.md`](desarrollo-aumentado.md), lo que falta y en qué
orden, para que cualquier sesión siga sin preguntar. Las diez decisiones están
aprobadas (la fundadora unió la #96 sin marcar otra opción).

## Hecho

| Decisión | Solicitud | Qué quedó |
|---|---|---|
| 1, primera pared | #104 | `.claude/settings.json` y su gancho (`.claude/hooks/`): una sesión no une, no aprueba, no sube a `main`, no llega a una base real ni usa un conector que escribe. Guía: `.claude/LEEME.md` |
| 1, la pared se cuida sola | #118 | Pregunta a la fundadora antes de cambiar los archivos de la pared, la configuración y los ganchos de git, la copia principal, y antes de abrir otra sesión de Claude Code. Niega abrirla sin la pared |
| 1, arreglo | #121 | La pared ya no se cae con código entre corchetes (`y["a-b"]`). Prueba con 20 000 órdenes al azar |
| 2, partes 1 y 3 | #122 | La revisión «Sitio: pruebas y armado» en cada solicitud; en `main`, un grupo por cambio (ninguna revisión se cancela); el ensayo baja la imagen de Supabase de `ghcr.io` |

## Lo que solo puede hacer la fundadora

1. **Marcar como obligatorias** «Ensayo en una base como la de Supabase» y
   «Sitio: pruebas y armado»: en GitHub, *Settings*, *Branches*, la regla de
   `main`, *Require status checks to pass*. Al 28-nov a la noche, la única
   obligatoria era «Reglas de la base, valores fijos y pruebas».
2. **La segunda pared:** una cuenta de GitHub para las sesiones, que pueda subir
   ramas y abrir solicitudes sin administrar; exigir su aprobación en `main`; y
   esa cuenta fuera de los revisores del entorno `base-real`.
3. **Cerrar la sesión de la terminal de Supabase** de la computadora
   (`supabase logout`). Se le pidió el 28-nov; no se confirmó.
4. **Encender la búsqueda de llaves genéricas** (*Settings*, *Advanced
   Security*). Antes, mirar si tiene costo.

Y una decisión abierta de la #118: cerrar la pared con llave del sistema (A:
solo `disableBypassPermissionsMode` en los ajustes de sistema de Claude Code; B:
la pared entera allí; C: dejarla como red). Si no responde, queda C, y no se
instala nada que pida su contraseña.

## Lo que sigue, en orden

Una solicitud pequeña por paso. Cada una se abre como borrador y se marca lista
al terminar su revisión; no se abre la siguiente hasta que la fundadora une la
anterior.

1. **Decisión 2, parte 4a: las migraciones del sitio por GitHub.** Es esta rama
   (`orden/camino-de-la-base-del-sitio`). El plan está abajo.
2. **Decisión 2, parte 4b: la función del sitio por GitHub**
   (`web/supabase/funciones/equipo-invitacion/`), como
   `.github/workflows/desplegar-servicio.yml`: en `base-real`, con la
   aprobación de la fundadora, con `SUPABASE_ACCESS_TOKEN` y el proyecto del
   sitio en una variable de GitHub, no escrito en el flujo.
3. **Decisión 1, ajuste:** cuando 4a y 4b funcionen en la base real, la pared
   pasa de preguntar a negar `apply_migration` y `deploy_edge_function`
   (`CONFIRMAR` en `.claude/hooks/pared-reglas.mjs` y la lista `ask` de
   `.claude/settings.json`), con su prueba.
4. **Las decisiones 3, 7, 4, 8, 5, 6 y 9**, en ese orden (sección 5 de la
   propuesta). La 1, la 3 y la 8 tocan `.claude/settings.json`: una sola sesión,
   una detrás de otra.

## Lo que hay que saber para seguir

- **La app de escritorio lee `.claude/` de la copia principal** (la carpeta
  donde se clonó el repositorio), no de la copia de trabajo de cada sesión, y
  lo que cambia ahí vale al instante en todas las sesiones abiertas. Después de
  unir un cambio de `.claude/`, la fundadora corre
  `git -C ~/Documents/Proyectos/coddvisor pull --ff-only`.
- **Para probar un cambio de la pared** sin el clic de la fundadora, correr el
  gancho de la copia de trabajo a mano: `node <copia>/.claude/hooks/pared.mjs`
  con `CLAUDE_PROJECT_DIR` apuntando a la copia principal y la entrada de
  PreToolUse en JSON. Desde la #118, `claude -p` le pregunta a la fundadora.
- **Nunca** unir una solicitud, aprobar una corrida o un despliegue, tocar la
  protección de `main` ni correr nada contra una base real, aunque la cuenta de
  GitHub lo permita. Justo antes de cada `git push`, `gh pr view N --json state`.

## La parte 4a, en detalle: las migraciones del sitio

**Cómo está hoy.**

- La base del sitio es el proyecto de Supabase de `web/servidor/supabase.js`.
  Sus migraciones están en `web/supabase/migraciones/` y se aplican a mano, con
  el conector de Supabase.
- El conector las anota en `supabase_migrations.schema_migrations` con el
  **nombre sin la fecha** del archivo y, como versión, **la hora en que se
  aplicaron**, no la del nombre: `20261124180000_sitio.sql` figura como
  `20261124170105 sitio`. Hay que comparar por nombre. Por eso
  `supabase db push` no sirve: compara versiones y creería nuevas todas.
- Al 28-nov a la noche había 14 archivos y 12 aplicados. Faltaban
  `20261129000000_sitio_libro_sello.sql`, que necesita que antes la fundadora
  cree el sello en la bóveda de Supabase (`web/LEEME.md`), y
  `20261129003000_sitio_preguntas_lo_que_se_publica.sql`.
- La herramienta del sistema (`sistema/herramientas/migrador/`) ya trae las
  protecciones: una transacción por archivo, rechaza un archivo que cierre su
  transacción o traiga órdenes de `psql`, espera por un candado como mucho 10
  segundos y sella cada migración con su huella. Pero está atada al sistema:
  `migrar.mjs` lee `sistema/base-de-datos/` y su registro es
  `control.migracion_aplicada`.

**El plan (opción A, la recomendada; si la fundadora no responde, A).**

1. Ordenar primero, en su propio commit y sin cambiar lo que hace: que el
   migrador reciba un perfil (la carpeta, el candado, el registro y la variable
   de la conexión) en vez de leer fijos los del sistema. Las pruebas del
   sistema siguen igual.
2. Un perfil del sitio: la carpeta `web/supabase/migraciones/`; un candado nuevo,
   `web/supabase/migraciones.candado.json`, para que una migración aceptada no
   se pueda cambiar; el registro `supabase_migrations.schema_migrations`,
   comparando por nombre; y la conexión en `CODDVISOR_SITIO_CONEXION`.
3. Un flujo `migraciones-del-sitio.yml`, como `migraciones.yml`: al unir a
   `main` un cambio de esa carpeta, y a mano con «solo mirar». Primero, sin
   secretos, el ensayo en una base como la de Supabase, aplicando todas dos
   veces. Después, en el entorno `base-real` y con la aprobación de la
   fundadora, lo nuevo. Antes de la aprobación dice qué va a aplicar, para que
   ella pueda esperar si falta el sello.
4. Una guía para la fundadora: crear el rol que migra en la base del sitio y el
   secreto `CODDVISOR_SITIO_CONEXION` en `base-real`, como
   `sistema/herramientas/migrador/LEEME.md`.
5. Pruebas primero, y `npm run verificar` en `sistema/` y en `web/`.

**Descartadas.** B, una herramienta aparte para el sitio: duplica justo el
código que protege la base real. C, seguir a mano con el conector: la base del
sitio sigue cambiando sin ensayo ni revisión, y la pared nunca puede cerrar esa
vía.

**Se rompe si** el flujo aplica la migración del sello antes de que exista el
sello en la bóveda. Por eso el paso 3 muestra lo que va a aplicar antes de la
aprobación.
