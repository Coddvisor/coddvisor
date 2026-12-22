-- R8 de Talento, solicitud 2, T16 (RF-TAL-12, RF-TAL-14). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, decisión 6.
--
-- Me interesa tiene salida. Hasta hoy, desde me_interesa solo la persona
-- podía retirarse: el negocio no tenía cómo decir que no, y «siguen
-- esperando su respuesta» sería un número que nunca baja. El catálogo suma
-- me_interesa → para_la_proxima y me_interesa → esta_vez_no (con su motivo)
-- para el negocio.
--
-- Responder así cancela la entrevista vigente en la misma operación, con el
-- mismo núcleo que cancelarla (empleo.cancelar_entrevista_por_el_negocio): una
-- aceptada que todavía no ocurre cuenta como cancelación del negocio y, con
-- las de la política, lo lleva a la cola del equipo (FE, 9-dic-2026), con el
-- candado empleo.cancelaciones. Una aceptada cuya hora ya pasó queda
-- realizada, no cancelada, como hoy. Con la entrevista cancelada deja de
-- entregarse el celular (RF-TAL-11).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into empleo.transicion (desde, hacia, quien, requiere_motivo) values
  ('me_interesa', 'para_la_proxima', 'negocio', false),
  ('me_interesa', 'esta_vez_no', 'negocio', true);

-- reemplaza: empleo.responder (20270105140000_lo_cerrado_no_recibe_respuesta.sql). Desde Me interesa cancela la entrevista vigente con el núcleo de cancelar (RF-TAL-12, RF-TAL-14), y decide CV094 con la hora de después de trabar la fila. Lo demás es igual.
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
  v_entrevista empleo.entrevista;
  v_lugar record;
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
  -- Se lee con la hora de después de trabar la fila (clock_timestamp), no con
  -- la de inicio de la transacción: si la espera cruzó el vencimiento, la
  -- persona ya pudo leer «terminó su plazo» y no se le responde.
  if (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta,
                                           pg_catalog.clock_timestamp())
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

  -- Responder a quien está en Me interesa cierra su proceso: la entrevista
  -- vigente se cancela en la misma operación, con el mismo núcleo que
  -- cancelarla, y con ella deja de entregarse el celular (RF-TAL-11). Una
  -- aceptada cuya hora ya pasó se hizo: queda realizada, como al proponer la
  -- siguiente. Primero la postulación, después la entrevista: el orden de toda
  -- puerta.
  if v_postulacion.situacion = 'me_interesa' then
    select e.* into v_entrevista from empleo.entrevista e
      where e.postulacion_id = p_id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'
      for update;
    if found then
      if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
        update empleo.entrevista set situacion = 'realizada' where id = v_entrevista.id;
        insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
          values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, 'entrevista_realizada', 'negocio',
                  v_entrevista.inicia_en, v_entrevista.id);
      else
        select * into strict v_lugar from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
        perform empleo.cancelar_entrevista_por_el_negocio(v_tenant, v_postulacion, v_entrevista,
          v_lugar.establecimiento_id, v_lugar.pais_codigo);
      end if;
    end if;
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
comment on function empleo.responder(uuid, uuid, text, text, integer) is 'El negocio abierto responde una postulación a un aviso suyo (CV064) con un toque: me_interesa, para_la_proxima o esta_vez_no; desde Me interesa, Para la próxima o Esta vez no (RF-TAL-12). Pide el permiso de revisar en el local (CV044), que no sea la de quien responde (CV093), la versión que leyó (CV067), un paso del catálogo (CV065), el motivo que el paso pide y que el aviso respalda (CV066) y haberla leído antes (CV069). Lo que la persona ya lee cerrado (empleo.postulacion_a_la_vista: aviso_cerrado o aviso_vencido) no recibe respuesta (CV094, RF-TAL-23), leído con la hora de después de trabar la postulación. Desde Me interesa, cancela en la misma operación su entrevista vigente con empleo.cancelar_entrevista_por_el_negocio (una aceptada que todavía no ocurre cuenta como cancelación del negocio, RF-TAL-14; una aceptada cuya hora ya pasó queda realizada). Anota el paso en la línea de tiempo de la persona. Responder después de los días sin respuesta vale. El mismo op_id repetido devuelve el toque que dio la primera vez, aunque la persona se haya retirado u olvidado; con otra postulación, otro toque u otro motivo, CV051. Devuelve la situación.';
