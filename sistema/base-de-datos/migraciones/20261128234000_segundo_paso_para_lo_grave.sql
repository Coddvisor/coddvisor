-- El segundo paso deja de pedirse al dueño para trabajar y pasa a cuidar lo grave (fase 1).
-- reemplaza: portero.poner crea la tabla del contexto con el nivel del pase (aal1 o aal2), y se lo agrega a la tabla de una conexión que ya la tenía; sus parámetros y lo demás que guarda quedan iguales
-- reemplaza: portero.abrir_persona guarda el nivel del pase en el contexto y, si la cuenta tiene anotada una app de códigos o no está en esta base, exige aal2 (CV023) sea cual sea su rol; sus parámetros, lo que firma y lo demás que revisa quedan iguales
-- reemplaza: identidad.invitar, identidad.cambiar_estado, identidad.dar_asignacion e identidad.archivar_asignacion revisan el permiso con identidad.exigir_permiso, que además pide aal2 si el permiso es grave; sus parámetros, lo que firman y lo demás que revisan quedan iguales
--
-- Decisión del fundador del 28-nov-2026: opción A, «libre para trabajar,
-- candado en lo grave», en dos fases. Esta migración es la fase 1
-- (arquitectura/propuestas/identidad-y-membresia.md, decisión 8 ter).
--
-- Por qué cambia la regla: pedir la app de códigos para entrar frena al dueño
-- nuevo justo cuando abre su negocio, y lo que de verdad hay que cuidar es quién
-- manda en él. Desde aquí:
--
--   * El dueño entra a trabajar con un solo paso (aal1). El rol de dueño deja de
--     pedir los dos pasos: identidad.rol.requiere_dos_pasos pasa a false para
--     «dueno». Es un UPDATE de un catálogo, como los de 20261126190100 (los roles
--     del fundador y del automático) y de 20261126200000 (el rol del soporte): el
--     catálogo de roles no guarda historia, y la columna no cambia de nombre ni de
--     sentido. El contador, el soporte y el personal de Coddvisor siguen igual: el
--     código al entrar.
--   * Una cuenta que ya tiene una app de códigos confirmada nunca abre un negocio
--     con un solo paso, tenga el rol que tenga. El portero lo sabe por un dato de
--     la base, control.cuenta.segundo_paso_anotado_en, que anota la puerta
--     identidad.anotar_segundo_paso. El servicio la llama al confirmar la app, al
--     escribir el código y cada vez que Supabase le dice, al entrar con
--     contraseña o con Google o al volver del alta, que la cuenta tiene un factor
--     confirmado. (La ruta de renovar también anota, pero hoy ninguna página la
--     llama.) La anotación solo se pone, nunca se quita: un disparador lo
--     impide, y tampoco deja a las puertas cambiar otra cosa de la cuenta.
--   * Las cuentas que ya tenían su app antes de esta migración (la del fundador,
--     al menos) no esperan a volver a entrar: esta misma migración las anota,
--     leyendo los factores confirmados de Supabase Auth (auth.mfa_factors con
--     status «verified» y factor_type «totp»). Fuera de Supabase esa tabla no existe y no se anota
--     nada. Si quien migra no la puede leer (en Supabase migra postgres, que no
--     es superusuario), la migración sigue sin anotar y lo dice con un aviso sin
--     datos, que el registro del migrador no muestra. Por eso, en todo caso,
--     apenas estén aplicada esta migración y desplegada la función nueva (las
--     dos), el fundador entra una vez por app.coddvisor.com con «Continuar con
--     Google» y su código, y su cuenta queda anotada (sistema/supabase/LEEME.md,
--     «Al desplegar el segundo paso para lo grave»). Si la migración no la
--     anotó, hasta esa entrada su cuenta abre con un solo paso.
--   * Si la cuenta de la membresía no está en esta base (con varias celdas, las
--     cuentas viven en el plano de control), el portero la cuenta como cuenta
--     con app y pide aal2: falla cerrado, como las demás lecturas de la cuenta.
--   * Lo grave es un dato: identidad.permiso.es_grave. Hoy son graves
--     identidad.invitar e identidad.administrar, porque dan o quitan quién manda
--     en el negocio. Las puertas preguntan el permiso por una sola entrada,
--     identidad.exigir_permiso: si falta, CV202 como antes; si el permiso es
--     grave y el negocio no se abrió con aal2, CV224. El nivel lo guarda el
--     portero en su contexto al abrir con portero.abrir_persona, y lo da solo a
--     las puertas de identidad (portero.nivel_del_pase). Si el negocio lo abrió
--     otra forma (la caja, un trabajo, una puerta que abre mientras escribe), el
--     nivel no está y cuenta como aal1: lo grave falla cerrado. Marcar otro
--     permiso como grave es solo cambiar su fila: el verificador (BD-05) no deja
--     que una función llame a identidad.actor_tiene_permiso salvo
--     identidad.exigir_permiso, ni que una función o una vista lea
--     identidad.permiso_de_rol salvo las tres que tienen su porqué escrito en
--     la configuración del verificador. Es una red: no ve un nombre armado con
--     texto en un EXECUTE, y eso lo mira quien revisa.
--   * Cada cuántos días se le vuelve a recordar «Proteja su negocio» a quien no
--     tiene app es un dato por rol, con su fecha: identidad.recordatorio_de_app.
--
-- El nombre de la columna: el diseño la llamaba segundo_paso_desde, pero guarda
-- un instante (timestamptz) y BD-08 pide que un instante termine en _en.
--
-- Qué NO trae, a propósito (fase 2, condición antes de que exista cualquier ruta
-- del servicio que llame a invitar, cambiar_estado, dar_asignacion o
-- archivar_asignacion; hoy no hay ninguna): la espera después de la primera app,
-- el factor con que se escribió el código, el gancho de Supabase que anota las
-- apps y su prueba en un proyecto de pruebas, volver a entrar con Google antes de
-- inscribir, los códigos de respaldo y la recuperación de la cuenta.
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV224  falta_el_paso_para_lo_grave    el permiso es grave y el negocio no se abrió con aal2
--   CV225  cambio_de_cuenta_no_permitido  una puerta quiso cambiar de la cuenta algo más que anotar su app, o quitar la anotación

