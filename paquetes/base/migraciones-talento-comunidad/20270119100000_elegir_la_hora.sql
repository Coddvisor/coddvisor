-- R48 de Talento: la persona elige la hora de su entrevista (RF-TAL-56), en
-- arquitectura/talento/rondas/r48-la-persona-elige-la-hora. Segunda parte: qué
-- horas quedan, ofrecerlas, elegir una y decir que ninguna acomoda. Lo que se
-- lee de una invitación va en la que sigue.
--
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Qué horas quedan
-- ---------------------------------------------------------------------------
create function empleo.horas_libres(p_negocio uuid, p_local uuid, p_desde timestamptz, p_hasta timestamptz,
                                    p_minutos integer, p_minutos_de_fabrica integer, p_ahora timestamptz)
  returns timestamptz[]
  language sql
  stable
  set search_path = pg_catalog, pg_temp
  as $$
    select coalesce(pg_catalog.array_agg(h.hora order by h.hora), '{}')
      from pg_catalog.generate_series(p_desde, p_hasta - pg_catalog.make_interval(mins => p_minutos),
                                      pg_catalog.make_interval(mins => p_minutos)) as h(hora)
      where h.hora > p_ahora
        and not exists (
          select 1 from empleo.entrevista e
          where e.negocio_id = p_negocio and e.establecimiento_id = p_local
            and e.situacion in ('aceptada', 'realizada') and e.estado = 'activo'
            -- Ninguna dura más de un día (entrevista_minutos_validos): con esto no se recorren las de siempre.
            and e.inicia_en > p_desde - interval '1 day' and e.inicia_en < p_hasta
            -- Por cruce y no por día: una de las 23:50 sigue pasada la medianoche. Una aceptada antes de R48
            -- no dice cuándo termina: se le cuentan los minutos de fábrica (plan, decisión 3).
            and pg_catalog.tstzrange(e.inicia_en, coalesce(e.termina_en,
                  e.inicia_en + pg_catalog.make_interval(mins => p_minutos_de_fabrica)), '[)')
                && pg_catalog.tstzrange(h.hora, h.hora + pg_catalog.make_interval(mins => p_minutos), '[)'))
  $$;
comment on function empleo.horas_libres(uuid, uuid, timestamptz, timestamptz, integer, integer, timestamptz) is 'Las horas de un rango que quedan libres en un local, en orden (RF-TAL-56): cada tantos minutos desde p_desde, las que caben enteras antes de p_hasta, todavía no pasaron en p_ahora y no se cruzan con una entrevista aceptada o realizada de ese local. Pide la puerta del negocio abierta: sin ella solo se ve lo de la persona, y todo parecería libre. Quien la llama para aceptar toma antes, en otra sentencia, la traba del local (empleo.trabar_horas_del_local). La única que decide qué está libre.';
revoke execute on function empleo.horas_libres(uuid, uuid, timestamptz, timestamptz, integer, integer, timestamptz) from public;
grant execute on function empleo.horas_libres(uuid, uuid, timestamptz, timestamptz, integer, integer, timestamptz) to coddvisor_puertas_empleo;

create function empleo.con_su_oferta(p_entrevista empleo.entrevista, p_pais_codigo text) returns empleo.entrevista
  language plpgsql
  stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  -- Una propuesta de antes de R48 ofrecía una sola hora, sin decir cuánto dura.
  if p_entrevista.id is not null and p_entrevista.minutos is null then
    p_entrevista.minutos := empleo.politica_de_hoy(p_pais_codigo, 'talento.minutos_de_entrevista');
    p_entrevista.ofrece_desde := p_entrevista.inicia_en;
    p_entrevista.ofrece_hasta := p_entrevista.inicia_en + pg_catalog.make_interval(mins => p_entrevista.minutos);
  end if;
  return p_entrevista;
