-- R8 de Talento, cerrar un aviso le responde a quien esperaba, solicitud 3,
-- T22 y T23 (RF-TAL-23, RF-TAL-11, RF-TAL-04). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, decisiones 6 y 13.
--
-- 1. Me interesa sigue con el aviso cerrado o vencido. Una sola regla,
--    empleo.el_proceso_sigue, decide si el negocio propone, si la persona acepta
--    y si sale el celular. Mira el RUC, el retiro del equipo y la revisión, no
--    la situación del aviso, que pierde su historia: cerrar uno pausado por el
--    RUC lo deja cerrado, y guardar uno retirado lo deja en borrador.
-- 2. El trabajo que revisa el RUC suma los negocios con alguien en Me interesa:
--    si no, el RUC de un aviso cerrado no se volvería a mirar.
-- 3. La entrevista recuerda su local. Si el aviso se corrige y pasa a otro, la
--    persona va al local que le dijeron. Las que ya existen toman el local que
--    su aviso tiene hoy.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Traba de una vez lo que toca, antes de rellenar nada: si algo está ocupado, se deshace y se reintenta.
-- La clave de la entrevista a su local pide este candado sobre los locales.
lock table nucleo.establecimiento in share row exclusive mode;
lock table empleo.postulacion, empleo.entrevista in access exclusive mode;

-- ---------------------------------------------------------------------------
-- 1. Una sola regla: ¿sigue el proceso?
-- ---------------------------------------------------------------------------
create function empleo.el_proceso_sigue(p_negocio uuid, p_aviso uuid) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select coalesce((select v.situacion = 'activo_y_habido' from control.verificacion_negocio v
                     where v.negocio_id = p_negocio and v.estado = 'activo'
                     order by v.consultado_en desc, v.id desc limit 1), false)
      -- Retirado y todavía sin volver: lo público sigue en la versión retirada o en una anterior.
      and not empleo.retirada_por_el_equipo(p_negocio, p_aviso,
        (select a.numero_de_version from empleo.aviso_publicado a where a.id = p_aviso))
      -- Esperando al equipo.
      and not exists (select 1 from control.revision_del_equipo r
                      where r.negocio_id = p_negocio and r.aviso_id = p_aviso
                        and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
                        and r.situacion = 'pendiente' and r.estado = 'activo')
  $$;
comment on function empleo.el_proceso_sigue(uuid, uuid) is 'Si el proceso de quien está en Me interesa sigue en un aviso (RF-TAL-23, RF-TAL-11): la última consulta del RUC del negocio dice activo_y_habido, el equipo no tiene el aviso retirado y no espera su revisión. No mira si el aviso está publicado, cerrado o vencido: cerrado o vencido, sigue. Sin una consulta del RUC, falso. Solo lee control y lo público, así que vale con el negocio o con la persona abiertos. La llaman empleo.proponer_entrevista, empleo.aceptar_entrevista y empleo.contacto_de_postulacion; toda puerta que entregue el celular la usa. empleo.mi_entrevista no: la persona conserva la dirección de la cita que ya aceptó. La aplicación no la ejecuta.';
revoke all on function empleo.el_proceso_sigue(uuid, uuid) from public;
grant execute on function empleo.el_proceso_sigue(uuid, uuid) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- 2. El local de la entrevista.
-- ---------------------------------------------------------------------------
alter table empleo.entrevista add column establecimiento_id uuid;
comment on column empleo.entrevista.establecimiento_id is 'El local de la entrevista: el que tenía el aviso cuando el negocio la propuso. No cambia aunque el aviso pase a otro local (RF-TAL-11). También en una por llamada: su huso es el de la hora acordada.';
comment on column empleo.entrevista.inicia_en is 'El día y la hora de la entrevista, en el huso de su local (establecimiento_id).';
comment on column empleo.entrevista.modalidad is 'Dónde es: en_local (en su establecimiento_id) o por_llamada (una llamada o videollamada al celular de la persona, a la hora acordada). La primera de una postulación es en el local solo si el negocio es persona jurídica y el equipo verificó la dirección de ese local (RF-TAL-14).';
-- Quien migra se salta la seguridad por fila y ve todas las filas. Pasa por el
-- disparador de sellos: la versión sube.
update empleo.entrevista e set establecimiento_id = a.establecimiento_id
  from empleo.postulacion p
  join empleo.aviso a on a.tenant_id = p.negocio_id and a.id = p.aviso_publicado_id
  where p.id = e.postulacion_id;