-- ---------------------------------------------------------------------------
-- Para entregar y reemplazar funciones del portero y de identidad
-- ---------------------------------------------------------------------------
-- Quien migra necesita poder actuar como ellos (Postgres 16 o superior). Se
-- retira al final.
grant coddvisor_portero to current_user with set true, inherit false;
grant coddvisor_identidad to current_user with set true, inherit false;
grant create on schema portero to coddvisor_portero;
grant create on schema identidad to coddvisor_identidad;

-- ---------------------------------------------------------------------------
-- La cuenta anota que ya tiene su app de códigos
-- ---------------------------------------------------------------------------
alter table control.cuenta add column segundo_paso_anotado_en timestamptz;

comment on column control.cuenta.segundo_paso_anotado_en is 'Desde cuándo Coddvisor sabe que la cuenta tiene una app de códigos confirmada. Con este dato, el portero no abre ningún negocio con un solo paso (aal1), sea cual sea el rol. Lo pone identidad.anotar_segundo_paso (y, una sola vez, la migración que crea la columna, para las cuentas que ya tenían app) y no se quita. Vacío: la cuenta no tiene app, o todavía no entró desde que la tiene.';

-- Las cuentas que ya tenían su app: se anotan aquí, sin esperar a que vuelvan a
-- entrar. Los factores confirmados los guarda Supabase Auth en
-- auth.mfa_factors; fuera de Supabase la tabla no existe y no se anota nada. Si
-- quien migra no la puede leer, la migración sigue: el aviso no lleva ningún
-- dato, y el fundador entra una vez con Google y su código (ver el encabezado).
do $$
begin
  if to_regclass('auth.mfa_factors') is not null then
    update control.cuenta c set segundo_paso_anotado_en = now()
    where c.segundo_paso_anotado_en is null
      -- Solo la app de códigos (totp), lo mismo que cuenta el servicio
      -- (proveedor/supabase.ts): una cuenta con otro factor confirmado (teléfono)
      -- y sin app quedaría anotada sin poder escribir ningún código.
      and exists (select 1 from auth.mfa_factors f
                  where f.user_id = c.proveedor_cuenta_id and f.status = 'verified' and f.factor_type::text = 'totp');
  end if;
