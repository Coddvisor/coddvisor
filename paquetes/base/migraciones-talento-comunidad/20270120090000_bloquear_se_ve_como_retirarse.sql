-- Arreglo (RF-TAL-13): bloquear a un negocio se ve igual que retirarse.
--
-- RF-TAL-13 pide que el negocio bloqueado deje de ver las postulaciones de esa
-- persona «como si se hubiera retirado». Las puertas no lo cumplían y un negocio
-- que guardó los números de sus postulaciones distinguía una de otra:
--
-- - Miraban primero si el equipo retiró el aviso (CV174) y después el bloqueo
--   (CV064). Al retirar el equipo el aviso, quien se retiró seguía en CV064 y
--   quien bloqueó pasaba a CV174.
-- - Escribir y proponer daban CV080 con un bloqueo; cancelar la entrevista,
--   CV076; el celular, CV079. Con un retiro, las cuatro dan CV064.
-- - Repetir el op_id de un mensaje ya escrito devolvía su id con un bloqueo y
--   CV051 con un retiro, que vacía lo guardado para repetirlo.
-- - El seguimiento, que no traba la postulación, podía mostrar la entrevista
--   cancelada por la persona si bloqueaba mientras se armaba la respuesta.
-- - La revisión diaria del RUC seguía contando a quien bloqueó como alguien en
--   Me interesa, y terminar un aviso cerrado antes de R8 decía que alguien más
--   esperaba.
--
-- Ahora el bloqueo se mira al buscar la postulación, antes que nada, y responde
-- lo que responde un retiro. R28 había puesto primero el retiro del equipo para
-- no delatar el bloqueo con su propio código (CV080). Ese código ya no existe
-- para el negocio: quien bloqueó da CV064 antes y después de ese retiro.
--
-- No cambia ninguna firma ni ningún dato. Vale también para lo ya bloqueado.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.trabar_postulacion_del_negocio (20270107090000_retirar_y_bloquear_cortan_el_acceso.sql). Misma firma. Mira el bloqueo de la persona, antes que el retiro del equipo: así lo cumplen de una vez todas las puertas que la llaman.
create or replace function empleo.trabar_postulacion_del_negocio(p_tenant uuid, p_postulacion uuid)
  returns empleo.postulacion
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_postulacion empleo.postulacion;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = p_tenant)
    for update;
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera
  -- retirado (RF-TAL-13): va antes que todo lo demás, para que ninguna puerta
  -- diga de ella algo distinto. En una sentencia aparte, ya con la fila trabada:
  -- si el bloqueo la hizo esperar, aquí ya se ve.
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, p_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte, ya con la fila trabada: si el retiro la hizo
  -- esperar, aquí ya se ve.
  if empleo.retirada_por_el_equipo(p_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  return v_postulacion;
end
$$;
comment on function empleo.trabar_postulacion_del_negocio(uuid, uuid) is 'Traba con «for update» una postulación a un aviso del negocio que sigue a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de quien bloqueó al negocio, RF-TAL-13), o CV064; si es de quien actúa (postuló y después se sumó al negocio), CV093; si el equipo retiró el aviso en esa versión o en una posterior, CV174 (RF-TAL-17). El bloqueo se mira antes que el retiro del equipo: si no, al retirar el aviso, quien bloqueó pasaría a CV174 y quien se retiró seguiría en CV064. Se llama con la puerta firmada abierta; la usan solo las puertas del negocio.';

-- reemplaza: empleo.leer_postulaciones (20270107090000_retirar_y_bloquear_cortan_el_acceso.sql). Misma firma. Lo de quien bloqueó al negocio no cuenta como retirado por el equipo: sigue en CV064.
create or replace function empleo.leer_postulaciones(p_op_id uuid, p_ids uuid[])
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
  -- Lo enviado a un aviso que el equipo retiró se dice con su propio código,
  -- ya con las filas trabadas. Lo que la persona retiró sigue siendo CV064, y
  -- lo de quien bloqueó al negocio, también: si no, se distinguirían (RF-TAL-13).
  if exists (select 1 from empleo.postulacion p
             where p.id = any(v_ids) and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
               and p.quitada_en is null
               and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)
               and empleo.retirada_por_el_equipo(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso)) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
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
comment on function empleo.leer_postulaciones(uuid, uuid[]) is 'Entrega hasta 20 postulaciones a un negocio abierto, en una sola transacción: revisa la membresía y el permiso de revisar en el local de cada aviso (CV042, CV044, CV043), que todas sean de sus avisos y sigan a la vista (empleo.la_ve_el_negocio, CV064; si el equipo retiró el aviso de alguna que la persona no retiró ni escondió bloqueando al negocio, CV174, RF-TAL-17) y que ninguna sea de quien lee (CV093), traba y cuenta las lecturas del día de su plan (CV068, sin entregar ninguna), revisa otra vez la membresía y el permiso con el candado tomado, anota cada vista y recién entrega la copia, si cumple la edad, cómo se lee hoy (empleo.postulacion_a_la_vista), los toques que el negocio puede dar desde esa lectura (empleo.transicion: ninguno sobre lo que ya se lee cerrado, RF-TAL-23) y los motivos que respalda la versión del aviso que aceptó la persona. Releer la misma el mismo día no gasta otra lectura, y el mismo op_id repetido no gasta ni anota (con otras postulaciones, CV051). Nunca la cuenta, el celular ni la fecha de nacimiento.';

