-- El módulo empleo (ola 5, rebanada R4): las cinco decisiones de la fundadora
-- del 7-dic-2026 sobre la entrevista y la conversación
-- (arquitectura/propuestas/talento.md, «Lo que se decidió el 7 de diciembre de
-- 2026»). Solo agrega. Lo que pide, RF-TAL-11, 13 y 14:
--   1. La modalidad de la entrevista: en el local del aviso o por llamada.
--      Nadie escribe enlaces ni direcciones. La dirección, solo aceptada y en
--      el local.
--   2. El celular, con ventana (hasta talento.horas_celular_despues horas
--      después de la entrevista) y rastro: cada vez que el negocio lo ve queda
--      anotado, y la persona lo ve. Un negocio que cancela
--      talento.cancelaciones_para_revisar entrevistas aceptadas en
--      talento.dias_de_cancelaciones días entra en la cola del equipo.
--   4. Los mensajes: el freno sube a 180 por día y por lado; la persona puede
--      silenciar una conversación y bloquear al negocio.
--   5. Con el aviso pausado o cerrado no se propone (ya lo hacía: CV043).
-- Reportar al negocio es RF-TAL-17 (R5): no va aquí.
-- Error propio nuevo:
--   CV080  la persona bloqueó al negocio: no recibe sus mensajes ni sus propuestas de entrevista
-- Usa también CV043, CV044, CV051, CV058, CV064, CV070, CV074, CV075, CV076,
-- CV077 y CV079.
-- El orden de los candados no cambia: el de la persona (empleo.persona|<cuenta>),
-- después las postulaciones con «for update» (en orden de id si son varias), al
-- final las entrevistas. Contar las cancelaciones de un negocio toma, al
-- final, el candado empleo.cancelaciones|<negocio>.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Lo de la persona nuevo (clase persona)
-- ---------------------------------------------------------------------------
create table empleo.celular_visto (
  id uuid not null,
  postulacion_id uuid not null,
  cuenta_id uuid,
  visto_en timestamptz not null,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint celular_visto_pkey primary key (id),
  constraint celular_visto_postulacion_fkey foreign key (postulacion_id) references empleo.postulacion (id) on delete restrict,
  constraint celular_visto_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint celular_visto_olvido check (olvidado_en is null or cuenta_id is null),
  constraint celular_visto_cuenta_presente check (olvidado_en is not null or cuenta_id is not null)
);
comment on table empleo.celular_visto is 'Cada vez que el negocio vio el celular de una postulación (RF-TAL-11, decisión 2 del 7-dic-2026): la persona lo ve en Mis postulaciones. Una fila por vez, no una por día. Qué integrante lo vio no va aquí, donde la persona lee: queda en control.postulacion_vista y en empleo.operacion del negocio. La escribe solo empleo.contacto_de_postulacion.';
comment on column empleo.celular_visto.id is 'UUIDv7.';
comment on column empleo.celular_visto.postulacion_id is 'La postulación cuyo celular se vio.';
comment on column empleo.celular_visto.cuenta_id is 'La cuenta de quien postuló (no la de quien lo vio): así la persona lo ve. Vacía al olvidarla.';
comment on column empleo.celular_visto.visto_en is 'Cuándo lo vio el negocio.';
comment on column empleo.celular_visto.olvidado_en is 'Cuándo se olvidó a la persona.';
comment on column empleo.celular_visto.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.celular_visto.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.celular_visto.version is 'Sube en cada cambio. La pone la base.';

create table empleo.silencio (
  id uuid not null,
  postulacion_id uuid not null,
  cuenta_id uuid,
  silenciada boolean not null,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint silencio_pkey primary key (id),
  constraint silencio_postulacion_fkey foreign key (postulacion_id) references empleo.postulacion (id) on delete restrict,
  constraint silencio_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint silencio_olvido check (olvidado_en is null or cuenta_id is null),
  constraint silencio_cuenta_presente check (olvidado_en is not null or cuenta_id is not null)
);
comment on table empleo.silencio is 'Si la persona silenció las notificaciones de la conversación de una postulación (RF-TAL-13, decisión 4 del 7-dic-2026). Una fila por postulación. El negocio nunca lo sabe: ninguna puerta suya la lee. Las notificaciones llegan después; hoy solo se guarda y se devuelve.';
comment on column empleo.silencio.id is 'UUIDv7.';
comment on column empleo.silencio.postulacion_id is 'La postulación de la conversación.';
comment on column empleo.silencio.cuenta_id is 'La cuenta de quien postuló. Vacía al olvidarla.';
comment on column empleo.silencio.silenciada is 'Si la conversación está silenciada.';
comment on column empleo.silencio.olvidado_en is 'Cuándo se olvidó a la persona.';
comment on column empleo.silencio.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.silencio.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.silencio.version is 'Sube en cada cambio. La pone la base.';