exception when insufficient_privilege then
  raise notice 'Quien migra no puede leer los factores de Supabase Auth: las cuentas que ya tenían app se anotan al entrar. El fundador entra una vez con Google y su código.';
end
$$;

-- La puerta que anota necesita cambiar la cuenta (cambio de BD-05). Los
-- permisos se dan por tabla, así que este disparador cuida lo demás: quien no es
-- el dueño de la tabla solo puede poner la anotación, y nadie la quita.
create function identidad.revisar_cambio_de_cuenta() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Lo que pone la base en cada cambio, y lo único que una puerta puede poner.
  c_sellos constant text[] := array['actualizado_en', 'actualizado_por', 'version'];
  c_anotacion constant text := 'segundo_paso_anotado_en';
  v_dueno text;
begin
  if old.segundo_paso_anotado_en is not null and new.segundo_paso_anotado_en is distinct from old.segundo_paso_anotado_en then
    raise exception 'cambio_de_cuenta_no_permitido' using errcode = 'CV225';
  end if;
  select pg_get_userbyid(c.relowner) into v_dueno from pg_class c where c.oid = tg_relid;
  if current_user <> v_dueno
     and (to_jsonb(new) - c_sellos - c_anotacion) is distinct from (to_jsonb(old) - c_sellos - c_anotacion) then
    raise exception 'cambio_de_cuenta_no_permitido' using errcode = 'CV225';
  end if;
  return new;
end
$$;

comment on function identidad.revisar_cambio_de_cuenta() is 'Disparador de control.cuenta: quien no es el dueño de la tabla (las puertas de identidad) solo puede anotar que la cuenta tiene su app de códigos, y nadie quita esa anotación. Así el permiso de cambiar la cuenta, que se da por tabla, no sirve para reactivar una cuenta suspendida ni para cambiarle el correo.';

revoke all on function identidad.revisar_cambio_de_cuenta() from public;

create trigger revisar_cambio before update on control.cuenta
  for each row execute function identidad.revisar_cambio_de_cuenta();

grant update on table control.cuenta to coddvisor_identidad;

-- ---------------------------------------------------------------------------
-- El dueño ya no pide los dos pasos para entrar
-- ---------------------------------------------------------------------------
update identidad.rol set requiere_dos_pasos = false where codigo = 'dueno';

comment on column identidad.rol.requiere_dos_pasos is 'Si quien tiene este rol entra solo con la verificación en dos pasos (nivel aal2 del pase), tenga o no su app anotada. Desde el 28-nov-2026 el dueño no: entra con un paso hasta que inscribe su app. Una cuenta con su app anotada (control.cuenta.segundo_paso_anotado_en) entra siempre con aal2, sea cual sea su rol.';

-- ---------------------------------------------------------------------------
-- Lo grave es un dato del catálogo de permisos
-- ---------------------------------------------------------------------------
alter table identidad.permiso add column es_grave boolean not null default false;

comment on column identidad.permiso.es_grave is 'Si usar el permiso es grave: dar o quitar quién manda en el negocio, y mañana cambiar dónde le pagan. Un permiso grave se usa solo en un negocio abierto con los dos pasos (aal2); si no, la puerta falla (CV224). Lo comprueba identidad.exigir_permiso: marcar otro permiso como grave es cambiar esta columna, sin tocar las puertas.';

update identidad.permiso set es_grave = true where codigo in ('identidad.invitar', 'identidad.administrar');

-- Para saber si el permiso es grave, las puertas leen el catálogo de permisos (cambio de BD-05).
grant select on table identidad.permiso to coddvisor_identidad;

