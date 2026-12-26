-- R21 de Talento, solicitud 3, T40 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 31 y decisión 19.
--
-- Lo que ya existe y no debe actuar sobre un local olvidado, ni cruzarse con él.
--
-- reemplaza: empleo.proponer_entrevista(uuid, uuid, date, time, text), de 20270120090000.
-- Suma el candado del negocio y el rechazo de una cita en un local olvidado.
-- reemplaza: empleo.aceptar_entrevista(uuid, uuid, integer), de 20270110100000 (R8).
-- Suma lo mismo.
-- reemplaza: empleo.mi_entrevista(uuid), de 20270120100000.
-- De un local olvidado no dice que la dirección esté por revisar.
-- reemplaza: empleo.guardar_aviso(uuid, uuid, uuid, text, text, text, boolean, jsonb, integer), de 20261228110000 (R10).
-- Traba el local para compartir antes de tocar el aviso.
-- Lo demás de cada una es igual, letra por letra.
--
-- Verificar la dirección de un local olvidado ya se rechaza (CV042: pide un
-- local activo), y espera al olvido con su mismo candado.
--
-- empleo.mis_postulaciones (de 20270120100000) no cambia, aunque pide responder
-- solo lo que empleo.aceptar_entrevista dejaría aceptar: una propuesta vigente en
-- un local olvidado no existe. Olvidarlo cancela todas las suyas en la misma
-- transacción (empleo.al_olvidar_un_local), y después proponer se rechaza.
--
-- Error propio: CV197, el local de la cita se olvidó.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Trabar una fila para compartir pide poder cambiar alguna columna suya. Se da
-- solo version, que la base vuelve a poner en cada cambio: con esto, lo más que
-- empleo podría hacer en un local es subirle la versión, nunca cambiar su
-- nombre, su dirección ni su estado.
grant update (version) on nucleo.establecimiento to coddvisor_puertas_empleo;

create function empleo.local_de_la_entrevista_olvidado(p_negocio uuid, p_local uuid, p_cuenta uuid, p_tenant_previo uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $function$
declare
  v_olvidado boolean;
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  v_olvidado := exists (select 1 from nucleo.establecimiento l
                        where l.tenant_id = p_negocio and l.id = p_local and l.olvidado_en is not null);
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  return v_olvidado;
end
$function$;
comment on function empleo.local_de_la_entrevista_olvidado(uuid, uuid, uuid, uuid) is 'Si el local de una entrevista se olvidó (RF-TAL-16), leído abriendo su negocio solo dentro de la llamada y dejando el contexto como estaba. La llaman empleo.aceptar_entrevista y empleo.mi_entrevista, que tienen abierta a la persona; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('empleo.local_de_la_entrevista_olvidado(uuid, uuid, uuid, uuid)');

create or replace function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time without time zone, p_modalidad text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  -- El candado del negocio, antes de trabar la postulación: el mismo del local
  -- que se olvida. Una cita que nace a la vez queda antes, y se cancela, o
  -- después, y se rechaza: nunca pendiente en un local vacío (RF-TAL-16).
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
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
  -- En un local olvidado no se cita a nadie, sea o no la primera; por llamada, sí.
  if p_modalidad = 'en_local'
     and exists (select 1 from nucleo.establecimiento l
                 where l.tenant_id = v_tenant and l.id = v_local.establecimiento_id and l.olvidado_en is not null) then
    raise exception 'El local de este aviso ya no está' using errcode = 'CV197';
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
$function$;
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17) cuyo proceso sigue, aunque el aviso esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta). En un local olvidado no se propone (CV197); por llamada, sí. La primera entrevista (todavía no hubo una realizada) es en el local solo si el negocio es persona jurídica según la última consulta de su RUC (CV170) y el equipo verificó la dirección de ese local tal como está hoy (CV171). El momento no puede haber pasado ni quedar más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Guarda el local, que no cambia aunque el aviso pase a otro. Devuelve su id.';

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
  if v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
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
comment on function empleo.aceptar_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), que sigue propuesta en la versión que vio (CV076) y no pasó (CV077, con ya_paso en el detalle). Una en un local olvidado no se acepta (CV197). Una primera entrevista en el local se acepta solo si el local de la entrevista todavía la permite (empleo.motivo_sin_en_local: persona jurídica y dirección verificada tal como está hoy); si no, CV171. Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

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
    -- Solo para la propuesta: aceptada, la persona conserva su cita.
    'procesoDetenido', v_entrevista.situacion = 'propuesta'
      and not empleo.el_proceso_sigue(v_negocio, v_postulacion.aviso_publicado_id));
end
$function$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre de su local (el de la entrevista, aunque el aviso haya pasado a otro), la dirección exacta solo si está aceptada o realizada, es en el local y, si se propuso como la primera, ese local todavía la permite (si no, direccionPorRevisar es verdadero y la dirección va vacía), leída al momento (RF-TAL-11), y cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Con la entrevista propuesta, procesoDetenido dice si el proceso está detenido (empleo.el_proceso_sigue) y por eso no se puede aceptar, sin decir el motivo. Nunca quién del negocio la propuso. De un local olvidado van vacíos el distrito, el nombre y la dirección, y no está por revisar (RF-TAL-16).';

