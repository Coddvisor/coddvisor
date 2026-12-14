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
--     el distrito y la división, firmada con el secreto de la base, y si la
--     dirección cambia la marca deja de valer. Quién la marcó se vacía pasados
--     los años de talento.anios_con_nombre_en_lo_anotado, como lo anotado por el
--     equipo (R13): lo hace la fase 6 del trabajo anonimizar_vencidos.
--   * empleo.verificar_direccion_del_local: el equipo, con su segundo paso,
--     verifica o revoca. Verificar pide la huella de la dirección que el equipo
--     vio en el caso (CV173 si ya no es la de hoy). Nunca la de una persona
--     natural. Repetir lo mismo no anexa.
--   * El seguimiento dice si la entrevista que se propondría es la primera y si
--     puede ser en el local (sin la dirección); el caso del primer aviso de una
--     persona jurídica trae la dirección de su local y su marca.
--   * La regla se vuelve a mirar al aceptar y al mostrar: una primera
--     entrevista en el local cuyo local de hoy ya no la permite (la dirección
--     cambió, el aviso pasó a otro local, la marca se revocó) no se acepta
--     (CV171) y la persona no recibe la dirección (direccionPorRevisar).
-- Errores propios (el bloque CV170 a CV179 es de la primera entrevista):
--   CV170  la primera entrevista no es en el local: el negocio no es persona jurídica con su RUC activo y habido
--   CV171  la primera entrevista no es en el local: la dirección del local no está verificada
--   CV172  la dirección de una persona natural (o de un RUC sin una consulta válida) no se verifica
--   CV173  la dirección del local cambió desde que el equipo la vio: no se verifica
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
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint direccion_verificada_pkey primary key (id),
  constraint direccion_verificada_local_fkey foreign key (negocio_id, establecimiento_id)
    references nucleo.establecimiento (tenant_id, id) on delete restrict,
  constraint direccion_verificada_verificada_por_fkey foreign key (verificada_por)
    references control.cuenta (id) on delete restrict
);
comment on table control.direccion_verificada is 'Cada marca del equipo de Coddvisor sobre la dirección de un local (RF-TAL-14, decisión del 12-dic-2026): sin una vigente, la primera entrevista no es en el local. Solo se anexa y manda la última. Nunca de una persona natural. Lo único que cambia es quién la marcó, que se vacía pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25).';
comment on column control.direccion_verificada.id is 'UUIDv7.';
comment on column control.direccion_verificada.negocio_id is 'El negocio del local. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.direccion_verificada.establecimiento_id is 'El local cuya dirección se verificó o se revocó.';
comment on column control.direccion_verificada.huella_de_la_direccion is '[personal] La huella de la dirección, el distrito y la división territorial del local al marcar, sin mayúsculas ni espacios de más, firmada con el secreto de la base (empleo.huella_de_la_direccion): sin el secreto, una lista de direcciones no la confirma. Sale de un dato personal (la dirección puede ser la de una casa), por eso es [personal] y sin resúmenes (BD-17). Si la dirección cambia, la huella ya no coincide y la marca deja de valer.';
comment on column control.direccion_verificada.verificada is 'Verdadero si el equipo la verificó; falso si la revocó.';
comment on column control.direccion_verificada.fuente is 'Quién la revisó: equipo (el equipo de Coddvisor). Otra fuente llega con su lista.';
comment on column control.direccion_verificada.verificada_por is 'La cuenta del equipo que marcó. Vacía pasados los años de talento.anios_con_nombre_en_lo_anotado: la marca sigue, sin quién (R13, RF-TAL-25).';
comment on column control.direccion_verificada.verificada_en is 'Cuándo se marcó (la hora del reloj): manda la más reciente.';
comment on column control.direccion_verificada.creado_en is 'Cuándo se anexó la fila. Lo pone la base.';
comment on column control.direccion_verificada.creado_por is 'Siempre vacío: quién marcó está en verificada_por, que se vacía pasados los años de la política. Lo pone la base.';
comment on column control.direccion_verificada.actualizado_en is 'Cuándo cambió por última vez (cuando se vació quién la marcó). Lo pone la base.';
comment on column control.direccion_verificada.actualizado_por is 'Siempre vacío: lo único que cambia es quién la marcó, y lo vacía el sistema. Lo pone la base.';
comment on column control.direccion_verificada.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('control.direccion_verificada', 'control');
select nucleo.prohibir_borrado('control.direccion_verificada');
alter table control.direccion_verificada alter column huella_de_la_direccion set statistics 0;

