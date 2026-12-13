-- La primera entrevista por llamada (RF-TAL-14 y RF-TAL-25; decisión de la
-- fundadora del 12-dic-2026; ronda arquitectura/talento/rondas/r15-primera-entrevista).
-- Solo agrega. Lo que cambia:
--   * La primera entrevista de una postulación es por llamada o videollamada.
--     En el local solo si el negocio es persona jurídica (la última consulta de
--     su RUC en control.verificacion_negocio dice activo_y_habido y
--     persona_natural = false; cerrado por defecto: todo lo demás cuenta como
--     persona natural) y el equipo de Coddvisor verificó la dirección de ese
--     local activo tal como está hoy, después de la última consulta que no lo
--     dijo persona jurídica.
--     Desde la segunda (ya hubo una realizada), sin cambios. Una cancelada no cuenta.
--   * control.direccion_verificada: cada marca del equipo sobre la dirección de
--     un local. Solo se anexa y manda la última; guarda la huella de la dirección,
--     el distrito y la división, y si la dirección cambia la marca deja de valer.
--   * empleo.verificar_direccion_del_local: el equipo, con su segundo paso,
--     verifica o revoca. Verificar pide la huella de la dirección que el equipo
--     vio en el caso (CV145 si ya no es la de hoy). Nunca la de una persona
--     natural. Repetir lo mismo no anexa.
--   * El seguimiento dice si la entrevista que se propondría es la primera y si
--     puede ser en el local (sin la dirección); el caso del primer aviso de una
--     persona jurídica trae la dirección de su local y su marca.
--   * La regla se vuelve a mirar al aceptar y al mostrar: una primera
--     entrevista en el local cuyo local de hoy ya no la permite (la dirección
--     cambió, el aviso pasó a otro local, la marca se revocó) no se acepta
--     (CV143) y la persona no recibe la dirección (direccionPorRevisar).
-- Errores propios nuevos:
--   CV142  la primera entrevista no es en el local: el negocio no es persona jurídica con su RUC activo y habido
--   CV143  la primera entrevista no es en el local: la dirección del local no está verificada
--   CV144  la dirección de una persona natural (o de un RUC sin una consulta válida) no se verifica
--   CV145  la dirección del local cambió desde que el equipo la vio: no se verifica
-- Usa también CV042, CV052 y 22004.
-- Candados: verificar toma empleo.direccion|<negocio>|<local>; proponer, los mismos de antes.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La marca del equipo sobre la dirección de un local
-- ---------------------------------------------------------------------------
create table control.direccion_verificada (
  id uuid not null,
  negocio_id uuid not null,
  establecimiento_id uuid not null,
  huella_de_la_direccion text not null
    constraint direccion_verificada_huella_valida check (huella_de_la_direccion ~ '^[0-9a-f]{64}$'),
  verificada boolean not null,
  fuente text not null constraint direccion_verificada_fuente_valida check (fuente in ('equipo')),
  verificada_por uuid,
  verificada_en timestamptz not null,
  constraint direccion_verificada_pkey primary key (id),
  constraint direccion_verificada_local_fkey foreign key (negocio_id, establecimiento_id)
    references nucleo.establecimiento (tenant_id, id) on delete restrict,
  constraint direccion_verificada_verificada_por_fkey foreign key (verificada_por)
    references control.cuenta (id) on delete restrict
);
comment on table control.direccion_verificada is 'Cada marca del equipo de Coddvisor sobre la dirección de un local (RF-TAL-14, decisión del 12-dic-2026): sin una vigente, la primera entrevista no es en el local. Solo se anexa y manda la última. Nunca de una persona natural.';
comment on column control.direccion_verificada.id is 'UUIDv7.';
comment on column control.direccion_verificada.negocio_id is 'El negocio del local. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.direccion_verificada.establecimiento_id is 'El local cuya dirección se verificó o se revocó.';
comment on column control.direccion_verificada.huella_de_la_direccion is 'SHA-256 de la dirección, el distrito y la división territorial del local, sin mayúsculas ni espacios de más, al marcar. Si la dirección cambia, la huella ya no coincide y la marca deja de valer. No guarda la dirección.';
comment on column control.direccion_verificada.verificada is 'Verdadero si el equipo la verificó; falso si la revocó.';
comment on column control.direccion_verificada.fuente is 'Quién la revisó: equipo (el equipo de Coddvisor). Otra fuente llega con su lista.';
comment on column control.direccion_verificada.verificada_por is 'La cuenta del equipo que marcó.';
comment on column control.direccion_verificada.verificada_en is 'Cuándo se marcó (la hora del reloj): manda la más reciente.';
select nucleo.preparar_tabla('control.direccion_verificada', 'control');
select nucleo.prohibir_borrado('control.direccion_verificada');
create trigger inmutable before update on control.direccion_verificada
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.direccion_verificada enable always trigger inmutable;
create index direccion_verificada_ultima
  on control.direccion_verificada (negocio_id, establecimiento_id, verificada_en desc);
