-- El módulo empleo (ola 5, rebanada R4): lo que encontró la revisión adversaria
-- de R4 (RF-TAL-11, 13 y 14). Solo agrega. Lo que corrige:
--   P.  Una entrevista aceptada cuya hora ya pasó se hizo: queda «realizada» y
--       deja de impedir la siguiente. Ya no se acepta ni se cancela (CV077 con
--       el detalle ya_paso), y cancelarla nunca cuenta para la cola del equipo.
--   R.  Las cancelaciones del negocio se cuentan en el orden real: se anotan con
--       el candado empleo.cancelaciones tomado y con clock_timestamp(), y
--       resolver un caso de cancelaciones también sella con clock_timestamp().
--   F1. Cada entrega del celular queda anotada, también la de un op_id repetido
--       (decisión 2 del 7-dic-2026: «cada vez que el negocio lo ve queda anotado»).
--   A3. La ventana del celular se lee con la política vigente al aceptar.
--   A4. Aceptar o cancelar una entrevista que ya pasó: CV077 con el detalle ya_paso.
--   H.  Retirar la postulación vacía también la huella del texto que el negocio
--       guardó para repetir sus mensajes, como al olvidar.
--   E1. Con el aviso pausado o cerrado, la persona no acepta (CV043) y el
--       celular no sale (CV079).
--   CR4. Un caso de cancelaciones dice cuántas y cuándo; solo se marca como revisado.
--   CR6. Si la persona bloqueó al negocio, la conversación se cierra para los dos.
--   Revisión de base: retirar y bloquear dejan realizada (no cancelada) una
--   aceptada cuya hora ya pasó, y el caso de cancelaciones cuenta con los días
--   de la política vigente cuando entró.
-- Error propio nuevo:
--   CV081  la persona bloqueó al negocio: tampoco ella le escribe
-- Usa también CV043, CV044, CV051, CV058, CV064, CV070, CV074, CV075, CV076,
-- CV077, CV078, CV079 y CV080.
-- El orden de los candados no cambia: el de la persona, después las
-- postulaciones con «for update», al final las entrevistas. Anotar una
-- cancelación del negocio toma, después, el candado empleo.cancelaciones|<negocio>.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- P. La entrevista realizada
-- ---------------------------------------------------------------------------
-- contraer: la regla de las situaciones se cambia por una más ancha; toda fila
-- que ya existe la cumple. Las tablas de R4 no llegaron a una base con datos.
alter table empleo.entrevista drop constraint entrevista_situacion_valida;
alter table empleo.entrevista add constraint entrevista_situacion_valida
  check (situacion in ('propuesta', 'aceptada', 'realizada', 'cancelada', 'olvidada'));
alter table empleo.entrevista add constraint entrevista_realizada
  check (situacion <> 'realizada' or (aceptada_en is not null and cancelada_por is null and cancelada_en is null));
comment on column empleo.entrevista.situacion is 'propuesta, aceptada, realizada (aceptada y su hora ya pasó: se anota al proponer la siguiente), cancelada u olvidada. Su ciclo de vida, aparte de estado.';

alter table empleo.postulacion_evento drop constraint postulacion_evento_hacia_valido;
alter table empleo.postulacion_evento add constraint postulacion_evento_hacia_valido
  check (hacia in ('enviada', 'me_interesa', 'para_la_proxima', 'esta_vez_no', 'retirada', 'olvidada',
                   'entrevista_propuesta', 'entrevista_aceptada', 'entrevista_realizada', 'entrevista_cancelada'));
comment on column empleo.postulacion_evento.hacia is 'La situación a la que llegó la postulación, o el paso de su entrevista: entrevista_propuesta, entrevista_aceptada, entrevista_realizada (con la hora de la entrevista) o entrevista_cancelada.';

create function empleo.situacion_a_la_vista(p_situacion text, p_inicia_en timestamptz) returns text
  language sql stable
  set search_path = ''
  as $$
    select case when p_situacion = 'aceptada' and p_inicia_en <= pg_catalog.now() then 'realizada' else p_situacion end
  $$;
