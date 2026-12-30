-- Cambiar el rol de una persona del equipo de Coddvisor, quitarle el acceso y
-- devolvérselo (RF-TAL-52, RF-TAL-25, RF-TAL-06; R44 de Talento, T11).
--
--   * Cada cambio cierra un lugar o abre otro que dice a cuál sigue (decisión 2 del
--     plan). El lugar que vio la pantalla sirve de versión: si ya se cerró, la segunda
--     persona lee que cambió.
--   * Cambiar el rol cierra y abre en el mismo instante: la estancia en el equipo no se
--     corta. Lo que su lugar le pedía al segundo paso se copia, y no se afloja.
--   * Dar un rol y devolver el acceso piden la parte sumar_al_equipo y un código nuevo de
--     la app. Quitar pide ver quiénes son del equipo, sin código, y funciona también con
--     la parte apagada: sacar a alguien no debe demorar.
--   * A quien se le quita el acceso, o el rol con que sumaba gente, se le cancelan las
--     invitaciones que mandó, como en un negocio: si no, seguirían dejando nacer cuentas.
--     Y si un pedido ya aceptado la esperaba, se cierra: no vuelve sola.
--   * Quien entró por un pedido no pide otro (RF-NEG-12), tampoco si después le cambiaron el
--     rol o le devolvieron el acceso: se sigue la cadena de lugares hasta el primero.
--   * Nadie se mueve a sí mismo, y el piso no se mueve desde aquí. Lo impide también el
--     disparador control.proteger_el_piso, aunque una puerta se olvide.
--
-- El orden de los candados: la operación, la persona, su lugar y el de quien la mueve,
-- las invitaciones a su correo, la fila, el rol y la app de quien la mueve.
--
-- Errores propios: CV471 es uno mismo y CV472 es del piso fijo. Usa además CV051, CV052,
-- CV053, CV056, CV088, CV100, CV360, CV361, CV465, CV466 y CV470.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.lugar_que_se_mueve(p_actor uuid, p_sistema text, p_lugar uuid,
    out cuenta_id uuid, out rol text, out origen text, out vigente_desde timestamptz, out vigente_hasta timestamptz)
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_cuenta uuid;
begin
  select e.cuenta_id into v_cuenta from control.equipo_coddvisor e
    where e.id = p_lugar and e.sistema = p_sistema and e.estado = 'activo';
  if not found then
    raise exception 'Esa persona no está en el equipo de este sistema' using errcode = 'CV470';
  end if;
  if v_cuenta = p_actor then
    raise exception 'Nadie cambia su propio lugar en el equipo' using errcode = 'CV471';
  end if;
  perform identidad.trabar_a_quien_se_mueve(p_actor, v_cuenta);
  -- El de las invitaciones a su correo va antes que el del rol.
  perform identidad.trabar_invitaciones_de((select c.correo from control.cuenta c where c.id = v_cuenta));
  -- Con los candados se lee otra vez: pudo cambiar mientras se esperaban.
  select e.cuenta_id, e.rol_del_equipo, e.origen, e.vigente_desde, e.vigente_hasta
    into cuenta_id, rol, origen, vigente_desde, vigente_hasta
    from control.equipo_coddvisor e where e.id = p_lugar for update;
end
$$;
comment on function identidad.lugar_que_se_mueve(uuid, text, uuid) is 'El lugar de una persona del equipo en ese sistema, con todos sus candados tomados. Si no está, CV470; si es de quien lo mueve, CV471 (RF-TAL-52).';
revoke execute on function identidad.lugar_que_se_mueve(uuid, text, uuid) from public;
grant execute on function identidad.lugar_que_se_mueve(uuid, text, uuid) to coddvisor_puertas_identidad;

create function identidad.exigir_lugar_abierto(p_origen text, p_hasta timestamptz) returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if p_origen = 'piso' then
    raise exception 'El piso del equipo solo cambia por el flujo revisado' using errcode = 'CV472';
  end if;
  if p_hasta <= pg_catalog.clock_timestamp() then
    raise exception 'Ese lugar cambió desde que se vio' using errcode = 'CV466';
  end if;
