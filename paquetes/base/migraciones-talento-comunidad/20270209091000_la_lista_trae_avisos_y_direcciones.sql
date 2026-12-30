-- R21 de Talento, solicitud 11, T110 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, filas 39 y 41.
--
-- La lista de afuera trae también los avisos que el equipo retiró y las
-- direcciones que dejó de dar por verificadas.
--
-- reemplaza: empleo.leer_la_lista_de_olvidados(jsonb), de 20270201215000_volver_a_olvidar.sql. Mismo cuerpo; acepta los tipos aviso y direccion, cada uno solo con su forma de quedar, como la tabla.
--
-- Errores propios: ninguno nuevo (CV420).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create or replace function empleo.leer_la_lista_de_olvidados(
    p_lista jsonb, out ids uuid[], out tipos text[], out resumenes text[], out como_quedaron text[], out dias date[])
language plpgsql stable
set search_path = pg_catalog, pg_temp
as $$
declare
  v_mala record;
begin
  if p_lista is null or pg_catalog.jsonb_typeof(p_lista) <> 'array' then
    raise exception 'La lista de olvidados no es una lista' using errcode = 'CV420';
  end if;
  -- Qué le falta a la primera entrada que está mal. El error dice cuál es por su
  -- lugar en la lista, nunca su huella: es un dato personal.
  select e.lugar, e.falta into v_mala
    from (select l.lugar,
                 case
                   when pg_catalog.jsonb_typeof(l.x) <> 'object' then 'todo'
                   when pg_catalog.jsonb_typeof(l.x -> 'id') is distinct from 'string'
                     or not pg_catalog.pg_input_is_valid(l.x ->> 'id', 'uuid') then 'id'
                   -- El id dice cuándo se anotó: es un UUIDv7.
                   when pg_catalog.uuid_extract_version((l.x ->> 'id')::uuid) is distinct from 7 then 'id'
                   when pg_catalog.jsonb_typeof(l.x -> 'huella') is distinct from 'string'
                     or l.x ->> 'huella' !~ '^[0-9a-f]{64}$' then 'huella'
                   when pg_catalog.jsonb_typeof(l.x -> 'dia') is distinct from 'string'
                     or l.x ->> 'dia' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
                     or not pg_catalog.pg_input_is_valid(l.x ->> 'dia', 'date') then 'día'
                   when coalesce(l.x ->> 'tipo', '')
                     not in ('cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion') then 'tipo'
                   -- Un olvido no dice cómo quedó; un acceso, lo de su tipo: las
                   -- mismas formas que acceso_retirado_como_quedo_de_su_tipo.
                   when not case l.x ->> 'tipo'
                     when 'membresia' then coalesce(l.x ->> 'como_quedo', '') in ('suspendida', 'de_baja', 'sin_rol')
                     when 'equipo' then coalesce(l.x ->> 'como_quedo', '') = 'cerrado'
                     when 'postulacion' then coalesce(l.x ->> 'como_quedo', '') = 'retirada'
                     when 'entrevista' then coalesce(l.x ->> 'como_quedo', '')
                       in ('cancelada_por_persona', 'cancelada_por_negocio', 'cancelada_por_coddvisor')
                     when 'bloqueo' then coalesce(l.x ->> 'como_quedo', '') = 'bloqueado'
                     when 'aviso' then coalesce(l.x ->> 'como_quedo', '') = 'retirado'
                     when 'direccion' then coalesce(l.x ->> 'como_quedo', '') = 'revocada'
                     else l.x ->> 'como_quedo' is null end then 'cómo quedó'
                 end as falta
            from pg_catalog.jsonb_array_elements(p_lista) with ordinality as l(x, lugar)) e
   where e.falta is not null
   order by e.lugar
   limit 1;
  if found then
    raise exception 'La entrada % de la lista de olvidados está mal: %', v_mala.lugar, v_mala.falta using errcode = 'CV420';
  end if;
  select coalesce(pg_catalog.array_agg(l.id order by l.id), '{}'), coalesce(pg_catalog.array_agg(l.tipo order by l.id), '{}'),
         coalesce(pg_catalog.array_agg(l.huella order by l.id), '{}'),
         coalesce(pg_catalog.array_agg(l.como_quedo order by l.id), '{}'),
         coalesce(pg_catalog.array_agg(l.dia order by l.id), '{}')
    into ids, tipos, resumenes, como_quedaron, dias
    from pg_catalog.jsonb_to_recordset(p_lista) as l(id uuid, tipo text, huella text, como_quedo text, dia date);
  if pg_catalog.cardinality(ids) <> (select pg_catalog.count(distinct x.id) from pg_catalog.unnest(ids) as x(id)) then
    raise exception 'La lista de olvidados repite una entrada' using errcode = 'CV420';
  end if;
  -- Lo anotado no cambia: la misma entrada con otros datos es una lista alterada.
  if exists (select 1 from rows from (pg_catalog.unnest(ids), pg_catalog.unnest(tipos), pg_catalog.unnest(resumenes),
                                       pg_catalog.unnest(como_quedaron), pg_catalog.unnest(dias)) as l(id, tipo, resumen, como_quedo, dia)
               join (select o.id, o.tipo, o.resumen, null as como_quedo, (o.olvidado_en at time zone 'UTC')::date as dia
                       from control.olvido o
                     union all
                     select a.id, a.tipo, a.resumen, a.como_quedo, a.fecha_de_retiro from control.acceso_retirado a) x on x.id = l.id
              where (x.tipo, x.resumen, x.como_quedo, x.dia) is distinct from (l.tipo, l.resumen, l.como_quedo, l.dia)) then
    raise exception 'La lista de olvidados dice otra cosa que lo anotado en una entrada' using errcode = 'CV420';
  end if;
end
$$;

-- La función no cambia: ya trae todo control.acceso_retirado.
comment on function empleo.lista_de_olvidados() is 'La lista que se guarda fuera de la base para poder volver a olvidar después de restaurar una copia (RF-TAL-16, RNF-PRO-05): cada olvido (cuenta o local) y cada acceso retirado (membresia, equipo, postulacion, entrevista, bloqueo, aviso o direccion), con el id de su entrada, la huella de lo olvidado, cómo quedó (solo en los accesos) y el día en UTC, en el orden en que se anotaron. Es la forma que recibe empleo.volver_a_olvidar. La huella es un dato personal seudónimo. La ejecuta solo el rol del flujo, coddvisor_olvidos.';
