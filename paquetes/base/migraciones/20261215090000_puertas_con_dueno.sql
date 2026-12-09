-- Las puertas con el dueño de su área (R10 de Talento, BD-14, RNF-SEG-01).
-- Solo agrega.
--
-- Una puerta es una función security definer: corre con los permisos de su
-- dueño. En la base real migra el «postgres» de Supabase, que se salta la
-- seguridad por fila, y PostgreSQL mira ese permiso contra el dueño de la
-- función, no contra quien la llama. Mientras las puertas sean de quien
-- migra, la seguridad por fila no es una segunda red detrás del filtro de
-- cada puerta. Aquí cada puerta pasa a un rol de su área que no se la salta,
-- no entra, no borra y tiene solo los permisos que usan sus puertas, dados
-- tabla por tabla en esta migración (la foto los muestra). Lo que un área
-- escribe de otra lo pide por una puerta de esa área, con un permiso de
-- ejecutar que se ve aquí.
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
    -- De más: entrar, saltarse la seguridad por fila, crear roles o bases,
    -- replicar, recibir el rol de otro (heredaría sus permisos), dárselo a
    -- alguien que no es quien migra, o tener ya en esta base un permiso, un
    -- permiso por omisión o algo suyo (pg_shdepend los anota todos): lo que
    -- cada rol puede, lo da solo esta migración, a la vista.
    elsif exists (select 1 from pg_catalog.pg_roles r
                  where r.rolname = v_rol
                    and (r.rolsuper or r.rolbypassrls or r.rolcanlogin or r.rolcreatedb or r.rolcreaterole
                         or r.rolreplication
                         or exists (select 1 from pg_catalog.pg_auth_members a where a.member = r.oid)
                         or exists (select 1 from pg_catalog.pg_auth_members a
                                    where a.roleid = r.oid and a.member <> current_user::regrole)
                         or exists (select 1 from pg_catalog.pg_shdepend d
                                    where d.refclassid = 'pg_catalog.pg_authid'::regclass and d.refobjid = r.oid
                                      and d.dbid in (0, (select oid from pg_catalog.pg_database
                                                         where datname = pg_catalog.current_database()))))) then
      raise exception 'El rol % ya existe con permisos de más', v_rol using errcode = 'CV028';
    end if;
  end loop;
end
$$;

comment on role coddvisor_puertas_nucleo is 'Dueño de las puertas del núcleo y del portero. No entra, no se salta la seguridad por fila y no borra; solo lee lo que piden el portero y el contexto.';
comment on role coddvisor_puertas_identidad is 'Dueño de las puertas de identidad (cuentas, negocios, integrantes). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.';
comment on role coddvisor_puertas_empleo is 'Dueño de las puertas de empleo (avisos, postulaciones, la cola del equipo). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.';

-- Quien migra recibe los tres roles para poder darles sus puertas y, después,
-- reemplazarlas con create or replace sin cambiarles el dueño.
grant coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo to current_user;

-- Lo que piden a todo dueño de puertas la seguridad por fila (sus políticas
-- preguntan el negocio y la cuenta) y los sellos de BD-09 (quién escribe). Si
-- hay una puerta firmada abierta lo pregunta solo la política de las tablas de
-- la persona, que son de empleo.
grant usage on schema nucleo to coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo;
grant execute on function nucleo.tenant_actual(), nucleo.cuenta_actual(), nucleo.actor_actual()
  to coddvisor_puertas_nucleo, coddvisor_puertas_identidad, coddvisor_puertas_empleo;
grant execute on function nucleo.puerta_abierta() to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- nucleo.rol_de_puertas: el área de cada esquema, en un solo lugar. La usan
-- preparar_puerta y el verificador. Un módulo nuevo con puertas suma su línea
-- aquí (con -- reemplaza:), en la migración que crea su rol.
-- ---------------------------------------------------------------------------
create function nucleo.rol_de_puertas(p_esquema name)
returns name
language sql
immutable
set search_path = ''
as $$
  select case p_esquema
    when 'nucleo' then 'coddvisor_puertas_nucleo'
    when 'portero' then 'coddvisor_puertas_nucleo'
    when 'identidad' then 'coddvisor_puertas_identidad'
    when 'empleo' then 'coddvisor_puertas_empleo'
  end::name
