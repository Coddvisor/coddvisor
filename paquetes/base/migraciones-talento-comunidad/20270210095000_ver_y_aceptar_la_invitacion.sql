-- Ver la invitación al equipo de Coddvisor y aceptarla (RF-TAL-52, RF-TAL-55,
-- RF-NEG-15; R44 de Talento, T8 y T9).
--
--   * identidad.ver_invitacion_al_equipo: sin sesión dice solo cómo está. A quien fue
--     invitado, además quién lo invita, con qué rol y hasta cuándo. Con otra cuenta
--     dice que es para otro correo, sin decir cuál.
--   * identidad.aceptar_invitacion_al_equipo: la acepta la cuenta de ese correo, con una
--     sesión que nació con Google, con su propia app de códigos y su código dado en esa
--     sesión. Recibe su lugar y el nombre que le puso quien la invitó. Recibirlo cierra
--     la invitación (T4). No lleva op_id: repetirla con la misma invitación da lo mismo.
--   * El enlace anterior a un envío nuevo no abre nada.
--   * Si quien la mandó por última vez ya no puede sumar gente, o se quitó la app con
--     que la mandó, la invitación no da acceso, como la de un negocio. Se mira a quien
--     la mandó por última vez y no a quien la creó: enviarla otra vez es darla otra vez,
--     con su propio código.
--
-- Que su app no «valga» todavía no impide aceptar. Que otra persona la confirme antes de
-- entrar todavía no lo pide nadie: llega con «Estrenar el segundo paso» (su T47), y sumar
-- gente no se enciende antes.
--
-- El orden de los candados: la persona, su lugar en el equipo, las invitaciones a su
-- correo, la fila de la invitación, la app propia, el rol y la app de quien la mandó.
--
-- Errores propios: CV468 la invitación es para otro correo y CV469 se acepta entrando con
-- Google. Usa además CV052, CV055, CV056, CV088, CV100, CV111, CV112, CV460 y CV467, cuyo
-- detalle dice aceptada, vencida, cancelada o sin_efecto.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- El nombre con que se muestra a cada persona del equipo.
-- ---------------------------------------------------------------------------
create function identidad.nombre_que_se_muestra(p_cuenta uuid) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  -- A quien se olvidó, que puede conservar su cuenta por un negocio, sus lugares le quedaron eliminados.
  select case when exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = c.id and e.estado = 'eliminado')
                   and not exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = c.id and e.estado = 'activo')
              then ''
              else coalesce((select n.nombre from control.nombre_del_equipo n where n.cuenta_id = c.id and n.vigente_hasta is null), c.nombre) end
    from control.cuenta c where c.id = p_cuenta
$$;
comment on function identidad.nombre_que_se_muestra(uuid) is 'El nombre con que el panel muestra a esa persona: el que le puso quien la invitó o el último que se corrigió; si no tiene, el de su cuenta. Vacío si se olvidó (RF-TAL-52, RF-TAL-16).';
revoke execute on function identidad.nombre_que_se_muestra(uuid) from public;
grant execute on function identidad.nombre_que_se_muestra(uuid) to coddvisor_puertas_identidad;

create function identidad.poner_nombre_del_equipo(p_cuenta uuid, p_nombre text, p_en timestamptz, out antes uuid, out despues uuid)
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_vigente record;
begin
  select n.id, n.nombre into v_vigente from control.nombre_del_equipo n
    where n.cuenta_id = p_cuenta and n.vigente_hasta is null for update;
  if found and v_vigente.nombre = p_nombre then
    despues := v_vigente.id;
    return;
  end if;
  antes := v_vigente.id;
  update control.nombre_del_equipo set vigente_hasta = p_en where id = antes;
  despues := nucleo.uuid_nuevo();
  insert into control.nombre_del_equipo (id, cuenta_id, nombre, vigente_desde) values (despues, p_cuenta, p_nombre, p_en);
end
$$;
comment on function identidad.poner_nombre_del_equipo(uuid, text, timestamptz) is 'Desde ese momento, la persona del equipo se muestra con ese nombre: cierra el anterior, si tenía, y anota el nuevo. Devuelve los dos por su id; si ya era ese, solo el de ahora (RF-TAL-52). La llama quien ya tiene el candado del lugar de esa persona.';
revoke execute on function identidad.poner_nombre_del_equipo(uuid, text, timestamptz) from public;
grant execute on function identidad.poner_nombre_del_equipo(uuid, text, timestamptz) to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- Si todavía da acceso.
-- ---------------------------------------------------------------------------
create function identidad.invitacion_al_equipo_da_acceso(p_invitacion uuid) returns boolean
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_invitacion record;
  v_envio record;