end
$$;
comment on function empleo.con_su_oferta(empleo.entrevista, text) is 'La entrevista con lo que ofrece. Una de antes de R48, que no lo dice, se lee como una sola hora con los minutos de fábrica (talento.minutos_de_entrevista). No la cambia en la tabla.';
revoke execute on function empleo.con_su_oferta(empleo.entrevista, text) from public;
grant execute on function empleo.con_su_oferta(empleo.entrevista, text) to coddvisor_puertas_empleo;

create function empleo.horas_de_la_entrevista(p_entrevista empleo.entrevista, p_pais_codigo text, p_ahora timestamptz)
  returns timestamptz[]
  language plpgsql
  stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_entrevista empleo.entrevista := empleo.con_su_oferta(p_entrevista, p_pais_codigo);
begin
  return empleo.horas_libres(v_entrevista.negocio_id, v_entrevista.establecimiento_id, v_entrevista.ofrece_desde,
    v_entrevista.ofrece_hasta, v_entrevista.minutos,
    empleo.politica_de_hoy(p_pais_codigo, 'talento.minutos_de_entrevista'), p_ahora);
end
$$;
comment on function empleo.horas_de_la_entrevista(empleo.entrevista, text, timestamptz) is 'Las horas libres de lo que ofrece una entrevista propuesta (empleo.horas_libres). Pide la puerta del negocio abierta.';
revoke execute on function empleo.horas_de_la_entrevista(empleo.entrevista, text, timestamptz) from public;
grant execute on function empleo.horas_de_la_entrevista(empleo.entrevista, text, timestamptz) to coddvisor_puertas_empleo;

create function empleo.horas_para_la_persona(p_entrevista empleo.entrevista, p_pais_codigo text, p_cuenta uuid,
                                             p_tenant_previo uuid, p_ahora timestamptz)
  returns timestamptz[]
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_horas timestamptz[];
begin
  -- Con la persona abierta solo se ve lo suyo: para saber qué está ocupado se
  -- abre el negocio de esta entrevista, ningún otro, y solo salen horas libres.
  perform nucleo.firmar_contexto(p_entrevista.negocio_id, p_cuenta);
  perform nucleo.abrir_puerta('empleo.horas_para_la_persona');
  v_horas := empleo.horas_de_la_entrevista(p_entrevista, p_pais_codigo, p_ahora);
  perform nucleo.cerrar_puerta();
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  return v_horas;
end
$$;
comment on function empleo.horas_para_la_persona(empleo.entrevista, text, uuid, uuid, timestamptz) is 'Las horas libres de una entrevista propuesta a la persona, leídas abriendo el negocio de esa entrevista solo dentro de la llamada (RF-TAL-56). Nunca dice qué hora está ocupada ni por quién. La llaman empleo.mi_entrevista, empleo.mis_postulaciones y empleo.aceptar_entrevista, con una entrevista que ya se sabe de la persona; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('empleo.horas_para_la_persona(empleo.entrevista, text, uuid, uuid, timestamptz)');

create function empleo.trabar_horas_del_local(p_negocio uuid, p_local uuid) returns void
  language sql
  set search_path = pg_catalog, pg_temp
  as $$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.horas|' || p_negocio::text || '|' || p_local::text, 0)) $$;
comment on function empleo.trabar_horas_del_local(uuid, uuid) is 'La traba de las horas de un local, hasta el fin de la transacción: dos personas que eligen a la vez pasan de a una. Va siempre al final, después de la persona, la postulación y la entrevista, y en su propia sentencia: junto con la lectura, leería lo de antes de esperar.';
revoke execute on function empleo.trabar_horas_del_local(uuid, uuid) from public;
grant execute on function empleo.trabar_horas_del_local(uuid, uuid) to coddvisor_puertas_empleo;