comment on function empleo.situacion_a_la_vista(text, timestamptz) is 'La situación de una entrevista como la ven la persona y el negocio: una aceptada cuya hora ya pasó se ve realizada, aunque se anote así recién al proponer la siguiente.';

-- La ventana del celular con la política vigente el día (UTC) en que la
-- persona aceptó; sin aceptar, la de hoy. Sin política vigente, CV070.
create function empleo.horas_celular_despues(p_pais_codigo text, p_aceptada_en timestamptz) returns integer
  language sql stable
  set search_path = ''
  as $$
    select empleo.politica_vigente(p_pais_codigo, 'talento.horas_celular_despues',
      (coalesce(p_aceptada_en, pg_catalog.now()) at time zone 'UTC')::date)
  $$;
comment on function empleo.horas_celular_despues(text, timestamptz) is 'Cuántas horas después de la entrevista ve el negocio el celular: talento.horas_celular_despues vigente el día (UTC) de la aceptación, o hoy si todavía no se aceptó. Sin valor vigente, CV070.';

-- reemplaza: empleo.proponer_entrevista (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; la aceptada cuya hora ya pasó se anota realizada y no impide la siguiente.
create or replace function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time, p_modalidad text)
  returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_local record;
  v_vigente empleo.entrevista;
  v_inicia timestamptz;
  v_dias integer;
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
  perform nucleo.abrir_puerta('empleo.proponer_entrevista');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Un aviso pausado o cerrado no cita a nadie: no existe para proponer.
  if v_local.situacion_del_aviso <> 'publicado' then
    raise exception 'El aviso no está publicado' using errcode = 'CV043';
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
  -- Después de CV074 y CV075, para que una postulación fuera de Me interesa no delate el bloqueo.
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La persona no recibe propuestas de este negocio' using errcode = 'CV080';
  end if;
  -- El día y la hora son los del local del aviso, también por llamada.
  v_dias := empleo.politica_de_hoy(v_local.pais_codigo, 'talento.dias_maximos_para_entrevista');
  v_inicia := (p_fecha + p_hora) at time zone v_local.zona_horaria;
  if v_inicia <= pg_catalog.now() or v_inicia > pg_catalog.now() + pg_catalog.make_interval(days => v_dias) then
    raise exception 'El día y la hora quedan fuera del plazo' using errcode = 'CV077', detail = v_dias::text;
  end if;

  v_id := nucleo.uuid_nuevo();
  insert into empleo.entrevista (id, postulacion_id, cuenta_id, inicia_en, modalidad, situacion, propuesta_en)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, v_inicia, p_modalidad, 'propuesta', pg_catalog.now());
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_propuesta', 'negocio',
            pg_catalog.clock_timestamp(), v_id);
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'proponer_entrevista', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064) de un aviso publicado (pausado o cerrado: CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta), de una persona que no bloqueó al negocio (CV080), y un momento que no haya pasado ni quede más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Devuelve su id.';

