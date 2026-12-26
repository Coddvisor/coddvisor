-- Arreglo de Talento (RF-TAL-09, RF-TAL-11, RF-TAL-04). Mis postulaciones pedía
-- responder una entrevista que empleo.aceptar_entrevista ya no deja aceptar: el
-- proceso detenido (empleo.el_proceso_sigue) o una primera en un local que ya
-- no la permite (CV171). Ahora pregunta las mismas reglas. Y empleo.mi_entrevista
-- dice si el proceso está detenido, para que la ficha no ofrezca «Aceptar».
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.mis_postulaciones (20270113100000_mis_postulaciones_a_tiempo.sql). Misma firma, retorno, dueño y permisos. Solo pide responder la entrevista si todavía se puede aceptar.
create or replace function empleo.mis_postulaciones(p_cursor uuid default null, p_limite integer default null)
  returns table (id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text,
                 situacion text, motivo_codigo text, enviada_en timestamptz, vence_en timestamptz,
                 respondida_en timestamptz, ocupa_cupo boolean, situacion_a_la_vista text,
                 corregir_hasta timestamptz, entrevista_situacion text, entrevista_en timestamptz,
                 entrevista_zona_horaria text, ultimo_mensaje_de text, lo_primero text)
  -- Sin stable: leer el huso del local abre y cierra el negocio (empleo.lugar_de_la_entrevista).
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_desde timestamptz;
begin
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.cuenta_id = v_cuenta;
  end if;
  return query
    with pagina as materialized (
      select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
             p.enviada_en, p.vence_en, p.respondida_en, p.negocio_id, p.numero_de_version_del_aviso,
             empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista,
             -- Hasta cuándo se corrige, solo mientras corre: pasado, ya se lee cerrado.
             case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end as corregir_hasta
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null
        and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
      order by p.enviada_en desc, p.id desc
      limit least(greatest(coalesce(p_limite, 50), 1), 50)
    )
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.puesto, p.distrito, p.situacion, p.motivo_codigo,
           p.enviada_en, p.vence_en, p.respondida_en,
           -- La misma regla que empleo.cupo_ocupado.
           p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.a_la_vista = 'enviada',
           p.a_la_vista, p.corregir_hasta,
           e.situacion, e.inicia_en,
           -- El huso es el del local de la entrevista, no el del que el aviso tenga ahora (R8, decisión 13).
           case when e.situacion is not null then
             (empleo.lugar_de_la_entrevista(p.negocio_id, e.establecimiento_id, v_cuenta, v_tenant, false)).zona_horaria end,
           m.quien,
           -- Las dos negativas de empleo.aceptar_entrevista que no se ven en la fila: el proceso
           -- detenido (CV043) y la primera en un local que ya no la permite (CV171). La propuesta
           -- sigue a la vista, pero no se pide responderla.
           case when e.situacion = 'propuesta' and empleo.el_proceso_sigue(p.negocio_id, p.aviso_publicado_id)
                     and not (e.modalidad = 'en_local'
                              and empleo.fue_propuesta_como_primera(p.id, e.id, e.propuesta_en)
                              and empleo.motivo_sin_en_local_de_la_entrevista(p.negocio_id, e.establecimiento_id,
                                    v_cuenta, v_tenant) is not null)
                  then 'responder_entrevista'
                when m.quien = 'negocio' then 'leer_mensaje'
                when e.situacion = 'aceptada' then 'ir_a_la_entrevista' end
    from pagina p
    -- La vigente cuya hora no llegó: una propuesta pasada ya no se acepta (CV077) y una aceptada pasada ya se realizó.
    left join lateral (
      select v.id, v.situacion, v.inicia_en, v.establecimiento_id, v.modalidad, v.propuesta_en from empleo.entrevista_vigente(p.id) v
      where v.inicia_en > pg_catalog.now()
    ) e on true
    -- El último mensaje, solo donde la persona todavía conversa: en Me interesa, sin silenciar, sin
    -- bloquear al negocio y sin que el equipo haya retirado el aviso.
    left join lateral (
      select x.quien from empleo.mensaje x
      where p.situacion = 'me_interesa' and x.postulacion_id = p.id and x.estado = 'activo'
        and not exists (select 1 from empleo.silencio s
                        where s.postulacion_id = p.id and s.esta_silenciada and s.estado = 'activo')
        and not empleo.negocio_bloqueado(v_cuenta, p.negocio_id)
        and not empleo.retirada_por_el_equipo(p.negocio_id, p.aviso_publicado_id, p.numero_de_version_del_aviso)
      order by x.escrito_en desc, x.id desc
      limit 1
    ) m on true
    order by p.enviada_en desc, p.id desc;