-- ---------------------------------------------------------------------------
-- El negocio ofrece horas
-- ---------------------------------------------------------------------------
-- contraer: la firma de empleo.proponer_entrevista sin hasta cuándo ni cada
-- cuántos minutos se elimina en la misma migración que crea la nueva (BD-14): con
-- las dos, la llamada del servidor publicado sería ambigua. Los dos parámetros
-- nuevos nacen vacíos: quien llama sin ellos ofrece una sola hora.
drop function empleo.proponer_entrevista(uuid, uuid, date, time, text);
create function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time, p_modalidad text,
                                           p_hasta time default null, p_minutos integer default null)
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
  v_minutos integer;
  v_hasta timestamptz;
  v_pedido jsonb;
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
  -- Lo nuevo entra en la huella solo si viene: un reintento de un pedido de antes de R48 lleva la de antes.
  v_pedido := pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'fecha', p_fecha, 'hora', p_hora,
    'modalidad', p_modalidad);
  if p_hasta is not null then
    v_pedido := v_pedido || pg_catalog.jsonb_build_object('hasta', p_hasta);
  end if;
  if p_minutos is not null then
    v_pedido := v_pedido || pg_catalog.jsonb_build_object('minutos', p_minutos);
  end if;
  v_huella := empleo.huella(v_pedido);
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
  -- Una invitación que se quedó sin horas libres la cierra la que sigue: nadie la canceló (plan, decisión 5).
  if v_vigente.situacion = 'propuesta'
     and empleo.horas_de_la_entrevista(v_vigente, v_local.pais_codigo, pg_catalog.clock_timestamp()) = '{}' then
    update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'negocio', cancelada_en = pg_catalog.now(),
        cierre_sin_hora = 'sin_horas'
      where id = v_vigente.id;
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_cancelada', 'negocio',
              pg_catalog.clock_timestamp(), v_vigente.id);
    v_vigente.id := null;
  end if;
  if v_vigente.id is not null then
    raise exception 'La postulación ya tiene una entrevista vigente' using errcode = 'CV075';
  end if;
  -- Después de CV074 y CV075, para que una postulación fuera de Me interesa no delate el bloqueo.
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La persona no recibe propuestas de este negocio' using errcode = 'CV080';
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
  v_minutos := coalesce(p_minutos, empleo.politica_de_hoy(v_local.pais_codigo, 'talento.minutos_de_entrevista'));
  if p_minutos is not null and p_minutos <> all (empleo.minutos_para_ofrecer(v_local.pais_codigo)) then
    raise exception 'No se puede ofrecer cada esos minutos' using errcode = '22023';
  end if;
  -- Sin hasta cuándo, una sola hora. El rango es de un solo día: termina antes de la medianoche del local.
  v_hasta := case when p_hasta is null then v_inicia + pg_catalog.make_interval(mins => v_minutos)
                  else (p_fecha + p_hasta) at time zone v_local.zona_horaria end;
  if v_hasta < v_inicia + pg_catalog.make_interval(mins => v_minutos) then
    raise exception 'En ese rango no cabe ninguna hora' using errcode = '22023';
  end if;
  -- La última hora empieza sus minutos antes de v_hasta: todas caben en el plazo.
  if v_inicia <= pg_catalog.now()
     or v_hasta - pg_catalog.make_interval(mins => v_minutos) > pg_catalog.now() + pg_catalog.make_interval(days => v_dias) then
    raise exception 'El día y la hora quedan fuera del plazo' using errcode = 'CV077', detail = v_dias::text;
  end if;
  if empleo.horas_libres(v_tenant, v_local.establecimiento_id, v_inicia, v_hasta, v_minutos,
       empleo.politica_de_hoy(v_local.pais_codigo, 'talento.minutos_de_entrevista'), pg_catalog.clock_timestamp()) = '{}' then
    raise exception 'Todas las horas ofrecidas están ocupadas en ese local' using errcode = 'CV361';
  end if;

  v_id := nucleo.uuid_nuevo();
  insert into empleo.entrevista (id, postulacion_id, cuenta_id, inicia_en, modalidad, situacion, propuesta_en,
      establecimiento_id, ofrece_desde, ofrece_hasta, minutos)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, v_inicia, p_modalidad, 'propuesta', pg_catalog.now(),
            v_local.establecimiento_id, v_inicia, v_hasta, v_minutos);
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_propuesta', 'negocio',
            pg_catalog.clock_timestamp(), v_id);
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'proponer_entrevista', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text, time, integer) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), y ofrece las horas de un día, en el huso del local: desde p_hora hasta p_hasta, cada p_minutos (uno de empleo.minutos_para_ofrecer, o el de fábrica si va vacío; 22023 si es otro o si no cabe ninguna hora). Sin p_hasta ofrece una sola hora (RF-TAL-56). Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064) cuyo proceso sigue, aunque el aviso esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta, y una propuesta a la que no le queda ninguna hora libre la cierra esta, con cierre_sin_hora en sin_horas), de una persona que no bloqueó al negocio (CV080). La primera entrevista (todavía no hubo una realizada) es en el local solo si el negocio es persona jurídica según la última consulta de su RUC (CV170) y el equipo verificó la dirección de ese local tal como está hoy (CV171). La primera hora no puede haber pasado ni la última quedar más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Si todas las horas ya están ocupadas en ese local, no se propone (CV361). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Guarda el local, que no cambia aunque el aviso pase a otro. Devuelve su id.';
select nucleo.preparar_puerta('empleo.proponer_entrevista(uuid, uuid, date, time, text, time, integer)');
grant execute on function empleo.proponer_entrevista(uuid, uuid, date, time, text, time, integer) to coddvisor_app;