-- reemplaza: empleo.seguimiento_de_postulacion (20270117103000_seguimiento_con_sus_respuestas.sql). Misma firma, con todo lo que sumó esa. Mira el bloqueo antes que el retiro del equipo, y vuelve a mirar al final si la persona se fue mientras se armaba la respuesta.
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
  v_a_la_vista text;
  v_abierta boolean;
  v_pasos jsonb := '[]'::jsonb;
  v_motivos jsonb := '[]'::jsonb;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.seguimiento_de_postulacion');
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera
  -- retirado (RF-TAL-13). Se mira en la misma sentencia que busca la fila, que
  -- no se traba: en otra, si la persona pide el olvido en medio, su bloqueo ya
  -- no se vería y saldría CV174.
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte: ve un retiro que confirmó después de leer la fila.
  if empleo.retirada_por_el_equipo(v_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    -- Si la persona se fue después de leer la fila, manda eso: retirarse y
    -- bloquear al negocio responden lo mismo, también en este cruce.
    if not exists (select 1 from empleo.postulacion p
                   where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
                     and p.quitada_en is null and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)) then
      raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
    end if;
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Si la que se propondría es la primera y, si lo es, por qué no puede ser en el local.
  v_primera := empleo.es_primera_entrevista(v_postulacion.id);
  if v_primera then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
  end if;
  select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta)
    into v_a_la_vista
    from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
  -- Con qué se responde, para responder desde la lista sin abrirla otra vez (RF-TAL-49): lo mismo que entrega
  -- empleo.leer_postulaciones. Una que nadie abrió no se responde (CV069), así que no trae nada.
  v_abierta := exists (select 1 from control.postulacion_vista v
                       where v.negocio_id = v_tenant and v.postulacion_id = v_postulacion.id);
  if v_abierta then
    v_pasos := empleo.pasos_del_negocio(v_a_la_vista);
    if v_pasos <> '[]'::jsonb then
      v_motivos := empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                              v_postulacion.numero_de_version_del_aviso);
    end if;
  end if;
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación, ni la dirección del local. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'situacionALaVista', v_a_la_vista,
      'abierta', v_abierta, 'pasos', v_pasos, 'motivos', v_motivos,
      'version', v_postulacion.version,
      'primeraEntrevista', v_primera,
      'enLocal', pg_catalog.jsonb_build_object('permitido', v_motivo is null, 'motivo', v_motivo),
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', l.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en,
                       'direccionPorRevisar', e.modalidad = 'en_local'
                         and empleo.fue_propuesta_como_primera(e.postulacion_id, e.id, e.propuesta_en)
                         and empleo.motivo_sin_en_local(v_tenant, e.establecimiento_id) is not null)
                     from empleo.entrevista e
                     -- El huso y la dirección son los del local de la entrevista (R8, decisión 13).
                     join nucleo.establecimiento l on l.tenant_id = v_tenant and l.id = e.establecimiento_id
                     where e.postulacion_id = v_postulacion.id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'entrevistaId', x.entrevista_id,
          'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = v_postulacion.id and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado;
  -- Si la persona se retiró, pidió el olvido o bloqueó al negocio mientras se armaba, sus pasos ya dirían cuál de
  -- las tres fue: se responde como si no estuviera. En una sentencia aparte, que ve todo lo que vio la anterior.
  if not exists (select 1 from empleo.postulacion p
                 where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
                   and p.quitada_en is null and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de quien bloqueó al negocio, mirado antes que el retiro del equipo y otra vez al terminar: CV064; ni de un aviso que el equipo retiró en esa versión o en una posterior: CV174, RF-TAL-17), con cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local, el de la entrevista, ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), su línea de tiempo, con los pasos de la entrevista y quién los dio, y, si el negocio ya la abrió (abierta), los toques que puede dar (empleo.pasos_del_negocio) y los motivos que respalda el aviso, los mismos de empleo.leer_postulaciones, para responderla desde la lista sin gastar otra lectura (RF-TAL-49); vacíos si nadie la abrió o si ya no le queda ninguno. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona), sin la dirección del local y sin gastar lecturas.';

