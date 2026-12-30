-- Volver a sacar de Mi gente después de restaurar una copia (RF-TAL-16, RF-TAL-64,
-- RNF-PRO-05; R57 de Talento, T6). Plan: arquitectura/talento/rondas/r57-mi-gente.
--
-- La lista de afuera trae un tipo más, y las cuatro funciones que la leen lo conocen.
-- Límite: una pregunta posterior a la copia se pierde con ella, y su entrada no
-- encuentra a quién sacar: se podría volver a preguntar.
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.sacar_de_mi_gente_a(p_cuenta uuid, p_id uuid) returns boolean
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_cuantas integer;
begin
  if p_cuenta is null or p_id is null then
    raise exception 'Sacar de Mi gente pide la persona y su lugar en la lista' using errcode = '22004';
  end if;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  v_cuantas := empleo.sacar_de_mi_gente(array[p_id]);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_cuantas > 0;
end
$$;
comment on function empleo.sacar_de_mi_gente_a(uuid, uuid) is 'El núcleo de salir de Mi gente, como la persona y sin permiso ni op_id (RF-TAL-64): firma su cuenta, toma su candado y la saca de ese lugar. Verdadero si estaba. La usa volver a olvidar (RF-TAL-16). La aplicación no la ejecuta.';
revoke all on function empleo.sacar_de_mi_gente_a(uuid, uuid) from public;
grant execute on function empleo.sacar_de_mi_gente_a(uuid, uuid) to coddvisor_puertas_empleo;

-- reemplaza: empleo.leer_la_lista_de_olvidados(jsonb). Mismo cuerpo; acepta el tipo mi_gente.
CREATE OR REPLACE FUNCTION empleo.leer_la_lista_de_olvidados(p_lista jsonb, OUT ids uuid[], OUT tipos text[], OUT resumenes text[], OUT como_quedaron text[], OUT dias date[])
 RETURNS record
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
                     not in ('cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente') then 'tipo'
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
                     when 'mi_gente' then coalesce(l.x ->> 'como_quedo', '') = 'fuera'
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
$function$;

-- reemplaza: empleo.filas_de_la_lista(text, text[]). Mismo cuerpo; busca además en Mi gente.
CREATE OR REPLACE FUNCTION empleo.filas_de_la_lista(p_tipo text, p_resumenes text[])
 RETURNS TABLE(resumen text, fila uuid, negocio uuid, cuenta uuid)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
                  select c.id, c.negocio_id, c.cuenta_id from empleo.entrevista c where p_tipo = 'entrevista'
                  union all
                  select g.id, g.negocio_id, g.cuenta_id from empleo.mi_gente g where p_tipo = 'mi_gente'
                  union all
                  -- El aviso que tuvo cara pública y el que esperaba al equipo. Uno que
                  -- está en los dos lados sale una vez. Un borrador no sale: su tabla
                  -- pide su negocio, y la huella no lo dice (empleo.publicar_aviso).
                  (select d.aviso_publicado_id, d.negocio_id, null::uuid from control.aviso_publicado_de d where p_tipo = 'aviso'
                   union
                   select r.aviso_id, r.negocio_id, null::uuid from control.revision_del_equipo r
                    where p_tipo = 'aviso' and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
                      and r.situacion = 'pendiente' and r.estado = 'activo')
                  union all
                  select distinct v.establecimiento_id, v.negocio_id, null::uuid from control.direccion_verificada v
                   where p_tipo = 'direccion' and v.estado = 'activo') x
           where pg_catalog.cardinality(p_resumenes) > 0) h on h.resumen = b.resumen
$function$;