-- reemplaza: empleo.seguimiento_de_postulacion (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; la entrevista vigente cuya hora ya pasó se ve realizada.
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.seguimiento_de_postulacion');
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'version', v_postulacion.version,
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', v_local.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en)
                     from empleo.entrevista e
                     where e.postulacion_id = v_postulacion.id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'entrevistaId', x.entrevista_id,
          'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = v_postulacion.id and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (CV064), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona) y sin gastar lecturas.';

-- reemplaza: empleo.mi_entrevista (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; la aceptada cuya hora ya pasó se ve realizada (con su
-- dirección, sin ventana), y dice las horas de la ventana del celular.
create or replace function empleo.mi_entrevista(p_postulacion uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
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
  -- La dirección exacta, leída al momento, solo aceptada (o ya realizada) y en
  -- el local: por llamada no hace falta ir.
  select * into strict v_lugar from empleo.lugar_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant,
    v_entrevista.situacion in ('aceptada', 'realizada') and v_entrevista.modalidad = 'en_local');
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
    'distrito', (select a.distrito from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion,
    'canceladaPor', v_entrevista.cancelada_por, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en,
    'horasCelularDespues', v_horas);
end
$$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre del local, la dirección exacta solo si está aceptada o realizada y es en el local, leída al momento (RF-TAL-11), y cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Nunca quién del negocio la propuso.';

-- reemplaza: empleo.postulaciones_del_aviso (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; la entrevista aceptada cuya hora ya pasó se ve realizada.
create or replace function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
                 vista_primera_en timestamptz, respondida_en timestamptz, version integer,
                 entrevista_situacion text, entrevista_en timestamptz)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_local uuid;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
  end if;
  -- Sin datos personales: sin la copia, sin el celular y sin la cuenta. No gasta lecturas.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en
    from empleo.postulacion p
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where p.aviso_publicado_id = p_aviso and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local: hasta 50 por vez desde el cursor, con la situación (realizada si era aceptada y su hora ya pasó) y el momento de su última entrevista, sin datos personales (ni el celular ni la dirección) y sin gastar lecturas. No muestra las retiradas ni las olvidadas.';

-- ---------------------------------------------------------------------------
-- La persona: aceptar y cancelar (P, A4 y E1)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.aceptar_entrevista (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; con el aviso pausado o cerrado, CV043; ya pasada, CV077 ya_paso.
create or replace function empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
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
  -- Un aviso pausado o cerrado no cita a nadie: lo que se propuso antes no se acepta.
  if not exists (select 1 from empleo.postulacion p join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
                 where p.id = v_entrevista.postulacion_id and a.situacion = 'visible') then
    raise exception 'El aviso ya no está publicado' using errcode = 'CV043';
  end if;
  if v_entrevista.situacion <> 'propuesta' or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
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
$$;
comment on function empleo.aceptar_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) de un aviso que sigue publicado (pausado o cerrado: CV043), que sigue propuesta en la versión que vio (CV076) y no pasó (CV077, con ya_paso en el detalle). Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- reemplaza: empleo.cancelar_mi_entrevista (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; una aceptada cuya hora ya pasó ya se hizo: CV077 ya_paso.
create or replace function empleo.cancelar_mi_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  update empleo.entrevista set situacion = 'cancelada', cancelada_por = 'persona', cancelada_en = pg_catalog.now()
    where id = p_entrevista and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_cancelada', 'persona',
            pg_catalog.clock_timestamp(), p_entrevista);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;
comment on function empleo.cancelar_mi_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero cancela una entrevista suya (CV043 si no lo es), propuesta o aceptada, en la versión que vio (CV076); una aceptada cuya hora ya pasó ya se hizo (CV077, con ya_paso en el detalle). El negocio lo ve en la línea de tiempo y deja de recibir su celular. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- ---------------------------------------------------------------------------
-- El negocio: el celular y cancelar (F1, A3, E1, P y R)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.contacto_de_postulacion (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; con el aviso publicado, la ventana de la política vigente al
-- aceptar, y cada entrega anotada, también la de un op_id repetido.
create or replace function empleo.contacto_de_postulacion(p_op_id uuid, p_postulacion uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion));
  v_repetida boolean;
  v_postulacion empleo.postulacion;
  v_local record;
  v_entrevista empleo.entrevista;
  v_horas integer;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida no se anota otra operación, pero se vuelve a mirar la entrevista
  -- y la entrega se anota: el celular nunca se guarda en la operación.
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'contacto', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.contacto_de_postulacion');
  -- Trabada, como al leer: olvidar a la persona espera o ya terminó.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  v_entrevista := empleo.entrevista_vigente(p_postulacion);
  -- Fuera de Me interesa (si el catálogo llegara a dejar salir) o con el aviso
  -- pausado o cerrado, tampoco.
  if v_postulacion.situacion <> 'me_interesa' or v_local.situacion_del_aviso <> 'publicado'
     or v_entrevista.situacion is distinct from 'aceptada' then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  -- La ventana es la que la persona aceptó: la política vigente ese día.
  v_horas := empleo.horas_celular_despues(v_local.pais_codigo, v_entrevista.aceptada_en);
  if pg_catalog.now() > v_entrevista.inicia_en + pg_catalog.make_interval(hours => v_horas) then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  perform empleo.anotar_vista_sin_cupo(v_tenant, p_postulacion, v_local.zona_horaria, 'contacto');
  -- Cada entrega, también la de un op_id repetido: cada vez que el negocio lo
  -- ve queda anotado (decisión 2 del 7-dic-2026), y la persona lo ve.
  insert into empleo.celular_visto (id, postulacion_id, cuenta_id, visto_en)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, pg_catalog.clock_timestamp());
  if not v_repetida then
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'contacto', p_postulacion, v_huella, '{}'::jsonb);
  end if;
  perform nucleo.cerrar_puerta();
  return v_postulacion.celular_enviado;
