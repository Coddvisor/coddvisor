-- El lugar que se da desde el panel es coherente con su invitación o con el lugar
-- al que sigue, y una invitación al equipo lleva consigo lo que cuelga de ella
-- (RF-TAL-52, RF-TAL-01, RF-TAL-06, RF-NEG-12; R44 de Talento, T4).
--
--   * Un lugar que viene de una invitación es de la persona, el sistema y el rol de
--     esa invitación, mientras espera. Recibirlo la acepta: no hay un lugar con su
--     invitación pendiente ni una aceptada sin su lugar.
--   * Un lugar que sigue a otro es de la misma persona y del mismo sistema, y
--     empieza cuando el otro ya terminó.
--   * El alta que deja nacer la cuenta del correo invitado (control.alta_permitida)
--     lleva el mismo id que la invitación. Nace, se alarga y se vacía con ella, venga
--     el cambio de donde venga: una puerta, el trabajo que las vence, olvidar a la
--     persona o una copia restaurada. Lo mismo el correo que espera en la bandeja.
--     El alta se sella como el sistema: si dijera quién invitó o quién aceptó, lo
--     diría para siempre, y el quién vive solo en el historial.
--   * Sumar a alguien por el flujo revisado o por un pedido deja sin efecto la
--     invitación que tenía pendiente en ese sistema, y queda anotado.
--
-- El candado de las invitaciones a un correo (identidad.trabar_invitaciones_de) va
-- después del de la persona y del de su acceso, y antes que la fila de la invitación,
-- el rol, el tope y la app de códigos. Por eso identidad.responder_pedido se
-- reemplaza: lo toma en su lugar, y no al final, cuando ya tiene el de las apps.
--
-- Va en la base pública: llena tablas de las cuentas (BD-15, regla 6).
-- Errores propios: ninguno (usa 23514, 23505, 42501 y CV002).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Traba al empezar lo que va a cambiar: o consigue las tres, o se deshace.
lock table control.equipo_coddvisor, control.invitacion_al_equipo, control.cambio_del_equipo in access exclusive mode;

-- ---------------------------------------------------------------------------
-- Lo que las puertas podrán hacer con las cuatro tablas. BD-14: solo lo que usan.
-- ---------------------------------------------------------------------------
grant select, insert,
  update (correo, nombre, huella_del_enlace, numero_de_envio, vence_en, situacion, invitada_por, aceptada_por)
  on control.invitacion_al_equipo to coddvisor_puertas_identidad;
grant select (id, cuenta_id, nombre, vigente_desde, vigente_hasta), insert, update (nombre, vigente_hasta)
  on control.nombre_del_equipo to coddvisor_puertas_identidad;
grant select, insert, update (actor_id, cuenta_id, nombre_antes_id, nombre_despues_id) on control.cambio_del_equipo to coddvisor_puertas_identidad;
grant select (invitacion_id, numero_de_envio, situacion), insert, update (situacion)
  on control.envio_de_correo to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- El historial: un origen más, y los nombres también se vacían.