create or replace function empleo.guardar_aviso(p_op_id uuid, p_aviso_id uuid, p_establecimiento uuid, p_oficio text, p_puesto text, p_tareas text, p_pide_experiencia boolean, p_opciones jsonb, p_version integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_pais text;
  v_zona text;
  v_minimo nucleo.parametro_legal;
  v_decimales smallint;
  v_opcion jsonb;
  v_orden smallint := 0;
begin
  perform empleo.revisar_contexto();
  if p_aviso_id is null then
    raise exception 'Guardar un aviso pide su id' using errcode = '22004';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', p_establecimiento);
  if empleo.operacion_hecha(p_op_id, 'guardar_aviso', p_aviso_id) then
    return p_aviso_id;
  end if;
  if pg_catalog.jsonb_typeof(p_opciones) is distinct from 'array' then
    raise exception 'Las opciones van en una lista' using errcode = '22023';
  end if;
  -- El id de un aviso público de otro negocio no se toma: es suyo.
  if exists (select 1 from control.aviso_publicado_de d
             where d.aviso_publicado_id = p_aviso_id and d.negocio_id <> v_tenant) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;

  -- El local, trabado antes que el aviso, como al olvidarlo: si se está
  -- olvidando, espera y abajo ya no lo encuentra; si no, el olvido espera a que
  -- este aviso quede guardado, y lo cierra (RF-TAL-16).
  perform 1 from nucleo.establecimiento l where l.tenant_id = v_tenant and l.id = p_establecimiento for share;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if found then
    perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
    -- Uno pausado tampoco: volver a mostrarlo no revisa de nuevo lo que tiene.
    if v_aviso.situacion in ('en_revision', 'publicado', 'pausado') then
      raise exception 'Un aviso % no se cambia: ciérrelo y publique otro', v_aviso.situacion using errcode = 'CV045';
    end if;
    -- Se cambia sobre lo que vio quien guarda: si otro lo guardó antes, no lo pisa.
    if p_version is distinct from v_aviso.version then
      raise exception 'El aviso cambió desde que se abrió' using errcode = 'CV057';
    end if;
    update empleo.aviso set establecimiento_id = p_establecimiento, oficio_codigo = p_oficio,
        puesto = p_puesto, tareas = coalesce(p_tareas, ''), requiere_experiencia = coalesce(p_pide_experiencia, false),
        situacion = case when situacion in ('rechazado', 'cerrado') then 'borrador' else situacion end,
        motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_opcion set estado = 'eliminado'
      where tenant_id = v_tenant and aviso_id = p_aviso_id and estado = 'activo';
  else
    insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, tareas, requiere_experiencia)
      values (v_tenant, p_aviso_id, p_establecimiento, p_oficio, p_puesto, coalesce(p_tareas, ''),
              coalesce(p_pide_experiencia, false));
  end if;

  -- El sueldo va en la moneda del sueldo mínimo del país del local.
  select e.pais_codigo, l.zona_horaria into v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = p_establecimiento and l.estado = 'activo';
  if not found then
    raise exception 'El local no es del negocio' using errcode = 'CV043';
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', (pg_catalog.now() at time zone v_zona)::date);
  select m.decimales into strict v_decimales from nucleo.moneda m where m.codigo = v_minimo.moneda_codigo;

  for v_opcion in select x from pg_catalog.jsonb_array_elements(p_opciones) x loop
    v_orden := v_orden + 1;
    insert into empleo.aviso_opcion (tenant_id, id, aviso_id, orden, sueldo, moneda_codigo, moneda_decimales,
        unidad_codigo, horas_por_semana, dias_por_semana, personas)
      values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_orden,
              nullif(v_opcion ->> 'sueldo', '')::nucleo.importe, v_minimo.moneda_codigo, v_decimales,
              nullif(v_opcion ->> 'unidad', ''), (v_opcion ->> 'horasPorSemana')::smallint,
              (v_opcion ->> 'diasPorSemana')::smallint,
              (v_opcion ->> 'personas')::smallint);
  end loop;

  perform empleo.anotar_operacion(p_op_id, 'guardar_aviso', p_aviso_id);
  return p_aviso_id;
end
$function$;
comment on function empleo.guardar_aviso(uuid, uuid, uuid, text, text, text, boolean, jsonb, integer) is 'Crea o cambia un aviso que no está publicado, pausado ni en revisión, con sus opciones, para quien tiene permiso de publicar en ese local; el permiso se revisa antes que el op_id. Cambiarlo pide la versión que se vio (vacía al crear): si otro lo guardó antes, CV057. Es la única puerta que escribe el aviso vivo: la aplicación solo lo lee. El mismo op_id no lo guarda dos veces. Espera al olvido de ese local si se hace a la vez; en uno olvidado, CV043.';