-- reemplaza: empleo.escribir_mensaje_del_negocio (20261210110000_decisiones_de_la_entrevista.sql). Misma firma. Ya no da CV080: el bloqueo lo mira empleo.trabar_postulacion_del_negocio. Repetir un mensaje ya escrito a quien después bloqueó da CV051, como con quien se retiró.
create or replace function empleo.escribir_mensaje_del_negocio(p_op_id uuid, p_postulacion uuid, p_texto text) returns uuid
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_texto text;
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_local record;
  v_id uuid;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  v_texto := empleo.texto_de_mensaje(p_texto);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'texto', v_texto));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'escribir_mensaje', v_huella);
  perform nucleo.abrir_puerta('empleo.escribir_mensaje_del_negocio');
  if v_hecha is not null then
    -- Al retirarse la persona, lo guardado para repetir el mensaje se vacía y
    -- repetirlo da CV051. Si bloqueó al negocio, lo mismo: devolver su id diría
    -- cuál de las dos fue (RF-TAL-13). El mensaje se mira aquí, después de lo
    -- guardado: si la persona se fue en medio, de una forma o de la otra, ya se ve.
    if not exists (select 1 from empleo.mensaje m
                   where m.id = (v_hecha ->> 'id')::uuid and m.estado = 'activo'
                     and not empleo.negocio_bloqueado(m.cuenta_id, v_tenant)) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    perform nucleo.cerrar_puerta();
    return (v_hecha ->> 'id')::uuid;
  end if;
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  perform empleo.revisar_tope_de_mensajes(p_postulacion, 'negocio', v_local.pais_codigo, v_local.zona_horaria);
  v_id := nucleo.uuid_nuevo();
  insert into empleo.mensaje (id, postulacion_id, cuenta_id, quien, texto, escrito_en)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, 'negocio', v_texto, pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'escribir_mensaje', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.escribir_mensaje_del_negocio(uuid, uuid, text) is 'El negocio abierto escribe en la conversación de una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17), con el permiso de revisar en el local (CV044), solo en Me interesa (CV074), de 1 a 1000 caracteres (22023) y hasta el freno del día de talento.mensajes_por_dia (CV078). Nunca sabe si la persona silenció la conversación. El mismo op_id repetido devuelve el mismo mensaje; con otros datos, o si la persona se retiró o bloqueó al negocio después, CV051. Devuelve su id.';

