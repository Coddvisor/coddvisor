-- R21 de Talento, solicitud 2, T21 (RF-TAL-34). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 6 y decisiones 3 y 9.
--
-- El negocio acepta su parte de los términos, una vez, por quien puede publicar
-- por él: la dueña principal o cualquier integrante con ese permiso, aunque lo
-- tenga en un solo local. Queda quién.
--
-- Dos integrantes pueden aceptar a la vez: la clave única deja una fila, y la
-- segunda espera, no choca y responde la aceptación de la primera.
-- Usa CV042, CV044, CV051, CV055, CV070 y CV194.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.aceptar_terminos_del_negocio(p_op_id uuid, p_pais_codigo text, p_numero integer) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('pais', p_pais_codigo, 'numero', p_numero));
  v_hecha jsonb;
  v_version empleo.terminos_version;
  v_id uuid;
  v_cuando timestamptz;
begin
  perform empleo.revisar_contexto();
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'aceptar_terminos', v_huella);
  -- El permiso, con el candado del op_id ya tomado y antes de responder uno ya
  -- hecho (como publicar_aviso): a quien dieron de baja mientras esperaba, no.
  perform empleo.revisar_permiso('talento.publicar_avisos', null);
  if v_hecha is not null then
    return v_hecha;
  end if;
  -- Los del país de su empresa (decisión 3): esto es un libro, y una aceptación
  -- de un país que no es el suyo no se podría quitar.
  if not exists (select 1 from nucleo.empresa e
                 where e.tenant_id = v_tenant and e.pais_codigo = p_pais_codigo and e.estado = 'activo') then
    raise exception 'El negocio no tiene una empresa en %', p_pais_codigo using errcode = '22023';
  end if;
  v_version := empleo.version_de_los_terminos('negocio', p_pais_codigo);
  if p_numero is distinct from v_version.numero then
    raise exception 'La versión que se acepta no es la que rige' using errcode = 'CV194',
      detail = v_version.numero::text;
  end if;
  insert into empleo.terminos_aceptados_por_negocio (tenant_id, id, terminos_version_id, parte, version_vigente_desde)
    values (v_tenant, nucleo.uuid_nuevo(), v_version.id, v_version.parte, v_version.vigente_desde)
    on conflict (tenant_id, terminos_version_id) do nothing;
  -- Otra vez después de la última espera (la clave única): esto es un libro, y a
  -- quien suspendieron mientras esperaba no puede quedar como quien aceptó.
  perform empleo.revisar_permiso('talento.publicar_avisos', null);
  -- La suya o la de quien llegó antes: esta orden ya ve lo que el choque esperó.
  select a.id, a.creado_en into strict v_id, v_cuando from empleo.terminos_aceptados_por_negocio a
    where a.tenant_id = v_tenant and a.terminos_version_id = v_version.id;
  v_hecha := pg_catalog.jsonb_build_object('id', v_id, 'numero', v_version.numero, 'aceptadoEn', v_cuando);
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'aceptar_terminos', v_id, v_huella, v_hecha);
  return v_hecha;
end
$$;
comment on function empleo.aceptar_terminos_del_negocio(uuid, text, integer) is 'Quien puede publicar por el negocio abierto por el portero (talento.publicar_avisos, en todo el negocio o en un local; CV044 si no) acepta por él la versión de los términos que rige en la parte del negocio y en ese país, que tiene que ser el de una empresa suya (22023 si no; RF-TAL-34). Otra versión, CV194, con la que rige en el detalle; sin ninguna que rija, CV070. Vale para todo el negocio y queda quién aceptó. Aceptar otra vez, la misma persona u otra, no deja otra aceptación: devuelve la primera (id, numero y aceptadoEn, sin quién). El mismo op_id repetido devuelve lo mismo aunque esa versión ya no rija; con otros datos, CV051.';
revoke all on function empleo.aceptar_terminos_del_negocio(uuid, text, integer) from public;
select nucleo.preparar_puerta('empleo.aceptar_terminos_del_negocio(uuid, text, integer)');
grant execute on function empleo.aceptar_terminos_del_negocio(uuid, text, integer) to coddvisor_app;

comment on column empleo.operacion.tipo is 'Qué operación fue: guardar_aviso, publicar_aviso, cerrar_aviso, leer_postulaciones, responder, proponer_entrevista, cancelar_entrevista, contacto, escribir_mensaje o aceptar_terminos.';
comment on column empleo.operacion.resultado_id is 'El identificador de lo que resultó: el aviso en las operaciones de un aviso, la aceptación en aceptar_terminos y, en las demás, lo que dejó su puerta.';