$$;
comment on function nucleo.rol_de_puertas(name) is
  'El rol de puertas dueño de las puertas de un esquema, o vacío si el esquema no tiene. Lo usan nucleo.preparar_puerta y el verificador (BD-14).';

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
  v_rol := nucleo.rol_de_puertas(v_esquema);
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
-- llave y el secreto del portero, si la cuenta y la sesión siguen vivas y
-- quién es integrante; no escriben ninguna tabla. De la cuenta y la sesión,
-- que no tienen seguridad por fila, leen solo las columnas que usan: nunca el
-- nombre, el correo, la imagen, el navegador ni el resumen del token.
-- ---------------------------------------------------------------------------
grant usage on schema portero, control, identidad to coddvisor_puertas_nucleo;
grant select on
  control.llave_del_portero,
  control.secreto_del_portero,
  control.segundo_paso_dado,
  identidad.membresia,
  nucleo.tenant
  to coddvisor_puertas_nucleo;
grant select (id, estado, situacion) on control.cuenta to coddvisor_puertas_nucleo;
grant select (id, cuenta_id, estado, vence_en) on control.sesion to coddvisor_puertas_nucleo;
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
-- ultima_entrada_antes_de) también: así empleo las ejecuta sin leer los
-- permisos, las asignaciones ni las sesiones. Cambia solo security definer; el cuerpo es el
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
  control.proveedor_cuenta
  to coddvisor_puertas_identidad;
-- De la sesión, todo menos el resumen del token, que solo mira el servidor.
grant update on control.sesion to coddvisor_puertas_identidad;
grant select (id, cuenta_id, estado, vence_en, agente, creado_en, actualizado_en)
  on control.sesion to coddvisor_puertas_identidad;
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

-- ---------------------------------------------------------------------------
-- Las puertas de empleo: coddvisor_puertas_empleo. Escriben los avisos, las
-- postulaciones, los mensajes y las entrevistas, y lo que el equipo de
-- Coddvisor revisa; de cuentas y negocios solo leen. Lo demás de identidad
-- lo piden a sus puertas: no leen sus permisos ni sus sesiones.
-- ---------------------------------------------------------------------------
grant usage on schema empleo, identidad, control, configuracion to coddvisor_puertas_empleo;
grant insert, select, update on
  -- reportes_del_dia e intento_de_revisar_ruc se anotan con on conflict … do update
  control.intento_de_revisar_ruc,
  control.postulacion_vista,
  control.reportes_del_dia,
  control.reporte_contado_de_cuenta,
  control.reporte_de_aviso,
  control.revision_del_equipo,
  empleo.aviso,
  empleo.aviso_opcion,
  empleo.aviso_publicado,
  empleo.bloqueo,
  empleo.celular_visto,
  empleo.entrevista,
  empleo.mensaje,
  empleo.opcion_publicada,
  empleo.operacion,
  empleo.operacion_de_persona,
  empleo.perfil_postulante,
  empleo.postulacion,
  empleo.postulacion_evento,
  empleo.silencio
  to coddvisor_puertas_empleo;
grant insert, select on
  control.aviso_publicado_de,
  control.cancelacion_del_negocio,
  -- olvidar anota con on conflict (resumen) do nothing, que lee la tabla
  control.olvido,
  control.verificacion_negocio,
  empleo.aviso_version,
  empleo.publicacion_usada
  to coddvisor_puertas_empleo;
grant insert on
  control.lectura_del_equipo
  to coddvisor_puertas_empleo;
