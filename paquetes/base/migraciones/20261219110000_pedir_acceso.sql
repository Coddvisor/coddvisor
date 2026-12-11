-- La puerta pedir_acceso (T8 de arquitectura/funciones/2026-12-10-acceso-entre-sistemas;
-- RF-NEG-12). Se apoya en las tablas de 20261218100000_pedidos_de_acceso.sql y en el
-- portero con sistema de 20261219090000_portero_del_equipo_con_sistema.sql. Solo agrega:
-- una función y los permisos que usa.
--
--   * identidad.pedir_acceso(op_id, cuenta, destino): quien administra el equipo en el
--     sistema en que se abrió (parte «accesos» de equipo_puede) pide que una persona del
--     equipo, que ya tiene su acceso allí, entre también al sistema destino. El sistema de
--     origen sale del contexto firmado por el portero (nucleo.equipo_sistema_actual), nunca
--     de un parámetro: la solicitud no puede declararlo.
--   * Sin cadenas: ni quien pide ni la persona pueden tener su acceso en el origen por un
--     pedido (el primer lugar; el segundo es que ningún rol que se ofrece por pedido lleva
--     la parte «accesos»).
--   * Un pedido vencido se marca al pedir de nuevo (vence al leer o al escribir, decisión 7
--     del plan), y se puede pedir de inmediato. Uno rechazado espera las horas de la regla.
--     El tope por día y sistema cuenta una ventana móvil de 24 horas bajo el candado del
--     sistema de origen. Repetir con el mismo op_id da el mismo pedido.
--
-- Errores (los mapea a texto T17): CV052 no es del equipo con ese permiso, CV051 op_id con
-- otros datos, CV100 la cuenta no existe, CV101 la persona no tiene su acceso en el origen,
-- CV102 un acceso por pedido no pide otro, CV103 ya tiene acceso en el destino, CV104 ya hay
-- un pedido abierto, CV105 espera tras un rechazo, CV106 tope del día; 22023 un destino que no
-- existe o es el mismo origen, 22004 falta un dato.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- Lo que la puerta lee y escribe (BD-14: solo lo que usa).
-- ---------------------------------------------------------------------------
grant select (origen, pedido_id) on control.equipo_coddvisor to coddvisor_puertas_identidad;
-- Del pedido, la puerta lee las columnas con que decide (la pareja, la situación, el vencimiento, el
-- último rechazo y cuándo se pidió, para el tope) y escribe las del pedido nuevo; el resto lo llenan
-- la base y las puertas que siguen (BD-14: solo lo que usa).
grant select (id, cuenta_id, sistema_origen, sistema_destino, situacion, vence_en, rechazado_en, creado_en)
  on control.pedido_de_acceso to coddvisor_puertas_identidad;
grant insert (id, cuenta_id, sistema_origen, sistema_destino, pidio_cuenta, rol_de_origen, vence_en)
  on control.pedido_de_acceso to coddvisor_puertas_identidad;
grant update (situacion) on control.pedido_de_acceso to coddvisor_puertas_identidad;
grant insert on control.anotacion_del_equipo to coddvisor_puertas_identidad;
grant select (cuenta_id, op_id, tipo, huella, resultado), insert on control.operacion_del_equipo to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- El disparador del ciclo corre con los permisos de quien escribe el pedido (la puerta). El rol de
-- origen solo informa: se lee sin candado y solo las columnas que se usan.
-- ---------------------------------------------------------------------------
grant select (sistema, ofrecible_por_pedido) on control.rol_del_equipo to coddvisor_puertas_identidad;

-- reemplaza: control.pedido_de_acceso_ciclo() (20261218100000_pedidos_de_acceso.sql). Misma firma y mismos errores; el rol de origen, que solo informa, se lee sin candado para que la puerta que escribe el pedido no necesite permiso de bloqueo sobre el catálogo de roles.
create or replace function control.pedido_de_acceso_ciclo() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_rol record;
  v_acceso record;