-- ---------------------------------------------------------------------------
-- La persona elige una, o dice que ninguna le acomoda
-- ---------------------------------------------------------------------------
-- contraer: la firma de empleo.aceptar_entrevista sin la hora elegida se elimina
-- en la misma migración que crea la nueva (BD-14). El parámetro nuevo nace vacío:
-- quien llama sin él acepta la primera hora ofrecida, la que la web de antes muestra.
drop function empleo.aceptar_entrevista(uuid, uuid, integer);
create function empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer,
                                          p_inicia_en timestamptz default null)
  returns text
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  -- La hora entra en la huella solo si viene: un reintento de un pedido de antes de R48 lleva la de antes.
  v_huella text := empleo.huella(case when p_inicia_en is null then pg_catalog.jsonb_build_object('entrevista', p_entrevista)
    else pg_catalog.jsonb_build_object('entrevista', p_entrevista, 'iniciaEn', extract(epoch from p_inicia_en)) end);
  v_entrevista empleo.entrevista;
  v_negocio uuid;
  v_aviso uuid;
  v_pais text;
  v_hora timestamptz;
  v_ahora timestamptz;
  v_libres timestamptz[];
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'aceptar_entrevista', v_huella) is not null then
    return 'aceptada';
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  if not exists (select 1 from empleo.postulacion p
                 where p.id = v_entrevista.postulacion_id and p.cuenta_id = v_cuenta and p.situacion = 'me_interesa') then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  -- La misma regla que al proponer: cerrado o vencido, el proceso sigue;
  -- detenido, lo que se propuso antes no se acepta (R8, decisión 6).
  select p.negocio_id, p.aviso_publicado_id into strict v_negocio, v_aviso
    from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
  if not empleo.el_proceso_sigue(v_negocio, v_aviso) then
    raise exception 'El proceso de este aviso está detenido' using errcode = 'CV043';
  end if;
  if v_entrevista.situacion <> 'propuesta' or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = v_aviso;
  v_entrevista := empleo.con_su_oferta(v_entrevista, v_pais);
  -- Quien llama sin la hora (la web de antes de R48) acepta la que veía: la primera.
  v_hora := coalesce(p_inicia_en, v_entrevista.inicia_en);
  -- En este orden: que se haya ofrecido, que no haya pasado y que no esté
  -- ocupada. Al revés, alguien con su propia invitación podría preguntar hora
  -- por hora y averiguar la agenda del local.
  if v_hora < v_entrevista.ofrece_desde
     or pg_catalog.mod(extract(epoch from v_hora - v_entrevista.ofrece_desde), v_entrevista.minutos * 60) <> 0
     or v_hora + pg_catalog.make_interval(mins => v_entrevista.minutos) > v_entrevista.ofrece_hasta then
    raise exception 'El negocio no ofreció esa hora' using errcode = '22023';
  end if;
  -- La regla de la primera entrevista se mira otra vez sobre el local de la
  -- entrevista, el que tenía el aviso al proponerla: si la dirección cambió o
  -- la marca se revocó desde entonces, no se acepta (decisión del 12-dic-2026;
  -- R8, decisión 13).
  if v_entrevista.modalidad = 'en_local'
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    if empleo.motivo_sin_en_local_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta,
         nucleo.tenant_actual()) is not null then
      raise exception 'La primera entrevista en el local ya no tiene la dirección verificada' using errcode = 'CV171';
    end if;
  end if;
  -- La traba del local, al final y en su propia sentencia: lo que se lee después
  -- ya cuenta lo que confirmó quien la tenía. Y la hora del reloj, no la de
  -- inicio de la transacción: la espera pudo cruzarla.
  perform empleo.trabar_horas_del_local(v_negocio, v_entrevista.establecimiento_id);
  v_ahora := pg_catalog.clock_timestamp();
  if v_hora <= v_ahora then
    -- hora_ya_paso: pasó esa, y de las que se ofrecieron todavía hay una por venir.
    raise exception 'La entrevista ya pasó' using errcode = 'CV077',
      detail = case when v_entrevista.ofrece_hasta - pg_catalog.make_interval(mins => v_entrevista.minutos) > v_ahora
                    then 'hora_ya_paso' else 'ya_paso' end;
  end if;
  v_libres := empleo.horas_para_la_persona(v_entrevista, v_pais, v_cuenta, nucleo.tenant_actual(), v_ahora);
  if v_hora <> all (v_libres) then
    -- La web de antes de R48 no conoce CV360: lee que la entrevista cambió.
    if p_inicia_en is null then
      raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
    end if;
    raise exception 'Esa hora se acaba de ocupar' using errcode = 'CV360';
  end if;
  begin
    update empleo.entrevista set situacion = 'aceptada', aceptada_en = pg_catalog.now(), inicia_en = v_hora,
        termina_en = v_hora + pg_catalog.make_interval(mins => v_entrevista.minutos),
        ofrece_desde = v_entrevista.ofrece_desde, ofrece_hasta = v_entrevista.ofrece_hasta, minutos = v_entrevista.minutos
      where id = p_entrevista and cuenta_id = v_cuenta;
  -- El respaldo, entrevista_sin_cruces: su detalle trae la otra entrevista y no sale de aquí.
  exception when exclusion_violation then
    raise exception 'Esa hora se acaba de ocupar' using errcode = case when p_inicia_en is null then 'CV076' else 'CV360' end;
  end;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_aceptada', 'persona',
            pg_catalog.clock_timestamp(), p_entrevista);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'aceptar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'aceptada'));
  return 'aceptada';
