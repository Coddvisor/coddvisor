-- reemplaza: identidad.revisar_cambio_de_cuenta deja que las puertas anoten también la versión del aviso de privacidad de la cuenta, una sola vez y solo en la transacción en que nació la cuenta; lo demás que cuida queda exactamente igual
--
-- La versión del aviso de privacidad del sistema, guardada con cada cuenta.
--
-- Propuesta: arquitectura/propuestas/aviso-de-privacidad-del-sistema.md.
--
-- El sistema (app.coddvisor.com) tiene desde este cambio su propio aviso de
-- privacidad, en /privacidad/. Lo enlazan «Entre a su negocio», «Abra su
-- negocio con Google» y las cuatro preguntas de «Abra su negocio». La ley pide
-- informar antes de recopilar (reglamento de la Ley 29733, D.S. 016-2024-JUS,
-- art. 6.1), y quien informa tiene que poder mostrar qué le informó a cada
-- persona. Por eso cada cuenta guarda la versión del aviso que se le mostró
-- cuando nació, como guarda el sitio la de cada formulario.
--
-- Qué trae:
--   * control.cuenta.aviso_version: de qué aviso y qué versión, como
--     «es-PE/2026-11-29». Primero el catálogo del aviso (idioma y país: otro país
--     tendrá otro aviso, con su ley), y después la fecha con la forma del sitio,
--     con «.2», «.3» si cambió más de una vez el mismo día. Vacía si no se sabe
--     qué aviso vio: las cuentas que nacieron antes de este cambio (a nadie se le
--     mostró uno, y llenarla diría lo contrario) y las de una página que no dijo
--     un aviso publicado.
--   * identidad.anotar_aviso_de_privacidad, la puerta que la anota. El servicio
--     la llama después de identidad.registrar_cuenta, en la misma transacción,
--     con el aviso que dice «Abra su negocio con Google» que mostró, si es uno
--     publicado (la página y el servicio se publican por separado: el servicio
--     no supone cuál se vio). Anota solo si la cuenta nació en esa transacción y
--     todavía no tiene versión: la cuenta de quien vuelve a pasar por el alta
--     queda como estaba. Se puede repetir sin cambiar nada.
--   * El disparador de la cuenta lo cuida para todos, también para el dueño de
--     la tabla: la versión se pone una sola vez, en la transacción que creó la
--     cuenta, y después no cambia.
--
-- Por qué una puerta aparte y no un parámetro más de registrar_cuenta: cambiar
-- sus parámetros obliga a quitar la de antes en la misma migración (BD-14), y
-- entre esta migración y el despliegue del servicio nuevo nadie podría abrir
-- un negocio. Con una puerta nueva, el servicio de antes sigue funcionando
-- igual hasta que llega el nuevo.

-- ---------------------------------------------------------------------------
-- La versión del aviso, en la cuenta
-- ---------------------------------------------------------------------------
alter table control.cuenta add column aviso_version text
  constraint cuenta_aviso_version_forma
    check (aviso_version ~ '^[a-z]{2}-[A-Z]{2}/[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])([.][1-9][0-9]*)?$');

comment on column control.cuenta.aviso_version is 'El aviso de privacidad del sistema (app.coddvisor.com/privacidad/) que se le mostró al crear la cuenta: su catálogo y su versión, como es-PE/2026-11-29, con «.2», «.3» si cambió más de una vez ese día. La pone identidad.anotar_aviso_de_privacidad, en la misma transacción que crea la cuenta, y no cambia después. Vacía si no se sabe qué aviso vio: la cuenta nació antes del 29-nov-2026, o la página no dijo un aviso publicado.';

-- ---------------------------------------------------------------------------
-- El disparador de la cuenta
-- ---------------------------------------------------------------------------
-- Antes cuidaba que una puerta solo pudiera anotar la app de códigos. Ahora
-- también deja anotar la versión del aviso, con dos condiciones que valen para
-- todos: una sola vez, y solo en la transacción que creó la cuenta (su
-- creado_en lo pone nucleo.sellar_fila con now(), la hora de la transacción).
create or replace function identidad.revisar_cambio_de_cuenta() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Lo que pone la base en cada cambio.
  c_sellos constant text[] := array['actualizado_en', 'actualizado_por', 'version'];
  -- Lo único que una puerta puede poner: que la cuenta tiene su app y qué aviso se le mostró al nacer.
  c_anotaciones constant text[] := array['segundo_paso_anotado_en', 'aviso_version'];
  v_dueno text;
