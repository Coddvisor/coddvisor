-- El módulo empleo, tercera parte (ola 5, rebanada R4): la entrevista, el
-- celular y la dirección que libera, y la conversación. Solo agrega. Lo
-- explica arquitectura/modulos/empleo.md; lo que pide, RF-TAL-11, 13 y 14.
-- Errores propios nuevos:
--   CV074  la postulación no está en Me interesa: no se propone entrevista ni se escribe
--   CV075  la postulación ya tiene una entrevista vigente (propuesta o aceptada)
--   CV076  la entrevista cambió desde que se leyó, o ya no está en la situación que pide el paso
--   CV077  el día y la hora de la entrevista ya pasaron o quedan más allá del plazo de la política
--   CV078  ese lado ya escribió los mensajes del día en esa conversación (el detalle dice el tope)
--   CV079  la postulación no tiene una entrevista aceptada: el celular no se entrega
-- Usa también CV042, CV043, CV044, CV051, CV055, CV058, CV064 y CV070.
-- El orden de los candados: el de la persona (empleo.persona|<cuenta>, solo
-- en las puertas de la persona y al olvidarla), después la postulación con
-- «for update» y al final la entrevista. El negocio nunca toma el de la persona.
-- Las puertas del negocio abren la puerta firmada mientras corren
-- (20261209090000_clase_persona.sql), filtran por su negocio en cada consulta
-- y la cierran antes de devolver.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Lo de la persona (clase persona)
-- ---------------------------------------------------------------------------
create table empleo.entrevista (
  id uuid not null,
  postulacion_id uuid not null,
  cuenta_id uuid,
  inicia_en timestamptz not null,
  situacion text not null default 'propuesta'
    constraint entrevista_situacion_valida check (situacion in ('propuesta', 'aceptada', 'cancelada', 'olvidada')),
  cancelada_por text constraint entrevista_cancelada_por_valida check (cancelada_por in ('persona', 'negocio')),
  propuesta_en timestamptz not null,
  aceptada_en timestamptz,
  cancelada_en timestamptz,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint entrevista_pkey primary key (id),
  constraint entrevista_postulacion_fkey foreign key (postulacion_id) references empleo.postulacion (id) on delete restrict,
  constraint entrevista_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint entrevista_cancelada check (situacion <> 'cancelada' or (cancelada_por is not null and cancelada_en is not null)),
  constraint entrevista_vigente_sin_cancelar check (situacion not in ('propuesta', 'aceptada')
    or (cancelada_por is null and cancelada_en is null)),
  constraint entrevista_aceptada check (situacion <> 'aceptada' or aceptada_en is not null),
  constraint entrevista_olvido check ((situacion = 'olvidada') = (olvidado_en is not null)
    and (olvidado_en is null or cuenta_id is null)),
  constraint entrevista_cuenta_presente check (olvidado_en is not null or cuenta_id is not null)
);
comment on table empleo.entrevista is 'Las entrevistas de una postulación (RF-TAL-14): el negocio la propone desde Me interesa, en el local del aviso, y la persona la acepta o la cancela. Una sola vigente (propuesta o aceptada) por postulación: entrevista_una_vigente. Aceptada, libera el celular al negocio y la dirección a la persona (RF-TAL-11). La escriben solo las puertas de empleo. Qué integrante la propuso o la canceló no va aquí, donde la persona lee: queda en empleo.operacion del negocio (creado_por y resultado_id).';
comment on column empleo.entrevista.id is 'UUIDv7.';
comment on column empleo.entrevista.postulacion_id is 'La postulación.';
comment on column empleo.entrevista.cuenta_id is 'La cuenta de quien postuló (no la de quien la propuso): así la persona la ve. Vacía al olvidarla.';
comment on column empleo.entrevista.inicia_en is 'El día y la hora de la entrevista, en el huso del local del aviso.';
comment on column empleo.entrevista.situacion is 'propuesta, aceptada, cancelada u olvidada. Su ciclo de vida, aparte de estado.';
comment on column empleo.entrevista.cancelada_por is 'Quién la canceló: persona o negocio. Vacío mientras está vigente.';
comment on column empleo.entrevista.propuesta_en is 'Cuándo la propuso el negocio.';
comment on column empleo.entrevista.aceptada_en is 'Cuándo la aceptó la persona.';
comment on column empleo.entrevista.cancelada_en is 'Cuándo se canceló.';
comment on column empleo.entrevista.olvidado_en is 'Cuándo se olvidó a la persona.';
comment on column empleo.entrevista.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.entrevista.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.entrevista.version is 'Sube en cada cambio. La pone la base: aceptar y cancelar piden la que se vio.';