-- ---------------------------------------------------------------------------
-- Cada cuántos días se recuerda «Proteja su negocio»
-- ---------------------------------------------------------------------------
-- El inicio le recuerda inscribir su app a quien entró sin ella. Después de
-- «Más tarde», vuelve a aparecer a los días que dice este catálogo, según los
-- roles vigentes de la persona en el negocio: rige el más corto. Un rol sin
-- fila, o con la fila vacía, no lo ve. Un cambio es una fila nueva con su fecha,
-- como en identidad.tope_de_cupo: rige la de fecha más reciente que ya llegó.
create table identidad.recordatorio_de_app (
  rol_codigo text not null references identidad.rol (codigo),
  vigente_desde date not null,
  cada_dias integer check (cada_dias between 1 and 365),
  creado_en timestamptz not null default now(),
  primary key (rol_codigo, vigente_desde)
);

comment on table identidad.recordatorio_de_app is 'Cada cuántos días se le recuerda inscribir su app de códigos («Proteja su negocio») a quien entró sin ella, por rol. Igual para todos los negocios. Un cambio se anexa con su fecha; no se pisa.';
comment on column identidad.recordatorio_de_app.rol_codigo is 'El rol al que se le recuerda.';
comment on column identidad.recordatorio_de_app.vigente_desde is 'Desde qué día rige la fila. Para cada rol vale la de fecha más reciente que ya llegó.';
comment on column identidad.recordatorio_de_app.cada_dias is 'Cuántos días después de «Más tarde» vuelve a aparecer el recordatorio, entre 1 y 365. Vacío: a ese rol no se le recuerda desde esa fecha.';
comment on column identidad.recordatorio_de_app.creado_en is 'Cuándo se cargó la fila.';

select nucleo.preparar_tabla('identidad.recordatorio_de_app', 'catalogo');

-- Al dueño, una vez por semana. Lo aprueba el fundador con esta solicitud.
insert into identidad.recordatorio_de_app (rol_codigo, vigente_desde, cada_dias) values
  ('dueno', '2026-11-28', 7);

