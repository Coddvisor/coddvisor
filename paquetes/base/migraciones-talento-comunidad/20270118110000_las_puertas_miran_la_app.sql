-- Las puertas que dan acceso miran la app de códigos (RF-NEG-15; «Estrenar el
-- segundo paso», T10 y T11).
--
-- Invitar, cambiar un rol y reactivar piden una app que ya valga, además del
-- segundo paso de la sesión. Aceptar una invitación pide que la app con que se
-- mandó siga siendo la de quien invitó. Pedir un acceso para el equipo de
-- Coddvisor y aceptarlo en el destino piden lo mismo que invitar, y el pedido vale
-- mientras quien pidió y quien aceptó sigan con esa app (CV108). Quitar un acceso no pide nada: en una
-- emergencia no se espera.
--
-- Quien recibe un pedido prepara su app antes de aceptar: aceptar ya no la anota.
--
-- La lista cerrada de estas puertas está en verificador.ts (PUERTAS_QUE_DAN_ACCESO).
--
-- Errores que suman: CV360 y CV361, de identidad.exigir_app_que_vale.
-- Orden de los candados: el de la app de códigos va después de los integrantes,
-- la operación y el pedido. Quien quita una app toma ese y después sus sesiones.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: identidad.exigir_permiso(text, uuid, boolean, uuid, boolean). Misma firma; lo que da acceso con un permiso grave pide además una app que valga (CV360, CV361). Deja de ser stable: después de esperar el candado tiene que ver lo que quedó.
CREATE OR REPLACE FUNCTION identidad.exigir_permiso(p_permiso text, p_local uuid, p_en_todo boolean, p_sesion uuid, p_da_acceso boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_membresia uuid := identidad.membresia_vigente();
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  -- Primero la membresía: suspendida o de baja, el negocio ya no es suyo.
  if v_membresia is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not identidad.tiene_permiso(p_permiso, null) or (p_en_todo and not identidad.tiene_permiso_en_todo(p_permiso)) then
    raise exception 'La cuenta no tiene el permiso %', p_permiso using errcode = 'CV044';
  end if;
  if p_local is not null and not identidad.tiene_permiso(p_permiso, p_local) then
    raise exception 'Ese local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if p_da_acceso and exists (select 1 from identidad.permiso p where p.codigo = p_permiso and p.es_grave and p.estado = 'activo') then
    -- Con una app que espera, pedirle un código no sirve: se le dice desde cuándo.
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
    if (identidad.app_de(v_cuenta)).situacion = 'espera' then
      perform identidad.exigir_app_que_vale(v_cuenta);
    end if;
    -- Si la espera terminó justo ahora, el código se pide igual.
    if not identidad.segundo_paso_vigente(p_sesion) then
      raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
    end if;
    perform identidad.exigir_app_que_vale(v_cuenta);
  end if;
  return v_membresia;
end
$function$;
comment on function identidad.exigir_permiso(text, uuid, boolean, uuid, boolean) is 'La pregunta del permiso, para las puertas de identidad y de los módulos que la usan; la aplicación no la ejecuta. Sin membresía vigente, CV090; sin el permiso (o sin él en todo el negocio, si se pide), CV044; con el permiso solo en otro local, CV043; para lo que da acceso con un permiso grave, con una app de códigos que todavía espera, CV361, sin el segundo paso de la sesión, CV088, y sin una app que sirva, CV360. Devuelve la membresía de quien actúa.';

create function identidad.dio_con_una_app_que_sirve(p_cuenta uuid, p_en timestamptz)
 returns boolean
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
begin
  if p_cuenta is null or p_en is null then
    return false;
  end if;
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || p_cuenta::text, 0));
  -- La que valía en ese momento y sigue viva. Si se quitó y hay otra, la otra vale desde después.
  return (select a.situacion = 'vale' and a.vale_desde <= p_en from identidad.app_de(p_cuenta) a);
end
$function$;
comment on function identidad.dio_con_una_app_que_sirve(uuid, timestamptz) is 'Si la app de códigos con que esa cuenta invitó, pidió o aceptó en ese momento sigue siendo la suya. Lo que se dio con una app que después se quitó ya no da acceso. Toma compartido el candado de esa app.';
revoke execute on function identidad.dio_con_una_app_que_sirve(uuid, timestamptz) from public;
grant execute on function identidad.dio_con_una_app_que_sirve(uuid, timestamptz) to coddvisor_puertas_identidad;

create function identidad.invito_con_una_app_que_sirve(p_membresia uuid, p_invito_en timestamptz)
 returns boolean
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
begin
  return identidad.dio_con_una_app_que_sirve(
    (select m.cuenta_id from identidad.membresia m where m.tenant_id = nucleo.tenant_actual() and m.id = p_membresia),
    p_invito_en);