begin
  select i.sistema, i.rol_del_equipo into v_invitacion from control.invitacion_al_equipo i where i.id = p_invitacion;
  if not found or not identidad.rol_del_equipo_vigente(v_invitacion.rol_del_equipo, v_invitacion.sistema, true) then
    return false;
  end if;
  -- Quién la mandó por última vez, y cuándo.
  select c.actor_id, c.creado_en into v_envio from control.cambio_del_equipo c
    where c.invitacion_id = p_invitacion and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
    order by c.creado_en desc, c.id desc limit 1;
  -- Primero su app, que espera su candado, y después su lugar: así se ve lo que cambió en esa espera.
  if not identidad.dio_con_una_app_que_sirve(v_envio.actor_id, v_envio.creado_en) then
    return false;
  end if;
  return exists (
       select 1 from control.equipo_coddvisor e
         join control.cuenta q on q.id = e.cuenta_id and q.estado = 'activo' and q.situacion = 'activa'
         join control.rol_del_equipo r on r.codigo = e.rol_del_equipo and r.estado = 'activo'
         join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = 'sumar_al_equipo' and p.estado = 'activo'
         cross join (select pg_catalog.clock_timestamp() as ahora) h
         where e.cuenta_id = v_envio.actor_id and e.sistema = v_invitacion.sistema and e.estado = 'activo'
           and e.vigente_desde <= h.ahora and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
           and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
           and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta));
end
$$;
comment on function identidad.invitacion_al_equipo_da_acceso(uuid) is 'Si una invitación al equipo todavía da acceso: su rol se sigue ofreciendo, y quien la mandó por última vez todavía puede sumar gente en ese sistema y conserva la app de códigos con que la mandó (RF-TAL-52, RF-NEG-15). No mira si venció ni si se cerró.';
revoke execute on function identidad.invitacion_al_equipo_da_acceso(uuid) from public;
grant execute on function identidad.invitacion_al_equipo_da_acceso(uuid) to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- Verla.
-- ---------------------------------------------------------------------------
create function identidad.ver_invitacion_al_equipo(p_invitacion uuid, p_resumen text)
  returns table (situacion text, es_suya boolean, rol text, nombre text, invita text, vence_en timestamptz)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion control.invitacion_al_equipo;
  v_correo text;
  v_situacion text;
begin
  select i.* into v_invitacion from control.invitacion_al_equipo i
    where i.id = p_invitacion and i.huella_del_enlace = p_resumen;
  if not found then
    raise exception 'Ese enlace no abre ninguna invitación' using errcode = 'CV460';
  end if;
  select c.correo into v_correo from control.cuenta c where c.id = v_cuenta;
  v_situacion := v_invitacion.situacion;
  if v_situacion = 'pendiente' then
    if v_correo is distinct from v_invitacion.correo and v_cuenta is not null then
      v_situacion := 'de_otro_correo';
    elsif v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
      v_situacion := 'vencida';
    elsif not identidad.invitacion_al_equipo_da_acceso(p_invitacion) then
      v_situacion := 'sin_efecto';
    end if;
  end if;
  -- Solo quien fue invitado lee algo más que cómo está.
  if v_correo = v_invitacion.correo or v_invitacion.aceptada_por = v_cuenta then
    return query select v_situacion, true, v_invitacion.rol_del_equipo, v_invitacion.nombre,
      identidad.nombre_que_se_muestra((select c.actor_id from control.cambio_del_equipo c
        where c.invitacion_id = p_invitacion and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
        order by c.creado_en desc, c.id desc limit 1)),
      v_invitacion.vence_en;
  else
    return query select v_situacion, false, null::text, null::text, null::text, null::timestamptz;
  end if;
