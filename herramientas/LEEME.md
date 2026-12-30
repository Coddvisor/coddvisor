# Antes de empezar a trabajar en el monorepo

El monorepo nuevo de Coddvisor (`aplicaciones/`, `paquetes/` y `modulos/` en la
raíz) no deja trabajar sin sus herramientas. Esta página dice cuáles son, para
qué sirve cada una y cómo se revisa. `sistema/` tiene sus propias instrucciones
en `sistema/LEEME.md`.

## Los cuatro pasos

1. **Instale lo de su computadora.** La lista está abajo y en
   `herramientas/equipo.json`, que es la fuente.
2. **Active pnpm**, en la raíz del repositorio. Desde la versión 25, Node ya
   no trae Corepack, que baja el pnpm exacto: primero se instala con npm.

   ```bash
   npm install --global corepack
   ```

   ```bash
   corepack enable
   ```

   ```bash
   corepack install
   ```

   Si npm dice que `pnpm` ya existe (`EEXIST`), su npm guarda lo que instala
   para toda la computadora en una carpeta que comparten todos sus Node, y ahí
   ya hay un pnpm suelto. No hace falta desinstalarlo: instale Corepack dentro
   de la carpeta de su Node 26, sin tocar lo que comparten los demás, y siga
   con `corepack enable` y `corepack install`.

   ```bash
   npm install --global --prefix "$(node -p 'path.dirname(path.dirname(process.execPath))')" corepack
   ```

3. **Instale el monorepo:**

   ```bash
   pnpm install
   ```

   Antes de bajar nada, pnpm corre `herramientas/preparar.mjs`. Si falta algo
   obligatorio, dice qué y cómo instalarlo, y no instala nada.

4. **Compruebe que todo pasa:**

   ```bash
   pnpm verificar
   ```

   Es lo mismo que corre GitHub en cada solicitud de revisión
   (`.github/workflows/cimientos.yml`). Si falla, el cambio no está terminado.
   En su computadora corre en una sola máquina, y las pruebas de un paquete
   esperan a las de aquellos de los que depende (`turbo.json`): juntas, las
   pesadas se quitan el procesador y se pasan de sus topes.

   GitHub lo reparte en varias máquinas (`herramientas/reparto.ts`): lo demás,
   la punta a punta, la de Talento en trozos, y los paquetes pesados en trozos. Como cada parte tiene su
   máquina, ahí no hay esa espera. La revisión obligatoria,
   «Herramientas, formato, tipos y pruebas», falla si alguna parte falla, junta
   los resultados y da el informe por ola. Si una parte se acerca a sus
   15 minutos, suba el número de trozos de su paquete en `TROZOS`, o en
   `TROZOS_DE_E2E` si es la punta a punta. Para correr
   una sola parte: `pnpm verificar:parte servidor-1`. (Cambio del 13-dic-2026:
   antes corría todo en una sola máquina y ya no alcanzaba.)

   La segunda vez tarda mucho menos: Turbo recuerda las pruebas de cada
   paquete que pasaron y, si el paquete no cambió, devuelve su resultado sin
   volver a correrlas (`turbo.json`). Para correr todo de nuevo:
   `TURBO_FORCE=true pnpm verificar`. En GitHub, una solicitud usa la memoria
   que dejó la corrida de `main` más nueva, y `main`
   también: en cada unión corre lo que cambió y pasa la memoria a la siguiente.
   Una vez al día, a las 3:13 en Lima, corre todo de nuevo, y ninguna memoria
   sirve más de 26 horas desde entonces (`VIGENCIA_H`). (Cambio del
   23-dic-2026: antes `main` corría todo en cada unión.) Lo que la memoria tiene que ver y no está en la carpeta
   del paquete se declara en `turbo.json`: un archivo compartido, en
   `globalDependencies`; lo que responde git, en el `env` de la tarea; y un paquete cuyas pruebas
   leen todo el repositorio corre sin memoria (`"cache": false`, las de
   `paquetes/textos`). `memoria-de-pruebas.test.ts` frena si falta algo. Lo que
   depende de la historia de git no se declara: va en una prueba de esta carpeta,
   que corre siempre, como `sellos-contra-main.test.ts`, que compara las
   migraciones con las de `main`.
   Declare solo lo que un paquete lee: un archivo compartido que cambia repite
   las pruebas de todos. Por eso `marca/taller/`, donde se dibuja, no está.

   Una solicitud que solo cambia documentos (los `.md` de la raíz, de
   `arquitectura/` y de `prototipos/`, y los `.json` de `arquitectura/`) va por
   un camino corto si va hacia `main`: GitHub corre `pnpm verificar:documentos`,
   que hace lo mismo salvo los tipos y las pruebas de los paquetes que no leen
   documentos, y toma los resultados de esas pruebas de la última corrida buena
   de `main`, con los flujos de la app. Tampoco arranca el emulador. Si no
   termina bien, corre todo: si ve que una solicitud de documentos corrió las
   partes, abra «Qué hay que revisar» y lea por qué. En su computadora use
   siempre `pnpm verificar`. (Cambio del 11-dic-2026; el 23-dic-2026 se
   arregló: desde que entró la app fallaba en su último paso y corría todo.)

