-- La puerta decidir_pedido (T9 de arquitectura/funciones/2026-12-10-acceso-entre-sistemas;
-- RF-NEG-12). Se apoya en 20261219110000_pedir_acceso.sql. Solo agrega una función, permisos
-- por columna y reemplaza un disparador (más abajo, con su marca).
--
--   * identidad.decidir_pedido(op_id, pedido, acepta, rol): quien administra el equipo en el
--     sistema destino del pedido (parte «accesos» de equipo_puede, con su segundo paso: sin él
--     el portero no lo abre) acepta el pedido eligiendo el rol, o lo rechaza. Al aceptar, el
--     pedido pasa a esperar a la persona (pendiente_persona) con el rol que eligió el destino;
--     el rol del origen no viaja. Al rechazar, queda rechazado por el destino, con su fecha, y
--     la espera de 24 horas corre desde ahí. Cada decisión queda anotada con quién y cuándo.
--   * El rol que se elige tiene que ser del sistema destino, estar activo y ofrecerse por pedido
--     (administra no): sin cadenas, en el segundo lugar; el primero es pedir_acceso.
--   * Repetir con el mismo op_id da la misma respuesta.
--   * Candados, en el orden de la revisión de T8: la operación, la pareja persona-destino (el
--     mismo texto que pedir_acceso) y por último la fila del pedido.
--   * Al aceptar, la puerta repite lo que pedir_acceso mira de la persona: que su cuenta siga
--     activa (CV100) y que no tenga ya acceso en el destino (CV103); rechazar no lo pide.
--   * El rol que se elige tiene que regir hoy: activo, del destino, que se ofrezca por pedido, con
--     su vigencia a la hora del reloj y con al menos una parte vigente, como lo mira equipo_puede.
--   * El disparador del ciclo del pedido ya no toma candado de fila sobre el catálogo de roles al
--     guardar el rol dado: la puerta no tiene permiso de bloqueo sobre él (BD-14). En su lugar, la
--     puerta toma un candado compartido por rol (de aviso, de transacción) y un disparador del
--     catálogo toma el exclusivo antes de cambiar si un rol se ofrece, su estado, su sistema o su
--     vigencia: un cambio del catálogo espera a las decisiones en curso, y una decisión que llega
--     después lee el rol ya cambiado (CV110). Y si el rol deja de regir, el mismo disparador cierra los
--     pedidos que esperaban a la persona con ese rol: así un pedido no queda sin salida.
--
-- Errores (los mapea a texto T17): CV052 no es del equipo con ese permiso, CV051 op_id con otros
-- datos, CV100 la cuenta ya no está activa, CV103 ya tiene acceso en el destino, CV107 el pedido
-- no existe para este sistema, CV108 el pedido ya no espera al destino, CV109 el pedido venció,
-- CV110 el rol no se ofrece por pedido o falta; 22004 falta un dato.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- El disparador nuevo toma un candado sobre el catálogo de roles: se traba al empezar, como en las
-- migraciones anteriores. Solo espera a quien lo esté cambiando (una migración); leer no estorba.
lock table control.rol_del_equipo in share row exclusive mode;

-- ---------------------------------------------------------------------------
-- Lo que la puerta escribe del pedido (BD-14: solo lo que usa).
-- ---------------------------------------------------------------------------
grant update (rol_dado, decidio_por, decidio_en, rechazado_en) on control.pedido_de_acceso to coddvisor_puertas_identidad;

-- reemplaza: control.pedido_de_acceso_ciclo() (20261219110000_pedir_acceso.sql). Misma firma y mismos errores; el rol dado, que elige el destino, también se lee sin candado: la puerta que decide no tiene permiso de bloqueo sobre el catálogo de roles.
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
      from control.rol_del_equipo r where r.codigo = new.rol_dado;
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
-- El catálogo de roles espera a las decisiones en curso (candado de aviso por rol).
-- ---------------------------------------------------------------------------
create function control.rol_del_equipo_espera_decisiones() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.equipo.rol|' || old.codigo, 0));
  -- Si el rol deja de regir, los pedidos que esperaban a la persona con ese rol se cierran: ya no se
  -- podrían cumplir, y quedarían sin salida hasta vencer (la persona aún puede rechazarlos).
  if not (new.ofrecible_por_pedido and new.estado = 'activo' and new.sistema = old.sistema
          and new.vigente_desde <= pg_catalog.now()
          and (new.vigente_hasta is null or pg_catalog.now() < new.vigente_hasta)) then
    update control.pedido_de_acceso set situacion = 'cerrado'
      where rol_dado = old.codigo and situacion = 'pendiente_persona';
  end if;
  return new;