-- reemplaza: empleo.proponer_entrevista (20270110100000_el_proceso_sigue.sql). Misma firma. Ya no da CV080: el bloqueo lo mira empleo.trabar_postulacion_del_negocio.
create or replace function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time, p_modalidad text)
  returns uuid
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_local record;
  v_vigente empleo.entrevista;
  v_inicia timestamptz;
  v_dias integer;
  v_motivo text;
  v_id uuid;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  if p_fecha is null or p_hora is null or p_modalidad is null then
    raise exception 'La entrevista pide un día, una hora y una modalidad' using errcode = '22004';
  end if;
  if p_modalidad not in ('en_local', 'por_llamada') then
    raise exception 'La modalidad es en_local o por_llamada' using errcode = '22023';
  end if;
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'fecha', p_fecha, 'hora', p_hora,
    'modalidad', p_modalidad));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'proponer_entrevista', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  perform nucleo.abrir_puerta('empleo.proponer_entrevista');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Cerrado o vencido, el proceso de Me interesa sigue; detenido por el RUC,
  -- por un retiro del equipo o en revisión, no se cita a nadie (R8, decisión 6).
  if not empleo.el_proceso_sigue(v_tenant, v_postulacion.aviso_publicado_id) then
    raise exception 'El proceso de este aviso está detenido' using errcode = 'CV043';
  end if;
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  -- Con la postulación trabada. Una aceptada cuya hora ya pasó se hizo: queda
  -- realizada (con la hora de la entrevista en la línea de tiempo) y no impide la siguiente.
  v_vigente := empleo.entrevista_vigente(p_postulacion);
  if v_vigente.situacion = 'aceptada' and v_vigente.inicia_en <= pg_catalog.now() then
    update empleo.entrevista set situacion = 'realizada' where id = v_vigente.id;
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_realizada', 'negocio',
              v_vigente.inicia_en, v_vigente.id);
    v_vigente.id := null;
  end if;
  if v_vigente.id is not null then
    raise exception 'La postulación ya tiene una entrevista vigente' using errcode = 'CV075';
  end if;
  -- La primera entrevista es por llamada; en el local, solo persona jurídica con
  -- la dirección de ese local verificada (decisión del 12-dic-2026).
  if p_modalidad = 'en_local' and empleo.es_primera_entrevista(p_postulacion) then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
    if v_motivo = 'persona_natural' then
      raise exception 'La primera entrevista es por llamada: el negocio no es persona jurídica' using errcode = 'CV170';
    elsif v_motivo is not null then
      raise exception 'La primera entrevista es por llamada: la dirección del local no está verificada' using errcode = 'CV171';
    end if;
  end if;
  -- El día y la hora son los del local del aviso, también por llamada.
  v_dias := empleo.politica_de_hoy(v_local.pais_codigo, 'talento.dias_maximos_para_entrevista');
  v_inicia := (p_fecha + p_hora) at time zone v_local.zona_horaria;
  if v_inicia <= pg_catalog.now() or v_inicia > pg_catalog.now() + pg_catalog.make_interval(days => v_dias) then
    raise exception 'El día y la hora quedan fuera del plazo' using errcode = 'CV077', detail = v_dias::text;
  end if;

  v_id := nucleo.uuid_nuevo();
  insert into empleo.entrevista (id, postulacion_id, cuenta_id, inicia_en, modalidad, situacion, propuesta_en,
      establecimiento_id)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, v_inicia, p_modalidad, 'propuesta', pg_catalog.now(),
            v_local.establecimiento_id);
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_propuesta', 'negocio',
            pg_catalog.clock_timestamp(), v_id);
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'proponer_entrevista', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17) cuyo proceso sigue, aunque el aviso esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta). La primera entrevista (todavía no hubo una realizada) es en el local solo si el negocio es persona jurídica según la última consulta de su RUC (CV170) y el equipo verificó la dirección de ese local tal como está hoy (CV171). El momento no puede haber pasado ni quedar más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Guarda el local, que no cambia aunque el aviso pase a otro. Devuelve su id.';

