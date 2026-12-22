-- R8 de Talento, solicitud 2, T15 (RF-TAL-23). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, fila D y decisión 9.
--
-- El negocio no le responde a lo que ya se lee cerrado. La persona que leyó
-- «El negocio cerró este aviso» o «Este aviso terminó su plazo» no vuelve a
-- recibir una respuesta: responder da CV094, «La postulación ya terminó». Me
-- interesa no se lee cerrado: sigue su proceso entero.
--
-- Las tres lecturas del negocio (leer_postulaciones, postulaciones_del_aviso
-- y seguimiento_de_postulacion) devuelven cómo se lee cada postulación con
-- empleo.postulacion_a_la_vista, y no ofrecen toques sobre lo que ya se lee
-- cerrado. La situación guardada sigue en su columna: la web aprende las
-- lecturas nuevas en la solicitud 5 de R8.
--
-- Los candados (decisión 9): responder lee el aviso público sin trabarlo,
-- después de trabar la postulación. Si lo trabara, chocaría con cerrar_aviso,
-- que traba primero la cara pública.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.responder (20261212090000_integrantes.sql). Lo que ya se lee cerrado no recibe respuesta (CV094, RF-TAL-23). Lo demás es igual.
create or replace function empleo.responder(p_op_id uuid, p_id uuid, p_toque text, p_motivo text, p_version integer)
  returns text
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local uuid;
  v_transicion empleo.transicion;
  v_huella text;
  v_hecha jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida, responde el toque que dio la primera vez: nunca la situación de
  -- hoy, que diría si la persona se retiró o pidió que la olviden. La versión
  -- no entra en la huella: un reenvío manda la misma.
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('id', p_id, 'toque', p_toque, 'motivo', p_motivo));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'responder', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  perform nucleo.abrir_puerta('empleo.responder');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_id);
  select a.establecimiento_id into strict v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = v_postulacion.aviso_publicado_id;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Se responde sobre lo que se leyó: si otra persona del equipo respondió antes, no lo pisa.
  if p_version is distinct from v_postulacion.version then
    raise exception 'Otra persona de su equipo ya respondió' using errcode = 'CV067';
  end if;
  -- Lo que la persona ya leyó cerrado queda cerrado: el negocio no le responde
  -- después (RF-TAL-23). El aviso se lee sin trabarlo: trabarlo después de la
  -- postulación chocaría con cerrar_aviso, que traba primero la cara pública.
  if (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta)
        from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id)
     in ('aviso_cerrado', 'aviso_vencido') then
    raise exception 'La postulación ya terminó' using errcode = 'CV094';
  end if;
  select * into v_transicion from empleo.transicion t
    where t.desde = v_postulacion.situacion and t.hacia = p_toque and t.quien = 'negocio' and t.estado = 'activo';
  if not found then
    raise exception 'Ese paso no está en el catálogo' using errcode = 'CV065';
  end if;
  if v_transicion.requiere_motivo then
    -- El motivo vale si está en la lista y lo respalda la versión del aviso que
    -- aceptó la persona: la misma lista que entrega leer_postulaciones.
    if p_motivo is null or not empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                 v_postulacion.numero_de_version_del_aviso)
                             @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('codigo', p_motivo)) then
      raise exception 'Ese paso pide un motivo de la lista que el aviso respalde' using errcode = 'CV066';
    end if;
  elsif p_motivo is not null then
    raise exception 'Ese paso no lleva motivo' using errcode = 'CV066';
  end if;
  if not exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p_id) then
    raise exception 'El negocio no leyó la postulación' using errcode = 'CV069';
  end if;

  update empleo.postulacion set situacion = p_toque, motivo_codigo = p_motivo, respondida_en = pg_catalog.now()
    where id = p_id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, motivo_codigo, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, p_toque, p_motivo, 'negocio', pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'responder', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', p_toque));
  return p_toque;
end
$$;
comment on function empleo.responder(uuid, uuid, text, text, integer) is 'El negocio abierto responde una postulación a un aviso suyo (CV064) con un toque: me_interesa, para_la_proxima o esta_vez_no. Pide el permiso de revisar en el local (CV044), que no sea la de quien responde (CV093), la versión que leyó (CV067), un paso del catálogo (CV065), el motivo que el paso pide y que el aviso respalda (CV066) y haberla leído antes (CV069). Lo que la persona ya lee cerrado (empleo.postulacion_a_la_vista: aviso_cerrado o aviso_vencido) no recibe respuesta (CV094, RF-TAL-23). Anota el paso en la línea de tiempo de la persona. Responder después de los días sin respuesta vale. El mismo op_id repetido devuelve el toque que dio la primera vez, aunque la persona se haya retirado u olvidado; con otra postulación, otro toque u otro motivo, CV051. Devuelve la situación.';