grant select on
  configuracion.derecho,
  configuracion.plan,
  configuracion.plan_del_negocio,
  control.equipo_coddvisor,
  control.membresia_de_cuenta,
  empleo.consentimiento_version,
  empleo.motivo_de_reporte,
  empleo.motivo_de_respuesta,
  empleo.motivo_del_equipo,
  empleo.oficio,
  empleo.politica,
  empleo.transicion,
  empleo.unidad_de_pago,
  identidad.membresia,
  nucleo.empresa,
  nucleo.establecimiento,
  nucleo.moneda,
  nucleo.parametro_legal,
  nucleo.tenant
  to coddvisor_puertas_empleo;
-- De la cuenta, solo si sigue viva (empleo.trabar_persona_viva): nunca el
-- nombre, el correo ni la imagen, porque control.cuenta no tiene seguridad
-- por fila.
grant select (id, estado) on control.cuenta to coddvisor_puertas_empleo;
grant execute on function
  configuracion.derecho_del_negocio(text),
  empleo.anotar_operacion(uuid,text,uuid),
  empleo.anotar_operacion_de_persona(uuid,uuid,text,uuid,text,jsonb),
  empleo.anotar_operacion_del_negocio(uuid,text,uuid,text,jsonb),
  empleo.anotar_reporte(uuid,uuid,text,uuid,text,boolean),
  empleo.anotar_verificacion_de(uuid,text,boolean,text,timestamp with time zone,uuid),
  empleo.anotar_vista_sin_cupo(uuid,uuid,text,text),
  empleo.consentimiento_vigente(),
  empleo.cupo_ocupado(uuid,text),
  empleo.dia_de_cada_postulacion(uuid,uuid[]),
  empleo.entrevista_vigente(uuid),
  empleo.horas_celular_despues(text,timestamp with time zone),
  empleo.huella(jsonb),
  empleo.inicio_de_hoy(text),
  empleo.local_de_la_postulacion(uuid,uuid),
  empleo.motivos_respaldados(uuid,uuid,integer),
  empleo.negocio_bloqueado(uuid,uuid),
  empleo.olvidar_persona_de(uuid,boolean),
  empleo.operacion_de_persona_hecha(uuid,uuid,text,text),
  empleo.operacion_del_negocio_hecha(uuid,text,text),
  empleo.operacion_hecha(uuid,text,uuid),
  empleo.pasos_del_negocio(text),
  empleo.plazo_menor_de_hoy(text),
  empleo.politica_de_hoy(text,text),
  empleo.politica_vigente(text,text,date),
  empleo.reportes_del_caso(uuid),
  empleo.revisar_cancelaciones(uuid,uuid,text),
  empleo.revisar_contexto(),
  empleo.revisar_equipo(),
  empleo.revisar_lote(integer),
  empleo.revisar_permiso(text,uuid),
  empleo.revisar_persona(),
  empleo.revisar_tope_de_mensajes(uuid,text,text,text),
  empleo.revisar_trabajo(),
  empleo.situacion_a_la_vista(text,timestamp with time zone),
  empleo.texto_de_mensaje(text),
  empleo.trabar_mi_entrevista(uuid,uuid),
  empleo.trabar_persona(uuid),
  empleo.trabar_persona_viva(uuid),
  empleo.trabar_postulacion_del_negocio(uuid,uuid),
  empleo.ultima_entrevista(uuid),
  empleo.vaciar_postulacion(uuid),
  identidad.es_integrante(uuid),
  identidad.membresia_vigente(),
  identidad.olvidar_cuenta(uuid),
  identidad.tiene_permiso(text,uuid),
  identidad.ultima_entrada_antes_de(timestamp with time zone,uuid[]),
  identidad.vaciar_invitaciones_vencidas(integer),
  nucleo.abrir_puerta(text),
  nucleo.cerrar_puerta(),
  nucleo.contexto_firmado(),
  nucleo.equipo_actual(),
  nucleo.firmar_contexto(uuid,uuid),
  nucleo.parametro_vigente(text,text,date),
  nucleo.uuid_nuevo()
  to coddvisor_puertas_empleo;

