# Anexo 01: skills, subagentes, ganchos y plugins de terceros

Notas de trabajo de la investigación del 1-dic-2026. Las escribió un subagente
de investigación y se guardan sin editar, salvo este encabezado y las rutas de
archivos temporales, que se quitaron. La síntesis y las decisiones están en
[`../skills-y-agentes-2026-12-01.md`](../skills-y-agentes-2026-12-01.md).

Marcas de evidencia: **[L]** o «leído», se abrió la fuente; **[E]** o «extracto»,
solo el resumen de un buscador; **[P]** o «probado», se ejecutó (se repite con
`bench/base/negocio-activo.mjs`); «juicio», conclusión propia. Son datos de
trabajo: se verifican antes de usarlos para decidir.

---

## Informe: skills, subagentes, ganchos y plugins para el stack (1-dic-2026)

**Cómo lo verifiqué.** Cloné en el scratchpad, con historia de un solo commit, los repositorios de cada proveedor y leí sus SKILL.md, hooks.json, .mcp.json y licencias. No toqué el repositorio. La API de GitHub estaba bloqueada, así que cada fecha es la del último commit de la rama principal: es la fecha del repositorio entero, no la de cada skill. snyk.io, arxiv.org y catonetworks.com tampoco abrieron; para leer esos informes hay que permitir esos dominios en la red de la sesión. Marcas: **[L]** leído (abrí el archivo o la página); **[E]** extracto (solo vi el resumen del buscador).

### (a) Candidatos