end
$$;
comment on function empleo.contacto_de_postulacion(uuid, uuid) is 'El celular que envió la persona, para el negocio abierto, solo con una entrevista aceptada y vigente de un aviso publicado, y hasta las horas de talento.horas_celular_despues vigentes el día en que la persona aceptó, contadas desde la hora de la entrevista (CV079 si no; cancelada, deja de entregarse en el acto). Pide el permiso de revisar en el local (CV044) y una postulación a un aviso suyo a la vista (CV064). Anota cada entrega, también la de un op_id repetido, en empleo.celular_visto, que la persona ve, y la lectura del negocio (puerta contacto) una vez por día, sin gastar lecturas. El mismo op_id repetido no anota otra operación; con otra postulación, CV051. Es la única puerta que entrega el celular (RF-TAL-11).';

-- reemplaza: empleo.cancelar_entrevista_del_negocio (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; una aceptada cuya hora ya pasó ya se hizo (CV077 ya_paso, sin
-- contar), y la cancelación se anota con el candado tomado y la hora del reloj.
create or replace function empleo.cancelar_entrevista_del_negocio(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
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
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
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
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  select e.* into strict v_entrevista from empleo.entrevista e
    where e.id = p_entrevista and e.postulacion_id = v_postulacion.id for update;
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: no se cancela ni cuenta para la cola.
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  update empleo.entrevista set situacion = 'cancelada', cancelada_por = 'negocio', cancelada_en = pg_catalog.now()
    where id = p_entrevista;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_postulacion.id, v_postulacion.cuenta_id, 'entrevista_cancelada', 'negocio',
            pg_catalog.clock_timestamp(), p_entrevista);
  -- Cancelar una que la persona ya aceptó cuenta para la cola del equipo. Se
  -- anota con el candado que las cuenta tomado y con la hora del reloj: una
  -- resolución del equipo a la vez queda antes o después, nunca en medio.
  if v_entrevista.situacion = 'aceptada' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_tenant::text, 0));
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista, v_tenant, pg_catalog.clock_timestamp());
    perform empleo.revisar_cancelaciones(v_tenant, v_postulacion.aviso_publicado_id, v_local.pais_codigo);
  end if;
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;
comment on function empleo.cancelar_entrevista_del_negocio(uuid, uuid, integer) is 'El negocio abierto cancela una entrevista vigente de una postulación a un aviso suyo (CV064), con el permiso de revisar en el local (CV044) y la versión que vio (CV076 si cambió o ya no está vigente). Una aceptada cuya hora ya pasó ya se hizo: CV077 con ya_paso en el detalle, y no se anota nada. Desde entonces el celular deja de entregarse. Anota el paso en la línea de tiempo. Si la persona ya la había aceptado, con el candado empleo.cancelaciones del negocio la anota en control.cancelacion_del_negocio con la hora del reloj y, con talento.cancelaciones_para_revisar en talento.dias_de_cancelaciones días, deja al negocio en la cola del equipo (empleo.revisar_cancelaciones). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- ---------------------------------------------------------------------------
-- La cola del equipo: los casos de cancelaciones (R y CR4)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.resolver_revision (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; un caso de cancelaciones solo se marca revisado (aprobar), y
-- sella con la hora del reloj después de tomar el candado que las cuenta.
create or replace function empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text := case when p_aprobar then 'aprobada' else 'rechazada' end;
  v_negocio uuid;
  v_motivo_de_entrada text;
begin
  -- Primero el candado del negocio (el de publicar, cerrar y anotar el RUC),
  -- después el caso: el mismo orden que las puertas del negocio.
  select r.negocio_id, r.motivo_de_entrada into v_negocio, v_motivo_de_entrada
    from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Un caso de cancelaciones, además, con el candado que cuenta las
  -- cancelaciones: una a la vez no cuenta las que este caso ya revisó.
  if v_motivo_de_entrada = 'cancelaciones' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_negocio::text, 0));
  end if;
  select * into strict v_caso from control.revision_del_equipo r where r.id = p_revision for update;
  -- Repetir la misma resolución da lo mismo; otra, no.
  if v_caso.situacion <> 'pendiente' then
    if v_caso.situacion = v_decision and v_caso.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end) then
      return v_caso.situacion;
    end if;
    raise exception 'El caso ya se resolvió' using errcode = 'CV054';
  end if;
  -- Un caso de cancelaciones solo se marca como revisado: no hay aviso que no publicar.
  if v_caso.motivo_de_entrada = 'cancelaciones' and not p_aprobar then
    raise exception 'Un caso de cancelaciones solo se marca como revisado' using errcode = '22023';
  end if;
  -- Rechazar pide un motivo de la lista cerrada; aprobar, ninguno.
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_del_equipo m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'Rechazar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta,
        resuelto_en = case when v_caso.motivo_de_entrada = 'cancelaciones' then pg_catalog.clock_timestamp()
                           else pg_catalog.now() end
    where id = p_revision;
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    return v_decision;
  end if;

  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Un caso pendiente es de un aviso que espera: cerrarlo retira el caso, y
  -- mientras espera no se cambia. Si no, nada se aprueba (ni el negocio queda aprobado).
  if not exists (select 1 from empleo.aviso a
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and a.situacion = 'en_revision' and a.estado = 'activo') then
    raise exception 'El aviso ya no espera la revisión' using errcode = 'CV054';
  end if;
  if p_aprobar then
    perform empleo.exponer_aviso(v_caso.aviso_id);
  else
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_decision;
end
$$;
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj, y desde ahí se vuelven a contar. Solo con el equipo abierto (CV052). Repetir la misma resolución da lo mismo.';