-- reemplaza: empleo.trabajo_negocios_por_revisar (20270110100000_el_proceso_sigue.sql). Misma firma. Quien bloqueó al negocio ya no cuenta como alguien en Me interesa: igual que quien se retiró, no hace mirar su RUC.
create or replace function empleo.trabajo_negocios_por_revisar(p_lote integer) returns setof uuid
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_negocios uuid[];
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  perform nucleo.firmar_contexto(null, null);
  -- Quien sigue en Me interesa puede recibir una entrevista y entregar su
  -- celular aunque el aviso ya no se vea: el RUC de ese negocio se sigue
  -- mirando (R8, decisión 6). Una entrevista vigente siempre está en Me interesa.
  -- Quien bloqueó al negocio ya no recibe nada de él: no cuenta, como quien se
  -- retiró. Si contara, el RUC se seguiría mirando solo por un bloqueo, y el
  -- negocio lo notaría en lo que ese RUC le deja hacer (RF-TAL-13). Va escrito
  -- aquí y no con empleo.negocio_bloqueado, que se llamaría una vez por fila en
  -- una consulta de todos los negocios.
  perform nucleo.abrir_puerta_sin_negocio('empleo.trabajo_negocios_por_revisar');
  -- Primero el que hace más que no se consulta ni se intenta: uno que no se
  -- puede consultar queda al final de la fila hasta que le toque otra vez.
  v_negocios := array(
    with vistos as (
      select distinct d.negocio_id, p.pais_codigo
        from empleo.aviso_publicado p
        join control.aviso_publicado_de d on d.aviso_publicado_id = p.id
        where p.situacion = 'visible' and p.vence_en > pg_catalog.now() and p.estado = 'activo'
      union
      select p.negocio_id, a.pais_codigo
        from empleo.postulacion p
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where p.situacion = 'me_interesa' and p.estado = 'activo'
          and not exists (select 1 from empleo.bloqueo b
                          where b.cuenta_id = p.cuenta_id and b.negocio_id = p.negocio_id and b.estado = 'activo')
    )
    select v.negocio_id from vistos v
      cross join lateral (select max(r.consultado_en) as ultima from control.verificacion_negocio r
                          where r.negocio_id = v.negocio_id and r.estado = 'activo') u
      left join control.intento_de_revisar_ruc i on i.negocio_id = v.negocio_id
      where u.ultima is null
         or u.ultima < pg_catalog.now()
                       - pg_catalog.make_interval(hours => empleo.politica_de_hoy(v.pais_codigo, 'talento.horas_entre_revisiones_de_ruc'))
      order by greatest(u.ultima, i.intentado_en) nulls first, v.negocio_id
      limit p_lote);
  perform nucleo.cerrar_puerta();
  insert into control.intento_de_revisar_ruc (negocio_id, intentado_en)
    select n, pg_catalog.now() from pg_catalog.unnest(v_negocios) n
    on conflict (negocio_id) do update set intentado_en = excluded.intentado_en;
  return query select n from pg_catalog.unnest(v_negocios) with ordinality x(n, o) order by o;
end
$$;
comment on function empleo.trabajo_negocios_por_revisar(integer) is 'Los negocios con avisos a la vista y sin vencer, o con alguien en Me interesa que no lo bloqueó (RF-TAL-13), aunque su aviso ya no se vea (RF-TAL-23), cuya última consulta del RUC es más vieja que talento.horas_entre_revisiones_de_ruc de su país, vigente hoy (sin una, CV070): primero el que hace más que no se consulta ni se intenta, hasta el lote (de 1 a 1000). Anota el intento de cada uno en control.intento_de_revisar_ruc: uno que no se puede consultar no tapa a los demás. Solo coddvisor_trabajos sin contexto (CV083).';