create table empleo.bloqueo (
  id uuid not null,
  cuenta_id uuid,
  negocio_id uuid not null,
  postulacion_id uuid not null,
  bloqueado_en timestamptz not null,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint bloqueo_pkey primary key (id),
  constraint bloqueo_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint bloqueo_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint bloqueo_postulacion_fkey foreign key (postulacion_id) references empleo.postulacion (id) on delete restrict,
  constraint bloqueo_olvido check (olvidado_en is null or cuenta_id is null),
  constraint bloqueo_cuenta_presente check (olvidado_en is not null or cuenta_id is not null)
);
comment on table empleo.bloqueo is 'La persona bloqueó a un negocio (RF-TAL-13, decisión 4 del 7-dic-2026): desde entonces el negocio no le escribe ni le propone entrevistas (CV080), y su entrevista vigente con él quedó cancelada por ella. Uno vigente por persona y negocio. Desbloquear y reportar al negocio (RF-TAL-17) llegan después.';
comment on column empleo.bloqueo.id is 'UUIDv7.';
comment on column empleo.bloqueo.cuenta_id is 'La cuenta de quien bloqueó. Vacía al olvidarla.';
comment on column empleo.bloqueo.negocio_id is 'El negocio bloqueado: el dueño del aviso de la postulación desde la que bloqueó.';
comment on column empleo.bloqueo.postulacion_id is 'La postulación desde la que bloqueó.';
comment on column empleo.bloqueo.bloqueado_en is 'Cuándo bloqueó.';
comment on column empleo.bloqueo.olvidado_en is 'Cuándo se olvidó a la persona.';
comment on column empleo.bloqueo.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.bloqueo.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.bloqueo.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('empleo.celular_visto', 'persona');
select nucleo.preparar_tabla('empleo.silencio', 'persona');
select nucleo.preparar_tabla('empleo.bloqueo', 'persona');

-- Las veces que se vio el celular se leen por postulación, en orden.
create index celular_visto_de_la_postulacion on empleo.celular_visto (postulacion_id, visto_en);
create index celular_visto_cuenta on empleo.celular_visto (cuenta_id);
create unique index silencio_una_por_postulacion on empleo.silencio (postulacion_id);
create index silencio_cuenta on empleo.silencio (cuenta_id);
-- Un bloqueo vigente por persona y negocio: la puerta del negocio lo busca así.
create unique index bloqueo_uno_vigente on empleo.bloqueo (cuenta_id, negocio_id)
  where estado = 'activo' and cuenta_id is not null;
create index bloqueo_cuenta on empleo.bloqueo (cuenta_id);
create index bloqueo_negocio on empleo.bloqueo (negocio_id);
create index bloqueo_postulacion on empleo.bloqueo (postulacion_id);

comment on column empleo.operacion_de_persona.tipo is 'Qué operación fue: guardar_perfil, postular, retirar_postulacion, aceptar_entrevista, cancelar_entrevista, escribir_mensaje, silenciar_conversacion o bloquear_negocio.';

-- ---------------------------------------------------------------------------
-- Las cancelaciones del negocio (plano de control): cada entrevista aceptada
-- que el negocio canceló, para contarlas sin recorrer sus postulaciones.
-- ---------------------------------------------------------------------------
create table control.cancelacion_del_negocio (
  entrevista_id uuid not null,
  negocio_id uuid not null,
  cancelada_en timestamptz not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint cancelacion_del_negocio_pkey primary key (entrevista_id),
  constraint cancelacion_del_negocio_entrevista_fkey foreign key (entrevista_id) references empleo.entrevista (id) on delete restrict,
  constraint cancelacion_del_negocio_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict
);
comment on table control.cancelacion_del_negocio is 'Cada entrevista ya aceptada que un negocio canceló (RF-TAL-14, decisión 2 del 7-dic-2026): de aquí sale la cuenta que lleva al negocio a la cola del equipo. Solo se anexa. Sin datos de la persona.';
comment on column control.cancelacion_del_negocio.entrevista_id is 'La entrevista cancelada.';
comment on column control.cancelacion_del_negocio.negocio_id is 'El negocio que la canceló. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.cancelacion_del_negocio.cancelada_en is 'Cuándo la canceló.';
comment on column control.cancelacion_del_negocio.creado_en is 'Cuándo se anotó.';
select nucleo.preparar_tabla('control.cancelacion_del_negocio', 'control');
select nucleo.prohibir_borrado('control.cancelacion_del_negocio');
create trigger inmutable before update on control.cancelacion_del_negocio
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.cancelacion_del_negocio enable always trigger inmutable;
create index cancelacion_del_negocio_ventana on control.cancelacion_del_negocio (negocio_id, cancelada_en);