end
$$;
comment on function identidad.exigir_lugar_abierto(text, timestamptz) is 'Nada si ese lugar del equipo, por su origen y hasta cuándo vale, sigue abierto y no es del piso; del piso, CV472; ya cerrado, CV466 (RF-TAL-52).';
revoke execute on function identidad.exigir_lugar_abierto(text, timestamptz) from public;
grant execute on function identidad.exigir_lugar_abierto(text, timestamptz) to coddvisor_puertas_identidad;

create function identidad.cancelar_lo_que_mando(p_actor uuid, p_cuenta uuid, p_sistema text) returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  -- Si todavía puede sumar gente (solo le cambiaron el rol), lo que mandó sigue valiendo.
  if exists (select 1 from control.equipo_coddvisor e
               join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = 'sumar_al_equipo' and p.estado = 'activo'
               cross join (select pg_catalog.clock_timestamp() as ahora) h
              where e.cuenta_id = p_cuenta and e.sistema = p_sistema and e.estado = 'activo'
                and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
                and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)) then
    return;
  end if;
  -- No espera a nadie: a quien está aceptando una de ellas la frena la propia puerta de aceptar.
  with suyas as (
    select i.id from control.invitacion_al_equipo i
     where i.sistema = p_sistema and i.situacion = 'pendiente'
       and p_cuenta = (select c.actor_id from control.cambio_del_equipo c
                        where c.invitacion_id = i.id and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
                        order by c.creado_en desc, c.id desc limit 1)
     order by i.id for update of i skip locked
  ), canceladas as (
    update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null
     where id in (select s.id from suyas s) returning id
  )
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    select nucleo.uuid_nuevo(), p_sistema, 'panel', 'invitacion_cancelada', p_actor, c.id from canceladas c;
end
$$;
comment on function identidad.cancelar_lo_que_mando(uuid, uuid, text) is 'Si esa persona ya no puede sumar gente en ese sistema, cancela las invitaciones pendientes que mandó ella por última vez, y lo anota a nombre de quien la movió (RF-TAL-52).';
revoke execute on function identidad.cancelar_lo_que_mando(uuid, uuid, text) from public;
grant execute on function identidad.cancelar_lo_que_mando(uuid, uuid, text) to coddvisor_puertas_identidad;

create function identidad.cambiar_rol_del_equipo(p_op_id uuid, p_paso bigint, p_lugar uuid, p_rol text) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'cambiar_rol', nucleo.equipo_sistema_actual(), 'lugar', p_lugar, 'rol', p_rol));
  v_hecha jsonb;
  v_lugar record;
  v_ahora timestamptz;
  v_nuevo uuid;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'cambiar_rol', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'lugar')::uuid;
  end if;
  v_lugar := identidad.lugar_que_se_mueve(v_actor, v_sistema, p_lugar);
  -- Mientras esperaba los candados, a quien lo pide pudieron quitarle el acceso.
  perform identidad.revisar_quien_suma();
  perform identidad.exigir_lugar_abierto(v_lugar.origen, v_lugar.vigente_hasta);
  if v_lugar.rol = p_rol then
    -- También se anota: ese op_id ya no sirve para otro cambio.
    perform identidad.anotar_operacion_del_equipo(p_op_id, 'cambiar_rol', v_huella, pg_catalog.jsonb_build_object('lugar', p_lugar));
    return p_lugar;
  end if;
  if not identidad.rol_del_equipo_vigente(p_rol, v_sistema, true) then
    raise exception 'Ese rol no se da desde el panel en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_codigo_del_equipo(p_paso);
  v_ahora := pg_catalog.clock_timestamp();
  update control.equipo_coddvisor set vigente_hasta = v_ahora where id = p_lugar;
  v_nuevo := nucleo.uuid_nuevo();
  -- El insert va aquí y no en una ayuda: así el verificador ve que esta puerta da un acceso y gasta un código.
  insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id,
      horas_del_segundo_paso, intentos_del_segundo_paso, minutos_de_bloqueo)
    select v_nuevo, e.cuenta_id, p_rol, v_ahora, e.sistema, 'panel', e.id,
           e.horas_del_segundo_paso, e.intentos_del_segundo_paso, e.minutos_de_bloqueo
      from control.equipo_coddvisor e where e.id = p_lugar;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, rol_antes, rol_despues)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'rol_cambiado', v_actor, v_lugar.cuenta_id, v_lugar.rol, p_rol);
  perform identidad.cancelar_lo_que_mando(v_actor, v_lugar.cuenta_id, v_sistema);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'cambiar_rol', v_huella, pg_catalog.jsonb_build_object('lugar', v_nuevo));
  return v_nuevo;