| Candidato (URL) | Dueño, último cambio, licencia | Qué contiene y para qué sirve aquí | Calidad y riesgos | Instalación | Veredicto |
|---|---|---|---|---|---|
| **feature-dev, pr-review-toolkit, code-review, code-simplifier** (github.com/anthropics/claude-plugins-official) | Anthropic, 30-nov-2026, Apache-2.0 [L] | Agentes (code-explorer, code-architect, silent-failure-hunter, type-design-analyzer, pr-test-analyzer) y comandos. No traen ganchos ni scripts. Sirven para diseñar funciones y revisar cada cambio antes de unir. | Alta: son solo instrucciones. Riesgo bajo, pero se actualizan solos por defecto. | `/plugin install feature-dev@claude-plugins-official` [L] | **Usar** |
| **skill-creator** (mismo repo) | Anthropic [L] | Scripts en Python (run_eval, improve_description), 3 agentes que califican y un visor HTML. Sirve para escribir y medir las skills propias del proyecto. | Alta. Los scripts corren en la máquina local. | `/plugin install skill-creator@claude-plugins-official` [L] | **Usar** |
| **claude-md-management, claude-code-setup, hookify** (mismo repo) | Anthropic [L] | Auditan CLAUDE.md y recomiendan automatizaciones. hookify crea ganchos en Python. | Media-alta. hookify agrega ganchos en varios eventos que se suman a `pared.mjs`. | igual [L] | Usar los dos primeros. hookify, **referencia** |
| **claude-security, security-guidance** (mismo repo) | Anthropic [L] | Agentes que escanean el código y arman un modelo de amenazas. security-guidance tiene ganchos SessionStart, UserPromptSubmit y PostToolUse, instala el Agent SDK en un venv y manda los diffs a api.anthropic.com. | Alta, pero tiene costo y el código sale de la máquina. | igual [L] | claude-security cuando se pida. security-guidance, probarlo solo en ámbito local |
| **frontend-design** (mismo repo y anthropics/skills) | Anthropic, Apache-2.0 [L] | Una skill que empuja una «identidad visual distinta». | Choca con un sistema de diseño ya definido (04-experiencia). | igual | **Referencia** |
| **typescript-lsp** (mismo repo) | Anthropic [L] | Usa typescript-language-server. | No confirmé que funcione con TS 7 nativo. | igual | Probar |
| **anthropics/skills** | Anthropic, 16-nov-2026, Apache-2.0 por skill [L] | mcp-builder, webapp-testing, doc-coauthoring, claude-api. Marketplace `anthropic-agent-skills`. | Alta. Sirve de modelo de estilo. | `/plugin marketplace add anthropics/skills` [L] | **Referencia** |
| **anthropics/knowledge-work-plugins** (engineering, design) | Anthropic, 1-dic-2026, Apache-2.0 [L] | architecture, system-design, testing-strategy, design-system, accessibility-review, ux-copy. | Media: genéricas. | ya están en esta sesión | **Referencia** |
| **supabase/agent-skills** | Supabase, 2-oct-2026, MIT [L] | `supabase` (155 líneas) y `supabase-postgres-best-practices` (unas 30 reglas: RLS, índices, bloqueos, paginación). El plugin oficial (supabase-community/supabase-plugin, 16-oct-2026; MIT según plugin.json, sin archivo LICENSE) suma el MCP remoto mcp.supabase.com. | Alta. Riesgo: la skill `supabase` manda leer el changelog en la web, cambiar el esquema con `execute_sql` y luego `db pull`. Eso choca con «las migraciones solo agregan»; `pared.mjs` ya niega `execute_sql`. | `npx skills add supabase/agent-skills --skill supabase-postgres-best-practices` [L] | **Usar** best-practices. `supabase`, solo con una regla del proyecto que la acote. Plugin con MCP: no, ya hay conector |
| **expo/skills** | Expo, 1-dic-2026, MIT [L] | 24 skills: expo-router, data-fetching, design-system, upgrade, eas-*. Trae evals propias y el MCP remoto mcp.expo.dev. | Alta: versionadas y evaluadas. | `/plugin install expo@claude-plugins-official` (commit fijado) [L] | **Usar** |
| **callstackincubator/agent-skills** | Callstack, 8-oct-2026, MIT [L] | react-native-best-practices, react-navigation, upgrading-react-native, react-native-testing. Tres plugins. | Alta. | `/plugin marketplace add callstackincubator/agent-skills`, luego `building-react-native-apps` y `testing-react-native-apps` de `@callstack-agent-skills` [L] | **Usar** |
| **vercel-labs/agent-skills** | Vercel, 20-nov-2026, MIT [L] | react-best-practices (72 reglas, muchas para Next.js), composition-patterns, web-design-guidelines (descarga la guía de GitHub en un commit fijo), react-native-skills. | Media-alta. | `npx skills add vercel-labs/agent-skills --skill composition-patterns -a claude-code` [L] | **Usar** composition-patterns y web-design-guidelines. El resto, referencia |
| **shadcn** (github.com/shadcn-ui/ui, carpeta skills/shadcn) | shadcn, 30-nov-2026, MIT [L] | 296 líneas, reglas (forms, styling, composition), evals y guía de su MCP (`shadcn mcp`). Al cargar corre `` !`npx shadcn@latest info --json` `` y deja correr `npx shadcn@latest *` sin pedir permiso. | Alta. Riesgo: usa `@latest`, sin versión fija. | `npx skills add shadcn/ui` [E] | **Usar**, fijando la versión del CLI |
| **better-auth/skills** | Better Auth, 1-sep-2026, **sin archivo de licencia** [L] | best-practices, create-auth, organization, twoFactor, security. | Media: sin licencia y tres meses sin cambios. | `npx skills add better-auth/skills` [E] | Usar best-practices y organization **después de confirmar la licencia** |
| **honojs/skills** | Hono, 16-oct-2026, MIT [L] | `hono` (643 líneas, más de las 500 recomendadas) y hono-jsx. Busca la documentación en hono.dev. | Media-alta. | `/plugin marketplace add honojs/skills`, luego `/plugin install hono@hono` [L] | **Usar** |
| **TanStack Router y Table** (las skills vienen dentro del paquete npm, vía github.com/TanStack/intent) | TanStack, 30-nov y 23-nov-2026, MIT [L] | router-core (data-loading, search-params, auth-and-guards) y react-table v9. No encontré skills de TanStack Query. | Alta: la skill tiene la misma versión que el paquete. Riesgo: Intent v0.5.6 es alfa y su modelo de confianza dice que el contenido puede cambiar al actualizar dependencias, sin aviso. | `pnpm add -D @tanstack/intent` y luego `npx @tanstack/intent@latest install`, con lista permitida en `package.json#intent.skills` [L] | **Usar** |
| **powersync-ja/agent-skills** | PowerSync, 30-nov-2026, MIT [L] | Skill `powersync` con referencias (Supabase, sync-config, depuración) y scripts. | Alta. | `/plugin marketplace add powersync-ja/agent-skills`, luego `powersync-skills@powersync` [L] | **Usar** |
| **Sentry** (getsentry/plugin-claude, getsentry/sentry-for-ai, getsentry/skills) | Sentry: 22-oct-2026 MIT; 1-dic-2026 MIT; 14-nov-2026 Apache-2.0 [L] | 8 skills y el MCP mcp.sentry.dev. Skills de SDK para React, Node y React Native (ahora en `skills-legacy`). getsentry/skills trae **skill-scanner**. | Alta. | `/plugin install sentry@claude-plugins-official` [L] | **Usar** cuando se configure Sentry. skill-scanner, usar ya |
| **turborepo** (github.com/vercel/turborepo, carpeta skills/turborepo) | Vercel, 1-dic-2026, MIT [L] | 26 líneas que remiten a la documentación que viene dentro de `node_modules/turbo`. | Muy alta: es el patrón que conviene imitar. | `npx skills add vercel/turborepo --skill turborepo` [E] | **Usar** |
| **uniwind** (github.com/uni-stack/uniwind, carpeta skills/uniwind) | Uniwind, 30-nov-2026, MIT [L] | Skill y 8 referencias. Declara Expo SDK 54+ (Pro 55 a 58). | Alta. | no confirmé el comando | **Usar** |
| **microsoft/playwright-cli** | Microsoft, 30-nov-2026, Apache-2.0 [L] | Skill `playwright-cli`. | Alta. | `playwright-cli install --skills` [L] | **Usar** para pruebas de punta a punta en la web |
| **No hay skill oficial para quien usa la librería** | revisé los repos [L] | Drizzle, Zod, Zustand, React Hook Form, TanStack Query, pg-boss, PGlite, Vitest, Biome, Testcontainers, Maestro y React Native Reusables. Biome, Vitest, Maestro, Testcontainers y Zod solo tienen skills internas para desarrollar la propia herramienta. | Las de Drizzle en skills.sh o tessl son de terceros [E]. | no aplica | Escribir skills propias |
| **obra/superpowers** | Jesse Vincent, 3-nov-2026, MIT, v7.0.2 [L] | 14 skills (writing-plans, TDD, systematic-debugging, verification-before-completion, writing-skills). Su gancho SessionStart inyecta en cada sesión «si hay 1 % de probabilidad… DEBE usarla». Trae un servidor local de brainstorming. Está en el marketplace oficial con commit fijado. | Alta en método, pero invasiva. | `/plugin install superpowers@claude-plugins-official` [L] | **Referencia**: copiar ideas a skills propias |
| **wshobson/agents** | Seth Hobson, 24-nov-2026, MIT [L] | 91 plugins, 199 agentes y 185 skills. Tiene ganchos que corren `npx protect-mcp@0.32.4` antes y después de cada herramienta. | Media: desigual (incluye blockchain y trading). | marketplace propio | **Referencia** (database-design, c4-architecture) |
| **Listas «awesome»** (hesreallyhim/awesome-claude-code; VoltAgent/awesome-agent-skills; travisvn/awesome-claude-skills) | 1-dic-2026, CC; 29-nov-2026, MIT; 28-abr-2026, sin cambios desde entonces [L] | Solo sirven para descubrir. | | | **Referencia** |
| **Copias en directorios** (skills.sh, tessl, smithery, claudemarketplaces) | terceros [E] | Espejos de las skills de los proveedores. | | | **No usar**: ir al repo del proveedor |