end
$function$;
comment on function identidad.invito_con_una_app_que_sirve(uuid, timestamptz) is 'Si la app de códigos con que esa persona invitó en ese momento sigue siendo la suya (identidad.dio_con_una_app_que_sirve). Una invitación mandada con una app que después se quitó no da acceso.';
revoke execute on function identidad.invito_con_una_app_que_sirve(uuid, timestamptz) from public;
grant execute on function identidad.invito_con_una_app_que_sirve(uuid, timestamptz) to coddvisor_puertas_identidad;

-- reemplaza: identidad.aceptar_invitacion(uuid, text). Misma firma y mismos errores; suma que la app con que se invitó siga siendo la de quien invitó (CV085).
CREATE OR REPLACE FUNCTION identidad.aceptar_invitacion(p_negocio uuid, p_token_resumen text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_membresia identidad.membresia;
  v_id uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Aceptar una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Primero la persona, sin esperar: si otra operación la tiene (olvidarla, el
  -- trabajo anonimizar_vencidos), «intente de nuevo» antes de trabar el negocio,
  -- para que suspender o invitar en ese negocio no esperen por ella.
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0)) then
    raise exception 'La persona está ocupada en otra operación' using errcode = '55P03';
  end if;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo'
    for update of i;
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  -- Repetida por la misma cuenta: la misma membresía, si sigue activa. Si ya no
  -- (suspendida o de baja), el enlace ya no vale y el negocio no queda abierto.
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    if exists (select 1 from identidad.membresia m
               where m.tenant_id = p_negocio and m.id = v_invitacion.membresia_id
                 and m.situacion = 'activa' and m.estado = 'activo') then
      return v_invitacion.membresia_id;
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  -- Con el candado tomado, el reloj: la invitación pudo vencer mientras se esperaba.
  if v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  if v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta and c.estado = 'activo') then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  end if;
  -- Quien invitó tiene que poder dar ese acceso todavía: suspendido, de baja o
  -- con otro rol, su enlace ya no vale.
  if not identidad.puede_dar(v_invitacion.invito_membresia_id, v_invitacion.rol_codigo,
                              v_invitacion.establecimiento_id) then
    raise exception 'Quien invitó ya no da ese rol' using errcode = 'CV085';
  end if;
  if not identidad.invito_con_una_app_que_sirve(v_invitacion.invito_membresia_id, v_invitacion.creado_en) then
    raise exception 'La app de códigos con que se invitó ya no es de quien invitó' using errcode = 'CV085';
  end if;
  -- El plan pudo cambiar desde que se invitó: el tope otra vez, con el candado
  -- tomado (esta invitación ya cuenta: pasa de pendiente a membresía).
  perform identidad.revisar_tope(0);

  select m.* into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.cuenta_id = v_cuenta and m.estado <> 'eliminado' for update;
  if found then
    if v_membresia.situacion <> 'de_baja' then
      raise exception 'La cuenta ya es integrante del negocio' using errcode = 'CV091';
    end if;
    -- Quien estuvo de baja vuelve con la misma membresía y el rol nuevo.
    v_id := v_membresia.id;
    update identidad.membresia set situacion = 'activa' where tenant_id = p_negocio and id = v_id;
  else
    v_id := nucleo.uuid_nuevo();
    insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
      values (p_negocio, v_id, v_cuenta, false, 'activa');
  end if;
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (p_negocio, nucleo.uuid_nuevo(), v_id, v_invitacion.rol_codigo, v_invitacion.establecimiento_id);
  update identidad.invitacion set situacion = 'aceptada', correo = null, aceptada_por = v_cuenta, membresia_id = v_id
    where tenant_id = p_negocio and id = v_invitacion.id;
  perform identidad.olvidar_correo_de_invitacion(v_invitacion.id, 'aceptada');
  return v_id;
end
$function$;

-- reemplaza: identidad.ver_invitacion(uuid, text). Misma firma y mismos errores; no muestra como vigente la que ya no se puede aceptar (CV085).
CREATE OR REPLACE FUNCTION identidad.ver_invitacion(p_negocio uuid, p_token_resumen text)
 RETURNS TABLE(negocio text, rol_codigo text, rol_clave text, local text, vence_en timestamp with time zone, situacion text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_negocio text;
  v_rol_clave text;
  v_local text;
  v_situacion text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Ver una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  -- Se abre el negocio de la invitación solo para mirarla, y se cierra antes de entregar.
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo';
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    v_situacion := 'aceptada';
  elsif v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.now() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  elsif v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta) then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  elsif not identidad.invito_con_una_app_que_sirve(v_invitacion.invito_membresia_id, v_invitacion.creado_en) then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  else
    v_situacion := 'pendiente';
  end if;
  select t.nombre into v_negocio from nucleo.tenant t where t.id = p_negocio;
  select r.clave_de_texto into v_rol_clave from identidad.rol r where r.codigo = v_invitacion.rol_codigo;
  select l.nombre into v_local from nucleo.establecimiento l
    where l.tenant_id = p_negocio and l.id = v_invitacion.establecimiento_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return query select v_negocio, v_invitacion.rol_codigo, v_rol_clave, v_local, v_invitacion.vence_en, v_situacion;