-- reemplaza: empleo.leer_caso (20261208110000_equipo_de_coddvisor.sql).
-- Misma firma; un caso de cancelaciones dice cuántas y cuándo fueron.
create or replace function empleo.leer_caso(p_revision uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
  v_cancelaciones jsonb;
  v_dias integer;
  v_desde timestamptz;
begin
  select * into v_caso from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'caso');
  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Las cancelaciones que lo trajeron: desde la revisión de cancelaciones
  -- anterior (o los días de la política vigente al entrar) hasta que se
  -- resolvió (o hasta hoy). Solo las fechas: ni la persona ni la entrevista.
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    -- Los días vigentes cuando entró el caso: un cambio después no cambia lo que lo trajo.
    v_dias := empleo.politica_vigente((select a.pais_codigo from empleo.aviso_publicado a where a.id = v_caso.aviso_id),
      'talento.dias_de_cancelaciones', (v_caso.creado_en at time zone 'UTC')::date);
    select greatest(v_caso.creado_en - pg_catalog.make_interval(days => v_dias),
                    coalesce(max(r.resuelto_en), '-infinity'::timestamptz))
      into v_desde
      from control.revision_del_equipo r
      where r.negocio_id = v_caso.negocio_id and r.motivo_de_entrada = 'cancelaciones' and r.situacion <> 'pendiente'
        and r.estado = 'activo' and r.id <> v_caso.id and r.resuelto_en <= v_caso.creado_en;
    select pg_catalog.jsonb_build_object('veces', count(*),
             'fechas', coalesce(pg_catalog.jsonb_agg(x.cancelada_en order by x.cancelada_en), '[]'::jsonb))
      into v_cancelaciones
      from control.cancelacion_del_negocio x
      where x.negocio_id = v_caso.negocio_id and x.cancelada_en >= v_desde
        and x.cancelada_en <= coalesce(v_caso.resuelto_en, pg_catalog.now());
  end if;
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones ni la dirección exacta.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.pide_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$$;
comment on function empleo.leer_caso(uuid) is 'Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones ni la dirección; un caso de cancelaciones dice además cuántas fueron y cuándo, sin la persona ni la entrevista. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';