-- ---------------------------------------------------------------------------
-- Lo que comparten las puertas
-- ---------------------------------------------------------------------------
create function empleo.negocio_bloqueado(p_cuenta uuid, p_negocio uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select exists (select 1 from empleo.bloqueo b
                   where b.cuenta_id = p_cuenta and b.negocio_id = p_negocio and b.estado = 'activo')
  $$;
comment on function empleo.negocio_bloqueado(uuid, uuid) is 'Si la persona tiene bloqueado al negocio. La llaman las puertas del negocio con la puerta firmada abierta, y mi_postulacion; la aplicación no la ejecuta.';

-- Cuenta las entrevistas aceptadas que el negocio canceló desde la última
-- revisión de cancelaciones que el equipo resolvió, dentro de los días de la
-- política, y al llegar al tope deja un caso en la cola del equipo: uno
-- pendiente por negocio (revision_del_equipo_cancelaciones_pendiente).
create function empleo.revisar_cancelaciones(p_tenant uuid, p_aviso uuid, p_pais_codigo text) returns void
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_tope integer := empleo.politica_de_hoy(p_pais_codigo, 'talento.cancelaciones_para_revisar');
  v_dias integer := empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_de_cancelaciones');
  v_desde timestamptz;
begin
  -- Dos cancelaciones a la vez del mismo negocio se cuentan una después de otra.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
  select greatest(pg_catalog.now() - pg_catalog.make_interval(days => v_dias),
                  coalesce(max(r.resuelto_en), '-infinity'::timestamptz))
    into v_desde
    from control.revision_del_equipo r
    where r.negocio_id = p_tenant and r.motivo_de_entrada = 'cancelaciones' and r.situacion <> 'pendiente'
      and r.estado = 'activo';
  if (select count(*) from control.cancelacion_del_negocio x
      where x.negocio_id = p_tenant and x.cancelada_en >= v_desde) >= v_tope then
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      values (nucleo.uuid_nuevo(), p_tenant, p_aviso, 'cancelaciones')
      on conflict (negocio_id) where motivo_de_entrada = 'cancelaciones' and situacion = 'pendiente' and estado = 'activo'
      do nothing;
  end if;
end
$$;
comment on function empleo.revisar_cancelaciones(uuid, uuid, text) is 'Con el candado empleo.cancelaciones del negocio: si canceló talento.cancelaciones_para_revisar entrevistas aceptadas en los últimos talento.dias_de_cancelaciones días (desde la última revisión de cancelaciones resuelta), deja un caso cancelaciones en la cola del equipo, con el aviso de la última, si no tiene uno pendiente. La llama solo empleo.cancelar_entrevista_del_negocio.';

-- ---------------------------------------------------------------------------
-- 1. La modalidad de la entrevista
-- ---------------------------------------------------------------------------
-- Ninguna fila la tiene todavía: las tablas de R4 no llegaron a una base con datos.
alter table empleo.entrevista
  add column modalidad text not null
    constraint entrevista_modalidad_valida check (modalidad in ('en_local', 'por_llamada'));
comment on column empleo.entrevista.modalidad is 'Dónde es: en_local (el local del aviso, con su dirección revisada) o por_llamada (una llamada o videollamada al celular de la persona, a la hora acordada). Nadie escribe enlaces ni direcciones.';
comment on table empleo.entrevista is 'Las entrevistas de una postulación (RF-TAL-14): el negocio la propone desde Me interesa, en el local del aviso o por llamada, y la persona la acepta o la cancela. Una sola vigente (propuesta o aceptada) por postulación: entrevista_una_vigente. Aceptada, libera el celular al negocio hasta talento.horas_celular_despues horas después, y la dirección a la persona si es en el local (RF-TAL-11). La escriben solo las puertas de empleo. Qué integrante la propuso o la canceló no va aquí, donde la persona lee: queda en empleo.operacion del negocio (creado_por y resultado_id).';

-- contraer: empleo.proponer_entrevista cambia de firma (lleva la modalidad):
-- se elimina la de cuatro entradas y se crea la de cinco en la misma
-- transacción. Nunca llegó a una base real.
drop function empleo.proponer_entrevista(uuid, uuid, date, time);
create function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time, p_modalidad text)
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
  if (empleo.entrevista_vigente(p_postulacion)).id is not null then
    raise exception 'La postulación ya tiene una entrevista vigente' using errcode = 'CV075';
  end if;
  -- Con la postulación trabada: bloquear a la vez espera o ya terminó. Después
  -- de CV074 y CV075, para que una postulación fuera de Me interesa no delate el bloqueo.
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
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064) de un aviso publicado (pausado o cerrado: CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075), de una persona que no bloqueó al negocio (CV080), y un momento que no haya pasado ni quede más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota el paso en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Devuelve su id.';
grant execute on function empleo.proponer_entrevista(uuid, uuid, date, time, text) to coddvisor_app;

-- reemplaza: empleo.seguimiento_de_postulacion (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; la entrevista vigente dice además su modalidad.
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
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id, 'situacion', e.situacion, 'modalidad', e.modalidad,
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
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (CV064), su entrevista vigente con su modalidad y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona) y sin gastar lecturas.';

