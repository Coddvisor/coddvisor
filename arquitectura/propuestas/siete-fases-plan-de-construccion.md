# Las siete fases: plan de construcción

> **Para quien lo ejecute:** se sigue tarea por tarea, con las casillas
> (`- [ ]`). Pruebas primero en cada tarea con código.

**Objetivo:** que en el monorepo nuevo una función se construya en siete fases
con su skill cada una, y que ni una sesión de Claude ni una solicitud puedan
llegar al código sin un plan unido a `main`.

**Cómo:** una revisión de forma de `arquitectura/funciones/` en `pnpm
verificar`, siete skills que la usan, un gancho PreToolUse que cierra
`aplicaciones/`, `paquetes/` y `modulos/` a la sesión sin plan, y un flujo de
GitHub que frena la solicitud sin plan. Todo con la forma de lo que ya existe:
reglas en código puro y corredores aparte.

**Herramientas:** Node 26 (corre TypeScript sin compilar), Vitest, Biome,
GitHub Actions, ganchos de Claude Code.

**Diseño:** `arquitectura/propuestas/siete-fases-antes-del-codigo.md`.

## Lo que vale para todas las tareas

- Español en documentos, mensajes y nombres de negocio; inglés para lo técnico
  del código, como el resto del repositorio. Trato de usted. Sin «·».
- Iniciales del equipo: DR, DN, FE y FA.
- Carpetas cerradas: `aplicaciones/`, `paquetes/` y `modulos/`. Fuera del
  candado: `herramientas/`, `.claude/`, `sistema/` y lo demás.
- Las tres salidas y la de la transición se escriben así en la descripción de
  la solicitud: `Sin plan: arreglo. <motivo>`, `Sin plan: dependencias.
  <motivo>`, `Sin plan: ordenar. <motivo>`, `Sin plan: empezado antes del
  candado`. Un plan: `Plan: arquitectura/funciones/<carpeta>`.
- Encendido: el día que se une la solicitud 2. Transición: 14 días.
- Las acciones de GitHub van fijadas por su huella, copiadas de
  `cimientos.yml`.
- `pnpm verificar` en la raíz y `npm run verificar` en `sistema/` pasan al final
  de cada solicitud, leyendo el código de salida real.

## Lo que más puede fallar sin que una prueba lo vea

1. **La descripción de la solicitud es texto de cualquiera.** El flujo la lee
   del archivo del evento, nunca con `${{ github.event.pull_request.body }}`
   dentro de una orden: eso permitiría correr órdenes desde la descripción.
   Prueba en la tarea 5: el flujo no interpola el cuerpo.
2. **Un archivo nuevo en una carpeta que todavía no existe** (Write de
   `modulos/caja/nuevo.ts` sin `modulos/caja/`): el gancho igual tiene que
   encontrar la copia y negar. Prueba en la tarea 4.
3. **Una ruta relativa o con `..`** (`paquetes/../modulos/x.ts`): se normaliza
   antes de decidir. Prueba en la tarea 4.
4. **La descripción editada después de abrir la solicitud:** el flujo corre
   también con `edited`. Prueba en la tarea 5: el flujo escucha ese tipo.
5. **Una tarea marcada que además cambia su texto** (`- [ ] T2 Cobrar` pasa a
   `- [x] T2 Cobrar todo (hecha por FA, 2026-12-09)`): no es solo marcar, se
   frena. Prueba en la tarea 5.

---

## Solicitud 1: las siete fases

### Tarea 1: la forma de una función

**Archivos:**
- Crear: `herramientas/funciones.ts` (reglas puras), `herramientas/funciones.mjs`
  (lee la carpeta y responde), `herramientas/funciones.test.ts`
- Crear: `arquitectura/funciones/LEEME.md`, `arquitectura/funciones/equipo.json`
- Cambiar: `package.json` (script `verificar` y un script `funciones`)

