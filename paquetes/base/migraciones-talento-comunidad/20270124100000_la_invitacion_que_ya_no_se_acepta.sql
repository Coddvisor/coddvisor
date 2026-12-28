-- Arreglo de Talento (RF-TAL-09, RF-TAL-11, RF-TAL-14). Tres fallas de la
-- invitación a entrevista que ya no se puede aceptar:
-- 1. La ficha ofrecía aceptar una propuesta cuya hora ya pasó, que la base
--    niega (CV077): empleo.mi_entrevista ahora lo dice (yaPaso).
-- 2. Con el proceso detenido, aceptar respondía lo mismo que ante una
--    entrevista que no existe: ahora el detalle lo dice, solo a su dueña.
--    A la que ya cambió o ya pasó se le dice eso primero (CV076, CV077).
-- 3. Los comentarios de las dos reglas no nombraban a quienes las llaman.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.mi_entrevista (20270123160000_nada_en_un_local_olvidado.sql). Misma firma, dueño y permisos. Suma yaPaso.
create or replace function empleo.mi_entrevista(p_postulacion uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  -- Un local olvidado no está por revisar: ya no está, y su dirección, su
  -- distrito y su nombre van vacíos (RF-TAL-16).
  if v_por_revisar
     and empleo.local_de_la_entrevista_olvidado(v_negocio, v_entrevista.establecimiento_id, v_cuenta, v_tenant) then
    v_por_revisar := false;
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
    -- Con el reloj de la base, el mismo con que empleo.aceptar_entrevista la niega (CV077).
    'yaPaso', v_entrevista.situacion = 'propuesta' and v_entrevista.inicia_en <= pg_catalog.now(),
    -- Solo para la propuesta: aceptada, la persona conserva su cita.
    'procesoDetenido', v_entrevista.situacion = 'propuesta'
      and not empleo.el_proceso_sigue(v_negocio, v_postulacion.aviso_publicado_id));
end
$function$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre de su local (el de la entrevista, aunque el aviso haya pasado a otro), la dirección exacta solo si está aceptada o realizada, es en el local y, si se propuso como la primera, ese local todavía la permite (si no, direccionPorRevisar es verdadero y la dirección va vacía), leída al momento (RF-TAL-11), y cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Con la entrevista propuesta, yaPaso dice si su hora ya pasó, con el reloj de la base, y ya no se puede aceptar; y procesoDetenido dice si el proceso está detenido (empleo.el_proceso_sigue) y por eso no se puede aceptar, sin decir el motivo. Nunca quién del negocio la propuso. De un local olvidado van vacíos el distrito, el nombre y la dirección, y no está por revisar (RF-TAL-16).';

-- reemplaza: empleo.aceptar_entrevista (20270123160000_nada_en_un_local_olvidado.sql). Misma firma, dueño y permisos. El proceso detenido lleva su detalle.
create or replace function empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
  v_negocio uuid;
  v_aviso uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'aceptar_entrevista', v_huella) is not null then
    return 'aceptada';
  end if;
  -- El candado del negocio, antes de trabar la postulación y la entrevista: el
  -- mismo del local que se olvida (RF-TAL-16).
  select e.negocio_id into v_negocio from empleo.entrevista e
    where e.id = p_entrevista and e.cuenta_id = v_cuenta and e.estado = 'activo';
  if found then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  if not exists (select 1 from empleo.postulacion p
                 where p.id = v_entrevista.postulacion_id and p.cuenta_id = v_cuenta and p.situacion = 'me_interesa') then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  -- Primero lo que la entrevista ya no es (cambió o pasó): con el proceso
  -- detenido, «no puede aceptar, puede cancelarla» sería falso para una cancelada,
  -- una aceptada o una pasada.
  if v_entrevista.situacion <> 'propuesta' or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  -- La misma regla que al proponer: cerrado o vencido, el proceso sigue;
  -- detenido, lo que se propuso antes no se acepta (R8, decisión 6). El detalle
  -- la separa de la entrevista que no existe: hasta aquí solo llega su dueña.
  select p.negocio_id, p.aviso_publicado_id into strict v_negocio, v_aviso
    from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
  if not empleo.el_proceso_sigue(v_negocio, v_aviso) then
    raise exception 'El proceso de este aviso está detenido' using errcode = 'CV043', detail = 'proceso_detenido';
  end if;
  -- En un local olvidado no hay adónde ir.
  if v_entrevista.modalidad = 'en_local'
     and empleo.local_de_la_entrevista_olvidado(v_negocio, v_entrevista.establecimiento_id, v_cuenta, nucleo.tenant_actual()) then
    raise exception 'El local de la entrevista ya no está' using errcode = 'CV197';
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
  update empleo.entrevista set situacion = 'aceptada', aceptada_en = pg_catalog.now()
    where id = p_entrevista and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_aceptada', 'persona',
            pg_catalog.clock_timestamp(), p_entrevista);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'aceptar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'aceptada'));
  return 'aceptada';
end
$function$;
comment on function empleo.aceptar_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) que sigue propuesta en la versión que vio (CV076), no pasó (CV077, con ya_paso en el detalle) y es de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043 con proceso_detenido en el detalle, que la ajena no lleva), mirados en ese orden. Una en un local olvidado no se acepta (CV197). Una primera entrevista en el local se acepta solo si el local de la entrevista todavía la permite (empleo.motivo_sin_en_local: persona jurídica y dirección verificada tal como está hoy); si no, CV171. Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

comment on function empleo.el_proceso_sigue(uuid, uuid) is 'Si el proceso de quien está en Me interesa sigue en un aviso (RF-TAL-23, RF-TAL-11): la última consulta del RUC del negocio dice activo_y_habido, el equipo no tiene el aviso retirado y no espera su revisión. No mira si el aviso está publicado, cerrado o vencido: cerrado o vencido, sigue. Sin una consulta del RUC, falso. Solo lee control y lo público, así que vale con el negocio o con la persona abiertos. La llaman empleo.proponer_entrevista, empleo.aceptar_entrevista y empleo.celular_de_postulacion, para negar, y empleo.mi_entrevista y empleo.mis_postulaciones, para no ofrecer ni pedir aceptar una propuesta; toda puerta que entregue el celular la usa. En empleo.mi_entrevista solo cuenta para la propuesta: la persona conserva la dirección de la cita que ya aceptó. La aplicación no la ejecuta.';
comment on function empleo.motivo_sin_en_local_de_la_entrevista(uuid, uuid, uuid, uuid) is 'empleo.motivo_sin_en_local sobre el local de una entrevista, leído abriendo su negocio solo dentro de la llamada y dejando el contexto como estaba. La llaman empleo.aceptar_entrevista, empleo.mi_entrevista y empleo.mis_postulaciones, que tienen abierta a la persona; la aplicación no la ejecuta.';