-- ---------------------------------------------------------------------------
-- La puerta que anota la app de la cuenta
-- ---------------------------------------------------------------------------
-- El servicio la llama cuando Supabase le dice que la cuenta tiene una app de
-- códigos confirmada: al confirmarla, al escribir el código y cada vez que entra
-- con una cuenta que ya la tiene (la ruta de renovar también, pero hoy ninguna
-- página la llama). Pone la hora solo si la
-- anotación estaba vacía: se puede repetir sin cambiar nada. Una cuenta que
-- Coddvisor todavía no tiene no anota nada: sin cuenta no hay negocio que cuidar,
-- y cuando se registre y entre, se anota.
-- Firma «identidad_anotar_segundo_paso»: el id de la cuenta en el proveedor.
create function identidad.anotar_segundo_paso(p_proveedor_cuenta_id uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform portero.exigir_firma_de_identidad('identidad_anotar_segundo_paso',
    array[uuid_send(p_proveedor_cuenta_id)], p_vence, p_numero, p_firma);
  update control.cuenta c set segundo_paso_anotado_en = now()
  where c.proveedor_cuenta_id = p_proveedor_cuenta_id and c.segundo_paso_anotado_en is null;
end
$$;

comment on function identidad.anotar_segundo_paso(uuid, bigint, integer, bytea) is 'Puerta: anota que la cuenta del proveedor tiene una app de códigos confirmada, si no estaba anotada. Desde ahí el portero no le abre ningún negocio con un solo paso. Se puede repetir; una cuenta desconocida no anota nada.';

revoke all on function identidad.anotar_segundo_paso(uuid, bigint, integer, bytea) from public;
grant execute on function identidad.anotar_segundo_paso(uuid, bigint, integer, bytea) to coddvisor_app;

-- Lo único que el portero lee de una cuenta: si tiene su app anotada. Como
-- identidad.cuenta_activa para la comunidad, el portero no recibe ningún permiso
-- sobre control.cuenta: los permisos se dan por tabla, y con la tabla leería
-- todos los correos. Si la cuenta no está en esta base responde vacío, no «no»:
-- con varias celdas, las cuentas viven en el plano de control, y una celda sin
-- la fila no debe abrir con un solo paso a quien ya tiene su app. El portero
-- cuenta el vacío como «tiene app» (falla cerrado).
create function identidad.cuenta_tiene_segundo_paso(p_cuenta uuid) returns boolean
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$ select c.segundo_paso_anotado_en is not null from control.cuenta c where c.id = p_cuenta $$;

comment on function identidad.cuenta_tiene_segundo_paso(uuid) is 'Si la cuenta tiene anotada una app de códigos confirmada; vacío si la cuenta no está en esta base, y quien lo lea lo cuenta como «tiene app». Es lo único que el portero lee de una cuenta. Solo la ejecuta el portero.';

revoke all on function identidad.cuenta_tiene_segundo_paso(uuid) from public;
grant execute on function identidad.cuenta_tiene_segundo_paso(uuid) to coddvisor_portero;

-- La única entrada para preguntar el permiso de quien actúa. Si falta, CV202,
-- igual que antes. Si el permiso es grave (identidad.permiso.es_grave) y el
-- negocio no se abrió con los dos pasos, CV224. Un nivel que falta cuenta como
-- aal1. No corre con los permisos de su dueño y la aplicación no la puede
-- ejecutar: la usan las puertas, que ya corren como coddvisor_identidad.
create function identidad.exigir_permiso(p_permiso text, p_empresa uuid, p_establecimiento uuid) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if not identidad.actor_tiene_permiso(p_permiso, p_empresa, p_establecimiento) then
    raise exception 'sin_permiso' using errcode = 'CV202';
  end if;
  if exists (select 1 from identidad.permiso p where p.codigo = p_permiso and p.es_grave)
     and portero.nivel_del_pase() is distinct from 'aal2' then
    raise exception 'falta_el_paso_para_lo_grave' using errcode = 'CV224';
  end if;
end
$$;

comment on function identidad.exigir_permiso(text, uuid, uuid) is 'Exige que quien actúa tenga el permiso en ese lugar (CV202) y, si el permiso es grave, que el negocio se haya abierto con los dos pasos (CV224). Es la única que pregunta el permiso: las puertas la llaman en vez de identidad.actor_tiene_permiso.';

revoke all on function identidad.exigir_permiso(text, uuid, uuid) from public;

-- El nivel con que se abrió el negocio, para identidad.exigir_permiso. Lee el
-- contexto con las mismas guardias que portero.contexto. Vacío si el negocio lo
-- abrió otra forma, o si la tabla de la conexión es de antes de esta migración.
create function portero.nivel_del_pase() returns text
  language plpgsql stable parallel restricted security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tabla regclass := to_regclass('pg_temp.contexto_activo');
  v_nivel text;
  v_vence_en timestamptz;
  v_solo_lectura boolean;
begin
  if v_tabla is null then
    return null;
  end if;
  if (select pg_get_userbyid(c.relowner) from pg_class c where c.oid = v_tabla) <> current_user then
    raise exception 'La tabla del contexto no es del portero' using errcode = 'CV015';
  end if;
  if not exists (select 1 from pg_attribute a where a.attrelid = v_tabla and a.attname = 'nivel' and not a.attisdropped) then
    return null;
  end if;
  select c.nivel, c.vence_en, c.solo_lectura into v_nivel, v_vence_en, v_solo_lectura
  from pg_temp.contexto_activo c
  limit 1;
  if v_vence_en <= clock_timestamp() then
    raise exception 'La firma con la que se abrió el negocio ya venció' using errcode = 'CV011';
  end if;
  if v_solo_lectura and current_setting('transaction_read_only') <> 'on' then
    raise exception 'solo_lectura_perdida' using errcode = 'CV018';
  end if;
  return v_nivel;
end
$$;

comment on function portero.nivel_del_pase() is 'El nivel del pase (aal1 o aal2) con que portero.abrir_persona abrió el negocio de esta transacción. Vacío si se abrió de otra forma o no hay ninguno abierto: quien lo lea lo cuenta como aal1. Solo la ejecuta el rol de las puertas de identidad.';

revoke all on function portero.nivel_del_pase() from public;
grant execute on function portero.nivel_del_pase() to coddvisor_identidad;

-- Ninguno de los roles de la API de Supabase ejecuta lo nuevo. Fuera de Supabase
-- esos roles no existen. Va antes de cambiar los dueños: en Supabase quien migra
-- no es superusuario y, con el dueño ya cambiado, no podría quitar estos permisos.
do $$
declare
  v_rol text;
  v_funcion text;
begin
  foreach v_rol in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      foreach v_funcion in array array[
        'identidad.revisar_cambio_de_cuenta()',
        'identidad.anotar_segundo_paso(uuid, bigint, integer, bytea)',
        'identidad.cuenta_tiene_segundo_paso(uuid)',
        'identidad.exigir_permiso(text, uuid, uuid)',
        'portero.nivel_del_pase()'] loop
        execute format('revoke all on function %s from %I', v_funcion, v_rol);
      end loop;
      execute format('revoke all on table identidad.recordatorio_de_app from %I', v_rol);
    end if;
  end loop;
end
$$;

alter function identidad.anotar_segundo_paso(uuid, bigint, integer, bytea) owner to coddvisor_identidad;
alter function identidad.cuenta_tiene_segundo_paso(uuid) owner to coddvisor_identidad;
alter function identidad.exigir_permiso(text, uuid, uuid) owner to coddvisor_identidad;
alter function portero.nivel_del_pase() owner to coddvisor_portero;

-- ---------------------------------------------------------------------------
-- El portero guarda el nivel y mira la app de la cuenta
-- ---------------------------------------------------------------------------
-- Son del portero: solo él puede reemplazarlas. Quien migra actúa como él y
-- después vuelve a ser quien era.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_portero;

-- El cuerpo de 20261126200000, con una columna más en la tabla del contexto: el
-- nivel del pase, que pone portero.abrir_persona y nadie más. Si la conexión ya
-- tenía la tabla de antes (una conexión que sobrevive al despliegue), se le
-- agregan las columnas que le falten.
create or replace function portero.poner(p_tenant uuid, p_actor uuid, p_dispositivo uuid, p_vence_en timestamptz) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tabla regclass := to_regclass('pg_temp.contexto_activo');
begin
  if v_tabla is null then
    if exists (select 1 from pg_locks l
               where l.locktype = 'relation' and l.relation = 'portero.marca'::regclass
                 and l.pid = pg_backend_pid() and l.granted) then
      raise exception 'Ya hay un negocio abierto en esta transacción' using errcode = 'CV014';
    end if;
    create temporary table contexto_activo (
      tenant_id uuid not null,
      actor_id uuid,
      dispositivo_id uuid,
      vence_en timestamptz not null,
      solo_lectura boolean not null default false,
      nivel text check (nivel in ('aal1', 'aal2'))
    ) on commit delete rows;
  elsif (select pg_get_userbyid(c.relowner) from pg_class c where c.oid = v_tabla) <> current_user then
    raise exception 'La tabla del contexto no es del portero' using errcode = 'CV015';
  else
    if not exists (select 1 from pg_attribute a where a.attrelid = v_tabla and a.attname = 'solo_lectura' and not a.attisdropped) then
      alter table pg_temp.contexto_activo add column solo_lectura boolean not null default false;
    end if;
    -- Lo nuevo: el nivel del pase.
    if not exists (select 1 from pg_attribute a where a.attrelid = v_tabla and a.attname = 'nivel' and not a.attisdropped) then
      alter table pg_temp.contexto_activo add column nivel text check (nivel in ('aal1', 'aal2'));
    end if;
  end if;
  if exists (select 1 from pg_temp.contexto_activo) then
    raise exception 'Ya hay un negocio abierto en esta transacción' using errcode = 'CV014';
  end if;
  lock table portero.marca in access share mode;
  insert into pg_temp.contexto_activo (tenant_id, actor_id, dispositivo_id, vence_en)
  values (p_tenant, p_actor, p_dispositivo, p_vence_en);
end
$$;

comment on function portero.poner(uuid, uuid, uuid, timestamptz) is 'Uso interno del portero: fija el negocio activo de la transacción, con la persona, la caja o las dos. El nivel del pase lo pone después portero.abrir_persona; abierto de otra forma, queda vacío. El programa no la puede ejecutar.';

-- El cuerpo de 20261126200000, con dos cosas nuevas: el nivel queda en el
-- contexto, y una cuenta con su app anotada (o que esta base no tiene) entra
-- solo con aal2.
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

  select m.cuenta_id, m.estado, m.vigente_desde_en, m.vence_en into v_cuenta, v_estado, v_desde, v_hasta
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

comment on function portero.abrir_persona(uuid, uuid, uuid, text, bigint, integer, bytea) is 'Abre un negocio para una persona, con la firma del servicio sobre el negocio, la cuenta, la membresía y el nivel del pase, y guarda ese nivel en el contexto. Comprueba que la membresía sea de esa cuenta, esté activa y vigente, tenga un rol vigente, y el nivel aal2 si un rol lo pide, si la cuenta tiene su app de códigos anotada o si la cuenta no está en esta base (falla cerrado). Una membresía que tiene o tuvo un rol de soporte entra siempre con aal2 y en solo lectura, salvo que un rol vigente suyo le dé el permiso de escribir.';

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- Las cuatro puertas que dan o quitan roles y membresías preguntan por exigir_permiso
-- ---------------------------------------------------------------------------
-- Son del rol de identidad: solo él puede reemplazarlas. Cada cuerpo es el
-- vigente (invitar y cambiar_estado de 20261126190100; dar_asignacion y
-- archivar_asignacion de 20261126230000) con una sola diferencia: la revisión
-- del permiso pasa de identidad.actor_tiene_permiso a identidad.exigir_permiso,
-- en el mismo lugar. Quien no tiene el permiso sigue recibiendo CV202.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_identidad;

-- El comentario lo pone su dueño: en Supabase quien migra no es superusuario.
comment on function identidad.actor_tiene_permiso(text, uuid, uuid) is 'Si la membresía que actúa, activa y vigente, tiene ese permiso en ese lugar (todo el negocio, una empresa o un local). Lee identidad.permiso_de_rol: nunca el nombre del rol. Solo la llama identidad.exigir_permiso, que además pide los dos pasos si el permiso es grave: las puertas preguntan por ella (BD-05).';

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
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activa') then
    raise exception 'cuenta_desconocida' using errcode = 'CV203';
  end if;

  select m.id, m.vence_en into v_viva, v_viva_vence_en
  from identidad.membresia m
  where m.tenant_id = v_tenant and m.cuenta_id = p_cuenta and m.estado <> 'de_baja'
  for update;
  if v_viva is not null then
    if v_viva_vence_en is null or v_viva_vence_en > now() then
      raise exception 'ya_es_miembro' using errcode = 'CV210';
    end if;
    update identidad.membresia set estado = 'de_baja' where tenant_id = v_tenant and id = v_viva;
    perform identidad.copiar_al_indice(v_viva, null);
  end if;

  insert into identidad.membresia (tenant_id, id, cuenta_id, es_automatica, estado, vigente_desde_en, otorgada_por, motivo)
  values (v_tenant, p_membresia, p_cuenta, false, 'pendiente', now(), v_actor, 'invitacion');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, empresa_id, establecimiento_id)
  values (v_tenant, p_asignacion, p_membresia, p_rol_codigo, p_empresa, p_establecimiento);

  perform identidad.copiar_al_indice(p_membresia, null);