-- ---------------------------------------------------------------------------
-- La conversación: retirar vacía la huella del negocio (H); bloquear la cierra (CR6)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.retirar_postulacion (20261210100000_retirar_vacia_mensajes.sql).
-- Misma firma; además vacía la huella del texto que el negocio guardó para
-- repetir sus mensajes de esa postulación, como al olvidar, y una aceptada
-- cuya hora ya pasó queda realizada, no cancelada (revisión de base).
create or replace function empleo.retirar_postulacion(p_op_id uuid, p_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('id', p_id));
  v_hecha jsonb;
  v_entrevista uuid;
  v_pasada record;
  v_negocio uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'retirar_postulacion', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    raise exception 'La postulación no se puede retirar en su situación' using errcode = 'CV065';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, no cancelada.
  for v_pasada in
    update empleo.entrevista set situacion = 'realizada'
      where postulacion_id = p_id and cuenta_id = v_cuenta and situacion = 'aceptada' and inicia_en <= pg_catalog.now()
      returning id, inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_realizada', 'persona', v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  update empleo.entrevista set situacion = 'cancelada', cancelada_por = 'persona', cancelada_en = pg_catalog.now()
    where postulacion_id = p_id and cuenta_id = v_cuenta and situacion in ('propuesta', 'aceptada')
    returning id into v_entrevista;
  if v_entrevista is not null then
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_cancelada', 'persona', pg_catalog.clock_timestamp(),
              v_entrevista);
  end if;
  -- La conversación se vacía también, los dos lados: no queda texto ni cuenta
  -- (los checks de empleo.mensaje atan el texto vacío al olvido). Al vaciar la
  -- cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta('empleo.retirar_postulacion');
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id and olvidado_en is null;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo el negocio solo para eso y sin la cuenta
  -- de la persona (como al olvidar). Repetir ese op_id después da CV051.
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  perform nucleo.firmar_contexto(v_negocio, null);
  update empleo.operacion o set huella = null, resultado = null
    where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  perform nucleo.cerrar_puerta();
  -- Lo que la persona guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía. Repetir ese op_id después da CV051.
  update empleo.operacion_de_persona o set huella = null, resultado = null
    where o.cuenta_id = v_cuenta and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'persona');
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'retirada'));
  return 'retirada';
end
$$;
comment on function empleo.retirar_postulacion(uuid, uuid) is 'La persona abierta por el portero retira una postulación suya (otra no existe para ella: CV043), si el catálogo lo permite (CV065). Cancela su entrevista vigente, por la persona (una aceptada cuya hora ya pasó queda realizada), vacía la copia, el celular y los mensajes de los dos lados (sin texto ni cuenta), y la huella del texto que cada lado guardó para repetir sus mensajes, y anota los pasos. El negocio deja de verla y la conversación se cierra. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051.';