-- ---------------------------------------------------------------------------
-- contraer: la lista de orígenes suma «base»: lo que la base hace sola, sin que nadie lo pida. La tabla está vacía o cumple la nueva.
alter table control.cambio_del_equipo drop constraint cambio_del_equipo_origen_valido;
alter table control.cambio_del_equipo add constraint cambio_del_equipo_origen_valido check (origen in ('panel', 'flujo', 'base'));
comment on column control.cambio_del_equipo.origen is 'Por dónde se hizo: panel (una persona que administra, o quien aceptó su invitación), flujo (el flujo revisado de un administrador del repositorio) o base (lo que la base hace sola, como dejar sin efecto la invitación de quien entró por otro camino). Los dos últimos no dicen una cuenta.';
comment on column control.cambio_del_equipo.nombre_antes_id is 'El nombre anterior, por su id: el nombre no se escribe aquí. Se vacía con las personas: el id lleva a la cuenta.';
comment on column control.cambio_del_equipo.nombre_despues_id is 'El nombre nuevo, por su id. Se vacía con las personas.';
-- reemplaza: control.cambio_solo_vacia_la_persona() (20270122100000_las_tablas_del_equipo.sql). Misma firma; admite el origen base, sin una cuenta, y deja vaciar también los dos nombres con las personas.
create or replace function control.cambio_solo_vacia_la_persona() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.origen = 'panel' and new.actor_id is null then
      raise exception 'Lo que se hace en el panel dice quién lo hizo' using errcode = '23502';
    end if;
    if new.origen <> 'panel' and new.actor_id is not null then
      raise exception 'El flujo revisado y la base corren sin una cuenta: no dicen que lo hizo una' using errcode = '23514';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - array['actor_id', 'cuenta_id', 'nombre_antes_id', 'nombre_despues_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
       = (pg_catalog.to_jsonb(old) - array['actor_id', 'cuenta_id', 'nombre_antes_id', 'nombre_despues_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
     and (new.actor_id is null or new.actor_id = old.actor_id)
     and (new.cuenta_id is null or new.cuenta_id = old.cuenta_id)
     and (new.nombre_antes_id is null or new.nombre_antes_id = old.nombre_antes_id)
     and (new.nombre_despues_id is null or new.nombre_despues_id = old.nombre_despues_id)
     and (new.actor_id, new.cuenta_id, new.nombre_antes_id, new.nombre_despues_id)
       is distinct from (old.actor_id, old.cuenta_id, old.nombre_antes_id, old.nombre_despues_id)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'El historial del equipo solo se anexa: lo único que cambia son las personas y sus nombres, que se vacían pasados los años de retención' using errcode = 'CV002';
end
$$;
comment on function control.cambio_solo_vacia_la_persona() is 'Lo anotado en el historial del equipo dice quién lo hizo si fue en el panel, y solo entonces, y frena todo cambio que no sea vaciar a las personas y sus nombres pasados los años de retención (CV002; RF-TAL-52).';

-- ---------------------------------------------------------------------------
-- El candado de las invitaciones a un correo.
-- ---------------------------------------------------------------------------
create function identidad.trabar_invitaciones_de(p_correo text) returns void
  language sql
  set search_path = pg_catalog, pg_temp
as $$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.invitacion_al_equipo|' || p_correo, 0)) $$;
comment on function identidad.trabar_invitaciones_de(text) is 'El candado de las invitaciones al equipo de un correo, en cualquier sistema: invitar, aceptar, sumar por otro camino y olvidar van en fila. Va después del de la persona y el de su lugar, y antes que la fila de la invitación, el rol, el tope y la app de códigos.';
revoke execute on function identidad.trabar_invitaciones_de(text) from public;
grant execute on function identidad.trabar_invitaciones_de(text) to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- De dónde viene el lugar.
-- ---------------------------------------------------------------------------
create function control.equipo_del_panel_coherente() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_anterior record;
begin
  if tg_op = 'UPDATE' then
    if (new.invitacion_id, new.viene_de_id) is distinct from (old.invitacion_id, old.viene_de_id)
       or (old.origen = 'panel' and (new.cuenta_id, new.sistema) is distinct from (old.cuenta_id, old.sistema)) then
      raise exception 'Un lugar dado desde el panel no cambia de invitación, de lugar anterior, de persona ni de sistema' using errcode = '23514';
    end if;
    return new;
  end if;
  if new.origen <> 'panel' then
    return new;
  end if;
  -- Con una cuenta abierta empieza ahora, y una invitación la acepta la propia persona.
  if nucleo.cuenta_actual() is not null
     and (new.vigente_desde not between pg_catalog.now() and pg_catalog.clock_timestamp()
          or (new.invitacion_id is not null and new.cuenta_id <> nucleo.cuenta_actual())) then
    raise exception 'Un lugar dado desde el panel empieza en ese momento, y una invitación la acepta la persona invitada' using errcode = '42501';
  end if;
  if new.invitacion_id is not null then
    perform 1 from control.invitacion_al_equipo i
      join control.cuenta c on c.id = new.cuenta_id and c.correo = i.correo
      where i.id = new.invitacion_id and i.situacion = 'pendiente' and i.sistema = new.sistema
        and i.rol_del_equipo = new.rol_del_equipo and pg_catalog.clock_timestamp() < i.vence_en
      for share of i;
    if not found then
      raise exception 'La invitación no espera a esta persona en este sistema con este rol' using errcode = '23514';
    end if;
    return new;
  end if;
  -- El de una persona olvidada quedó eliminado: a ella no la sigue ninguno.
  select e.cuenta_id, e.sistema, e.vigente_desde, e.vigente_hasta into v_anterior
    from control.equipo_coddvisor e where e.id = new.viene_de_id and e.estado = 'activo' for share;
  if not found or v_anterior.cuenta_id <> new.cuenta_id or v_anterior.sistema <> new.sistema
     or v_anterior.vigente_hasta is null or v_anterior.vigente_hasta > new.vigente_desde then
    raise exception 'Un lugar del equipo sigue a otro de la misma persona y del mismo sistema, que ya terminó' using errcode = '23514';
  end if;
  -- Sigue al último, no a uno viejo.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = new.cuenta_id and e.sistema = new.sistema and e.estado = 'activo'
               and e.vigente_desde > v_anterior.vigente_desde) then
    raise exception 'Ese lugar del equipo ya no es el último de la persona' using errcode = '23505';
  end if;
  return new;
end
$$;
comment on function control.equipo_del_panel_coherente() is 'Un lugar dado desde el panel es de la persona, el sistema y el rol de su invitación, que todavía espera, o sigue al último lugar de la misma persona en ese sistema, ya terminado; y de dónde vino no cambia (23514, 23505). Con una cuenta abierta empieza en ese momento, y la invitación la acepta la propia persona (42501; RF-TAL-52).';
revoke execute on function control.equipo_del_panel_coherente() from public;
create trigger equipo_del_panel_coherente before insert or update on control.equipo_coddvisor
  for each row execute function control.equipo_del_panel_coherente();
alter table control.equipo_coddvisor enable always trigger equipo_del_panel_coherente;

-- Y al revés, al confirmar: una invitación aceptada dio su lugar a quien la aceptó.
create function identidad.invitacion_aceptada_con_su_lugar() returns trigger
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if not exists (select 1 from control.equipo_coddvisor e
                 where e.invitacion_id = new.id and e.cuenta_id = new.aceptada_por) then
    raise exception 'Una invitación al equipo se acepta dando su lugar a quien la aceptó' using errcode = '23514';
  end if;
  return null;
end
$$;
comment on function identidad.invitacion_aceptada_con_su_lugar() is 'Al confirmar, una invitación al equipo que se aceptó dio su lugar a quien la aceptó (23514; RF-TAL-52).';
select nucleo.preparar_puerta('identidad.invitacion_aceptada_con_su_lugar()');
create constraint trigger aceptada_con_su_lugar after update on control.invitacion_al_equipo
  deferrable initially deferred for each row when (new.situacion = 'aceptada' and old.situacion <> 'aceptada')
  execute function identidad.invitacion_aceptada_con_su_lugar();
alter table control.invitacion_al_equipo enable always trigger aceptada_con_su_lugar;

-- ---------------------------------------------------------------------------
-- Lo que cuelga de una invitación: el alta de ese correo y su bandeja.
-- ---------------------------------------------------------------------------
create function identidad.lo_que_cuelga_de_la_invitacion() returns trigger
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
begin
  -- El alta se sella como el sistema, y al final vuelve la cuenta que estaba abierta.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  if tg_op = 'INSERT' then
    if exists (select 1 from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
               where c.correo = new.correo and c.estado <> 'eliminado' and e.sistema = new.sistema and e.estado = 'activo'
                 and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp())) then
      raise exception 'A quien ya es del equipo no se la invita' using errcode = '23514';
    end if;
    insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta)
      values (new.id, new.correo, pg_catalog.now(), new.vence_en);
  elsif new.situacion <> 'pendiente' and old.situacion = 'pendiente' then
    update control.alta_permitida set correo = new.situacion || ':' || id::text, estado = 'inactivo' where id = new.id;
  elsif new.vence_en <> old.vence_en then
    if new.vence_en > old.vence_en and new.numero_de_envio = old.numero_de_envio then
      raise exception 'Una invitación al equipo solo se alarga enviándola otra vez' using errcode = 'CV002';
    end if;
    -- Un alta no termina antes de empezar.
    update control.alta_permitida
       set vigente_hasta = greatest(new.vence_en, vigente_desde + interval '1 microsecond') where id = new.id;
  end if;
  if tg_op = 'UPDATE' then
    update control.envio_de_correo e set situacion = 'sin_efecto'
      where e.invitacion_id = new.id and e.situacion = 'pendiente'
        and (new.situacion <> 'pendiente' or e.numero_de_envio < new.numero_de_envio);
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return null;
end
$$;
comment on function identidad.lo_que_cuelga_de_la_invitacion() is 'Con cada invitación al equipo nace el alta que deja crear la cuenta de ese correo, con el mismo id; se alarga con ella y, al cerrarse, queda inactiva y sin el correo. Al cerrarse o enviarse otra vez, el correo que esperaba en la bandeja ya no sale. No nace una para quien ya es del equipo (23514) ni se alarga sin enviarla otra vez (CV002). Sella el alta como el sistema: no dice quién (RF-TAL-52, RF-TAL-01).';
select nucleo.preparar_puerta('identidad.lo_que_cuelga_de_la_invitacion()');
create trigger lo_que_cuelga after insert or update on control.invitacion_al_equipo
  for each row execute function identidad.lo_que_cuelga_de_la_invitacion();