create index direccion_verificada_verificada_por on control.direccion_verificada (verificada_por);

grant insert, select on control.direccion_verificada to coddvisor_puertas_empleo;

-- reemplaza: el comentario de empleo.entrevista.modalidad (20261210110000_decisiones_de_la_entrevista.sql).
-- «Con su dirección revisada» nunca fue cierto: ahora lo revisa el equipo y lo exige la base.
comment on column empleo.entrevista.modalidad is 'Dónde es: en_local (el local del aviso) o por_llamada (una llamada o videollamada al celular de la persona, a la hora acordada). La primera de una postulación es en el local solo si el negocio es persona jurídica y el equipo verificó la dirección del local (control.direccion_verificada). Nadie escribe enlaces ni direcciones.';

-- ---------------------------------------------------------------------------
-- Lo que usan las puertas
-- ---------------------------------------------------------------------------
create function empleo.huella_de_la_direccion(p_direccion text, p_distrito text, p_division text) returns text
  language sql immutable
  set search_path = ''
  as $$
    select empleo.huella(pg_catalog.jsonb_build_object(
      'direccion', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_direccion, ''), '\s+', ' ', 'g'))),
      'distrito', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_distrito, ''), '\s+', ' ', 'g'))),
      'division', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_division, ''), '\s+', ' ', 'g')))))
  $$;
comment on function empleo.huella_de_la_direccion(text, text, text) is 'La huella de la dirección de un local: SHA-256 de la dirección, el distrito y la división territorial sin mayúsculas ni espacios de más. La misma dirección escrita con otras mayúsculas da la misma huella.';

