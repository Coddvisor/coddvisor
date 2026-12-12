-- olvidar: las cuentas de coddvisor-sistema no pasan al sistema nuevo (decisión del 11-dic-2026); sus datos personales se vacían, sus filas quedan eliminadas, las huellas vencidas se borran y las cuentas de Supabase Auth se borran
--
-- Olvidar las cuentas de la entrada vieja.
--
-- Decisión de la fundadora del 11-dic-2026: las cuentas que existen en
-- coddvisor-sistema no pasan al sistema nuevo. Desde el corte de /api del panel
-- (solicitud #377) ninguna puede entrar, y sin producto detrás sus datos ya no
-- tienen la finalidad que dice el aviso de privacidad (Ley 29733: se conservan
-- solo el tiempo necesario para su finalidad). La propuesta, con el inventario
-- y el porqué de cada paso: arquitectura/propuestas/borrar-las-cuentas-de-la-entrada-vieja.md.
--
-- Qué hace, todo en esta transacción:
--   * Vacía cada dato personal de las cuentas y de los negocios que abrieron:
--     el correo, el nombre y el identificador de Supabase de cada cuenta; el
--     nombre, el RUC, el régimen y el distrito de cada negocio, empresa y local;
--     lo que escribieron en «¿A qué se dedica?».
--   * Deja eliminado (BD-18) todo lo que cuelga de ellas: cuentas, accesos,
--     negocios, empresas, locales, membresías, roles y sesiones cerradas. Las
--     filas quedan, vacías: así nada que las nombre falla.
--   * Borra las huellas vencidas de los cupos y de los permisos de alta. Cada
--     fila es entera la huella de una persona (una IP, un correo), ya no sirve
--     y no explica ningún número: guardarla vacía no se puede, porque la
--     huella es su clave. Una huella de cupo que todavía corre (a lo más un
--     día) no se borra (BD-18): queda, y la borra vencida la próxima migración
--     de olvido, la que acompaña el retiro del aviso de privacidad.
--   * Borra las cuentas de Supabase Auth, con sus formas de entrar, sus apps
--     de códigos, sus sesiones y su registro. Fuera de Supabase (la base de
--     prueba) ese esquema no existe y no se toca.
--
-- Qué no hace, a propósito:
--   * No olvida nada de la comunidad ni el registro de entradas: ninguna ruta
--     los escribió (la comunidad no abrió para escribir y nadie anota
--     entradas). Si alguno tiene filas, la migración se detiene antes de tocar
--     nada: olvidarlos pide su propio trabajo.
--   * No borra las copias de respaldo: las cuentas siguen en ellas hasta que
--     salen, como dice el aviso de privacidad.
--
-- Por qué en una migración: nadie ejecuta SQL a mano en la base real, y este
-- es el camino revisado que llega a ella. Lo de Supabase Auth va aquí y no por
-- su API de administración: así todo ocurre entero o no ocurre, no hace falta
-- otra llave, y borrar por la API anotaría en el registro de Supabase un
-- «user_deleted» con el correo de cada cuenta. Si Supabase no deja borrar a
-- quien migra, esa parte se deshace sola y la migración sigue con lo demás.
-- Lo dice en un aviso, que el migrador de hoy no muestra: lo que vale es
-- mirar el panel después, y si quedan cuentas las borra un administrador ahí
-- (la propuesta dice cómo). En ese caso el identificador de Supabase de cada
-- cuenta queda, para que la misma cuenta de Supabase no pueda registrarse
-- otra vez como una cuenta nueva mientras siga existiendo.
--
-- Lo olvidado no cambia: al final, un candado en cada tabla vaciada rechaza
-- todo cambio de una fila olvidada que no sea vaciarla más.

-- ---------------------------------------------------------------------------
-- Antes de tocar nada
-- ---------------------------------------------------------------------------
-- Las tablas de un negocio tienen la seguridad por fila forzada: solo quien se
-- la salta (superusuario o «bypassrls», como postgres en Supabase) ve las
-- filas de todos los negocios. Si quien migra no puede y hay negocios, lo que
-- no ve quedaría sin olvidar sin avisar. Igual que en
-- 20261202120100_estado_en_toda_tabla.sql, la migración se detiene antes.
do $$
begin
  if exists (select 1 from control.negocio)
     and not exists (select 1 from pg_catalog.pg_roles r
                     where r.rolname = current_user and (r.rolsuper or r.rolbypassrls)) then
    raise exception 'quien migra no ve las filas de todos los negocios: lo que no ve quedaría sin olvidar';
  end if;
end
$$;

-- Lo que esta migración no sabe olvidar no puede existir. Ninguna ruta lo
-- escribió: si aparece, alguien lo escribió por otro camino y hay que mirarlo
-- antes. Los mensajes no llevan datos: el registro de la corrida es público.
do $$
begin
  -- Toda puerta de la comunidad que actúa por una cuenta traba antes su fila
  -- de participante: sin participantes, ninguna cuenta tiene perfil, ni
  -- publicó, ni marcó, ni sigue, ni pidió correos.
  if exists (select 1 from comunidad.participante)
     or exists (select 1 from comunidad.perfil_reservado p where p.cuenta_id is not null)
     or exists (select 1 from comunidad.sin_firma s where s.cuenta_id is not null) then
    raise exception 'hay datos de la comunidad atados a una cuenta: esta migración no los olvida';
  end if;
  -- El registro de entradas existe, pero nadie lo escribe. Es un libro con la
  -- IP de cada entrada, y su regla de origen no deja vaciarla. Una entrada sin
  -- IP (de una caja o automática) no dice quién era: no detiene nada.
  if exists (select 1 from identidad.entrada e where e.direccion_internet is not null) then
    raise exception 'hay entradas anotadas con su dirección de internet: esta migración no las olvida';
  end if;
  -- Con un permiso de alta vigente (dura diez minutos) alguien todavía podría
  -- abrir una cuenta mientras se olvidan las demás: se espera a que venza.
  if exists (select 1 from control.alta_permitida a where a.vence_en > now()) then
    raise exception 'hay un permiso de alta vigente: espere diez minutos a que venza y vuelva a correr las migraciones';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Las columnas personales se pueden vaciar
-- ---------------------------------------------------------------------------
-- Solo en una fila eliminada: lo dice una regla nueva en cada tabla. El
-- detalle del rubro está en un libro, que siempre dice activo: ahí lo vacía
-- solo una migración de olvido, que apaga su candado mientras tanto.
alter table nucleo.tenant alter column nombre drop not null;
alter table nucleo.empresa alter column nombre drop not null;
alter table nucleo.establecimiento alter column nombre drop not null;
alter table control.negocio alter column nombre drop not null;
alter table control.cuenta alter column correo drop not null;
alter table control.cuenta alter column nombre drop not null;
alter table control.cuenta alter column proveedor_cuenta_id drop not null;
alter table configuracion.detalle_del_rubro alter column texto drop not null;

alter table nucleo.tenant add constraint tenant_vacio_solo_eliminado
  check (nombre is not null or estado = 'eliminado');
alter table nucleo.empresa add constraint empresa_vacia_solo_eliminada
  check (nombre is not null or estado = 'eliminado');
alter table nucleo.establecimiento add constraint establecimiento_vacio_solo_eliminado
  check (nombre is not null or estado = 'eliminado');
alter table control.negocio add constraint negocio_vacio_solo_eliminado
  check (nombre is not null or estado = 'eliminado');
alter table control.cuenta add constraint cuenta_vacia_solo_eliminada
  check ((correo is not null and nombre is not null and proveedor_cuenta_id is not null) or estado = 'eliminado');

comment on constraint tenant_vacio_solo_eliminado on nucleo.tenant is 'El nombre queda vacío solo en un negocio eliminado: se vació al olvidar a quien lo abrió.';
comment on constraint empresa_vacia_solo_eliminada on nucleo.empresa is 'El nombre queda vacío solo en una empresa eliminada: se vació al olvidar a quien la abrió.';
comment on constraint establecimiento_vacio_solo_eliminado on nucleo.establecimiento is 'El nombre queda vacío solo en un local eliminado: se vació al olvidar a quien lo abrió.';
comment on constraint negocio_vacio_solo_eliminado on control.negocio is 'El nombre queda vacío solo en un negocio eliminado: se vació al olvidar a quien lo abrió.';
comment on constraint cuenta_vacia_solo_eliminada on control.cuenta is 'El correo, el nombre y el identificador del proveedor quedan vacíos solo en una cuenta eliminada: se vaciaron al olvidarla.';

comment on column nucleo.tenant.nombre is '[personal] Nombre con el que el cliente se reconoce. Puede ser el de su dueña. Vacío solo en un negocio eliminado, al olvidar a quien lo abrió.';
comment on column nucleo.empresa.nombre is '[personal] Nombre con el que el dueño reconoce el negocio. Puede ser el de su dueña. Vacío solo en una empresa eliminada, al olvidar a quien la abrió.';
comment on column nucleo.empresa.identificador_tributario is '[personal] Número con que la empresa está inscrita ante el fisco de su país: en el Perú, el RUC. Vacío si todavía no lo tiene, o en una empresa eliminada. El de una persona natural lleva dentro su número de documento. Su forma la revisa el paquete del país.';
comment on column nucleo.empresa.regimen_codigo is '[personal] Régimen tributario que eligió, del catálogo de su país. El de una persona natural deja ver en qué rango están sus ingresos. Vacío si no eligió ninguno (no lo sabe y lo ve con su contador), si todavía no tiene número tributario, o en una empresa eliminada.';
comment on column nucleo.establecimiento.localidad is '[personal] Distrito, comuna o barrio del local, como lo escribe el dueño: en el Perú, el distrito. Vacía si no la dijo, o en un local eliminado. Puede ser donde vive su dueña. El código oficial llega después, con el paquete del país.';
comment on column control.negocio.nombre is '[personal] Copia del nombre del negocio, para mostrarlo sin abrirlo. Puede ser el de su dueña. Vacío solo en un negocio eliminado.';
comment on column control.cuenta.correo is '[personal] Correo con el que la persona entra. Puede cambiar: la cuenta se reconoce por su id, no por el correo. Único entre las cuentas que no están cerradas, sin importar mayúsculas. Vacío solo en una cuenta eliminada.';
comment on column control.cuenta.nombre is '[personal] Nombre con el que la persona se presenta. Vacío solo en una cuenta eliminada.';
comment on column configuracion.detalle_del_rubro.texto is '[personal] Lo que la persona escribió en «¿A qué se dedica?», tal cual, sin espacios alrededor (los que quita trim() de JavaScript, con los de Unicode), de 2 a 60 caracteres. Puede llevar datos suyos, como su nombre. No se compara con nada. Vacío solo si una migración de olvido lo vació: la fila sigue, porque un libro no se borra.';

-- Tres columnas que guardan algo de una persona y no lo decían (BD-13): el
-- nombre del local, que suele ser el del negocio; el régimen, que deja ver los
-- ingresos de una persona natural; y el identificador que le da Supabase a la
-- cuenta, que lleva a su correo en Supabase Auth. Sin resúmenes de la base
-- (BD-17): eso va al final, después de vaciarlas (abajo, «Los resúmenes de la
-- base»).

-- Las huellas vencidas se borran (BD-18): lo dicen ahora sus comentarios.
comment on table control.alta_permitida is 'Permisos de alta: el correo de Google con que alguien tocó «Abra su negocio» o «Entrar a la comunidad». El gancho de Supabase Auth deja crear la cuenta solo si su correo tiene uno vigente. Solo se anexa; el vencido se borra, porque es entero la huella de un correo (BD-18).';
comment on column control.alta_permitida.estado is 'activo: se muestra y cuenta en los reportes. inactivo: se desactivó; se sigue mostrando, pero no cuenta en los reportes. eliminado: ya no se muestra. La fila no se borra mientras vale; vencida, se borra entera (BD-18).';
comment on column control.cupo_usado.estado is 'activo: se muestra y cuenta en los reportes. inactivo: se desactivó; se sigue mostrando, pero no cuenta en los reportes. eliminado: ya no se muestra. La fila no se borra mientras corre su ventana; vencida, se borra entera (BD-18).';
comment on column nucleo.establecimiento.nombre is '[personal] Nombre con el que el equipo reconoce el local. Suele ser el del negocio, que puede ser el de su dueña. Vacío solo en un local eliminado, al olvidar a quien lo abrió.';
comment on column control.cuenta.proveedor_cuenta_id is '[personal] Identificador que le da a la cuenta el proveedor de cuentas (hoy, Supabase Auth): lleva a su correo ahí. Único: una cuenta del proveedor es una sola cuenta de Coddvisor. Vacío solo en una cuenta eliminada.';

-- ---------------------------------------------------------------------------
-- Los negocios que abrieron
-- ---------------------------------------------------------------------------
-- Todo negocio lo abrió una de estas cuentas: sin ellas, nadie más entra. El
-- negocio, sus empresas y sus locales quedan archivados y eliminados, sin
-- nombre, RUC, régimen ni distrito. Sus membresías (también la automática) y
-- sus roles, de baja y eliminados. Lo que no es de nadie queda como está: el
-- país, la moneda, el rubro elegido y la zona horaria.
update nucleo.tenant
   set nombre = null, archivado_en = coalesce(archivado_en, now()), estado = 'eliminado';

update nucleo.empresa
   set nombre = null, identificador_tributario = null, regimen_codigo = null,
       archivado_en = coalesce(archivado_en, now()), estado = 'eliminado';

update nucleo.establecimiento
   set nombre = null, localidad = null,
       archivado_en = coalesce(archivado_en, now()), estado = 'eliminado';

update identidad.asignacion
   set archivado_en = coalesce(archivado_en, now()), estado = 'eliminado';

update identidad.membresia
   set situacion = 'de_baja', estado = 'eliminado';

-- Un libro no se edita: aquí solo se vacía el texto que escribió la persona, y
-- su candado vuelve a encenderse en esta misma transacción. La fila queda, con
-- su estado activo, y la elección del rubro no cambia.
alter table configuracion.detalle_del_rubro disable trigger inmutable;
update configuracion.detalle_del_rubro set texto = null where texto is not null;
alter table configuracion.detalle_del_rubro enable trigger inmutable;

-- ---------------------------------------------------------------------------
-- El plano de control
-- ---------------------------------------------------------------------------
update control.negocio
   set nombre = null, archivado_en = coalesce(archivado_en, now()), estado = 'eliminado';

update control.acceso
   set situacion = 'de_baja', estado = 'eliminado';

-- El identificador de cada sesión cerrada era de Supabase Auth, que las borra
-- abajo: ya no lleva a nadie. La fila se edita una vez, al olvidar: lo dicen
-- sus comentarios.
update control.sesion_cerrada
   set estado = 'eliminado';

comment on column control.sesion_cerrada.actualizado_en is 'Última modificación. Lo pone la base. No cambia, salvo cuando se olvida la cuenta y la fila queda eliminada.';
comment on column control.sesion_cerrada.actualizado_por is 'Quién hizo la última modificación. Vacío: la fila no se edita, salvo al olvidar la cuenta, que hace el sistema.';
comment on column control.sesion_cerrada.version is 'Sube en cada modificación. Queda en 1 mientras la cuenta vive; en 2 cuando se olvida.';

-- La versión del aviso que se le mostró, la fecha de su app de códigos y la de
-- sus pases quedan: no dicen quién era. El identificador de Supabase se vacía
-- abajo, con las cuentas de Supabase Auth.
update control.cuenta
   set correo = null, nombre = null, situacion = 'cerrada', estado = 'eliminado';

-- ---------------------------------------------------------------------------
-- Las huellas vencidas
-- ---------------------------------------------------------------------------
-- La huella de una IP, de un correo o de una cuenta, por ventana de tiempo, y
-- la del correo de cada permiso de alta. Pasada su ventana no cuentan para
-- nada. Se borran las vencidas. Los permisos de alta, a esta altura, lo están
-- todos: con uno vigente, la migración se detuvo arriba. Una huella de cupo
-- que todavía corre queda: no se borra antes de vencer (BD-18), y desde el
-- corte de /api nada la usa. La borra la próxima migración de olvido.
delete from control.cupo_usado c
 where c.ventana_empieza_en + make_interval(secs => c.ventana_segundos) <= now();

delete from control.alta_permitida a
 where a.vence_en <= now();

-- ---------------------------------------------------------------------------
-- Supabase Auth
-- ---------------------------------------------------------------------------
-- Las cuentas de Supabase Auth: todas, porque todas son de la entrada vieja.
-- Con cada una se van, por sus claves, sus formas de entrar (Google, la
-- contraseña), sus apps de códigos, sus sesiones y sus códigos de un solo uso.
-- Antes, lo que no cuelga de ellas por una clave y guarda algo de la persona:
-- el registro de Supabase Auth (correo e IP de cada entrada), los viajes a
-- Google a medio hacer y los pases de renovar.
do $$
begin
  -- Fuera de Supabase no hay cuentas del proveedor: el identificador ya no
  -- lleva a nada y se vacía.
  if to_regclass('auth.users') is null then
    update control.cuenta set proveedor_cuenta_id = null;
    return;
  end if;
  begin
    if to_regclass('auth.audit_log_entries') is not null then
      delete from auth.audit_log_entries;
    end if;
    if to_regclass('auth.flow_state') is not null then
      delete from auth.flow_state;
    end if;
    if to_regclass('auth.refresh_tokens') is not null then
      delete from auth.refresh_tokens;
    end if;
    delete from auth.users;
    -- Recién borradas en Supabase, su identificador ya no lleva a nadie.
    update control.cuenta set proveedor_cuenta_id = null;
  exception when others then
    -- Cualquier cosa que Supabase no deje (permisos, una clave sin cascada, un
    -- candado que no suelta): se deshace esta parte, también el identificador,
    -- y sigue lo demás. El aviso dice el código de Postgres, nunca un dato.
    raise notice 'Las cuentas de Supabase Auth no se borraron (código %): quien migra no pudo. Lo demás sí quedó olvidado. Las borra un administrador en el panel, como dice arquitectura/propuestas/borrar-las-cuentas-de-la-entrada-vieja.md.', sqlstate;
  end;
end
$$;

-- ---------------------------------------------------------------------------
-- Los resúmenes de la base
-- ---------------------------------------------------------------------------
-- La base guarda un resumen de cada columna, con una muestra de sus valores,
-- para planear las consultas. «set statistics 0» no borra el resumen que ya
-- hay: solo deja de rehacerlo. Las tres columnas marcadas arriba quizá ya se
-- resumieron, así que primero se rehace su resumen, ya vacías, y recién
-- después se apaga (BD-17). Las demás columnas personales nacieron sin
-- resumen. Una tabla vacía no se resume: lo que Supabase Auth resumió de sus
-- cuentas queda en su resumen (la propuesta dice qué se hace con eso).
analyze nucleo.establecimiento (nombre);
analyze nucleo.empresa (regimen_codigo);
analyze control.cuenta (proveedor_cuenta_id);
alter table nucleo.establecimiento alter column nombre set statistics 0;
alter table nucleo.empresa alter column regimen_codigo set statistics 0;
alter table control.cuenta alter column proveedor_cuenta_id set statistics 0;

-- ---------------------------------------------------------------------------
-- Lo olvidado no cambia
-- ---------------------------------------------------------------------------
-- Una fila olvidada no vuelve: ni a activo, ni con un nombre, ni con un RUC.
-- Lo único que admite es vaciarse más (por ejemplo, el identificador de
-- Supabase si esa parte no pudo arriba). Vale para todos, también para quien
-- migra: deshacerlo pide una migración que lo diga.
--   CV004  una fila olvidada no cambia
create function nucleo.rechazar_cambio_de_lo_olvidado() returns trigger
  language plpgsql
  set search_path = ''
  as $f$
declare
  c_sellos constant text[] := array['actualizado_en', 'actualizado_por', 'version'];
  v_antes jsonb := to_jsonb(old) - c_sellos;
  v_despues jsonb := to_jsonb(new) - c_sellos;
  v_columna text;
begin
  for v_columna in select jsonb_object_keys(v_despues) loop
    if v_despues -> v_columna is distinct from v_antes -> v_columna
       and v_despues -> v_columna <> 'null'::jsonb then
      raise exception 'Una fila olvidada de %.% no cambia: solo se puede vaciar más', tg_table_schema, tg_table_name
        using errcode = 'CV004';
    end if;
  end loop;
  return new;
end
$f$;

comment on function nucleo.rechazar_cambio_de_lo_olvidado() is 'Disparador de las tablas que se vacían al olvidar a una persona: una fila olvidada (eliminada y vacía) no vuelve a tener datos ni a estar activa. Solo admite vaciar más columnas.';
revoke all on function nucleo.rechazar_cambio_de_lo_olvidado() from public;

create trigger olvidado_no_cambia before update on nucleo.tenant
  for each row when (old.estado = 'eliminado' and old.nombre is null)
  execute function nucleo.rechazar_cambio_de_lo_olvidado();
create trigger olvidado_no_cambia before update on nucleo.empresa
  for each row when (old.estado = 'eliminado' and old.nombre is null)
  execute function nucleo.rechazar_cambio_de_lo_olvidado();
create trigger olvidado_no_cambia before update on nucleo.establecimiento
  for each row when (old.estado = 'eliminado' and old.nombre is null)
  execute function nucleo.rechazar_cambio_de_lo_olvidado();
create trigger olvidado_no_cambia before update on control.negocio
  for each row when (old.estado = 'eliminado' and old.nombre is null)
  execute function nucleo.rechazar_cambio_de_lo_olvidado();
create trigger olvidado_no_cambia before update on control.cuenta
  for each row when (old.estado = 'eliminado' and old.correo is null)
  execute function nucleo.rechazar_cambio_de_lo_olvidado();

-- En el libro del detalle, el texto vacío lo deja solo una migración de
-- olvido: nada lo anexa vacío.
--   CV005  un texto personal no nace vacío
create function nucleo.rechazar_texto_vacio_al_anexar() returns trigger
  language plpgsql
  set search_path = ''
  as $f$
begin
  raise exception 'En %.% el texto no nace vacío: vacío lo deja solo una migración de olvido', tg_table_schema, tg_table_name
    using errcode = 'CV005';
end
$f$;

comment on function nucleo.rechazar_texto_vacio_al_anexar() is 'Disparador de un libro cuya columna personal puede quedar vacía al olvidar: impide anexar una fila que ya nace vacía.';
revoke all on function nucleo.rechazar_texto_vacio_al_anexar() from public;

create trigger texto_no_nace_vacio before insert on configuracion.detalle_del_rubro
  for each row when (new.texto is null)
  execute function nucleo.rechazar_texto_vacio_al_anexar();
