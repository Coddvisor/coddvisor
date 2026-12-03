# Anexo 04: PostgreSQL, PowerSync, Better Auth y Drizzle

Notas de trabajo de la investigación del 1-dic-2026. Las escribió un subagente
de investigación y se guardan sin editar, salvo este encabezado y las rutas de
archivos temporales, que se quitaron. La síntesis y las decisiones están en
[`../skills-y-agentes-2026-12-01.md`](../skills-y-agentes-2026-12-01.md).

Marcas de evidencia: **[L]** o «leído», se abrió la fuente; **[E]** o «extracto»,
solo el resumen de un buscador; **[P]** o «probado», se ejecutó (se repite con
`bench/base/negocio-activo.mjs`); «juicio», conclusión propia. Son datos de
trabajo: se verifican antes de usarlos para decidir.

---

**Informe: reglas para tablas nuevas en PostgreSQL (Supabase), PowerSync, Better Auth y Drizzle, al 1-dic-2026**

No modifiqué ningún archivo del repositorio.

**Cómo se marca la evidencia**
- [L] leído: abrí la fuente primaria. La red de esta sesión bloquea supabase.com, docs.powersync.com y postgresql.org. Por eso leí el mismo contenido en los repositorios oficiales de cada documentación (git clone o raw de GitHub) y en el registro de npm. La página publicada puede diferir un poco de su fuente.
- [E] extracto: solo vi el resumen del buscador.
- [P] probado: lo ejecuté yo en PGlite 0.4.6 (PostgreSQL 17.5) y en PGlite 0.5.15 (PostgreSQL 18.6), dentro de la carpeta temporal de la sesión.

---

## (a) Reglas recomendadas para una tabla nueva, en orden

1. **Esquema y nombre.** La tabla va en el esquema de su módulo, con nombre en minúsculas y `snake_case`. Ese esquema no se expone en la Data API de Supabase: el acceso es por el backend propio.
   - Si dos módulos tienen tablas con el mismo nombre, en el teléfono caen en la misma tabla, porque PowerSync la nombra sin el esquema. Hace falta un alias en el stream. [L]
2. **`tenant_id` e `id`.** `tenant_id uuid not null` e `id uuid not null` con UUIDv7 que crea quien origina el dato. Clave primaria `(tenant_id, id)`.
   - PostgreSQL 17 no tiene `uuidv7()` nativo. [P]
   - En tablas que van a teléfonos y no están particionadas, agregar `unique (id)`. PowerSync no valida que los id sean únicos y recomienda ese índice. [L]
3. **Claves foráneas compuestas.** `(tenant_id, x_id) references … (tenant_id, id)` con `on delete restrict`, nunca `cascade`. Cada una con un índice que empiece por `tenant_id`.
4. **Tipos.**
   - `timestamptz` y `text`.
   - Importes con los dominios `nucleo.*`, más `moneda_codigo`.
   - `NOT NULL` va en la columna, no en el dominio. [L, notas de CREATE DOMAIN]
   - El `CHECK` de un dominio debe ser inmutable.
5. **Comentarios.** `COMMENT ON` en la tabla y en cada columna. Se escriben en SQL a mano (punto 4 de la sección b).
6. **Seguridad por fila.**
   - `enable` y `force row level security`, con una política por operación, `to <rol_app>`.
   - El negocio activo se compara con `(select nucleo.negocio_actual())`, envuelto en `select`.
   - Esa función devuelve `nullif(current_setting('app.tenant_id', true), '')::uuid`, para que sin negocio no se vea nada. [P]
7. **Privilegios.** Solo lo necesario.
   - En libros: `SELECT` e `INSERT`; `revoke update, delete, truncate`.
   - Un disparador `BEFORE UPDATE OR DELETE` por fila y otro `BEFORE TRUNCATE` por sentencia, que fallen. `TRUNCATE` solo admite disparadores `FOR EACH STATEMENT`. [L]
   - Marcarlos `ENABLE ALWAYS`, para que también corran con `session_replication_role` en modo réplica. [L]
