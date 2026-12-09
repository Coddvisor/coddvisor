-- Las puertas con el dueño de su área (R10 de Talento, BD-14, RNF-SEG-01).
-- Solo agrega.
--
-- Una puerta es una función security definer: corre con los permisos de su
-- dueño. En la base real migra el «postgres» de Supabase, que se salta la
-- seguridad por fila, y PostgreSQL mira ese permiso contra el dueño de la
-- función, no contra quien la llama. Mientras las puertas sean de quien
-- migra, la seguridad por fila no es una segunda red detrás del filtro de
-- cada puerta. Aquí cada puerta pasa a un rol de su área que no se la salta,
-- no entra y solo tiene permiso sobre las tablas de su área. Lo que un área
-- necesita de otra lo pide por una función de esa área, con un permiso de
-- ejecutar que se ve en esta migración.
--
-- Errores propios:
--   CV096  la función no es una puerta: no es security definer o su search_path no está vacío
--   CV097  el esquema de la función no tiene rol de puertas
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- Los tres roles. Son del clúster: se crean solo si faltan, y si ya existen
-- se exige que no tengan permisos de más. Ninguno entra: solo son dueños.
-- ---------------------------------------------------------------------------
do $$
declare
  v_rol text;
begin
  foreach v_rol in array array['coddvisor_puertas_nucleo', 'coddvisor_puertas_identidad', 'coddvisor_puertas_empleo'] loop
    if not exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      execute format('create role %I nologin nosuperuser nobypassrls nocreatedb nocreaterole', v_rol);
    elsif exists (select 1 from pg_catalog.pg_roles
                  where rolname = v_rol
                    and (rolsuper or rolbypassrls or rolcanlogin or rolcreatedb or rolcreaterole)) then
      raise exception 'El rol % ya existe con permisos de más', v_rol using errcode = 'CV028';
    end if;
  end loop;
end
$$;

comment on role coddvisor_puertas_nucleo is 'Dueño de las puertas del núcleo y del portero. No entra, no se salta la seguridad por fila y solo toca las tablas del núcleo y del portero.';
comment on role coddvisor_puertas_identidad is 'Dueño de las puertas de identidad (cuentas, negocios, integrantes). No entra, no se salta la seguridad por fila y solo toca las tablas de cuentas.';
comment on role coddvisor_puertas_empleo is 'Dueño de las puertas de empleo (avisos, postulaciones, la cola del equipo). No entra, no se salta la seguridad por fila y solo toca las tablas de empleo.';

-- Quien migra recibe los tres roles para poder darles sus puertas y, después,
-- reemplazarlas con create or replace sin cambiarles el dueño.
grant coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo to current_user;

-- Lo que pide la seguridad por fila a todo dueño de puertas: sus políticas
-- preguntan el negocio, la cuenta y si hay una puerta abierta.
grant usage on schema nucleo to coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo;
grant execute on function nucleo.tenant_actual(), nucleo.cuenta_actual(), nucleo.puerta_abierta()
  to coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- nucleo.preparar_puerta: la gemela de nucleo.preparar_tabla. Toda puerta
-- nueva nace con su dueño por aquí, en la misma migración que la crea.
-- ---------------------------------------------------------------------------
create function nucleo.preparar_puerta(p_funcion regprocedure)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_esquema name;
  v_definer boolean;
  v_config text[];
  v_rol name;
begin
  select n.nspname, p.prosecdef, p.proconfig
    into strict v_esquema, v_definer, v_config
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
   where p.oid = p_funcion;
  if not v_definer or not ('search_path=""' = any (coalesce(v_config, '{}'))) then
    raise exception 'La función % no es una puerta: tiene que ser security definer con el search_path vacío', p_funcion
      using errcode = 'CV096';
  end if;
  -- El área de cada esquema. Un módulo nuevo con puertas suma su línea aquí,
  -- en la migración que crea su rol.
  v_rol := case v_esquema
    when 'nucleo' then 'coddvisor_puertas_nucleo'
    when 'portero' then 'coddvisor_puertas_nucleo'
    when 'identidad' then 'coddvisor_puertas_identidad'
    when 'empleo' then 'coddvisor_puertas_empleo'
  end;
  if v_rol is null then
    raise exception 'El esquema % no tiene rol de puertas', v_esquema using errcode = 'CV097';
  end if;
  execute format('revoke execute on function %s from public', p_funcion);
  -- Cambiar el dueño pide que el nuevo pueda crear en el esquema. Se le da
  -- solo mientras dura el cambio: con create permanente, una puerta con SQL
  -- dinámico podría crear objetos.
  execute format('grant create on schema %I to %I', v_esquema, v_rol);
  execute format('alter function %s owner to %I', p_funcion, v_rol);
  execute format('revoke create on schema %I from %I', v_esquema, v_rol);
end
$$;
comment on function nucleo.preparar_puerta(regprocedure) is
  'Le da a una puerta (security definer con search_path vacío) el rol de puertas de su área como dueño, y le quita el permiso a PUBLIC. La llama solo quien migra, en la migración que crea la puerta (BD-14).';

-- ---------------------------------------------------------------------------
-- Las puertas del núcleo y del portero: coddvisor_puertas_nucleo. Leen la
-- llave y el secreto del portero, las sesiones y quién es integrante; no
-- escriben ninguna tabla.
-- ---------------------------------------------------------------------------
grant usage on schema portero, control, identidad to coddvisor_puertas_nucleo;
grant select on
  control.cuenta,
  control.llave_del_portero,
  control.secreto_del_portero,
  control.segundo_paso_dado,
  control.sesion,
  identidad.membresia,
  nucleo.tenant
  to coddvisor_puertas_nucleo;
grant execute on function
  nucleo.actor_actual(),
  nucleo.marca_de_transaccion(),
  identidad.es_del_equipo(uuid)
  to coddvisor_puertas_nucleo;

select nucleo.preparar_puerta('nucleo.abrir_puerta(text)');
select nucleo.preparar_puerta('nucleo.contexto_firmado()');
select nucleo.preparar_puerta('nucleo.equipo_actual()');
select nucleo.preparar_puerta('nucleo.firma_del_contexto(text)');
select nucleo.preparar_puerta('nucleo.firmar_contexto(uuid, uuid)');
select nucleo.preparar_puerta('nucleo.firmar_equipo(uuid)');
select nucleo.preparar_puerta('nucleo.puerta_abierta()');
select nucleo.preparar_puerta('nucleo.sellar_fila_de_control()');
select nucleo.preparar_puerta('portero.abrir_equipo(text, uuid, uuid)');
select nucleo.preparar_puerta('portero.abrir_negocio(text, uuid, uuid)');
select nucleo.preparar_puerta('portero.abrir_persona(text, uuid)');
select nucleo.preparar_puerta('portero.revisar_llave(text)');