-- Como lo anotado por el equipo (20261217100000_lo_anotado_del_equipo.sql): la
-- marca nace con quién, y lo único que cambia es vaciar quién pasado el plazo.
create function empleo.direccion_solo_vacia_quien() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if tg_op = 'INSERT' then
    if new.verificada_por is null then
      raise exception 'La marca de la dirección dice quién la puso' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.verificada_por is null and old.verificada_por is not null
     and (new.id, new.negocio_id, new.establecimiento_id, new.huella_de_la_direccion, new.verificada, new.fuente,
          new.verificada_en, new.estado)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.huella_de_la_direccion, old.verificada,
          old.fuente, old.verificada_en, old.estado)
     and old.verificada_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  raise exception 'La marca de la dirección solo se anexa: lo único que cambia es quién la puso, que se vacía pasados los años de la política' using errcode = 'CV002';
end
$$;
comment on function empleo.direccion_solo_vacia_quien() is 'La marca de la dirección nace con quién, y frena todo cambio de control.direccion_verificada que no sea vaciar quién la puso pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25).';
create trigger solo_vacia_quien before insert or update on control.direccion_verificada
  for each row execute function empleo.direccion_solo_vacia_quien();
alter table control.direccion_verificada enable always trigger solo_vacia_quien;
-- Los cinco sellos (BD-09), sin repetir quién, como lo anotado por el equipo.
create trigger sello before insert or update on control.direccion_verificada
  for each row execute function empleo.sellar_lo_anotado();
alter table control.direccion_verificada enable always trigger sello;
create index direccion_verificada_ultima
  on control.direccion_verificada (negocio_id, establecimiento_id, verificada_en desc);
create index direccion_verificada_verificada_por on control.direccion_verificada (verificada_por);
-- Lo que la fase 6 del trabajo busca, de lo más viejo a lo más nuevo: solo lo que todavía dice quién.
create index direccion_verificada_con_quien on control.direccion_verificada (verificada_en)
  where verificada_por is not null;

grant insert, select on control.direccion_verificada to coddvisor_puertas_empleo;
grant update (verificada_por) on control.direccion_verificada to coddvisor_puertas_empleo;

-- reemplaza: el comentario de empleo.entrevista.modalidad (20261210110000_decisiones_de_la_entrevista.sql).
-- «Con su dirección revisada» nunca fue cierto: ahora lo revisa el equipo y lo exige la base.
comment on column empleo.entrevista.modalidad is 'Dónde es: en_local (el local del aviso) o por_llamada (una llamada o videollamada al celular de la persona, a la hora acordada). La primera de una postulación es en el local solo si el negocio es persona jurídica y el equipo verificó la dirección del local (control.direccion_verificada). Nadie escribe enlaces ni direcciones.';

-- ---------------------------------------------------------------------------
-- Lo que usan las puertas
-- ---------------------------------------------------------------------------
create function empleo.huella_de_la_direccion(p_direccion text, p_distrito text, p_division text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select nucleo.firma_del_contexto('empleo.direccion|' || pg_catalog.jsonb_build_object(
      'direccion', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_direccion, ''), '\s+', ' ', 'g'))),
      'distrito', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_distrito, ''), '\s+', ' ', 'g'))),
      'division', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_division, ''), '\s+', ' ', 'g'))))::text)
  $$;
comment on function empleo.huella_de_la_direccion(text, text, text) is 'La huella de la dirección de un local: la dirección, el distrito y la división territorial sin mayúsculas ni espacios de más, firmada con el secreto de la base como identidad.huella: sin el secreto, una lista de direcciones no la confirma. La misma dirección escrita con otras mayúsculas da la misma huella. Si el secreto cambia, toda marca deja de valer y se verifica de nuevo (cerrado por defecto).';
-- La firma con el secreto, como la usan las puertas de identidad.
grant execute on function nucleo.firma_del_contexto(text) to coddvisor_puertas_empleo;

create function empleo.es_persona_juridica(p_negocio uuid) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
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
  set search_path = pg_catalog, pg_temp
  as $$
    select not exists (
      select 1 from empleo.entrevista e
      where e.postulacion_id = p_postulacion and e.estado = 'activo'
        and empleo.situacion_a_la_vista(e.situacion, e.inicia_en) = 'realizada')
  $$;
