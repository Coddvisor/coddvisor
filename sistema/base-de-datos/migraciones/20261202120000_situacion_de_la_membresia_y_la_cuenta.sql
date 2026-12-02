-- contraer: estado pasa a decir lo mismo en toda tabla (activo, inactivo o eliminado, BD-18); el ciclo de vida de la membresía, el de la cuenta y su copia en el índice de accesos se llaman situacion
-- reemplaza: dieciséis funciones de identidad y dos del portero leen y escriben situacion donde leían y escribían estado; sus parámetros, lo que devuelven, lo que firman y lo demás que revisan quedan iguales
--
-- La situación de la membresía, de la cuenta y del acceso.
--
-- Decisión de la fundadora del 2-dic-2026, en la revisión de las reglas: toda
-- tabla lleva una columna estado con una de tres palabras (activo, inactivo,
-- eliminado), y la palabra significa lo mismo en todas. Tres tablas ya tenían
-- una columna estado con otro sentido, su ciclo de vida:
--   * identidad.membresia: pendiente, activa, suspendida, de_baja;
--   * control.cuenta: pendiente, activa, suspendida, cerrada;
--   * control.acceso: la copia de la de la membresía.
-- Esa columna pasa a llamarse situacion, con los mismos valores, la misma regla
-- y los mismos índices. La columna estado nueva la pone la migración que sigue
-- (20261202120100_estado_en_toda_tabla.sql).
--
-- Por qué cambiar el nombre y no copiar a una columna nueva: copiar es
-- actualizar cada fila, y el sello subiría la versión de cada membresía (la
-- que el servicio compara para no pisar el cambio de otro) y anotaría esta
-- migración como su último cambio. Cambiar el nombre no toca ninguna fila, y
-- los índices y las reglas de la columna la siguen solos.
--
-- Quién usaba el nombre viejo: solo funciones de la base. El servicio llama a
-- las puertas y lee lo que devuelven, nunca estas tablas. Las dieciocho
-- funciones que lo leían se reemplazan en esta misma transacción, así que
-- cuando el nombre viejo desaparece ningún programa lo usa. Cada cuerpo es el
-- vigente, con una sola diferencia: donde decía estado de la membresía, de la
-- cuenta o del acceso, dice situacion.
--
-- Lo que no cambia todavía: lo que devuelven leer_cuenta, leer_cuenta_de_sesion,
-- leer_acceso y listar_negocios sigue llamándose estado, y la puerta que cambia
-- la situación de una membresía sigue llamándose identidad.cambiar_estado.
-- Cambiar un nombre de esos obliga a quitar la función de antes (BD-14), y
-- entre esta migración y el despliegue del servicio nuevo nadie podría entrar.
-- Cambian cuando cambie el servicio con ellos.

-- ---------------------------------------------------------------------------
-- La columna cambia de nombre
-- ---------------------------------------------------------------------------
alter table identidad.membresia rename column estado to situacion;
alter table control.cuenta rename column estado to situacion;
alter table control.acceso rename column estado to situacion;

alter table identidad.membresia rename constraint membresia_estado_check to membresia_situacion_check;
alter table control.cuenta rename constraint cuenta_estado_check to cuenta_situacion_check;
alter table control.acceso rename constraint acceso_estado_check to acceso_situacion_check;

-- Desde Postgres 18 la regla «no puede quedar vacía» también tiene nombre, y
-- conserva el de la columna vieja. Antes de 18 no existe y no hay nada que
-- cambiar.
do $$
declare
  v record;
begin
  for v in
    select k.conrelid::regclass::text as tabla, k.conname as nombre
    from pg_catalog.pg_constraint k
    where k.conrelid in ('identidad.membresia'::regclass, 'control.cuenta'::regclass, 'control.acceso'::regclass)
      and k.conname ~ '_estado_not_null$'
  loop
    execute format('alter table %s rename constraint %I to %I',
      v.tabla, v.nombre, regexp_replace(v.nombre, '_estado_not_null$', '_situacion_not_null'));
  end loop;
end
$$;

comment on table identidad.membresia is 'Permiso de una cuenta para entrar a este negocio, con su situación y su vigencia. La aplicación solo la lee: la escribe una puerta de identidad.';
comment on column identidad.membresia.situacion is 'pendiente: invitada, sin aceptar. activa: puede entrar. suspendida: no entra hasta que se reactive. de_baja: ya no entra; queda como historia. Es su ciclo de vida: si la fila se muestra o cuenta en los reportes lo dice estado.';
comment on column control.cuenta.situacion is 'pendiente: creada, sin correo probado. activa: puede entrar. suspendida: no entra hasta que se reactive. cerrada: no vuelve a entrar. Nunca se borra. Es su ciclo de vida: si la fila se muestra o cuenta en los reportes lo dice estado.';
comment on column control.acceso.situacion is 'Copia de la situación de la membresía. Solo cuenta como acceso la que está activa; de_baja queda como historia. El trabajo que revisa el índice lo compara con la membresía.';