-- reemplaza: empleo.cerrar_aviso (20270110090000_cerrar_con_motivo.sql). Misma firma. yaEstaba mira a quienes el negocio ve: si no, delataba un bloqueo en un aviso cerrado antes de R8.
create or replace function empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid, p_motivo text, p_desde text)
  returns jsonb
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('aviso', p_aviso_id, 'motivo', p_motivo, 'desde', p_desde));
  v_hecha jsonb;
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_ahora timestamptz;
  v_ids uuid[] := '{}';
  v_avisadas integer := 0;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar, que anotar el RUC y que la cola del equipo:
  -- cerrar y aprobar a la vez no sacan al público un aviso cerrado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El permiso, antes de responder un op_id ya hecho (como publicar_aviso).
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'cerrar_aviso', v_huella);
  if v_hecha is not null then
    return v_hecha;
  end if;
  if p_motivo is null or p_motivo not in ('termino', 'corregir') then
    raise exception 'Cerrar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Se cierra desde lo que el negocio vio: nunca a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio el aviso' using errcode = '22004';
  end if;
  select p.* into v_publico from empleo.aviso_publicado p
    where p.id = p_aviso_id
      and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    -- No «for update»: quien quita su postulación de la lista la escribe dos
    -- veces, y la segunda revisa sus claves foráneas (for key share) sobre esta
    -- fila mientras el cierre espera esa postulación. Se trabarían entre sí.
    -- Con postular (for share) sigue chocando, que es lo que hace falta.
    for no key update;
  -- No se hace nada y se responde cómo está si:
  --   ya no está como lo vio (otro lo cerró, lo publicó o el RUC lo pausó);
  --   el equipo lo retiró: cerrar no deshace un retiro (RF-TAL-17);
  --   quiere corregir algo que ya no se muestra: ya lo puede cambiar.
  if v_aviso.situacion <> p_desde
     or (v_aviso.situacion = 'rechazado'
         and empleo.retirada_por_el_equipo(v_tenant, p_aviso_id, v_publico.numero_de_version))
     or (p_motivo = 'corregir' and v_aviso.situacion in ('borrador', 'rechazado', 'cerrado')) then
    -- Se anota igual: el mismo pedido, repetido cuando el aviso ya volvió a
    -- estar como lo vio, no lo cierra.
    v_resultado := pg_catalog.jsonb_build_object('situacion', v_aviso.situacion, 'avisadas', 0, 'yaEstaba', true);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'cerrar_aviso', p_aviso_id, v_huella, v_resultado);
    return v_resultado;
  end if;
  -- La hora se toma con la cara pública trabada: quien postuló antes de este
  -- candado ya confirmó y entra; quien espera, ya no lo encuentra a la vista.
  v_ahora := pg_catalog.clock_timestamp();

  if p_motivo = 'termino' then
    perform nucleo.abrir_puerta('empleo.cerrar_aviso');
    -- Trabadas por id: retirar o responder a la vez espera o ya terminó.
    perform 1 from empleo.postulacion p
      where p.aviso_publicado_id = p_aviso_id and p.negocio_id = v_tenant and p.situacion = 'enviada'
      order by p.id for update;
    -- En una sentencia aparte, ya con las filas trabadas: lo que se retiró o
    -- se respondió mientras esperaba aquí ya se ve.
    select coalesce(pg_catalog.array_agg(e.id), '{}'), (pg_catalog.count(*) filter (where e.la_ve))::integer
      into v_ids, v_avisadas
      from empleo.esperan_respuesta(v_tenant, p_aviso_id, v_ahora) e;
    update empleo.postulacion set situacion = 'aviso_cerrado' where id = any (v_ids);
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
      select nucleo.uuid_nuevo(), p.id, p.cuenta_id, 'aviso_cerrado', 'aviso', v_ahora
      from empleo.postulacion p where p.id = any (v_ids);
    perform nucleo.cerrar_puerta();
  end if;

  if v_aviso.situacion <> 'cerrado' then
    update empleo.aviso set situacion = 'cerrado' where tenant_id = v_tenant and id = p_aviso_id;
  end if;
  -- Si esperaba al equipo, su caso se retira: lo que el equipo lea después no aprueba nada.
  update control.revision_del_equipo r
    set situacion = 'cerrada_por_el_negocio', resuelto_por = nucleo.cuenta_actual(), resuelto_en = pg_catalog.now()
    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
      and r.situacion = 'pendiente' and r.estado = 'activo';
  -- La cara pública. Un plazo que ya pasó se queda: borrarlo volvería a mostrar
  -- como enviado lo que la persona ya leyó cerrado. Lo ya cerrado sin nada que
  -- cambiar no se vuelve a escribir: su última hora dice cuándo terminó.
  if v_publico.situacion in ('visible', 'pausado') then
    update empleo.aviso_publicado set situacion = 'cerrado',
        corregir_hasta = case when p_motivo = 'corregir' then empleo.plazo_para_corregir(v_publico, v_ahora) end
      where id = p_aviso_id;
  elsif p_motivo = 'termino' and v_publico.corregir_hasta > v_ahora then
    update empleo.aviso_publicado set corregir_hasta = null where id = p_aviso_id;
  end if;

  -- Terminar lo ya terminado no cambió nada. Mira avisadas, que no cuenta a quien
  -- bloqueó al negocio: con las que pasaron (v_ids), un aviso cerrado antes de R8
  -- diría que alguien más esperaba, y solo de quien lo bloqueó (RF-TAL-13). A esa
  -- persona el cierre le llega igual.
  v_resultado := pg_catalog.jsonb_build_object('situacion', 'cerrado', 'avisadas', v_avisadas,
    'yaEstaba', v_aviso.situacion = 'cerrado' and v_avisadas = 0
                and not coalesce(v_publico.corregir_hasta > v_ahora, false));
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cerrar_aviso', p_aviso_id, v_huella, v_resultado);
  return v_resultado;
