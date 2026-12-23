-- R21 de Talento, solicitud 2, T20 (RF-TAL-34). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 6 y decisión 6.
--
-- Quien busca trabajo acepta su parte de los términos. Busca el op_id antes de
-- mirar si la versión todavía rige: el mismo pedido, repetido después de un
-- cambio de fondo, responde lo que ya hizo.
-- Error propio nuevo:
--   CV194  la versión que se acepta no es la que rige (el detalle dice cuál rige)
-- Usa también CV051, CV055, CV058, CV070 y CV099.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.version_de_los_terminos(p_parte text, p_pais_codigo text) returns empleo.terminos_version
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_version empleo.terminos_version;
begin
  select v.* into v_version from empleo.terminos_version v
    where v.parte = p_parte and v.pais_codigo = p_pais_codigo and v.estado = 'activo'
      and v.vigente_desde <= pg_catalog.now()
    order by v.vigente_desde desc
    limit 1;
  if not found then
    raise exception 'No hay unos términos vigentes para la parte % en %', p_parte, p_pais_codigo using errcode = 'CV070';
  end if;
  return v_version;
end
$$;
comment on function empleo.version_de_los_terminos(text, text) is 'La versión de los términos que rige hoy en una parte (persona o negocio) y un país: la activa de fecha más reciente que ya llegó. Sin una, CV070. La usan las puertas de aceptar y el freno; la aplicación no la ejecuta.';
revoke all on function empleo.version_de_los_terminos(text, text) from public;
grant execute on function empleo.version_de_los_terminos(text, text) to coddvisor_puertas_empleo;

create function empleo.aceptar_terminos_de_persona(p_op_id uuid, p_pais_codigo text, p_numero integer) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('pais', p_pais_codigo, 'numero', p_numero));
  v_hecha jsonb;
  v_version empleo.terminos_version;
  v_id uuid;
  v_cuando timestamptz;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'aceptar_terminos', v_huella);
  if v_hecha is not null then
    return v_hecha;
  end if;
  v_version := empleo.version_de_los_terminos('persona', p_pais_codigo);
  if p_numero is distinct from v_version.numero then
    raise exception 'La versión que se acepta no es la que rige' using errcode = 'CV194',
      detail = v_version.numero::text;
  end if;
  -- Con el candado de la persona tomado, lo que no está aquí no lo está escribiendo otro.
  select a.id, a.creado_en into v_id, v_cuando from empleo.terminos_aceptados a
    where a.cuenta_id = v_cuenta and a.terminos_version_id = v_version.id;
  if not found then
    insert into empleo.terminos_aceptados (id, cuenta_id, terminos_version_id, parte, version_vigente_desde)
      values (nucleo.uuid_nuevo(), v_cuenta, v_version.id, v_version.parte, v_version.vigente_desde)
      returning id, creado_en into v_id, v_cuando;
  end if;
  v_hecha := pg_catalog.jsonb_build_object('id', v_id, 'numero', v_version.numero, 'aceptadoEn', v_cuando);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'aceptar_terminos', v_id, v_huella, v_hecha);
  return v_hecha;
end
$$;
comment on function empleo.aceptar_terminos_de_persona(uuid, text, integer) is 'La persona abierta por el portero acepta la versión de los términos que rige en su parte y en ese país (RF-TAL-34). Otra versión, CV194, con la que rige en el detalle; sin ninguna que rija, CV070. Toma el candado de la persona, y su cuenta tiene que seguir activa (CV058). Aceptar otra vez no escribe nada: devuelve la misma aceptación (id, numero y aceptadoEn). El mismo op_id repetido devuelve lo mismo aunque esa versión ya no rija; con otros datos, CV051.';
revoke all on function empleo.aceptar_terminos_de_persona(uuid, text, integer) from public;
select nucleo.preparar_puerta('empleo.aceptar_terminos_de_persona(uuid, text, integer)');
grant execute on function empleo.aceptar_terminos_de_persona(uuid, text, integer) to coddvisor_app;

comment on column empleo.operacion_de_persona.tipo is 'Qué operación fue: guardar_perfil, postular, retirar_postulacion, aceptar_entrevista, cancelar_entrevista, escribir_mensaje, silenciar_conversacion, bloquear_negocio o aceptar_terminos.';
comment on column empleo.operacion_de_persona.resultado_id is 'El identificador de lo que resultó: el perfil, la postulación, la entrevista o la aceptación de los términos.';