end
$function$;

-- reemplaza: identidad.pedir_acceso(uuid, uuid, text). Misma firma; quien pide tiene una app que vale (CV360, CV361).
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

-- Decidir y responder leen quién pidió, quién aceptó y cuándo (BD-14: solo esas columnas).
grant select (pedido_por, creado_en, decidio_por, decidio_en) on control.pedido_de_acceso to coddvisor_puertas_identidad;

-- reemplaza: identidad.decidir_pedido(uuid, uuid, boolean, text). Misma firma; quien acepta tiene una app que vale (CV360, CV361). Rechazar no la pide.
CREATE OR REPLACE FUNCTION identidad.decidir_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_rol text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  select p.cuenta_id, p.situacion, p.vence_en, p.pedido_por, p.creado_en into v_pedido from control.pedido_de_acceso p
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
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = p_rol;
    if p_rol is null or not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_sistema or not v_rol.es_ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    perform identidad.exigir_app_que_vale(v_actor);
    -- Un pedido hecho con una app que después se quitó no da acceso: se pide otra vez.
    if not identidad.dio_con_una_app_que_sirve(v_pedido.pedido_por, v_pedido.creado_en) then
      raise exception 'La app de códigos con que se pidió ya no es de quien pidió' using errcode = 'CV108';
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
$function$;

-- reemplaza: identidad.responder_pedido(uuid, uuid, boolean, uuid, text). Misma firma; aceptar ya no anota la app: sin una que haya dado su primer código, CV111 o CV112, aunque llegue el secreto, que ya no se usa.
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
  -- Los candados, siempre en este orden: la persona y luego la pareja persona-destino.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_cuenta::text || '|' || v_pedido.sistema_destino, 0));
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
    if identidad.es_del_equipo_en(v_cuenta, v_pedido.sistema_destino) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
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
    -- Quien pidió y quien aceptó en el destino siguen con la app con que lo hicieron.
    if not identidad.dio_con_una_app_que_sirve(v_pedido.pedido_por, v_pedido.creado_en)
       or not identidad.dio_con_una_app_que_sirve(v_pedido.decidio_por, v_pedido.decidio_en) then
      raise exception 'La app de códigos con que se pidió o se aceptó este acceso ya no es de esa persona' using errcode = 'CV108';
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
$function$;
comment on function identidad.responder_pedido(uuid, uuid, boolean, uuid, text) is 'La persona del equipo a quien se le pidió el acceso, con su cuenta abierta y sin negocio, acepta o rechaza el pedido que el destino ya aceptó. Aceptar pide su app de códigos con su primer código dado (sin ninguna, CV111; sin confirmar, CV112) y el código de esta sesión (CV088); el secreto que llega ya no se usa (RF-NEG-15). Se vuelve a mirar que siga con su acceso en el origen (CV101), que no haya entrado ya al destino (CV103) y que el rol elegido siga rigiendo (CV110); crea su acceso por pedido con ese rol y anota la respuesta. Para otra persona el pedido no existe (CV107); uno que no espera su respuesta es CV108 y uno vencido, CV109. Repetir con el mismo op_id da lo mismo; con otros datos, CV051. Devuelve la situación nueva del pedido.';