end
$$;
comment on function empleo.aceptar_entrevista(uuid, uuid, integer, timestamptz) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), que sigue propuesta en la versión que vio (CV076), con la hora que eligió (RF-TAL-56); sin ella, la primera que se ofreció. Una primera entrevista en el local se acepta solo si el local de la entrevista todavía la permite (empleo.motivo_sin_en_local: persona jurídica y dirección verificada tal como está hoy); si no, CV171. De la hora mira, en este orden, que sea una de las ofrecidas (22023), que no haya pasado (CV077, con hora_ya_paso en el detalle si todavía queda otra por venir, o ya_paso) y, con la traba del local, que siga libre (CV360, sin decir de quién es; CV076 si llamó sin la hora). Desde entonces ocupa sus minutos en ese local, el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista u otra hora, CV051.';
select nucleo.preparar_puerta('empleo.aceptar_entrevista(uuid, uuid, integer, timestamptz)');
grant execute on function empleo.aceptar_entrevista(uuid, uuid, integer, timestamptz) to coddvisor_app;

create function empleo.ninguna_me_acomoda(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'ninguna_me_acomoda', v_huella) is not null then
    return 'cancelada';
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  -- Solo mientras nadie eligió: una ya aceptada se cancela.
  if v_entrevista.situacion <> 'propuesta' or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'persona', cancelada_en = pg_catalog.now(),
      cierre_sin_hora = 'ninguna_acomoda'
    where id = p_entrevista and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_cancelada', 'persona',
            pg_catalog.clock_timestamp(), p_entrevista);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'ninguna_me_acomoda', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;