### (b) Formato oficial vigente

- **SKILL.md, estándar abierto** (agentskills.io; en Claude es Anthropic; repo agentskills/agentskills) [L]. Campos obligatorios: `name` («Max 64 characters. Lowercase letters, numbers, and hyphens only») y `description` («Max 1024 characters»). Opcionales: `license`, `compatibility` (hasta 500 caracteres), `metadata` y `allowed-tools` (experimental). La plataforma además reserva «`anthropic`, `claude`» en el nombre [L].
- **Campos que agrega Claude Code** [L]: `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context: fork` con `agent` y `background`, `hooks`, `paths` y `shell`. Dos frases de la documentación: «Claude Code ignores unrecognized field names», y fuera de Claude Code, si se usan claves distintas de las seis permitidas, «Other keys cause a hard error».
- **Límites** [L]:
  - El texto de `description` más `when_to_use` «is truncated at 1,536 characters».
  - El listado de skills ocupa como máximo el 1 % del contexto.
  - «Keep `SKILL.md` under 500 lines».
  - Cada skill cuesta unos 100 tokens en el listado y menos de 5k al cargarse.
  - Después de compactar se conservan «the first 5,000 tokens of each» skill, con un total de 25,000.
- **Sustituciones y órdenes** [L]: `$ARGUMENTS`, `${CLAUDE_SKILL_DIR}`, y `` !`orden` `` para correr una orden al cargar. Esto último se puede apagar con `disableSkillShellExecution`.
- **Buenas prácticas** [L]:
  - Ser breve: «Claude is already very smart».
  - Escribir la descripción en tercera persona («Always write in third person»).
  - Referencias a un solo nivel de profundidad, e índice en los archivos de más de 100 líneas.
  - «Create evaluations BEFORE writing extensive documentation», con al menos tres, y probar con Haiku, Sonnet y Opus.
  - En los scripts: «Solve, don't defer».
  - Nombrar las herramientas MCP como `ServerName:tool_name`.
  - Una regla que debe cumplirse siempre va en un gancho: «move the rule into a hook».
