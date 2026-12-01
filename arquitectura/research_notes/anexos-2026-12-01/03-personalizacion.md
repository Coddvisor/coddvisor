# Anexo 03: personalización por capas

Notas de trabajo de la investigación del 1-dic-2026. Las escribió un subagente
de investigación y se guardan sin editar, salvo este encabezado y las rutas de
archivos temporales, que se quitaron. La síntesis y las decisiones están en
[`../skills-y-agentes-2026-12-01.md`](../skills-y-agentes-2026-12-01.md).

Marcas de evidencia: **[L]** o «leído», se abrió la fuente; **[E]** o «extracto»,
solo el resumen de un buscador; **[P]** o «probado», se ejecutó (se repite con
`bench/base/negocio-activo.mjs`); «juicio», conclusión propia. Son datos de
trabajo: se verifican antes de usarlos para decidir.

---

# Personalización por capas (investigación, 1-dic-2026)

**Método.** No modifiqué ningún archivo del repositorio. Desde esta sesión no abren zod.dev, better-auth.com, docs.powersync.com, supabase.com ni postgresql.org; para abrirlos hay que permitirlos en la configuración de red de la sesión. Leí el texto fuente de esas mismas documentaciones en GitHub. Las marcas son tres: «leído» si abrí la fuente, «extracto» si solo vi el resumen del buscador y «juicio» si la conclusión es mía. El informe confirma y precisa D16, D17 y D18.

## (a) Modelo por capas

**La regla común.** El código declara qué se puede cambiar: el tipo, el valor por defecto y los niveles. La base guarda el valor, con su dueño, su vigencia y su versión. Nada que cambie el negocio se ejecuta como código.

**1. Ajustes en cascada** (sistema → país → rubro → plan → negocio → sede → usuario)
- **Cómo se declara.** Cada módulo registra sus ajustes con:
  - la clave y el esquema Zod;
  - el valor por defecto;
  - los niveles donde se puede fijar;
  - si un nivel superior lo puede bloquear;
  - cómo se combina.
- **De dónde sale el patrón.** Es el «scope» por ajuste de las extensiones de VS Code (leído).
- **Cómo se guarda.** En una tabla que solo anexa: nivel, sujeto, clave, valor jsonb, vigente_desde, versión y autor.
- **Cómo se resuelve.** Gana el valor más específico que esté vigente a la fecha del hecho. El servidor precalcula la «configuración efectiva» de cada negocio y cada sede, con su versión, y eso es lo que baja al teléfono.
- **Librería.** No encontré una librería estándar para esto en TypeScript. Es poco código propio (juicio).

**2. Derechos y banderas** (D17)
- **Derechos.** Son filas plan → derecho → valor tipado, con excepciones por negocio y vigencia. Según una guía de Azure, las banderas no suelen servir para niveles de precio (extracto).
- **Banderas.** OpenFeature sirve como interfaz (server-sdk 1.23.0 y web-sdk 1.10.0; leído en npm).
  - En el cliente rige el «contexto estático»: evalúa todo en bloque y lo guarda en caché (leído).
  - La respuesta puede venir marcada `CACHED` o `STALE` (leído).
  - Basta un proveedor propio que lea la tabla sincronizada.

**3. Campos propios** (D16)
- **Tipos de campo.** Se registran en el código: texto, número, dinero, fecha, lista, sí/no y referencia. Cada tipo trae su esquema Zod, su componente del sistema de diseño, su formato, sus operadores de filtro y su forma de indexar.
- **Lo que hace el negocio.** Crea definiciones de los tipos que ya existen. Nunca crea tipos nuevos.
- **Dónde va el valor.** En `campos jsonb`. Se valida igual en el formulario, en el servicio y en la base.
- **pg_jsonschema** (leído):
  - Funciones `jsonb_matches_schema` y `jsonschema_validation_errors`, sobre el crate Rust `jsonschema`.
  - 20 000 inserciones tardan unos 75 ms, y unos 19 ms con el tipo `jsonschema` precompilado.
  - El tipo precompilado sale en el README de la rama principal. Falta confirmar que la versión que ofrece Supabase lo trae.
  - Como el esquema cambia por negocio, la validación va en un disparador que lee la definición, no en un CHECK fijo (juicio).
- **Búsqueda:**
  - GIN `jsonb_path_ops`: más chico y más preciso, pero solo sirve para `@>`, `@?` y `@@` (leído).
  - Índice por expresión para ordenar o buscar por rango en un campo muy consultado.
  - `CREATE STATISTICS` sobre expresiones (leído).
  - Columnas generadas **STORED** para los campos que promueve una plantilla. La replicación lógica, que alimenta a PowerSync, solo publica las STORED (leído).
  - Un índice por cada campo de cada negocio no escala a cien mil negocios. Los campos buscables deben ser un derecho con tope (juicio).