create table empleo.mensaje (
  id uuid not null,
  postulacion_id uuid not null,
  cuenta_id uuid,
  quien text not null constraint mensaje_quien_valido check (quien in ('persona', 'negocio')),
  texto text constraint mensaje_texto_largo
    check (texto is null or (pg_catalog.btrim(texto) <> '' and pg_catalog.char_length(texto) <= 1000)),
  escrito_en timestamptz not null,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint mensaje_pkey primary key (id),
  constraint mensaje_postulacion_fkey foreign key (postulacion_id) references empleo.postulacion (id) on delete restrict,
  constraint mensaje_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint mensaje_texto_presente check (texto is not null or olvidado_en is not null),
  constraint mensaje_olvido check (olvidado_en is null or (texto is null and cuenta_id is null)),
  constraint mensaje_cuenta_presente check (olvidado_en is not null or cuenta_id is not null)
);
comment on table empleo.mensaje is 'La conversación de una postulación entre la persona y el negocio, desde Me interesa (RF-TAL-13). Sin búsqueda: ningún índice ni puerta mira el texto. No es un libro: se vacía al olvidar a la persona, también lo que escribió el negocio. Qué integrante escribió no va aquí, donde la persona lee: queda en empleo.operacion del negocio (creado_por y resultado_id).';
comment on column empleo.mensaje.id is 'UUIDv7.';
comment on column empleo.mensaje.postulacion_id is 'La postulación de la conversación.';
comment on column empleo.mensaje.cuenta_id is 'La cuenta de quien postuló, en todo mensaje (también en los del negocio): así la persona ve su conversación. Vacía al olvidarla.';
comment on column empleo.mensaje.quien is 'Quién lo escribió: persona o negocio.';
comment on column empleo.mensaje.texto is '[personal] Lo que se escribió, de 1 a 1000 caracteres. Vacío al olvidar a la persona.';
comment on column empleo.mensaje.escrito_en is 'Cuándo se escribió. Ordena la conversación y cuenta el tope del día.';
comment on column empleo.mensaje.olvidado_en is 'Cuándo se olvidó a la persona. Desde entonces el texto queda vacío.';
comment on column empleo.mensaje.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.mensaje.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.mensaje.version is 'Sube en cada cambio. La pone la base.';
alter table empleo.mensaje alter column texto set statistics 0;

select nucleo.preparar_tabla('empleo.entrevista', 'persona');
select nucleo.preparar_tabla('empleo.mensaje', 'persona');

-- Una sola entrevista vigente por postulación: la base lo impide aunque una
-- puerta se equivoque (RF-TAL-14).
create unique index entrevista_una_vigente on empleo.entrevista (postulacion_id)
  where situacion in ('propuesta', 'aceptada');
create index entrevista_cuenta on empleo.entrevista (cuenta_id, situacion);
create index entrevista_de_la_postulacion on empleo.entrevista (postulacion_id, propuesta_en desc);
-- La conversación se lee por postulación, en orden y por cursor. Ningún otro
-- índice: ni sobre el texto (sin búsqueda) ni por cuenta (se llega por la
-- postulación, y una cuenta no se borra).
create index mensaje_de_la_postulacion on empleo.mensaje (postulacion_id, escrito_en, id);

comment on column empleo.operacion.tipo is 'Qué operación fue: guardar_aviso, publicar_aviso, cerrar_aviso, leer_postulaciones, responder, proponer_entrevista, cancelar_entrevista, contacto o escribir_mensaje.';
comment on column empleo.operacion_de_persona.tipo is 'Qué operación fue: guardar_perfil, postular, retirar_postulacion, aceptar_entrevista, cancelar_entrevista o escribir_mensaje.';