## Lo que debe tener su computadora

| Herramienta | Para qué                                                                                      | Versión                                                | Cuándo                                        |
| ----------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------- |
| Node.js     | Corre las herramientas del repositorio, las pruebas y, en la capa F2, el servidor             | 26.13.1 o más nueva (`engines.node` de `package.json`) | F0: obligatoria desde el principio            |
| pnpm        | Instala los paquetes con su versión exacta y espera 7 días antes de aceptar una versión nueva | 12.23.0 exacta (`packageManager` de `package.json`)    | F0: obligatoria desde el principio            |
| Git         | Guarda la historia de cada cambio y las ramas de trabajo                                      | cualquiera                                             | F0: obligatoria desde el principio            |
| Docker      | Corre PostgreSQL de verdad en las pruebas y empaqueta el servidor                             | cualquiera                                             | F0: obligatoria desde el principio            |
| Claude Code | Usa el set de desarrollo: las skills, los subagentes y las reglas de `.claude/`               | cualquiera                                             | F0: recomendada desde el principio            |
| GitHub CLI  | Abre y revisa solicitudes de revisión desde la terminal                                       | cualquiera                                             | F0: recomendada desde el principio            |
| Maestro     | Prueba flujos completos de la app en un teléfono o un emulador                                | cualquiera                                             | F4: recomendada desde `aplicaciones/movil/`   |
| Java        | Compila la app para Android en su computadora                                                 | el JDK 17                                              | F4: recomendada desde `aplicaciones/movil/`   |
| Android     | Abre la app en un emulador o en un teléfono conectado (Android Studio, con `adb`)             | cualquiera                                             | F4: recomendada desde `aplicaciones/movil/`   |
| Playwright  | Prueba la caja y los flujos completos de la web en un navegador de verdad                     | la que fije la web en el catálogo de pnpm              | F5: recomendada desde `aplicaciones/talento/` |

Cómo instalar cada una está en `equipo.json` y lo repite `pnpm preparar` cuando
falta. Revisar su computadora en cualquier momento:

```bash
pnpm preparar
```

**Un solo Node: el 26, el que su computadora usa siempre.** Los ganchos de
Claude Code corren `pnpm verificar` con ese Node, no con el que diga la carpeta:
si el que usa siempre es el 24, cada sesión que toque el monorepo termina
frenada. Con el instalador de nodejs.org ya queda así; con fnm,
`fnm default 26`; con nvm, `nvm alias default 26`. `sistema/` también corre
con Node 26, aunque GitHub lo revisa con Node 24 (`sistema/.nvmrc`). Tener
Node 24 es opcional: solo sirve para repetir en `sistema/` lo mismo que corre
GitHub. Corepack se instala con Node 26 aunque ya esté en Node 24: el que
trae Node 24 vive en la carpeta de Node 24. (4-dic-2026.)

**Docker que no es Docker Desktop: Colima y parecidos.** Las pruebas del
servidor levantan PostgreSQL con Testcontainers, que busca Docker en
`/var/run/docker.sock`. Colima lo deja en otro lugar, y entonces esas pruebas
fallan con «Could not find a working container runtime strategy». Se arregla
una vez por computadora, con dos datos:

- Dónde está Docker, en el archivo `~/.testcontainers.properties`:
  `docker.host=unix://` y el camino completo del socket, el que muestra
  `docker context ls`.
- Dónde está ese socket dentro de Colima, en el perfil de su terminal:
  `export TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock`. Sin
  este, el contenedor que limpia al terminar no arranca y fallan igual.

