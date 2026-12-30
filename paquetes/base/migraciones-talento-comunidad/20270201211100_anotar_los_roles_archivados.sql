-- R21 de Talento, solicitud 4, T54 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 37 y decisión 25.
--
-- Cada vez que a un integrante se le archiva un rol, un disparador lo anota en
-- control.acceso_retirado, en la misma transacción y venga de donde venga el cambio.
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