-- reemplaza: empleo.escribir_mi_mensaje (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; si la persona bloqueó al negocio, la conversación quedó cerrada (CV081).
create or replace function empleo.escribir_mi_mensaje(p_op_id uuid, p_postulacion uuid, p_texto text) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_texto text := empleo.texto_de_mensaje(p_texto);
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_negocio uuid;
  v_pais text;
  v_id uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'texto', v_texto));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'escribir_mensaje', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  select d.negocio_id, a.pais_codigo into strict v_negocio, v_pais
    from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- Bloquear cierra la conversación para los dos: ella tampoco le escribe.
  if empleo.negocio_bloqueado(v_cuenta, v_negocio) then
    raise exception 'Usted bloqueó a este negocio: la conversación quedó cerrada' using errcode = 'CV081';
  end if;
  perform empleo.revisar_tope_de_mensajes(p_postulacion, 'persona', v_pais,
    empleo.zona_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant));
  v_id := nucleo.uuid_nuevo();
  insert into empleo.mensaje (id, postulacion_id, cuenta_id, quien, texto, escrito_en)
    values (v_id, p_postulacion, v_cuenta, 'persona', v_texto, pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'escribir_mensaje', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.escribir_mi_mensaje(uuid, uuid, text) is 'La persona abierta por el portero escribe en la conversación de una postulación suya (CV043 si no lo es), solo en Me interesa (CV074; retirada tampoco), si no bloqueó al negocio (CV081: la conversación quedó cerrada para los dos), de 1 a 1000 caracteres (22023) y hasta el tope del día del local de talento.mensajes_por_dia (CV078). Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve el mismo mensaje; con otros datos, CV051. Devuelve su id.';

-- reemplaza: empleo.bloquear_negocio (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; una aceptada cuya hora ya pasó se hizo: queda realizada, no
-- cancelada por la persona (revisión de base).
create or replace function empleo.bloquear_negocio(p_op_id uuid, p_postulacion uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion));
  v_aviso uuid;
  v_negocio uuid;
  v_ids uuid[];
  v_entrevista record;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'bloquear_negocio', v_huella) is not null then
    return 'bloqueado';
  end if;
  select p.aviso_publicado_id into v_aviso from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso;
  -- Sus postulaciones a ese negocio, trabadas en orden de id: una propuesta o
  -- un mensaje del negocio a la vez espera o ya terminó, y después ve el bloqueo.
  v_ids := array(select p.id from empleo.postulacion p
                   join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
                  where p.cuenta_id = v_cuenta and d.negocio_id = v_negocio
                  order by p.id for update of p);
  insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
    values (nucleo.uuid_nuevo(), v_cuenta, v_negocio, p_postulacion, pg_catalog.now())
    on conflict (cuenta_id, negocio_id) where estado = 'activo' and cuenta_id is not null do nothing;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, con la hora de la entrevista.
  for v_entrevista in
    update empleo.entrevista e set situacion = 'realizada'
      where e.postulacion_id = any(v_ids) and e.cuenta_id = v_cuenta and e.situacion = 'aceptada'
        and e.inicia_en <= pg_catalog.now()
      returning e.id, e.postulacion_id, e.inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_realizada', 'persona',
              v_entrevista.inicia_en, v_entrevista.id);
  end loop;
  -- La entrevista vigente con ese negocio se cancela por ella: el negocio lo
  -- ve como una cancelación de la persona y deja de recibir su celular.
  for v_entrevista in
    update empleo.entrevista e set situacion = 'cancelada', cancelada_por = 'persona', cancelada_en = pg_catalog.now()
      where e.postulacion_id = any(v_ids) and e.cuenta_id = v_cuenta and e.situacion in ('propuesta', 'aceptada')
      returning e.id, e.postulacion_id
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_cancelada', 'persona',
              pg_catalog.clock_timestamp(), v_entrevista.id);
  end loop;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'bloquear_negocio', p_postulacion, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'bloqueado'));
  return 'bloqueado';
end
$$;
comment on function empleo.bloquear_negocio(uuid, uuid) is 'La persona abierta por el portero bloquea al negocio del aviso de una postulación suya (CV043 si no lo es): desde entonces el negocio no le escribe ni le propone entrevistas (CV080), ella tampoco le escribe (CV081), y su entrevista vigente con él se cancela por ella (una aceptada cuya hora ya pasó queda realizada) y se anota en la línea de tiempo. Bloquear otra vez no cambia nada. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051. Reportar al negocio llega con RF-TAL-17.';