- **EAV tipado.** Lo descarto: obliga a más uniones y sincroniza una fila por cada valor (juicio).
- **En el teléfono.** El JSONB llega como texto y se consulta con `json_extract` (leído).

**4. Pantallas**
- **Formularios.** El camino es definición → Zod → formulario.
  - `z.toJSONSchema()` es nativo desde Zod 4.0 y no lleva marca experimental (leído).
    - Por defecto genera draft-2020-12; también genera draft-07, draft-04 y openapi-3.0.
    - Falla con `date`, `bigint` o `transform`, salvo que se use `unrepresentable: "any"`.
  - `z.fromJSONSchema()` existe desde la 4.2 (extracto). La documentación lo declara «Experimental… not considered part of Zod's stable API» (leído; zod 4.6.7).
  - Conviene una fábrica propia por tipo, con los datos de pantalla en un `z.registry<…>()` tipado (leído).
- **Componentes.** TanStack Form trae `createFormHook({ fieldComponents })` y valida con Standard Schema, incluido Zod (leído). RJSF (widgets) y JSON Forms (testers con `rankWith`) resuelven lo mismo, pero con su propia interfaz (leído). Sirven solo de referencia.
- **Vistas guardadas.** TanStack Table expone su estado por partes (orden, filtros, visibilidad y columnas) y deja que la aplicación lo maneje (leído).
  - Se guarda un JSON versionado, con los filtros como árbol de los operadores del registro de tipos.
  - El servidor lo traduce a SQL con una lista blanca.
  - Hay tres alcances: plantilla, negocio y persona (juicio).
- **Terminología.**
  - i18next permite `fallbackLng` como arreglo o como función (leído).
  - `addResourceBundle(lng, ns, recursos, true, true)` pone los textos del negocio por encima de los del rubro y el país (leído).
  - Desde la v27 ya no hay idioma de respaldo por defecto (leído).
  - Palabras como «cliente», «paciente» o «alumna» cambian de género y número. Por eso el término se guarda con todas sus formas y se usa `context` (leído), o solo se reemplazan frases de una lista cerrada (juicio).

**5. Comprobantes**
- **Plantilla declarativa.** Bloques en JSON, con campos de una lista cerrada.
  - pdfme 6.2.8 usa plantillas JSON, trae diseñador y corre en Node y en el navegador (leído). Falta probarlo en la app.
- **Quién pone qué.** Lo legal (RUC, serie y número, totales, QR y leyendas) lo pone el paquete del país. El negocio solo toca el logo, el pie, el orden y los campos opcionales.
- **Motores de plantillas de texto:**
  - LiquidJS tiene `ownPropertyOnly` (leído) y topes de tamaño, tiempo y memoria. En 2026 salieron al menos cinco CVE que se saltaban esos topes (extracto).
  - Handlebars tuvo un fallo crítico de ejecución remota, el CVE-2026-33937, corregido en la 4.7.9 (extracto).

**6. Reglas**
- **Tablas de decisión.** Series, umbrales de aprobación y precios van como tablas de decisión, con condiciones de una lista cerrada.
- **Expresiones:**
  - json-logic-engine compila las reglas, da el mismo resultado en el navegador y en el servidor y trae resguardos para reglas de origen no confiable (leído).
  - CEL corre en tiempo lineal, no modifica datos y no es Turing-completo (leído). Pero su versión para JavaScript, @bufbuild/cel, va recién en la 0.6.2 (leído).
- **Para no esconder un lenguaje de programación** (juicio):
  - El negocio nunca escribe expresiones.
  - Un editor guiado arma el JSON con un grupo de operadores congelado y versionado.
  - Hay límites por evento.
  - Los estados de los documentos se quedan en el código.

**7. Roles y permisos.** Los permisos se definen en el código y los roles son datos.
- **En Better Auth** la función se llama «Dynamic Access Control» (leído; versión 1.7.29, sin marca beta):
  - Se activa con `dynamicAccessControl: { enabled: true }` en el servidor y en el cliente, y exige que esté definido `ac`.
  - Guarda los roles en la tabla `organizationRole`, con `permission` como texto.
  - Funciones: `createRole`, `updateOrgRole`, `deleteRole`, `listOrgRoles` y `getOrgRole`.
  - `maximumRolesPerOrganization` acepta un número o una función.
  - Nadie puede dar permisos que su propio rol no tiene.
  - `checkRolePermission`, del lado del cliente, no ve los roles dinámicos.