-- reemplaza: empleo.mi_entrevista (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; dice la modalidad (la persona la ve antes de aceptar), y la
-- dirección exacta solo con la entrevista aceptada y en el local.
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
  v_lugar record;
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
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- La dirección exacta, leída al momento, solo aceptada y en el local:
  -- por llamada no hace falta ir.
  select * into strict v_lugar from empleo.lugar_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant,
    v_entrevista.situacion = 'aceptada' and v_entrevista.modalidad = 'en_local');
  return pg_catalog.jsonb_build_object(
    'id', v_entrevista.id, 'situacion', v_entrevista.situacion, 'version', v_entrevista.version,
    'modalidad', v_entrevista.modalidad,
    'iniciaEn', v_entrevista.inicia_en, 'zonaHoraria', v_lugar.zona_horaria,
    'distrito', (select a.distrito from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion,
    'canceladaPor', v_entrevista.cancelada_por, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en);
end
$$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación, versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre del local, y la dirección exacta solo si está aceptada y es en el local, leída al momento (RF-TAL-11). Nunca quién del negocio la propuso.';

-- ---------------------------------------------------------------------------
-- 2. El celular, con ventana y rastro; las cancelaciones, a la cola del equipo
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.contacto_de_postulacion (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; el celular sale solo hasta talento.horas_celular_despues horas
-- después de la entrevista aceptada, y cada entrega queda en empleo.celular_visto.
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
  v_horas := empleo.politica_de_hoy(v_local.pais_codigo, 'talento.horas_celular_despues');
  -- Fuera de Me interesa (si el catálogo llegara a dejar salir), tampoco.
  if v_postulacion.situacion <> 'me_interesa' or v_entrevista.situacion is distinct from 'aceptada'
     or pg_catalog.now() > v_entrevista.inicia_en + pg_catalog.make_interval(hours => v_horas) then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  perform empleo.anotar_vista_sin_cupo(v_tenant, p_postulacion, v_local.zona_horaria, 'contacto');
  -- Cada vez que lo pide (con otro op_id), para que la persona vea cuándo lo
  -- vio el negocio. Un reintento del mismo op_id no es otra vista.
  if not v_repetida then
    insert into empleo.celular_visto (id, postulacion_id, cuenta_id, visto_en)
      values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, pg_catalog.clock_timestamp());
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'contacto', p_postulacion, v_huella, '{}'::jsonb);
  end if;
  perform nucleo.cerrar_puerta();
  return v_postulacion.celular_enviado;
end
$$;
comment on function empleo.contacto_de_postulacion(uuid, uuid) is 'El celular que envió la persona, para el negocio abierto, solo con una entrevista aceptada y vigente, y hasta talento.horas_celular_despues horas después de su hora (CV079 si no; cancelada, deja de entregarse en el acto). Pide el permiso de revisar en el local (CV044) y una postulación a un aviso suyo a la vista (CV064). Anota cada pedido (un op_id nuevo) en empleo.celular_visto, que la persona ve, y la lectura del negocio (puerta contacto) una vez por día, sin gastar lecturas. El mismo op_id repetido no anota otra operación; con otra postulación, CV051. Es la única puerta que entrega el celular (RF-TAL-11).';

-- reemplaza: empleo.cancelar_entrevista_del_negocio (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; cancelar una aceptada se anota en control.cancelacion_del_negocio
-- y, al llegar al tope de la política, lleva al negocio a la cola del equipo.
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
  update empleo.entrevista set situacion = 'cancelada', cancelada_por = 'negocio', cancelada_en = pg_catalog.now()
    where id = p_entrevista;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_postulacion.id, v_postulacion.cuenta_id, 'entrevista_cancelada', 'negocio',
            pg_catalog.clock_timestamp(), p_entrevista);
  -- Cancelar una que la persona ya aceptó cuenta para la cola del equipo.
  if v_entrevista.situacion = 'aceptada' then
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista, v_tenant, pg_catalog.now());
    perform empleo.revisar_cancelaciones(v_tenant, v_postulacion.aviso_publicado_id, v_local.pais_codigo);
  end if;
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;
comment on function empleo.cancelar_entrevista_del_negocio(uuid, uuid, integer) is 'El negocio abierto cancela una entrevista vigente de una postulación a un aviso suyo (CV064), con el permiso de revisar en el local (CV044) y la versión que vio (CV076 si cambió o ya no está vigente). Desde entonces el celular deja de entregarse. Anota el paso en la línea de tiempo. Si la persona ya la había aceptado, la anota en control.cancelacion_del_negocio y, con talento.cancelaciones_para_revisar en talento.dias_de_cancelaciones días, deja al negocio en la cola del equipo (empleo.revisar_cancelaciones). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- La cola del equipo recibe un motivo nuevo: cancelaciones.
-- contraer: la regla de los motivos de entrada se cambia por una más ancha;
-- toda fila que ya existe la cumple y nada deja de valer.
alter table control.revision_del_equipo drop constraint revision_del_equipo_entrada_valida;
alter table control.revision_del_equipo add constraint revision_del_equipo_entrada_valida
  check (motivo_de_entrada in ('primer_aviso', 'cancelaciones'));
comment on column control.revision_del_equipo.motivo_de_entrada is 'Por qué entró a la cola: primer_aviso (espera su lectura) o cancelaciones (el negocio canceló demasiadas entrevistas aceptadas; el aviso es el de la última). Los reportes llegan en R5.';
comment on column control.revision_del_equipo.aviso_id is 'El aviso que espera (primer_aviso) o el de la última entrevista cancelada (cancelaciones).';
comment on table control.revision_del_equipo is 'La cola del equipo de Coddvisor: el primer aviso de cada negocio espera aquí su lectura (RF-TAL-06, decisión D4), y entra el negocio que cancela demasiadas entrevistas aceptadas (RF-TAL-14, decisión 2 del 7-dic-2026). Rechazar lleva un motivo de la lista cerrada.';
-- Un caso de cancelaciones pendiente por negocio.
create unique index revision_del_equipo_cancelaciones_pendiente on control.revision_del_equipo (negocio_id)
  where motivo_de_entrada = 'cancelaciones' and situacion = 'pendiente' and estado = 'activo';