-- contraer: empleo.leer_postulaciones y empleo.postulaciones_del_aviso
-- cambian lo que devuelven (una columna más, situacion_a_la_vista), y
-- PostgreSQL no cambia el tipo de una función sin quitarla. Se crean otra vez
-- con la misma firma en esta migración; nadie queda sin ellas al terminar la
-- transacción.
drop function empleo.leer_postulaciones(uuid, uuid[]);
create function empleo.leer_postulaciones(p_op_id uuid, p_ids uuid[])
  returns table (
    id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, copia jsonb,
    cumple_la_edad boolean, enviada_en timestamptz, respondida_en timestamptz, version integer, pasos jsonb,
    motivos jsonb, situacion_a_la_vista text
  )
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_local uuid;
  v_tope integer;
  v_dia record;
  v_membresia uuid;
  v_huella text;
  v_repetida boolean;
begin
  perform empleo.revisar_contexto();
  v_ids := array(select distinct x from pg_catalog.unnest(p_ids) x where x is not null order by x);
  if pg_catalog.cardinality(v_ids) > 20 then
    raise exception 'Se leen hasta 20 postulaciones por vez' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(v_ids) = 0 then
    return;
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  -- El mismo op_id repetido no gasta ni anota otra lectura: vuelve a entregar
  -- lo que sigue a la vista. Con otras postulaciones, CV051.
  v_huella := empleo.huella(pg_catalog.to_jsonb(v_ids));
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'leer_postulaciones', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.leer_postulaciones');
  -- Se traban las postulaciones que se van a entregar, en orden de id (el mismo
  -- de olvidar), antes de mirarlas: si la persona se está olvidando, se espera y
  -- se ve olvidada; ninguna vista queda apuntando a una persona ya olvidada.
  perform 1 from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.id
    for update;
  -- Todas son de un aviso de este negocio y siguen a la vista; si no, no se entrega ninguna.
  if (select count(*) from empleo.dia_de_cada_postulacion(v_tenant, v_ids)) <> pg_catalog.cardinality(v_ids) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  end loop;
  -- Quien postuló y después se sumó al negocio no lee su propia postulación.
  if exists (select 1 from empleo.postulacion p where p.id = any(v_ids) and p.cuenta_id = nucleo.cuenta_actual()) then
    raise exception 'Un integrante no lee su propia postulación' using errcode = 'CV093';
  end if;

  if not v_repetida then
    -- Las lecturas del día, contadas con el negocio trabado: dos integrantes a la vez van en fila.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.lecturas|' || v_tenant::text, 0));
    -- Mientras esperaba, la membresía pudo cambiar: se revisa otra vez antes de anotar.
    for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
      perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
    end loop;
    v_tope := configuracion.derecho_del_negocio('talento.lecturas_al_dia');
    for v_dia in
      select x.fecha, count(*) as nuevas from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x
      where not exists (select 1 from control.postulacion_vista v
                        where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                          and v.fecha_local = x.fecha and v.usa_cupo)
      group by x.fecha
    loop
      if (select count(*) from control.postulacion_vista v
          where v.negocio_id = v_tenant and v.fecha_local = v_dia.fecha and v.usa_cupo) + v_dia.nuevas > v_tope then
        raise exception 'El negocio no tiene lecturas del día para todas' using errcode = 'CV068', detail = v_tope::text;
      end if;
    end loop;

    -- Se anota cada vista antes de entregar; releer el mismo día no gasta otra.
    -- La membresía es la vigente de quien lee (sin clave foránea hacia
    -- identidad: otro módulo).
    v_membresia := identidad.membresia_vigente();
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
      select nucleo.uuid_nuevo(), v_tenant, x.postulacion_id, v_membresia, pg_catalog.now(), x.fecha,
             not exists (select 1 from control.postulacion_vista v
                         where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                           and v.fecha_local = x.fecha and v.usa_cupo),
             'leer_postulaciones'
      from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x;
    update empleo.postulacion p set vista_primera_en = pg_catalog.now()
      where p.id = any(v_ids) and p.vista_primera_en is null
        and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'leer_postulaciones', v_ids[1], v_huella, '{}'::jsonb);
  end if;

  -- La copia y «cumple la edad»: nunca la cuenta, el celular ni la fecha de
  -- nacimiento. Con los toques que puede dar y los motivos que respalda la
  -- versión del aviso que aceptó la persona.
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.copia, p.tiene_la_edad_minima,
           p.enviada_en, p.respondida_en, p.version,
           -- Sobre lo que ya se lee cerrado no hay toques (RF-TAL-23).
           empleo.pasos_del_negocio(empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)),
           empleo.motivos_respaldados(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso),
           empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.leer_postulaciones(uuid, uuid[]) is 'Entrega hasta 20 postulaciones a un negocio abierto, en una sola transacción: revisa la membresía y el permiso de revisar en el local de cada aviso (CV042, CV044, CV043), que todas sean de sus avisos y sigan a la vista (CV064) y que ninguna sea de quien lee (CV093), traba y cuenta las lecturas del día de su plan (CV068, sin entregar ninguna), revisa otra vez la membresía y el permiso con el candado tomado, anota cada vista y recién entrega la copia, si cumple la edad, cómo se lee hoy (empleo.postulacion_a_la_vista), los toques que el negocio puede dar desde esa lectura (empleo.transicion: ninguno sobre lo que ya se lee cerrado, RF-TAL-23) y los motivos que respalda la versión del aviso que aceptó la persona. Releer la misma el mismo día no gasta otra lectura, y el mismo op_id repetido no gasta ni anota (con otras postulaciones, CV051). Nunca la cuenta, el celular ni la fecha de nacimiento.';