comment on function empleo.ninguna_me_acomoda(uuid, uuid, integer) is 'La persona abierta por el portero dice que ninguna de las horas que le ofrecieron le acomoda (RF-TAL-56): su invitación, todavía propuesta y en la versión que vio (CV076; CV043 si no es suya), termina con cierre_sin_hora en ninguna_acomoda. No es una cancelación: no cuenta en contra de nadie, la postulación sigue en Me interesa y el negocio puede ofrecer otras. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';
select nucleo.preparar_puerta('empleo.ninguna_me_acomoda(uuid, uuid, integer)');
grant execute on function empleo.ninguna_me_acomoda(uuid, uuid, integer) to coddvisor_app;


-- ---------------------------------------------------------------------------
-- Olvidar a la persona vacía también cómo terminó su invitación (RF-TAL-16)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.vaciar_postulacion (20261228140000_lo_vaciado_queda_eliminado.sql).
create or replace function empleo.vaciar_postulacion(p_id uuid) returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_contexto record;
  v_negocio uuid;
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- La conversación entera, también lo que escribió el negocio: no queda texto ni cuenta.
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.entrevista set cuenta_id = null, situacion = 'olvidada', olvidado_en = pg_catalog.now(),
      -- Qué dijo de las horas que le ofrecieron, también (RF-TAL-16).
      cierre_sin_hora = null, estado = 'eliminado'
    where postulacion_id = p_id;
  -- Cuándo vio el negocio su celular y si silenció la conversación.
  update empleo.celular_visto set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.silencio set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella del
  -- texto: se vacía abriendo el negocio solo para eso, y se vuelve al
  -- contexto de quien llamó. Repetir ese op_id después da CV051.
  select d.negocio_id into v_negocio from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    where p.id = p_id;
  if v_negocio is not null then
    perform nucleo.firmar_contexto(v_negocio, null);
    update empleo.operacion o set huella = null, resultado = null
      where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
        and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  end if;
  -- El bloqueo hecho desde esta postulación pierde la postulación y sigue
  -- valiendo para la persona y el negocio (RF-TAL-13): la cuenta queda en el
  -- bloqueo, no ligada a la postulación vaciada. Olvidar a la persona entera
  -- (olvidar_persona_de) vacía antes la cuenta de sus bloqueos, que ya no
  -- ligan a nadie y conservan su postulación. Las operaciones guardadas
  -- de la persona que apuntan a la postulación, a sus mensajes o a sus
  -- entrevistas se vacían: su cuenta y la huella de lo que escribió la
  -- volvían a ligar a la postulación vaciada (revisión adversaria de R5).
  update empleo.bloqueo set postulacion_id = null where postulacion_id = p_id and cuenta_id is not null;
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null
      and (o.resultado_id = p_id
           or o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id)
           or o.resultado_id in (select e.id from empleo.entrevista e where e.postulacion_id = p_id));
  -- Vaciada u olvidada, la postulación queda eliminado, como lo que cuelga de
  -- ella: una sola forma para los dos caminos, y el aviso deja de contarla
  -- (R10, decisión 14).
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where id = p_id;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where postulacion_id = p_id;
end
$$;

comment on column empleo.operacion_de_persona.tipo is 'Qué operación fue: guardar_perfil, postular, retirar_postulacion, aceptar_entrevista, cancelar_entrevista, ninguna_me_acomoda, escribir_mensaje, silenciar_conversacion, bloquear_negocio o aceptar_terminos.';
