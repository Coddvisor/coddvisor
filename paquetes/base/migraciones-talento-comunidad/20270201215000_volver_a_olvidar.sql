-- R21 de Talento, solicitud 4, T50, T51 y T58 (RF-TAL-16, RNF-SEG-04). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 22 y decisiones 14, 16 y 25.
--
-- Una copia de la base devuelve lo que se borró y el acceso que se quitó después
-- de tomarla. Con la lista que vive afuera, empleo.volver_a_olvidar vuelve a
-- quitar cada acceso y olvida otra vez a quien ya lo había pedido, cada cosa con
-- el mismo núcleo que usa su puerta, y lo anota con el mismo id y el mismo día
-- que trae la lista.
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
                   when coalesce(l.x ->> 'tipo', '')
                     not in ('cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo') then 'tipo'
                   -- Un olvido no dice cómo quedó; un acceso, lo de su tipo: las
                   -- mismas formas que acceso_retirado_como_quedo_de_su_tipo.
                   when not case l.x ->> 'tipo'
                     when 'membresia' then coalesce(l.x ->> 'como_quedo', '') in ('suspendida', 'de_baja', 'sin_rol')
                     when 'equipo' then coalesce(l.x ->> 'como_quedo', '') = 'cerrado'
                     when 'postulacion' then coalesce(l.x ->> 'como_quedo', '') = 'retirada'
                     when 'entrevista' then coalesce(l.x ->> 'como_quedo', '')
                       in ('cancelada_por_persona', 'cancelada_por_negocio', 'cancelada_por_coddvisor')
                     when 'bloqueo' then coalesce(l.x ->> 'como_quedo', '') = 'bloqueado'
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
comment on function empleo.leer_la_lista_de_olvidados(jsonb) is 'La lista que vive fuera de la base (RF-TAL-16), en el orden del id de sus entradas: una lista de {id, tipo, huella, como_quedo, dia}. La rechaza entera (CV420) si una entrada no tiene un id que diga cuándo se anotó (UUIDv7), un tipo conocido con el cómo quedó de su tipo (vacío, en un olvido), una huella de 64 letras o un día que sea fecha; si repite un id; o si trae con otros datos una entrada que la base ya tiene. El error dice el lugar de la entrada, nunca su huella. La usan empleo.volver_a_olvidar y empleo.olvidos_pendientes.';
revoke execute on function empleo.leer_la_lista_de_olvidados(jsonb) from public;
grant execute on function empleo.leer_la_lista_de_olvidados(jsonb) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Si a una persona le queda algo en Talento
-- ---------------------------------------------------------------------------
create function empleo.queda_algo_de(p_cuenta uuid, p_antes_de uuid) returns boolean
language sql stable
set search_path = pg_catalog, pg_temp
as $$
  select exists (select 1 from empleo.perfil_postulante x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion_evento x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.entrevista x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.mensaje x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.celular_visto x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.silencio x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.bloqueo x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.operacion_de_persona x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.terminos_aceptados x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_de_aviso x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_contado_de_cuenta x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.mensaje_a_coddvisor x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
$$;
comment on function empleo.queda_algo_de(uuid, uuid) is 'Si algo de Talento guardado antes que ese id todavía nombra a esa cuenta (RF-TAL-16): su perfil, sus postulaciones con lo que cuelga de ellas, sus bloqueos, sus operaciones, los términos que aceptó, sus reportes y lo que le escribió a Coddvisor. No mira control.cuenta: quien es integrante de un negocio la conserva al olvidarse. Lo que guardó después de olvidarse no cuenta, porque puede volver a usar Talento. Se mide por el id, un UUIDv7 que nace al guardar, y no por creado_en, que es cuando empezó la transacción: una que empezó antes de olvidarla y guardó después, con su turno, parecería anterior para siempre. Pide la puerta sin negocio abierta: sin ella no ve nada. Una tabla nueva con la cuenta de una persona se suma aquí: lo exige volver-a-olvidar.test.ts.';
revoke execute on function empleo.queda_algo_de(uuid, uuid) from public;
grant execute on function empleo.queda_algo_de(uuid, uuid) to coddvisor_puertas_empleo;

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
-- Qué fila de la copia es cada acceso de la lista
-- ---------------------------------------------------------------------------
create function empleo.filas_de_la_lista(p_tipo text, p_resumenes text[])
returns table (resumen text, fila uuid, negocio uuid, cuenta uuid)
language sql stable
set search_path = pg_catalog, pg_temp
as $$
  -- Con join y no con = any: así se arma una tabla de las huellas buscadas, en
  -- vez de comparar cada fila con cada una.
  select h.resumen, h.fila, h.negocio, h.cuenta
    from (select distinct b.resumen from pg_catalog.unnest(p_resumenes) as b(resumen)) b
    join (select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(x.fila::text, 'UTF8')), 'hex') as resumen, x.*
            from (select m.membresia_id as fila, m.negocio_id as negocio, m.cuenta_id as cuenta
                    from control.membresia_de_cuenta m where p_tipo = 'membresia'
                  union all
                  select e.id, null, e.cuenta_id from control.equipo_coddvisor e where p_tipo = 'equipo'
                  union all
                  -- El bloqueo se anota con cada postulación de la persona a ese negocio.
                  select p.id, p.negocio_id, p.cuenta_id from empleo.postulacion p where p_tipo in ('postulacion', 'bloqueo')
                  union all
                  select c.id, c.negocio_id, c.cuenta_id from empleo.entrevista c where p_tipo = 'entrevista') x
           where pg_catalog.cardinality(p_resumenes) > 0) h on h.resumen = b.resumen