end
$$;
comment on function identidad.cambiar_rol_del_equipo(uuid, bigint, uuid, text) is 'Cambia el rol de una persona del equipo en el sistema abierto, sobre el lugar que se vio: lo cierra y abre otro en el mismo instante (RF-TAL-52). Pide la parte sumar_al_equipo (CV052) y un código nuevo de la app (CV088, CV053, CV056, CV360, CV361). Si no está, CV470; uno mismo, CV471; del piso, CV472; ya cambió, CV466; un rol que no se ofrece, CV465. Repetir con el mismo op_id da lo mismo, y dar el que ya tiene no cambia nada. Devuelve su lugar de ahora.';
select nucleo.preparar_puerta('identidad.cambiar_rol_del_equipo(uuid, bigint, uuid, text)');
grant execute on function identidad.cambiar_rol_del_equipo(uuid, bigint, uuid, text) to coddvisor_app;

create function identidad.quitar_del_equipo(p_op_id uuid, p_lugar uuid) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('quitar', nucleo.equipo_sistema_actual(), 'lugar', p_lugar));
  v_lugar record;
begin
  perform identidad.revisar_quienes();
  if identidad.operacion_del_equipo_hecha(p_op_id, 'quitar', v_huella) is not null then
    return;
  end if;
  v_lugar := identidad.lugar_que_se_mueve(v_actor, v_sistema, p_lugar);
  perform identidad.revisar_quienes();
  perform identidad.exigir_lugar_abierto(v_lugar.origen, v_lugar.vigente_hasta);
  update control.equipo_coddvisor set vigente_hasta = pg_catalog.clock_timestamp() where id = p_lugar;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, rol_antes)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'acceso_quitado', v_actor, v_lugar.cuenta_id, v_lugar.rol);
  perform identidad.cancelar_lo_que_mando(v_actor, v_lugar.cuenta_id, v_sistema);
  -- Un pedido que este sistema ya aceptó y la esperaba la dejaría volver sola: se cierra.
  update control.pedido_de_acceso set situacion = 'cerrado'
    where cuenta_id = v_lugar.cuenta_id and sistema_destino = v_sistema and situacion = 'pendiente_persona';
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'quitar', v_huella, '{}'::jsonb);
end
$$;
comment on function identidad.quitar_del_equipo(uuid, uuid) is 'Le quita a una persona su acceso al equipo en el sistema abierto, sobre el lugar que se vio: vale desde su pedido siguiente, también con el panel abierto (RF-TAL-52). Se cancelan las invitaciones que mandó y se cierra el pedido de acceso que la esperaba. Su cuenta no cambia y nada se borra. Lo hace quien ve quiénes son del equipo (CV052), sin código. Si no está, CV470; uno mismo, CV471; del piso, CV472; ya cambió, CV466. Repetir con el mismo op_id no cambia nada.';
select nucleo.preparar_puerta('identidad.quitar_del_equipo(uuid, uuid)');
grant execute on function identidad.quitar_del_equipo(uuid, uuid) to coddvisor_app;