begin
  if tg_op = 'INSERT' then
    if new.situacion <> 'pendiente_destino' then
      raise exception 'Un pedido de acceso nace pendiente del destino' using errcode = '23514';
    end if;
  else
    if (new.cuenta_id, new.sistema_origen, new.sistema_destino, new.pidio_cuenta, new.vence_en)
       is distinct from (old.cuenta_id, old.sistema_origen, old.sistema_destino, old.pidio_cuenta, old.vence_en) then
      raise exception 'De un pedido de acceso no cambian quién, dónde ni cuándo vence' using errcode = '23514';
    end if;
    if (old.rol_dado is not null and new.rol_dado is distinct from old.rol_dado)
       or (old.decidio_por is not null and new.decidio_por is distinct from old.decidio_por)
       or (old.decidio_en is not null and new.decidio_en is distinct from old.decidio_en)
       or (old.persona_respondio_en is not null and new.persona_respondio_en is distinct from old.persona_respondio_en)
       or (old.rechazado_en is not null and new.rechazado_en is distinct from old.rechazado_en)
       or (old.acceso_id is not null and new.acceso_id is distinct from old.acceso_id) then
      raise exception 'Lo que ya se decidió en un pedido de acceso no cambia' using errcode = '23514';
    end if;
    if new.situacion <> old.situacion and not (
         (old.situacion = 'pendiente_destino' and new.situacion in ('pendiente_persona', 'rechazado_destino', 'vencido', 'cerrado'))
      or (old.situacion = 'pendiente_persona' and new.situacion in ('aceptado', 'rechazado_persona', 'vencido', 'cerrado'))
      or (old.situacion = 'aceptado' and new.situacion = 'cerrado')) then
      raise exception 'Un pedido de acceso no pasa de % a %', old.situacion, new.situacion using errcode = '23514';
    end if;
  end if;

  -- El rol que da el destino: de su sistema, activo y de los que se ofrecen por pedido.
  if new.rol_dado is not null and (tg_op = 'INSERT' or new.rol_dado is distinct from old.rol_dado) then
    select r.estado, r.sistema, r.ofrecible_por_pedido into v_rol
      from control.rol_del_equipo r where r.codigo = new.rol_dado for share;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> new.sistema_destino or not v_rol.ofrecible_por_pedido then
      raise exception 'El rol % no se da por pedido en el sistema %', new.rol_dado, new.sistema_destino using errcode = '23514';
    end if;
  end if;
  -- El rol de origen solo informa, y es del sistema desde donde se pidió.
  if new.rol_de_origen is not null and (tg_op = 'INSERT' or new.rol_de_origen is distinct from old.rol_de_origen) then
    select r.sistema into v_rol from control.rol_del_equipo r where r.codigo = new.rol_de_origen;
    if not found or v_rol.sistema <> new.sistema_origen then
      raise exception 'El rol de origen % no es del sistema %', new.rol_de_origen, new.sistema_origen using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.situacion <> old.situacion then
    if new.situacion = 'aceptado' then
      -- El acceso que da el pedido existe y es de esta persona, de este sistema y de este rol.
      select e.cuenta_id, e.sistema, e.rol_del_equipo, e.origen, e.pedido_id into v_acceso
        from control.equipo_coddvisor e where e.id = new.acceso_id for share;
      if not found or v_acceso.origen <> 'pedido' or v_acceso.pedido_id is distinct from new.id
         or v_acceso.cuenta_id <> new.cuenta_id or v_acceso.sistema <> new.sistema_destino
         or v_acceso.rol_del_equipo is distinct from new.rol_dado then
        raise exception 'El acceso del pedido aceptado no es de esta persona, de este sistema y de este rol, o no nombra a este pedido' using errcode = '23514';
      end if;
    elsif old.situacion <> 'aceptado' and exists (select 1 from control.equipo_coddvisor e where e.pedido_id = new.id) then
      raise exception 'El pedido ya dio un acceso: no se puede cerrar sin aceptarlo' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;
comment on function control.pedido_de_acceso_ciclo() is 'El ciclo del pedido de acceso: nace pendiente del destino, sigue un solo camino, lo decidido no cambia, el rol es de los que se ofrecen por pedido en el sistema destino, y un pedido aceptado nombra al acceso de la misma persona, sistema y rol (23514).';

-- ---------------------------------------------------------------------------
-- La puerta.
-- ---------------------------------------------------------------------------
create function identidad.pedir_acceso(p_op_id uuid, p_cuenta uuid, p_destino text) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
  if v_acceso.origen = 'pedido' or exists (
       select 1 from control.equipo_coddvisor e
       where e.cuenta_id = v_actor and e.sistema = v_origen and e.estado = 'activo' and e.origen = 'pedido'
         and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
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

  v_pedido := nucleo.uuid_nuevo();
  insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pidio_cuenta, rol_de_origen, vence_en)
    values (v_pedido, p_cuenta, v_origen, p_destino, v_actor, v_acceso.rol_del_equipo,
            pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_vencimiento_del_pedido')));
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'pedido', v_actor, p_cuenta, p_destino, v_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'pedir', v_huella, pg_catalog.jsonb_build_object('pedido', v_pedido));
  return v_pedido;
end
$$;
comment on function identidad.pedir_acceso(uuid, uuid, text) is 'Quien administra el equipo de Coddvisor en el sistema en que se abrió pide que una persona del equipo, con su acceso allí, entre también al sistema destino. El origen sale del contexto firmado, no de un parámetro. Sin cadenas (CV102), solo cuentas que existen (CV100) con su acceso en el origen (CV101), no a quien ya tiene acceso (CV103) ni con un pedido abierto (CV104); un rechazo espera sus horas (CV105); hay un tope por día y sistema (CV106); un pedido vencido se marca y se pide de inmediato. Repetir con el mismo op_id da el mismo pedido; con otros datos, CV051. Devuelve el pedido.';

grant execute on function identidad.pedir_acceso(uuid, uuid, text) to coddvisor_app;
select nucleo.preparar_puerta('identidad.pedir_acceso(uuid, uuid, text)');