$$;
comment on function empleo.filas_de_la_lista(text, text[]) is 'Qué fila de la base es cada huella de la lista de accesos retirados de ese tipo (RF-TAL-16), con su negocio y su cuenta. La cuenta de una postulación o una entrevista ya olvidada sale vacía. Una fila que la copia no tiene no sale. Calcula la huella de todas las filas de su tabla, una vez por tipo y solo si hay huellas que buscar. Pide la puerta sin negocio abierta: sin ella no ve las postulaciones ni las entrevistas.';
revoke execute on function empleo.filas_de_la_lista(text, text[]) from public;
grant execute on function empleo.filas_de_la_lista(text, text[]) to coddvisor_puertas_empleo;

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
  v_accesos jsonb := '[]';
  v_ids uuid[] := '{}';
  v_casos text[] := '{}';
begin
  v_lista := empleo.leer_la_lista_de_olvidados(p_lista);
  -- Se anota antes de quitar y de olvidar, con el id y el día de la lista: lo que
  -- quita u olvida ya no lo anota otra vez. Si algo de abajo falla, tampoco queda
  -- anotado. Una entrada que la copia ya tiene pasó antes de la copia: lo que la
  -- copia diga después (volver a invitarla) vale, y no se aplica.
  with anotadas as (
    insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro)
      select l.id, l.tipo, l.resumen, l.como_quedo, l.dia
        from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes),
                        pg_catalog.unnest(v_lista.como_quedaron), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, como_quedo, dia)
       where l.tipo not in ('cuenta', 'local')
       order by l.id
      on conflict (id) do nothing
      returning control.acceso_retirado.id)
  select coalesce(pg_catalog.array_agg(a.id), '{}') into v_nuevas from anotadas a;

  -- Los accesos van antes que los olvidos: a quien se olvidó siendo del equipo,
  -- primero se le cierra el lugar. Con la puerta abierta solo se busca cada fila;
  -- cada núcleo abre después lo suyo.
  perform nucleo.abrir_puerta_sin_negocio('empleo.volver_a_olvidar');
  with
  -- Una vez por tipo, y no una por entrada: cada una mira su tabla entera.
  filas as materialized (
    select t.tipo, x.resumen, x.fila, x.negocio, x.cuenta
      from pg_catalog.unnest(array['membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo']) as t(tipo)
     cross join lateral empleo.filas_de_la_lista(t.tipo, array(
         select n.resumen
           from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as n(id, tipo, resumen)
          where n.id = any (v_nuevas) and n.tipo = t.tipo)) x)
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', l.id, 'tipo', l.tipo, 'como_quedo', l.como_quedo, 'dia', l.dia,
                    'fila', f.fila, 'negocio', f.negocio, 'cuenta', f.cuenta)
                  -- Por tipo, y no solo por su id, para que aplicarla por partes dé
                  -- lo mismo. Las entrevistas primero: retirar o bloquear da por
                  -- hecha una aceptada cuya hora ya pasó, y esta se había cancelado.
                  order by pg_catalog.array_position(array['entrevista', 'postulacion', 'bloqueo', 'membresia', 'equipo'], l.tipo), l.id), '[]')
    into v_accesos
    from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes),
                    pg_catalog.unnest(v_lista.como_quedaron), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, como_quedo, dia)
    left join filas f on f.tipo = l.tipo and f.resumen = l.resumen
   where l.id = any (v_nuevas);
  perform nucleo.cerrar_puerta();
  for v_entrada in
    select a.* from pg_catalog.jsonb_array_elements(v_accesos) with ordinality as j(x, lugar)
      cross join lateral pg_catalog.jsonb_to_record(j.x) as a(id uuid, tipo text, como_quedo text, dia date, fila uuid, negocio uuid, cuenta uuid)
     order by j.lugar
  loop
    v_ids := v_ids || v_entrada.id;
    -- Si la copia todavía da más acceso que el que dice la entrada, se quita con
    -- el núcleo de su tipo. Una postulación sin cuenta ya se olvidó.
    v_casos := v_casos || case
      when v_entrada.fila is null then 'no_existia'
      when v_entrada.tipo = 'membresia' then
        case identidad.quitar_acceso_de(v_entrada.negocio, v_entrada.fila, v_entrada.como_quedo)
          when 'quitado' then 'aplicada' when 'principal' then 'del_principal' else 'ya_estaba' end
      when v_entrada.tipo = 'equipo' then
        case when identidad.cerrar_lugar_del_equipo_de(v_entrada.fila, v_entrada.dia) then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'entrevista' then
        case when empleo.cancelar_entrevista_de(v_entrada.negocio, v_entrada.fila,
                    pg_catalog.replace(v_entrada.como_quedo, 'cancelada_por_', '')) then 'aplicada' else 'ya_estaba' end
      when v_entrada.cuenta is null then 'ya_estaba'
      when v_entrada.tipo = 'postulacion' then
        case when (empleo.retirar_postulacion_de(v_entrada.cuenta, v_entrada.fila, null)).hecha then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'bloqueo' then
        case when empleo.bloquear_negocio_de(v_entrada.cuenta, v_entrada.fila) then 'aplicada' else 'ya_estaba' end
      end;
  end loop;

  with anotadas as (
    insert into control.olvido (id, tipo, resumen, olvidado_en)
      select l.id, l.tipo, l.resumen, l.dia::timestamp at time zone 'UTC'
        from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, dia)
       where l.tipo in ('cuenta', 'local')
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
        when empleo.queda_algo_de(v_entrada.cuenta, 'ffffffff-ffff-ffff-ffff-ffffffffffff') then 'aplicada'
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
  -- No se traban todos antes, por id, como pide identidad.olvidar_local_de a
  -- quien olvida varios: Talento está cerrado y no hay con quién cruzarse.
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
      from pg_catalog.unnest(array['cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo']) with ordinality as t(tipo, orden)
      left join rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos)) as l(id, tipo) on l.tipo = t.tipo
      left join rows from (pg_catalog.unnest(v_ids), pg_catalog.unnest(v_casos)) as h(id, caso) on h.id = l.id
     group by t.tipo, t.orden
     order by t.orden;
