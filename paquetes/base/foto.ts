// La foto del esquema (BD-15): cómo queda cada base después de todas sus
// migraciones, un archivo por esquema en paquetes/base/foto/ (la pública) y en
// paquetes/base/foto-gestion/ (la del ERP). Para saber qué
// hace una función hoy, se lee su versión vigente aquí, en vez de buscar la
// última de sus migraciones. La foto no se ejecuta ni se edita: la escribe
// `pnpm foto` desde el catálogo de la base de prueba migrada, y
// pruebas/foto.test.ts falla si no coincide con las migraciones. Las
// migraciones siguen siendo la historia; la foto es su resultado.
//
// Lee el catálogo, no una lista escrita a mano: una tabla o una función nueva
// aparece sola. Deja fuera los esquemas de proveedor (su SQL es de otro, y el
// verificador ya los revisa) y lo que trae una extensión.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { BASES, type Base, RAIZ_DE_LA_BASE } from "./bases.ts";
import { type Consultar, ESQUEMAS_DE_PROVEEDOR } from "./verificador.ts";

/** Un texto por archivo: el nombre de cada esquema, y «roles». */
export type Foto = Map<string, string>;

/**
 * Donde vive la foto de cada base (plan del paso 7, D6): foto/ la de la base
 * pública y foto-gestion/ la del ERP. Cada una se escribe y se lee solo en la
 * suya.
 */
export function carpetaDeLaFoto(base: Base, raiz = RAIZ_DE_LA_BASE): URL {
  return pathToFileURL(`${raiz}${BASES[base].foto}/`);
}

/** El archivo de los roles, que no son de ningún esquema. */
const ROLES = "roles";

// Lo que trae una extensión (btree_gist, por ejemplo) no es nuestro.
const NO_DE_EXTENSION = (catalogo: string, oid: string) =>
  `not exists (select 1 from pg_catalog.pg_depend d where d.classid = '${catalogo}'::regclass and d.objid = ${oid} and d.deptype = 'e')`;

const lista = (filas: { l: string }[]) => filas.map((f) => f.l);

/**
 * Lee la base y devuelve su foto. `migrador` es el rol que migró la base:
 * en la foto se escribe «migrador», porque en cada base se llama distinto.
 */