end
$$;
comment on function control.rol_del_equipo_espera_decisiones() is 'Antes de cambiar si un rol se ofrece por pedido, su estado, su sistema o su vigencia, toma el candado exclusivo de aviso de ese rol: espera a las decisiones de pedidos en curso, que toman el compartido (identidad.decidir_pedido). Si el rol deja de regir, cierra los pedidos que esperaban a la persona con ese rol.';
create trigger espera_decisiones
  before update of ofrecible_por_pedido, estado, sistema, vigente_desde, vigente_hasta on control.rol_del_equipo
  for each row execute function control.rol_del_equipo_espera_decisiones();
alter table control.rol_del_equipo enable always trigger espera_decisiones;

-- ---------------------------------------------------------------------------
-- La puerta.
-- ---------------------------------------------------------------------------
create function identidad.decidir_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_rol text) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text;
  v_hecha record;
  v_pedido record;
  v_rol record;
  v_hacia text;
begin
  if v_actor is null or v_sistema is null or not identidad.equipo_puede('accesos') then
    raise exception 'Solo quien administra el equipo de Coddvisor en este sistema, con su segundo paso, decide pedidos' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_pedido is null or p_acepta is null then
    raise exception 'Decidir un pedido pide su op_id, el pedido y si se acepta' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_actor::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'pedido', p_pedido, 'acepta', p_acepta, 'rol', p_rol, 'sistema', v_sistema));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_actor and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'decidir' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_hecha.resultado ->> 'situacion';
  end if;

  -- El pedido tiene que ser de este sistema: para quien administra otro, no existe.
  select p.cuenta_id into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.sistema_destino = v_sistema;
  if not found then
    raise exception 'El pedido no existe para este sistema' using errcode = 'CV107';
  end if;
  -- Mismo candado de la pareja que pedir_acceso, y después la fila.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_pedido.cuenta_id::text || '|' || v_sistema, 0));
  select p.cuenta_id, p.situacion, p.vence_en into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.sistema_destino = v_sistema for update;
  if v_pedido.situacion <> 'pendiente_destino' then
    raise exception 'El pedido ya no espera la decisión de este sistema' using errcode = 'CV108';
  end if;
  if v_pedido.vence_en <= pg_catalog.now() then
    raise exception 'El pedido venció: hay que pedirlo de nuevo' using errcode = 'CV109';
  end if;

  if p_acepta then
    -- Lo que pedir_acceso miró de la persona, se mira otra vez: pudo cambiar desde que se pidió.
    if not exists (select 1 from control.cuenta c where c.id = v_pedido.cuenta_id and c.estado = 'activo' and c.situacion = 'activa') then
      raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
    end if;
    if identidad.es_del_equipo_en(v_pedido.cuenta_id, v_sistema) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
    end if;
    -- El rol lo elige el destino, entre los que se ofrecen por pedido en este sistema y rigen hoy.
    -- El candado de aviso del rol va primero: el catálogo no lo cambia a mitad de la decisión.
    if p_rol is not null then
      perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || p_rol, 0));
    end if;
    select r.estado, r.sistema, r.ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = p_rol;
    if p_rol is null or not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_sistema or not v_rol.ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    v_hacia := 'pendiente_persona';
    update control.pedido_de_acceso set situacion = v_hacia, rol_dado = p_rol, decidio_por = v_actor, decidio_en = pg_catalog.now()
      where id = p_pedido;
  else
    v_hacia := 'rechazado_destino';
    update control.pedido_de_acceso set situacion = v_hacia, decidio_por = v_actor, decidio_en = pg_catalog.now(), rechazado_en = pg_catalog.now()
      where id = p_pedido;
  end if;
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'decision_destino', v_actor, v_pedido.cuenta_id, v_sistema, p_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'decidir', v_huella, pg_catalog.jsonb_build_object('situacion', v_hacia));
  return v_hacia;
end
$$;
comment on function identidad.decidir_pedido(uuid, uuid, boolean, text) is 'Quien administra el equipo de Coddvisor en el sistema destino de un pedido, con su segundo paso, lo acepta eligiendo el rol (solo uno que se ofrezca por pedido en este sistema y rija hoy, con sus partes: CV110; y mientras la cuenta siga activa, CV100, y no tenga ya acceso en este sistema, CV103) o lo rechaza. Aceptar deja el pedido esperando a la persona; rechazar inicia la espera de 24 horas. Para quien administra otro sistema el pedido no existe (CV107); uno ya decidido es CV108 y uno vencido, CV109. Repetir con el mismo op_id da lo mismo; con otros datos, CV051. Devuelve la situación nueva del pedido.';

grant execute on function identidad.decidir_pedido(uuid, uuid, boolean, text) to coddvisor_app;
select nucleo.preparar_puerta('identidad.decidir_pedido(uuid, uuid, boolean, text)');
