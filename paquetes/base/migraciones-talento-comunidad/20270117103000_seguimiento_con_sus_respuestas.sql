-- R41 de Talento, T4 (RF-TAL-12, RF-TAL-49). Plan:
-- arquitectura/talento/rondas/r41-postulantes-por-etapa.
--
-- Una postulación que el negocio ya abrió se responde también desde la lista,
-- otro día, sin gastar otra lectura. Para eso hacen falta los toques posibles y
-- los motivos, que hasta ahora entregaba solo la puerta de leer. El seguimiento
-- no gasta y ya trae la versión y la entrevista: suma lo que faltaba.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.seguimiento_de_postulacion (20270110100000_el_proceso_sigue.sql). Misma firma. Suma abierta, pasos y motivos a lo que devuelve; el servidor de antes no los pide. Y si la persona se retira mientras se arma la respuesta, CV064 en vez de sus pasos con el retiro. Lo demás es igual.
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
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte: ve un retiro que confirmó después de leer la fila.
  if empleo.retirada_por_el_equipo(v_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera retirado (RF-TAL-13).
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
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
  -- Si la persona se retiró o pidió el olvido mientras se armaba, sus pasos ya dirían que se fue: se responde como
  -- si no estuviera. En una sentencia aparte, que ve todo lo que vio la anterior.
  if not exists (select 1 from empleo.postulacion p
                 where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de quien bloqueó al negocio: CV064; ni de un aviso que el equipo retiró en esa versión o en una posterior: CV174, RF-TAL-17), con cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local, el de la entrevista, ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), su línea de tiempo, con los pasos de la entrevista y quién los dio, y, si el negocio ya la abrió (abierta), los toques que puede dar (empleo.pasos_del_negocio) y los motivos que respalda el aviso, los mismos de empleo.leer_postulaciones, para responderla desde la lista sin gastar otra lectura (RF-TAL-49); vacíos si nadie la abrió o si ya no le queda ninguno. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona), sin la dirección del local y sin gastar lecturas.';