-- ---------------------------------------------------------------------------
-- Lo que comparten las puertas de R4
-- ---------------------------------------------------------------------------
create function empleo.trabar_postulacion_del_negocio(p_tenant uuid, p_postulacion uuid) returns empleo.postulacion
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_postulacion empleo.postulacion;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = p_tenant)
    for update;
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  return v_postulacion;
end
$$;
comment on function empleo.trabar_postulacion_del_negocio(uuid, uuid) is 'Traba con «for update» una postulación a un aviso del negocio que sigue a la vista (ni retirada ni olvidada), o CV064. Se llama con la puerta firmada abierta; la usan solo las puertas de R4 del negocio.';

create function empleo.local_de_la_postulacion(p_tenant uuid, p_aviso uuid,
    out establecimiento_id uuid, out zona_horaria text, out situacion_del_aviso text, out pais_codigo text)
  language sql stable
  set search_path = ''
  as $$
    select a.establecimiento_id, l.zona_horaria, a.situacion, p.pais_codigo
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join empleo.aviso_publicado p on p.id = a.id
    where a.tenant_id = p_tenant and a.id = p_aviso
  $$;
comment on function empleo.local_de_la_postulacion(uuid, uuid) is 'El local del aviso de una postulación, su huso horario, la situación del aviso del negocio y el país del aviso público. Se llama con el negocio abierto.';

create function empleo.entrevista_vigente(p_postulacion uuid) returns empleo.entrevista
  language sql stable
  set search_path = ''
  as $$
    select e.* from empleo.entrevista e
    where e.postulacion_id = p_postulacion and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'
  $$;
comment on function empleo.entrevista_vigente(uuid) is 'La entrevista vigente (propuesta o aceptada) de una postulación, o vacía. Hay una sola: entrevista_una_vigente.';

create function empleo.ultima_entrevista(p_postulacion uuid) returns empleo.entrevista
  language sql stable
  set search_path = ''
  as $$
    select e.* from empleo.entrevista e
    where e.postulacion_id = p_postulacion and e.estado = 'activo'
    order by e.propuesta_en desc, e.id desc
    limit 1
  $$;
comment on function empleo.ultima_entrevista(uuid) is 'La última entrevista de una postulación, vigente o cancelada, o vacía: la que muestran las listas.';

create function empleo.texto_de_mensaje(p_texto text) returns text
  language plpgsql immutable
  set search_path = ''
  as $$
declare
  v_texto text := pg_catalog.btrim(p_texto);
begin
  if v_texto is null or v_texto = '' or pg_catalog.char_length(v_texto) > 1000 then
    raise exception 'Un mensaje lleva de 1 a 1000 caracteres' using errcode = '22023';
  end if;
  return v_texto;
end
$$;
comment on function empleo.texto_de_mensaje(text) is 'El texto de un mensaje sin espacios a los lados, o 22023 si queda vacío o pasa de 1000 caracteres.';

-- El inicio del día de hoy en un huso: desde ahí cuenta el tope de mensajes.
create function empleo.inicio_de_hoy(p_zona text) returns timestamptz
  language sql stable
  set search_path = ''
  as $$ select pg_catalog.date_trunc('day', pg_catalog.now() at time zone p_zona) at time zone p_zona $$;
comment on function empleo.inicio_de_hoy(text) is 'El primer instante del día de hoy en el huso del local: desde ahí cuenta el tope de mensajes del día.';

create function empleo.revisar_tope_de_mensajes(p_postulacion uuid, p_quien text, p_pais_codigo text, p_zona text)
  returns void
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_tope integer := empleo.politica_de_hoy(p_pais_codigo, 'talento.mensajes_por_dia');
begin
  if (select count(*) from empleo.mensaje m
      where m.postulacion_id = p_postulacion and m.quien = p_quien and m.estado = 'activo'
        and m.escrito_en >= empleo.inicio_de_hoy(p_zona)) >= v_tope then
    raise exception 'Ese lado ya escribió los mensajes del día' using errcode = 'CV078', detail = v_tope::text;
  end if;
end
$$;
comment on function empleo.revisar_tope_de_mensajes(uuid, text, text, text) is 'Frena (CV078, con el tope en el detalle) cuando ese lado (persona o negocio) ya escribió en la conversación los mensajes de hoy, en el día del local, que permite la política talento.mensajes_por_dia. Se llama con la postulación trabada.';