end
$$;
comment on function empleo.volver_a_olvidar(jsonb) is 'Vuelve a quitar el acceso y a olvidar, después de restaurar una copia de la base, lo que se quitó y se olvidó después de tomarla (RF-TAL-16, RNF-SEG-04). Recibe la lista que vive fuera de la base y la rechaza entera si está mal (CV420). Primero, cada acceso que control.acceso_retirado no tiene, por tipo (entrevistas, postulaciones, bloqueos, membresías y equipo): si la copia todavía lo da, lo quita con el núcleo de su tipo (identidad.quitar_acceso_de, identidad.cerrar_lugar_del_equipo_de, empleo.retirar_postulacion_de, empleo.cancelar_entrevista_de o empleo.bloquear_negocio_de). Después, cada cuenta y cada local que control.olvido no tiene, con empleo.olvidar_persona_de, que antes cierra el lugar del equipo que la copia le devolvió, y con identidad.olvidar_local_de. Anota cada entrada con su mismo id y el día que trae la lista, la haya aplicado o no. Devuelve, por tipo, cuántas aplicó, cuántas ya estaban, cuántas no existían en la copia y cuántas son del dueño principal de un negocio, a quien no toca. Todo ocurre o nada ocurre, y repetirla no cambia nada. Cada entrada toma hasta cinco candados que duran hasta confirmar, y la tabla de candados tiene un tope para toda la base: una lista larga se pasa por partes de hasta 500 entradas, cada una en su transacción, en ese mismo orden de tipos, con las cuentas y después los locales al final, y dentro de cada tipo por su id. Así todo queda igual; a lo más, un acceso queda anotado dos veces. La ejecuta solo el rol del flujo de restaurar.';
select nucleo.preparar_puerta('empleo.volver_a_olvidar(jsonb)');
grant execute on function identidad.olvidar_local_de(uuid, uuid) to coddvisor_puertas_empleo;

-- Quien la llama, uno más. No cambia lo que hace.
comment on function empleo.olvidar_persona_de(uuid, boolean) is 'El núcleo de olvidar a una persona (RF-TAL-16), con su candado: si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía cada postulación suya (empleo.vaciar_postulacion), las vistas de los negocios (la lectura sigue contada), sus bloqueos, la cuenta de sus reportes, lo que le escribió a Coddvisor, los términos que aceptó, su perfil, sus operaciones guardadas y sus códigos para entrar (identidad.olvidar_codigos_de), sin tocar los libros. Sella como el sistema y vuelve al contexto de quien llamó. Si se pide, anota el resumen de su cuenta en control.olvido, con tipo «cuenta». Olvida su identidad si nunca fue integrante de un negocio (identidad.olvidar_cuenta) y devuelve si quedó olvidada. La llaman empleo.olvidar_persona, el trabajo anonimizar_vencidos y, al restaurar una copia, empleo.volver_a_olvidar; la aplicación no la ejecuta.';
