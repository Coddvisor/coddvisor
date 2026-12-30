-- R21 de Talento, solicitud 4, T59 (RF-TAL-16, RNF-PRO-05). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 22 y decisiones 14 y 25.
--
-- La comprobación con que el flujo de restaurar decide si sigue y si abre: qué
-- falta por volver a olvidar, qué perdió la lista de afuera y qué trae que no
-- puede ser suyo. Solo lee.
--
-- Errores propios: ninguno nuevo (CV420).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.olvidos_pendientes(p_lista jsonb, p_ultimo_olvido uuid, p_ultimo_acceso uuid)
returns table (tipo text, pendientes integer, perdidas integer, viejas integer)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_lista record;
  v_sin_olvidar text[];
  v_locales text[];
begin
  v_lista := empleo.leer_la_lista_de_olvidados(p_lista);
  if (p_ultimo_olvido is not null and pg_catalog.uuid_extract_version(p_ultimo_olvido) is distinct from 7)
     or (p_ultimo_acceso is not null and pg_catalog.uuid_extract_version(p_ultimo_acceso) is distinct from 7) then
    raise exception 'La última entrada de la copia no dice cuándo se anotó' using errcode = 'CV420';
  end if;

  -- Lo anotado como olvidado a lo que todavía le queda algo de antes de anotarlo.
  -- El límite es el milisegundo en que se anotó: los primeros 48 bits de su id.
  perform nucleo.abrir_puerta_sin_negocio('empleo.olvidos_pendientes');
  v_sin_olvidar := array(
    select o.resumen
      from control.olvido o
      join (select x.id, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(x.id::text, 'UTF8')), 'hex') as resumen
              from control.cuenta x) c on c.resumen = o.resumen
     where o.tipo = 'cuenta' and empleo.queda_algo_de(c.id, (pg_catalog.left(o.id::text, 13) || '-0000-0000-000000000000')::uuid));
  perform nucleo.cerrar_puerta();
  v_locales := array(select o.resumen from control.olvido o where o.tipo = 'local');
  v_sin_olvidar := v_sin_olvidar || array(select l.resumen from empleo.locales_de_la_lista(v_locales) l where not l.olvidado);

  return query
    with
    de_la_lista as (
      select l.id, l.tipo, l.resumen
        from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as l(id, tipo, resumen)),
    -- Un olvido se mide por su huella, que es única; un acceso, por su id: la
    -- misma membresía puede tener dos bajas (decisión 14).
    faltan as (
      select l.id, l.tipo
        from de_la_lista l
       where case when l.tipo in ('cuenta', 'local')
               then not exists (select 1 from control.olvido o where o.resumen = l.resumen)
               else not exists (select 1 from control.acceso_retirado a where a.id = l.id) end),
    -- Lo anotado después de cargar la copia (una migración que se vuelve a
    -- correr, lo que arrastra volver a olvidar) no es algo que la lista perdió.
    perdidas as (
      select o.id, o.tipo from control.olvido o
       where (p_ultimo_olvido is null or o.id <= p_ultimo_olvido)
         and not exists (select 1 from de_la_lista l where l.resumen = o.resumen)
      union all
      select a.id, a.tipo from control.acceso_retirado a
       where (p_ultimo_acceso is null or a.id <= p_ultimo_acceso)
         and not exists (select 1 from de_la_lista l where l.id = a.id)),
    -- Las tablas solo se anexan: lo anotado mucho antes de la última entrada de
    -- la copia tendría que estar en la copia. Los primeros 48 bits de un UUIDv7
    -- son los milisegundos en que nació; un día son 86 400 000.
    viejas as (
      select f.id, f.tipo
        from faltan f
       where ('0x' || pg_catalog.left(pg_catalog.replace(f.id::text, '-', ''), 12))::bigint
             < ('0x' || pg_catalog.left(pg_catalog.replace(
                  (case when f.tipo in ('cuenta', 'local') then p_ultimo_olvido else p_ultimo_acceso end)::text, '-', ''), 12))::bigint
               - 86400000)
    select t.tipo,
           ((select pg_catalog.count(*) from faltan f where f.tipo = t.tipo)
            + (select pg_catalog.count(*) from control.olvido o where o.tipo = t.tipo and o.resumen = any (v_sin_olvidar)))::integer,
           (select pg_catalog.count(*) from perdidas p where p.tipo = t.tipo)::integer,
           (select pg_catalog.count(*) from viejas v where v.tipo = t.tipo)::integer
      from pg_catalog.unnest(array['cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo']) with ordinality as t(tipo, orden)
     order by t.orden;
end
$$;
comment on function empleo.olvidos_pendientes(jsonb, uuid, uuid) is 'Qué falta por volver a olvidar después de restaurar una copia (RF-TAL-16, RNF-PRO-05), por tipo. Recibe la lista que vive fuera de la base, que rechaza entera si está mal (CV420), y el id de la última entrada de control.olvido y de control.acceso_retirado que tenía la copia como llegó, antes de migrar; vacíos, no se mide nada contra la copia. Pendientes: las entradas de la lista que su tabla no tiene, las cuentas anotadas a las que les queda algo en Talento de antes de anotarlas (no mira control.cuenta: quien es integrante de un negocio la conserva) y los locales anotados que siguen con sus datos. Con una sola, no se abre. Perdidas: lo que tenía la copia (o, sin copia, lo que tiene la base) y la lista no trae. Viejas: las entradas de la lista anotadas más de un día antes de la última de la copia y que la copia no tiene, que son de una lista alterada o equivocada: se mira antes de volver a olvidar, que las anotaría. Devuelve solo cuántas, nunca de quién. Quien volvió a tener un acceso después de perderlo no está pendiente. No cambia nada. La ejecuta solo el rol del flujo de restaurar.';
select nucleo.preparar_puerta('empleo.olvidos_pendientes(jsonb, uuid, uuid)');
