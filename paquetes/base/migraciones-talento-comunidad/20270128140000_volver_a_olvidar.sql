-- R21 de Talento, solicitud 4, T50 y T51 (RF-TAL-16, RNF-SEG-04). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 22 y decisiones 14 y 16.
--
-- Una copia de la base devuelve lo que se borró después de tomarla. Con la lista
-- que vive afuera, empleo.volver_a_olvidar olvida otra vez a quien ya lo había
-- pedido, con el mismo núcleo que olvidar, y lo anota con el mismo id y el mismo
-- día que trae la lista.
--
-- Error propio: CV420, la lista no se puede leer o contradice lo anotado. No se
-- aplica nada.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La lista de afuera
-- ---------------------------------------------------------------------------
create function empleo.leer_la_lista_de_olvidados(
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
                   when coalesce(l.x ->> 'tipo', '') not in ('cuenta', 'local') then 'tipo'
                   when l.x ->> 'como_quedo' is not null then 'cómo quedó'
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
  if exists (select 1 from rows from (pg_catalog.unnest(ids), pg_catalog.unnest(tipos), pg_catalog.unnest(resumenes), pg_catalog.unnest(dias)) as l(id, tipo, resumen, dia)
               join control.olvido o on o.id = l.id
              where (o.tipo, o.resumen, (o.olvidado_en at time zone 'UTC')::date) is distinct from (l.tipo, l.resumen, l.dia)) then
    raise exception 'La lista de olvidados dice otra cosa que lo anotado en una entrada' using errcode = 'CV420';
  end if;
end
$$;
comment on function empleo.leer_la_lista_de_olvidados(jsonb) is 'La lista que vive fuera de la base (RF-TAL-16), en el orden del id de sus entradas: una lista de {id, tipo, huella, como_quedo, dia}. La rechaza entera (CV420) si una entrada no tiene un id que diga cuándo se anotó (UUIDv7), un tipo conocido, una huella de 64 letras o un día que sea fecha; si repite un id; o si trae con otros datos una entrada que la base ya tiene. El error dice el lugar de la entrada, nunca su huella. La usan empleo.volver_a_olvidar y empleo.olvidos_pendientes.';
revoke execute on function empleo.leer_la_lista_de_olvidados(jsonb) from public;
grant execute on function empleo.leer_la_lista_de_olvidados(jsonb) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Si a una persona le queda algo en Talento
-- ---------------------------------------------------------------------------
create function empleo.queda_algo_de(p_cuenta uuid, p_antes_de timestamptz) returns boolean
language sql stable
set search_path = pg_catalog, pg_temp
as $$
  select exists (select 1 from empleo.perfil_postulante x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.postulacion x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.postulacion_evento x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.entrevista x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.mensaje x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.celular_visto x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.silencio x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.bloqueo x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.operacion_de_persona x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from empleo.terminos_aceptados x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from control.reporte_de_aviso x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from control.reporte_contado_de_cuenta x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
      or exists (select 1 from control.mensaje_a_coddvisor x where x.cuenta_id = p_cuenta and x.creado_en < p_antes_de)
$$;
comment on function empleo.queda_algo_de(uuid, timestamptz) is 'Si algo de Talento guardado antes de ese momento todavía nombra a esa cuenta (RF-TAL-16): su perfil, sus postulaciones con lo que cuelga de ellas, sus bloqueos, sus operaciones, los términos que aceptó, sus reportes y lo que le escribió a Coddvisor. No mira control.cuenta: quien es integrante de un negocio la conserva al olvidarse. Lo que guardó después de olvidarse no cuenta, porque puede volver a usar Talento. Pide la puerta sin negocio abierta: sin ella no ve nada. Una tabla nueva con la cuenta de una persona se suma aquí: lo exige volver-a-olvidar.test.ts.';
revoke execute on function empleo.queda_algo_de(uuid, timestamptz) from public;
grant execute on function empleo.queda_algo_de(uuid, timestamptz) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- De qué negocio es cada local de la lista
-- ---------------------------------------------------------------------------
create function empleo.locales_de_la_lista(p_resumenes text[])
returns table (resumen text, negocio uuid, local_id uuid, olvidado boolean)
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_negocio uuid;
begin
  if pg_catalog.cardinality(p_resumenes) = 0 then
    return;
  end if;
  -- El local solo se ve con su negocio firmado, y la huella no dice de cuál es:
  -- se mira en todos. Los negocios salen de control.membresia_de_cuenta, que no
  -- tiene seguridad por fila: todo negocio nace con la membresía de quien lo abre.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in select distinct m.negocio_id from control.membresia_de_cuenta m order by m.negocio_id loop
    perform nucleo.firmar_contexto(v_negocio, null);
    return query
      select h.resumen, v_negocio, h.id, h.olvidado
        from (select l.id, l.olvidado_en is not null as olvidado,
                     pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(l.id::text, 'UTF8')), 'hex') as resumen
                from nucleo.establecimiento l where l.tenant_id = v_negocio) h
       where h.resumen = any (p_resumenes);
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
end
$$;
comment on function empleo.locales_de_la_lista(text[]) is 'De qué negocio es cada local cuya huella trae la lista (RF-TAL-16), y si ya está olvidado. Mira el local de cada negocio con ese negocio firmado, sin cuenta, y vuelve al contexto de quien llamó: tarda lo que tarda en pasar por todos los negocios, y solo se usa al restaurar una copia. Un local que la copia no tiene no sale.';
revoke execute on function empleo.locales_de_la_lista(text[]) from public;
grant execute on function empleo.locales_de_la_lista(text[]) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Volver a olvidar
-- ---------------------------------------------------------------------------
create function empleo.volver_a_olvidar(p_lista jsonb)
returns table (tipo text, aplicadas integer, ya_estaban integer, no_existian integer, del_principal integer)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_lista record;
  v_nuevas uuid[];
  v_entrada record;
  v_lugar uuid;
  v_caso text;
  v_local record;
  v_ids uuid[] := '{}';
  v_casos text[] := '{}';
