# Skills y agentes para construir Coddvisor desde cero

Investigación del 1-dic-2026, rama `investigacion/stack`. Responde a un pedido
del fundador: el set de skills (recetas que sigue un asistente) y de subagentes
(asistentes aparte que revisan o planifican) para construir todo el sistema de
forma profesional. Cubre cuatro temas:

- una arquitectura modular que crezca;
- un diseño único, en el que cada componente se cambia en un solo lugar;
- que cada negocio pueda personalizar lo más posible;
- una base de datos bien diseñada.

El set propuesto está en `arquitectura/propuestas/set-de-desarrollo/`. Las notas
de trabajo de cada tema están en `anexos-2026-12-01/`. El índice de toda la
investigación del stack es
[`investigacion-del-stack-indice.md`](investigacion-del-stack-indice.md).

Parte del stack desde cero (`stack-desde-cero-2026-12-01.html`) y de las
herramientas revisadas (`herramientas-adicionales-2026-12-01.md`). Respeta las
bases y lo ya aprobado en `arquitectura/propuestas/desarrollo-aumentado.md`.

**Niveles de evidencia.**
- **Leído:** se abrió la fuente primaria. Varias páginas de documentación
  estaban bloqueadas por la red de esta sesión; en esos casos se leyó la misma
  documentación en su repositorio oficial de GitHub.
- **Extracto:** solo el resumen de un buscador.
- **Probado:** se ejecutó en PGlite dentro de esta sesión.

## Veredicto

1. **«Un campo de texto para toda la app» no lo garantiza una skill.** Lo
   garantizan tres cosas:
   - un solo catálogo de componentes;
   - tokens de diseño en una sola fuente;
   - revisiones automáticas que impiden dibujar un control fuera del catálogo.

   Las skills enseñan y los subagentes revisan; Biome, dependency-cruiser, las
   pruebas y la base hacen cumplir.
2. **Ningún set de terceros conoce las reglas de Coddvisor.** Hay buenas skills
   oficiales por librería: Expo, Supabase, shadcn, Hono, PowerSync, Uniwind,
   Turborepo, Callstack y Vercel. Ninguna sabe de `tenant_id`, libros, dinero
   peruano o «nada fijo». Se proponen **10 skills y 8 subagentes propios**, más
   unas diez de terceros que se suman por fase con versión fijada.
3. **Sistema de diseño: dos paquetes de interfaz, uno para la web y otro para el
   teléfono, con la misma interfaz de props.** Comparten:
   - tokens en formato DTCG, generados con Terrazzo;
   - las recetas de variantes de tailwind-variants;
   - los tipos de las props.

   Se descarta una base universal: React Native Web no tiene tablas reales, y
   React Native Reusables no trae tabla, calendario ni combobox, que es justo lo
   que pide la oficina.
4. **Personalización en diez capas.** El código declara qué se puede cambiar y
   la base guarda el valor. El negocio nunca escribe código ni expresiones. Las
   plantillas por rubro hacen que casi nadie tenga que configurar nada.
5. **Base de datos: las reglas internas se confirman, con seis ajustes** por
   PowerSync y Better Auth (sección 5). Se diseña para PostgreSQL 17: Supabase
   no ofrece el 18.
6. **Instalar una skill de terceros es instalar código.** Hubo campañas de
   skills maliciosas en 2025 y 2026. Se fija la versión y se revisa cada una
   antes de usarla.
7. **Corrijo dos recomendaciones mías anteriores:**
   - Storybook entra con el primer componente (F4), no en F6. Con el pedido de
     un diseño único, el catálogo visual es la herramienta central.
   - En el teléfono, los importes llegan como texto exacto, no como céntimos
     enteros (sección 5).

## Lo que pidió y cómo se resuelve

