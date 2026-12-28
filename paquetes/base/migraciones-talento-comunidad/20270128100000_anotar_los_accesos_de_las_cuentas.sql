-- R21 de Talento, solicitud 4, T54 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 37 y decisión 25.
--
-- Cada vez que una membresía, un rol o un lugar del equipo de Coddvisor deja de
-- dar acceso, un disparador lo anota en control.acceso_retirado, en la misma
-- transacción y venga de donde venga el cambio.
--
-- Va solo en la base pública (decisión 22): cada función suma su línea a
-- DERIVA_PERMITIDA. Ningún disparador es «enable always»: al cargar una copia
-- con los disparadores apagados no se anota nada de lo cargado.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function control.anotar_acceso_retirado(p_tipo text, p_fila uuid, p_como_quedo text, p_dia date) returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_resumen text := pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_fila::text, 'UTF8')), 'hex');
begin
  -- now() es el comienzo de la transacción: una entrada igual con ese mismo
  -- creado_en la anotó ella. Así volver a olvidar, que anota antes de quitar el
  -- acceso, no deja dos; y dos bajas, en dos transacciones, sí dejan dos.
  if exists (select 1 from control.acceso_retirado a
              where a.resumen = v_resumen and a.tipo = p_tipo and a.como_quedo = p_como_quedo
                and a.creado_en = pg_catalog.now()) then
    return;
  end if;
  insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro)
    values (nucleo.uuid_nuevo(), p_tipo, v_resumen, p_como_quedo, p_dia);
end
$$;
comment on function control.anotar_acceso_retirado(text, uuid, text, date) is 'Anota en control.acceso_retirado que una fila dejó de dar acceso (RF-TAL-16), por la huella de su id, cómo quedó y el día en UTC. Si la misma transacción ya anotó lo mismo, no lo anota otra vez. La llaman los disparadores de identidad, de control y de empleo, con el permiso de quien hizo el cambio. La aplicación no la ejecuta.';
revoke execute on function control.anotar_acceso_retirado(text, uuid, text, date) from public;
grant execute on function control.anotar_acceso_retirado(text, uuid, text, date) to coddvisor_puertas_identidad, coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- La membresía: suspendida o de baja
-- ---------------------------------------------------------------------------
create function identidad.anotar_membresia_retirada() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  perform control.anotar_acceso_retirado('membresia', new.id,
    -- Una fila que deja de estar activa no da acceso: vuelve a quedar de baja.
    case when new.estado = 'activo' and new.situacion = 'suspendida' then 'suspendida' else 'de_baja' end,
    (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$$;
comment on function identidad.anotar_membresia_retirada() is 'El disparador de identidad.membresia que anota en control.acceso_retirado que un integrante quedó suspendido o de baja (RF-TAL-16), por cualquier camino. Reactivar o invitar otra vez no anota nada ni borra lo anotado.';
select nucleo.preparar_puerta('identidad.anotar_membresia_retirada()');
create trigger acceso_retirado after update of situacion, estado on identidad.membresia
  for each row
  when (old.estado = 'activo'
        and ((new.situacion in ('suspendida', 'de_baja') and new.situacion is distinct from old.situacion)
             or (new.estado <> 'activo' and old.situacion <> 'de_baja')))
  execute function identidad.anotar_membresia_retirada();

-- ---------------------------------------------------------------------------
-- El rol: se archiva
-- ---------------------------------------------------------------------------
create function identidad.anotar_rol_retirado() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  perform control.anotar_acceso_retirado('membresia', new.membresia_id, 'sin_rol', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$$;
comment on function identidad.anotar_rol_retirado() is 'El disparador de identidad.asignacion que anota en control.acceso_retirado que a un integrante se le archivó un rol (RF-TAL-16), con la huella de su membresía: al restaurar una copia queda sin rol, y el dueño le vuelve a dar el suyo. También al darlo de baja, que archiva sus roles.';
select nucleo.preparar_puerta('identidad.anotar_rol_retirado()');
create trigger acceso_retirado after update of estado on identidad.asignacion
  for each row when (old.estado = 'activo' and new.estado <> 'activo')
  execute function identidad.anotar_rol_retirado();

-- ---------------------------------------------------------------------------
-- El lugar del equipo de Coddvisor: se cierra
-- ---------------------------------------------------------------------------
create function control.anotar_lugar_cerrado() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  -- Solo si daba acceso, o lo iba a dar, y deja de darlo o lo deja antes.
  if old.estado <> 'activo' or old.vigente_hasta <= pg_catalog.now() then
    return null;
  end if;
  if new.estado <> 'activo' then
    perform control.anotar_acceso_retirado('equipo', new.id, 'cerrado', (pg_catalog.now() at time zone 'UTC')::date);
  elsif new.vigente_hasta is not null and (old.vigente_hasta is null or new.vigente_hasta < old.vigente_hasta) then
    perform control.anotar_acceso_retirado('equipo', new.id, 'cerrado', (new.vigente_hasta at time zone 'UTC')::date);
  end if;
  return null;
end
$$;
comment on function control.anotar_lugar_cerrado() is 'El disparador de control.equipo_coddvisor que anota en control.acceso_retirado que un lugar del equipo de Coddvisor dejó de dar acceso (RF-TAL-16), con el día en UTC en que deja de valer: el de su vigente_hasta, que puede ser futuro, o el de hoy si sale de activo. Alargarlo, o tocar uno ya cerrado, no anota nada. Corre con el permiso de quien hizo el cambio: control no tiene rol de puertas.';
revoke execute on function control.anotar_lugar_cerrado() from public;
create trigger acceso_retirado after update of vigente_hasta, estado on control.equipo_coddvisor
  for each row execute function control.anotar_lugar_cerrado();