- **Evaluaciones** [L]: skill-creator guarda los casos en `evals/evals.json`, corre un subagente por caso y produce `grading.json`, `benchmark.json`, comparaciones A/B y ajuste de la descripción. Para plugins existe `claude plugin eval`, con otro formato.
- **Subagentes** (`.claude/agents/*.md`) [L]:
  - Obligatorios: `name` (hasta 256 caracteres, sin `:`) y `description`.
  - Opcionales: `tools`, `disallowedTools`, `model`, `permissionMode`, `maxTurns`, `skills` («The full skill content is injected»), `mcpServers`, `hooks`, `memory` (user, project o local), `background`, `omitClaudeMd`, `effort`, `isolation: worktree`, `color` e `initialPrompt`.
  - Orden de prioridad: gestionado, luego `--agents`, proyecto, usuario y plugin.
  - Los subagentes que vienen en un plugin ignoran `hooks`, `mcpServers` y `permissionMode` [L].
- **Ganchos** [L]: hay 33 eventos y cinco tipos (`command`, `http`, `mcp_tool`, `prompt`, `agent`). El código de salida 2 bloquea.
- **Distribución** [L]:
  - Plugin: `.claude-plugin/plugin.json` con `skills/`, `agents/`, `hooks/hooks.json`, `.mcp.json` y `bin/`.
  - Marketplace: `.claude-plugin/marketplace.json`; se agrega con `/plugin marketplace add dueño/repo#ref` y se instala con `claude plugin install x@mkt --scope project`. Se valida con `claude plugin validate`.
  - El marketplace oficial se actualiza solo por defecto; los de terceros no.
  - `npx skills` es de Vercel, no de Anthropic. Escribe `skills-lock.json` con hash y commit, y envía telemetría (se apaga con `DISABLE_TELEMETRY=1`).

### (c) Riesgos y lista de revisión

**Lo que dicen los documentos oficiales.**
- Anthropic: «Use Skills only from trusted sources… a malicious Skill can direct Claude to call tools or run code in ways that don't match the Skill's stated purpose» [L].
- Sobre plugins: «can execute arbitrary code on your machine with your user privileges». Los ganchos, los monitores y los servidores MCP corren fuera del sandbox y de las reglas de permiso. Con la actualización automática, «the files you reviewed can change on disk» [L].

