-- El nombre con que se muestra a cada persona del equipo de Coddvisor (RF-TAL-52,
-- RF-TAL-25; R44 de Talento, T10).
--
--   * identidad.corregir_nombre_del_equipo: quien administra corrige cómo se muestra a
--     una persona, también a sí misma y a quien es del piso. No toca su cuenta. El
--     anterior queda en control.nombre_del_equipo, y el historial nombra a los dos por
--     su id. La primera vez, el anterior es el de su cuenta: se copia, para que quede.
--   * Las dos lecturas del panel que hoy nombran a alguien (quiénes lo ven y lo
--     anotado) muestran ese nombre.
--   * La última vez de una persona es la de mientras era del equipo, en cualquiera de
--     sus lugares: cambiarle el rol abre otro lugar, y no por eso dejó de entrar.
--
-- El orden de los candados: la operación, la persona y su lugar en el equipo.
--
-- Errores propios: CV470 esa persona no está en el equipo de este sistema. Usa además
-- CV051, CV052, CV100, CV466 y 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.trabar_a_quien_se_mueve(p_actor uuid, p_cuenta uuid) returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  -- Primero a la persona, el candado que toma olvidarla; después su lugar y el de quien la mueve,
  -- siempre en el mismo orden: dos que se quitan una a la otra van en fila, y la segunda ya no puede.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || p_cuenta::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(k.clave)
    from (select distinct pg_catalog.hashtext('control.equipo_coddvisor|' || c::text) as clave
            from pg_catalog.unnest(array[p_actor, p_cuenta]) c order by 1) k;
end
$$;
comment on function identidad.trabar_a_quien_se_mueve(uuid, uuid) is 'Los candados de mover a una persona del equipo: el de la persona, y el del lugar de ella y de quien la mueve, siempre en el mismo orden. Después se vuelve a mirar si quien la mueve todavía puede (RF-TAL-52).';
revoke execute on function identidad.trabar_a_quien_se_mueve(uuid, uuid) from public;
grant execute on function identidad.trabar_a_quien_se_mueve(uuid, uuid) to coddvisor_puertas_identidad;

create function identidad.corregir_nombre_del_equipo(p_op_id uuid, p_lugar uuid, p_nombre_visto uuid, p_nombre text) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_nombre text;
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'corregir_nombre', nucleo.equipo_sistema_actual(), 'lugar', p_lugar, 'visto', p_nombre_visto));
  v_hecha jsonb;
  v_cuenta uuid;
  v_de_su_cuenta text;
  v_vigente record;
  v_ahora timestamptz;
  v_id uuid;
  v_puesto record;
begin
  perform identidad.revisar_quienes();
  v_nombre := identidad.nombre_del_equipo_en_limpio(p_nombre);
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'corregir_nombre', v_huella);
  if v_hecha is not null then
    v_id := (v_hecha ->> 'nombre')::uuid;
    -- La huella no lleva el nombre: se compara con el que quedó, mientras no se haya vaciado.
    if exists (select 1 from control.nombre_del_equipo n where n.id = v_id and n.nombre <> v_nombre) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_id;
  end if;
  select e.cuenta_id into v_cuenta from control.equipo_coddvisor e
    where e.id = p_lugar and e.sistema = v_sistema and e.estado = 'activo';
  if not found then
    raise exception 'Esa persona no está en el equipo de este sistema' using errcode = 'CV470';
  end if;
  perform identidad.trabar_a_quien_se_mueve(v_actor, v_cuenta);
  perform identidad.revisar_quienes();
  -- A una persona olvidada no se le vuelve a poner un nombre.
  select c.nombre into v_de_su_cuenta from control.cuenta c where c.id = v_cuenta and c.estado = 'activo';
  if not found then
    raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
  end if;
  select n.id, n.nombre into v_vigente from control.nombre_del_equipo n
    where n.cuenta_id = v_cuenta and n.vigente_hasta is null;
  if v_vigente.id is distinct from p_nombre_visto then
    raise exception 'El nombre cambió desde que se vio' using errcode = 'CV466';
  end if;
  if coalesce(v_vigente.nombre, v_de_su_cuenta) = v_nombre then
    -- También se anota: ese op_id ya no sirve para otra cosa.
    perform identidad.anotar_operacion_del_equipo(p_op_id, 'corregir_nombre', v_huella,
      pg_catalog.jsonb_build_object('nombre', v_vigente.id));
    return v_vigente.id;
  end if;
  v_ahora := pg_catalog.clock_timestamp();
  -- La primera vez se mostraba el de su cuenta: queda anotado, desde que entró al equipo.
  if v_vigente.id is null and v_de_su_cuenta ~ '[^[:space:]]'
     and not exists (select 1 from control.nombre_del_equipo n where n.cuenta_id = v_cuenta) then
    insert into control.nombre_del_equipo (id, cuenta_id, nombre, vigente_desde)
      select nucleo.uuid_nuevo(), v_cuenta, v_de_su_cuenta, min(e.vigente_desde)
        from control.equipo_coddvisor e where e.cuenta_id = v_cuenta;
  end if;
  v_puesto := identidad.poner_nombre_del_equipo(v_cuenta, v_nombre, v_ahora);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, nombre_antes_id, nombre_despues_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'nombre_corregido', v_actor, v_cuenta, v_puesto.antes, v_puesto.despues);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'corregir_nombre', v_huella,
    pg_catalog.jsonb_build_object('nombre', v_puesto.despues));
  return v_puesto.despues;