create function empleo.es_persona_juridica(p_negocio uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select coalesce((
      select v.situacion = 'activo_y_habido' and v.persona_natural = false
      from control.verificacion_negocio v
      where v.negocio_id = p_negocio and v.estado = 'activo'
      order by v.consultado_en desc, v.id desc
      limit 1), false)
  $$;
comment on function empleo.es_persona_juridica(uuid) is 'Si el negocio cuenta como persona jurídica: la última consulta de su RUC dice activo_y_habido y no persona natural. Cerrado por defecto: sin consulta, con un RUC que no existe, no habido o de baja, o de persona natural, falso (mostrar menos es lo seguro).';

create function empleo.es_primera_entrevista(p_postulacion uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select not exists (
      select 1 from empleo.entrevista e
      where e.postulacion_id = p_postulacion and e.estado = 'activo'
        and empleo.situacion_a_la_vista(e.situacion, e.inicia_en) = 'realizada')
  $$;
comment on function empleo.es_primera_entrevista(uuid) is 'Si la entrevista que se propondría en una postulación es la primera: todavía no hubo una realizada (una aceptada cuya hora ya pasó cuenta como realizada). Una cancelada no cuenta. Se llama con el negocio abierto.';

create function empleo.motivo_sin_en_local(p_tenant uuid, p_local uuid) returns text
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_lugar record;
  v_marca record;
begin
  -- La última consulta del RUC manda. Cerrado por defecto: lo que no es una
  -- persona jurídica activa y habida cuenta como persona natural.
  if not empleo.es_persona_juridica(p_tenant) then
    return 'persona_natural';
  end if;
  -- Solo un local activo: uno desactivado o eliminado no recibe a nadie.
  select l.direccion, l.distrito, l.division_territorial into v_lugar from nucleo.establecimiento l
    where l.tenant_id = p_tenant and l.id = p_local and l.estado = 'activo';
  if not found then
    return 'direccion_sin_verificar';
  end if;
  select d.verificada, d.huella_de_la_direccion, d.verificada_en into v_marca from control.direccion_verificada d
    where d.negocio_id = p_tenant and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if not found or not v_marca.verificada
     or v_marca.huella_de_la_direccion is distinct from
        empleo.huella_de_la_direccion(v_lugar.direccion, v_lugar.distrito, v_lugar.division_territorial) then
    return 'direccion_sin_verificar';
  end if;
  -- Una marca de antes de que una consulta lo dijera persona natural (o sin
  -- situación válida) no vuelve a valer: se verifica de nuevo.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = p_tenant and v.estado = 'activo'
               and (v.persona_natural or v.situacion <> 'activo_y_habido')
               and v.consultado_en >= v_marca.verificada_en) then
    return 'direccion_sin_verificar';
  end if;
  return null;
end
$$;
comment on function empleo.motivo_sin_en_local(uuid, uuid) is 'Por qué la primera entrevista en ese local no puede ser en el local: persona_natural (empleo.es_persona_juridica es falso: la última consulta del RUC no dice activo_y_habido de persona jurídica, o no hay consulta) o direccion_sin_verificar (el local no está activo, o la última marca del equipo sobre ese local no está, se revocó, su huella ya no es la de la dirección de hoy o es anterior a una consulta que dijo persona natural o sin situación válida). Null si puede. Se llama con el negocio abierto.';

create function empleo.fue_propuesta_como_primera(p_postulacion uuid, p_entrevista uuid, p_propuesta_en timestamptz)
  returns boolean
  language sql stable
  set search_path = ''
  as $$
    select not exists (
      select 1 from empleo.entrevista o
      where o.postulacion_id = p_postulacion and o.id <> p_entrevista and o.estado = 'activo'
        and o.propuesta_en < p_propuesta_en
        and empleo.situacion_a_la_vista(o.situacion, o.inicia_en) = 'realizada')
  $$;
comment on function empleo.fue_propuesta_como_primera(uuid, uuid, timestamptz) is 'Si una entrevista se propuso como la primera de su postulación: antes de ella no hubo una realizada. Como proponer pide que no haya otra vigente, las de antes ya estaban realizadas o canceladas y no cambian: la respuesta es la misma que dio proponer.';

grant execute on function
  empleo.es_persona_juridica(uuid),
  empleo.huella_de_la_direccion(text, text, text),
  empleo.es_primera_entrevista(uuid),
  empleo.fue_propuesta_como_primera(uuid, uuid, timestamptz),
  empleo.motivo_sin_en_local(uuid, uuid)
  to coddvisor_puertas_empleo;

-- La persona no tiene el negocio abierto: el local de hoy del aviso se lee
-- abriendo su negocio solo dentro de la llamada, como empleo.lugar_del_aviso.
create function empleo.motivo_sin_en_local_del_aviso(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_tenant_previo uuid)
  returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_local uuid;
  v_motivo text;
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  select a.establecimiento_id into v_local from empleo.aviso a where a.tenant_id = p_negocio and a.id = p_aviso;
  v_motivo := case when v_local is null then 'direccion_sin_verificar'
                   else empleo.motivo_sin_en_local(p_negocio, v_local) end;
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  return v_motivo;
end
$$;
comment on function empleo.motivo_sin_en_local_del_aviso(uuid, uuid, uuid, uuid) is 'empleo.motivo_sin_en_local sobre el local de hoy de un aviso, leído abriendo su negocio solo dentro de la llamada y dejando el contexto como estaba. La llaman empleo.aceptar_entrevista y empleo.mi_entrevista, que tienen abierta a la persona; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('empleo.motivo_sin_en_local_del_aviso(uuid, uuid, uuid, uuid)');

-- ---------------------------------------------------------------------------
-- Proponer
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.proponer_entrevista (20261210120000_correcciones_de_la_revision_r4.sql).
-- Misma firma; la primera entrevista en el local pide persona jurídica (CV142) y la dirección verificada (CV143).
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
  -- La primera entrevista es por llamada; en el local, solo persona jurídica con
  -- la dirección de ese local verificada (decisión del 12-dic-2026).
  if p_modalidad = 'en_local' and empleo.es_primera_entrevista(p_postulacion) then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
    if v_motivo = 'persona_natural' then
      raise exception 'La primera entrevista es por llamada: el negocio no es persona jurídica' using errcode = 'CV142';
    elsif v_motivo is not null then
      raise exception 'La primera entrevista es por llamada: la dirección del local no está verificada' using errcode = 'CV143';
    end if;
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
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064) de un aviso publicado (pausado o cerrado: CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta), de una persona que no bloqueó al negocio (CV080). La primera entrevista (todavía no hubo una realizada) es en el local solo si el negocio es persona jurídica según la última consulta de su RUC (CV142) y el equipo verificó la dirección de ese local tal como está hoy (CV143). El momento no puede haber pasado ni quedar más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Devuelve su id.';