-- ---------------------------------------------------------------------------
-- Para reemplazar funciones del portero y de identidad
-- ---------------------------------------------------------------------------
-- Quien migra necesita poder actuar como ellos (Postgres 16 o superior). Se
-- retira al final.
grant coddvisor_portero to current_user with set true, inherit false;
grant coddvisor_identidad to current_user with set true, inherit false;
grant create on schema portero to coddvisor_portero;
grant create on schema identidad to coddvisor_identidad;

-- ---------------------------------------------------------------------------
-- El portero lee la situación de la membresía
-- ---------------------------------------------------------------------------
-- Son del portero: solo él puede reemplazarlas. Quien migra actúa como él y
-- después vuelve a ser quien era.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_portero;

create or replace function portero.abrir_trabajo(p_tenant uuid, p_membresia uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_ahora timestamptz := clock_timestamp();
  v_es_automatica boolean;
  v_estado text;
  v_desde timestamptz;
  v_hasta timestamptz;
begin
  if p_tenant is null or p_membresia is null then
    raise exception 'datos_incompletos' using errcode = 'CV017';
  end if;
  perform portero.exigir_firma_con_llave('trabajos', 'abrir_trabajo',
    array[uuid_send(p_tenant), uuid_send(p_membresia)], p_vence, p_numero, p_firma);
  perform portero.poner(p_tenant, p_membresia, null, to_timestamp(p_vence));

  select m.es_automatica, m.situacion, m.vigente_desde_en, m.vence_en into v_es_automatica, v_estado, v_desde, v_hasta
  from identidad.membresia m
  where m.tenant_id = p_tenant and m.id = p_membresia;
  if v_es_automatica is null then
    raise exception 'no_es_miembro' using errcode = 'CV020';
  end if;
  if not v_es_automatica then
    raise exception 'no_es_automatica' using errcode = 'CV024';
  end if;
  if v_estado <> 'activa' then
    raise exception 'membresia_inactiva' using errcode = 'CV021';
  end if;
  if v_desde > v_ahora or (v_hasta is not null and v_hasta <= v_ahora) then
    raise exception 'membresia_vencida' using errcode = 'CV022';
  end if;
end
$$;

create or replace function portero.abrir_persona(p_tenant uuid, p_cuenta uuid, p_membresia uuid, p_nivel text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_ahora timestamptz := clock_timestamp();
  v_cuenta uuid;
  v_estado text;
  v_desde timestamptz;
  v_hasta timestamptz;
  v_es_de_soporte boolean;
begin
  if p_tenant is null or p_cuenta is null or p_membresia is null or p_nivel is null or p_nivel not in ('aal1', 'aal2') then
    raise exception 'datos_incompletos' using errcode = 'CV017';
  end if;
  perform portero.exigir_firma('abrir_persona',
    array[uuid_send(p_tenant), uuid_send(p_cuenta), uuid_send(p_membresia), convert_to(p_nivel, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform portero.poner(p_tenant, p_membresia, null, to_timestamp(p_vence));
  -- Lo nuevo: el nivel del pase, para que las puertas sepan si lo grave se puede.
  update pg_temp.contexto_activo set nivel = p_nivel;

  select m.cuenta_id, m.situacion, m.vigente_desde_en, m.vence_en into v_cuenta, v_estado, v_desde, v_hasta
  from identidad.membresia m
  where m.tenant_id = p_tenant and m.id = p_membresia;
  if v_cuenta is null or v_cuenta <> p_cuenta then
    raise exception 'no_es_miembro' using errcode = 'CV020';
  end if;
  if v_estado <> 'activa' then
    raise exception 'membresia_inactiva' using errcode = 'CV021';
  end if;
  if v_desde > v_ahora or (v_hasta is not null and v_hasta <= v_ahora) then
    raise exception 'membresia_vencida' using errcode = 'CV022';
  end if;
  if not exists (
       select 1 from identidad.asignacion a
       where a.tenant_id = p_tenant and a.membresia_id = p_membresia and a.archivado_en is null) then
    raise exception 'sin_rol_vigente' using errcode = 'CV025';
  end if;

  -- Del soporte: con un rol de soporte vigente o archivado.
  v_es_de_soporte := exists (
    select 1 from identidad.asignacion a
    join identidad.rol r on r.codigo = a.rol_codigo
    where a.tenant_id = p_tenant and a.membresia_id = p_membresia and r.es_de_soporte);

  -- Lo nuevo: una cuenta con su app anotada entra solo con aal2, sea cual sea su
  -- rol. Una cuenta que esta base no tiene, también: falla cerrado.
  if p_nivel <> 'aal2' and (v_es_de_soporte
       or coalesce(identidad.cuenta_tiene_segundo_paso(p_cuenta), true)
       or exists (
         select 1 from identidad.asignacion a
         join identidad.rol r on r.codigo = a.rol_codigo
         where a.tenant_id = p_tenant and a.membresia_id = p_membresia and a.archivado_en is null
           and r.requiere_dos_pasos)) then
    raise exception 'faltan_dos_pasos' using errcode = 'CV023';
  end if;

  -- El soporte, en solo lectura salvo que un rol vigente suyo lo autorice.
  if v_es_de_soporte
     and not exists (
       select 1 from identidad.asignacion a
       join identidad.permiso_de_rol p on p.rol_codigo = a.rol_codigo
       where a.tenant_id = p_tenant and a.membresia_id = p_membresia and a.archivado_en is null
         and p.permiso_codigo = 'identidad.soporte_puede_escribir') then
    -- Una transacción de solo lectura no vuelve a escribir. Pero si se abrió
    -- dentro de un punto de guardado y ese punto se confirma, Postgres le
    -- devuelve la escritura: por eso queda la marca, y portero.contexto se
    -- niega a dar el negocio si la transacción ya no es de solo lectura.
    set transaction read only;
    update pg_temp.contexto_activo set solo_lectura = true;
  end if;
end
$$;

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- Las funciones de identidad leen y escriben la situación
-- ---------------------------------------------------------------------------
-- Son del rol de identidad: solo él puede reemplazarlas.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_identidad;

create or replace function identidad.registrar_cuenta(p_cuenta uuid, p_proveedor_cuenta_id uuid, p_correo text, p_nombre text, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid;
begin
  perform portero.exigir_firma_de_identidad('identidad_registrar_cuenta',
    array[uuid_send(p_cuenta), uuid_send(p_proveedor_cuenta_id), convert_to(p_correo, 'UTF8'), convert_to(p_nombre, 'UTF8')],
    p_vence, p_numero, p_firma);

  select c.id into v_id from control.cuenta c where c.proveedor_cuenta_id = p_proveedor_cuenta_id;
  if v_id is not null then
    return v_id;
  end if;
  if exists (select 1 from control.cuenta c where c.id = p_cuenta) then
    raise exception 'identificador_usado' using errcode = 'CV209';
  end if;
  begin
    insert into control.cuenta (id, proveedor_cuenta_id, correo, nombre, situacion)
    values (p_cuenta, p_proveedor_cuenta_id, p_correo, p_nombre, 'activa');
  exception when unique_violation then
    -- Otra transacción registró la misma cuenta del proveedor al mismo tiempo.
    select c.id into v_id from control.cuenta c where c.proveedor_cuenta_id = p_proveedor_cuenta_id;
    if v_id is not null then
      return v_id;
    end if;
    raise exception 'correo_ocupado' using errcode = 'CV211';
  end;
  return p_cuenta;
end
$$;

create or replace function identidad.leer_cuenta(p_proveedor_cuenta_id uuid, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (cuenta_id uuid, estado text, pases_revocados_en timestamptz)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform portero.exigir_firma_de_identidad('identidad_leer_cuenta',
    array[uuid_send(p_proveedor_cuenta_id)], p_vence, p_numero, p_firma);
  return query
    select c.id, c.situacion, c.pases_revocados_en
    from control.cuenta c
    where c.proveedor_cuenta_id = p_proveedor_cuenta_id;
end
$$;

create or replace function identidad.leer_cuenta_de_sesion(p_proveedor_cuenta_id uuid, p_sesion uuid, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (cuenta_id uuid, estado text, pases_revocados_en timestamptz, sesion_cerrada boolean)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform portero.exigir_firma_de_identidad('identidad_leer_cuenta_de_sesion',
    array[uuid_send(p_proveedor_cuenta_id), uuid_send(p_sesion)], p_vence, p_numero, p_firma);
  return query
    select c.id, c.situacion, c.pases_revocados_en,
           exists (select 1 from control.sesion_cerrada s where s.sesion_id = p_sesion and s.cuenta_id = c.id)
    from control.cuenta c
    where c.proveedor_cuenta_id = p_proveedor_cuenta_id;
end
$$;

create or replace function identidad.cuenta_activa(p_cuenta uuid) returns boolean
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$ select exists (select 1 from control.cuenta c where c.id = p_cuenta and c.situacion = 'activa') $$;

create or replace function identidad.correo_para_la_comunidad(p_cuenta uuid) returns text
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$ select c.correo from control.cuenta c where c.id = p_cuenta and c.situacion = 'activa' $$;

create or replace function identidad.fundar_negocio(p_tenant uuid, p_nombre text, p_cuenta uuid, p_membresia uuid, p_asignacion uuid, p_membresia_automatica uuid, p_asignacion_automatica uuid, p_celda_codigo text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_rol_fundador text;
  v_rol_automatico text;
begin
  perform portero.exigir_firma_de_identidad('identidad_fundar',
    array[uuid_send(p_tenant), convert_to(p_nombre, 'UTF8'), uuid_send(p_cuenta),
          uuid_send(p_membresia), uuid_send(p_asignacion),
          uuid_send(p_membresia_automatica), uuid_send(p_asignacion_automatica),
          convert_to(p_celda_codigo, 'UTF8')],
    p_vence, p_numero, p_firma);

  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.situacion = 'activa') then
    raise exception 'cuenta_desconocida' using errcode = 'CV203';
  end if;

  perform identidad.en_fila('fundar:' || p_tenant::text);
  perform portero.poner(p_tenant, p_membresia, null, to_timestamp(p_vence));

  -- Recién abierto, la seguridad por fila deja ver si el negocio ya existe.
  if exists (select 1 from nucleo.tenant t where t.id = p_tenant) then
    if not exists (select 1 from identidad.membresia m
                   where m.tenant_id = p_tenant and m.id = p_membresia and m.cuenta_id = p_cuenta) then
      raise exception 'identificador_usado' using errcode = 'CV209';
    end if;
    if not exists (select 1 from identidad.membresia m
                   where m.tenant_id = p_tenant and m.id = p_membresia and m.situacion = 'activa'
                     and m.vigente_desde_en <= now() and (m.vence_en is null or m.vence_en > now())) then
      raise exception 'cambio_no_permitido' using errcode = 'CV206';
    end if;
    perform portero.quitar(p_tenant, p_membresia);
    return;
  end if;

  select r.codigo into v_rol_fundador from identidad.rol r where r.es_del_fundador;
  select r.codigo into v_rol_automatico from identidad.rol r where r.es_automatico;
  if v_rol_fundador is null or v_rol_automatico is null then
    raise exception 'catalogo_incompleto' using errcode = 'CV212';
  end if;

  insert into nucleo.tenant (id, nombre) values (p_tenant, p_nombre);
  -- Lo nuevo: la lista de afuera sabe en qué celda vive y cómo se llama.
  insert into control.negocio (tenant_id, celda_codigo, nombre) values (p_tenant, p_celda_codigo, p_nombre);

  insert into identidad.membresia (tenant_id, id, cuenta_id, es_automatica, situacion, vigente_desde_en, motivo)
  values (p_tenant, p_membresia, p_cuenta, false, 'activa', now(), 'alta_del_negocio');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
  values (p_tenant, p_asignacion, p_membresia, v_rol_fundador);

  insert into identidad.membresia (tenant_id, id, cuenta_id, es_automatica, situacion, vigente_desde_en, motivo)
  values (p_tenant, p_membresia_automatica, null, true, 'activa', now(), 'alta_del_negocio');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
  values (p_tenant, p_asignacion_automatica, p_membresia_automatica, v_rol_automatico);

  perform identidad.copiar_al_indice(p_membresia, p_celda_codigo);

  -- Si el rol del fundador no administra, el negocio nacería sin dueño.
  if not identidad.quedan_duenos() then
    raise exception 'sin_dueno' using errcode = 'CV207';
  end if;

  perform portero.quitar(p_tenant, p_membresia);
end
$$;

create or replace function identidad.abrir_negocio(
  p_tenant uuid, p_nombre text, p_cuenta uuid, p_membresia uuid, p_asignacion uuid,
  p_membresia_automatica uuid, p_asignacion_automatica uuid, p_celda_codigo text,
  p_empresa uuid, p_pais_codigo text, p_identificador_tributario text, p_regimen_codigo text,
  p_establecimiento uuid, p_localidad text, p_rubro_elegido uuid, p_rubro_codigo text,
  p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_rol_fundador text;
  v_rol_automatico text;
  v_moneda text;
  v_zona text;
  v_hoy date;
  v_empresa record;
  v_local record;
  -- Cuántos negocios abre una cuenta en un día. Es el de LIMITES.maximoDeNegociosNuevosPorDia
  -- del módulo de identidad: una prueba exige que coincidan.
  c_maximo_por_dia constant integer := 5;
begin
  perform portero.exigir_firma_de_identidad('identidad_abrir_negocio',
    array[uuid_send(p_tenant), convert_to(p_nombre, 'UTF8'), uuid_send(p_cuenta),
          uuid_send(p_membresia), uuid_send(p_asignacion),
          uuid_send(p_membresia_automatica), uuid_send(p_asignacion_automatica),
          convert_to(p_celda_codigo, 'UTF8'),
          uuid_send(p_empresa), convert_to(p_pais_codigo, 'UTF8'),
          coalesce(convert_to(p_identificador_tributario, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_regimen_codigo, 'UTF8'), ''::bytea),
          uuid_send(p_establecimiento),
          coalesce(convert_to(p_localidad, 'UTF8'), ''::bytea),
          uuid_send(p_rubro_elegido), convert_to(p_rubro_codigo, 'UTF8')],
    p_vence, p_numero, p_firma);

  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.situacion = 'activa') then
    raise exception 'cuenta_desconocida' using errcode = 'CV203';
  end if;

  -- Lo que pone el país cuando nadie elige: la moneda de la empresa y la hora del local.
  select p.moneda_principal_codigo, p.zona_horaria_principal into v_moneda, v_zona
  from nucleo.pais p where p.codigo = p_pais_codigo;
  if v_moneda is null or v_zona is null then
    raise exception 'pais_incompleto' using errcode = 'CV218';
  end if;

  -- El régimen se elige con la fecha de hoy en el país, no con la del servidor.
  if p_regimen_codigo is not null then
    v_hoy := (now() at time zone v_zona)::date;
    if not exists (select 1 from nucleo.regimen_tributario r
                   where r.pais_codigo = p_pais_codigo and r.codigo = p_regimen_codigo
                     and r.vigente_desde <= v_hoy and (r.vigente_hasta is null or r.vigente_hasta >= v_hoy)) then
      raise exception 'regimen_no_vigente' using errcode = 'CV219';
    end if;
  end if;

  -- En fila con fundar: el mismo negocio no se funda dos veces a la vez. Y en
  -- fila por cuenta: dos envíos distintos a la vez no se saltan el tope.
  perform identidad.en_fila('abrir:' || p_cuenta::text);
  perform identidad.en_fila('fundar:' || p_tenant::text);
  perform portero.poner(p_tenant, p_membresia, null, to_timestamp(p_vence));

  -- Recién abierto, la seguridad por fila deja ver si el negocio ya existe.
  if exists (select 1 from nucleo.tenant t where t.id = p_tenant) then
    -- Solo se acepta la repetición de esta misma puerta: el dueño que nació
    -- con ella, con el rol del fundador, su membresía automática y la empresa,
    -- que nació en la misma transacción. Si falta algo, no es una repetición.
    if not exists (select 1 from identidad.membresia m
                   where m.tenant_id = p_tenant and m.id = p_membresia and m.cuenta_id = p_cuenta)
       or not exists (select 1 from identidad.asignacion a join identidad.rol r on r.codigo = a.rol_codigo
                      where a.tenant_id = p_tenant and a.id = p_asignacion and a.membresia_id = p_membresia
                        and r.es_del_fundador)
       or not exists (select 1 from identidad.membresia m
                      where m.tenant_id = p_tenant and m.id = p_membresia_automatica and m.es_automatica)
       or not exists (select 1 from nucleo.empresa e where e.tenant_id = p_tenant and e.id = p_empresa) then
      raise exception 'identificador_usado' using errcode = 'CV209';
    end if;
    if not exists (select 1 from identidad.membresia m
                   where m.tenant_id = p_tenant and m.id = p_membresia and m.situacion = 'activa'
                     and m.vigente_desde_en <= now() and (m.vence_en is null or m.vence_en > now())) then
      raise exception 'cambio_no_permitido' using errcode = 'CV206';
    end if;
  else
    -- El tope por cuenta: los negocios que fundó con su membresía en las últimas 24 horas.
    if (select count(*) from control.negocio n
        join control.acceso a on a.tenant_id = n.tenant_id and a.membresia_id = n.creado_por
        where a.cuenta_id = p_cuenta and n.creado_en > now() - interval '1 day') >= c_maximo_por_dia then
      raise exception 'demasiados_negocios' using errcode = 'CV220';
    end if;

    select r.codigo into v_rol_fundador from identidad.rol r where r.es_del_fundador;
    select r.codigo into v_rol_automatico from identidad.rol r where r.es_automatico;
    if v_rol_fundador is null or v_rol_automatico is null then
      raise exception 'catalogo_incompleto' using errcode = 'CV212';
    end if;

    insert into nucleo.tenant (id, nombre) values (p_tenant, p_nombre);
    insert into control.negocio (tenant_id, celda_codigo, nombre) values (p_tenant, p_celda_codigo, p_nombre);

    insert into identidad.membresia (tenant_id, id, cuenta_id, es_automatica, situacion, vigente_desde_en, motivo)
    values (p_tenant, p_membresia, p_cuenta, false, 'activa', now(), 'alta_del_negocio');
    insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
    values (p_tenant, p_asignacion, p_membresia, v_rol_fundador);

    insert into identidad.membresia (tenant_id, id, cuenta_id, es_automatica, situacion, vigente_desde_en, motivo)
    values (p_tenant, p_membresia_automatica, null, true, 'activa', now(), 'alta_del_negocio');
    insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
    values (p_tenant, p_asignacion_automatica, p_membresia_automatica, v_rol_automatico);
  end if;

  -- La primera empresa. Repetida con los mismos datos, no cambia nada.
  select e.nombre, e.pais_codigo, e.identificador_tributario, e.regimen_codigo into v_empresa
  from nucleo.empresa e where e.tenant_id = p_tenant and e.id = p_empresa;
  if found then
    if (v_empresa.nombre, v_empresa.pais_codigo, v_empresa.identificador_tributario, v_empresa.regimen_codigo)
       is distinct from (p_nombre, p_pais_codigo, p_identificador_tributario, p_regimen_codigo) then
      raise exception 'identificador_usado' using errcode = 'CV209';
    end if;
  elsif exists (select 1 from nucleo.empresa e where e.tenant_id = p_tenant) then
    -- Esta puerta pone la primera empresa, no una más.
    raise exception 'identificador_usado' using errcode = 'CV209';
  else
    insert into nucleo.empresa (tenant_id, id, nombre, pais_codigo, moneda_funcional_codigo, identificador_tributario, regimen_codigo)
    values (p_tenant, p_empresa, p_nombre, p_pais_codigo, v_moneda, p_identificador_tributario, p_regimen_codigo);
  end if;

  -- El primer local, igual.
  select l.empresa_id, l.nombre, l.localidad into v_local
  from nucleo.establecimiento l where l.tenant_id = p_tenant and l.id = p_establecimiento;
  if found then
    if (v_local.empresa_id, v_local.nombre, v_local.localidad) is distinct from (p_empresa, p_nombre, p_localidad) then
      raise exception 'identificador_usado' using errcode = 'CV209';
    end if;
  elsif exists (select 1 from nucleo.establecimiento l where l.tenant_id = p_tenant) then
    raise exception 'identificador_usado' using errcode = 'CV209';
  else
    insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, zona_horaria, localidad)
    values (p_tenant, p_establecimiento, p_empresa, p_nombre, v_zona, p_localidad);
  end if;

  -- El rubro lo anexa configuracion, en su libro, para la empresa, dentro del negocio abierto.
  perform configuracion.anotar_rubro(p_rubro_elegido, p_empresa, p_rubro_codigo);

  perform identidad.copiar_al_indice(p_membresia, p_celda_codigo);

  -- Si el rol del fundador no administra, el negocio nacería sin dueño.
  if not identidad.quedan_duenos() then
    raise exception 'sin_dueno' using errcode = 'CV207';
  end if;

  perform portero.quitar(p_tenant, p_membresia);
end
$$;

create or replace function identidad.leer_acceso(p_cuenta uuid, p_tenant uuid, p_vence bigint, p_numero integer, p_firma bytea) returns table (membresia_id uuid, estado text)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform portero.exigir_firma_de_identidad('identidad_leer_acceso',
    array[uuid_send(p_cuenta), uuid_send(p_tenant)], p_vence, p_numero, p_firma);
  return query
    select a.membresia_id, a.situacion
    from control.acceso a
    where a.cuenta_id = p_cuenta and a.tenant_id = p_tenant and a.situacion <> 'de_baja'
    limit 1;
end
$$;

create or replace function identidad.listar_negocios(p_cuenta uuid, p_despues uuid, p_limite integer, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (tenant_id uuid, membresia_id uuid, estado text, nombre text, rol_codigos text[])
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- El tope de una página. El servicio pide como mucho esto.
  c_maximo constant integer := 50;
begin
  perform portero.exigir_firma_de_identidad('identidad_listar_negocios',
    array[uuid_send(p_cuenta), identidad.campo_de_firma(p_despues), int4send(p_limite)],
    p_vence, p_numero, p_firma);
  if p_limite < 1 or p_limite > c_maximo then
    raise exception 'limite_fuera_de_rango' using errcode = 'CV217';
  end if;
  return query
    select a.tenant_id, a.membresia_id, a.situacion, n.nombre, a.rol_codigos
    from control.acceso a
    left join control.negocio n on n.tenant_id = a.tenant_id
    where a.cuenta_id = p_cuenta and a.situacion <> 'de_baja'
      and (p_despues is null or a.tenant_id > p_despues)
    order by a.tenant_id
    limit p_limite;
end
$$;

create or replace function identidad.copiar_al_indice(p_membresia uuid, p_celda_codigo text) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid;
  v_estado text;
  v_celda text := p_celda_codigo;
  v_roles text[];
begin
  -- Lo nuevo: en fila con las demás puertas que copian esta misma membresía.
  -- Sin esto, dos puertas a la vez (dar un rol y dar otro, o dar y archivar)
  -- leerían cada una las asignaciones sin ver las de la otra, y la que escribe
  -- al último dejaría una copia vieja para siempre. La traba dura hasta el fin
  -- de la transacción y en «read committed» cada consulta de abajo empieza
  -- después de ella, así que ya ve lo que la otra confirmó. Va antes de leer
  -- nada y es la última traba que toman las puertas, para no cruzarse.
  perform identidad.en_fila('membresia:' || v_tenant::text || ':' || p_membresia::text);
  select m.cuenta_id, m.situacion into v_cuenta, v_estado
  from identidad.membresia m
  where m.tenant_id = v_tenant and m.id = p_membresia;
  if v_cuenta is null then
    return;
  end if;
  -- Lo nuevo: los roles vigentes, sin repetir y ordenados. Solo para mostrar.
  select coalesce(array_agg(distinct a.rol_codigo order by a.rol_codigo), '{}') into v_roles
  from identidad.asignacion a
  where a.tenant_id = v_tenant and a.membresia_id = p_membresia and a.archivado_en is null;
  if v_celda is null then
    select a.celda_codigo into v_celda from control.acceso a where a.tenant_id = v_tenant limit 1;
  end if;
  insert into control.acceso as a (cuenta_id, tenant_id, membresia_id, situacion, celda_codigo, rol_codigos)
  values (v_cuenta, v_tenant, p_membresia, v_estado, v_celda, v_roles)
  on conflict (tenant_id, membresia_id) do update
    set situacion = excluded.situacion, rol_codigos = excluded.rol_codigos
    where a.situacion is distinct from excluded.situacion or a.rol_codigos is distinct from excluded.rol_codigos;
end
$$;

create or replace function identidad.actor_tiene_permiso(p_permiso text, p_empresa uuid, p_establecimiento uuid) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select exists (
    select 1
    from identidad.membresia m
    join identidad.asignacion a
      on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.archivado_en is null
    join identidad.permiso_de_rol p
      on p.rol_codigo = a.rol_codigo and p.permiso_codigo = p_permiso
    where m.tenant_id = (select nucleo.tenant_actual())
      and m.id = (select nucleo.actor_actual())
      and m.situacion = 'activa' and not m.es_automatica
      and m.vigente_desde_en <= now() and (m.vence_en is null or m.vence_en > now())
      and (a.empresa_id is null
           or (a.empresa_id = p_empresa
               and (a.establecimiento_id is null or a.establecimiento_id = p_establecimiento))))
$$;

create or replace function identidad.quedan_duenos() returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select exists (
    select 1
    from identidad.membresia m
    join identidad.asignacion a
      on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.archivado_en is null and a.empresa_id is null
    join identidad.permiso_de_rol p
      on p.rol_codigo = a.rol_codigo and p.permiso_codigo = 'identidad.administrar'
    where m.tenant_id = (select nucleo.tenant_actual())
      and m.situacion = 'activa' and not m.es_automatica
      and m.vigente_desde_en <= now() and (m.vence_en is null or m.vence_en > now()))
$$;

create or replace function identidad.invitar(p_membresia uuid, p_asignacion uuid, p_cuenta uuid, p_rol_codigo text, p_empresa uuid, p_establecimiento uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid := nucleo.actor_actual();
  v_viva uuid;
  v_viva_vence_en timestamptz;
begin
  if v_tenant is null or v_actor is null then
    raise exception 'sin_negocio_abierto' using errcode = 'CV201';
  end if;
  perform portero.exigir_firma_de_identidad('identidad_invitar',
    array[uuid_send(v_tenant), uuid_send(v_actor), uuid_send(p_membresia), uuid_send(p_asignacion),
          uuid_send(p_cuenta), convert_to(p_rol_codigo, 'UTF8'),
          identidad.campo_de_firma(p_empresa), identidad.campo_de_firma(p_establecimiento)],
    p_vence, p_numero, p_firma);

  -- Lo nuevo: el permiso y, si es grave, los dos pasos.
  perform identidad.exigir_permiso('identidad.invitar', p_empresa, p_establecimiento);

  -- En fila por la cuenta: un reintento, u otra invitación a la misma cuenta al
  -- mismo tiempo, espera a la primera y ve lo que hizo.
  perform identidad.en_fila('invitar:' || v_tenant::text || ':' || p_cuenta::text);

  if exists (select 1 from identidad.membresia m where m.tenant_id = v_tenant and m.id = p_membresia) then
    if exists (select 1 from identidad.membresia m
               join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id
               where m.tenant_id = v_tenant and m.id = p_membresia and m.cuenta_id = p_cuenta
                 and a.id = p_asignacion and a.rol_codigo = p_rol_codigo
                 and a.empresa_id is not distinct from p_empresa
                 and a.establecimiento_id is not distinct from p_establecimiento) then
      return;
    end if;
    raise exception 'identificador_usado' using errcode = 'CV209';
  end if;

  if not exists (select 1 from identidad.rol r where r.codigo = p_rol_codigo and r.es_asignable_por_dueno) then
    raise exception 'rol_no_asignable' using errcode = 'CV204';
  end if;
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.situacion = 'activa') then
    raise exception 'cuenta_desconocida' using errcode = 'CV203';
  end if;

  select m.id, m.vence_en into v_viva, v_viva_vence_en
  from identidad.membresia m
  where m.tenant_id = v_tenant and m.cuenta_id = p_cuenta and m.situacion <> 'de_baja'
  for update;
  if v_viva is not null then
    if v_viva_vence_en is null or v_viva_vence_en > now() then
      raise exception 'ya_es_miembro' using errcode = 'CV210';
    end if;
    update identidad.membresia set situacion = 'de_baja' where tenant_id = v_tenant and id = v_viva;
    perform identidad.copiar_al_indice(v_viva, null);
  end if;

  insert into identidad.membresia (tenant_id, id, cuenta_id, es_automatica, situacion, vigente_desde_en, otorgada_por, motivo)
  values (v_tenant, p_membresia, p_cuenta, false, 'pendiente', now(), v_actor, 'invitacion');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, empresa_id, establecimiento_id)
  values (v_tenant, p_asignacion, p_membresia, p_rol_codigo, p_empresa, p_establecimiento);

  perform identidad.copiar_al_indice(p_membresia, null);
end
$$;

create or replace function identidad.aceptar_invitacion(p_tenant uuid, p_cuenta uuid, p_membresia uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid;
  v_estado text;
  v_vence_en timestamptz;
begin
  perform portero.exigir_firma_de_identidad('identidad_aceptar',
    array[uuid_send(p_tenant), uuid_send(p_cuenta), uuid_send(p_membresia)], p_vence, p_numero, p_firma);

  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.situacion = 'activa') then
    raise exception 'cuenta_desconocida' using errcode = 'CV203';
  end if;

  perform portero.poner(p_tenant, p_membresia, null, to_timestamp(p_vence));

  select m.cuenta_id, m.situacion, m.vence_en into v_cuenta, v_estado, v_vence_en
  from identidad.membresia m
  where m.tenant_id = p_tenant and m.id = p_membresia
  for update;
  if v_cuenta is null or v_cuenta <> p_cuenta then
    raise exception 'no_esta_en_el_negocio' using errcode = 'CV205';
  end if;
  if v_estado not in ('pendiente', 'activa') or (v_vence_en is not null and v_vence_en <= now()) then
    raise exception 'cambio_no_permitido' using errcode = 'CV206';
  end if;

  if v_estado = 'pendiente' then
    update identidad.membresia set situacion = 'activa' where tenant_id = p_tenant and id = p_membresia;
    perform identidad.copiar_al_indice(p_membresia, null);
  end if;

  perform portero.quitar(p_tenant, p_membresia);
end
$$;

create or replace function identidad.cambiar_estado(p_membresia uuid, p_version integer, p_estado text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid := nucleo.actor_actual();
  v_estado text;
  v_es_automatica boolean;
  v_version integer;
begin
  if v_tenant is null or v_actor is null then
    raise exception 'sin_negocio_abierto' using errcode = 'CV201';
  end if;
  perform portero.exigir_firma_de_identidad('identidad_cambiar_estado',
    array[uuid_send(v_tenant), uuid_send(v_actor), uuid_send(p_membresia), int4send(p_version), convert_to(p_estado, 'UTF8')],
    p_vence, p_numero, p_firma);

  perform identidad.bloquear_duenos();
  -- Lo nuevo: el permiso y, si es grave, los dos pasos.
  perform identidad.exigir_permiso('identidad.administrar', null, null);

  select m.situacion, m.es_automatica, m.version into v_estado, v_es_automatica, v_version
  from identidad.membresia m
  where m.tenant_id = v_tenant and m.id = p_membresia
  for update;
  if v_estado is null then
    raise exception 'no_esta_en_el_negocio' using errcode = 'CV205';
  end if;
  if v_es_automatica then
    raise exception 'membresia_automatica' using errcode = 'CV208';
  end if;
  if v_estado = p_estado then
    return;
  end if;
  if v_version <> p_version then
    raise exception 'version_distinta' using errcode = 'CV214';
  end if;
  if not ((v_estado = 'activa' and p_estado = 'suspendida')
          or (v_estado = 'suspendida' and p_estado = 'activa')
          or (v_estado <> 'de_baja' and p_estado = 'de_baja')) then
    raise exception 'cambio_no_permitido' using errcode = 'CV206';
  end if;

  update identidad.membresia set situacion = p_estado where tenant_id = v_tenant and id = p_membresia;
  if not identidad.quedan_duenos() then
    raise exception 'sin_dueno' using errcode = 'CV207';
  end if;
  perform identidad.copiar_al_indice(p_membresia, null);
end
$$;

create or replace function identidad.dar_asignacion(p_asignacion uuid, p_membresia uuid, p_rol_codigo text, p_empresa uuid, p_establecimiento uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid := nucleo.actor_actual();
  v_estado text;
  v_es_automatica boolean;
begin
  if v_tenant is null or v_actor is null then
    raise exception 'sin_negocio_abierto' using errcode = 'CV201';
  end if;
  perform portero.exigir_firma_de_identidad('identidad_dar_asignacion',
    array[uuid_send(v_tenant), uuid_send(v_actor), uuid_send(p_asignacion), uuid_send(p_membresia),
          convert_to(p_rol_codigo, 'UTF8'),
          identidad.campo_de_firma(p_empresa), identidad.campo_de_firma(p_establecimiento)],
    p_vence, p_numero, p_firma);

  -- Lo nuevo: el permiso y, si es grave, los dos pasos.
  perform identidad.exigir_permiso('identidad.administrar', p_empresa, p_establecimiento);

  perform identidad.en_fila('asignacion:' || v_tenant::text || ':' || p_asignacion::text);

  if exists (select 1 from identidad.asignacion a where a.tenant_id = v_tenant and a.id = p_asignacion) then
    if exists (select 1 from identidad.asignacion a
               where a.tenant_id = v_tenant and a.id = p_asignacion and a.membresia_id = p_membresia
                 and a.rol_codigo = p_rol_codigo
                 and a.empresa_id is not distinct from p_empresa
                 and a.establecimiento_id is not distinct from p_establecimiento) then
      return;
    end if;
    raise exception 'identificador_usado' using errcode = 'CV209';
  end if;

  if not exists (select 1 from identidad.rol r where r.codigo = p_rol_codigo and r.es_asignable_por_dueno) then
    raise exception 'rol_no_asignable' using errcode = 'CV204';
  end if;

  select m.situacion, m.es_automatica into v_estado, v_es_automatica
  from identidad.membresia m
  where m.tenant_id = v_tenant and m.id = p_membresia;
  if v_estado is null then
    raise exception 'no_esta_en_el_negocio' using errcode = 'CV205';
  end if;
  if v_es_automatica then
    raise exception 'membresia_automatica' using errcode = 'CV208';
  end if;
  if v_estado = 'de_baja' then
    raise exception 'cambio_no_permitido' using errcode = 'CV206';
  end if;

  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, empresa_id, establecimiento_id)
  values (v_tenant, p_asignacion, p_membresia, p_rol_codigo, p_empresa, p_establecimiento);
  perform identidad.copiar_al_indice(p_membresia, null);
end
$$;

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- Al final
-- ---------------------------------------------------------------------------
revoke create on schema identidad from coddvisor_identidad;
revoke create on schema portero from coddvisor_portero;
revoke coddvisor_identidad from current_user;
revoke coddvisor_portero from current_user;