create function identidad.devolver_al_equipo(p_op_id uuid, p_paso bigint, p_lugar uuid) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('devolver', nucleo.equipo_sistema_actual(), 'lugar', p_lugar));
  v_hecha jsonb;
  v_lugar record;
  v_nuevo uuid;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'devolver', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'lugar')::uuid;
  end if;
  v_lugar := identidad.lugar_que_se_mueve(v_actor, v_sistema, p_lugar);
  perform identidad.revisar_quien_suma();
  -- A quien se sacó del piso lo devuelve el mismo flujo que lo sacó.
  if v_lugar.origen = 'piso' then
    raise exception 'El piso del equipo solo cambia por el flujo revisado' using errcode = 'CV472';
  end if;
  -- Tiene que ser su último lugar, y estar cerrado.
  if v_lugar.vigente_hasta is null or v_lugar.vigente_hasta > pg_catalog.clock_timestamp()
     or exists (select 1 from control.equipo_coddvisor e
                where e.cuenta_id = v_lugar.cuenta_id and e.sistema = v_sistema and e.estado = 'activo'
                  and e.vigente_desde > v_lugar.vigente_desde) then
    raise exception 'Ese lugar cambió desde que se vio' using errcode = 'CV466';
  end if;
  if not exists (select 1 from control.cuenta c where c.id = v_lugar.cuenta_id and c.estado = 'activo' and c.situacion = 'activa') then
    raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
  end if;
  -- Vuelve con el rol que tenía, aunque ya no se ofrezca al invitar; pero tiene que regir.
  if not identidad.rol_del_equipo_vigente(v_lugar.rol, v_sistema, false) then
    raise exception 'El rol que tenía ya no rige en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_codigo_del_equipo(p_paso);
  v_nuevo := nucleo.uuid_nuevo();
  -- El insert va aquí y no en una ayuda: así el verificador ve que esta puerta da un acceso y gasta un código.
  insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id,
      horas_del_segundo_paso, intentos_del_segundo_paso, minutos_de_bloqueo)
    select v_nuevo, e.cuenta_id, e.rol_del_equipo, pg_catalog.clock_timestamp(), e.sistema, 'panel', e.id,
           e.horas_del_segundo_paso, e.intentos_del_segundo_paso, e.minutos_de_bloqueo
      from control.equipo_coddvisor e where e.id = p_lugar;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, rol_despues)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'acceso_devuelto', v_actor, v_lugar.cuenta_id, v_lugar.rol);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'devolver', v_huella, pg_catalog.jsonb_build_object('lugar', v_nuevo));
  return v_nuevo;
