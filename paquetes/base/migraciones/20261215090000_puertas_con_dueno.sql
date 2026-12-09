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

-- Lo que piden a todo dueño de puertas la seguridad por fila (sus políticas
-- preguntan el negocio, la cuenta y si hay una puerta abierta) y los sellos
-- de BD-09 (quién escribe).
grant usage on schema nucleo to coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo;
grant execute on function nucleo.tenant_actual(), nucleo.cuenta_actual(), nucleo.puerta_abierta(), nucleo.actor_actual()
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

-- ---------------------------------------------------------------------------
-- Las puertas de identidad: coddvisor_puertas_identidad. Escriben las
-- cuentas, los negocios y sus integrantes; leen el plan del negocio por
-- configuracion.derecho_del_negocio.
-- ---------------------------------------------------------------------------
-- reemplaza: identidad.vaciar_invitaciones_vencidas pasa a ser puerta, porque
-- escribe lo de cuentas y la llama empleo. Las cuatro lecturas que empleo le
-- pide a identidad (tiene_permiso, es_integrante, membresia_vigente y
-- ultima_entrada_antes_de) también: así empleo las ejecuta sin leer las tablas
-- de cuentas ni las sesiones. Cambia solo security definer; el cuerpo es el
-- mismo, y su search_path ya está vacío.
alter function identidad.vaciar_invitaciones_vencidas(integer) security definer;
alter function identidad.tiene_permiso(text, uuid) security definer;
alter function identidad.es_integrante(uuid) security definer;
alter function identidad.membresia_vigente() security definer;
alter function identidad.ultima_entrada_antes_de(timestamptz, uuid[]) security definer;

grant usage on schema identidad, control, configuracion to coddvisor_puertas_identidad;
grant select, insert, update on
  control.alta_permitida,
  control.membresia_de_cuenta,
  control.segundo_paso,
  identidad.asignacion,
  identidad.invitacion,
  identidad.membresia,
  identidad.operacion
  to coddvisor_puertas_identidad;
grant select, insert on
  control.alta_de_negocio,
  control.segundo_paso_dado,
  nucleo.empresa,
  nucleo.establecimiento,
  nucleo.tenant
  to coddvisor_puertas_identidad;
grant select, update on
  control.cuenta,
  control.proveedor_cuenta,
  control.sesion
  to coddvisor_puertas_identidad;
grant select on
  configuracion.derecho,
  configuracion.plan,
  configuracion.plan_del_negocio,
  control.equipo_coddvisor,
  identidad.permiso,
  identidad.permiso_de_rol,
  identidad.regla,
  identidad.rol,
  identidad.rol_que_se_da
  to coddvisor_puertas_identidad;
grant execute on function
  configuracion.derecho_del_negocio(text),
  identidad.anotar_operacion(uuid, text, text, jsonb),
  identidad.es_principal(uuid),
  identidad.exigir_permiso(text, uuid, boolean, uuid, boolean),
  identidad.huella(jsonb),
  identidad.olvidar_correo_de_invitacion(uuid, text),
  identidad.operacion_hecha(uuid, text, text, text),
  identidad.puede_dar(uuid, text, uuid),
  identidad.quedan_duenos(uuid),
  identidad.regla_de(text),
  identidad.revisar_contexto(),
  identidad.revisar_rol_que_doy(uuid, text, uuid),
  identidad.revisar_sobre(uuid, identidad.membresia),
  identidad.revisar_tope(integer),
  identidad.tiene_permiso_en_todo(text),
  identidad.token_de_invitacion(uuid, uuid),
  identidad.trabar_integrantes(uuid),
  identidad.vencer_invitaciones(),
  nucleo.contexto_firmado(),
  nucleo.firma_del_contexto(text),
  nucleo.firmar_contexto(uuid, uuid),
  nucleo.uuid_nuevo()
  to coddvisor_puertas_identidad;

select nucleo.preparar_puerta('identidad.abrir_negocio(uuid, text, text, text, text, text, text, text, text)');
select nucleo.preparar_puerta('identidad.aceptar_invitacion(uuid, text)');
select nucleo.preparar_puerta('identidad.agregar_local(uuid, text, text, text, text, text)');
select nucleo.preparar_puerta('identidad.ajuste_del_segundo_paso(uuid)');
select nucleo.preparar_puerta('identidad.anotar_mi_segundo_paso(text)');
select nucleo.preparar_puerta('identidad.anotar_segundo_paso(text)');
select nucleo.preparar_puerta('identidad.cambiar_rol(uuid, uuid, uuid, integer, text, uuid)');
select nucleo.preparar_puerta('identidad.cambiar_situacion(uuid, uuid, uuid, integer, text)');
select nucleo.preparar_puerta('identidad.cancelar_invitacion(uuid, uuid)');
select nucleo.preparar_puerta('identidad.codigo_equivocado()');
select nucleo.preparar_puerta('identidad.copiar_membresia()');
select nucleo.preparar_puerta('identidad.dar_mi_segundo_paso(uuid, bigint)');
select nucleo.preparar_puerta('identidad.dar_segundo_paso(uuid, bigint)');
select nucleo.preparar_puerta('identidad.es_del_equipo(uuid)');
select nucleo.preparar_puerta('identidad.es_integrante(uuid)');
select nucleo.preparar_puerta('identidad.integrantes(timestamptz, uuid, integer)');
select nucleo.preparar_puerta('identidad.invitaciones_pendientes()');
select nucleo.preparar_puerta('identidad.invitar(uuid, uuid, text, text, uuid)');
select nucleo.preparar_puerta('identidad.membresia_vigente()');
select nucleo.preparar_puerta('identidad.mi_codigo_equivocado()');
select nucleo.preparar_puerta('identidad.mi_segundo_paso()');
select nucleo.preparar_puerta('identidad.olvidar_cuenta(uuid)');
select nucleo.preparar_puerta('identidad.revisar_alta_de_cuenta()');
select nucleo.preparar_puerta('identidad.roles_que_doy()');
select nucleo.preparar_puerta('identidad.segundo_paso_de_la_cuenta()');
select nucleo.preparar_puerta('identidad.segundo_paso_vigente(uuid)');
select nucleo.preparar_puerta('identidad.tiene_permiso(text, uuid)');
select nucleo.preparar_puerta('identidad.ultima_entrada_antes_de(timestamptz, uuid[])');
select nucleo.preparar_puerta('identidad.vaciar_invitaciones_vencidas(integer)');
select nucleo.preparar_puerta('identidad.ver_invitacion(uuid, text)');
