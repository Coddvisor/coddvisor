-- La puerta responder_pedido (T10 de arquitectura/funciones/2026-12-10-acceso-entre-sistemas;
-- RF-NEG-12). Se apoya en 20261219120000_decidir_pedido.sql. Agrega una función y permisos por
-- columna, y reemplaza dos disparadores con la misma firma (más abajo, con su marca).
--
--   * identidad.responder_pedido(op_id, pedido, acepta, sesion, secreto_cifrado): la persona del
--     equipo a quien se le pidió el acceso, abierta por el portero de la persona (sin negocio),
--     acepta o rechaza el pedido que el destino ya aceptó. Sin su aceptación no entra.
--   * Aceptar pide el segundo paso (decisión 9 del plan): si la persona ya usa su app de códigos,
--     tiene que haber dado el código en esa sesión (CV088); si no la tiene, la anota al aceptar
--     (el secreto cifrado, pendiente de confirmar) y sin él no se acepta (CV111). Rechazar no lo pide.
--   * Al aceptar se vuelve a mirar todo lo que pudo cambiar desde que se pidió: que la persona siga
--     con su acceso en el origen (CV101), que no haya entrado ya al destino (CV103) y que el rol que
--     eligió el destino siga rigiendo (CV110). Después se crea su acceso por pedido, con ese rol y
--     no con el del origen, y el pedido pasa a aceptado con su acceso. Cada respuesta queda anotada.
--   * Candados, en el orden que fijó la revisión de T8 y lo confirmó la de T10: la operación, la persona
--     (el mismo candado que el disparador del rol vigente), la pareja persona-destino (el mismo texto que
--     pedir_acceso y decidir_pedido), el candado compartido de aviso del rol dado y por último la fila del
--     pedido. El disparador del catálogo toma el del rol y después actualiza los pedidos: el mismo orden.
--   * Los disparadores que escriben el acceso (el del rol activo y el del ciclo del pedido) ya no piden
--     candado de fila sobre el catálogo de roles ni sobre la fila del acceso cuando lo escribe esta
--     puerta, que no tiene permiso de bloqueo (BD-14): lo suple el candado de aviso por rol.
--
-- Errores (los mapea a texto T17): CV052 no es la persona con su cuenta abierta, CV051 op_id con otros
-- datos, CV056 su app de códigos está bloqueada un rato, CV088 falta el código de la sesión, CV100 su
-- cuenta ya no está activa, CV112 tiene una app anotada sin confirmar (hay que confirmarla con un código), CV101 ya no tiene su acceso en el origen, CV103 ya tiene
-- acceso en el destino, CV107 el pedido no existe para esta persona, CV108 el pedido ya no espera su
-- respuesta, CV109 venció, CV110 el rol ya no se da por pedido, CV111 falta anotar su app de códigos;
-- 22004 falta un dato.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- Lo que la puerta escribe (BD-14: solo lo que usa).
-- ---------------------------------------------------------------------------
grant insert (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
  on control.equipo_coddvisor to coddvisor_puertas_identidad;
grant select (rol_dado) on control.pedido_de_acceso to coddvisor_puertas_identidad;
grant update (acceso_id, persona_respondio_en) on control.pedido_de_acceso to coddvisor_puertas_identidad;

-- reemplaza: control.equipo_con_rol_activo() (20261218090000_acceso_entre_sistemas.sql). Misma firma y mismos errores; un acceso por pedido lee el rol sin candado de fila (lo suple el candado de aviso por rol), porque la puerta que lo escribe no tiene permiso de bloqueo sobre el catálogo de roles.
create or replace function control.equipo_con_rol_activo() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_estado text;
  v_sistema text;
  v_ofrecible boolean;
begin
  if new.estado <> 'activo' then
    return new;
  end if;
  if new.origen = 'pedido' then
    -- El acceso por pedido lo escribe una puerta sin permiso de bloqueo sobre el catálogo: lee el rol sin
    -- candado de fila, y el candado de aviso por rol (compartido en la puerta, exclusivo en el catálogo)
    -- hace que el catálogo espere a esta transacción.
    select r.estado, r.sistema, r.ofrecible_por_pedido into v_estado, v_sistema, v_ofrecible
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo;
  else
    select r.estado, r.sistema, r.ofrecible_por_pedido into v_estado, v_sistema, v_ofrecible
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo for share;
  end if;
  if not found or v_estado <> 'activo' or v_sistema <> new.sistema then
    raise exception 'El rol % del equipo no está activo en el catálogo o no es del sistema %', new.rol_del_equipo, new.sistema using errcode = '23514';
  end if;
  if new.origen = 'pedido' and not v_ofrecible then
    raise exception 'El rol % del equipo no se da por pedido de acceso', new.rol_del_equipo using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function control.equipo_con_rol_activo() is 'Una persona del equipo activa tiene un rol activo del catálogo y de su sistema, y un pedido solo da un rol que se ofrece por pedido de acceso (23514).';

-- reemplaza: control.pedido_de_acceso_ciclo() (20261219120000_decidir_pedido.sql). Misma firma y mismos errores; el acceso de un pedido aceptado se lee sin candado de fila: lo escribió esta misma transacción, y la puerta no tiene permiso de bloqueo sobre la tabla del equipo.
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
        from control.equipo_coddvisor e where e.id = new.acceso_id;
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
create function identidad.responder_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_sesion uuid, p_secreto_cifrado text) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
  -- Los candados, siempre en este orden: la persona y luego la pareja persona-destino.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_cuenta::text || '|' || v_pedido.sistema_destino, 0));
  -- Luego el candado de aviso del rol dado, antes que la fila del pedido: el disparador del catálogo toma el
  -- exclusivo del rol y después actualiza esos pedidos, así que el orden es el mismo y no se interbloquean.
  if v_pedido.rol_dado is not null then
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || v_pedido.rol_dado, 0));
  end if;
  select p.sistema_origen, p.sistema_destino, p.situacion, p.vence_en, p.rol_dado into v_pedido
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
    if identidad.es_del_equipo_en(v_cuenta, v_pedido.sistema_destino) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
    end if;
    -- El segundo paso: con su app, el código de esta sesión; sin ella, la anota ahora.
    select * into v_app from identidad.mi_segundo_paso();
    if v_app.situacion = 'activo' then
      if v_app.bloqueada then
        raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
      end if;
      if not identidad.segundo_paso_vigente(p_sesion) then
        raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
      end if;
    elsif v_app.situacion = 'pendiente' then
      -- Una app anotada y sin confirmar no se reemplaza al aceptar: antes se confirma con su código.
      raise exception 'Confirme primero su app de códigos con un código' using errcode = 'CV112';
    else
      if p_secreto_cifrado is null or p_secreto_cifrado !~ '[^[:space:]]' then
        raise exception 'Para aceptar, anote primero su app de códigos' using errcode = 'CV111';
      end if;
      perform identidad.anotar_mi_segundo_paso(p_secreto_cifrado);
    end if;
    -- El rol que eligió el destino tiene que regir todavía (su candado de aviso ya se tomó arriba).
    select r.estado, r.sistema, r.ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = v_pedido.rol_dado;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_pedido.sistema_destino or not v_rol.ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol ya no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    v_acceso := nucleo.uuid_nuevo();
    insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
      values (v_acceso, v_cuenta, v_pedido.rol_dado, pg_catalog.now(), v_pedido.sistema_destino, 'pedido', p_pedido);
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
$$;
comment on function identidad.responder_pedido(uuid, uuid, boolean, uuid, text) is 'La persona del equipo a quien se le pidió el acceso, con su cuenta abierta y sin negocio, acepta o rechaza el pedido que el destino ya aceptó. Aceptar pide el segundo paso: con su app, el código de esta sesión (CV088); sin ella, la anota al aceptar (CV111). Se vuelve a mirar que siga con su acceso en el origen (CV101), que no haya entrado ya al destino (CV103) y que el rol elegido siga rigiendo (CV110); crea su acceso por pedido con ese rol y anota la respuesta. Para otra persona el pedido no existe (CV107); uno que no espera su respuesta es CV108 y uno vencido, CV109. Repetir con el mismo op_id da lo mismo; con otros datos, CV051. Devuelve la situación nueva del pedido.';

grant execute on function identidad.responder_pedido(uuid, uuid, boolean, uuid, text) to coddvisor_app;
select nucleo.preparar_puerta('identidad.responder_pedido(uuid, uuid, boolean, uuid, text)');
