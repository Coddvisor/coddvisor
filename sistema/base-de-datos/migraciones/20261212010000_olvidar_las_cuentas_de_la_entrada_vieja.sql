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
--     huella es su clave.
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
-- quien migra, esa parte se deshace sola, la migración sigue con lo demás y
-- lo dice en su registro: entonces las borra un administrador en el panel
-- (la propuesta dice cómo).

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
comment on column nucleo.empresa.regimen_codigo is 'Régimen tributario que eligió, del catálogo de su país. Vacío si no eligió ninguno (no lo sabe y lo ve con su contador), si todavía no tiene número tributario, o en una empresa eliminada.';
comment on column nucleo.establecimiento.localidad is '[personal] Distrito, comuna o barrio del local, como lo escribe el dueño: en el Perú, el distrito. Vacía si no la dijo, o en un local eliminado. Puede ser donde vive su dueña. El código oficial llega después, con el paquete del país.';
comment on column control.negocio.nombre is '[personal] Copia del nombre del negocio, para mostrarlo sin abrirlo. Puede ser el de su dueña. Vacío solo en un negocio eliminado.';
comment on column control.cuenta.correo is '[personal] Correo con el que la persona entra. Puede cambiar: la cuenta se reconoce por su id, no por el correo. Único entre las cuentas que no están cerradas, sin importar mayúsculas. Vacío solo en una cuenta eliminada.';
comment on column control.cuenta.nombre is '[personal] Nombre con el que la persona se presenta. Vacío solo en una cuenta eliminada.';
comment on column configuracion.detalle_del_rubro.texto is '[personal] Lo que la persona escribió en «¿A qué se dedica?», tal cual, sin espacios alrededor (los que quita trim() de JavaScript, con los de Unicode), de 2 a 60 caracteres. Puede llevar datos suyos, como su nombre. No se compara con nada. Vacío solo si una migración de olvido lo vació: la fila sigue, porque un libro no se borra.';

-- Dos columnas que guardan algo de una persona y no lo decían (BD-13): el
-- nombre del local, que suele ser el del negocio, y el identificador que le da
-- Supabase a la cuenta, que lleva a su correo en Supabase Auth. Sin resúmenes
-- de la base (BD-17).
alter table nucleo.establecimiento alter column nombre set statistics 0;
alter table control.cuenta alter column proveedor_cuenta_id set statistics 0;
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
-- abajo: ya no lleva a nadie.
update control.sesion_cerrada
   set estado = 'eliminado';

-- La versión del aviso que se le mostró, la fecha de su app de códigos y la de
-- sus pases quedan: no dicen quién era.
update control.cuenta
   set correo = null, nombre = null, proveedor_cuenta_id = null,
       situacion = 'cerrada', estado = 'eliminado';

-- ---------------------------------------------------------------------------
-- Las huellas vencidas
-- ---------------------------------------------------------------------------
-- La huella de una IP, de un correo o de una cuenta, por ventana de tiempo, y
-- la del correo de cada permiso de alta. Pasada su ventana no cuentan para
-- nada. Se borran solo las vencidas: una que todavía corre, si la hubiera,
-- sigue frenando.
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
  if to_regclass('auth.users') is null then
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
  exception when insufficient_privilege or foreign_key_violation or lock_not_available then
    raise notice 'Las cuentas de Supabase Auth no se borraron: quien migra no pudo. Lo demás sí quedó olvidado. Las borra un administrador en el panel, como dice arquitectura/propuestas/borrar-las-cuentas-de-la-entrada-vieja.md.';
  end;
end
$$;