-- Una entrevista sin aviso no se rellena y frena aquí la migración entera.
alter table empleo.entrevista alter column establecimiento_id set not null;
alter table empleo.entrevista
  add constraint entrevista_establecimiento_fkey foreign key (negocio_id, establecimiento_id)
    references nucleo.establecimiento (tenant_id, id) on delete restrict;
create index entrevista_establecimiento on empleo.entrevista (negocio_id, establecimiento_id);
-- El local de una entrevista no cambia: ya se le dijo a la persona.
-- reemplaza: el disparador identidad de empleo.entrevista (20261216090000_puerta_del_negocio.sql) suma establecimiento_id. Va después del relleno, que sí lo escribe.
create or replace trigger identidad before update of id, cuenta_id, negocio_id, postulacion_id, establecimiento_id on empleo.entrevista
  for each row when (old.id is distinct from new.id
                     or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)
                     or old.negocio_id is distinct from new.negocio_id
                     or old.postulacion_id is distinct from new.postulacion_id
                     or old.establecimiento_id is distinct from new.establecimiento_id)
  execute function nucleo.rechazar_cambio_de_identidad();

create function empleo.lugar_de_la_entrevista(p_negocio uuid, p_local uuid, p_cuenta uuid, p_tenant_previo uuid,
                                              p_con_direccion boolean, out nombre text, out direccion text,
                                              out distrito text, out zona_horaria text) returns record
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  select l.nombre, case when p_con_direccion then l.direccion end, coalesce(l.distrito, l.division_territorial),
         l.zona_horaria
    into nombre, direccion, distrito, zona_horaria
    from nucleo.establecimiento l where l.tenant_id = p_negocio and l.id = p_local;
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  if zona_horaria is null then
    raise exception 'El local no existe' using errcode = 'CV043';
  end if;
end
$$;
comment on function empleo.lugar_de_la_entrevista(uuid, uuid, uuid, uuid, boolean) is 'El nombre del local de una entrevista, su distrito, su huso y, solo si se pide, su dirección exacta, leídos abriendo su negocio solo dentro de la llamada. La llama solo empleo.mi_entrevista, que pide la dirección solo con la entrevista aceptada (RF-TAL-11); la aplicación no la ejecuta.';
select nucleo.preparar_puerta('empleo.lugar_de_la_entrevista(uuid, uuid, uuid, uuid, boolean)');

create function empleo.motivo_sin_en_local_de_la_entrevista(p_negocio uuid, p_local uuid, p_cuenta uuid,
                                                            p_tenant_previo uuid) returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_motivo text;
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  v_motivo := empleo.motivo_sin_en_local(p_negocio, p_local);
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  return v_motivo;
end
$$;
comment on function empleo.motivo_sin_en_local_de_la_entrevista(uuid, uuid, uuid, uuid) is 'empleo.motivo_sin_en_local sobre el local de una entrevista, leído abriendo su negocio solo dentro de la llamada y dejando el contexto como estaba. La llaman empleo.aceptar_entrevista y empleo.mi_entrevista, que tienen abierta a la persona; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('empleo.motivo_sin_en_local_de_la_entrevista(uuid, uuid, uuid, uuid)');