export async function fotografiar(consultar: Consultar, migrador: string): Promise<Foto> {
  const proveedor = ESQUEMAS_DE_PROVEEDOR.map((e) => `'${e}'`).join(", ") || "''";
  const esquemas = await consultar<{
    nombre: string;
    comentario: string | null;
    acl: string;
    delMigrador: boolean;
  }>(`
    select n.nspname as nombre, pg_catalog.obj_description(n.oid, 'pg_namespace') as comentario,
           pg_catalog.pg_get_userbyid(n.nspowner) = '${migrador}' as "delMigrador",
           coalesce((select string_agg(coalesce(pg_catalog.pg_get_userbyid(nullif(x.grantee, 0)), 'public') || ': ' || x.privilege_type, ', '
                       order by coalesce(pg_catalog.pg_get_userbyid(nullif(x.grantee, 0)), 'public'), x.privilege_type)
                       from pg_catalog.aclexplode(n.nspacl) x
                      where x.grantee <> n.nspowner), 'nadie') as acl
      from pg_catalog.pg_namespace n
     where n.nspname not in ('pg_catalog', 'information_schema', ${proveedor})
       and n.nspname not like 'pg\\_%'
       and ${NO_DE_EXTENSION("pg_namespace", "n.oid")}
     order by n.nspname`);

  const foto: Foto = new Map();
  for (const e of esquemas) {
    const contenido = [
      ...(await tipos(consultar, e.nombre)),
      ...(await tablas(consultar, e.nombre)),
      ...(await vistas(consultar, e.nombre)),
      ...(await funciones(consultar, e.nombre)),
    ];
    // Un esquema que no crearon las migraciones (public) entra solo si algo
    // nuestro quedó en él.
    if (!e.delMigrador && contenido.length === 0) continue;
    const partes = [
      `-- La foto del esquema ${e.nombre}: cómo queda después de todas las migraciones.`,
      "-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).",
      "",
      `-- esquema ${e.nombre}${e.comentario ? `: ${e.comentario}` : ""}`,
      `-- permisos del esquema: ${e.acl}`,
      "",
      ...contenido,
    ];
    foto.set(e.nombre, sinMigrador(`${partes.join("\n").trimEnd()}\n`, migrador));
  }
  foto.set(ROLES, sinMigrador(await roles(consultar, migrador), migrador));
  return new Map([...foto].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function sinMigrador(texto: string, migrador: string): string {
  return texto.replaceAll(migrador, "migrador");
}

async function tipos(consultar: Consultar, esquema: string): Promise<string[]> {
  const filas = await consultar<{ l: string }>(`
    select case t.typtype
             when 'd' then '-- dominio ' || t.typname || ': ' || coalesce(pg_catalog.obj_description(t.oid, 'pg_type'), '') || E'\\n'
               || 'create domain ${esquema}.' || t.typname || ' as ' || pg_catalog.format_type(t.typbasetype, t.typtypmod)
               || case when t.typnotnull then ' not null' else '' end
               || coalesce(' default ' || t.typdefault, '')
               || coalesce((select string_agg(E'\\n  constraint ' || c.conname || ' ' || pg_catalog.pg_get_constraintdef(c.oid), '' order by c.conname)
                              from pg_catalog.pg_constraint c where c.contypid = t.oid), '') || ';'
             when 'e' then '-- enumerado ' || t.typname || ': ' || coalesce(pg_catalog.obj_description(t.oid, 'pg_type'), '') || E'\\n'
               || 'create type ${esquema}.' || t.typname || ' as enum ('
               || (select string_agg(pg_catalog.quote_literal(en.enumlabel), ', ' order by en.enumsortorder) from pg_catalog.pg_enum en where en.enumtypid = t.oid) || ');'
             else '-- tipo ' || t.typname || ': ' || coalesce(pg_catalog.obj_description(t.oid, 'pg_type'), '') || E'\\n'
               || 'create type ${esquema}.' || t.typname || ' as ('
               || (select string_agg(a.attname || ' ' || pg_catalog.format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum)
                     from pg_catalog.pg_attribute a where a.attrelid = t.typrelid and a.attnum > 0 and not a.attisdropped) || ');'
           end || E'\\n' as l
      from pg_catalog.pg_type t
      join pg_catalog.pg_namespace n on n.oid = t.typnamespace
      left join pg_catalog.pg_class r on r.oid = t.typrelid
     where n.nspname = '${esquema}'
       and (t.typtype in ('d', 'e') or (t.typtype = 'c' and r.relkind = 'c'))
       and ${NO_DE_EXTENSION("pg_type", "t.oid")}
     order by t.typname`);
  return lista(filas);
}

async function tablas(consultar: Consultar, esquema: string): Promise<string[]> {
  const registro = await consultar<{ hay: boolean }>(
    "select pg_catalog.to_regclass('nucleo.tabla_registrada') is not null as hay",
  );
  const clase = registro[0]?.hay
    ? "(select r.clase from nucleo.tabla_registrada r where r.esquema = n.nspname and r.tabla = c.relname)"
    : "null";
  const filas = await consultar<{
    oid: number;
    nombre: string;
    clase: string | null;
    comentario: string | null;
    rls: string;
  }>(`
    select c.oid, c.relname as nombre, ${clase} as clase,
           pg_catalog.obj_description(c.oid, 'pg_class') as comentario,
           case when c.relforcerowsecurity then 'forzada' when c.relrowsecurity then 'activa' else 'no' end as rls
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname = '${esquema}' and c.relkind in ('r', 'p')
       and ${NO_DE_EXTENSION("pg_class", "c.oid")}
     order by c.relname`);
  const salida: string[] = [];
  for (const t of filas) {
    const columnas = await consultar<{ d: string; c: string | null }>(`
      select a.attname || ' ' || pg_catalog.format_type(a.atttypid, a.atttypmod)
             || case when a.attnotnull then ' not null' else '' end
             || coalesce(case when a.attgenerated = 's' then ' generated always as (' || pg_catalog.pg_get_expr(d.adbin, d.adrelid) || ') stored'
                              else ' default ' || pg_catalog.pg_get_expr(d.adbin, d.adrelid) end, '')
             || case when a.attstattarget is not null and a.attstattarget >= 0 then ' (estadísticas ' || a.attstattarget || ')' else '' end as d,
             pg_catalog.col_description(a.attrelid, a.attnum) as c
        from pg_catalog.pg_attribute a
        left join pg_catalog.pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
       where a.attrelid = ${t.oid} and a.attnum > 0 and not a.attisdropped
       order by a.attnum`);
    const reglas = await consultar<{ l: string }>(`
      select '-- regla ' || conname || ': ' || pg_catalog.pg_get_constraintdef(oid) as l
        from pg_catalog.pg_constraint where conrelid = ${t.oid} order by conname`);
    const indices = await consultar<{ l: string }>(`
      select pg_catalog.pg_get_indexdef(i.indexrelid) || ';' as l
        from pg_catalog.pg_index i join pg_catalog.pg_class ic on ic.oid = i.indexrelid
       where i.indrelid = ${t.oid} order by ic.relname`);
    const disparadores = await consultar<{ l: string }>(`
      select pg_catalog.pg_get_triggerdef(oid) || ';' as l
        from pg_catalog.pg_trigger where tgrelid = ${t.oid} and not tgisinternal order by tgname`);
    const politicas = await consultar<{ l: string }>(`
      select '-- política ' || p.polname || ' (' || case p.polcmd when 'r' then 'select' when 'a' then 'insert' when 'w' then 'update' when 'd' then 'delete' else 'todo' end
             || case when p.polpermissive then '' else ', restrictiva' end || ')'
             || ' para ' || coalesce((select string_agg(case when r = 0 then 'public' else pg_catalog.pg_get_userbyid(r) end, ', ' order by case when r = 0 then 'public' else pg_catalog.pg_get_userbyid(r) end) from unnest(p.polroles) r), 'public')
             || coalesce(' usando ' || pg_catalog.pg_get_expr(p.polqual, p.polrelid), '')
             || coalesce(' revisando ' || pg_catalog.pg_get_expr(p.polwithcheck, p.polrelid), '') as l
        from pg_catalog.pg_policy p where p.polrelid = ${t.oid} order by p.polname`);
    const permisos = await consultar<{ l: string }>(`
      select '-- permisos de ' || coalesce(pg_catalog.pg_get_userbyid(nullif(x.grantee, 0)), 'public') || ': '
             || string_agg(x.privilege_type, ', ' order by x.privilege_type) as l
        from pg_catalog.pg_class c, pg_catalog.aclexplode(c.relacl) x
       where c.oid = ${t.oid} and x.grantee <> c.relowner
       group by x.grantee order by 1`);
    const permisosDeColumna = await consultar<{ l: string }>(`
      select '-- permisos de ' || coalesce(pg_catalog.pg_get_userbyid(nullif(x.grantee, 0)), 'public') || ' sobre ' || a.attname || ': '
             || string_agg(x.privilege_type, ', ' order by x.privilege_type) as l
        from pg_catalog.pg_attribute a, pg_catalog.aclexplode(a.attacl) x
       where a.attrelid = ${t.oid} and a.attacl is not null
       group by x.grantee, a.attname order by 1`);
    salida.push(
      `-- tabla ${esquema}.${t.nombre} (clase ${t.clase ?? "sin registrar"}; seguridad por fila: ${t.rls}): ${t.comentario ?? ""}`,
      `create table ${esquema}.${t.nombre} (`,
      columnas
        .map((c, i) => `  ${c.d}${i < columnas.length - 1 ? "," : ""}${c.c ? `  -- ${c.c}` : ""}`)
        .join("\n"),
      ");",
      ...lista(reglas),
      ...lista(indices),
      ...lista(disparadores),
      ...lista(politicas),
      ...(permisos.length > 0 ? lista(permisos) : ["-- permisos: solo su dueño"]),
      ...lista(permisosDeColumna),
      "",
    );
  }
  return salida;
}

async function vistas(consultar: Consultar, esquema: string): Promise<string[]> {
  const filas = await consultar<{ l: string }>(`
    select '-- vista ' || c.relname || ': ' || coalesce(pg_catalog.obj_description(c.oid, 'pg_class'), '') || E'\\n'
           || 'create ' || case c.relkind when 'm' then 'materialized ' else '' end || 'view ${esquema}.' || c.relname || ' as'
           || E'\\n' || pg_catalog.pg_get_viewdef(c.oid, true) || E'\\n' as l
      from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname = '${esquema}' and c.relkind in ('v', 'm')
       and ${NO_DE_EXTENSION("pg_class", "c.oid")}
     order by c.relname`);
  return lista(filas);
}

async function funciones(consultar: Consultar, esquema: string): Promise<string[]> {
  const filas = await consultar<{ l: string }>(`
    select '-- ' || coalesce(pg_catalog.obj_description(p.oid, 'pg_proc'), '') || E'\\n'
           || '-- dueño: ' || pg_catalog.pg_get_userbyid(p.proowner)
           || '; la ejecutan: ' || case when p.proacl is null then 'public (sin revocar)'
                else coalesce((select string_agg(coalesce(pg_catalog.pg_get_userbyid(nullif(x.grantee, 0)), 'public'), ', ' order by coalesce(pg_catalog.pg_get_userbyid(nullif(x.grantee, 0)), 'public'))
                                 from pg_catalog.aclexplode(p.proacl) x
                                where x.privilege_type = 'EXECUTE' and x.grantee <> p.proowner), 'solo su dueño') end
           || E'\\n' || pg_catalog.pg_get_functiondef(p.oid) || ';' || E'\\n' as l
      from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
     where n.nspname = '${esquema}' and p.prokind in ('f', 'p')
       and ${NO_DE_EXTENSION("pg_proc", "p.oid")}
     order by p.proname, pg_catalog.pg_get_function_identity_arguments(p.oid)`);
  return lista(filas);
}

async function roles(consultar: Consultar, migrador: string): Promise<string> {
  const filas = await consultar<{ l: string }>(`
    select '-- rol ' || r.rolname || coalesce(': ' || pg_catalog.shobj_description(r.oid, 'pg_authid'), '') || E'\\n'
           || 'create role ' || r.rolname || ' '
           || case when r.rolcanlogin then 'login' else 'nologin' end
           || case when r.rolinherit then ' inherit' else ' noinherit' end
           || case when r.rolbypassrls then ' bypassrls' else ' nobypassrls' end
           || case when r.rolcreaterole then ' createrole' else '' end
           || case when r.rolcreatedb then ' createdb' else '' end
           || case when r.rolconnlimit >= 0 then ' connection limit ' || r.rolconnlimit else '' end || ';'
           || coalesce((select string_agg(E'\\ngrant ' || pg_catalog.pg_get_userbyid(m.roleid) || ' to ' || r.rolname
                                          || case when m.admin_option then ' with admin option' else '' end, '' order by pg_catalog.pg_get_userbyid(m.roleid))
                          from pg_catalog.pg_auth_members m where m.member = r.oid), '')
           || E'\\n' as l
      from pg_catalog.pg_roles r
     where not r.rolsuper and r.rolname not like 'pg\\_%' and r.rolname <> '${migrador}'
     order by r.rolname`);
  const miembros = await consultar<{ l: string }>(`
    select 'grant ' || pg_catalog.pg_get_userbyid(m.roleid) || ' to ' || pg_catalog.pg_get_userbyid(m.member)
           || case when m.admin_option then ' with admin option' else '' end || ';' as l
      from pg_catalog.pg_auth_members m
     where pg_catalog.pg_get_userbyid(m.member) = '${migrador}'
     order by 1`);
  // Los permisos sobre la base misma: así se ve a quién le queda TEMPORARY (BD-05).
  const base = await consultar<{ l: string }>(`
    select 'grant ' || pg_catalog.string_agg(pg_catalog.lower(x.privilege_type), ', ' order by x.privilege_type)
           || ' on database to ' || case when x.grantee = 0 then 'public' else pg_catalog.pg_get_userbyid(x.grantee) end || ';' as l
      from pg_catalog.pg_database d
      cross join lateral pg_catalog.aclexplode(coalesce(d.datacl, pg_catalog.acldefault('d', d.datdba))) x
     where d.datname = pg_catalog.current_database()
       and (x.grantee = 0 or not exists (select 1 from pg_catalog.pg_roles r where r.oid = x.grantee and r.rolsuper))
     group by x.grantee
     order by 1`);
  return [
    "-- Los roles que crean las migraciones, con sus atributos y de quién heredan.",
    "-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).",
    "",
    ...lista(filas),
    "-- Lo que recibe el rol que migra:",
    ...(miembros.length > 0 ? lista(miembros) : ["-- nada"]),
    "",
    "-- Los permisos sobre la base:",
    ...(base.length > 0 ? lista(base) : ["-- nada"]),
    "",
  ].join("\n");
}

/** Lee la foto guardada. Si la carpeta no existe, la foto está vacía. */
export async function leerFoto(carpeta: URL): Promise<Foto> {
  const archivos = await readdir(carpeta).catch(() => [] as string[]);
  const foto: Foto = new Map();
  for (const archivo of archivos.filter((a) => a.endsWith(".sql")).sort()) {
    foto.set(archivo.slice(0, -".sql".length), await readFile(new URL(archivo, carpeta), "utf8"));
  }
  return foto;
}

/** Escribe la foto: un archivo por esquema, y quita el de un esquema que ya no existe. */
export async function escribirFoto(foto: Foto, carpeta: URL): Promise<void> {
  await mkdir(carpeta, { recursive: true });
  for (const archivo of await readdir(carpeta)) {
    if (archivo.endsWith(".sql") && !foto.has(archivo.slice(0, -".sql".length))) {
      await rm(new URL(archivo, carpeta));
    }
  }
  for (const [nombre, texto] of foto) await writeFile(new URL(`${nombre}.sql`, carpeta), texto);
}

/** Lo que no coincide entre la foto guardada y la de la base, un renglón por archivo. */
export function diferencias(guardada: Foto, actual: Foto): string[] {
  const rehacer = "; rehágala con `pnpm foto`";
  const nombres = [...new Set([...guardada.keys(), ...actual.keys()])].sort();
  const salida: string[] = [];
  for (const nombre of nombres) {
    const g = guardada.get(nombre);
    const a = actual.get(nombre);
    if (g === undefined) salida.push(`${nombre}: falta en la foto${rehacer}`);
    else if (a === undefined) salida.push(`${nombre}: sobra en la foto${rehacer}`);
    else if (g !== a) {
      const lg = g.split("\n");
      const la = a.split("\n");
      let i = 0;
      while (i < lg.length && i < la.length && lg[i] === la[i]) i++;
      salida.push(
        `${nombre}: la línea ${i + 1} no coincide (la foto dice «${lg[i] ?? ""}»; la base, «${la[i] ?? ""}»)${rehacer}`,
      );
    }
  }
  return salida;
}