begin
  if old.segundo_paso_anotado_en is not null and new.segundo_paso_anotado_en is distinct from old.segundo_paso_anotado_en then
    raise exception 'cambio_de_cuenta_no_permitido' using errcode = 'CV225';
  end if;
  if new.aviso_version is distinct from old.aviso_version
     and (old.aviso_version is not null or old.creado_en <> now()) then
    raise exception 'cambio_de_cuenta_no_permitido' using errcode = 'CV225';
  end if;
  select pg_get_userbyid(c.relowner) into v_dueno from pg_class c where c.oid = tg_relid;
  if current_user <> v_dueno
     and (to_jsonb(new) - c_sellos - c_anotaciones) is distinct from (to_jsonb(old) - c_sellos - c_anotaciones) then
    raise exception 'cambio_de_cuenta_no_permitido' using errcode = 'CV225';
  end if;
  return new;
end
$$;

comment on function identidad.revisar_cambio_de_cuenta() is 'Disparador de control.cuenta: quien no es el dueño de la tabla (las puertas de identidad) solo puede anotar que la cuenta tiene su app de códigos y qué aviso de privacidad se le mostró al nacer. Nadie quita la anotación de la app, y la versión del aviso se pone una sola vez, en la transacción que creó la cuenta. Así el permiso de cambiar la cuenta, que se da por tabla, no sirve para reactivar una cuenta suspendida ni para cambiarle el correo.';

-- ---------------------------------------------------------------------------
-- La puerta que anota la versión
-- ---------------------------------------------------------------------------
grant coddvisor_identidad to current_user with set true, inherit false;
grant create on schema identidad to coddvisor_identidad;

-- El servicio la llama con el id que devolvió identidad.registrar_cuenta, en la
-- misma transacción. Si la cuenta ya existía (no nació en esta transacción) o ya
-- tiene su versión, no anota nada: se puede repetir. Una cuenta que no existe
-- tampoco anota nada.
-- Firma «identidad_anotar_aviso_de_privacidad»: la cuenta y la versión.
create function identidad.anotar_aviso_de_privacidad(p_cuenta uuid, p_aviso_version text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform portero.exigir_firma_de_identidad('identidad_anotar_aviso_de_privacidad',
    array[uuid_send(p_cuenta), convert_to(p_aviso_version, 'UTF8')], p_vence, p_numero, p_firma);
  update control.cuenta c set aviso_version = p_aviso_version
  where c.id = p_cuenta and c.aviso_version is null and c.creado_en = now();
end
$$;

comment on function identidad.anotar_aviso_de_privacidad(uuid, text, bigint, integer, bytea) is 'Puerta: anota en la cuenta el aviso de privacidad que se le mostró al crearla (catálogo y versión). Solo en la misma transacción que la creó y si no tenía versión; si no, no anota nada. Se puede repetir.';

revoke all on function identidad.anotar_aviso_de_privacidad(uuid, text, bigint, integer, bytea) from public;
grant execute on function identidad.anotar_aviso_de_privacidad(uuid, text, bigint, integer, bytea) to coddvisor_app;

-- Ningún rol de la API de Supabase la ejecuta. Fuera de Supabase esos roles no
-- existen. Va antes de cambiar el dueño: en Supabase quien migra no es
-- superusuario y, con el dueño ya cambiado, no podría quitar estos permisos.
do $$
declare
  v_rol text;
begin
  foreach v_rol in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      execute format('revoke all on function identidad.anotar_aviso_de_privacidad(uuid, text, bigint, integer, bytea) from %I', v_rol);
    end if;
  end loop;
end
$$;

alter function identidad.anotar_aviso_de_privacidad(uuid, text, bigint, integer, bytea) owner to coddvisor_identidad;

-- ---------------------------------------------------------------------------
-- Al final
-- ---------------------------------------------------------------------------
revoke create on schema identidad from coddvisor_identidad;
revoke coddvisor_identidad from current_user;