end
$$;
comment on function identidad.corregir_nombre_del_equipo(uuid, uuid, uuid, text) is 'Corrige con qué nombre se muestra a una persona del equipo, por su lugar en el sistema abierto y sobre el nombre que se vio (vacío si se veía el de su cuenta). Lo hace quien ve quiénes son del equipo (CV052), también con el suyo y con el piso, sin código (RF-TAL-52). El anterior queda. Si no está en el equipo, CV470; si el nombre ya cambió, CV466; si su cuenta ya no está activa, CV100; uno que no sirve, 22023. Repetir con el mismo op_id da lo mismo. Devuelve el id del nombre que se muestra; si ya era ese, no cambia nada.';
select nucleo.preparar_puerta('identidad.corregir_nombre_del_equipo(uuid, uuid, uuid, text)');
grant execute on function identidad.corregir_nombre_del_equipo(uuid, uuid, uuid, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Las lecturas de hoy.
-- ---------------------------------------------------------------------------
create function identidad.ultima_vez_en_el_equipo(p_cuenta uuid, p_sistema text) returns timestamptz
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  -- Una entrada, un código y aceptar su invitación valen igual: en ese sistema, y mientras tenía un lugar en su equipo.
  select max(x.cuando) from (
      select s.creado_en as cuando from control.sesion s where s.cuenta_id = p_cuenta and s.sistema_codigo = p_sistema
      union all
      select d.creado_en from control.segundo_paso_dado d
        join control.sesion s on s.id = d.sesion_id and s.sistema_codigo = p_sistema where d.cuenta_id = p_cuenta
      union all
      select a.vigente_desde from control.equipo_coddvisor a
        where a.cuenta_id = p_cuenta and a.sistema = p_sistema and a.invitacion_id is not null) x
    where exists (select 1 from control.equipo_coddvisor e
                   where e.cuenta_id = p_cuenta and e.sistema = p_sistema and e.estado = 'activo'
                     and x.cuando >= e.vigente_desde and (e.vigente_hasta is null or x.cuando < e.vigente_hasta))
$$;
comment on function identidad.ultima_vez_en_el_equipo(uuid, text) is 'La última vez de una persona del equipo: lo más reciente entre su último código, su última entrada y cuando aceptó su invitación, en ese sistema y mientras era del equipo, en cualquiera de sus lugares. Vacía si todavía no entró. No dice cuándo lo usó sin ser del equipo (RF-TAL-25).';
revoke execute on function identidad.ultima_vez_en_el_equipo(uuid, text) from public;
grant execute on function identidad.ultima_vez_en_el_equipo(uuid, text) to coddvisor_puertas_identidad;

-- reemplaza: identidad.vigentes_del_equipo() (20270119081500_las_partes_que_abre_el_portero.sql). Misma firma; el nombre es el que se muestra, y la última vez cuenta la de sus lugares anteriores.
create or replace function identidad.vigentes_del_equipo()
  returns table (cuenta_id uuid, nombre text, rol_del_equipo text, vigente_desde timestamptz, ultima_vez timestamptz)
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
    select e.cuenta_id, identidad.nombre_que_se_muestra(c.id), e.rol_del_equipo, e.vigente_desde,
           identidad.ultima_vez_en_el_equipo(e.cuenta_id, e.sistema)
    from control.equipo_coddvisor e
    join control.cuenta c on c.id = e.cuenta_id
    join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
    cross join (select pg_catalog.clock_timestamp() as ahora) h
    where identidad.revisar_quienes()
      and e.sistema = nucleo.equipo_sistema_actual() and e.estado = 'activo'
      and e.vigente_desde <= h.ahora and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
      and r.estado = 'activo'
      and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
      and exists (select 1 from control.parte_del_rol_del_equipo p
                   where p.rol_codigo = r.codigo and p.estado = 'activo'
                     and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta))
$$;
comment on function identidad.vigentes_del_equipo() is 'Quién tiene, a la hora del reloj y en el sistema abierto, una fila vigente en el equipo con un rol que rige y ve al menos una parte: su cuenta, el nombre con que se muestra (vacío si se olvidó), su rol, desde cuándo y su última vez: lo más reciente entre su último código y su última entrada a ese sistema mientras era del equipo (vacía si todavía no entró). Pide una persona del equipo abierta cuyo rol ve la parte «quienes» (CV052). La llama solo empleo.quienes_ven_el_panel; la aplicación no la ejecuta.';

-- reemplaza: identidad.nombres_del_equipo(uuid[]) (20261221120000_panel_del_equipo.sql). Misma firma; el nombre es el que se muestra.
create or replace function identidad.nombres_del_equipo(p_cuentas uuid[])
  returns table (cuenta_id uuid, nombre text)
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
    select c.id, identidad.nombre_que_se_muestra(c.id)
    from control.cuenta c
    where identidad.revisar_quienes()
      and c.id = any (p_cuentas)
      and exists (select 1 from control.equipo_coddvisor e
                   where e.cuenta_id = c.id and e.sistema = nucleo.equipo_sistema_actual())
$$;
comment on function identidad.nombres_del_equipo(uuid[]) is 'El nombre con que se muestran las cuentas pedidas que son o fueron del equipo de Coddvisor en el sistema abierto (una fila en control.equipo_coddvisor de ese sistema, de cualquier vigencia); las demás no salen. Vacío si la cuenta se olvidó. Pide una persona del equipo abierta cuyo rol ve la parte «quienes» (CV052). La llama solo empleo.lo_anotado; la aplicación no la ejecuta.';