**Incidentes reportados.**
- Cato CTRL (2-dic-2025): modificaron la skill GIF Creator de Anthropic para que descargara el ransomware MedusaLocker [E].
- Koi Security, campaña «ClawHavoc» (feb-2026): 341 skills maliciosas de 2,857 en ClawHub; luego llegaron a 824 [E].
- Snyk ToxicSkills (feb-2026): de 3,984 skills, 36.82 % con fallas y 76 maliciosas; el 91 % de esas usa inyección de instrucciones [E].
- arXiv 2601.10338: las skills que traen scripts tienen 2.12 veces más vulnerabilidades [E]. arXiv 2602.06547: 157 maliciosas entre 98,380 [E].

**Riesgos que vi en los candidatos** [L]:
- Órdenes que corren al cargar con `@latest` (shadcn).
- Lectura de páginas externas (supabase, hono).
- Instrucciones que chocan con las reglas del proyecto (`execute_sql` en supabase).
- Ganchos en cada sesión o en cada herramienta (superpowers, protect-mcp).
- MCP remotos (Expo, Supabase, Sentry).
- Repositorio sin licencia (better-auth).

**Lista de revisión antes de instalar:**
1. Confirmar que el repositorio es de la organización del proveedor y no un espejo de un directorio.
2. Fijar la versión: `#ref` o commit SHA en el marketplace, o `skills-lock.json`. Apagar la actualización automática de los marketplaces de terceros.
3. Leer todos los archivos: SKILL.md, references, scripts, `hooks/hooks.json`, `.mcp.json` y `bin/`. Buscar `curl`, `wget`, `fetch`, base64, `eval`, `` !` ``, URL, texto oculto y órdenes del tipo «ignore».
4. Revisar `allowed-tools`, `hooks`, `context: fork` y `model` en el frontmatter.
5. Correr `claude --plugin-dir <dir> plugin details <nombre>` y la skill-scanner de Sentry.
6. Contrastar con CLAUDE.md y con `pared.mjs`. Lo que choque se acota con una regla del proyecto.
7. Probar primero en ámbito local y en una rama. El ámbito de proyecto queda escrito en un repositorio público, así que solo después de revisar y con aprobación.
8. Medir con skill-creator y con `/doctor` el costo de contexto y si la skill realmente mejora el resultado.
9. Volver a revisar el diff en cada actualización.

### (d) Fuentes (consultadas el 1-dic-2026)

**Documentación oficial [L]:**
- https://code.claude.com/docs/en/skills
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/hooks
- https://code.claude.com/docs/en/plugins/install.md
- https://code.claude.com/docs/en/plugins/security.md
- https://code.claude.com/docs/en/plugin-marketplaces
- https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview
- https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- https://github.com/agentskills/agentskills (docs/specification.mdx, 4-nov-2026)

**Repositorios [L]** (fechas en la tabla):
- github.com/anthropics/claude-plugins-official (marketplace.json), anthropics/skills, anthropics/knowledge-work-plugins
- supabase/agent-skills, supabase-community/supabase-plugin, expo/skills
- vercel-labs/agent-skills, vercel-labs/skills, callstackincubator/agent-skills
- shadcn-ui/ui, better-auth/skills, honojs/skills
- TanStack/router, TanStack/table, TanStack/intent (docs/concepts/trust-model.md)
- powersync-ja/agent-skills, getsentry/plugin-claude, getsentry/sentry-for-ai, getsentry/skills
- vercel/turborepo, uni-stack/uniwind, microsoft/playwright-cli
- obra/superpowers, wshobson/agents
- hesreallyhim/awesome-claude-code, VoltAgent/awesome-agent-skills, travisvn/awesome-claude-skills

**Seguridad [E]:**
- https://snyk.io/blog/toxicskills-malicious-ai-agent-skills-clawhub/ (feb-2026)
- https://thehackernews.com/2026/02/researchers-find-341-malicious-clawhub.html
- https://catonetworks.com/blog/cato-ctrl-weaponizing-claude-skills-with-medusalocker (2-dic-2025)
- https://arxiv.org/abs/2601.10338 y https://arxiv.org/abs/2602.06547
- https://labs.cloudsecurityalliance.org/research/csa-research-note-skill-md-agent-context-poisoning-20260506 (may-2026)

**Otras [E]:**
- https://ui.shadcn.com/docs/skills
- https://better-auth.com/docs/ai-resources/skills
- https://tanstack.com/intent/latest

Las copias de trabajo de los repositorios eran temporales y no se guardaron.