-- El local de un aviso, para la persona: abre el negocio del aviso solo
-- dentro de la llamada, como empleo.zona_del_aviso, y deja el contexto como
-- estaba. La dirección, solo si se pide (con la entrevista aceptada).
create function empleo.lugar_del_aviso(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_tenant_previo uuid,
    p_con_direccion boolean, out nombre text, out direccion text, out zona_horaria text)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  select l.nombre, case when p_con_direccion then l.direccion end, l.zona_horaria into nombre, direccion, zona_horaria
    from empleo.aviso a join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    where a.tenant_id = p_negocio and a.id = p_aviso;
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  if zona_horaria is null then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
end
$$;
comment on function empleo.lugar_del_aviso(uuid, uuid, uuid, uuid, boolean) is 'El nombre del local de un aviso, su huso y, solo si se pide, su dirección exacta, leídos abriendo su negocio solo dentro de la llamada. La llama solo empleo.mi_entrevista, que pide la dirección solo con la entrevista aceptada (RF-TAL-11); la aplicación no la ejecuta.';

-- ---------------------------------------------------------------------------
-- El negocio: proponer y cancelar la entrevista, el celular y el seguimiento
-- (RF-TAL-11 y RF-TAL-14)
-- ---------------------------------------------------------------------------
create function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time) returns uuid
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
  if p_fecha is null or p_hora is null then
    raise exception 'La entrevista pide un día y una hora' using errcode = '22004';
  end if;
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'fecha', p_fecha, 'hora', p_hora));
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
  -- Con la postulación trabada, nadie más cambia sus entrevistas a la vez.
  if (empleo.entrevista_vigente(p_postulacion)).id is not null then
    raise exception 'La postulación ya tiene una entrevista vigente' using errcode = 'CV075';
  end if;
  -- El día y la hora son los del local del aviso, donde se hace la entrevista.
  v_dias := empleo.politica_de_hoy(v_local.pais_codigo, 'talento.dias_maximos_para_entrevista');
  v_inicia := (p_fecha + p_hora) at time zone v_local.zona_horaria;
  if v_inicia <= pg_catalog.now() or v_inicia > pg_catalog.now() + pg_catalog.make_interval(days => v_dias) then
    raise exception 'El día y la hora quedan fuera del plazo' using errcode = 'CV077', detail = v_dias::text;
  end if;

  v_id := nucleo.uuid_nuevo();
  insert into empleo.entrevista (id, postulacion_id, cuenta_id, inicia_en, situacion, propuesta_en)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, v_inicia, 'propuesta', pg_catalog.now());
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_propuesta', 'negocio',
            pg_catalog.clock_timestamp(), v_id);
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'proponer_entrevista', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.proponer_entrevista(uuid, uuid, date, time) is 'El negocio abierto propone una entrevista en el local del aviso, el día y la hora dados en su huso. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064) de un aviso publicado (pausado o cerrado: CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075), y un momento que no haya pasado ni quede más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota el paso en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Devuelve su id.';
grant execute on function empleo.proponer_entrevista(uuid, uuid, date, time) to coddvisor_app;

create function empleo.cancelar_entrevista_del_negocio(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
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
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;
comment on function empleo.cancelar_entrevista_del_negocio(uuid, uuid, integer) is 'El negocio abierto cancela una entrevista vigente de una postulación a un aviso suyo (CV064), con el permiso de revisar en el local (CV044) y la versión que vio (CV076 si cambió o ya no está vigente). Desde entonces el celular deja de entregarse. Anota el paso en la línea de tiempo. El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';
grant execute on function empleo.cancelar_entrevista_del_negocio(uuid, uuid, integer) to coddvisor_app;

create function empleo.contacto_de_postulacion(p_op_id uuid, p_postulacion uuid) returns text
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
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida no se anota otra vez, pero se vuelve a mirar la entrevista: el
  -- celular nunca se guarda en la operación y nunca sale sin la entrevista aceptada.
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'contacto', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.contacto_de_postulacion');
  -- Trabada, como al leer: olvidar a la persona espera o ya terminó.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Fuera de Me interesa (si el catálogo llegara a dejar salir), tampoco.
  if v_postulacion.situacion <> 'me_interesa'
     or (empleo.entrevista_vigente(p_postulacion)).situacion is distinct from 'aceptada' then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  perform empleo.anotar_vista_sin_cupo(v_tenant, p_postulacion, v_local.zona_horaria, 'contacto');
  if not v_repetida then
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'contacto', p_postulacion, v_huella, '{}'::jsonb);
  end if;
  perform nucleo.cerrar_puerta();
  return v_postulacion.celular_enviado;