end
$$;

comment on function identidad.invitar(uuid, uuid, uuid, text, uuid, uuid, bigint, integer, bytea) is 'Puerta: invita a una cuenta ya registrada al negocio abierto, con una membresía pendiente y un rol que puede dar el dueño. Exige identidad.invitar en ese lugar y, porque es grave, el negocio abierto con los dos pasos. Se puede repetir sin duplicar.';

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

  select m.estado, m.es_automatica, m.version into v_estado, v_es_automatica, v_version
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

  update identidad.membresia set estado = p_estado where tenant_id = v_tenant and id = p_membresia;
  if not identidad.quedan_duenos() then
    raise exception 'sin_dueno' using errcode = 'CV207';
  end if;
  perform identidad.copiar_al_indice(p_membresia, null);
end
$$;

comment on function identidad.cambiar_estado(uuid, integer, text, bigint, integer, bytea) is 'Puerta: suspende, reactiva o da de baja una membresía del negocio abierto. Exige identidad.administrar en todo el negocio, el negocio abierto con los dos pasos (es grave) y la versión que vio el servicio, no toca la automática y nunca deja el negocio sin dueño.';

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

  select m.estado, m.es_automatica into v_estado, v_es_automatica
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

comment on function identidad.dar_asignacion(uuid, uuid, text, uuid, uuid, bigint, integer, bytea) is 'Puerta: da un rol que puede dar el dueño a una membresía viva del negocio abierto, y copia sus roles al índice solo para mostrar. Exige identidad.administrar en ese lugar y, porque es grave, el negocio abierto con los dos pasos. Se puede repetir sin duplicar.';