alter table control.invitacion_al_equipo enable always trigger lo_que_cuelga;

-- Y nada de eso vuelve cuando la invitación ya se cerró.
create function identidad.lo_cerrado_no_revive() returns trigger
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if tg_table_name = 'envio_de_correo' then
    if not exists (select 1 from control.invitacion_al_equipo i
                   where i.id = new.invitacion_id and i.situacion = 'pendiente' and i.numero_de_envio = new.numero_de_envio) then
      raise exception 'Solo se manda el envío vigente de una invitación que espera' using errcode = '23514';
    end if;
  elsif exists (select 1 from control.invitacion_al_equipo i where i.id = new.id and i.situacion <> 'pendiente') then
    raise exception 'El alta de una invitación al equipo que ya se cerró no vuelve a valer' using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function identidad.lo_cerrado_no_revive() is 'Al anotar un correo en la bandeja, exige que sea el envío vigente de una invitación al equipo que todavía espera; al volver a activar un alta permitida, que no sea la de una invitación al equipo ya cerrada (23514; RF-TAL-52, RF-TAL-01).';
select nucleo.preparar_puerta('identidad.lo_cerrado_no_revive()');
create trigger solo_el_vigente before insert on control.envio_de_correo
  for each row execute function identidad.lo_cerrado_no_revive();