select nucleo.preparar_puerta('empleo.leer_postulaciones(uuid, uuid[])');
grant execute on function empleo.leer_postulaciones(uuid, uuid[]) to coddvisor_app;

drop function empleo.postulaciones_del_aviso(uuid, uuid, integer);
create function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer)
  returns table (
    id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
    vista_primera_en timestamptz, respondida_en timestamptz, version integer, entrevista_situacion text,
    entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text
  )
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
  end if;
  -- Sin datos personales: sin la copia, sin el celular y sin la cuenta. No gasta
  -- lecturas. es_suya dice solo si es de quien mira: nunca de quién es otra.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           coalesce(p.cuenta_id = v_cuenta, false),
           empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where p.aviso_publicado_id = p_aviso and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local: hasta 50 por vez desde el cursor, con la situación, cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), la de su entrevista (realizada si era aceptada y su hora ya pasó), el momento de su última entrevista y si es de quien mira (es_suya: la que postuló antes de sumarse al negocio, que no puede leer ni tocar, CV093), sin datos personales (ni el celular ni la dirección) y sin gastar lecturas. No muestra las retiradas ni las olvidadas.';
select nucleo.preparar_puerta('empleo.postulaciones_del_aviso(uuid, uuid, integer)');
grant execute on function empleo.postulaciones_del_aviso(uuid, uuid, integer) to coddvisor_app;

-- reemplaza: empleo.seguimiento_de_postulacion (20261224090000_primera_entrevista_por_llamada.sql). Suma situacionALaVista, cómo se lee hoy la postulación (RF-TAL-23). Lo demás es igual.
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_primera boolean;
  v_motivo text;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.seguimiento_de_postulacion');
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Si la que se propondría es la primera y, si lo es, por qué no puede ser en el local.
  v_primera := empleo.es_primera_entrevista(v_postulacion.id);
  if v_primera then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
  end if;
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación, ni la dirección del local. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'situacionALaVista', (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado,
                                     a.vence_en, a.corregir_hasta)
                              from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
      'version', v_postulacion.version,
      'primeraEntrevista', v_primera,
      'enLocal', pg_catalog.jsonb_build_object('permitido', v_motivo is null, 'motivo', v_motivo),
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', v_local.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en,
                       'direccionPorRevisar', e.modalidad = 'en_local'
                         and empleo.fue_propuesta_como_primera(e.postulacion_id, e.id, e.propuesta_en)
                         and empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id) is not null)
                     from empleo.entrevista e
                     where e.postulacion_id = v_postulacion.id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'entrevistaId', x.entrevista_id,
          'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = v_postulacion.id and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (CV064), con cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local de hoy ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona), sin la dirección del local y sin gastar lecturas.';