create or replace function identidad.archivar_asignacion(p_asignacion uuid, p_version integer, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid := nucleo.actor_actual();
  v_membresia uuid;
  v_empresa uuid;
  v_establecimiento uuid;
  v_archivado_en timestamptz;
  v_es_automatica boolean;
  v_version integer;
begin
  if v_tenant is null or v_actor is null then
    raise exception 'sin_negocio_abierto' using errcode = 'CV201';
  end if;
  perform portero.exigir_firma_de_identidad('identidad_archivar_asignacion',
    array[uuid_send(v_tenant), uuid_send(v_actor), uuid_send(p_asignacion), int4send(p_version)], p_vence, p_numero, p_firma);

  perform identidad.bloquear_duenos();
  select a.membresia_id, a.empresa_id, a.establecimiento_id, a.archivado_en, m.es_automatica, a.version
    into v_membresia, v_empresa, v_establecimiento, v_archivado_en, v_es_automatica, v_version
  from identidad.asignacion a
  join identidad.membresia m on m.tenant_id = a.tenant_id and m.id = a.membresia_id
  where a.tenant_id = v_tenant and a.id = p_asignacion
  for update of a;
  if v_es_automatica is null then
    raise exception 'no_esta_en_el_negocio' using errcode = 'CV205';
  end if;
  -- Lo nuevo: el permiso y, si es grave, los dos pasos.
  perform identidad.exigir_permiso('identidad.administrar', v_empresa, v_establecimiento);
  if v_es_automatica then
    raise exception 'membresia_automatica' using errcode = 'CV208';
  end if;
  if v_archivado_en is not null then
    return;
  end if;
  if v_version <> p_version then
    raise exception 'version_distinta' using errcode = 'CV214';
  end if;

  update identidad.asignacion set archivado_en = now() where tenant_id = v_tenant and id = p_asignacion;
  if not identidad.quedan_duenos() then
    raise exception 'sin_dueno' using errcode = 'CV207';
  end if;
  perform identidad.copiar_al_indice(v_membresia, null);
end
$$;

comment on function identidad.archivar_asignacion(uuid, integer, bigint, integer, bytea) is 'Puerta: archiva una asignación del negocio abierto, y copia los roles que le quedan a la membresía al índice solo para mostrar. Exige identidad.administrar en ese lugar, el negocio abierto con los dos pasos (es grave) y la versión que vio el servicio, no toca la automática y nunca deja el negocio sin dueño.';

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