select nucleo.preparar_puerta('empleo.aceptar_entrevista(uuid,uuid,integer)');
select nucleo.preparar_puerta('empleo.anotar_verificacion(text,text,boolean,text,timestamp with time zone)');
select nucleo.preparar_puerta('empleo.aviso_del_caso(uuid,uuid,uuid)');
select nucleo.preparar_puerta('empleo.bloquear_negocio(uuid,uuid)');
select nucleo.preparar_puerta('empleo.cancelar_entrevista_del_negocio(uuid,uuid,integer)');
select nucleo.preparar_puerta('empleo.cancelar_mi_entrevista(uuid,uuid,integer)');
select nucleo.preparar_puerta('empleo.cerrar_aviso(uuid,uuid)');
select nucleo.preparar_puerta('empleo.cola_del_equipo(integer)');
select nucleo.preparar_puerta('empleo.contacto_de_postulacion(uuid,uuid)');
select nucleo.preparar_puerta('empleo.escribir_mensaje_del_negocio(uuid,uuid,text)');
select nucleo.preparar_puerta('empleo.escribir_mi_mensaje(uuid,uuid,text)');
select nucleo.preparar_puerta('empleo.exponer_aviso(uuid)');
select nucleo.preparar_puerta('empleo.guardar_aviso(uuid,uuid,uuid,text,text,text,boolean,jsonb,integer)');
select nucleo.preparar_puerta('empleo.guardar_perfil(uuid,jsonb,integer)');
select nucleo.preparar_puerta('empleo.leer_caso(uuid)');
select nucleo.preparar_puerta('empleo.leer_postulaciones(uuid,uuid[])');
select nucleo.preparar_puerta('empleo.lugar_del_aviso(uuid,uuid,uuid,uuid,boolean)');
select nucleo.preparar_puerta('empleo.mensajes_del_negocio(uuid,uuid,integer)');
select nucleo.preparar_puerta('empleo.mi_cupo(text)');
select nucleo.preparar_puerta('empleo.mi_entrevista(uuid)');
select nucleo.preparar_puerta('empleo.mi_perfil()');
select nucleo.preparar_puerta('empleo.mi_postulacion(uuid)');
select nucleo.preparar_puerta('empleo.mis_mensajes(uuid,uuid,integer)');
select nucleo.preparar_puerta('empleo.mis_postulaciones(uuid,integer)');
select nucleo.preparar_puerta('empleo.olvidar_persona(uuid)');
select nucleo.preparar_puerta('empleo.postulaciones_del_aviso(uuid,uuid,integer)');
select nucleo.preparar_puerta('empleo.postular(uuid,uuid,integer,integer)');
select nucleo.preparar_puerta('empleo.proponer_entrevista(uuid,uuid,date,time without time zone,text)');
select nucleo.preparar_puerta('empleo.publicar_aviso(uuid,uuid,text)');
select nucleo.preparar_puerta('empleo.reportar_aviso(uuid,uuid,text)');
select nucleo.preparar_puerta('empleo.reportar_desde_postulacion(uuid,uuid,text)');
select nucleo.preparar_puerta('empleo.resolver_revision(uuid,boolean,text)');
select nucleo.preparar_puerta('empleo.responder(uuid,uuid,text,text,integer)');
select nucleo.preparar_puerta('empleo.retirar_postulacion(uuid,uuid)');
select nucleo.preparar_puerta('empleo.seguimiento_de_postulacion(uuid)');
select nucleo.preparar_puerta('empleo.silenciar_conversacion(uuid,uuid,boolean)');
select nucleo.preparar_puerta('empleo.trabajo_anonimizar_vencidos(integer,uuid,boolean)');
select nucleo.preparar_puerta('empleo.trabajo_anotar_verificacion(uuid,uuid,text,text,boolean,text,timestamp with time zone)');
select nucleo.preparar_puerta('empleo.trabajo_negocios_por_revisar(integer)');
select nucleo.preparar_puerta('empleo.trabajo_ruc_de(uuid)');
select nucleo.preparar_puerta('empleo.zona_del_aviso(uuid,uuid,uuid,uuid)');