end
$$;
comment on function identidad.ver_invitacion_al_equipo(uuid, text) is 'Cómo está una invitación al equipo, por el resumen de la parte secreta de su enlace: pendiente, aceptada, vencida, cancelada, sin_efecto (quien la mandó ya no puede sumar, o el rol ya no se ofrece) o de_otro_correo. Sin sesión o con otra cuenta no dice nada más; a quien fue invitado, su rol, su nombre, quién lo invita y hasta cuándo vale (RF-TAL-52). Un enlace que no es el vigente no abre nada (CV460).';
select nucleo.preparar_puerta('identidad.ver_invitacion_al_equipo(uuid, text)');
grant execute on function identidad.ver_invitacion_al_equipo(uuid, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Aceptarla.
-- ---------------------------------------------------------------------------
create function identidad.aceptar_invitacion_al_equipo(p_invitacion uuid, p_resumen text, p_sesion uuid) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sistema text := nucleo.sistema_firmado();
  v_correo text;
  v_invitacion control.invitacion_al_equipo;
  v_app record;
  v_lugar uuid;
  v_nombre record;
  v_ahora timestamptz;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Aceptar una invitación al equipo pide una cuenta abierta, sin negocio' using errcode = 'CV052';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- El candado de la persona, el mismo que toma olvidarla; después, el de su lugar en el equipo.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  -- Con los candados se lee otra vez: pudo olvidarse o suspenderse mientras esperaba.
  select c.correo into v_correo from control.cuenta c where c.id = v_cuenta and c.estado = 'activo' and c.situacion = 'activa';
  if not found then
    raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
  end if;
  perform identidad.trabar_invitaciones_de(v_correo);
  select i.* into v_invitacion from control.invitacion_al_equipo i
    where i.id = p_invitacion and i.huella_del_enlace = p_resumen and i.sistema = v_sistema for update;
  if not found then
    raise exception 'Ese enlace no abre ninguna invitación' using errcode = 'CV460';
  end if;
  -- Repetida por la misma persona: su lugar de hoy, si lo tiene.
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    select e.id into v_lugar from control.equipo_coddvisor e
      where e.cuenta_id = v_cuenta and e.sistema = v_sistema and e.estado = 'activo'
        and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp());
    if found then
      return v_lugar;
    end if;
  end if;
  if v_invitacion.situacion <> 'pendiente' then
    raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = v_invitacion.situacion;
  end if;
  if v_invitacion.correo <> v_correo then
    raise exception 'La invitación es para otro correo' using errcode = 'CV468';
  end if;
  if v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = 'vencida';
  end if;
  if not exists (select 1 from control.sesion s
                 where s.id = p_sesion and s.cuenta_id = v_cuenta and s.sistema_codigo = v_sistema
                   and s.estado = 'activo' and s.entro_con = 'google') then
    raise exception 'Al equipo se entra con Google' using errcode = 'CV469';
  end if;
  -- Su propia app ya dio su primer código, y el de esta sesión sigue vigente.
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

  -- Al final, con todos los candados: mientras se esperaban, a quien la mandó pudieron quitarle el acceso.
  if not identidad.invitacion_al_equipo_da_acceso(p_invitacion) then
    raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = 'sin_efecto';
  end if;
  v_ahora := pg_catalog.clock_timestamp();
  v_lugar := nucleo.uuid_nuevo();
  -- Recibir el lugar deja la invitación aceptada y sin el correo ni el nombre: el nombre pasa a mostrarse.
  v_nombre := identidad.poner_nombre_del_equipo(v_cuenta, v_invitacion.nombre, v_ahora);
  begin
    insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, invitacion_id)
      values (v_lugar, v_cuenta, v_invitacion.rol_del_equipo, v_ahora, v_sistema, 'panel', p_invitacion);
  exception when check_violation then
    -- El plazo se cumplió entre que se miró y que se escribió: la base no la deja aceptar, y se dice por qué.
    if v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
      raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = 'vencida';
    end if;
    raise;
  end;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, invitacion_id, rol_despues, nombre_antes_id, nombre_despues_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_aceptada', v_cuenta, v_cuenta, p_invitacion,
            v_invitacion.rol_del_equipo, v_nombre.antes, v_nombre.despues);
  return v_lugar;
end
$$;
comment on function identidad.aceptar_invitacion_al_equipo(uuid, text, uuid) is 'La persona invitada, con su cuenta abierta y sin negocio, acepta su invitación al equipo de Coddvisor y recibe su lugar en el sistema de la llave (RF-TAL-52). El enlace vigente (CV460) no alcanza: la cuenta es la del correo invitado (CV468, que no dice cuál), la sesión nació con Google (CV469) y tiene su propia app de códigos (sin ella, CV111; sin su primer código, CV112; bloqueada, CV056) con el código de esta sesión (CV088). Si ya no vale, CV467, con el detalle aceptada, vencida, cancelada o sin_efecto. Repetirla da su lugar de hoy. Una cuenta que ya no está activa, CV100.';
select nucleo.preparar_puerta('identidad.aceptar_invitacion_al_equipo(uuid, text, uuid)');
grant execute on function identidad.aceptar_invitacion_al_equipo(uuid, text, uuid) to coddvisor_app;