8. **Historia.** Disparador propio que escribe en una tabla de historial con `tenant_id` y su propia seguridad por fila.
9. **Vigencias.** `tstzrange` más `EXCLUDE USING gist (tenant_id WITH =, x_id WITH =, vigencia WITH &&)` con `btree_gist`. `WITHOUT OVERLAPS` queda para cuando Supabase tenga PostgreSQL 18. [P]
10. **Índices.**
    - Todos empiezan por `tenant_id`.
    - Índices parciales con el mismo predicado que la política, escrito igual. [L]
    - Para JSONB: GIN `jsonb_path_ops` o índices de expresión.
11. **Registro.** `nucleo.preparar_tabla`. Si la tabla se sincroniza, entra en la publicación `powersync` y en un Sync Stream con `edition: 3`.
12. **Migración y pruebas.**
    - `lock_timeout` de unos 1 s y `statement_timeout`, con reintento si se acaba el tiempo de espera. [L, Squawk]
    - Pasar Squawk.
    - pgTAP que pruebe con `set local role` de un rol que no sea superusuario que un negocio no ve los datos de otro.

---

## (b) Reglas internas: qué se confirma y qué se ajusta

**1. Esquema por módulo: se confirma, con un ajuste.**
- Drizzle lo soporta con `pgSchema`. [L]
- PowerSync acepta `"esquema"."tabla"`. [L]
- Ajuste: los nombres de tabla deben ser únicos entre módulos, o hay que usar alias en los streams, porque en el teléfono las filas llegan a una tabla con el nombre de la tabla de origen y sin el esquema. [L; para esquemas fijos de Postgres es mi inferencia del texto de esquemas comodín]

**2. `tenant_id` y clave `(tenant_id, id)`: se confirma. PowerSync no obliga a cambiarla.**
- PowerSync exige en el teléfono una sola columna `id` de tipo texto y «no soporta claves primarias compuestas». [L]
- Basta sincronizar el `id` UUID, que es único en todo el sistema, y `tenant_id` como columna normal: `SELECT * FROM ventas.x WHERE tenant_id = auth.parameter('tenant_id')`. [L]
- Concatenar (`tenant_id || '.' || id AS id`) solo hace falta si `id` no fuera único en todo el sistema, y obliga a convertir cada clave foránea en el teléfono. No lo recomiendo.
- Ajuste: agregar `unique(id)` en las tablas sincronizadas (punto 2 de la sección a).
- A favor de la clave compuesta:
  - Supabase indica que solo la primera columna de un índice btree sirve para filtrar. [L]
  - PostgreSQL hace las comprobaciones de clave y de claves foráneas «siempre por fuera de la seguridad por fila». [L] Con `tenant_id` dentro de la clave, una referencia de un negocio a otro es imposible.

**3. Seguridad por fila forzada: se confirma, pero no cubre la sincronización.**
- El rol de PowerSync se crea con `REPLICATION BYPASSRLS`. [L] En los teléfonos, el aislamiento depende solo de los Sync Streams y del claim del JWT. Hay que probarlo como se prueban las políticas.
- Better Auth (1.7.29):
  - El plugin `jwt` publica un JWKS, firma con EdDSA Ed25519 y da tokens de 15 minutos. Por defecto, `aud` es la `BASE_URL` y el payload lleva el usuario completo. [L]
  - PowerSync exige `kid`, que `aud` coincida con su instancia, `sub` con el usuario y una vida de 60 minutos o menos. [L]
  - Ajuste: usar `definePayload` para dejar solo `sub` y el negocio activo, y configurar `audience`.
  - Al cambiar de negocio activo se pide un token nuevo. Para varios negocios, un arreglo JSON en el claim. [L]
- Pasar el negocio a PostgreSQL:
  - `set_config(…, true)` (equivale a `SET LOCAL`) dentro de la transacción. Drizzle muestra este mismo patrón con `set local role`. [L]
  - Trampa: después del `commit`, `current_setting('x', true)` devuelve `''`, no `NULL`, y `''::uuid` falla. [P] De ahí el `nullif`.