Turbo borra las variables que no conoce antes de correr una tarea. Por eso
`turbo.json` deja pasar las `TESTCONTAINERS_*` a las pruebas del servidor, como
deja pasar `JAVA_HOME` a la compilación de la app. Las imágenes las baja
Testcontainers la primera vez: unos 900 MB. Con un Colima de 4 núcleos y 6 GB,
las pruebas del servidor tardan cerca de 7 minutos. (29-dic-2026.)

## Lo que no se instala a mano

TypeScript, Biome, Turborepo, Vitest y el resto de los paquetes los baja
`pnpm install`, con la versión exacta del catálogo de `pnpm-workspace.yaml`. No
se instalan globales. Qué es cada uno y en qué fase entra lo muestra «Consultar
stack» (`arquitectura/consultas/stack.html`).

## Las versiones nuevas

Cada lunes, Dependabot, de GitHub, abre solicitudes de revisión con las
versiones nuevas de los paquetes y de las acciones de los flujos
(`.github/dependabot.yml`). Espera los mismos 7 días que pnpm. Las versiones
menores y los parches de cada carpeta llegan juntos. Una versión mayor llega
sola, porque puede romper algo. Como toda solicitud, pasa por las pruebas y la
une un administrador. `herramientas/actualizaciones.test.ts` revisa que cubra
cada carpeta con paquetes y que espere lo mismo que pnpm y npm.

Dependabot ofrece solo la versión más nueva. Lo que no se va a usar se anota
en `ignore`, con su motivo, para que lleguen los arreglos de la línea elegida.
En el monorepo llegan las mayores, salvo las que `ignore` nombra: los tipos de
Node, que suben junto con Node; el PostgreSQL de PGlite; y otra línea de Expo,
con su React Native y su React. En `sistema/`, que se va a reemplazar, solo
llegan arreglos. (4-dic-2026. Cambio del 23-dic-2026: antes nombraba solo los
tipos de Node.)

**Lo de la app llega junto, y de la línea en uso.** Cada versión de Expo pide
una versión de React Native y de cada paquete suyo. Por eso los paquetes de
la app (Expo, React Native, React y sus pruebas) llegan en una sola solicitud,
la del grupo `expo-y-react`.

- **Llegan solos los arreglos de la línea en uso.** La línea son tres números
  que se eligen juntos: la versión mayor de Expo, la menor de React Native y
  la menor de React.
- **Pasar a otra línea se hace a mano,** entera y en su propia solicitud («La
  app arranca», decisión 13).
- **Si la solicitud del grupo sale en rojo,** mire primero
  `herramientas/catalogo-de-expo.test.ts`, que compara el catálogo con lo que
  pide el Expo instalado. Su mensaje dice qué paquete no coincide: se espera a
  la semana siguiente o se ajusta a mano.
- **Un paquete de otros que Expo fija.** Expo pide algunos paquetes que no son
  suyos en una versión exacta, o con `~` (`react-native-screens`). Dependabot
  ofrece la más nueva de cada uno, sin saber qué pide Expo.
  - Si Expo lo pide exacto, la prueba exige frenarlo entero en `ignore`.
  - Si lo pide con `~` y la solicitud del grupo sale en rojo por él, frénele
    la menor y la mayor en `ignore`, con su motivo.
  - Desde entonces se mueve a mano, cuando Expo pida otra versión: la prueba
    del catálogo dice cuál.
- **Jest va con `jest-expo`,** que acepta solo ciertas versiones mayores de
  Jest. Hoy no se frena. Si llega una mayor que no acepta, la solicitud del
  grupo sale en rojo en las pruebas de la app: se frena en `ignore`, con su
  motivo.
- **Los arreglos de React llegan en esa misma solicitud,** también para la
  web. Si sale en rojo por Expo, esperan con ella.
- **Un paquete nuevo de la app** es el que lleva su nombre (Expo, React
  Native, React) o el que Expo nombra en su lista
  (`bundledNativeModules.json`). Entra solo al grupo si un patrón alcanza su
  nombre (`expo-*`, `react-native-*`). Si no, su patrón se suma a los dos
  grupos: a `patterns` de `expo-y-react` y a `exclude-patterns` de
  `menores-y-parches`. La prueba lo exige.
