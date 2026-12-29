-- R21 de Talento, solicitud 11, T119 (RF-TAL-14, RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 41 y decisión 27.
--
-- Cada vez que el equipo deja de dar por verificada la dirección de un local, un
-- disparador lo anota en control.acceso_retirado, en la misma transacción. Quitar la
-- marca siempre anexa una fila que dice que no: ahí lo ve. Verificarla no anota nada.
--
-- Va en su propio archivo: crear un disparador traba su tabla hasta confirmar, y con
-- dos tablas a la vez se cruzaría con una puerta que las toma en el otro orden.
--
-- No es «enable always»: la copia se carga con los disparadores apagados, y uno así
-- correría igual y anotaría otra vez lo que la copia ya trae anotado.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.anotar_direccion_revocada() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  perform control.anotar_acceso_retirado('direccion', new.establecimiento_id, 'revocada',
    (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$$;
comment on function empleo.anotar_direccion_revocada() is 'El disparador de control.direccion_verificada que anota en control.acceso_retirado que la dirección de un local dejó de darse por verificada (RF-TAL-14, RF-TAL-16): el negocio ya no puede citar ahí a quien postula por primera vez. Verificarla no anota nada.';
select nucleo.preparar_puerta('empleo.anotar_direccion_revocada()');
create trigger acceso_retirado after insert on control.direccion_verificada
  for each row when (not new.esta_verificada)
  execute function empleo.anotar_direccion_revocada();