-- ---------------------------------------------------------------------------
-- El seguimiento
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.seguimiento_de_postulacion (20261212090000_integrantes.sql).
-- Misma firma; suma primeraEntrevista y enLocal (permitido y su motivo), sin la
-- dirección, y en la entrevista vigente, direccionPorRevisar.
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_primera boolean;
  v_motivo text;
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
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Si la que se propondría es la primera y, si lo es, por qué no puede ser en el local.
  v_primera := empleo.es_primera_entrevista(v_postulacion.id);
  if v_primera then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
  end if;
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación, ni la dirección del local. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'version', v_postulacion.version,
      'primeraEntrevista', v_primera,
      'enLocal', pg_catalog.jsonb_build_object('permitido', v_motivo is null, 'motivo', v_motivo),
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', v_local.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en,
                       'direccionPorRevisar', e.modalidad = 'en_local'
                         and empleo.fue_propuesta_como_primera(e.postulacion_id, e.id, e.propuesta_en)
                         and empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id) is not null)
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
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (CV064) que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local de hoy ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona), sin la dirección del local y sin gastar lecturas.';

-- ---------------------------------------------------------------------------
-- La persona: aceptar y ver su entrevista
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.aceptar_entrevista (20261210120000_correcciones_de_la_revision_r4.sql).
-- Misma firma; una primera entrevista en el local cuyo local de hoy ya no la permite no se acepta (CV143).
create or replace function empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
  -- La regla de la primera entrevista se mira otra vez sobre el local de hoy
  -- del aviso: si la dirección cambió, el aviso pasó a otro local o la marca
  -- se revocó desde que se propuso, no se acepta (decisión del 12-dic-2026).
  if v_entrevista.modalidad = 'en_local'
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    select d.negocio_id, p.aviso_publicado_id into strict v_negocio, v_aviso
      from empleo.postulacion p join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
      where p.id = v_entrevista.postulacion_id;
    if empleo.motivo_sin_en_local_del_aviso(v_negocio, v_aviso, v_cuenta, nucleo.tenant_actual()) is not null then
      raise exception 'La primera entrevista en el local ya no tiene la dirección verificada' using errcode = 'CV143';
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
$$;
comment on function empleo.aceptar_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) de un aviso que sigue publicado (pausado o cerrado: CV043), que sigue propuesta en la versión que vio (CV076) y no pasó (CV077, con ya_paso en el detalle). Una primera entrevista en el local se acepta solo si el local de hoy del aviso todavía la permite (empleo.motivo_sin_en_local: persona jurídica y dirección verificada tal como está hoy); si no, CV143. Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- reemplaza: empleo.mi_entrevista (20261210120000_correcciones_de_la_revision_r4.sql).
-- Misma firma; una primera entrevista en el local cuyo local de hoy ya no la
-- permite no entrega la dirección y lo dice (direccionPorRevisar).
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
  -- local de hoy del aviso: si ya no vale, la dirección no se entrega.
  if v_entrevista.modalidad = 'en_local' and v_entrevista.situacion in ('propuesta', 'aceptada', 'realizada')
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    v_por_revisar := empleo.motivo_sin_en_local_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta,
      v_tenant) is not null;
  end if;
  -- La dirección exacta, leída al momento, solo aceptada (o ya realizada), en
  -- el local y con la regla de la primera entrevista cumplida: por llamada no hace falta ir.
  select * into strict v_lugar from empleo.lugar_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant,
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
    'distrito', (select a.distrito from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion, 'direccionPorRevisar', v_por_revisar,
    'canceladaPor', v_entrevista.cancelada_por, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en,
    'horasCelularDespues', v_horas);