- **Lo que implica** (juicio):
  - Sin conexión, la caja necesita los roles y permisos sincronizados como datos.
  - El repositorio ya tiene `identidad.permiso_de_rol`. Debe haber una sola fuente de verdad, no dos.

**Fronteras entre módulos**
- `turbo boundaries` es experimental (leído). Revisa importaciones fuera del paquete, dependencias no declaradas y etiquetas. Sirve entre paquetes.
- dependency-cruiser pone reglas a rutas, ciclos y alcanzabilidad dentro de un mismo paquete (leído). Encaja con `#modulos/*/publico.ts`.
- Cada módulo publica en su puerta sus ajustes, tipos de campo, permisos y eventos. Los eventos pasan de un módulo a otro por una bandeja de salida (juicio).

**Sin conexión**
- **Estado.** Sync Streams figura como versión estable (GA) (leído). Sync Rules pasa a ser lo antiguo (extracto).
- **Cómo llega la configuración.** Por streams con `auto_subscribe` y prioridad de 0 a 3 (leído).
- **Límites por defecto** (leído):
  - 1 000 buckets por conexión, contando los globales.
  - 1 000 resultados de parámetros.
  - Por eso el sistema y el país deben ir en pocos buckets globales.
- **Si la configuración cambia mientras no hay red** (leído):
  - El teléfono sigue con el último punto de control.
  - No avanza mientras tenga escrituras en cola.
  - Al volver la red, primero sube lo suyo y después recibe lo nuevo.
  - Lo rechazado se revierte, y PowerSync aconseja relajar las restricciones que no sean indispensables.
  - Una transacción bloqueada frena toda la cola.
- **Lo que propongo** (juicio):
  - Cada operación lleva la versión de configuración con que se hizo.
  - El servidor la acepta si esa versión estaba vigente a la hora del hecho, y la marca para revisión.
  - Solo rechaza lo que viola una regla legal o usa un permiso retirado.

## (b) Patrones y herramientas

| Patrón o herramienta | Veredicto | Evidencia |
|---|---|---|
| Zod `toJSONSchema` | Usar | Leído |
| Zod `fromJSONSchema` | No como base: experimental | Leído |
| Registro tipo de campo → componente | Usar, propio | Leído |
| RJSF, JSON Forms | Referencia | Leído |
| JSONB + pg_jsonschema por disparador | Usar | Leído |
| EAV tipado | Descartar | Juicio |
| GIN `jsonb_path_ops`, índices por expresión | Usar con tope | Leído |
| Columnas STORED | Solo campos de plantilla | Leído |
| Cascada con niveles por ajuste | Construir | Leído |
| OpenFeature | Solo banderas | Leído |
| Better Auth Dynamic Access Control | Solo si es la única fuente | Leído |
| i18next por capas + `context` | Usar | Leído |
| TanStack Table (vistas) | Usar | Leído |
| pdfme | Probar sin conexión | Leído |
| LiquidJS, Handlebars para el negocio | Descartar | Extracto |
| json-logic-engine | Usar, operadores congelados | Leído |
| CEL (@bufbuild/cel) | Esperar la 1.0 | Leído |
| dependency-cruiser | Usar | Leído |
| `turbo boundaries` | Complemento | Leído |
| PowerSync Sync Streams | Usar | Leído |

## (c) Lo que no conviene hacer configurable

- Impuestos, estructura del comprobante electrónico y campos obligatorios: van en el paquete del país, con vigencia.
- Estados y transiciones de los documentos, y tipos de movimiento de los libros.
- Cálculo y redondeo del dinero (D7).
- Aislamiento, seguridad por fila, qué permiso es grave y el segundo paso.
- Cómo se asigna la numeración legal: el negocio elige sus series, no la lógica.
- Código en cualquier forma: scripts, SQL, plantillas con lógica o expresiones escritas a mano.
- Tipos de campo o componentes nuevos, columnas por cliente y colores fuera de la paleta.
- Textos legales y de consentimiento.

El motivo es el riesgo legal, las combinaciones que nadie podría probar y la coherencia sin conexión.

## (d) Riesgos

1. **Combinaciones.** Siete niveles por cientos de ajustes. Para acotarlas:
   - pocos niveles por ajuste;
   - pruebas por plantilla con negocios de prueba (D18) y pruebas por pares;
   - medir qué ajustes se usan de verdad y retirar los demás.