- **Una clave nueva** en el archivo, en una entrada, en su horario, en su
  espera, en un grupo o en `ignore` hace fallar las pruebas hasta que
  `herramientas/actualizaciones.ts` aprende a leerla. Una clave nueva cambia
  lo que hace Dependabot (`allow`, `open-pull-requests-limit`), y alguien
  decide qué se revisa de ella.
- **El archivo se escribe con espacios comunes.** Un espacio duro, que entra
  al pegar desde una página, hace fallar las pruebas: para Dependabot sería
  parte del nombre. El lector tampoco acepta tabuladores.

(23-dic-2026.)

**`sistema/` es de npm, y Dependabot no lo comprueba.** `sistema/` y la
carpeta de Wrangler (`sistema/herramientas/repartidor/wrangler/`) usan npm,
cada una con su `package-lock.json`. No son parte del monorepo de pnpm. Pero
si una carpeta no tiene `pnpm-lock.yaml`, Dependabot lo busca en las de arriba.
Encuentra el de la raíz y, con él, `pnpm-workspace.yaml`, y cree que los
paquetes del catálogo son dependencias de esa carpeta. Entonces su trabajo
termina en rojo. A lo que está en los dos lados (`postgres`, `@types/node`) le
sube la versión en `package.json` sin tocar su `package-lock.json`, o deja de
ofrecerle arreglos (pglite). Por eso su entrada deja fuera esos dos archivos
con `exclude-paths`: `"**/pnpm-lock.yaml"` y `"**/pnpm-workspace.yaml"`.

- **Una carpeta nueva de npm** dentro del repositorio va en una entrada con
  esos dos patrones. La prueba dice cuáles faltan.
- **La entrada de la raíz no los lleva:** ahí esos archivos son el monorepo. La
  prueba frena si una entrada deja fuera el `package.json` o el candado de una
  carpeta suya, o si lleva un patrón que no hace falta.
- **Un patrón se escribe `"**/nombre"`,** entre comillas. Es la única forma que
  las pruebas saben leer. Deja fuera ese archivo en cualquier carpeta. Vale
  igual si Dependabot lo nombra visto desde la carpeta (`../pnpm-lock.yaml`) o
  desde la raíz (`pnpm-lock.yaml`).
- **Dentro de `sistema/` no va otro `package.json`** en `aplicaciones/`,
  `paquetes/` ni `modulos/`. Mientras busca, Dependabot sigue leyendo los
  grupos de `pnpm-workspace.yaml`, y lo creería un paquete del monorepo. La
  prueba lo frena.
- **Si ese trabajo vuelve a salir en rojo** con «Updating workspaces from
  inside a workspace subdirectory is not supported», lo más probable es que
  Dependabot haya cambiado cómo compara los patrones. La otra salida es
  decirle que la carpeta usa npm, en el `package.json` de cada una:
  `"packageManager": "npm@…"`. Con eso no busca nada de pnpm, y pasa a usar el
  npm de esa versión.