alter table control.envio_de_correo enable always trigger solo_el_vigente;
create trigger lo_cerrado_no_revive before update on control.alta_permitida
  for each row when (new.estado = 'activo' and old.estado <> 'activo') execute function identidad.lo_cerrado_no_revive();
alter table control.alta_permitida enable always trigger lo_cerrado_no_revive;

-- ---------------------------------------------------------------------------
-- Recibir un lugar cierra las invitaciones a ese correo en ese sistema.
-- ---------------------------------------------------------------------------
create function identidad.recibir_un_lugar_cierra_la_invitacion() returns trigger
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_correo text;
  v_invitacion uuid;
begin
  select c.correo into v_correo from control.cuenta c where c.id = new.cuenta_id;
  -- Quien invita a ese correo a la vez termina antes, y se ve; o espera, y ve este lugar.
  perform identidad.trabar_invitaciones_de(v_correo);
  if new.invitacion_id is not null then
    -- La que dio este lugar queda aceptada: no hay un lugar con su invitación todavía pendiente.
    update control.invitacion_al_equipo
       set situacion = 'aceptada', aceptada_por = new.cuenta_id, correo = null, nombre = null
     where id = new.invitacion_id;
    return null;
  end if;
  -- Llegó por otro camino: la que tenía pendiente queda sin efecto. Hay una como mucho.
  update control.invitacion_al_equipo i set situacion = 'cancelada', correo = null, nombre = null
    where i.sistema = new.sistema and i.correo = v_correo and i.situacion = 'pendiente'
    returning i.id into v_invitacion;
  if found then
    -- Nadie la canceló: ni quien la mandó ni la persona, que es quien está abierta al aceptar un pedido.
    insert into control.cambio_del_equipo (id, sistema, origen, tipo, invitacion_id)
      values (nucleo.uuid_nuevo(), new.sistema, 'base', 'invitacion_sin_efecto', v_invitacion);
  end if;
  return null;
