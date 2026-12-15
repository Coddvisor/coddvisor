-- pg-boss se va (R9 de Talento, solicitud 2, T18; plan de R9, decisión 6).
-- Los trabajos de fondo pasaron a la cola de la base (pgmq y el esquema
-- cola, 20261226090000_pgmq.sql y 20261226100000_cola.sql), y el proceso de
-- pg-boss ya no existe. Su esquema, trabajos, queda vacío de uso: se quita.
--
-- Lo que no se toca:
--   - 20261211100000_trabajos.sql, sellada: el candado la sigue reconociendo
--     por su lista histórica (MIGRACIONES_DE_PROVEEDOR, candado.ts).
--   - El rol coddvisor_trabajos, que usan las funciones empleo.trabajo_*
--     (CV083) y la cola de la base.
--
-- Ninguna base real tiene trabajos de pg-boss: el monorepo todavía no migró
-- ninguna (plan de R9, decisión 6).
--
-- contraer: se quita el esquema trabajos de pg-boss, con todo lo suyo (sus tablas, su tipo, sus funciones y sus permisos); nada fuera de él depende de él, y si algo dependiera, la migración se niega antes de quitarlo (sin-pg-boss.test.ts).
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Antes de quitarlo: si algo de fuera de trabajos depende de algo suyo (una
-- base que se apartó de la cadena), cascade se lo llevaría en silencio. Se
-- niega y dice qué (lo encontró el revisor de la base en T18). Cuenta también
-- lo que depende desde pg_type: un dominio de fuera sobre trabajos.job_state se
-- iría con el cascade, y su columna con él. Los tipos propios de trabajos (sus
-- arreglos y los de sus tablas) ya están en «dentro» y no cuentan.
do $$
declare
  v_ajenas text;
begin
  with t as (select oid from pg_catalog.pg_namespace where nspname = 'trabajos'),
  dentro as (
    select 'pg_catalog.pg_class'::pg_catalog.regclass as cl, c.oid from pg_catalog.pg_class c, t where c.relnamespace = t.oid
    union all select 'pg_catalog.pg_type'::pg_catalog.regclass, y.oid from pg_catalog.pg_type y, t where y.typnamespace = t.oid
    union all select 'pg_catalog.pg_proc'::pg_catalog.regclass, p.oid from pg_catalog.pg_proc p, t where p.pronamespace = t.oid
    union all select 'pg_catalog.pg_namespace'::pg_catalog.regclass, t.oid from t)
  select pg_catalog.string_agg(pg_catalog.pg_describe_object(d.classid, d.objid, d.objsubid), ', ')
    into v_ajenas
    from pg_catalog.pg_depend d join dentro on dentro.cl = d.refclassid and dentro.oid = d.refobjid
   where not exists (select 1 from dentro x where x.cl = d.classid and x.oid = d.objid)
     and not (d.classid = 'pg_catalog.pg_class'::pg_catalog.regclass and exists (
           select 1 from pg_catalog.pg_class c, t
            where c.oid = d.objid and (c.relnamespace = t.oid or c.relnamespace = 'pg_toast'::pg_catalog.regnamespace)))
     -- Lo que cuelga de una tabla de trabajos (su llave, su valor por defecto,
     -- su disparador, su regla) se va con la tabla y no cuenta. Se decide por la
     -- tabla de la que cuelga, nunca por el texto de su nombre.
     and not exists (
           select 1 from pg_catalog.pg_class c, t
            where c.relnamespace = t.oid
              and ((d.classid = 'pg_catalog.pg_constraint'::pg_catalog.regclass
                    and c.oid = (select k.conrelid from pg_catalog.pg_constraint k where k.oid = d.objid))
                or (d.classid = 'pg_catalog.pg_attrdef'::pg_catalog.regclass
                    and c.oid = (select a.adrelid from pg_catalog.pg_attrdef a where a.oid = d.objid))
                or (d.classid = 'pg_catalog.pg_trigger'::pg_catalog.regclass
                    and c.oid = (select g.tgrelid from pg_catalog.pg_trigger g where g.oid = d.objid))
                or (d.classid = 'pg_catalog.pg_rewrite'::pg_catalog.regclass
                    and c.oid = (select r.ev_class from pg_catalog.pg_rewrite r where r.oid = d.objid))));
  if v_ajenas is not null then
    raise exception 'No se quita el esquema trabajos: depende de él %', v_ajenas
      using errcode = '2BP01';
  end if;
end
$$;

drop schema if exists trabajos cascade;