- En modo transacción (Supavisor):
  - Se pierden `set`, `listen`, las tablas temporales y los candados consultivos de sesión. [L]
  - El repartidor compartido no admite sentencias preparadas: en postgres.js o Drizzle, `prepare: false`. [L]
  - El repartidor dedicado (PgBouncer 1.21 o más) sí las admite. [L]
  - Su regla actual de limpiar la sesión dentro de la transacción es coherente con esto.

**4. Comentarios y dominios: se confirman, pero con SQL a mano.**
- Drizzle (código de la rama beta, 20-nov-2026) no genera `CREATE DOMAIN`, `COMMENT ON`, `FORCE ROW LEVEL SECURITY`, disparadores ni restricciones de exclusión. [L] Van en migraciones `--custom`. [L]
- Squawk trae activada por defecto `ban-create-domain-with-constraint`, porque cambiar el CHECK de un dominio revalida todas las columnas que lo usan. [L] Choca con BD-07. Mi propuesta es mantener los dominios y desactivar esa regla con su justificación, como pide `06-antes-de-unir.md`.
- PowerSync, con `edition: 3`, sincroniza un dominio como su tipo interno. `numeric` llega a SQLite como **texto**; `int8` llega como entero. [L] Los importes `numeric(20,4)` llegan exactos, pero el teléfono necesita aritmética decimal.

**5. Dinero.**
- PostgreSQL recomienda `numeric` para montos y advierte que es «muy lento» frente a los enteros. [L]
- `numeric(20,4)` rechaza `Infinity` («numeric field overflow») y acepta `NaN`, que su CHECK ya excluye. [P]
- Céntimos en `bigint` sería más rápido, pero pierde la escala de 4 y 6 decimales que usan los dominios. Conservaría `numeric`.

**6. Nada se borra y los libros solo se anexan: se confirma, con un ajuste.**
- PowerSync no propaga a las filas existentes el valor por defecto de una columna nueva: pide «actualizar cada fila». [L] En un libro eso está prohibido.
- Ajuste: en las tablas sincronizadas, las columnas nuevas se agregan con nulo y sin valor por defecto, y el valor se calcula en el stream con `COALESCE`.
- El patrón de particiones de la skill (`drop table` de la partición vieja) no aplica a libros.

**7. Las migraciones solo agregan: se confirma, con dos consecuencias.**
- Drizzle 1.0.0-rc.6 quitó `.concurrently()` porque «las migraciones corren dentro de una transacción». [L] Un índice sobre una tabla grande ya existente necesita un paso aparte, fuera de `drizzle-kit migrate`.
- Subir de versión mayor en Supabase obliga a soltar los slots de replicación lógica. [L] PowerSync volvería a replicar todo y los teléfonos volverían a sincronizar.

---

## (c) Herramientas y veredicto