end
$$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre del local, la dirección exacta solo si está aceptada o realizada, es en el local y, si se propuso como la primera, el local de hoy del aviso todavía la permite (si no, direccionPorRevisar es verdadero y la dirección va vacía), leída al momento (RF-TAL-11), y cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Nunca quién del negocio la propuso.';

-- ---------------------------------------------------------------------------
-- El caso del equipo
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.leer_caso (20261213090000_minimo_con_dias_por_semana.sql). Misma
-- firma; el caso del primer aviso de una persona jurídica trae la dirección de su
-- local y su última marca, para verificarla. A una persona natural, nunca.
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
  v_reportes jsonb;
  v_direccion jsonb;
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
  -- Los reportes: cuántos por motivo y cuándo. Nunca quién ni de dónde.
  if v_caso.motivo_de_entrada = 'reporte' then
    v_reportes := empleo.reportes_del_caso(v_caso.id);
  end if;
  -- El primer aviso de una persona jurídica: la dirección de su local y si la
  -- última marca del equipo sigue valiendo, para verificarla (RF-TAL-14). A una
  -- persona natural, o sin una consulta válida del RUC, nunca.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_persona_juridica(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object(
        'negocio', v_caso.negocio_id, 'local', l.id, 'nombre', l.nombre, 'direccion', l.direccion,
        'huella', empleo.huella_de_la_direccion(l.direccion, l.distrito, l.division_territorial),
        'verificada', empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null,
        'verificadaEn', case when empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null then
          (select d.verificada_en from control.direccion_verificada d
            where d.negocio_id = v_caso.negocio_id and d.establecimiento_id = l.id and d.estado = 'activo'
            order by d.verificada_en desc, d.id desc limit 1) end)
      into v_direccion
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.pide_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones,
      'reportes', v_reportes,
      'direccionDelLocal', v_direccion)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$$;
comment on function empleo.leer_caso(uuid) is 'Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones; un caso de cancelaciones dice además cuántas fueron y cuándo, sin la persona ni la entrevista; uno de reporte, cuántos reportes hubo por motivo, el primero, el último y los de más, nunca quién reportó ni de dónde. El caso del primer aviso de una persona jurídica trae la dirección de su local, su huella (la que pide verificar_direccion_del_local) y si la última marca del equipo sigue valiendo (direccionDelLocal); a una persona natural, nunca. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';

-- ---------------------------------------------------------------------------
-- El equipo verifica o revoca la dirección de un local
-- ---------------------------------------------------------------------------
create function empleo.verificar_direccion_del_local(p_negocio uuid, p_local uuid, p_verificada boolean, p_huella text)
  returns timestamptz
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_lugar record;
  v_huella text;
  v_ultima record;
  v_en timestamptz;
