-- R8 de Talento, solicitud 2, preparación de T16 (ordenar, sin cambiar lo que
-- hace). Plan: arquitectura/talento/rondas/r8-cerrar-un-aviso, decisión 6.
--
-- La salida de Me interesa cancela la entrevista vigente «con el mismo núcleo
-- que cancelarla». Hoy ese núcleo vive dentro de
-- empleo.cancelar_entrevista_del_negocio. Aquí sale a una función propia,
-- empleo.cancelar_entrevista_por_el_negocio, y la puerta la llama: hace
-- exactamente lo mismo. La migración siguiente hace que responder la llame
-- también, para que no haya dos formas de cancelar una entrevista del lado del
-- negocio.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.cancelar_entrevista_por_el_negocio(
  p_tenant uuid,
  p_postulacion empleo.postulacion,
  p_entrevista empleo.entrevista,
  p_establecimiento uuid,
  p_pais_codigo text
) returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  -- Cancelar una que la persona ya aceptó cuenta para la cola del equipo. Se
  -- anota con el candado que las cuenta tomado y con la hora del reloj: una
  -- resolución del equipo a la vez queda antes o después, nunca en medio. Tras
  -- esa espera se revisa otra vez el permiso.
  if p_entrevista.situacion = 'aceptada' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
    perform empleo.revisar_permiso('talento.revisar_postulantes', p_establecimiento);
  end if;
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'negocio', cancelada_en = pg_catalog.now()
    where id = p_entrevista.id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion.id, p_postulacion.cuenta_id, 'entrevista_cancelada', 'negocio',
            pg_catalog.clock_timestamp(), p_entrevista.id);
  if p_entrevista.situacion = 'aceptada' then
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista.id, p_tenant, pg_catalog.clock_timestamp());
    perform empleo.revisar_cancelaciones(p_tenant, p_postulacion.aviso_publicado_id, p_pais_codigo);
  end if;
end
$$;
comment on function empleo.cancelar_entrevista_por_el_negocio(uuid, empleo.postulacion, empleo.entrevista, uuid, text) is 'El núcleo de cancelar una entrevista del lado del negocio: la deja cancelada por el negocio y anota el paso en la línea de tiempo. Si la persona ya la había aceptado, con el candado empleo.cancelaciones del negocio revisa otra vez el permiso de revisar en el local, la anota en control.cancelacion_del_negocio con la hora del reloj y revisa si el negocio va a la cola del equipo (empleo.revisar_cancelaciones). Pide la puerta firmada abierta, la postulación y la entrevista trabadas, la entrevista vigente y, si es aceptada, que su hora no haya pasado. La llaman empleo.cancelar_entrevista_del_negocio y, desde R8, empleo.responder; la aplicación no la ejecuta.';
grant execute on function empleo.cancelar_entrevista_por_el_negocio(uuid, empleo.postulacion, empleo.entrevista, uuid, text)
  to coddvisor_puertas_empleo;

-- reemplaza: empleo.cancelar_entrevista_del_negocio (20261228110000_nombres_que_dicen_que_guardan.sql). Llama al núcleo empleo.cancelar_entrevista_por_el_negocio en vez de tenerlo adentro. Hace lo mismo.
create or replace function empleo.cancelar_entrevista_del_negocio(p_op_id uuid, p_entrevista uuid, p_version integer)
  returns text
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_postulacion_id uuid;
  v_postulacion empleo.postulacion;
  v_local record;
  v_entrevista empleo.entrevista;
begin
  perform empleo.revisar_contexto();
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  if empleo.operacion_del_negocio_hecha(p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  perform nucleo.abrir_puerta('empleo.cancelar_entrevista_del_negocio');
  select e.postulacion_id into v_postulacion_id from empleo.entrevista e where e.id = p_entrevista and e.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  -- Primero la postulación, después la entrevista: el orden de toda puerta.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, v_postulacion_id);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  select e.* into strict v_entrevista from empleo.entrevista e
    where e.id = p_entrevista and e.postulacion_id = v_postulacion.id for update;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: no se cancela ni cuenta para la cola.
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  perform empleo.cancelar_entrevista_por_el_negocio(v_tenant, v_postulacion, v_entrevista,
    v_local.establecimiento_id, v_local.pais_codigo);
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;
