// El verificador: recorre el catálogo de PostgreSQL y dice qué rompe las reglas
// de arquitectura/bases/02-base-de-datos.md. Lee el catálogo, no una lista
// escrita a mano: una tabla nueva queda revisada sin tocar este archivo.
//
// Hoy revisa lo que la primera migración ya puede romper. Crece con cada regla
// que se vuelve posible romper (tbls y Squawk llegan con PostgreSQL en Docker).

/** Hace una consulta y devuelve sus filas. */
export type Consultar = <T>(sql: string) => Promise<T[]>;

// Los esquemas del propio PostgreSQL. Los de Supabase (auth, storage y los
// demás) se suman aquí cuando las pruebas corran contra su imagen.
const DEL_MOTOR = `n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg\\_%'`;

/** Cada falta en una línea: «dónde: qué regla rompe». Vacío si no hay ninguna. */
export async function revisarCatalogo(consultar: Consultar): Promise<string[]> {
  const faltas: string[] = [];
  const decir = (filas: { donde: string }[], regla: string) => {
    for (const f of filas) faltas.push(`${f.donde}: ${regla}`);
  };

  // BD-01: cada tabla vive en el esquema de su módulo y pasó por preparar_tabla.
  decir(
    await consultar(`select n.nspname || '.' || c.relname as donde from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p') and n.nspname = 'public'`),
    "vive en public; cada tabla va en el esquema de su módulo",
  );
  for (const f of await consultar<{
    donde: string;
  }>(`select n.nspname || '.' || c.relname as donde from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p') and ${DEL_MOTOR} and n.nspname <> 'public'
        and not exists (select 1 from nucleo.tabla_registrada t where t.esquema = n.nspname and t.tabla = c.relname)`)) {
    faltas.push(`${f.donde} no está registrada: toda tabla pasa por nucleo.preparar_tabla`);
  }

  // BD-07: ningún número con decimales vive fuera de un dominio del núcleo.
  decir(
    await consultar(`select n.nspname || '.' || c.relname || '.' || a.attname as donde
      from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      join pg_type t on t.oid = a.atttypid
      join pg_namespace tn on tn.oid = t.typnamespace
      where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and ${DEL_MOTOR}
        and (a.atttypid in ('numeric'::regtype, 'real'::regtype, 'double precision'::regtype, 'money'::regtype)
          or (t.typtype = 'd' and t.typbasetype = 'numeric'::regtype and tn.nspname <> 'nucleo'))`),
    "es un número con decimales fuera de un dominio del núcleo",
  );

  // BD-07 y RNF-INT-03: cada importe tiene su check de la moneda y su clave hacia nucleo.moneda.
  decir(
    await consultar(`select n.nspname || '.' || c.relname || '.' || a.attname as donde
      from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p')
        and a.atttypid = 'nucleo.importe'::regtype
        and (not exists (select 1 from pg_constraint k where k.conrelid = c.oid and k.contype = 'c'
                          and k.conname = c.relname || '_' || a.attname || '_en_su_moneda')
          or not exists (select 1 from pg_constraint k where k.conrelid = c.oid and k.contype = 'f'
                          and k.confrelid = 'nucleo.moneda'::regclass and k.confupdtype = 'r' and k.confdeltype = 'r'))`),
    "es un importe sin su moneda: la tabla no pasó por nucleo.preparar_tabla",
  );

  // BD-13: todo tiene comentario.
  decir(
    await consultar(`select 'esquema ' || n.nspname as donde from pg_namespace n
        where ${DEL_MOTOR} and n.nspname <> 'public' and obj_description(n.oid, 'pg_namespace') is null
      union all
      select n.nspname || '.' || c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p', 'v', 'm') and ${DEL_MOTOR} and obj_description(c.oid, 'pg_class') is null
      union all
      select n.nspname || '.' || c.relname || '.' || a.attname from pg_attribute a
        join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
        where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and ${DEL_MOTOR}
          and col_description(c.oid, a.attnum) is null
      union all
      select n.nspname || '.' || p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where ${DEL_MOTOR} and obj_description(p.oid, 'pg_proc') is null
      union all
      select n.nspname || '.' || t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace
        where t.typtype = 'd' and ${DEL_MOTOR} and obj_description(t.oid, 'pg_type') is null
      order by 1`),
    "no tiene comentario",
  );

  // BD-05: toda función fija su search_path y nadie la ejecuta sin permiso con nombre.
  decir(
    await consultar(`select n.nspname || '.' || p.proname as donde from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where ${DEL_MOTOR} and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) x where x like 'search\\_path=%')`),
    "no fija su search_path",
  );
  decir(
    await consultar(`select n.nspname || '.' || p.proname as donde from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where ${DEL_MOTOR} and (p.proacl is null
        or exists (select 1 from aclexplode(p.proacl) x where x.grantee = 0 and x.privilege_type = 'EXECUTE'))`),
    "la puede ejecutar cualquiera (PUBLIC)",
  );

  // BD-05: los roles de la aplicación no saltan la seguridad por fila, no entran solos y no son dueños de nada.
  decir(
    await consultar(`select rolname as donde from pg_roles
      where rolname like 'coddvisor\\_%' and (rolsuper or rolbypassrls or rolcanlogin or rolcreaterole or rolcreatedb)`),
    "es un rol de la aplicación con permisos de más",
  );
  decir(
    await consultar(`select r.rolname || ' es dueño de ' || n.nspname || '.' || c.relname as donde from pg_class c
      join pg_namespace n on n.oid = c.relnamespace join pg_roles r on r.oid = c.relowner
      where r.rolname like 'coddvisor\\_%'`),
    "un rol de la aplicación no es dueño de nada",
  );

  return faltas;
}