begin
  if p_negocio is null or p_local is null or p_verificada is null or (p_verificada and p_huella is null) then
    raise exception 'Verificar pide el negocio, el local, si se verifica y la huella de la dirección vista' using errcode = '22004';
  end if;
  -- Una marca a la vez por local: dos a la vez no anexan lo mismo dos veces.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || p_negocio::text || '|' || p_local::text, 0));
  -- Con el candado tomado, el rol se mira otra vez.
  v_cuenta := empleo.revisar_equipo();
  -- El local, leído con el negocio firmado y sin cuenta, como resolver_revision.
  perform nucleo.firmar_contexto(p_negocio, null);
  select l.direccion, l.distrito, l.division_territorial into v_lugar from nucleo.establecimiento l
    where l.tenant_id = p_negocio and l.id = p_local and l.estado = 'activo';
  if not found then
    raise exception 'El local no existe para ese negocio' using errcode = 'CV042';
  end if;
  v_huella := empleo.huella_de_la_direccion(v_lugar.direccion, v_lugar.distrito, v_lugar.division_territorial);
  perform nucleo.firmar_contexto(null, v_cuenta);
  -- Nunca la dirección de una persona natural, ni la de un RUC sin una consulta
  -- válida (cerrado por defecto: empleo.es_persona_juridica).
  if not empleo.es_persona_juridica(p_negocio) then
    raise exception 'La dirección de una persona natural no se verifica' using errcode = 'CV144';
  end if;
  -- Se verifica la dirección que el equipo vio en el caso: si cambió desde
  -- entonces, no. Revocar no la pide: quitar la marca siempre es lo seguro.
  if p_verificada and p_huella is distinct from v_huella then
    raise exception 'La dirección del local cambió desde que se vio' using errcode = 'CV145';
  end if;
  -- Repetir lo mismo no anexa; revocar lo que nunca se verificó, tampoco. Una
  -- marca que una consulta posterior dejó sin valor (persona natural o sin
  -- situación válida) no es «lo mismo»: verificar de nuevo anexa otra.
  select d.verificada, d.huella_de_la_direccion, d.verificada_en into v_ultima from control.direccion_verificada d
    where d.negocio_id = p_negocio and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if found and v_ultima.verificada = p_verificada and v_ultima.huella_de_la_direccion = v_huella
     and not (p_verificada and exists (
       select 1 from control.verificacion_negocio v
       where v.negocio_id = p_negocio and v.estado = 'activo'
         and (v.persona_natural or v.situacion <> 'activo_y_habido')
         and v.consultado_en >= v_ultima.verificada_en)) then
    return v_ultima.verificada_en;
  end if;
  if not found and not p_verificada then
    return null;
  end if;
  v_en := pg_catalog.clock_timestamp();
  insert into control.direccion_verificada (id, negocio_id, establecimiento_id, huella_de_la_direccion, verificada,
                                            fuente, verificada_por, verificada_en)
    values (nucleo.uuid_nuevo(), p_negocio, p_local, v_huella, p_verificada, 'equipo', v_cuenta, v_en);
  return v_en;
end
$$;
comment on function empleo.verificar_direccion_del_local(uuid, uuid, boolean, text) is 'El equipo de Coddvisor, con su segundo paso y el rol que revisa en Talento (CV052), verifica (verdadero) o revoca (falso) la dirección de un local activo de un negocio (CV042 si el local no es de ese negocio o no está activo), tal como está hoy: anexa una marca con la huella de la dirección, quién y cuándo. Verificar pide la huella que el equipo vio en el caso (leer_caso); si la dirección cambió desde entonces, CV145. Una marca que una consulta del RUC posterior dejó sin valor no cuenta como repetida. Nunca la de una persona natural ni la de un RUC sin una consulta que diga activo_y_habido de persona jurídica (CV144). Repetir lo mismo no anexa y devuelve cuándo quedó; revocar sin marca, tampoco (null). Revocar no cancela entrevistas ya propuestas. Devuelve cuándo quedó marcada.';

select nucleo.preparar_puerta('empleo.verificar_direccion_del_local(uuid, uuid, boolean, text)');
grant execute on function empleo.verificar_direccion_del_local(uuid, uuid, boolean, text) to coddvisor_app;