- **La clave sobra** el día que Dependabot compruebe si la carpeta es parte
  del monorepo (dependabot-core #16712).

(23-dic-2026.)

## Los archivos de esta carpeta

| Archivo                    | Qué hace                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `equipo.json`              | La lista de lo que debe tener la computadora, con la capa de cada herramienta. Una herramienta nueva o un cambio de versión se escribe aquí                                                                                                                                                                                                                                                                                                                                                             |
| `preparar.mjs`             | Corre cada programa, compara su versión y frena si falta algo obligatorio. En JavaScript simple, para poder avisar aunque el Node sea viejo                                                                                                                                                                                                                                                                                                                                                             |
| `requisitos.ts`            | La lógica pura de la revisión: leer versiones, compararlas y decidir qué frena                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `requisitos.test.ts`       | Sus pruebas, con Vitest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `requerimientos.mjs`       | El informe por ola de `pnpm verificar`: qué requerimientos de `arquitectura/requerimientos/` tienen una prueba que corrió y pasó, o su constancia si ninguna prueba automática los comprueba. Corre dos veces: con `--antes` vacía el `.resultados/` de la raíz y el de cada paquete, y al final lee lo que dejaron ahí Vitest, Playwright y jest-expo, o la memoria de Turbo, y los flujos de la app si GitHub los corrió (`RESULTADOS_DE_FLUJOS`). Frena solo por lo que dice el LEEME de esa carpeta |
| `requerimientos.ts`        | Su lógica pura: leer los requerimientos, sus olas, sus constancias y los resultados de las pruebas, y decidir qué frena                                                                                                                                                                                                                                                                                                                                                                                 |
| `requerimientos.test.ts`   | Sus pruebas: códigos mal escritos, que no existen, sin ola, y olas cerradas sin prueba                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `pruebas-corridas.ts`      | Un informe de Vitest que deja en el `.resultados/` de su carpeta el nombre de cada prueba y cómo terminó, donde la memoria de Turbo lo guarda. Lo registra `vitest.config.mjs` de cada paquete                                                                                                                                                                                                                                                                                                          |
| `reporter-jest.ts`         | Lo mismo que `pruebas-corridas.ts`, para jest-expo: las pruebas de la app dejan `<carpeta>.json` en su `.resultados/`. Lo registra la configuración de Jest de la app                                                                                                                                                                                                                                                                                                                                   |
| `flujos-corridos.ts`       | Convierte el informe JUnit de Maestro en `<carpeta>-flujos.json`, con la misma forma. Lo usa `flujos-en-el-aparato.mjs`, que corre las tres corridas en GitHub; `flujos-corridos.mjs` lo llama a mano                                                                                                                                                                                                                                                                                                   |
| `correr-flujos.ts`         | Decide si el trabajo «App en Android» de GitHub corre los flujos: solo si cambió la huella de Turbo de la tarea «flujos»; si main ya guardó sus resultados, usa esos                                                                                                                                                                                                                                                                                                                                    |
| `correr-flujos.mjs`        | Lo llama el trabajo «App en Android»: escribe para GitHub si los flujos corren, si se usan los de main, si están en pausa o si no hay app, y la pausa que vio                                                                                                                                                                                                                                                                                                                                           |
| `corridas-de-flujos.json`  | Las tres corridas de los flujos de la app, como dato: el Perú en Lima, Chile, y el Perú con el aparato en otra zona. Chile vive solo aquí y en las pruebas                                                                                                                                                                                                                                                                                                                                              |
| `flujos-en-el-aparato.mjs` | Corre las tres corridas en el emulador de Android o en el simulador del iPhone (`android` o `ios`) y deja el `-flujos.json` de la app. Sus órdenes salen de `flujos-en-el-aparato.ts`. En el iPhone le pone la zona solo al simulador; con más de uno abierto, `SIMULADOR` dice cuál                                                                                                                                                                                                                    |
| `flujos-en-pausa.json`     | La pausa de los flujos, con su fecha y su motivo. La pone un administrador cuando el emulador falla seguido; se lee de `main`. `flujos-en-pausa.ts` la lee                                                                                                                                                                                                                                                                                                                                              |
| `memoria-de-pruebas.ts`    | La guardia de la memoria de Turbo: qué rutas nombra un archivo y si `turbo.json` las cubre. Su prueba frena cuando un paquete lee algo fuera de su carpeta que no está en `globalDependencies`, y cuando la hoja de una tarea no queda guardada                                                                                                                                                                                                                                                         |
| `reparto.ts`               | Cómo se reparte `pnpm verificar` entre las máquinas de GitHub: las partes, lo que corre cada una y cómo se juntan sus resultados. Su prueba (`reparto.test.ts`) frena si una tarea se queda sin máquina                                                                                                                                                                                                                                                                                                 |
| `reparto.mjs`              | Las órdenes del flujo: la lista de partes, correr una y juntar lo de todas                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `e2e-en-trozos.mjs`        | Corre la punta a punta de un paquete en varios trozos a la vez en la misma máquina, cada uno con su servidor y su base, y junta sus resultados. La usa Talento. Su lógica está en `e2e-en-trozos.ts`                                                                                                                                                                                                                                                                                                    |
| `solo-documentos.mjs`      | El camino corto de una solicitud de solo documentos: decide si lo es, y reemplaza las tareas de Turbo en `pnpm verificar:documentos`. Su lógica pura está en `solo-documentos.ts` y sus pruebas, en `solo-documentos.test.ts`                                                                                                                                                                                                                                                                           |
| `fronteras/`               | La frontera de la web del sistema que no es de importaciones: `pedir-en-la-web.grit`, un complemento de Biome que en `aplicaciones/web/src` frena todo pedido al servidor que no pasa por `pedir` (RNF-SEG-01)                                                                                                                                                                                                                                                                                          |
| `pedir-en-la-web.test.ts`  | Su prueba: qué frena y qué deja pasar                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `valores-fijos/`           | La guardia de valores fijos (VF-01 a VF-08): un complemento de Biome por regla, que corre en `pnpm verificar` y al editar. Las reglas están en `arquitectura/bases/03-nada-fijo-en-el-codigo.md`                                                                                                                                                                                                                                                                                                        |
| `valores-fijos.test.ts`    | Sus pruebas: qué atrapa y qué deja pasar                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `actualizaciones.ts`       | La lógica pura de las pruebas de las versiones nuevas: lee el catálogo de `pnpm-workspace.yaml` y `.github/dependabot.yml`, y dice en qué grupo cabe cada paquete, qué le falta a `ignore`, qué le falta dejar fuera a una carpeta de npm (`exclude-paths`) y si el catálogo es lo que pide Expo. Falla ante lo que no sabe leer                                                                                                                                                                        |
| `actualizaciones.test.ts`  | Sus pruebas y las del archivo de Dependabot. `catalogo-de-expo.test.ts` compara el catálogo con el Expo instalado, y `linea-de-expo.test.ts` exige una sola línea de Expo                                                                                                                                                                                                                                                                                                                               |

## Cuando nace una capa

Las fases F0 a F6 son capas del stack, no el calendario: cada ola del primer
alcance las atraviesa todas (`arquitectura/bases/07-primer-alcance.md`). Por
eso nadie cambia una fase a mano. Cada herramienta de `equipo.json` dice su
`capa`, y la que dice `carpeta` se exige desde que esa carpeta existe en el
repositorio. Las demás se exigen desde el principio. (Cambio del 3-dic-2026:
antes, `equipo.json` llevaba la fase actual y se cambiaba al empezar cada una.)

Lo de la app (Maestro, Java y Android) espera a `aplicaciones/movil/`, y aun
entonces solo se recomienda: quien trabaja en la web o en Talento no instala
nada de la app y ve un aviso, no un freno. No hace falta: GitHub compila la
app y corre sus flujos en un emulador en cada solicitud que cambia la app o lo
que usa (el trabajo «App en Android»). Quien trabaja en la app sí los
instala, para abrirla y correr sus flujos en su computadora. (Cambio del
12-dic-2026, «La app arranca»: antes, Maestro era obligatorio desde que
naciera la app, y habría frenado «pnpm install» en todas las computadoras.)

Playwright también espera su carpeta, `aplicaciones/talento/`, pero solo se
recomienda. No se instala aparte: la baja `pnpm install`, y esta revisión
corre antes de `pnpm install`. Si frenara, nadie podría instalarla. La exigen
las pruebas de punta a punta de Coddvisor Talento, que corren en
`pnpm verificar` y fallan sin ella ni sin su navegador
(`pnpm --dir aplicaciones/talento exec playwright install chromium`).
(4-dic-2026; carpeta cambiada el 6-dic-2026, cuando nació la web de Talento.)

## En una sesión en la nube

Lo que se aprendió el 15-dic-2026 trabajando en contenedores de la nube. Las
versiones de ese contenedor cambian: si algo de aquí ya no calza, se corrige.

- La raíz pide Node 26 y `sistema/` pide Node 24. En la nube viene Node 22: hay
  que enlazar el que toca antes del `PATH`.
- Docker no arranca solo después de reiniciar el contenedor: se levanta a mano
  (`dockerd`) y se deja en segundo plano.
- Las pruebas del navegador pidieron el Chromium 1255 y la nube traía el 1243:
  se enlazó la carpeta 1255 a la 1243 dentro de `/opt/pw-browsers`, y
  `~/.cache/ms-playwright` a `/opt/pw-browsers`.
- Las pruebas de `aplicaciones/servidor/pruebas/motor/` fallan si la red
  bloquea `pkg-containers.githubusercontent.com`, de donde se bajan las imágenes
  de Supabase. En GitHub pasan. Para correrlas, permita ese dominio en la red
  del entorno; si la conexión pasa por un intermediario con certificado propio,
  apunte `CODDVISOR_MOTOR_CERTIFICADOS` a ese certificado.
- Corra un solo `pnpm verificar` a la vez: dos escriben en los mismos
  `.resultados/` y se frenan.
- El gancho de fin de turno corta `pnpm verificar` a los 5 minutos. Para saber
  si el cambio está bien, mande la verificación completa en segundo plano.