end
$$;
comment on function empleo.contacto_de_postulacion(uuid, uuid) is 'El celular que envió la persona, para el negocio abierto, solo con una entrevista aceptada y vigente (CV079 si no; cancelada, deja de entregarse). Pide el permiso de revisar en el local (CV044) y una postulación a un aviso suyo a la vista (CV064). Anota la lectura (puerta contacto) una vez por día, sin gastar lecturas. El mismo op_id repetido no anota otra operación; con otra postulación, CV051. Es la única puerta que entrega el celular (RF-TAL-11).';
grant execute on function empleo.contacto_de_postulacion(uuid, uuid) to coddvisor_app;

create function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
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
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'version', v_postulacion.version,
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id, 'situacion', e.situacion, 'iniciaEn', e.inicia_en,
                       'zonaHoraria', v_local.zona_horaria, 'version', e.version, 'propuestaEn', e.propuesta_en,
                       'aceptadaEn', e.aceptada_en)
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
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (CV064), su entrevista vigente y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta) y sin gastar lecturas.';
grant execute on function empleo.seguimiento_de_postulacion(uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- La persona: aceptar, cancelar y ver su entrevista (RF-TAL-11 y RF-TAL-14)
-- ---------------------------------------------------------------------------
create function empleo.trabar_mi_entrevista(p_cuenta uuid, p_entrevista uuid) returns empleo.entrevista
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_postulacion_id uuid;
  v_entrevista empleo.entrevista;
begin
  select e.postulacion_id into v_postulacion_id from empleo.entrevista e
    where e.id = p_entrevista and e.cuenta_id = p_cuenta and e.estado = 'activo';
  if not found then
    raise exception 'La entrevista no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- Primero la postulación, después la entrevista: el orden de toda puerta.
  perform 1 from empleo.postulacion p where p.id = v_postulacion_id and p.cuenta_id = p_cuenta for update;
  select e.* into strict v_entrevista from empleo.entrevista e
    where e.id = p_entrevista and e.cuenta_id = p_cuenta for update;
  return v_entrevista;
end
$$;
comment on function empleo.trabar_mi_entrevista(uuid, uuid) is 'Traba la postulación y después la entrevista de la persona, o CV043 si la entrevista no es suya. Se llama con el candado de la persona tomado.';

create function empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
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
  if v_entrevista.situacion <> 'propuesta' or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077';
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
comment on function empleo.aceptar_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) que sigue propuesta en la versión que vio (CV076) y no pasó (CV077). Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';
grant execute on function empleo.aceptar_entrevista(uuid, uuid, integer) to coddvisor_app;

create function empleo.cancelar_mi_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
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
comment on function empleo.cancelar_mi_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero cancela una entrevista suya (CV043 si no lo es), propuesta o aceptada, en la versión que vio (CV076). El negocio lo ve en la línea de tiempo y deja de recibir su celular. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';
grant execute on function empleo.cancelar_mi_entrevista(uuid, uuid, integer) to coddvisor_app;