| Herramienta | Dato | Veredicto |
|---|---|---|
| PostgreSQL en Supabase | La imagen de Supabase ofrece 15.20, 17.12 y orioledb-17. No hay 18. [L] Hay usuarios pidiendo 18 en la comunidad. [E] PG 18 salió el 25-sep-2025 y PG 19 el 19-nov-2026. [L] | Diseñar para 17. `uuidv7()` y `WITHOUT OVERLAPS` (que pide `btree_gist` para columnas que no son rangos) quedan para cuando Supabase ofrezca 18. [L] |
| Drizzle | Versión estable 0.45.4 (8-oct-2026); 1.0.0-rc.6 (20-nov-2026). drizzle-kit 0.31.11 / rc.6. [L, npm] En v1, `.enableRLS()` pasa a `pgTable.withRLS`. Tiene `pgPolicy`, `pgRole` y roles de Supabase en `drizzle-orm/supabase`. [L] | Usarlo para tablas y consultas; SQL a mano para lo que no genera. El ejemplo `createDrizzle` arma el `set_config` con `sql.raw(JSON.stringify(token))`: riesgo de inyección. Hay que pasar parámetros. |
| Squawk 2.74.0 (23-nov-2026) | [L] | Adoptarlo en CI. Activar las reglas opcionales `ban-replica-identity`, `ban-alter-row-level-security`, `ban-drop-policy` y `ban-revoke`. Revisar la regla de dominios (sección b, punto 4). |
| Asesores de Supabase (splinter) | La regla 0003 detecta `current_setting()` sin `select`. La 0013 solo revisa esquemas expuestos. [L] | Usarlo como apoyo. |
| pgTAP | Viene con `supabase test db`. La guía prueba con `set local role`. [L] | Adoptarlo. |
| PGlite | El verificador del repositorio usa 0.5.15, que es **PG 18.6**. [L, P] La línea 0.4.x es PG 17.5 y la 0.6.0 ya es PG 19. [L] | Fijar 0.4.x o agregar una corrida con `@testcontainers/postgresql` 12.2.2 sobre la imagen `supabase/postgres` 17. |
| pgaudit | Disponible. Escribe en los registros de Postgres, no en tablas. [L] | Complemento, no historial del negocio. |
| supa_audit | Una sola tabla `audit.record_version`, sin `tenant_id`. No aparece en la lista de extensiones de la documentación de Supabase. [L] | No usarlo. Disparador propio. |
| pg_partman | Disponible. Supabase dice «evite particiones hasta ver degradación»; la skill habla de más de 100 millones de filas. [L] PowerSync exige publicar cada partición, sin `publish_via_partition_root`, y usar comodín `"tabla_%"`. [L] | Posponerlo. |
| pg_jsonschema | Disponible. [L] Su ejemplo pone el esquema literal en un CHECK, y un CHECK no puede leer otra tabla. | Si los campos los define cada negocio, validar en un disparador que lea el esquema del negocio. |
| tbls 1.97.1 (27-nov-2026) | `lint` con `requireColumnComment`, `requireColumns` (sirve para exigir `tenant_id`) y `requireForeignKeyIndex`; diagramas Mermaid. [L] | Adoptarlo. |
| SchemaSpy | No confirmé ninguna versión de 2026. [E] | No. |

**Skill «supabase-postgres-best-practices»** (v1.1.1, fechada enero de 2026, último commit 2-oct-2026). [L] Tiene 8 categorías y 30 reglas en `references/`. Choques con las reglas internas:
- `schema-primary-keys`: recomienda `bigint identity` o la extensión `pg_uuidv7`. Choca con BD-06 y con PowerSync, que necesita id creados sin conexión. Además, `pg_uuidv7` no figura en la lista de extensiones de la documentación de Supabase. [L]
- `schema-data-types`: sugiere `enum`. Va contra BD-06.
- `schema-foreign-key-indexes`: su ejemplo usa `on delete cascade`.
- `schema-partitioning`: `drop table` de una partición.
- `security-rls-basics`: usa `set app.current_user_id` de sesión, peligroso detrás de un repartidor.

Veredicto: sirve como lista de revisión, pero no se instala tal cual. Las reglas internas mandan.

---

## (d) Riesgos

1. El verificador corre en PG 18.6 y acepta `uuidv7()` y `WITHOUT OVERLAPS`, que la base real (17) rechaza. [P]
2. PGlite corre como superusuario y se salta la seguridad por fila aunque esté forzada. Una prueba sin `set role` pasa siempre. [P]
3. Un error en un Sync Stream filtra datos de otros negocios a los teléfonos, porque el rol de PowerSync se salta la seguridad por fila.
4. El `''` que deja `current_setting` después de la transacción: si alguien lo reemplaza por un valor por defecto, rompe el «sin negocio no se ve nada». [P]
5. Tablas de distintos módulos con el mismo nombre se mezclan en el teléfono.
6. Columnas nuevas con valor por defecto en libros sincronizados: los teléfonos no reciben ese valor en las filas viejas.
7. Una subida de versión mayor implica corte de servicio y que todos los teléfonos vuelvan a sincronizar.
8. Drizzle 1.0 sigue en candidata: rc.5 y rc.6 trajeron cambios que rompen código.
9. El JWT de Better Auth mete por defecto todo el objeto usuario en el token.

---

## (e) Fuentes (URL y fecha de lo leído)