**Interfaces:**
- Usa de `herramientas/requerimientos.ts`: `Archivo`, `leerRequerimientos`.
- Produce:
  - `interface Integrante { readonly iniciales: string; readonly estado: "activo" | "inactivo" }`
  - `leerEquipo(texto: string): Integrante[]`: lanza un error si el JSON no es
    `{ "integrantes": [...] }`, si unas iniciales no son 2 o 3 mayúsculas, si se
    repiten o si un estado es otro.
  - `codigosDeLasBases(archivos: readonly Archivo[]): Set<string>`: los códigos
    que una base define: al empezar una línea en negrita (`**BD-01.**`,
    `**PU-01.**`) o en la primera celda de una tabla (`| VF-01 |`). Forma:
    2 a 3 mayúsculas, guion y 2 cifras. RF y RNF no son de las bases.
  - `interface Carpeta { readonly nombre: string; readonly archivos: readonly Archivo[] }`
  - `revisarFunciones(carpetas: readonly Carpeta[], equipo: readonly Integrante[], codigos: ReadonlySet<string>, hoy: string): string[]`:
    las faltas, cada una con la carpeta y el archivo.

- [ ] **Paso 1: escribir las pruebas que fallan**, en
  `describe("la forma de una función (arquitectura/funciones)")`:
  - una carpeta `2026-12-09-cobro-parcial` con una especificación completa
    (Autor: FA, Fecha: 2026-12-09, Cumple: RF-VEN-03, BD-01) no da faltas;
  - el nombre `cobro-parcial`, `2026-13-01-x` o `2026-12-09-Cobro` da falta;
  - una fecha en el nombre o en la cabecera posterior a `hoy` da falta;
  - un archivo que no es `especificacion.md`, `plan.md` ni `tareas.md` da falta;
  - sin `especificacion.md` da falta;
  - `Autor: XY` (no está en el equipo) da falta; `Autor:` de un integrante
    `inactivo` no da falta;
  - `Cumple:` vacío, o con `RF-ZZZ-99`, da falta;
  - `plan.md` con «[NECESITA ACLARACIÓN» en la especificación da falta;
  - `tareas.md` sin `plan.md` da falta;
  - tareas `T1`, `T3` (salta un número) da falta; una tarea sin `Cumple:` o sin
    `Hecho cuando:` da falta;
  - `- [x] T1 … (hecha por FA, 2026-12-10)` no da falta; `- [x] T1 …` sin «hecha
    por», o con iniciales fuera del equipo, da falta;
  - `codigosDeLasBases` encuentra `BD-01` en `**BD-01. Toda tabla…**`, `VF-01`
    en `| VF-01  | Una decisión…`, y no toma `BD-01` mencionado en medio de una
    frase;
  - `leerEquipo` rechaza iniciales repetidas y `"fa"`.
- [ ] **Paso 2: correr** `pnpm vitest run herramientas/funciones.test.ts`.
  Esperado: falla porque `funciones.ts` no existe.
- [ ] **Paso 3: escribir `funciones.ts`** con las firmas de arriba. Cabecera:
  líneas propias `Autor: XX`, `Fecha: AAAA-MM-DD` y, en la especificación,
  `Cumple: CÓDIGO, CÓDIGO`. Tareas: ítems `- [ ] T<n> …` o `- [x] T<n> …`; el
  texto de la tarea sigue en líneas con sangría.
- [ ] **Paso 4: escribir `funciones.mjs`.** Lee `arquitectura/funciones/`
  (arriba solo valen `LEEME.md`, `equipo.json` y `candado.json`; ignora
  `.DS_Store`), los requerimientos con `leerRequerimientos`, las bases
  (`arquitectura/bases/*.md`) con `codigosDeLasBases`, y `hoy` como
  `requerimientos.mjs` (el día más adelantado, UTC+14). Imprime las faltas y
  sale con 1 si hay alguna; si no, una línea con cuántas funciones revisó.
- [ ] **Paso 5: escribir `LEEME.md`** con el formato de la carpeta (copiado del
  diseño, sección «La carpeta de una función») y las reglas de las preguntas
  (sección «Cómo pregunta cada skill»), que leen las siete skills. Y
  `equipo.json`: `{ "integrantes": [{ "iniciales": "DR", "estado": "activo" }, …] }`
  con DR, DN, FE y FA.
- [ ] **Paso 6: conectar.** En `package.json`, `"funciones": "node
  herramientas/funciones.mjs"`, y en `verificar`, `node herramientas/funciones.mjs`
  justo después de `tsc`.
- [ ] **Paso 7: correr** `pnpm vitest run herramientas/funciones.test.ts` y
  `pnpm funciones`. Esperado: pasan; «0 funciones».
- [ ] **Paso 8: commit** «Funciones: la forma de una carpeta y el equipo, en pnpm verificar».

### Tarea 2: las siete skills

**Archivos:** crear `.claude/skills/<nombre>/SKILL.md` para `constitucion`,
`especificar`, `aclarar`, `planear`, `tareas`, `implementar` y `validar`.

**Interfaces:** usan `arquitectura/funciones/LEEME.md`, `pnpm funciones`, el
subagente `arquitecto`, la skill `revision-adversaria` y la tabla de skills de
`CLAUDE.md`. `implementar` escribe `.funcion-en-curso.json` con la forma de la
tarea 4.

Cada `SKILL.md` lleva el formato de las del repositorio: `name`, una
`description` en español que diga cuándo se usa y termine con «Solo para el
monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/
mandan sus propias reglas.», y un cuerpo de 50 a 90 líneas que dice, en orden:
qué lee, qué pregunta (con AskUserQuestion, según el `LEEME.md`), qué escribe,
cómo termina y cuál es la fase siguiente. El contenido de cada una es la sección
«Qué hace cada skill» del diseño. Además:

- `especificar`: su descripción la carga cuando la persona pide construir,
  crear, elaborar o agregar algo al sistema («elabore el módulo de punto de
  venta»), y en modo cambio cuando un plan unido tiene que cambiar.
- `implementar`: si no hay plan unido, no escribe código y manda a
  `especificar`; la pregunta de tareas ofrece «Solo la siguiente (Tn)», «Las
  tres siguientes», «Todas las pendientes» y la libre; la de salida ofrece las
  tres y la de la transición mientras `candado.json` diga que sigue.
- `validar`: abre la solicitud con `gh pr create --body-file`, con la plantilla
  llena y su línea `Plan:` o `Sin plan:`.
- Ninguna dice que una sesión une o aprueba: eso lo hace un administrador.

- [ ] **Paso 1: escribir las siete.**
- [ ] **Paso 2: revisar** que cada `description` tenga el cierre del monorepo
  nuevo y que no haya «·»: `grep -L "Solo para el monorepo nuevo" .claude/skills/{constitucion,especificar,aclarar,planear,tareas,implementar,validar}/SKILL.md`
  no imprime nada.
- [ ] **Paso 3: commit** «Skills: las siete fases antes del código».

### Tarea 3: lo que cambia en las páginas

**Archivos:** cambiar `CLAUDE.md`, `.claude/LEEME.md`.

- [ ] **Paso 1: `CLAUDE.md`.** En «Antes de empezar en el monorepo nuevo», una
  viñeta: una función nueva pasa por las siete fases
  (`arquitectura/funciones/LEEME.md`) y el código espera a que su plan esté en
  `main`; las skills personales de planificación no las reemplazan. En la tabla
  de skills, las siete filas.
- [ ] **Paso 2: `.claude/LEEME.md`.** Las siete skills en la tabla de skills.
- [ ] **Paso 3: correr** `pnpm verificar` y `npm run verificar` en `sistema/`.
  Esperado: los dos terminan con 0.
- [ ] **Paso 4: commit, subir y abrir la solicitud 1** con la plantilla. Dice
  en una línea propia que cambia `.claude/` (skills), como pide
  `.claude/LEEME.md`.

## Solicitud 2: el candado

Sale de la rama de la solicitud 1 y se abre encadenada a ella.

### Tarea 4: el gancho «plan antes del código»

**Archivos:**
- Crear: `.claude/hooks/plan-reglas.ts`, `.claude/hooks/plan.mjs`
- Cambiar: `.claude/settings.json` (PreToolUse), `.gitignore`
- Pruebas: `herramientas/ganchos.test.ts` (bloques nuevos)

**Interfaces:**
- Produce, en `plan-reglas.ts`:
  - `CERRADAS = ["aplicaciones/", "paquetes/", "modulos/"] as const`
  - `MARCA = ".funcion-en-curso.json"`
  - `REVISORES`: los nombres de los subagentes con Write de la revisión
    adversaria: `revisor-concurrencia`, `revisor-de-base`,
    `revisor-estados-imposibles`, `revisor-privacidad`,
    `revisor-reglas-del-proyecto`.
  - `type Salida = "arreglo" | "dependencias" | "ordenar" | "empezado antes del candado"`
  - `type EnCurso = { readonly funcion: string; readonly tareas: readonly string[]; readonly autor: string } | { readonly salida: Salida; readonly motivo: string; readonly autor: string }`
  - `leerEnCurso(texto: string): EnCurso | null`: null si no se entiende.
  - `interface AmbientePlan { raizDe(dir: string): string | null; leer(ruta: string): string | null; enMain(raiz: string, ruta: string): boolean }`.
    `raizDe` recibe la carpeta existente más cercana al archivo; `enMain` es
    `git cat-file -e origin/main:<ruta>`.
  - `type DecisionPlan = { readonly decision: "seguir" } | { readonly decision: "negar"; readonly motivo: string }`
  - `decidirPlan(entrada: unknown, ambiente: AmbientePlan): DecisionPlan`

- [ ] **Paso 1: escribir las pruebas que fallan**, en `describe("plan antes del
  código: el gancho")`:
  - Write en `paquetes/nucleo/x.ts` sin marca: niega, y el motivo nombra
    `/especificar` y `/implementar`;
  - lo mismo con Edit, MultiEdit y NotebookEdit (`notebook_path`);
  - Write en `arquitectura/funciones/…`, `herramientas/x.ts`, `.claude/…` o
    `sistema/…` sin marca: sigue;
  - Read, Bash o Grep sobre `modulos/`: sigue (Bash lo frena GitHub);
  - con marca de función cuyos tres archivos están en `origin/main`: sigue;
    si falta `tareas.md` en `origin/main`: niega y el motivo nombra `git fetch`
    y a un administrador;
  - con marca de salida: sigue;
  - con una marca que no se entiende: niega;
  - ruta relativa (`modulos/x.ts` desde la copia) y con `..`
    (`herramientas/../modulos/x.ts`): niega;
  - archivo nuevo en una carpeta que no existe (`modulos/caja/nuevo.ts`): niega;
  - con `agent_type` de un revisor: sigue; con `agent_type: "Explore"`: niega;
  - en una copia sin `arquitectura/funciones/LEEME.md` (otro repositorio): sigue;
  - una entrada que no es un objeto: niega;
  - el ajuste: `PreToolUse` tiene una entrada con `plan.mjs`, matcher que toma
    Edit, Write, MultiEdit y NotebookEdit y no Read ni Bash, `onFailure:
    "block"` y un tiempo de 10 segundos o menos;
  - el corredor con «no es json» sale con 2.
- [ ] **Paso 2: correr** `pnpm vitest run herramientas/ganchos.test.ts`.
  Esperado: fallan los bloques nuevos.
- [ ] **Paso 3: escribir `plan-reglas.ts`** (código puro, como
  `verificar-reglas.ts`) y **`plan.mjs`** (como `pared.mjs`: niega con salida 2
  y el motivo por la salida de errores, con el prefijo «Plan antes del
  código:»; si algo falla adentro, niega).
- [ ] **Paso 4: registrar.** En `.claude/settings.json`, una segunda entrada de
  `PreToolUse`: matcher `^(Edit|Write|MultiEdit|NotebookEdit)$`, orden
  `node "$CLAUDE_PROJECT_DIR/.claude/hooks/plan.mjs" || exit 2`, `timeout: 10`,
  `onFailure: "block"`. En `.gitignore`, `.funcion-en-curso.json`.
- [ ] **Paso 5: correr** `pnpm vitest run herramientas/ganchos.test.ts`.
  Esperado: pasan.
- [ ] **Paso 6: commit** «Candado: el gancho que cierra el código sin un plan en main».

### Tarea 5: la revisión de GitHub «Plan antes del código»

**Archivos:**
- Crear: `herramientas/plan-en-la-solicitud.ts`, `herramientas/plan-en-la-solicitud.mjs`,
  `herramientas/plan-en-la-solicitud.test.ts`,
  `.github/workflows/plan-antes-del-codigo.yml`,
  `arquitectura/funciones/candado.json`
- Cambiar: `.github/workflows/rea-al-dia.yml` (lanzar también este flujo)

**Interfaces:**
- Usa: `CERRADAS` de `.claude/hooks/plan-reglas.ts`.
- Produce:
  - `interface Candado { readonly encendido: string; readonly transicionHasta: string }`,
    leído de `{ "encendido": "AAAA-MM-DD", "transicion_hasta": "AAAA-MM-DD" }`
    con `leerCandado(texto: string): Candado`.
  - `interface Solicitud { readonly autor: string; readonly cuerpo: string; readonly cambiados: readonly string[]; readonly hoy: string; readonly primerCommit: string | null }`
  - `interface Base { tieneArchivo(ruta: string): boolean; cambiosDe(ruta: string): { readonly quitadas: readonly string[]; readonly agregadas: readonly string[] } }`
  - `revisarSolicitud(s: Solicitud, base: Base, candado: Candado): { readonly pasa: boolean; readonly motivo: string }`

- [ ] **Paso 1: escribir las pruebas que fallan**, con la forma de cada caso
  del diseño (sección «En GitHub»):
  - sin archivos en las carpetas cerradas: pasa;
  - abierta por `dependabot[bot]`: pasa;
  - `Plan:` de una carpeta completa en la base, sin tocar su especificación ni
    su plan, y en `tareas.md` solo `- [ ] T2 Cobrar` → `- [x] T2 Cobrar (hecha
    por FA, 2026-12-09)`: pasa;
  - `Plan:` de una carpeta que no está en la base, o incompleta: frena;
  - `Plan:` y la solicitud cambia `plan.md`: frena;
  - la tarea marcada que además cambia su texto: frena;
  - dos líneas `Plan:`, las dos válidas: pasa;
  - `Sin plan: arreglo. El total no sumaba el descuento` con un
    `modulos/ventas/dominio/total.test.ts` cambiado: pasa; sin prueba: frena;
  - `Sin plan: dependencias. …` que solo cambia `package.json` y
    `pnpm-lock.yaml`: pasa; si cambia un `.ts`: frena;
  - `Sin plan: ordenar. …`: pasa;
  - `Sin plan: arreglo.` sin motivo: frena;
  - `Sin plan: empezado antes del candado` con primer commit anterior a
    `encendido` y `hoy` hasta `transicion_hasta`: pasa; con primer commit del
    mismo día del encendido o después, o pasada la transición: frena;
  - sin nada en la descripción y con código: frena, y el motivo dice qué
    escribir;
  - el flujo: escucha `pull_request` con `edited`, tiene `workflow_dispatch`,
    su trabajo se llama «Plan antes del código», sus permisos son `contents:
    read` y ninguna orden contiene `github.event.pull_request.body`.
- [ ] **Paso 2: correr** `pnpm vitest run herramientas/plan-en-la-solicitud.test.ts`.
  Esperado: falla.
- [ ] **Paso 3: escribir `plan-en-la-solicitud.ts`.**
- [ ] **Paso 4: escribir `plan-en-la-solicitud.mjs`.** Lee el evento de
  `GITHUB_EVENT_PATH`; si no es de una solicitud, dice que no aplica y sale
  con 0. Con el evento: cuerpo y autor de `pull_request`, base en
  `pull_request.base.sha`, cambiados con `git diff --name-only <base>...HEAD`,
  `tieneArchivo` con `git cat-file -e <base>:<ruta>`, `cambiosDe` con `git diff
  -U0 <base>...HEAD -- <ruta>`, primer commit con la fecha (`%cs`) del más
  antiguo de `<base>..HEAD`, `hoy` en UTC. Escribe el motivo y sale con 1 si
  frena.
- [ ] **Paso 5: escribir el flujo**, con checkout (`fetch-depth: 0`,
  `persist-credentials: false`) y setup-node (`.nvmrc`) fijados como en
  `cimientos.yml`, sin instalar dependencias, y `node
  herramientas/plan-en-la-solicitud.mjs`. Concurrencia por rama, cancelando la
  corrida anterior. En `rea-al-dia.yml`, `gh workflow run
  plan-antes-del-codigo.yml --ref …` junto a las otras dos.
- [ ] **Paso 6: `candado.json`** con `encendido` el día de la unión prevista
  (2026-12-08) y `transicion_hasta` 14 días después (2026-12-22). Si la unión
  pasa a otro día, se corrigen las dos fechas antes de unir.
- [ ] **Paso 7: correr** la prueba. Esperado: pasa.
- [ ] **Paso 8: commit** «Candado: la revisión de GitHub que frena el código sin su plan».

### Tarea 6: la plantilla, 06 y las guías

**Archivos:** cambiar `.github/pull_request_template.md`,
`arquitectura/bases/06-antes-de-unir.md`, `arquitectura/funciones/LEEME.md`,
`.claude/LEEME.md`, `CLAUDE.md`, la propuesta.

- [ ] **Paso 1:** en 06 y en la plantilla, «Lo que revisa la máquina», la misma
  casilla: `La revisión «Plan antes del código» pasa: si la solicitud cambia
  código de aplicaciones/, paquetes/ o modulos/, nombra su plan (Plan: …) o su
  salida (Sin plan: …).` En la plantilla, una sección `## Plan` antes de «Qué
  cambia», con un comentario que explica las dos formas.
- [ ] **Paso 2:** el candado, las salidas, la transición y cómo se cuentan las
  salidas en `arquitectura/funciones/LEEME.md`; el gancho en la tabla de
  `.claude/LEEME.md`; en `CLAUDE.md`, que el candado ya rige.
- [ ] **Paso 3: correr** `pnpm verificar` y `npm run verificar` en `sistema/`.
  Esperado: los dos con 0 (la prueba de la plantilla compara 06 y la
  plantilla).
- [ ] **Paso 4: commit, subir y abrir la solicitud 2**, encadenada a la 1. Dice
  que cambia `.claude/` (un gancho y su ajuste) y, en «Qué decide quien
  aprueba», los dos pasos del administrador: unirla después de la 1 y marcar
  «Plan antes del código» como obligatoria en la protección de `main`.

## Después de unir (lo hace un administrador)

1. Unir la solicitud 1 y después la 2.
2. En la protección de `main`, agregar «Plan antes del código» a las revisiones
   obligatorias.
3. En cada computadora, traer `main` a la copia principal (`git pull`): el
   gancho rige en una sesión cuando su copia principal lo tiene.