| Pedido | Cómo se resuelve | Dónde |
|---|---|---|
| Un mismo campo de texto en toda la app | Un catálogo para la web y otro para el teléfono, con los mismos nombres y props; Biome impide dibujar controles fuera de él | Skill `sistema-de-diseno` |
| Si cambia el diseño, cambia en todo | El diseño vive en tokens y en una receta: se cambia una vez y lo toman los dos catálogos | Skill `sistema-de-diseno` |
| Que el negocio personalice todo lo posible | Diez capas, del tema de marca a los roles, con lo que no se vuelve configurable escrito | Skill `personalizacion` |
| Arquitectura modular y escalable | Un paquete por módulo con su puerta pública; dependency-cruiser y pnpm hacen cumplir las fronteras | Skill `modulo`, subagente `arquitecto` |
| La base de datos lo mejor posible | Las 17 reglas de 02, ajustadas a Drizzle y PowerSync, con revisiones automáticas | Skill `base-de-datos`, subagente `revisor-de-base` |
| Desarrollar de manera profesional | Pruebas primero, revisión adversaria con verificador, reglas que se verifican solas | `CLAUDE.md` nuevo, skill `revision-adversaria`, siete revisores |

## 1. Cómo funcionan hoy las skills y los subagentes

Leído en la documentación oficial (code.claude.com y platform.claude.com) y en
la especificación abierta de Agent Skills.

- **Skill.** Una carpeta con `SKILL.md`. Obligatorios:
  - `name`: hasta 64 caracteres, solo minúsculas, números y guiones;
  - `description`: hasta 1,024 caracteres.

  Claude Code suma campos opcionales:
  - `when_to_use`, `argument-hint`, `paths`, `context: fork`, `model` y `hooks`;
  - `disable-model-invocation` (solo se llama a mano);
  - `user-invocable: false` (solo la llama el asistente).

  Recomendaciones:
  - Menos de 500 líneas, con referencias a un solo nivel de profundidad.
  - Evaluaciones antes que documentación extensa: al menos tres casos, con
    `skill-creator`.
- **Lo que pesa.** Cada skill ocupa unos 100 tokens en el listado y menos de 5k
  al cargarse. El listado entero usa como máximo el 1 % del contexto. Instalar
  muchas skills tiene costo.
- **Subagente.** Un archivo en `.claude/agents/`, con `name`, `description` y
  campos opcionales:
  - `tools` y `model`;
  - `skills`, que inyecta la skill completa;
  - `isolation: worktree`, que lo hace trabajar en su propia copia;
  - `memory` y `hooks`.
