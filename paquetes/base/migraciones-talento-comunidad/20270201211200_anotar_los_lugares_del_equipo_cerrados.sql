-- R21 de Talento, solicitud 4, T54 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 37 y decisión 25.
--
-- Cada vez que un lugar del equipo de Coddvisor deja de dar acceso, un disparador
-- lo anota en control.acceso_retirado, en la misma transacción y venga de donde
-- venga el cambio.
--
-- Va solo en la base pública (decisión 22): su función suma su línea a
-- DERIVA_PERMITIDA. Va en su propio archivo: crear un disparador traba su tabla
-- hasta confirmar, y con dos tablas a la vez se cruzaría con una puerta que las
-- toma en el otro orden.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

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