comment on function empleo.es_primera_entrevista(uuid) is 'Si la entrevista que se propondría en una postulación es la primera: todavía no hubo una realizada (una aceptada cuya hora ya pasó cuenta como realizada). Una cancelada no cuenta. Se llama con el negocio abierto.';

create function empleo.motivo_sin_en_local(p_tenant uuid, p_local uuid) returns text
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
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
  set search_path = pg_catalog, pg_temp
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
  set search_path = pg_catalog, pg_temp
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
-- Misma firma; la primera entrevista en el local pide persona jurídica (CV170) y la dirección verificada (CV171).
create or replace function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time, p_modalidad text)
  returns uuid
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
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
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064) de un aviso publicado (pausado o cerrado: CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta), de una persona que no bloqueó al negocio (CV080). La primera entrevista (todavía no hubo una realizada) es en el local solo si el negocio es persona jurídica según la última consulta de su RUC (CV170) y el equipo verificó la dirección de ese local tal como está hoy (CV171). El momento no puede haber pasado ni quedar más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Devuelve su id.';

-- ---------------------------------------------------------------------------
-- El seguimiento
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.seguimiento_de_postulacion (20261212090000_integrantes.sql).
-- Misma firma; suma primeraEntrevista y enLocal (permitido y su motivo), sin la
-- dirección, y en la entrevista vigente, direccionPorRevisar.
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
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
-- Misma firma; una primera entrevista en el local cuyo local de hoy ya no la permite no se acepta (CV171).
create or replace function empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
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
$$;
comment on function empleo.aceptar_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) de un aviso que sigue publicado (pausado o cerrado: CV043), que sigue propuesta en la versión que vio (CV076) y no pasó (CV077, con ya_paso en el detalle). Una primera entrevista en el local se acepta solo si el local de hoy del aviso todavía la permite (empleo.motivo_sin_en_local: persona jurídica y dirección verificada tal como está hoy); si no, CV171. Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- reemplaza: empleo.mi_entrevista (20261210120000_correcciones_de_la_revision_r4.sql).
-- Misma firma; una primera entrevista en el local cuyo local de hoy ya no la
-- permite no entrega la dirección y lo dice (direccionPorRevisar).
create or replace function empleo.mi_entrevista(p_postulacion uuid) returns jsonb
  language plpgsql volatile
  security definer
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
  set search_path = pg_catalog, pg_temp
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
  set search_path = pg_catalog, pg_temp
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
    raise exception 'La dirección de una persona natural no se verifica' using errcode = 'CV172';
  end if;
  -- Se verifica la dirección que el equipo vio en el caso: si cambió desde
  -- entonces, no. Revocar no la pide: quitar la marca siempre es lo seguro.
  if p_verificada and p_huella is distinct from v_huella then
    raise exception 'La dirección del local cambió desde que se vio' using errcode = 'CV173';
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
comment on function empleo.verificar_direccion_del_local(uuid, uuid, boolean, text) is 'El equipo de Coddvisor, con su segundo paso y el rol que revisa en Talento (CV052), verifica (verdadero) o revoca (falso) la dirección de un local activo de un negocio (CV042 si el local no es de ese negocio o no está activo), tal como está hoy: anexa una marca con la huella de la dirección, quién y cuándo. Verificar pide la huella que el equipo vio en el caso (leer_caso); si la dirección cambió desde entonces, CV173. Una marca que una consulta del RUC posterior dejó sin valor no cuenta como repetida. Nunca la de una persona natural ni la de un RUC sin una consulta que diga activo_y_habido de persona jurídica (CV172). Repetir lo mismo no anexa y devuelve cuándo quedó; revocar sin marca, tampoco (null). Revocar no cancela entrevistas ya propuestas. Devuelve cuándo quedó marcada.';