-- Las resoluciones de cancelaciones de un negocio, para contar desde la última.
create index revision_del_equipo_cancelaciones_resueltas on control.revision_del_equipo (negocio_id, resuelto_en)
  where motivo_de_entrada = 'cancelaciones' and situacion <> 'pendiente';

-- reemplaza: empleo.cerrar_aviso (20261208100000_empleo_avisos.sql).
-- Misma firma; cerrar el aviso retira solo su caso de primer aviso: el de
-- cancelaciones es del negocio y sigue esperando al equipo.
create or replace function empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar y que la aprobación del equipo: cerrar y
  -- aprobar a la vez no sacan al público un aviso cerrado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if empleo.operacion_hecha(p_op_id, 'cerrar_aviso', p_aviso_id) then
    return 'cerrado';
  end if;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  update empleo.aviso set situacion = 'cerrado' where tenant_id = v_tenant and id = p_aviso_id;
  -- Si esperaba al equipo, su caso se retira: lo que el equipo lea después no aprueba nada.
  update control.revision_del_equipo r
    set situacion = 'retirada', resuelto_por = nucleo.cuenta_actual(), resuelto_en = pg_catalog.now()
    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'primer_aviso'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  update empleo.aviso_publicado set situacion = 'cerrado'
    where id = p_aviso_id
      and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  perform empleo.anotar_operacion(p_op_id, 'cerrar_aviso', p_aviso_id);
  return 'cerrado';
end
$$;
comment on function empleo.cerrar_aviso(uuid, uuid) is 'Cierra un aviso del negocio abierto: deja de mostrarse en lo público, y si esperaba al equipo su caso de primer aviso queda retirado (uno de cancelaciones sigue en la cola). Toma el candado del negocio. El mismo op_id no lo hace dos veces.';

-- reemplaza: empleo.resolver_revision (20261208110000_equipo_de_coddvisor.sql).
-- Misma firma; un caso de cancelaciones toma también el candado
-- empleo.cancelaciones del negocio y solo se resuelve (aprobada: el equipo
-- lo revisó y el negocio sigue; rechazada: con su motivo): no toca avisos.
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
  -- Rechazar pide un motivo de la lista cerrada; aprobar, ninguno.
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_del_equipo m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'Rechazar pide un motivo de la lista' using errcode = '22023';
  end if;
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta, resuelto_en = pg_catalog.now()
    where id = p_revision;
  -- Un caso de cancelaciones no espera un aviso: queda resuelto y desde ahí
  -- se vuelven a contar las cancelaciones del negocio.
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
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo queda resuelto, y desde ahí se vuelven a contar. Solo con el equipo abierto (CV052). Repetir la misma resolución da lo mismo.';

-- ---------------------------------------------------------------------------
-- 4. La conversación: el negocio bloqueado no escribe; la persona silencia y bloquea
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.escribir_mensaje_del_negocio (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; si la persona bloqueó al negocio, CV080.
create or replace function empleo.escribir_mensaje_del_negocio(p_op_id uuid, p_postulacion uuid, p_texto text) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_texto text;
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_local record;
  v_id uuid;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  v_texto := empleo.texto_de_mensaje(p_texto);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'texto', v_texto));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'escribir_mensaje', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  perform nucleo.abrir_puerta('empleo.escribir_mensaje_del_negocio');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  -- Con la postulación trabada: bloquear a la vez espera o ya terminó. Después
  -- de CV074, para que una postulación fuera de Me interesa no delate el bloqueo.
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La persona no recibe mensajes de este negocio' using errcode = 'CV080';
  end if;
  perform empleo.revisar_tope_de_mensajes(p_postulacion, 'negocio', v_local.pais_codigo, v_local.zona_horaria);
  v_id := nucleo.uuid_nuevo();
  insert into empleo.mensaje (id, postulacion_id, cuenta_id, quien, texto, escrito_en)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, 'negocio', v_texto, pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'escribir_mensaje', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.escribir_mensaje_del_negocio(uuid, uuid, text) is 'El negocio abierto escribe en la conversación de una postulación a un aviso suyo a la vista (CV064), con el permiso de revisar en el local (CV044), solo en Me interesa (CV074), si la persona no lo bloqueó (CV080), de 1 a 1000 caracteres (22023) y hasta el freno del día de talento.mensajes_por_dia (CV078). Nunca sabe si la persona silenció la conversación. El mismo op_id repetido devuelve el mismo mensaje; con otros datos, CV051. Devuelve su id.';

create function empleo.silenciar_conversacion(p_op_id uuid, p_postulacion uuid, p_silenciada boolean) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text;
  v_hecha jsonb;
begin
  if p_silenciada is null then
    raise exception 'Silenciar pide sí o no' using errcode = '22004';
  end if;
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'silenciada', p_silenciada));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'silenciar_conversacion', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'silenciada')::boolean;
  end if;
  perform 1 from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  insert into empleo.silencio (id, postulacion_id, cuenta_id, silenciada)
    values (nucleo.uuid_nuevo(), p_postulacion, v_cuenta, p_silenciada)
    on conflict (postulacion_id) do update set silenciada = excluded.silenciada
      where empleo.silencio.cuenta_id = v_cuenta;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'silenciar_conversacion', p_postulacion, v_huella,
    pg_catalog.jsonb_build_object('silenciada', p_silenciada));
  return p_silenciada;
