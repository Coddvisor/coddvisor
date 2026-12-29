-- R21 de Talento, solicitud 4, T55 (RF-TAL-16, RF-TAL-13). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 37 y decisión 25.
--
-- Cada vez que una entrevista se cancela, un disparador lo anota en
-- control.acceso_retirado, en la misma transacción y venga de donde venga el cambio.
--
-- Va en su propio archivo: crear un disparador traba su tabla hasta confirmar, y con
-- dos tablas a la vez se cruzaría con una puerta que las toma en el otro orden.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.anotar_entrevista_cancelada() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  perform control.anotar_acceso_retirado('entrevista', new.id, 'cancelada_por_' || new.lado_que_cancelo,
    (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$$;
comment on function empleo.anotar_entrevista_cancelada() is 'El disparador de empleo.entrevista que anota en control.acceso_retirado que una entrevista se canceló y de qué lado (RF-TAL-16): el negocio dejó de recibir el celular, y la persona, la dirección.';
select nucleo.preparar_puerta('empleo.anotar_entrevista_cancelada()');
create trigger acceso_retirado after update of situacion on empleo.entrevista
  for each row when (new.situacion = 'cancelada' and old.situacion <> 'cancelada')
  execute function empleo.anotar_entrevista_cancelada();