end
$$;
comment on function empleo.mis_postulaciones(uuid, integer) is 'Las postulaciones de la persona abierta por el portero, sin las que quitó de su lista, las más nuevas primero, hasta 50 por vez desde el cursor (el id de la última que vio): en qué va cada una (la situación guardada y cómo se lee hoy, con empleo.postulacion_a_la_vista), si ocupa cupo (la regla de empleo.cupo_ocupado) y, si el negocio está corrigiendo el aviso, hasta cuándo puede volver a publicarlo (RF-TAL-23). Además (RF-TAL-09, R30): la entrevista propuesta o aceptada cuya hora no llegó, con el huso de su local (el de la entrevista, aunque el aviso haya pasado a otro); quién escribió lo último en la conversación (persona o negocio), vacío si no está en Me interesa, si la persona la silenció, si bloqueó al negocio o si el equipo retiró el aviso; y qué va primero: responder_entrevista (solo si empleo.aceptar_entrevista la dejaría aceptar: el proceso sigue, empleo.el_proceso_sigue, y una primera en el local todavía vale, empleo.motivo_sin_en_local; si no, la propuesta se ve pero no se pide responderla), leer_mensaje, ir_a_la_entrevista o vacío. No entrega el texto de ningún mensaje ni la dirección de la entrevista.';

-- reemplaza: empleo.mi_entrevista (20270110100000_el_proceso_sigue.sql). Misma firma, retorno, dueño y permisos. La respuesta suma procesoDetenido.
create or replace function empleo.mi_entrevista(p_postulacion uuid) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_negocio uuid;
  v_pais text;
  v_lugar record;
  v_horas integer;
  v_por_revisar boolean := false;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  v_entrevista := empleo.ultima_entrevista(p_postulacion);
  if v_entrevista.id is null or v_entrevista.cuenta_id is distinct from v_cuenta then
    return null;
  end if;
  select d.negocio_id, a.pais_codigo into strict v_negocio, v_pais
    from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- Una primera entrevista en el local, con la regla mirada otra vez sobre el
  -- local de la entrevista: si ya no vale, la dirección no se entrega.
  if v_entrevista.modalidad = 'en_local' and v_entrevista.situacion in ('propuesta', 'aceptada', 'realizada')
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    v_por_revisar := empleo.motivo_sin_en_local_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta,
      v_tenant) is not null;
  end if;
  -- El lugar es el de la entrevista, no el que el aviso tenga ahora (R8,
  -- decisión 13): si el aviso cambió de local, la persona va al que le dijeron.
  -- La dirección exacta, leída al momento, solo aceptada (o ya realizada), en
  -- el local y con la regla de la primera entrevista cumplida: por llamada no hace falta ir.
  select * into strict v_lugar from empleo.lugar_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta, v_tenant,
    v_entrevista.situacion in ('aceptada', 'realizada') and v_entrevista.modalidad = 'en_local' and not v_por_revisar);
  -- Sin política vigente, la pantalla no dice el número: no deja de mostrar la entrevista.
  begin
    v_horas := empleo.horas_celular_despues(v_pais, v_entrevista.aceptada_en);
  exception when sqlstate 'CV070' then
    v_horas := null;
  end;
  return pg_catalog.jsonb_build_object(
    'id', v_entrevista.id, 'situacion', empleo.situacion_a_la_vista(v_entrevista.situacion, v_entrevista.inicia_en),
    'version', v_entrevista.version, 'modalidad', v_entrevista.modalidad,
    'iniciaEn', v_entrevista.inicia_en, 'zonaHoraria', v_lugar.zona_horaria,
    'distrito', v_lugar.distrito,
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion, 'direccionPorRevisar', v_por_revisar,
    'canceladaPor', v_entrevista.lado_que_cancelo, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en,
    'horasCelularDespues', v_horas,
    -- Solo para la propuesta: aceptada, la persona conserva su cita.
    'procesoDetenido', v_entrevista.situacion = 'propuesta'
      and not empleo.el_proceso_sigue(v_negocio, v_postulacion.aviso_publicado_id));
end
$$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre de su local (el de la entrevista, aunque el aviso haya pasado a otro), la dirección exacta solo si está aceptada o realizada, es en el local y, si se propuso como la primera, ese local todavía la permite (si no, direccionPorRevisar es verdadero y la dirección va vacía), leída al momento (RF-TAL-11), y cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Con la entrevista propuesta, procesoDetenido dice si el proceso está detenido (empleo.el_proceso_sigue) y por eso no se puede aceptar, sin decir el motivo. Nunca quién del negocio la propuso.';