-- Lo que dicen estas puertas, con la app que ahora miran.
comment on function identidad.invitar(uuid, uuid, text, text, uuid) is 'La cuenta con identidad.invitar en el negocio abierto, con su segundo paso en esta sesión (CV088), invita un correo con un rol que puede dar (CV087, CV089) y su local si lo pide (22023). Frena a quien ya es integrante o ya está invitado (CV091) y el tope de integrantes del plan (CV084). Anota el alta permitida del correo hasta que venza. Devuelve el token del enlace, que la base deriva del op_id con su secreto (identidad.token_de_invitacion) y guarda solo resumido. El mismo op_id, a la vez o después (aunque ya se haya aceptado o cancelado), devuelve lo mismo, con el mismo enlace; con otros datos, CV051 mientras la invitación está pendiente. Ya vaciada (aceptada, cancelada o vencida), su huella no lleva el correo: el mismo op_id con otro correo y el mismo rol y local devuelve la invitación original y no invita a nadie (el precio de no guardar el correo). Su app de códigos tiene que valer: sin ninguna, CV360; en su espera, CV361, con el día en el detalle (RF-NEG-15).';
comment on function identidad.cambiar_rol(uuid, uuid, uuid, integer, text, uuid) is 'La cuenta con identidad.administrar, con su segundo paso en esta sesión (CV088), le da a otro integrante un rol que puede dar (CV087, CV089) en lugar del que tenía, sobre la versión que vio (CV057). Nunca la propia ni la del principal; a otro dueño, solo el principal (revisar_sobre). Devuelve la versión nueva de la membresía. El mismo op_id devuelve lo mismo. Su app de códigos tiene que valer: sin ninguna, CV360; en su espera, CV361, con el día en el detalle (RF-NEG-15).';
comment on function identidad.cambiar_situacion(uuid, uuid, uuid, integer, text) is 'La cuenta con identidad.administrar suspende, reactiva (solo a quien está suspendido) o da de baja a otro integrante, sobre la versión que vio (CV057). Suspender y dar de baja no piden el segundo paso y cancelan sus invitaciones pendientes; reactivar pide el segundo paso (CV088) y cuenta en el tope del plan (CV084). Dar de baja archiva sus roles; a quien está de baja no se lo reactiva: se le invita otra vez (CV092 con de_baja en el detalle). Nunca la propia ni la del principal; a otro dueño, solo el principal. Un paso que no está en la lista es CV092. Vale desde el pedido siguiente: el portero revisa la membresía en cada uno. Devuelve la versión nueva. Para reactivar, su app de códigos tiene que valer: sin ninguna, CV360; en su espera, CV361 (RF-NEG-15). Suspender y dar de baja no la miran.';
comment on function identidad.pedir_acceso(uuid, uuid, text) is 'Quien administra el equipo de Coddvisor en el sistema en que se abrió pide que una persona del equipo, con su acceso allí, entre también al sistema destino. El origen sale del contexto firmado, no de un parámetro. Sin cadenas (CV102), solo cuentas que existen (CV100) con su acceso en el origen (CV101), no a quien ya tiene acceso (CV103) ni con un pedido abierto (CV104); un rechazo espera sus horas (CV105); hay un tope por día y sistema (CV106); un pedido vencido se marca y se pide de inmediato. Repetir con el mismo op_id da el mismo pedido; con otros datos, CV051. Devuelve el pedido. Su app de códigos tiene que valer: sin ninguna, CV360; en su espera, CV361, con el día en el detalle (RF-NEG-15).';
comment on function identidad.decidir_pedido(uuid, uuid, boolean, text) is 'Quien administra el equipo de Coddvisor en el sistema destino de un pedido, con su segundo paso, lo acepta eligiendo el rol (solo uno que se ofrezca por pedido en este sistema y rija hoy, con sus partes: CV110; y mientras la cuenta siga activa, CV100, y no tenga ya acceso en este sistema, CV103) o lo rechaza. Aceptar deja el pedido esperando a la persona; rechazar inicia la espera de 24 horas. Para quien administra otro sistema el pedido no existe (CV107); uno ya decidido es CV108 y uno vencido, CV109. Repetir con el mismo op_id da lo mismo; con otros datos, CV051. Devuelve la situación nueva del pedido. Para aceptar, su app de códigos tiene que valer (CV360, CV361) y la de quien pidió seguir siendo la suya (CV108) (RF-NEG-15). Rechazar no mira ninguna.';
comment on function identidad.aceptar_invitacion(uuid, text) is 'La cuenta abierta acepta la invitación de su enlace, si sigue pendiente y vigente al reloj (CV085), es para su correo (CV086), quien invitó sigue activo y todavía da ese rol con identidad.invitar en ese local (identidad.puede_dar; si no, CV085) y el plan la admite (CV084): nace su membresía activa con el rol y el local de la invitación, o vuelve la suya si estaba de baja (si está activa o suspendida, CV091). Vacía el correo de la invitación, el de su alta (aceptada:<id>) y la huella de invitar. Repetirla con la misma cuenta devuelve la misma membresía si sigue activa; si no, CV085 sin dejar el negocio abierto. Prueba primero el candado de la persona sin esperar (55P03 si está ocupado: «intente de nuevo»). Deja abierto ese negocio, como abrir_negocio; el portero lo revisa otra vez en cada pedido. La app de códigos con que se invitó tiene que seguir siendo la de quien invitó; si no, CV085 (RF-NEG-15).';
comment on function identidad.ver_invitacion(uuid, text) is 'La cuenta abierta (sin negocio) mira la invitación de su enlace: el nombre del negocio, el rol, el local y hasta cuándo vale. No existe, CV090; venció, se canceló o la usó otra cuenta, CV085; es para otro correo, CV086. No deja el negocio abierto. La app de códigos con que se invitó tiene que seguir siendo la de quien invitó; si no, CV085 (RF-NEG-15).';