create function empleo.mi_entrevista(p_postulacion uuid) returns jsonb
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
  -- La dirección exacta, leída al momento y solo con la entrevista aceptada.
  select * into strict v_lugar from empleo.lugar_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant,
    v_entrevista.situacion = 'aceptada');
  return pg_catalog.jsonb_build_object(
    'id', v_entrevista.id, 'situacion', v_entrevista.situacion, 'version', v_entrevista.version,
    'iniciaEn', v_entrevista.inicia_en, 'zonaHoraria', v_lugar.zona_horaria,
    'distrito', (select a.distrito from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion,
    'canceladaPor', v_entrevista.cancelada_por, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en);
end
$$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación y versión, el día y la hora con el huso del local, el distrito y el nombre del local, y la dirección exacta solo si está aceptada, leída al momento (RF-TAL-11). Nunca quién del negocio la propuso.';
grant execute on function empleo.mi_entrevista(uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- La conversación (RF-TAL-13): sin búsqueda, solo por postulación y cursor.
-- ---------------------------------------------------------------------------
create function empleo.escribir_mensaje_del_negocio(p_op_id uuid, p_postulacion uuid, p_texto text) returns uuid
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
comment on function empleo.escribir_mensaje_del_negocio(uuid, uuid, text) is 'El negocio abierto escribe en la conversación de una postulación a un aviso suyo a la vista (CV064), con el permiso de revisar en el local (CV044), solo en Me interesa (CV074), de 1 a 1000 caracteres (22023) y hasta el tope del día de talento.mensajes_por_dia (CV078). El mismo op_id repetido devuelve el mismo mensaje; con otros datos, CV051. Devuelve su id.';
grant execute on function empleo.escribir_mensaje_del_negocio(uuid, uuid, text) to coddvisor_app;

create function empleo.escribir_mi_mensaje(p_op_id uuid, p_postulacion uuid, p_texto text) returns uuid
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
comment on function empleo.escribir_mi_mensaje(uuid, uuid, text) is 'La persona abierta por el portero escribe en la conversación de una postulación suya (CV043 si no lo es), solo en Me interesa (CV074; retirada tampoco), de 1 a 1000 caracteres (22023) y hasta el tope del día del local de talento.mensajes_por_dia (CV078). Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve el mismo mensaje; con otros datos, CV051. Devuelve su id.';
grant execute on function empleo.escribir_mi_mensaje(uuid, uuid, text) to coddvisor_app;

create function empleo.mensajes_del_negocio(p_postulacion uuid, p_despues_de uuid, p_limite integer)
  returns table (id uuid, quien text, texto text, escrito_en timestamptz)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.mensajes_del_negocio');
  -- Trabada, como al leer: la vista que se anota no queda apuntando a una persona ya olvidada.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  perform empleo.anotar_vista_sin_cupo(v_tenant, p_postulacion, v_local.zona_horaria, 'conversacion');
  if p_despues_de is not null then
    select m.escrito_en into v_desde from empleo.mensaje m where m.id = p_despues_de and m.postulacion_id = p_postulacion;
  end if;
  return query
    select m.id, m.quien, m.texto, m.escrito_en
    from empleo.mensaje m
    where m.postulacion_id = p_postulacion and m.estado = 'activo'
      and (v_desde is null or (m.escrito_en, m.id) > (v_desde, p_despues_de))
    order by m.escrito_en, m.id
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.mensajes_del_negocio(uuid, uuid, integer) is 'La conversación de una postulación a un aviso del negocio abierto que sigue a la vista (CV064), con el permiso de revisar en el local (CV044): hasta 50 mensajes por vez, en orden, después del cursor (el id del último que vio). Sin búsqueda ni filtro por texto, y nunca qué integrante escribió. Anota la lectura (puerta conversacion) una vez por día, sin gastar lecturas.';
grant execute on function empleo.mensajes_del_negocio(uuid, uuid, integer) to coddvisor_app;

create function empleo.mis_mensajes(p_postulacion uuid, p_despues_de uuid, p_limite integer)
  returns table (id uuid, quien text, texto text, escrito_en timestamptz)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_situacion text;
  v_desde timestamptz;
begin
  select p.situacion into v_situacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- Retirada, la conversación se cierra para los dos.
  if v_situacion in ('retirada', 'olvidada') then
    return;
  end if;
  if p_despues_de is not null then
    select m.escrito_en into v_desde from empleo.mensaje m
      where m.id = p_despues_de and m.postulacion_id = p_postulacion and m.cuenta_id = v_cuenta;
  end if;
  return query
    select m.id, m.quien, m.texto, m.escrito_en
    from empleo.mensaje m
    where m.postulacion_id = p_postulacion and m.cuenta_id = v_cuenta and m.estado = 'activo'
      and (v_desde is null or (m.escrito_en, m.id) > (v_desde, p_despues_de))
    order by m.escrito_en, m.id
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
end
$$;
comment on function empleo.mis_mensajes(uuid, uuid, integer) is 'La conversación de una postulación de la persona abierta por el portero (CV043 si no es suya): hasta 50 mensajes por vez, en orden, después del cursor. Sin búsqueda ni filtro por texto, y nunca qué integrante del negocio escribió. Retirada, ya no se lee.';
grant execute on function empleo.mis_mensajes(uuid, uuid, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Lo que cambia de R3
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.retirar_postulacion (20261209100000_empleo_postulaciones.sql).
-- Misma firma; además cancela la entrevista vigente, por la persona, y lo
-- anota en la línea de tiempo antes del paso a retirada.
create or replace function empleo.retirar_postulacion(p_op_id uuid, p_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_postulacion empleo.postulacion;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('id', p_id));
  v_hecha jsonb;
  v_entrevista uuid;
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
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  update empleo.entrevista set situacion = 'cancelada', cancelada_por = 'persona', cancelada_en = pg_catalog.now()
    where postulacion_id = p_id and cuenta_id = v_cuenta and situacion in ('propuesta', 'aceptada')
    returning id into v_entrevista;
  if v_entrevista is not null then
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_cancelada', 'persona', pg_catalog.clock_timestamp(),
              v_entrevista);
  end if;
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
comment on function empleo.retirar_postulacion(uuid, uuid) is 'La persona abierta por el portero retira una postulación suya (otra no existe para ella: CV043), si el catálogo lo permite (CV065). Cancela su entrevista vigente, por la persona, vacía la copia y el celular, y anota los pasos. El negocio deja de verla y la conversación se cierra. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051.';

-- reemplaza: empleo.olvidar_persona (20261209100000_empleo_postulaciones.sql).
-- Misma firma; además vacía sus mensajes (también los que le escribió el
-- negocio) y deja sus entrevistas olvidadas, sin su cuenta (RF-TAL-13 y 16).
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
comment on function empleo.olvidar_persona(uuid) is 'Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus entrevistas (olvidadas, sin su cuenta), sus conversaciones enteras (también lo que escribió el negocio, y la huella de su texto que el negocio guardó para repetirlo), sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Sella como el sistema: su cuenta no queda en actualizado_por de nada. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad y el alta de su correo. Devuelve si la cuenta quedó olvidada (y su sesión cerrada). Pide su op_id; se puede repetir.';

-- reemplaza: empleo.mi_postulacion (20261209100000_empleo_postulaciones.sql).
-- Misma firma y mismo tipo (jsonb); además dice la situación y el momento de
-- su última entrevista. Nunca el celular ni la dirección.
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
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = p.id and x.cuenta_id = v_cuenta and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u
                       where u.cuenta_id = v_cuenta) e on true
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$$;
comment on function empleo.mi_postulacion(uuid) is 'Una postulación de la persona abierta por el portero, con su copia, su motivo, si se puede retirar (del catálogo empleo.transicion), la situación y el momento de su última entrevista, y su línea de tiempo. La de otra persona no existe para ella (CV043). Nunca el número de la cuenta.';

-- El tipo que devuelve la lista del aviso cambia (dos columnas más): una
-- función tiene una sola firma (BD-14), así que se elimina y se crea otra vez.
-- contraer: empleo.postulaciones_del_aviso se elimina y se crea en la misma
-- transacción con las mismas entradas y dos columnas más al final.
drop function empleo.postulaciones_del_aviso(uuid, uuid, integer);
create function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer)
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
           p.respondida_en, p.version, e.situacion, e.inicia_en
    from empleo.postulacion p
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where p.aviso_publicado_id = p_aviso and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local: hasta 50 por vez desde el cursor, con la situación y el momento de su última entrevista, sin datos personales (ni el celular ni la dirección) y sin gastar lecturas. No muestra las retiradas ni las olvidadas.';
grant execute on function empleo.postulaciones_del_aviso(uuid, uuid, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Lo de fábrica: el plazo de la entrevista y el tope de mensajes, de la
-- política de Talento para todo país.
-- ---------------------------------------------------------------------------
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.dias_maximos_para_entrevista', '2026-01-01', 30, 'RF-TAL-14 y plan de R4 de Talento (7-dic-2026)'),
  (nucleo.uuid_nuevo(), null, 'talento.mensajes_por_dia', '2026-01-01', 50, 'RF-TAL-13 y plan de R4 de Talento (7-dic-2026), decisión 7');

-- ---------------------------------------------------------------------------
-- Lo que cambia en tablas que ya existen, al final: sus candados se toman lo
-- más tarde posible y duran solo hasta el commit. Las tablas de R3 todavía no
-- llegaron a una base con datos; cuando lleguen, un cambio así sobre ellas va
-- con «not valid» y su «validate» aparte, y el índice con «concurrently».
-- ---------------------------------------------------------------------------
-- La línea de tiempo nombra la entrevista de cada paso de entrevista.
-- ---------------------------------------------------------------------------
alter table empleo.postulacion_evento
  add column entrevista_id uuid,
  add constraint postulacion_evento_entrevista_fkey foreign key (entrevista_id) references empleo.entrevista (id) on delete restrict,
  add constraint postulacion_evento_hacia_valido check (hacia in ('enviada', 'me_interesa', 'para_la_proxima', 'esta_vez_no',
    'retirada', 'olvidada', 'entrevista_propuesta', 'entrevista_aceptada', 'entrevista_cancelada')),
  add constraint postulacion_evento_entrevista_presente check ((hacia like 'entrevista\_%') = (entrevista_id is not null));
comment on column empleo.postulacion_evento.entrevista_id is 'La entrevista, si el paso es de una entrevista (propuesta, aceptada o cancelada).';
comment on column empleo.postulacion_evento.hacia is 'La situación a la que llegó la postulación, o el paso de su entrevista: entrevista_propuesta, entrevista_aceptada o entrevista_cancelada.';
create index postulacion_evento_entrevista on empleo.postulacion_evento (entrevista_id) where entrevista_id is not null;

-- ---------------------------------------------------------------------------
-- Las vistas del negocio anotan también el celular y la conversación.
-- ---------------------------------------------------------------------------
-- contraer: la regla de las puertas se cambia por una más ancha, con contacto
-- y conversacion; toda fila que ya existe la cumple y nada deja de valer.
alter table control.postulacion_vista drop constraint postulacion_vista_puerta_valida;
alter table control.postulacion_vista add constraint postulacion_vista_puerta_valida
  check (puerta in ('leer_postulaciones', 'contacto', 'conversacion'));
-- El celular y la conversación no gastan lecturas: se anotan una vez por día.
alter table control.postulacion_vista add constraint postulacion_vista_sin_cupo_fuera_de_leer
  check (puerta = 'leer_postulaciones' or not gasta_cupo);
comment on column control.postulacion_vista.puerta is 'Por qué puerta leyó: leer_postulaciones (la copia), contacto (el celular, con la entrevista aceptada) o conversacion (los mensajes). Solo leer_postulaciones gasta lecturas.';
-- Leer el celular o la conversación queda una vez por día, por negocio y por
-- postulación. Releer con leer_postulaciones sigue anotando cada vez (R3).
create unique index postulacion_vista_una_por_dia on control.postulacion_vista (negocio_id, postulacion_id, fecha_local, puerta)
  where puerta in ('contacto', 'conversacion');

create function empleo.anotar_vista_sin_cupo(p_tenant uuid, p_postulacion uuid, p_zona text, p_puerta text) returns void
  language sql volatile
  set search_path = ''
  as $$
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, gasta_cupo, puerta)
      select nucleo.uuid_nuevo(), p_tenant, p_postulacion, m.id, pg_catalog.now(),
             (pg_catalog.now() at time zone p_zona)::date, false, p_puerta
      from identidad.membresia m
      where m.tenant_id = p_tenant and m.cuenta_id = nucleo.cuenta_actual() and m.situacion = 'activa' and m.estado = 'activo'
    on conflict (negocio_id, postulacion_id, fecha_local, puerta) where puerta in ('contacto', 'conversacion') do nothing
  $$;
comment on function empleo.anotar_vista_sin_cupo(uuid, uuid, text, text) is 'Anota que el negocio leyó el celular (contacto) o la conversación de una postulación, una vez por día del local y sin gastar lecturas, con la membresía de quien lee. La usan solo las puertas de R4 del negocio.';


-- La política: las dos claves nuevas no valen cero (una entrevista sin plazo
-- o una conversación cerrada sin decirlo).
alter table empleo.politica add constraint politica_entrevista_y_mensajes_desde_uno
  check (clave not in ('talento.dias_maximos_para_entrevista', 'talento.mensajes_por_dia') or valor >= 1);
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista o talento.mensajes_por_dia.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, o de plazo para la entrevista), cuántos años o cuántos mensajes por día.';