end
$$;
comment on function identidad.devolver_al_equipo(uuid, bigint, uuid) is 'Le devuelve a una persona su acceso al equipo en el sistema abierto, con el rol que tenía y sin otra invitación, sobre su último lugar (RF-TAL-52). Pide lo mismo que cambiar un rol. Si no está, CV470; si era del piso, CV472; si ya cambió o no es el último, CV466; si su cuenta ya no está activa, CV100; si el rol ya no rige, CV465. Repetir con el mismo op_id da lo mismo. Devuelve su lugar nuevo.';
select nucleo.preparar_puerta('identidad.devolver_al_equipo(uuid, bigint, uuid)');
grant execute on function identidad.devolver_al_equipo(uuid, bigint, uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Sin cadenas, tampoco por el panel.
-- ---------------------------------------------------------------------------
create function identidad.vino_de_un_pedido(p_cuenta uuid, p_sistema text) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  with recursive cadena as (
    select e.origen, e.viene_de_id from control.equipo_coddvisor e
     where e.cuenta_id = p_cuenta and e.sistema = p_sistema and e.estado = 'activo'
       and e.vigente_desde <= pg_catalog.clock_timestamp()
       and (e.vigente_hasta is null or pg_catalog.clock_timestamp() < e.vigente_hasta)
    union all
    select a.origen, a.viene_de_id from cadena c join control.equipo_coddvisor a on a.id = c.viene_de_id
  )
  select exists (select 1 from cadena where origen = 'pedido')
$$;
comment on function identidad.vino_de_un_pedido(uuid, text) is 'Si el lugar que esa persona tiene hoy en ese sistema, o alguno de los que sigue, se lo dio un pedido de acceso: con ese no se pide otro (RF-NEG-12).';
revoke execute on function identidad.vino_de_un_pedido(uuid, text) from public;
grant execute on function identidad.vino_de_un_pedido(uuid, text) to coddvisor_puertas_identidad;

-- reemplaza: identidad.pedir_acceso(uuid, uuid, text) (20270121100000_las_puertas_miran_la_app.sql). Misma firma y mismo cuerpo; mira si el acceso vino de un pedido en toda su cadena de lugares, y no solo en el de hoy.
CREATE OR REPLACE FUNCTION identidad.pedir_acceso(p_op_id uuid, p_cuenta uuid, p_destino text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_origen text := nucleo.equipo_sistema_actual();
  v_huella text;
  v_hecha record;
  v_acceso record;
  v_pedido uuid;
  v_ultimo_rechazo timestamptz;
  v_espera integer;
  v_tope integer;
  v_pedidos integer;
begin
  if v_actor is null or v_origen is null or not identidad.equipo_puede('accesos') then
    raise exception 'Solo quien administra el equipo de Coddvisor en este sistema, con su segundo paso, pide accesos' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_cuenta is null or p_destino is null then
    raise exception 'Pedir un acceso pide su op_id, la cuenta y el sistema' using errcode = '22004';
  end if;
  -- El mismo número de operación de la misma persona: o es el mismo pedido, o es un error.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_actor::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('cuenta', p_cuenta, 'destino', p_destino, 'origen', v_origen));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_actor and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'pedir' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return (v_hecha.resultado ->> 'pedido')::uuid;
  end if;

  if p_destino = v_origen or not exists (select 1 from control.sistema_del_equipo s where s.codigo = p_destino and s.estado = 'activo') then
    raise exception 'El sistema % no es otro sistema de Coddvisor', p_destino using errcode = '22023';
  end if;
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
    raise exception 'Solo se pide para cuentas que ya existen: a quien no tiene cuenta se lo invita con el enlace' using errcode = 'CV100';
  end if;
  select e.rol_del_equipo, e.origen into v_acceso from control.equipo_coddvisor e
    where e.cuenta_id = p_cuenta and e.sistema = v_origen and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta);
  if not found then
    raise exception 'La persona no tiene su acceso en el sistema desde donde se pide' using errcode = 'CV101';
  end if;
  -- Sin cadenas, en el primer lugar: un acceso que vino de un pedido no sirve para pedir otro.
  if identidad.vino_de_un_pedido(p_cuenta, v_origen) or identidad.vino_de_un_pedido(v_actor, v_origen) then
    raise exception 'Un acceso que se consiguió por un pedido no sirve para pedir otro' using errcode = 'CV102';
  end if;

  -- Los candados, siempre en este orden: la pareja persona y destino, y luego el sistema de origen.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || p_cuenta::text || '|' || p_destino, 0));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.tope|' || v_origen, 0));

  if identidad.es_del_equipo_en(p_cuenta, p_destino) then
    raise exception 'La persona ya tiene acceso en ese sistema' using errcode = 'CV103';
  end if;
  -- Vence al escribir: los pendientes de esta pareja que ya pasaron su fecha se marcan vencidos.
  -- Cada pedido que se marca vencido queda anotado (RF-NEG-12: cada pedido y cada decisión).
  with vencidos as (
    update control.pedido_de_acceso p set situacion = 'vencido'
      where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino
        and p.situacion in ('pendiente_destino', 'pendiente_persona') and p.vence_en <= pg_catalog.now()
        and not exists (select 1 from control.equipo_coddvisor e where e.pedido_id = p.id)
      returning p.id
  )
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    select nucleo.uuid_nuevo(), 'vencio', v_actor, p_cuenta, p_destino, v.id from vencidos v;
  if exists (select 1 from control.pedido_de_acceso p
             where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino
               and p.situacion in ('pendiente_destino', 'pendiente_persona')) then
    raise exception 'Ya hay un pedido abierto para esta persona en ese sistema' using errcode = 'CV104';
  end if;
  select max(p.rechazado_en) into v_ultimo_rechazo from control.pedido_de_acceso p
    where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino and p.rechazado_en is not null;
  v_espera := identidad.regla_de('identidad.horas_de_espera_tras_rechazo');
  if v_ultimo_rechazo is not null and v_ultimo_rechazo > pg_catalog.now() - pg_catalog.make_interval(hours => v_espera) then
    raise exception 'El pedido anterior se rechazó hace menos de % horas', v_espera using errcode = 'CV105';
  end if;
  v_tope := identidad.regla_de('identidad.pedidos_por_dia_y_sistema');
  select pg_catalog.count(*)::integer into v_pedidos from control.pedido_de_acceso p
    where p.sistema_origen = v_origen and p.creado_en > pg_catalog.now() - pg_catalog.make_interval(hours => 24);
  if v_pedidos >= v_tope then
    raise exception 'Este sistema ya envió el máximo de pedidos de hoy' using errcode = 'CV106';
  end if;

  perform identidad.exigir_app_que_vale(v_actor);
  v_pedido := nucleo.uuid_nuevo();
  insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, rol_de_origen, vence_en)
    values (v_pedido, p_cuenta, v_origen, p_destino, v_actor, v_acceso.rol_del_equipo,
            pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_vencimiento_del_pedido')));
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'pedido', v_actor, p_cuenta, p_destino, v_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'pedir', v_huella, pg_catalog.jsonb_build_object('pedido', v_pedido));
  return v_pedido;
end
$function$;
