-- Una cuenta abre negocios hasta un tope (RF-TAL-02; R29 de Talento, T3).
--
-- Un RUC tiene un solo negocio activo y los RUC son públicos: quien registra
-- primero el de otro le cierra la puerta al dueño real. El tope es una regla de
-- identidad (3, FA, 22-dic-2026) y lo cuenta la misma puerta que abre, con la
-- cuenta trabada, para que dos pedidos a la vez no lo pasen entre los dos.
--
-- Cuentan los negocios que la cuenta abrió, siguen activos y donde sigue siendo
-- la dueña principal activa. No cuentan las invitaciones.
--
-- Va solo a la base pública: el tope es una fila de las cuentas (regla 6 de
-- BD-15), y en la del ERP nadie registra un negocio.
--
-- Errores propios:
--   CV113  la cuenta ya abrió los negocios de su tope.
-- Usa además CV055 como el resto de identidad.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into identidad.regla (clave, valor) values
  ('identidad.negocios_abiertos_por_cuenta', 3);

-- reemplaza: identidad.abrir_negocio(uuid,text,text,text,text,text,text,text,text). Misma firma; exige read committed, traba la cuenta (no la cuenta y la operación) y frena pasado el tope (CV113).
create or replace function identidad.abrir_negocio(p_op_id uuid, p_nombre text, p_identificador_tributario text, p_pais_codigo text, p_local_nombre text, p_local_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_tenant uuid;
  v_empresa uuid := nucleo.uuid_nuevo();
  v_local uuid := nucleo.uuid_nuevo();
  v_membresia uuid := nucleo.uuid_nuevo();
  v_restriccion text;
  v_tope integer;
  v_abiertos integer := 0;
  v_abierto uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Abrir un negocio pide una cuenta abierta por el portero, sin negocio activo'
      using errcode = 'CV036';
  end if;
  if p_op_id is null then
    raise exception 'Abrir un negocio pide su op_id' using errcode = '22004';
  end if;
  -- En repeatable read la foto es de antes del candado y el conteo del tope no
  -- vería la apertura que lo hizo esperar.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Las aperturas de una cuenta van en fila. Es una clave propia: la de la
  -- persona la toman olvidar y aceptar una invitación.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.abrir|' || v_cuenta::text, 0));
  select a.negocio_id into v_tenant from control.alta_de_negocio a
    where a.cuenta_id = v_cuenta and a.op_id = p_op_id and a.estado = 'activo';
  if found then
    -- Lo mismo que portero.abrir_negocio: se abre para mirar con la seguridad
    -- por fila de ese negocio, y se cierra si la membresía no está vigente.
    perform nucleo.firmar_contexto(v_tenant, v_cuenta);
    if not exists (select 1 from identidad.membresia m
                   join nucleo.tenant t on t.id = m.tenant_id
                   where m.tenant_id = v_tenant and m.cuenta_id = v_cuenta
                     and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      perform nucleo.firmar_contexto(null, v_cuenta);
      raise exception 'El negocio de esa operación ya no está abierto para esta cuenta'
        using errcode = 'CV037';
    end if;
    return v_tenant;
  end if;

  -- La zona horaria se revisa antes que el RUC: si no, un RUC con negocio
  -- respondería distinto que uno libre sin abrir nada, y cualquiera podría
  -- averiguar qué RUC tienen negocio (revisión adversaria de R10, solicitud 4).
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_zona_horaria) then
    raise exception 'La zona horaria % no existe', p_zona_horaria using errcode = 'CV038';
  end if;

  -- El tope, también antes del RUC: pasado el tope la respuesta no dice nada de
  -- otros negocios. Cada alta se mira con la seguridad por fila de su negocio.
  v_tope := identidad.regla_de('identidad.negocios_abiertos_por_cuenta');
  for v_abierto in
    select a.negocio_id from control.alta_de_negocio a
     where a.cuenta_id = v_cuenta and a.estado = 'activo'
     order by a.negocio_id
  loop
    perform nucleo.firmar_contexto(v_abierto, v_cuenta);
    if exists (select 1 from identidad.membresia m
               join nucleo.tenant t on t.id = m.tenant_id
               where m.tenant_id = v_abierto and m.cuenta_id = v_cuenta and m.es_principal
                 and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      v_abiertos := v_abiertos + 1;
    end if;
    exit when v_abiertos >= v_tope;
  end loop;
  perform nucleo.firmar_contexto(null, v_cuenta);
  if v_abiertos >= v_tope then
    raise exception 'La cuenta ya abrió los negocios que se permiten' using errcode = 'CV113';
  end if;

  v_tenant := nucleo.uuid_nuevo();
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  insert into nucleo.tenant (id, nombre) values (v_tenant, p_nombre);
  -- Un RUC, un negocio: el índice único lo cumple sin mirar la seguridad por
  -- fila, y aquí se vuelve CV095. De otro negocio solo se sabe que existe.
  begin
    insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
      values (v_tenant, v_empresa, p_identificador_tributario, p_pais_codigo);
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'empresa_un_negocio_por_identificador' then
      raise exception 'Ese identificador tributario ya tiene un negocio activo en el país'
        using errcode = 'CV095';
    end if;
    raise;
  end;
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
    values (v_tenant, v_local, v_empresa, p_local_nombre, p_local_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
    values (v_tenant, v_membresia, v_cuenta, true, 'activa');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_membresia, 'dueno', null);
  insert into control.alta_de_negocio (id, cuenta_id, op_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, v_tenant);
  return v_tenant;
end
$function$;
comment on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text, text) is 'Abre un negocio para la cuenta abierta por el portero: el negocio, su empresa, su local y su dueña principal, todo o nada. Repetirla con el mismo op_id devuelve el mismo negocio. Pasado identidad.negocios_abiertos_por_cuenta (cuentan los que abrió, siguen activos y donde sigue siendo la dueña principal), CV113 sin decir nada de otros negocios; un identificador con otro negocio activo en el país, CV095; una zona horaria que no existe, CV038; fuera de read committed, CV055. Deja abierto el negocio nuevo.';