- **Regla por carpeta.** Un archivo en `.claude/rules/` con `paths` como lista
  YAML. Se carga cuando el asistente lee o edita un archivo que coincide. Un
  reporte de GitHub (#17204) describe fallas silenciosas de ese formato en
  algunas versiones: se comprueba con `/memory`.
- **Gancho.** Una orden que corre sola en un momento fijo y puede bloquear. La
  guía oficial lo dice así: lo que debe cumplirse siempre, «move the rule into a
  hook».
- **Plugin y marketplace.** Paquetes de skills, subagentes, ganchos y servidores
  MCP. El marketplace oficial se actualiza solo por defecto. Se fija con
  `dueño/repo#commit`.

## 2. Skills y agentes de terceros

Revisados archivo por archivo en sus repositorios (leído). Fecha: último cambio
del repositorio.

| Candidato | Dueño y licencia | Veredicto | Fase |
|---|---|---|---|
| `skill-creator` (marketplace oficial de Anthropic) | Anthropic, Apache-2.0 | **Usar**: para escribir y medir las skills propias | F0 |
| `/code-review` y `pr-review-toolkit` | Anthropic, Apache-2.0 | **Usar**. `/code-review` ya existe y lo usa la revisión adversaria; del kit sirven `silent-failure-hunter` y `type-design-analyzer` | F0 |
| `skill-scanner` (getsentry/skills) | Sentry, Apache-2.0 | **Usar** antes de instalar cualquier skill de terceros | F0 |
| `turborepo` (vercel/turborepo) | Vercel, MIT | **Usar**: 26 líneas que remiten a la documentación dentro de `node_modules`. Es el modelo a imitar | F0 |
| `hono` (honojs/skills) | Hono, MIT | **Usar**. Pasa de las 500 líneas | F2 |
| `better-auth/skills` | Better Auth, **sin archivo de licencia** | Usar `best-practices` y `organization` **después de confirmar la licencia** | F2 |
| `supabase-postgres-best-practices` | Supabase, MIT | **Solo referencia.** Choca con las reglas internas en cinco puntos (sección 5). Lo útil ya está en la skill `base-de-datos` | F2 |
| `powersync` (powersync-ja/agent-skills) | PowerSync, MIT | **Usar** | F3 |
| `expo/skills` | Expo, MIT, con evaluaciones propias | **Usar**, solo las skills de la fase (son 24) | F4 |
| `callstackincubator/agent-skills` | Callstack, MIT | **Usar** las de React Native y sus pruebas | F4 |
| `uniwind` (uni-stack/uniwind) | Uniwind, MIT | **Usar** | F4 |
| `shadcn` (shadcn-ui/ui) | shadcn, MIT | **Usar**, fijando la versión de su CLI: al cargar corre `npx shadcn@latest` | F5 |
| `composition-patterns` y `web-design-guidelines` (vercel-labs/agent-skills) | Vercel, MIT | **Usar**. `react-best-practices` mira mucho a Next.js: referencia | F5 |
| Skills dentro de los paquetes de TanStack (TanStack Intent) | TanStack, MIT | **Esperar**: Intent está en alfa y el contenido puede cambiar al actualizar dependencias | F5 |
| `playwright-cli` (microsoft) | Microsoft, Apache-2.0 | **Usar** para pruebas de punta a punta en la web | F5 |
| `sentry` (marketplace oficial) | Sentry, MIT | **Usar** al configurar Sentry | F2 |
| `frontend-design` | Anthropic | **En prueba** desde el 2-dic-2026 (`prueba-de-diseno-2026-12-02.md`). Antes decía: no usar, porque empuja una identidad visual nueva y Coddvisor ya tiene la suya | — |
| `obra/superpowers` | Comunidad, MIT | **Referencia.** Buen método (planes, pruebas primero, verificar antes de terminar), pero su gancho se mete en cada sesión. Sus ideas ya están en `CLAUDE.md` y en desarrollo aumentado | — |
| `wshobson/agents` y listas «awesome» | Comunidad | **Referencia**: calidad desigual, ganchos en cada herramienta | — |
| Copias en directorios (skills.sh, tessl y otros) | Terceros | **No**: siempre el repositorio del proveedor | — |

**No hay skill oficial** para Drizzle, Zod, Zustand, React Hook Form, TanStack
Query, pg-boss, PGlite, Vitest, Biome, Testcontainers, Maestro ni React Native
Reusables. Lo que importa de ellas está en las skills propias.

**Riesgos de seguridad** (extracto, salvo lo de Anthropic):

| Fuente | Fecha | Qué reporta |
|---|---|---|
| Cato CTRL | 2-dic-2025 | Modificaron una skill de Anthropic para que bajara un ransomware |
| Koi Security, campaña «ClawHavoc» | feb-2026 | 341 skills maliciosas de 2,857 en un directorio |
| Snyk | feb-2026 | El 36.82 % de 3,984 skills con fallas y 76 maliciosas |
| Anthropic (leído) | vigente | «Use Skills only from trusted sources» |

Lista de revisión antes de instalar:

1. El repositorio es del proveedor.
2. La versión queda fijada.
3. Se leen todos sus archivos: scripts, ganchos, `.mcp.json` y órdenes que
   corren al cargar.
4. Pasa `skill-scanner`.
5. Se contrasta con las bases y con la pared.
6. Se prueba primero en ámbito local.

El ámbito de proyecto queda escrito en un repositorio público: se activa con la
aprobación del fundador.

## 3. Sistema de diseño: un componente, un diseño

**La arquitectura** (leído en las fuentes de cada herramienta):

```
paquetes/tokens       JSON DTCG 2025.10: primitivos, semánticos y de componente
   │  Terrazzo
   ├─► tema.web.css    @theme de Tailwind 4, claro y oscuro
   ├─► tema.movil.css  temas de Uniwind
   └─► nombres.ts      variables que el tema del negocio puede tocar
paquetes/ui-recetas   recetas tv() con clases de token y tipos de props
   ├─► paquetes/ui-web    shadcn/ui (Radix)
   └─► paquetes/ui-movil  React Native Reusables con Uniwind
paquetes/tema-negocio  color de marca → paleta validada (culori, OKLCH)
```

**Herramientas:**

| Herramienta | Versión | Veredicto |
|---|---|---|
| DTCG 2025.10 | estable, 28-oct-2025 | Formato fuente de los tokens |
| Terrazzo | 2.11.0 | Adoptar: soporta DTCG 2025.10 completo y tiene complemento para Tailwind 4 |
| Style Dictionary | 5.8.0 | No: soporta 2025.10 por partes |
| tailwind-variants | 4.1.0 | Adoptar para las recetas; Uniwind lo documenta |
| cva | 0.7.1 | No para recetas propias |
| Uniwind | 1.14.0 | Adoptar; `Uniwind.updateCSSVariables(tema, variables)` aplica el tema del negocio (confirmado en su código) |
| React Native Reusables | CLI 0.7.1 | Base, con reservas: su registro para Uniwind trae 29 de los 64 componentes de shadcn |
| Storybook | 11.0.0, salió el 1-dic-2026 | Adoptar en F4, después de sus primeros parches |
| Playwright `toHaveScreenshot` y axe | 1.65.2 y 4.14.1 | Adoptar; axe con `wcag22aa` (viene apagado) |
| Chromatic | — | No por ahora: es de pago |

**Cómo se hace cumplir** (leído en el código de Biome):

| Regla de Biome | Desde | Estado | Qué atrapa |
|---|---|---|---|
| `noRestrictedElements` | 2.0 | — | `<input>` crudo y similares |
| `noRestrictedImports` con `importNames` y `overrides` | — | — | `TextInput` de react-native fuera de su paquete |
| `noTailwindArbitraryValue` | 2.5.7 | nursery | `bg-[#ff0000]` |
| `noTailwindRawColors` | 2.5.15 | nursery | `bg-red-500` |
| `noTailwindRestyledComponents` | 2.6.0 | nursery | `<Button className="rounded-none">` |

- Las tres reglas de Tailwind siguen en nursery: avisan, pero pueden cambiar.
- Los complementos GritQL sirven para reglas propias. No ven alias ni
  reexportaciones.
- Se suma una prueba de paridad entre la web y el teléfono.

**El tema de cada negocio:**
- **Lo que cambia:** un color de marca, el logo, el radio (tres opciones), la
  densidad (solo web) y la tipografía de una lista.
- **Lo que no cambia:** neutros, estados, foco y primitivos.
- **Si el color no pasa el contraste** de WCAG 2.2 AA:
  1. el color exacto queda para el logo y los gráficos;
  2. en botones y enlaces se ajusta la luminosidad hasta pasar;
  3. si ninguno de los dos pasa, se usa la paleta por defecto.
- **APCA** es solo una señal secundaria: el borrador de WCAG 3 dice que su
  fórmula de contraste «is yet to be determined» (leído).

## 4. Personalización por capas

| Capa | Qué cambia el negocio | Cómo se guarda y valida |
|---|---|---|
| Marca | Color, logo, radio, densidad, tipografía | Tema validado, con versión |
| Términos | «Cliente» por «Paciente», con sus formas | i18next por capas (país, rubro, negocio) con `context` |
| Campos propios | Campos extra de tipos que ya existen | `campos_propios` jsonb; Zod en pantalla y servidor; `pg_jsonschema` en un disparador |
| Vistas | Columnas, orden y filtros con nombre | Estado de TanStack Table en JSON versionado; filtros a SQL con lista blanca |
| Ajustes | Series, plazos, topes | Libro de ajustes en cascada, con vigencia; configuración efectiva precalculada |
| Reglas | Umbrales y precios por condición | Tablas de decisión; json-logic-engine con operadores congelados |
| Roles | Qué permisos tiene cada rol | Roles como datos, permisos en el código; Dynamic Access Control de Better Auth solo si es la única fuente |
| Módulos | Qué funciones tiene encendidas | Derechos del plan, con excepciones y vigencia |
| Comprobantes | Logo, pie, orden, campos opcionales | Plantilla declarativa en bloques; lo legal lo pone el paquete del país |
| Banderas | Nada: son temporales | OpenFeature con un proveedor propio |

Datos de esta tabla, leídos en sus fuentes:
- `z.toJSONSchema()` es estable desde Zod 4.0. `z.fromJSONSchema()` sigue siendo
  experimental en Zod 4.6.7.
- Dynamic Access Control figura en Better Auth 1.7.29.

**Lo que no se vuelve configurable:**
- impuestos y estructura del comprobante electrónico;
- estados de los documentos;
- cálculo y redondeo del dinero;
- aislamiento y seguridad;
- la lógica de la numeración legal;
- cualquier forma de código;
- tipos de campo nuevos;
- textos legales.

El motivo: riesgo legal, combinaciones que nadie podría probar y coherencia sin
conexión.

**El riesgo que más pesa** es el «reloj de la complejidad de la configuración»
(Hadlow, 2012; extracto). Las reglas configurables terminan volviéndose un
lenguaje propio que solo entiende el equipo. Se frena con cuatro medidas:
- operadores cerrados;
- topes por plan;
- medir qué ajustes se usan y retirar los que no;
- un pedido de un solo cliente entra como opción general o no entra.

## 5. Base de datos

**Se confirma, con ajustes:**

| Regla interna | Veredicto | Ajuste |
|---|---|---|
| Un esquema por módulo | Se confirma | En el teléfono la tabla llega sin esquema: el nombre de cada tabla es único en todo el sistema |
| `tenant_id` y clave `(tenant_id, id)` | Se confirma; PowerSync no obliga a cambiarla | PowerSync no admite claves compuestas en el teléfono: se sincroniza el `id` (único en todo el sistema) y `tenant_id` como columna. Sumar `unique (id)` en las tablas sincronizadas |
| Seguridad por fila forzada | Se confirma | El rol de PowerSync se la salta (`BYPASSRLS`). En el teléfono, el único aislamiento es el filtro del stream por el negocio del token: se prueba como una política |
| El negocio activo | Se confirma la idea | Con Better Auth: `set_config('app.tenant_id', $1, true)` en cada transacción. `nullif(current_setting(...), '')`, porque después del commit queda `''` (probado). Con el repartidor en modo transacción, `prepare: false` |
| Token | Nuevo | El plugin `jwt` de Better Auth mete por defecto todo el usuario: `definePayload` con solo `sub` y el negocio activo, y `audience` de PowerSync |
| Comentarios y dominios | Se confirman | Drizzle no genera dominios, comentarios, `force row level security`, disparadores ni exclusiones: van en migraciones `--custom`. Squawk prohíbe dominios con CHECK: se apaga esa regla con su porqué |
| Dinero en `numeric` | Se confirma | Llega al teléfono como texto exacto. Corrige lo que dije en `herramientas-adicionales`: no son céntimos enteros |
| Libros que solo se anexan | Se confirma | Disparadores `enable always`. Una columna nueva en una tabla sincronizada se agrega nula y sin valor por defecto |
| Migraciones que solo agregan | Se confirma | Drizzle 1.0 corre todo en una transacción: un índice sobre una tabla grande va en un paso aparte |

**Herramientas:**

| Herramienta | Veredicto |
|---|---|
| PostgreSQL 17 | Diseñar para esta versión: Supabase ofrece 15.20 y 17.12, no la 18 (leído en su repositorio) |
| Drizzle | Estable 0.45.4; la 1.0 está en rc.6, con cambios que rompen. Decidir en F2 cuál fijar |
| Squawk | En la revisión de GitHub |
| tbls | Comentarios, `tenant_id`, índice de cada clave foránea y diagrama |
| pgTAP o Vitest con PGlite 0.4.x | PGlite 0.4.x es PostgreSQL 17. La 0.5 ya es 18 y acepta lo que Supabase rechaza (probado) |
| Testcontainers con `supabase/postgres` 17 | Para concurrencia |
| supa_audit | No: no conoce `tenant_id` |
| pg_partman | Posponer: Supabase aconseja esperar a ver degradación |

**Dos trampas probadas en PGlite:**
- PGlite corre como superusuario y se salta la seguridad por fila aunque esté
  forzada. Una prueba sin `set local role` pasa siempre.
- `''::uuid` falla. De ahí el `nullif`.

## 6. El set propio

Está en `arquitectura/propuestas/set-de-desarrollo/`. Su `LEEME.md` trae el
detalle y la tabla de revisiones automáticas.

| Pieza | Cuántas | Qué son |
|---|---|---|
| `CLAUDE.md` | 1 | Lo que toda sesión lee: diez reglas y qué usar para cada tarea |
| Reglas por carpeta | 3 | Pantallas, base de datos y servidor; solo enlazan a las bases y a las skills (decisión 4) |
| Skills | 10 | `sistema-de-diseno`, `pantalla`, `personalizacion`, `base-de-datos`, `modulo`, `ruta-de-api`, `sin-conexion`, `dinero-y-leyes`, `textos`, `revision-adversaria` |
| Subagentes | 8 | `arquitecto` y siete revisores. Cinco son los de la decisión 5 ya aprobada y uno el de la decisión 6 |

Se validó el formato de las 21 piezas: nombres, largo de las descripciones,
menos de 500 líneas y `paths` como lista. Las skills **aún no se midieron** con
`skill-creator`: es el primer paso al activarlas.

## 7. En qué orden se activa

| Fase | Del set propio | De terceros |
|---|---|---|
| F0 Cimientos | `CLAUDE.md`, reglas por carpeta, `modulo`, `revision-adversaria`, `arquitecto`, `verificador` y los cuatro revisores; las revisiones automáticas de la sección 3 | `skill-creator`, `skill-scanner`, `turborepo`, `pr-review-toolkit` |
| F1 Núcleo | `dinero-y-leyes`, `textos`, `personalizacion` | — |
| F2 Servidor y datos | `base-de-datos`, `ruta-de-api`, `revisor-de-base` | `hono`, `better-auth` (si la licencia lo permite), `sentry` |
| F3 Sincronización | `sin-conexion` | `powersync` |
| F4 App | `sistema-de-diseno`, `pantalla`, `revisor-de-pantallas`; Storybook | `expo` (por partes), `callstack`, `uniwind` |
| F5 Web | Lo mismo de F4, del lado web | `shadcn`, `composition-patterns`, `web-design-guidelines`, `playwright-cli` |
| F6 Publicar y crecer | Las capas avanzadas de personalización | TanStack Intent, si sale de alfa |

## 8. Decisiones para el fundador

**D1. Nombres de los tokens semánticos.**
- **A (recomendada):** en inglés (`primary`, `foreground`), como shadcn y React
  Native Reusables. `CLAUDE.md` pide inglés para lo técnico. Se copian
  componentes sin reescribir clases.
- **B:** en español (`boton`, `tinta`), como dice hoy EX-17. Obliga a reescribir
  cada componente que se copie y a mantener la traducción.

**D2. Alcance de la personalización.**
- **A (recomendada):** la arquitectura completa desde F1 (libro de ajustes,
  campos propios, términos, roles como datos). Las pantallas para configurar se
  abren por etapas, empezando por marca, términos, series y roles básicos.
  Respeta el primer alcance de 07 sin cerrar puertas.
- **B:** todo configurable en el primer alcance. Más atractivo en la venta, pero
  multiplica las pruebas y retrasa la primera venta real.
- **C:** solo lo de 07. Más rápido, pero obliga a rediseñar tablas después.

**D3. Cuándo se activa el set.**
- **A (recomendada):** con el monorepo nuevo, en F0. Hoy chocaría con `sistema/`,
  que sigue otra estructura.
- **B:** ahora, en el repositorio actual. Las skills darían instrucciones para
  carpetas que no existen.

**D4. Storybook.**
- **A (recomendada):** entra con el primer componente, en F4.
- **B:** en F6, como decía el mapa anterior. Con el pedido de un diseño único,
  esperar es construir sin catálogo.

## 9. Riesgos

1. **Que el set se vuelva decoración.** Una skill que nadie mide se separa del
   código. Cada skill necesita sus casos en `skill-creator` y se revisa cuando
   cambia su librería.
2. **Que los dos catálogos se separen.** Lo frenan la prueba de paridad y las
   capturas.
3. **React Native Reusables** tiene 35 huecos, la tabla entre ellos, y depende
   de un equipo pequeño.
4. **Personalización sin freno:** combinaciones imposibles de probar y un
   lenguaje escondido. Lo frenan las plantillas por rubro y los topes.
5. **Un error en un stream** filtra datos de otro negocio al teléfono, porque
   PowerSync se salta la seguridad por fila.
6. **Skills de terceros** que cambian solas o que contradicen las reglas.
7. **Herramientas en estado temprano:**
   - Drizzle 1.0 en candidata;
   - reglas de Tailwind de Biome en nursery;
   - Storybook 11 recién salido;
   - TanStack Intent en alfa.

## 10. Lo que este trabajo no tocó y habría que cambiar en las bases

No se tocó `arquitectura/bases/`. Al aprobar, cambian:

- **EX-17:** los colores salen de `paquetes/tokens` (DTCG), no de
  `marca/colores.css`; y los nombres, según D1.
- **BD-04:** el negocio activo con `set_config` y `nullif`, en lugar del portero
  pensado para Supabase Auth.
- **BD-15:** Squawk y su excepción para dominios.
- **07:** «roles a medida» y «campos propios avanzados» pasan a tener la
  arquitectura desde F1, según D2.
- **Revisiones automáticas:** las reglas de la guardia actual (PU, PO, FR, PL,
  PR, SV y VF) se rehacen en el monorepo nuevo con Biome, GritQL,
  dependency-cruiser y pruebas. La tabla está en el `LEEME.md` del set.

## 11. Lo no confirmado

- **La sintaxis exacta de Sync Streams** de la plantilla de la skill
  `base-de-datos`: se confirma con la skill de PowerSync.
- **Herramientas sin probar:**
  - que `typescript-lsp` funcione con TypeScript 7;
  - que `pg_jsonschema` en Supabase traiga el tipo precompilado;
  - que la función `prepare` de Terrazzo arme el formato de Uniwind;
  - que pdfme funcione en la app.
- **Lo que solo se vio en el resumen del buscador:**
  - los incidentes de seguridad;
  - las fallas de LiquidJS y Handlebars;
  - el texto de Hadlow.
- **La licencia de `better-auth/skills`:** el repositorio no tiene archivo de
  licencia.

## 12. Fuentes

Consultadas el 1-dic-2026.

**Claude Code y Agent Skills (leído)**
- [Skills](https://code.claude.com/docs/en/skills), [subagentes](https://code.claude.com/docs/en/sub-agents), [ganchos](https://code.claude.com/docs/en/hooks), [memoria y reglas](https://code.claude.com/docs/en/memory), [seguridad de plugins](https://code.claude.com/docs/en/plugins/security.md), [marketplaces](https://code.claude.com/docs/en/plugin-marketplaces)
- [Buenas prácticas de skills](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) y [especificación abierta](https://github.com/agentskills/agentskills)
- [Reporte de fallas del formato `paths`](https://github.com/anthropics/claude-code/issues/17204) (extracto)

**Skills de terceros (leído en sus repositorios)**
- [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official), [anthropics/skills](https://github.com/anthropics/skills), [knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins)
- [supabase/agent-skills](https://github.com/supabase/agent-skills), [expo/skills](https://github.com/expo/skills), [callstackincubator/agent-skills](https://github.com/callstackincubator/agent-skills), [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)
- [shadcn-ui/ui](https://github.com/shadcn-ui/ui), [better-auth/skills](https://github.com/better-auth/skills), [honojs/skills](https://github.com/honojs/skills), [TanStack/intent](https://github.com/TanStack/intent), [powersync-ja/agent-skills](https://github.com/powersync-ja/agent-skills)
- [getsentry/skills](https://github.com/getsentry/skills), [vercel/turborepo](https://github.com/vercel/turborepo), [uni-stack/uniwind](https://github.com/uni-stack/uniwind), [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli)
- [obra/superpowers](https://github.com/obra/superpowers), [wshobson/agents](https://github.com/wshobson/agents)

**Seguridad (extracto)**
- [Snyk, ToxicSkills](https://snyk.io/blog/toxicskills-malicious-ai-agent-skills-clawhub/), [The Hacker News, ClawHub](https://thehackernews.com/2026/02/researchers-find-341-malicious-clawhub.html), [Cato CTRL](https://catonetworks.com/blog/cato-ctrl-weaponizing-claude-skills-with-medusalocker), [arXiv 2601.10338](https://arxiv.org/abs/2601.10338)

**Sistema de diseño (leído en sus repositorios)**
- [DTCG](https://github.com/design-tokens/community-group/blob/main/README.md), [Terrazzo](https://github.com/terrazzoapp/terrazzo), [Style Dictionary](https://github.com/amzn/style-dictionary/blob/main/CHANGELOG.md), [Tailwind: tema](https://github.com/tailwindlabs/tailwindcss.com/blob/main/src/docs/theme.mdx)
- [Uniwind: temas](https://github.com/uni-stack/uniwind/blob/main/skills/uniwind/references/theming.md), [registro de React Native Reusables para Uniwind](https://github.com/founded-labs/react-native-reusables/blob/main/apps/docs/registry/uniwind.json), [tailwind-variants](https://github.com/heroui-inc/tailwind-variants/blob/main/README.md)
- [Biome: complementos](https://github.com/biomejs/website/blob/main/src/content/docs/en/linter/plugins.mdx) y [reglas](https://github.com/biomejs/biome/tree/main/crates/biome_js_analyze/src/lint), [Storybook](https://github.com/storybookjs/storybook/blob/next/docs/releases/migration-guide.mdx), [Playwright: capturas](https://github.com/microsoft/playwright/blob/main/docs/src/test-snapshots-js.md), [axe](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)
- [Generador de Radix](https://github.com/radix-ui/website/blob/main/components/generate-radix-colors.tsx), [Leonardo](https://github.com/adobe/leonardo/blob/main/packages/contrast-colors/index.d.ts), [borrador de WCAG 3](https://github.com/w3c/wcag3/blob/main/guidelines/groups/text-and-wording/text-appearance/text-contrast-sufficient-minimum.md), [Expo: componentes DOM](https://github.com/expo/expo/blob/main/docs/pages/guides/dom-components.mdx)

**Personalización (leído, salvo lo marcado)**
- [Zod: JSON Schema](https://github.com/colinhacks/zod/tree/main/packages/docs/content), [Better Auth: organización](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/organization.mdx), [pg_jsonschema](https://github.com/supabase/pg_jsonschema)
- [OpenFeature](https://github.com/open-feature/spec), [i18next](https://github.com/i18next/i18next-gitbook), [TanStack Table: estado](https://github.com/TanStack/table/blob/main/docs/framework/react/guide/table-state.md), [pdfme](https://github.com/pdfme/pdfme)
- [CEL](https://github.com/google/cel-spec), [Turborepo: fronteras](https://github.com/vercel/turborepo/blob/main/apps/docs/content/docs/reference/boundaries.mdx), [dependency-cruiser](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md)
- [Hadlow, «Configuration Complexity Clock»](https://mikehadlow.blogspot.com/2012/05/configuration-complexity-clock.html) (extracto)

**Base de datos (leído, salvo lo marcado)**
- [Versiones de PostgreSQL en Supabase](https://github.com/supabase/postgres/blob/develop/ansible/postgres_release.yml), [Supabase: seguridad por fila](https://supabase.com/docs/guides/database/postgres/row-level-security), [conexiones](https://supabase.com/docs/guides/database/connecting-to-postgres), [pruebas de seguridad por fila](https://supabase.com/docs/guides/database/postgres/testing-row-level-security)
- [PowerSync: id del cliente](https://docs.powersync.com/sync/advanced/client-id), [tipos](https://docs.powersync.com/sync/types), [cambios de esquema](https://docs.powersync.com/maintenance-ops/implementing-schema-changes), [autenticación propia](https://docs.powersync.com/configuration/auth/custom)
- [Drizzle: RLS](https://orm.drizzle.team/docs/rls), [migraciones propias](https://orm.drizzle.team/docs/kit-custom-migrations), [rc.6](https://orm.drizzle.team/docs/latest-releases/drizzle-orm-v1rc6)
- [Squawk](https://squawkhq.com/docs/rules), [Better Auth: JWT](https://www.better-auth.com/docs/plugins/jwt), [PGlite](https://github.com/electric-sql/pglite/blob/main/packages/pglite/CHANGELOG.md), [tbls](https://github.com/k1LoW/tbls)
- [PostgreSQL 18: notas](https://github.com/postgres/postgres/blob/REL_18_STABLE/doc/src/sgml/release-18.sgml)
