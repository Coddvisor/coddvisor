-- Enviar otra vez y cancelar una invitación al equipo de Coddvisor (RF-TAL-52; R44
-- de Talento, T7).
--
--   * identidad.enviar_otra_vez_al_equipo: un envío nuevo, con otro enlace y otro
--     plazo. El anterior deja de servir. Da un acceso, así que pide un código nuevo de
--     la app y cuenta para el tope del día.
--   * identidad.cancelar_invitacion_al_equipo: la deja sin efecto. No pide código ni
--     espera a que se encienda sumar gente: quitar no demora.
--
-- Las dos van sobre el envío que vio la pantalla: si otra persona la envió otra vez en
-- medio, responden que ya cambió.
--
-- El orden de los candados: la operación, las invitaciones a ese correo, la fila de la
-- invitación, el rol, el tope y la app de quien la envía. Con el último se vuelve a mirar
-- si quien lo pide todavía puede: pudieron quitarle el acceso mientras esperaba.
--
-- Errores propios: CV460 la invitación no existe en este sistema, CV466 ya cambió desde
-- que se vio y CV467 ya no espera (el detalle dice cómo quedó: aceptada, vencida o
-- cancelada). Usa además CV051, CV052, CV053, CV056, CV088, CV360, CV361, CV464 y CV465.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.invitacion_que_espera(p_sistema text, p_invitacion uuid, p_envio integer) returns control.invitacion_al_equipo
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_invitacion control.invitacion_al_equipo;
begin
  -- Antes que la fila, el candado de ese correo: es el orden de quien recibe un lugar.
  perform identidad.trabar_invitaciones_de(i.correo) from control.invitacion_al_equipo i where i.id = p_invitacion;
  select i.* into v_invitacion from control.invitacion_al_equipo i
    where i.id = p_invitacion and i.sistema = p_sistema for update;
  if not found then
    raise exception 'La invitación no existe en este sistema' using errcode = 'CV460';
  end if;
  -- La hora del reloj: pudo vencer mientras se esperaba la fila.
  if v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no espera respuesta' using errcode = 'CV467',
      detail = case when v_invitacion.situacion = 'pendiente' then 'vencida' else v_invitacion.situacion end;
  end if;
  if v_invitacion.numero_de_envio is distinct from p_envio then
    raise exception 'La invitación cambió desde que se vio' using errcode = 'CV466';
  end if;
  return v_invitacion;
end
$$;
comment on function identidad.invitacion_que_espera(text, uuid, integer) is 'La invitación al equipo de ese sistema, trabada, si todavía espera y sigue en el envío que se vio. Si no existe, CV460; si ya no espera, CV467, con cómo quedó; si se envió otra vez, CV466 (RF-TAL-52).';
revoke execute on function identidad.invitacion_que_espera(text, uuid, integer) from public;
grant execute on function identidad.invitacion_que_espera(text, uuid, integer) to coddvisor_puertas_identidad;

create function identidad.enviar_otra_vez_al_equipo(p_op_id uuid, p_paso bigint, p_invitacion uuid, p_envio integer)
  returns table (id uuid, numero_de_envio integer, vence_en timestamptz, enlace text)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'enviar_otra_vez', nucleo.equipo_sistema_actual(), 'invitacion', p_invitacion, 'envio', p_envio));
  v_hecha jsonb;
  v_invitacion control.invitacion_al_equipo;
  v_envio integer;
  v_enlace text;
  v_vence timestamptz;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'enviar_otra_vez', v_huella);
  if v_hecha is not null then
    v_envio := (v_hecha ->> 'envio')::integer;
    return query select p_invitacion, v_envio, (v_hecha ->> 'venceEn')::timestamptz,
      (select identidad.enlace_al_equipo(i.id, i.numero_de_envio) from control.invitacion_al_equipo i
        where i.id = p_invitacion and i.situacion = 'pendiente' and i.numero_de_envio = v_envio
          and i.vence_en > pg_catalog.clock_timestamp());
    return;
  end if;
  v_invitacion := identidad.invitacion_que_espera(v_sistema, p_invitacion, p_envio);
  if not identidad.rol_del_equipo_vigente(v_invitacion.rol_del_equipo, v_sistema, true) then
    raise exception 'Ese rol ya no se da al invitar en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_tope_de_invitaciones(v_sistema);
  perform identidad.exigir_codigo_del_equipo(p_paso);
  perform identidad.revisar_quien_suma();

  v_envio := v_invitacion.numero_de_envio + 1;
  v_enlace := identidad.enlace_al_equipo(p_invitacion, v_envio);
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'));
  update control.invitacion_al_equipo
     set numero_de_envio = v_envio, vence_en = v_vence,
         huella_del_enlace = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_enlace, 'UTF8')), 'hex')
   where id = p_invitacion;
  insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio)
    values (nucleo.uuid_nuevo(), 'invitacion_al_equipo', p_invitacion, v_envio);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_reenviada', v_actor, p_invitacion);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'enviar_otra_vez', v_huella,
    pg_catalog.jsonb_build_object('envio', v_envio, 'venceEn', v_vence));
  return query select p_invitacion, v_envio, v_vence, v_enlace;
end
$$;
comment on function identidad.enviar_otra_vez_al_equipo(uuid, bigint, uuid, integer) is 'Envía otra vez una invitación al equipo que espera, sobre el envío que se vio: sale un enlace nuevo, el anterior deja de servir y el plazo empieza otra vez (RF-TAL-52). Pide lo mismo que invitar y cuenta para el tope (CV052, CV088, CV053, CV464, CV465). Si no existe, CV460; si ya cambió, CV466; si ya no espera, CV467. Repetir con el mismo op_id da lo mismo. Devuelve lo mismo que identidad.invitar_al_equipo.';
select nucleo.preparar_puerta('identidad.enviar_otra_vez_al_equipo(uuid, bigint, uuid, integer)');
grant execute on function identidad.enviar_otra_vez_al_equipo(uuid, bigint, uuid, integer) to coddvisor_app;

create function identidad.cancelar_invitacion_al_equipo(p_op_id uuid, p_invitacion uuid, p_envio integer) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'cancelar_al_equipo', nucleo.equipo_sistema_actual(), 'invitacion', p_invitacion, 'envio', p_envio));
begin
  perform identidad.revisar_quienes();
  if identidad.operacion_del_equipo_hecha(p_op_id, 'cancelar', v_huella) is not null then
    return;
  end if;
  perform identidad.invitacion_que_espera(nucleo.equipo_sistema_actual(), p_invitacion, p_envio);
  perform identidad.revisar_quienes();
  update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where id = p_invitacion;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), nucleo.equipo_sistema_actual(), 'panel', 'invitacion_cancelada', nucleo.equipo_actual(), p_invitacion);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'cancelar', v_huella, '{}'::jsonb);
end
$$;
comment on function identidad.cancelar_invitacion_al_equipo(uuid, uuid, integer) is 'Cancela una invitación al equipo que espera, sobre el envío que se vio: se vacían el correo y el nombre, su enlace deja de servir y la cuenta de ese correo ya no puede nacer con ella (RF-TAL-52). La cancela quien ve quiénes son del equipo (CV052), sin código. Si no existe, CV460; si ya cambió, CV466; si ya no espera, CV467. Repetir con el mismo op_id no cambia nada.';
select nucleo.preparar_puerta('identidad.cancelar_invitacion_al_equipo(uuid, uuid, integer)');
grant execute on function identidad.cancelar_invitacion_al_equipo(uuid, uuid, integer) to coddvisor_app;