-- ---------------------------------------------------------------------------
-- 3. Las puertas que usan la regla y el local.
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.proponer_entrevista (20261224090000_primera_entrevista_por_llamada.sql). Misma firma. Pregunta empleo.el_proceso_sigue en vez de la situación del aviso, y guarda el local de la entrevista.
create or replace function empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time, p_modalidad text)
  returns uuid
  language plpgsql security definer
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
$$;
comment on function empleo.proponer_entrevista(uuid, uuid, date, time, text) is 'El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064) cuyo proceso sigue, aunque el aviso esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta), de una persona que no bloqueó al negocio (CV080). La primera entrevista (todavía no hubo una realizada) es en el local solo si el negocio es persona jurídica según la última consulta de su RUC (CV170) y el equipo verificó la dirección de ese local tal como está hoy (CV171). El momento no puede haber pasado ni quedar más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Guarda el local, que no cambia aunque el aviso pase a otro. Devuelve su id.';

-- reemplaza: empleo.aceptar_entrevista (20261224090000_primera_entrevista_por_llamada.sql). Misma firma. Pregunta empleo.el_proceso_sigue en vez de la situación del aviso, y la regla de la primera entrevista mira el local de la entrevista.
create or replace function empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql security definer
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
$$;
comment on function empleo.aceptar_entrevista(uuid, uuid, integer) is 'La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), que sigue propuesta en la versión que vio (CV076) y no pasó (CV077, con ya_paso en el detalle). Una primera entrevista en el local se acepta solo si el local de la entrevista todavía la permite (empleo.motivo_sin_en_local: persona jurídica y dirección verificada tal como está hoy); si no, CV171. Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- reemplaza: empleo.contacto_de_postulacion (20261210120000_correcciones_de_la_revision_r4.sql). Misma firma. Pregunta empleo.el_proceso_sigue en vez de la situación del aviso.
create or replace function empleo.contacto_de_postulacion(p_op_id uuid, p_postulacion uuid) returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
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
  -- Fuera de Me interesa o con el proceso detenido (por el RUC, por un retiro
  -- del equipo o en revisión), tampoco. Cerrar un aviso pausado no lo abre.
  if v_postulacion.situacion <> 'me_interesa'
     or not empleo.el_proceso_sigue(v_tenant, v_postulacion.aviso_publicado_id)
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
comment on function empleo.contacto_de_postulacion(uuid, uuid) is 'El celular que envió la persona, para el negocio abierto, solo con una entrevista aceptada y vigente de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue), y hasta las horas de talento.horas_celular_despues vigentes el día en que la persona aceptó, contadas desde la hora de la entrevista (CV079 si no; cancelada, deja de entregarse en el acto). Pide el permiso de revisar en el local (CV044) y una postulación a un aviso suyo a la vista (CV064). Anota cada entrega, también la de un op_id repetido, en empleo.celular_visto, que la persona ve, y la lectura del negocio (puerta contacto) una vez por día, sin gastar lecturas. El mismo op_id repetido no anota otra operación; con otra postulación, CV051. Es la única puerta que entrega el celular (RF-TAL-11).';

-- reemplaza: empleo.mi_entrevista (20261228110000_nombres_que_dicen_que_guardan.sql). Misma firma y misma respuesta. El local, el distrito, el huso y la dirección son los de la entrevista, no los que el aviso tenga ahora.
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
    'horasCelularDespues', v_horas);
end
$$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre de su local (el de la entrevista, aunque el aviso haya pasado a otro), la dirección exacta solo si está aceptada o realizada, es en el local y, si se propuso como la primera, ese local todavía la permite (si no, direccionPorRevisar es verdadero y la dirección va vacía), leída al momento (RF-TAL-11), y cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Nunca quién del negocio la propuso.';

-- reemplaza: empleo.seguimiento_de_postulacion (20270107090000_retirar_y_bloquear_cortan_el_acceso.sql). Misma firma y misma respuesta. El huso y direccionPorRevisar de la entrevista vigente son los de su local.
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql security definer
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
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación, ni la dirección del local. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'situacionALaVista', (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado,
                                     a.vence_en, a.corregir_hasta)
                              from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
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
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de quien bloqueó al negocio: CV064; ni de un aviso que el equipo retiró en esa versión o en una posterior: CV174, RF-TAL-17), con cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local, el de la entrevista, ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona), sin la dirección del local y sin gastar lecturas.';