end
$$;
comment on function empleo.silenciar_conversacion(uuid, uuid, boolean) is 'La persona abierta por el portero silencia (o vuelve a oír) las notificaciones de la conversación de una postulación suya (CV043 si no lo es). El negocio nunca lo sabe. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otros datos, CV051. Devuelve si quedó silenciada.';
grant execute on function empleo.silenciar_conversacion(uuid, uuid, boolean) to coddvisor_app;

create function empleo.bloquear_negocio(p_op_id uuid, p_postulacion uuid) returns text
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
comment on function empleo.bloquear_negocio(uuid, uuid) is 'La persona abierta por el portero bloquea al negocio del aviso de una postulación suya (CV043 si no lo es): desde entonces el negocio no le escribe ni le propone entrevistas (CV080), y su entrevista vigente con él se cancela por ella y se anota en la línea de tiempo. Bloquear otra vez no cambia nada. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051. Reportar al negocio llega con RF-TAL-17.';
grant execute on function empleo.bloquear_negocio(uuid, uuid) to coddvisor_app;

-- reemplaza: empleo.mi_postulacion (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma y mismo tipo (jsonb); además dice cuándo vio el negocio su
-- celular, si silenció la conversación y si bloqueó al negocio.
create or replace function empleo.mi_postulacion(p_id uuid) returns jsonb
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_resultado jsonb;
begin
  select pg_catalog.jsonb_build_object(
      'id', p.id, 'avisoPublicadoId', p.aviso_publicado_id, 'opcionPublicadaId', p.opcion_publicada_id,
      'puesto', a.puesto, 'distrito', a.distrito, 'situacion', p.situacion, 'motivo', p.motivo_codigo,
      'copia', p.copia, 'enviadaEn', p.enviada_en, 'venceEn', p.vence_en, 'respondidaEn', p.respondida_en,
      'ocupaCupo', p.situacion = 'enviada' and p.vence_en > pg_catalog.now(),
      'sePuedeRetirar', exists (select 1 from empleo.transicion t
                                where t.desde = p.situacion and t.hacia = 'retirada' and t.quien = 'persona'
                                  and t.estado = 'activo'),
      'entrevistaSituacion', e.situacion, 'entrevistaEn', e.inicia_en,
      -- Las últimas 20 veces, en orden, y cuántas fueron en total.
      'celularVistoEn', coalesce((select pg_catalog.jsonb_agg(u.visto_en order by u.visto_en, u.id)
                                  from (select v.visto_en, v.id from empleo.celular_visto v
                                        where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'
                                        order by v.visto_en desc, v.id desc limit 20) u),
                                 '[]'::jsonb),
      'celularVistoVeces', (select count(*) from empleo.celular_visto v
                            where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'),
      'silenciada', coalesce((select s.silenciada from empleo.silencio s
                              where s.postulacion_id = p.id and s.cuenta_id = v_cuenta and s.estado = 'activo'), false),
      'negocioBloqueado', empleo.negocio_bloqueado(v_cuenta, d.negocio_id),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = p.id and x.cuenta_id = v_cuenta and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u
                       where u.cuenta_id = v_cuenta) e on true
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$$;
comment on function empleo.mi_postulacion(uuid) is 'Una postulación de la persona abierta por el portero, con su copia, su motivo, si se puede retirar (del catálogo empleo.transicion), la situación y el momento de su última entrevista, las últimas 20 veces que el negocio vio su celular y cuántas fueron, si silenció la conversación, si bloqueó al negocio y su línea de tiempo. La de otra persona no existe para ella (CV043). Nunca el número de la cuenta ni qué integrante vio el celular.';

-- reemplaza: empleo.olvidar_persona (20261210090000_empleo_entrevista_y_conversacion.sql).
-- Misma firma; además vacía las veces que se vio su celular, sus silencios y
-- sus bloqueos (sin su cuenta y eliminados).
create or replace function empleo.olvidar_persona(p_op_id uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_negocio uuid;
  v_olvidada boolean;
begin
  -- Olvidar se puede repetir sin daño: el op_id no se guarda (lo que lo
  -- guardaría se vacía al olvidar), pero se pide como en toda escritura.
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  perform empleo.trabar_persona(v_cuenta);
  -- Una cuenta del equipo de Coddvisor vigente (o por empezar) no se olvida:
  -- lo que revisó la nombra. Primero se cierra su rol, y no se toca nada.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = v_cuenta and e.estado = 'activo'
               and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Una cuenta del equipo de Coddvisor no se olvida mientras su rol siga vigente' using errcode = 'CV072';
  end if;
  -- Olvidar sella como el sistema: con la cuenta abierta, cada fila que toca
  -- (las vistas de los negocios, sus sesiones, su cuenta) quedaría con ella en
  -- actualizado_por. Se firma el contexto sin cuenta mientras olvida (después
  -- de trabar sus postulaciones, que se ven por su cuenta), y al final se
  -- vuelve al que abrió el portero. Las filas de la persona no llevan
  -- actualizado_por (clase persona).
  -- Sus postulaciones, trabadas en orden de id (el mismo de leer_postulaciones)
  -- antes de vaciarlas: una lectura, una entrevista o un mensaje del negocio a
  -- la vez espera o ya terminó.
  v_ids := array(select p.id from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update);
  perform nucleo.firmar_contexto(v_tenant, null);
  -- Al vaciar la cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta('empleo.olvidar_persona');
  update control.postulacion_vista set postulacion_id = null where postulacion_id = any(v_ids);
  -- La conversación entera, también lo que escribió el negocio: no queda texto ni cuenta.
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = any(v_ids);
  update empleo.entrevista set cuenta_id = null, situacion = 'olvidada', olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where postulacion_id = any(v_ids);
  -- Cuándo vio el negocio su celular, si silenció y a quién bloqueó.
  update empleo.celular_visto set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = any(v_ids);
  update empleo.silencio set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = any(v_ids);
  update empleo.bloqueo set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = v_cuenta;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo cada negocio solo para eso. Repetir ese
  -- op_id después da CV051.
  for v_negocio in
    select distinct d.negocio_id from empleo.postulacion p
      join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
      where p.id = any(v_ids) order by 1
  loop
    perform nucleo.firmar_contexto(v_negocio, null);
    update empleo.operacion o set huella = null, resultado = null
      where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
        and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = any(v_ids) and m.quien = 'negocio');
  end loop;
  perform nucleo.firmar_contexto(v_tenant, null);
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now()
    where id = any(v_ids) and cuenta_id = v_cuenta;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = v_cuenta;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = v_cuenta;
  update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where cuenta_id = v_cuenta;
  perform nucleo.cerrar_puerta();
  insert into control.olvido (id, resumen)
    values (nucleo.uuid_nuevo(), pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex'))
    on conflict (resumen) do nothing;
  v_olvidada := identidad.olvidar_cuenta(v_cuenta);
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  return v_olvidada;
end
$$;
comment on function empleo.olvidar_persona(uuid) is 'Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus entrevistas (olvidadas, sin su cuenta), sus conversaciones enteras (también lo que escribió el negocio, y la huella de su texto que el negocio guardó para repetirlo), las veces que se vio su celular, sus silencios y sus bloqueos (sin su cuenta y eliminados), sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Sella como el sistema: su cuenta no queda en actualizado_por de nada. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad y el alta de su correo. Devuelve si la cuenta quedó olvidada (y su sesión cerrada). Pide su op_id; se puede repetir.';

-- ---------------------------------------------------------------------------
-- Lo de fábrica: la política de Talento, con fecha, para todo país.
-- ---------------------------------------------------------------------------
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.horas_celular_despues', '2026-01-01', 24,
   'RF-TAL-11 y decisión 2 de la fundadora del 7-dic-2026 (arquitectura/propuestas/talento.md)'),
  (nucleo.uuid_nuevo(), null, 'talento.cancelaciones_para_revisar', '2026-01-01', 3,
   'RF-TAL-14 y decisión 2 de la fundadora del 7-dic-2026 (arquitectura/propuestas/talento.md)'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_cancelaciones', '2026-01-01', 30,
   'RF-TAL-14 y decisión 2 de la fundadora del 7-dic-2026 (arquitectura/propuestas/talento.md)'),
  -- El freno contra el abuso sube de 50 a 180 por día y por lado desde el día de la decisión.
  (nucleo.uuid_nuevo(), null, 'talento.mensajes_por_dia', '2026-12-07', 180,
   'RF-TAL-13 y decisión 4 de la fundadora del 7-dic-2026 (arquitectura/propuestas/talento.md)');

-- Las tres claves nuevas no valen cero: un celular que nunca se ve, una cola
-- que se llena con la primera cancelación o una ventana vacía.
alter table empleo.politica add constraint politica_celular_y_cancelaciones_desde_uno
  check (clave not in ('talento.horas_celular_despues', 'talento.cancelaciones_para_revisar', 'talento.dias_de_cancelaciones')
         or valor >= 1);
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar o talento.dias_de_cancelaciones.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista o de la ventana de cancelaciones), cuántos años, cuántos mensajes por día, cuántas horas después de la entrevista se ve el celular o cuántas cancelaciones llevan a la cola del equipo.';

-- ---------------------------------------------------------------------------
-- reemplaza: empleo.publicar_aviso (20261208100000_empleo_avisos.sql).
-- Misma firma; el negocio queda aprobado solo por un caso de primer aviso
-- aprobado, no por uno de cancelaciones (revisión de base de R4).
-- ---------------------------------------------------------------------------
create or replace function empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_ruc text;
  v_persona_natural boolean;
  v_pais text;
  v_zona text;
  v_fecha date;
  v_cuantas integer;
  v_tope integer;
  v_faltan text;
  v_bajo text;
  v_minimo nucleo.parametro_legal;
  v_mes date;
  v_numero integer;
begin
  perform empleo.revisar_contexto();
  -- Un candado por negocio ordena publicar, anotar el RUC y contar las del mes.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if empleo.operacion_hecha(p_op_id, 'publicar_aviso', p_aviso_id) then
    return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
  end if;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  if v_aviso.situacion = 'en_revision' then
    raise exception 'El aviso ya espera la revisión del equipo' using errcode = 'CV045';
  end if;

  -- RF-TAL-04: solo con el RUC activo y habido, según su última consulta.
  select v.situacion, v.persona_natural into v_ruc, v_persona_natural from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  if v_ruc is distinct from 'activo_y_habido' then
    raise exception 'El RUC del negocio no está activo y habido' using errcode = 'CV046',
      detail = coalesce(v_ruc, 'sin_consulta');
  end if;

  select e.pais_codigo, l.zona_horaria into strict v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  v_fecha := (pg_catalog.now() at time zone v_zona)::date;

  -- Pausado por el RUC y todavía vigente: vuelve a mostrarse sin gastar otra publicación.
  -- No se pudo cambiar mientras estuvo pausado (guardar_aviso), así que lo
  -- público es lo publicado; vuelve con la insignia y el nombre de la última consulta.
  if v_aviso.situacion = 'pausado' and v_aviso.vence_en > pg_catalog.now() then
    update empleo.aviso set situacion = 'publicado' where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_publicado p set situacion = 'visible', ruc_activo_y_habido = true,
        nombre_publico = case when v_persona_natural then null
                              else (select t.nombre from nucleo.tenant t where t.id = v_tenant) end
      where p.id = p_aviso_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
    return 'publicado';
  end if;

  -- RF-TAL-03: las opciones, enteras, dentro del tope del plan y nunca bajo el mínimo.
  select count(*) into v_cuantas from empleo.aviso_opcion o
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';
  v_tope := configuracion.derecho_del_negocio('talento.opciones_por_aviso');
  if v_cuantas = 0 or v_cuantas > v_tope then
    raise exception 'El aviso tiene % opciones y su plan permite de 1 a %', v_cuantas, v_tope
      using errcode = 'CV048', detail = v_tope::text;
  end if;
  select pg_catalog.string_agg(o.orden::text || ':' || f.campo, ',' order by o.orden, f.campo) into v_faltan
    from empleo.aviso_opcion o
    cross join lateral (values ('sueldo', o.sueldo is null), ('unidad', o.unidad_codigo is null),
                               ('horasPorSemana', o.horas_por_semana is null), ('personas', o.personas is null)) f(campo, falta)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo' and f.falta;
  if v_faltan is not null then
    raise exception 'A una opción le falta un dato' using errcode = 'CV047', detail = v_faltan;
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', v_fecha);
  -- sueldo × denominador ≥ mínimo × numerador: exacto, sin dividir ni redondear.
  select pg_catalog.string_agg(o.orden::text, ',' order by o.orden) into v_bajo
    from empleo.aviso_opcion o
    cross join lateral (select (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.' || o.unidad_codigo, v_fecha)).valor) f(fraccion)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
      and (o.moneda_codigo <> v_minimo.moneda_codigo
           or o.sueldo::numeric * pg_catalog.split_part(f.fraccion, '/', 2)::numeric
              < v_minimo.valor::numeric * pg_catalog.split_part(f.fraccion, '/', 1)::numeric);
  if v_bajo is not null then
    raise exception 'El sueldo de una opción queda bajo el mínimo vigente' using errcode = 'CV049', detail = v_bajo;
  end if;

  -- RF-TAL-05: una publicación del mes, contada con el negocio trabado desde el principio.
  v_mes := pg_catalog.date_trunc('month', v_fecha)::date;
  if (select count(*) from empleo.publicacion_usada p where p.tenant_id = v_tenant and p.mes = v_mes)
     >= configuracion.derecho_del_negocio('talento.publicaciones_al_mes') then
    raise exception 'El negocio ya usó las publicaciones de su plan en el mes' using errcode = 'CV050';
  end if;
  insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, mes)
    values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id,
            case when v_aviso.publicado_en is null then 'publicacion' else 'renovacion' end, v_mes);

  select coalesce(max(x.numero), 0) + 1 into v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;
  insert into empleo.aviso_version (tenant_id, id, aviso_id, numero, contenido)
    select v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_numero,
      pg_catalog.jsonb_build_object('puesto', v_aviso.puesto, 'tareas', v_aviso.tareas,
        'oficio', v_aviso.oficio_codigo, 'pideExperiencia', v_aviso.pide_experiencia,
        'opciones', pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', o.id, 'orden', o.orden,
          'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'personas', o.personas) order by o.orden))
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';

  -- RF-TAL-06: mientras el equipo no apruebe un primer aviso del negocio, va a
  -- su cola. Solo cuenta un caso de primer aviso: uno de cancelaciones aprobado no aprueba al negocio.
  if exists (select 1 from control.revision_del_equipo r
             where r.negocio_id = v_tenant and r.motivo_de_entrada = 'primer_aviso' and r.situacion = 'aprobada'
               and r.estado = 'activo') then
    perform empleo.exponer_aviso(p_aviso_id);
  else
    update empleo.aviso set situacion = 'en_revision', motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      values (nucleo.uuid_nuevo(), v_tenant, p_aviso_id, 'primer_aviso');
  end if;

  perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
  return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
end
$$;
comment on function empleo.publicar_aviso(uuid, uuid) is 'Publica o renueva un aviso del negocio abierto, en una sola transacción: revisa el permiso en su local, el RUC activo y habido, cada opción entera y sobre el mínimo vigente a la fecha del local, y una publicación del mes con el negocio trabado. Anexa la publicación usada y la versión. Mientras el equipo no apruebe un primer aviso del negocio, el aviso espera en su cola. El mismo op_id no publica dos veces. Devuelve la situación del aviso.';