2. **Lenguaje escondido.** El «reloj de la complejidad de la configuración» (2012, texto clásico, extracto) describe cómo las reglas terminan en un lenguaje propio que solo entiende el equipo.
3. **Rendimiento.** Pesan la validación de cada fila, la cascada en cada consulta y los topes de buckets. La salida es precalcular y poner topes por plan.
4. **Dos validadores.** Zod y el crate de pg_jsonschema pueden diferir en casos límite. Hacen falta casos de prueba compartidos.
5. **Soporte.** Cada valor debe mostrar qué nivel lo fijó y desde cuándo, con la opción «volver a lo de la plantilla».
6. **Seguridad.** Plantillas de texto, escalada de privilegios en los roles y filtros guardados que se convierten en SQL.
7. **«A medida».** Azure desaconseja funciones o configuraciones para un solo cliente y versiones distintas por cliente (extracto). Lo que pide un cliente entra como opción general o no entra. Con plantillas por rubro bien pensadas, casi nadie tendrá que configurar.
8. **Regla de los siete días.** liquidjs 10.31.0, json-logic-engine 5.0.9, i18next 27.2.10 y @tanstack/react-form 1.33.6 salieron entre el 25 y el 30-nov. Hay que usar la versión anterior.

## (e) Fuentes (consultadas el 1-dic-2026)

**Leídas en GitHub (rama principal):**
- **Zod** (JSON Schema y metadatos): github.com/colinhacks/zod/tree/main/packages/docs/content (json-schema.mdx, metadata.mdx). zod 4.6.7, del 12-oct-2026.
- **Better Auth** (organización): github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/organization.mdx. Versión 1.7.29.
- **PowerSync:** github.com/powersync-ja/powersync-docs. Páginas:
  - resources/feature-status.mdx
  - sync/streams/overview, client-usage, prioritized-sync y bucket-count
  - architecture/consistency
  - handling-writes/write-path/concepts
  - client-sdks/advanced/custom-types-arrays-and-json
- **pg_jsonschema:** github.com/supabase/pg_jsonschema (README) y github.com/supabase/supabase/blob/master/apps/docs/content/guides/database/extensions/pg_jsonschema.mdx.
- **PostgreSQL** (versión en desarrollo): github.com/postgres/postgres/tree/master/doc/src/sgml (json.sgml, ddl.sgml, ref/create_statistics.sgml).
- **OpenFeature:**
  - github.com/open-feature/spec (glossary.md, sections/02-providers.md)
  - flagd: github.com/open-feature/flagd/blob/main/docs/reference/flag-definitions.md
  - OFREP: github.com/open-feature/protocol
- **CEL:** github.com/google/cel-spec (README).
- **LiquidJS:** github.com/harttle/liquidjs/blob/master/docs/source/tutorials/options.md.
- **pdfme:** github.com/pdfme/pdfme (README).
- **TanStack:**
  - Form: github.com/TanStack/form/tree/main/docs/framework/react/guides (validation.md, form-composition.md)
  - Table: github.com/TanStack/table/blob/main/docs/framework/react/guide/table-state.md
- **Formularios desde esquema:**
  - RJSF: github.com/rjsf-team/react-jsonschema-form (custom-widgets-fields.md)
  - JSON Forms: github.com/eclipsesource/jsonforms2-website (custom-renderers.mdx)
- **i18next:** github.com/i18next/i18next-gitbook (principles/fallback.md, overview/api.md, translation-function/context.md).
- **VS Code:** github.com/microsoft/vscode-docs/blob/main/api/references/contribution-points.md.
- **Fronteras entre módulos:**
  - Turborepo: github.com/vercel/turborepo/blob/main/apps/docs/content/docs/reference/boundaries.mdx
  - dependency-cruiser: github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md
- **registry.npmjs.org:** versiones, fechas y readmes (json-logic-engine, @bufbuild/cel).

**Extractos:**
- Zod 4.2 y 4.3 (fromJSONSchema): newreleases.io/project/npm/zod/release/4.3.0.
- PowerSync, Sync Streams estable: releases.powersync.com/announcements/ann_7UgfQuNwRmpQk.
- LiquidJS: nvd.nist.gov/vuln/detail/CVE-2026-44645, más CVE-2026-45357, -33285, -34166 y -69222.
- Handlebars: nvd.nist.gov/vuln/detail/CVE-2026-33937.
- Azure, multitenencia: learn.microsoft.com/azure/architecture/guide/multitenant/approaches/deployment-configuration, …/storage-data y …/checklist.
- Hadlow, «Configuration Complexity Clock» (mayo de 2012): mikehadlow.blogspot.com/2012/05/configuration-complexity-clock.html.