begin
  v_lista := empleo.leer_la_lista_de_olvidados(p_lista);
  -- Se anota antes de olvidar, con el id y el día de la lista: lo que olvida
  -- ya no anota otra vez. Si algo de abajo falla, tampoco queda anotado.
  with anotadas as (
    insert into control.olvido (id, tipo, resumen, olvidado_en)
      select l.id, l.tipo, l.resumen, l.dia::timestamp at time zone 'UTC'
        from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, dia)
       order by l.id
      on conflict (resumen) do nothing
      returning control.olvido.id)
  select coalesce(pg_catalog.array_agg(a.id), '{}') into v_nuevas from anotadas a;

  for v_entrada in
    select l.id, l.dia, c.id as cuenta
      from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, dia)
      left join (select x.id, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(x.id::text, 'UTF8')), 'hex') as resumen
                   from control.cuenta x) c on c.resumen = l.resumen
     where l.id = any (v_nuevas) and l.tipo = 'cuenta'
     order by l.id
  loop
    if v_entrada.cuenta is null then
      v_caso := 'no_existia';
    else
      -- Ya estaba, si no le queda nada en Talento y su cuenta está vacía o es de
      -- quien es o fue integrante de un negocio, que la conserva.
      perform nucleo.abrir_puerta_sin_negocio('empleo.volver_a_olvidar');
      v_caso := case
        when empleo.queda_algo_de(v_entrada.cuenta, 'infinity') then 'aplicada'
        when exists (select 1 from control.cuenta c where c.id = v_entrada.cuenta and c.estado <> 'eliminado')
             and not exists (select 1 from control.membresia_de_cuenta m where m.cuenta_id = v_entrada.cuenta
                               and m.situacion_de_la_membresia in ('activa', 'suspendida', 'de_baja')) then 'aplicada'
        else 'ya_estaba' end;
      perform nucleo.cerrar_puerta();
      -- Un lugar del equipo vigente en la copia ya se había cerrado antes de
      -- olvidarla (CV072): se cierra el día en que lo pidió, o antes de hoy.
      for v_lugar in
        select e.id from control.equipo_coddvisor e
         where e.cuenta_id = v_entrada.cuenta and e.estado = 'activo'
           and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)
         order by e.id
      loop
        perform identidad.cerrar_lugar_del_equipo_de(v_lugar,
          least(v_entrada.dia, (pg_catalog.now() at time zone 'UTC')::date));
      end loop;
      perform empleo.olvidar_persona_de(v_entrada.cuenta, false);
    end if;
    v_ids := v_ids || v_entrada.id;
    v_casos := v_casos || v_caso;
  end loop;

  -- El local, con lo que Talento hace al olvidarlo: cierra sus avisos, cancela
  -- sus citas y vacía lo suyo (empleo.al_olvidar_un_local).
  for v_local in
    select n.id, x.negocio, x.local_id
      from (select l.id, l.resumen
              from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as l(id, tipo, resumen)
             where l.id = any (v_nuevas) and l.tipo = 'local') n
      left join empleo.locales_de_la_lista(array(
          select l.resumen
            from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as l(id, tipo, resumen)
           where l.id = any (v_nuevas) and l.tipo = 'local')) x on x.resumen = n.resumen
     order by n.id
  loop
    v_ids := v_ids || v_local.id;
    v_casos := v_casos || case
      when v_local.local_id is null then 'no_existia'
      when identidad.olvidar_local_de(v_local.negocio, v_local.local_id) then 'aplicada'
      else 'ya_estaba' end;
  end loop;

  return query
    select t.tipo,
           pg_catalog.count(*) filter (where h.caso = 'aplicada')::integer,
           pg_catalog.count(*) filter (where l.id is not null and coalesce(h.caso, 'ya_estaba') = 'ya_estaba')::integer,
           pg_catalog.count(*) filter (where h.caso = 'no_existia')::integer,
           pg_catalog.count(*) filter (where h.caso = 'del_principal')::integer
      from pg_catalog.unnest(array['cuenta', 'local']) with ordinality as t(tipo, orden)
      left join rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos)) as l(id, tipo) on l.tipo = t.tipo
      left join rows from (pg_catalog.unnest(v_ids), pg_catalog.unnest(v_casos)) as h(id, caso) on h.id = l.id
     group by t.tipo, t.orden
     order by t.orden;
end
$$;
comment on function empleo.volver_a_olvidar(jsonb) is 'Vuelve a olvidar, después de restaurar una copia de la base, lo que se olvidó después de tomarla (RF-TAL-16, RNF-SEG-04). Recibe la lista que vive fuera de la base y la rechaza entera si está mal (CV420). A cada cuenta cuya huella control.olvido no tiene la olvida con empleo.olvidar_persona_de, y si la copia le devolvió un lugar del equipo de Coddvisor, lo cierra antes. A cada local, con identidad.olvidar_local_de. Anota cada entrada con su mismo id y el día que trae la lista, la haya olvidado o no. Devuelve, por tipo, cuántas aplicó, cuántas ya estaban y cuántas no existían en la copia. Todo ocurre o nada ocurre, y repetirla no cambia nada. La ejecuta solo el rol del flujo de restaurar.';
select nucleo.preparar_puerta('empleo.volver_a_olvidar(jsonb)');
grant execute on function identidad.olvidar_local_de(uuid, uuid) to coddvisor_puertas_empleo;