end
$$;
comment on function empleo.cerrar_aviso(uuid, uuid, text, text) is 'Cierra un aviso del negocio abierto (CV043 si no es suyo), con el permiso de publicar en su local (CV044), por su motivo (22023 si no es de la lista) y desde lo que vio (p_desde; vacío, 22004). Con termino, cada postulación que se lee enviada (empleo.esperan_respuesta) pasa a aviso_cerrado con su paso dado por el aviso y libera su cupo; también termina uno que se estaba corrigiendo. Con corregir, nadie recibe nada y se fija hasta cuándo (empleo.plazo_para_corregir). Me interesa y lo ya respondido no cambian. Deja de mostrarse y, si esperaba al equipo, su caso de primer aviso o de aviso retirado queda cerrada_por_el_negocio. Devuelve situacion, avisadas (cuántas recibieron el cierre, solo las que ve el negocio) y yaEstaba: verdadero si no hizo nada porque ya no está como se vio, porque el equipo lo retiró (RF-TAL-17), porque ya se puede corregir o porque ya estaba terminado. Toma el candado del negocio. El mismo op_id repetido devuelve lo mismo; con otro aviso, motivo o desde, CV051 (RF-TAL-23).';

-- Lo que decían del código CV080, que ya no levanta ninguna puerta, y qué responden las que cambiaron sin tocarse.
comment on function empleo.bloquear_negocio(uuid, uuid) is 'La persona abierta por el portero bloquea al negocio del aviso de una postulación suya (CV043 si no lo es): desde entonces el negocio no ve sus postulaciones, no le escribe ni le propone entrevistas (CV064, como si se hubiera retirado), ella tampoco le escribe (CV081), y su entrevista vigente con él se cancela por ella (una aceptada cuya hora ya pasó queda realizada) y se anota en la línea de tiempo. Bloquear otra vez no cambia nada. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051. Reportar al negocio llega con RF-TAL-17.';
comment on function empleo.cancelar_entrevista_del_negocio(uuid, uuid, integer) is 'El negocio abierto cancela una entrevista vigente de una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13), con su membresía vigente y el permiso de revisar en el local (CV042, CV044, CV043), revisados después de cada espera, y la versión que vio (CV076 si cambió o ya no está vigente). Una aceptada cuya hora ya pasó ya se hizo: CV077 con ya_paso en el detalle, y no se anota nada. Desde entonces el celular deja de entregarse. Anota el paso en la línea de tiempo. Si la persona ya la había aceptado, con el candado empleo.cancelaciones del negocio la anota en control.cancelacion_del_negocio con la hora del reloj y, con talento.cancelaciones_para_revisar en talento.dias_de_cancelaciones días, deja al negocio en la cola del equipo (empleo.revisar_cancelaciones). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';
comment on function empleo.celular_de_postulacion(uuid, uuid) is 'El celular que envió la persona, para el negocio abierto, solo con una entrevista aceptada y vigente de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue), y hasta las horas de talento.horas_celular_despues vigentes el día en que la persona aceptó, contadas desde la hora de la entrevista (CV079 si no; cancelada, deja de entregarse en el acto). Pide el permiso de revisar en el local (CV044) y una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13). Anota cada entrega, también la de un op_id repetido, en empleo.celular_visto, que la persona ve, y la lectura del negocio (puerta contacto) una vez por día, sin gastar lecturas. El mismo op_id repetido no anota otra operación; con otra postulación, CV051. Es la única puerta que lo lee y lo anota (RF-TAL-11); empleo.contacto_de_postulacion solo la llama. Con él devuelve hasta cuándo se puede ver (visible_hasta) y la hora en que se entregó, la misma que queda anotada (visto_en): con las dos, la pantalla cuenta lo que falta sin creerle a su reloj y deja de mostrarlo a tiempo.';
comment on table empleo.bloqueo is 'La persona bloqueó a un negocio (RF-TAL-13, decisión 4 del 7-dic-2026): desde entonces el negocio no ve sus postulaciones, no le escribe ni le propone entrevistas (CV064, como si se hubiera retirado), y su entrevista vigente con él quedó cancelada por ella. Uno vigente por persona y negocio. Desbloquear y reportar al negocio (RF-TAL-17) llegan después.';