**PostgreSQL** (fuente oficial en GitHub)
- Notas de la 18 (salida 25-sep-2025; la 18.7 es del 12-nov-2026): https://github.com/postgres/postgres/blob/REL_18_STABLE/doc/src/sgml/release-18.sgml
- Notas de la 19 (19-nov-2026): https://github.com/postgres/postgres/blob/REL_19_STABLE/doc/src/sgml/release-19.sgml
- `WITHOUT OVERLAPS`: https://github.com/postgres/postgres/blob/REL_18_STABLE/doc/src/sgml/ref/create_table.sgml
- Rama 17 (`create_domain`, `ddl`, `datatype`, `create_trigger`, `alter_table`): https://github.com/postgres/postgres/tree/REL_17_STABLE/doc/src/sgml

**Supabase**
- Versiones de la imagen (1-dic-2026): https://github.com/supabase/postgres/blob/develop/ansible/postgres_release.yml
- Documentación, leída desde el repositorio supabase/supabase en su commit del 1-dic-2026:
  - https://supabase.com/docs/guides/database/postgres/row-level-security
  - https://supabase.com/docs/guides/database/connecting-to-postgres
  - https://supabase.com/docs/guides/platform/upgrading
  - https://supabase.com/docs/guides/database/partitions
  - https://supabase.com/docs/guides/database/extensions/pg_jsonschema
  - https://supabase.com/docs/guides/database/extensions/pgaudit
  - https://supabase.com/docs/guides/database/postgres/testing-row-level-security
- Skill (commit 2-oct-2026): https://github.com/supabase/agent-skills/tree/main/skills/supabase-postgres-best-practices
- splinter (17-nov-2026): https://github.com/supabase/splinter
- https://github.com/supabase/pg_jsonschema
- https://github.com/supabase/supa_audit

**PowerSync** (repositorio powersync-docs, 25-nov-2026)
- https://docs.powersync.com/sync/advanced/client-id
- https://docs.powersync.com/sync/types
- https://docs.powersync.com/sync/advanced/schemas-and-connections
- https://docs.powersync.com/sync/advanced/partitioned-tables
- https://docs.powersync.com/sync/advanced/compatibility
- https://docs.powersync.com/maintenance-ops/implementing-schema-changes
- https://docs.powersync.com/configuration/auth/custom
- https://docs.powersync.com/sync/rules/overview (las Sync Rules están obsoletas; se usan Sync Streams)

**Drizzle**
- Documentación (1-dic-2026): https://orm.drizzle.team/docs/rls y https://orm.drizzle.team/docs/kit-custom-migrations
- Notas de la rc.6 (20-nov-2026): https://orm.drizzle.team/docs/latest-releases/drizzle-orm-v1rc6
- Código, rama beta (20-nov-2026): https://github.com/drizzle-team/drizzle-orm/tree/beta

**Squawk** (2.74.0, 23-nov-2026): https://squawkhq.com/docs/rules y https://github.com/sbdchd/squawk

**Better Auth** (plugin `jwt`, 30-nov-2026): https://www.better-auth.com/docs/plugins/jwt

**Otras herramientas**
- PGlite, registro de cambios (27-nov-2026): https://github.com/electric-sql/pglite/blob/main/packages/pglite/CHANGELOG.md
- tbls (27-nov-2026): https://github.com/k1LoW/tbls
- Versiones en npm (consulta del 1-dic-2026): https://registry.npmjs.org (drizzle-orm, drizzle-kit, better-auth, @testcontainers/postgresql, @electric-sql/pglite, squawk-cli)

**Extractos del buscador** (solo vi el resumen)
- Hilo de la comunidad de Supabase sobre PG 18: https://supabase.com/contribute/t/860-66969-7729-gd_D_kwDODMpXOc4AkFPt
- Propuesta de dominios en Drizzle (PR #4040), sin confirmar si se unió: https://github.com/drizzle-team/drizzle-orm/pull/4040
- SchemaSpy: https://github.com/schemaspy/schemaspy/releases

Las pruebas [P] se repiten con `bench/base/negocio-activo.mjs` (resultado en `bench/resultados/base.json`).