-- reemplaza: empleo.volver_a_olvidar(jsonb). Mismo cuerpo; saca además de Mi gente.
CREATE OR REPLACE FUNCTION empleo.volver_a_olvidar(p_lista jsonb)
 RETURNS TABLE(tipo text, aplicadas integer, ya_estaban integer, no_existian integer, del_principal integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
      from pg_catalog.unnest(array['membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente']) as t(tipo)
     cross join lateral empleo.filas_de_la_lista(t.tipo, array(
         select n.resumen
           from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as n(id, tipo, resumen)
          where n.id = any (v_nuevas) and n.tipo = t.tipo)) x)
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', l.id, 'tipo', l.tipo, 'como_quedo', l.como_quedo, 'dia', l.dia,
                    'fila', f.fila, 'negocio', f.negocio, 'cuenta', f.cuenta)
                  -- Por tipo, y no solo por su id, para que aplicarla por partes dé
                  -- lo mismo. Las entrevistas primero: retirar o bloquear da por
                  -- hecha una aceptada cuya hora ya pasó, y esta se había cancelado.
                  -- El aviso, después de lo de cada persona: cancela por Coddvisor
                  -- las que siguen, y la que ella canceló dice que fue ella.
                  order by pg_catalog.array_position(array['entrevista', 'postulacion', 'bloqueo', 'aviso', 'direccion', 'mi_gente', 'membresia', 'equipo'], l.tipo), l.id), '[]')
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
      -- Lo de un negocio, que nunca trae cuenta: va antes de la línea de abajo.
      when v_entrada.tipo = 'aviso' then
        case when empleo.retirar_aviso_de(v_entrada.negocio, v_entrada.fila, null, 'retirado_al_restaurar') then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'direccion' then
        case when empleo.quitar_la_verificacion_de(v_entrada.negocio, v_entrada.fila) then 'aplicada' else 'ya_estaba' end
      when v_entrada.cuenta is null then 'ya_estaba'
      when v_entrada.tipo = 'postulacion' then
        case when (empleo.retirar_postulacion_de(v_entrada.cuenta, v_entrada.fila, null)).hecha then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'bloqueo' then
        case when empleo.bloquear_negocio_de(v_entrada.cuenta, v_entrada.fila) then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'mi_gente' then
        case when empleo.sacar_de_mi_gente_a(v_entrada.cuenta, v_entrada.fila) then 'aplicada' else 'ya_estaba' end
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
  -- quien olvida varios: Talento está cerrado. Si aun así se cruza con otro que
  -- traba los mismos avisos (la carga del padrón entra directo a la base), falla
  -- una de las dos y se repite: esto ocurre entero o no ocurre.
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
      from pg_catalog.unnest(array['cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente']) with ordinality as t(tipo, orden)
      left join rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos)) as l(id, tipo) on l.tipo = t.tipo
      left join rows from (pg_catalog.unnest(v_ids), pg_catalog.unnest(v_casos)) as h(id, caso) on h.id = l.id
     group by t.tipo, t.orden
     order by t.orden;
end
$function$;

-- reemplaza: empleo.olvidos_pendientes(jsonb, uuid, uuid). Mismo cuerpo; dice además lo pendiente de Mi gente.
CREATE OR REPLACE FUNCTION empleo.olvidos_pendientes(p_lista jsonb, p_ultimo_olvido uuid, p_ultimo_acceso uuid)
 RETURNS TABLE(tipo text, pendientes integer, perdidas integer, viejas integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
         -- Con su tipo: la dirección de un local lleva la misma huella que el
         -- local olvidado, y taparía que la lista lo perdió.
         and not exists (select 1 from de_la_lista l where l.resumen = o.resumen and l.tipo = o.tipo)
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
      from pg_catalog.unnest(array['cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente']) with ordinality as t(tipo, orden)
     order by t.orden;
end
$function$;
comment on function empleo.volver_a_olvidar(jsonb) is 'Vuelve a quitar el acceso y a olvidar, después de restaurar una copia de la base, lo que se quitó y se olvidó después de tomarla (RF-TAL-16, RNF-SEG-04). Recibe la lista que vive fuera de la base y la rechaza entera si está mal (CV420). Primero, cada acceso que control.acceso_retirado no tiene, por tipo (entrevistas, postulaciones, bloqueos, avisos, direcciones, membresías y equipo): si la copia todavía lo da, lo quita con el núcleo de su tipo (identidad.quitar_acceso_de, identidad.cerrar_lugar_del_equipo_de, empleo.retirar_postulacion_de, empleo.cancelar_entrevista_de, empleo.bloquear_negocio_de, empleo.retirar_aviso_de o empleo.quitar_la_verificacion_de). Después, cada cuenta y cada local que control.olvido no tiene, con empleo.olvidar_persona_de, que antes cierra el lugar del equipo que la copia le devolvió, y con identidad.olvidar_local_de. Anota cada entrada con su mismo id y el día que trae la lista, la haya aplicado o no. Devuelve, por tipo, cuántas aplicó, cuántas ya estaban, cuántas no existían en la copia y cuántas son del dueño principal de un negocio, a quien no toca. Todo ocurre o nada ocurre, y repetirla no cambia nada. Cada entrada toma hasta cinco candados que duran hasta confirmar, y la tabla de candados tiene un tope para toda la base: una lista larga se pasa por partes de hasta 500 entradas, cada una en su transacción, en ese mismo orden de tipos, con las cuentas y después los locales al final, y dentro de cada tipo por su id. Así todo queda igual; a lo más, un acceso queda anotado dos veces. La ejecuta solo el rol del flujo de restaurar. Saca además de Mi gente a quien salió después de la copia (RF-TAL-64).';
