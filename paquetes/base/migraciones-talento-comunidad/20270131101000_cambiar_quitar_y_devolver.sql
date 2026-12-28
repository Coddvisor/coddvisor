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
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'quitar', v_huella, '{}'::jsonb);
end
$$;
comment on function identidad.quitar_del_equipo(uuid, uuid) is 'Le quita a una persona su acceso al equipo en el sistema abierto, sobre el lugar que se vio: vale desde su pedido siguiente, también con el panel abierto (RF-TAL-52). Su cuenta no cambia y nada se borra. Lo hace quien ve quiénes son del equipo (CV052), sin código. Si no está, CV470; uno mismo, CV471; del piso, CV472; ya cambió, CV466. Repetir con el mismo op_id no cambia nada.';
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