-- contraer: empleo.lugar_del_aviso y empleo.motivo_sin_en_local_del_aviso leían el local que el aviso tiene ahora. Solo las llamaban empleo.mi_entrevista y empleo.aceptar_entrevista, que acaban de cambiar: nadie más las usa, y dejarlas invita a que una puerta futura mande a la persona al local equivocado (plan de R8, decisión 13).
drop function empleo.lugar_del_aviso(uuid, uuid, uuid, uuid, boolean);
drop function empleo.motivo_sin_en_local_del_aviso(uuid, uuid, uuid, uuid);

-- ---------------------------------------------------------------------------
-- 4. El RUC de quien tiene a alguien en Me interesa se sigue mirando.
-- ---------------------------------------------------------------------------
create index postulacion_me_interesa on empleo.postulacion (negocio_id, aviso_publicado_id)
  where situacion = 'me_interesa' and estado = 'activo';

-- reemplaza: empleo.trabajo_negocios_por_revisar (20261211110000_empleo_trabajos.sql). Misma firma. Suma los negocios con alguien en Me interesa en un aviso que ya no se ve; para leerlos abre la puerta sin negocio y la cierra antes de anotar.
create or replace function empleo.trabajo_negocios_por_revisar(p_lote integer) returns setof uuid
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_negocios uuid[];
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  perform nucleo.firmar_contexto(null, null);
  -- Quien sigue en Me interesa puede recibir una entrevista y entregar su
  -- celular aunque el aviso ya no se vea: el RUC de ese negocio se sigue
  -- mirando (R8, decisión 6). Una entrevista vigente siempre está en Me interesa.
  perform nucleo.abrir_puerta_sin_negocio('empleo.trabajo_negocios_por_revisar');
  -- Primero el que hace más que no se consulta ni se intenta: uno que no se
  -- puede consultar queda al final de la fila hasta que le toque otra vez.
  v_negocios := array(
    with vistos as (
      select distinct d.negocio_id, p.pais_codigo
        from empleo.aviso_publicado p
        join control.aviso_publicado_de d on d.aviso_publicado_id = p.id
        where p.situacion = 'visible' and p.vence_en > pg_catalog.now() and p.estado = 'activo'
      union
      select p.negocio_id, a.pais_codigo
        from empleo.postulacion p
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where p.situacion = 'me_interesa' and p.estado = 'activo'
    )
    select v.negocio_id from vistos v
      cross join lateral (select max(r.consultado_en) as ultima from control.verificacion_negocio r
                          where r.negocio_id = v.negocio_id and r.estado = 'activo') u
      left join control.intento_de_revisar_ruc i on i.negocio_id = v.negocio_id
      where u.ultima is null
         or u.ultima < pg_catalog.now()
                       - pg_catalog.make_interval(hours => empleo.politica_de_hoy(v.pais_codigo, 'talento.horas_entre_revisiones_de_ruc'))
      order by greatest(u.ultima, i.intentado_en) nulls first, v.negocio_id
      limit p_lote);
  perform nucleo.cerrar_puerta();
  insert into control.intento_de_revisar_ruc (negocio_id, intentado_en)
    select n, pg_catalog.now() from pg_catalog.unnest(v_negocios) n
    on conflict (negocio_id) do update set intentado_en = excluded.intentado_en;
  return query select n from pg_catalog.unnest(v_negocios) with ordinality x(n, o) order by o;
end
$$;
comment on function empleo.trabajo_negocios_por_revisar(integer) is 'Los negocios con avisos a la vista y sin vencer, o con alguien en Me interesa aunque su aviso ya no se vea (RF-TAL-23), cuya última consulta del RUC es más vieja que talento.horas_entre_revisiones_de_ruc de su país, vigente hoy (sin una, CV070): primero el que hace más que no se consulta ni se intenta, hasta el lote (de 1 a 1000). Anota el intento de cada uno en control.intento_de_revisar_ruc: uno que no se puede consultar no tapa a los demás. Solo coddvisor_trabajos sin contexto (CV083).';