select nucleo.preparar_puerta('empleo.verificar_direccion_del_local(uuid, uuid, boolean, text)');
grant execute on function empleo.verificar_direccion_del_local(uuid, uuid, boolean, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Quién marcó la dirección se vacía con lo anotado por el equipo
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.trabajo_anonimizar_vencidos (20261217100000_lo_anotado_del_equipo.sql) suma a la fase 6 vaciar quién marcó la dirección de un local pasados los años de la política, contado en «equipo»; lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog, pg_temp
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_fila record;
  v_cuenta uuid;
  v_postulaciones integer := 0;
  v_vistas integer := 0;
  v_perfiles integer := 0;
  v_reportes integer := 0;
  v_invitaciones integer := 0;
  v_equipo integer := 0;
  v_casos_del_equipo integer;
  v_marcas_del_equipo integer;
  v_leidas integer := 0;
  v_cursor uuid;
  v_hasta timestamptz;
  v_sin_uso_desde timestamptz;
  v_leidas_reportes integer;
  v_cuentas uuid[];
  v_espera text;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  -- Sella como el sistema; la puerta de la clase persona deja ver y vaciar lo de cualquiera.
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');

  -- 1. Las postulaciones de avisos que terminaron (vencieron, o se cerraron
  -- antes) hace más que el plazo de su país vigente hoy.
  -- El plazo más corto de hoy da el rango que sirve con los índices
  -- (aviso_publicado_vence y aviso_publicado_cerrado); después rige el de cada país.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_para_anonimizar_postulacion'));
  for v_fila in
    select p.id, p.cuenta_id from empleo.aviso_publicado a
      join empleo.postulacion p on p.aviso_publicado_id = a.id and p.situacion <> 'olvidada'
      where (a.vence_en < v_hasta or (a.situacion = 'cerrado' and a.actualizado_en < v_hasta))
        and least(a.vence_en, case when a.situacion = 'cerrado' then a.actualizado_en end)
            < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      order by p.id
      limit p_lote
  loop
    -- Primero el candado de la persona, sin esperar; después la fila, sin
    -- esperar. Si la persona hace algo ahora (postular, retirar, olvidarse),
    -- queda para la próxima vuelta y su fila no queda trabada por esta.
    if v_fila.cuenta_id is not null and not pg_catalog.pg_try_advisory_xact_lock(
         pg_catalog.hashtextextended('empleo.persona|' || v_fila.cuenta_id::text, 0)) then
      continue;
    end if;
    perform 1 from empleo.postulacion p where p.id = v_fila.id and p.situacion <> 'olvidada'
      for update skip locked;
    continue when not found;
    perform empleo.vaciar_postulacion(v_fila.id);
    v_postulaciones := v_postulaciones + 1;
  end loop;

  -- 2. Las vistas más viejas que el plazo pierden su postulación: la lectura sigue contada.
  update control.postulacion_vista v set postulacion_id = null
    where v.id in (
      select x.id from control.postulacion_vista x
        join empleo.postulacion p on p.id = x.postulacion_id
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where x.postulacion_id is not null
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_vistas'))
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_vistas'))
        order by x.leido_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_vistas = row_count;

  -- 3. El perfil sin uso: olvido completo, por el camino de olvidar_persona
  -- (D8), salvo si es integrante activo de un negocio o del equipo de
  -- Coddvisor (RF-TAL-20). Una persona no es de un país: rige el plazo de
  -- todo país. Recorre los perfiles (no todas las cuentas) en orden de
  -- cuenta, desde el cursor. No anota control.olvido: si una copia vieja
  -- vuelve, la próxima vuelta lo vence otra vez. Con p_perfiles en falso
  -- (la corrida ya recorrió todos), no la hace.
  if p_perfiles then
    v_sin_uso_desde := v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_perfil_sin_uso'));
    v_cuentas := array(select f.cuenta_id from empleo.perfil_postulante f
                         where f.cuenta_id is not null and (p_cursor is null or f.cuenta_id > p_cursor)
                         order by f.cuenta_id
                         limit p_lote);
    v_leidas := coalesce(pg_catalog.cardinality(v_cuentas), 0);
    v_cursor := v_cuentas[v_leidas];
    -- Olvidar a una persona no espera a nadie: si otra operación tiene una
    -- fila suya (una lectura, una sesión, un reporte en revisión), la espera
    -- se corta enseguida y la persona queda para la próxima vuelta. Sin esto,
    -- cada persona así esperaba el lock_timeout del proceso (5 s). Solo en
    -- esta fase; al terminarla vuelve el de antes.
    v_espera := pg_catalog.current_setting('lock_timeout');
    perform pg_catalog.set_config('lock_timeout', '50ms', true);
    for v_cuenta in select u from identidad.ultima_entrada_antes_de(v_sin_uso_desde, v_cuentas) u loop
      continue when not pg_catalog.pg_try_advisory_xact_lock(
        pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
      -- Con su candado (el que toma también la membresía que nace): si se
      -- volvió integrante de un negocio o entró mientras corría la vuelta, ya
      -- no se olvida.
      continue when identidad.es_integrante(v_cuenta);
      continue when not exists (select 1 from identidad.ultima_entrada_antes_de(v_sin_uso_desde, array[v_cuenta]));
      -- Una cuenta del equipo de Coddvisor con su rol vigente no se olvida (CV072): se salta.
      continue when exists (select 1 from control.equipo_coddvisor e
                            where e.cuenta_id = v_cuenta and e.estado = 'activo'
                              and (e.vigente_hasta is null or v_ahora < e.vigente_hasta));
      begin
        -- Sus postulaciones, sin esperar a nadie: si otra operación tiene una
        -- (retirar un aviso, una lectura), la persona queda para la próxima vuelta.
        perform 1 from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update nowait;
        perform empleo.olvidar_persona_de(v_cuenta, false);
        v_perfiles := v_perfiles + 1;
      exception when lock_not_available or deadlock_detected then
        -- El punto de guardado se deshizo: nada de esta persona cambió.
        null;
      end;
      -- Olvidar cierra la puerta al terminar: se vuelve a abrir para la siguiente.
      perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');
    end loop;
    perform pg_catalog.set_config('lock_timeout', v_espera, true);
  end if;

  -- 4. La cuenta de quien reportó, pasado el plazo desde que su caso se resolvió.
  update control.reporte_de_aviso r set cuenta_id = null
    where r.id in (
      select x.id from control.reporte_de_aviso x
        join control.revision_del_equipo c on c.id = x.revision_id
        join empleo.aviso_publicado a on a.id = x.aviso_publicado_id
        where x.cuenta_id is not null and c.situacion <> 'pendiente' and c.resuelto_en is not null
          and c.resuelto_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_reportes'))
        order by x.id
        limit p_lote
        for update of x skip locked);
  get diagnostics v_reportes = row_count;
  -- Lo que solo se contó con una cuenta: pasado el día, ya no cuenta para su tope.
  update control.reporte_contado_de_cuenta k set cuenta_id = null
    where k.id in (
      select x.id from control.reporte_contado_de_cuenta x
        where x.cuenta_id is not null and x.reportado_en < v_ahora - interval '1 day'
        order by x.reportado_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_leidas_reportes = row_count;
  v_reportes := v_reportes + v_leidas_reportes;

  -- 5. Las invitaciones que vencieron sin aceptarse: identidad vacía su correo
  -- y el de su alta permitida, sin esperar a nadie (RF-TAL-20). Empleo no
  -- escribe las tablas de identidad: llama su puerta.
  v_invitaciones := identidad.vaciar_invitaciones_vencidas(p_lote);

  -- 6. Lo anotado por el equipo de Coddvisor y quién resolvió cada caso:
  -- pasados los años de la política, la fila sigue y deja de decir quién
  -- (R13, RF-TAL-25). El caso vuelve a sellarse como el sistema, así que su
  -- «actualizado_por» tampoco dice quién.
  v_hasta := v_ahora - pg_catalog.make_interval(years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado'));
  update control.lectura_del_equipo l set cuenta_id = null
    where l.id in (
      select x.id from control.lectura_del_equipo x
        where x.cuenta_id is not null and x.creado_en < v_hasta
        order by x.creado_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_equipo = row_count;
  update control.revision_del_equipo c set resuelto_por = null
    where c.id in (
      select x.id from control.revision_del_equipo x
        where x.resuelto_por is not null and x.resuelto_en < v_hasta
        order by x.resuelto_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_casos_del_equipo = row_count;
  v_equipo := v_equipo + v_casos_del_equipo;
  -- Y quién marcó la dirección de un local (R15): la marca sigue, sin quién.
  update control.direccion_verificada d set verificada_por = null
    where d.id in (
      select x.id from control.direccion_verificada x
        where x.verificada_por is not null and x.verificada_en < v_hasta
        order by x.verificada_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_marcas_del_equipo = row_count;
  v_equipo := v_equipo + v_marcas_del_equipo;

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    'equipo', v_equipo,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$function$
;
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes y la de lo que solo se contó hace más de un día; y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas); y vacía quién leyó o decidió en lo anotado por el equipo, quién resolvió cada caso y quién marcó la dirección de un local (control.direccion_verificada) pasados los años de talento.anios_con_nombre_en_lo_anotado (R13). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. De los libros, solo vacía la cuenta de lo anotado por el equipo, de las marcas de la dirección y de los reportes, que es lo único que cambia en ellos. Devuelve cuántas filas vació por fase (invitaciones, las de la quinta; equipo, las de la sexta) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';