end
$$;
comment on function identidad.recibir_un_lugar_cierra_la_invitacion() is 'Al recibir una persona un lugar en el equipo, la invitación que se lo dio queda aceptada; si llegó por otro camino (el flujo revisado, un pedido o porque se le devolvió), la que tenía pendiente su correo en ese sistema queda cancelada, y se anota sin decir a quién (RF-TAL-52).';
select nucleo.preparar_puerta('identidad.recibir_un_lugar_cierra_la_invitacion()');
create trigger cierra_la_invitacion after insert on control.equipo_coddvisor
  for each row when (new.estado = 'activo') execute function identidad.recibir_un_lugar_cierra_la_invitacion();
alter table control.equipo_coddvisor enable always trigger cierra_la_invitacion;

-- ---------------------------------------------------------------------------
-- Responder un pedido toma el candado de las invitaciones en su lugar.
-- ---------------------------------------------------------------------------
-- reemplaza: identidad.responder_pedido(uuid, uuid, boolean, uuid, text) (20270121100000_las_puertas_miran_la_app.sql). Misma firma y mismo cuerpo; toma el candado de la persona, el que toma olvidarla, y el de las invitaciones a su correo antes que el del rol, el del pedido y el de las apps; y si ya entró, lo mira con la hora del reloj.
CREATE OR REPLACE FUNCTION identidad.responder_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_sesion uuid, p_secreto_cifrado text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_huella text;
  v_hecha record;
  v_pedido record;
  v_rol record;
  v_app record;
  v_acceso uuid;
  v_hacia text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Solo la persona del pedido, con su cuenta abierta y sin negocio, responde a un pedido de acceso' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_pedido is null or p_acepta is null then
    raise exception 'Responder a un pedido pide su op_id, el pedido y si se acepta' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_cuenta::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('pedido', p_pedido, 'acepta', p_acepta, 'responde', true));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_cuenta and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'responder' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_hecha.resultado ->> 'situacion';
  end if;

  -- El pedido tiene que ser de esta persona: para otra, no existe.
  select p.sistema_destino, p.rol_dado into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.cuenta_id = v_cuenta;
  if not found then
    raise exception 'El pedido no existe para esta persona' using errcode = 'CV107';
  end if;
  -- Los candados, siempre en este orden: el de olvidarla, el de su lugar en el equipo y luego la pareja persona-destino.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_cuenta::text || '|' || v_pedido.sistema_destino, 0));
  -- Después, el de las invitaciones a su correo (R44): si acepta y tenía una, queda sin efecto al
  -- recibir el lugar, y quien la envía otra vez o invita a ese correo lo toma antes que el de su app.
  perform identidad.trabar_invitaciones_de((select c.correo from control.cuenta c where c.id = v_cuenta));
  -- Luego el candado de aviso del rol dado, antes que la fila del pedido: el disparador del catálogo toma el
  -- exclusivo del rol y después actualiza esos pedidos, así que el orden es el mismo y no se interbloquean.
  if v_pedido.rol_dado is not null then
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || v_pedido.rol_dado, 0));
  end if;
  select p.sistema_origen, p.sistema_destino, p.situacion, p.vence_en, p.rol_dado, p.pedido_por, p.creado_en, p.decidio_por, p.decidio_en
    into v_pedido
    from control.pedido_de_acceso p where p.id = p_pedido and p.cuenta_id = v_cuenta for update;
  if v_pedido.situacion <> 'pendiente_persona' then
    raise exception 'El pedido ya no espera su respuesta' using errcode = 'CV108';
  end if;
  -- Con la hora del reloj y no la del inicio de la transacción: la respuesta pudo esperar un candado.
  if v_pedido.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'El pedido venció: hay que pedirlo de nuevo' using errcode = 'CV109';
  end if;

  if not p_acepta then
    v_hacia := 'rechazado_persona';
    update control.pedido_de_acceso set situacion = v_hacia, persona_respondio_en = pg_catalog.now(), rechazado_en = pg_catalog.now()
      where id = p_pedido;
  else
    -- Lo que pudo cambiar desde que se pidió y se decidió.
    if not exists (select 1 from control.cuenta c where c.id = v_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
      raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
    end if;
    -- Su acceso en el origen, a la hora del reloj: pudo terminar mientras la respuesta esperaba un candado.
    if not exists (select 1 from control.equipo_coddvisor e
                   join control.sistema_del_equipo s on s.codigo = e.sistema
                   where e.cuenta_id = v_cuenta and e.sistema = v_pedido.sistema_origen
                     and e.estado = 'activo' and s.estado = 'activo'
                     and e.vigente_desde <= pg_catalog.clock_timestamp()
                     and (e.vigente_hasta is null or pg_catalog.clock_timestamp() < e.vigente_hasta)) then
      raise exception 'La persona ya no tiene su acceso en el sistema desde donde se pidió' using errcode = 'CV101';
    end if;
    -- Con la hora del reloj: pudo aceptar una invitación mientras esta respuesta esperaba.
    if exists (select 1 from control.equipo_coddvisor e
               where e.cuenta_id = v_cuenta and e.sistema = v_pedido.sistema_destino and e.estado = 'activo'
                 and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp())) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
    end if;
    -- Quien pidió y quien aceptó en el destino siguen con la app con que lo hicieron.
    if not identidad.dio_con_una_app_que_sirve(v_pedido.pedido_por, v_pedido.creado_en)
       or not identidad.dio_con_una_app_que_sirve(v_pedido.decidio_por, v_pedido.decidio_en) then
      raise exception 'La app de códigos con que se pidió o se aceptó este acceso ya no es de esa persona' using errcode = 'CV108';
    end if;
    -- Su app de códigos ya dio su primer código, y el de esta sesión sigue vigente.
    -- No tiene que haber pasado la espera: entra cuando otra persona la confirme.
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
    select * into v_app from identidad.app_de(v_cuenta);
    if v_app.app_id is null then
      raise exception 'Para aceptar, prepare primero su app de códigos' using errcode = 'CV111';
    elsif v_app.confirmada_en is null then
      raise exception 'Confirme primero su app de códigos con un código' using errcode = 'CV112';
    elsif v_app.bloqueada then
      raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
    elsif not identidad.segundo_paso_vigente(p_sesion) then
      raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
    end if;
    -- El rol que eligió el destino tiene que regir todavía (su candado de aviso ya se tomó arriba).
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = v_pedido.rol_dado;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_pedido.sistema_destino or not v_rol.es_ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol ya no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    v_acceso := nucleo.uuid_nuevo();
    insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
      values (v_acceso, v_cuenta, v_pedido.rol_dado,
              -- Desde el comienzo de esta operación, salvo que su lugar anterior haya terminado mientras esperaba.
              greatest(pg_catalog.now(), (select max(e.vigente_hasta) from control.equipo_coddvisor e
                where e.cuenta_id = v_cuenta and e.sistema = v_pedido.sistema_destino and e.estado = 'activo')),
              v_pedido.sistema_destino, 'pedido', p_pedido);
    v_hacia := 'aceptado';
    update control.pedido_de_acceso set situacion = v_hacia, persona_respondio_en = pg_catalog.now(), acceso_id = v_acceso
      where id = p_pedido;
  end if;
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'respuesta_persona', v_cuenta, v_cuenta, v_pedido.sistema_destino, p_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, 'responder', v_huella, pg_catalog.jsonb_build_object('situacion', v_hacia));
  return v_hacia;
end
$function$;
