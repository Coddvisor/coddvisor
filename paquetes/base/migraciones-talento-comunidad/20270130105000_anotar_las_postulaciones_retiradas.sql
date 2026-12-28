-- R21 de Talento, solicitud 4, T55 (RF-TAL-16, RF-TAL-13). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 37 y decisión 25.
--
-- Cada vez que una persona se retira de una postulación, un disparador lo anota en
-- control.acceso_retirado, en la misma transacción y venga de donde venga el cambio.
-- Las entrevistas canceladas y los bloqueos van en los dos archivos que siguen: crear
-- un disparador traba su tabla hasta confirmar, y con dos a la vez se cruzaría con
-- una puerta que las toma en el otro orden.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.anotar_postulacion_retirada() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  perform control.anotar_acceso_retirado('postulacion', new.id, 'retirada', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$$;
comment on function empleo.anotar_postulacion_retirada() is 'El disparador de empleo.postulacion que anota en control.acceso_retirado que la persona se retiró (RF-TAL-16). También cuando quita de su lista una que ya terminó: las dos cosas le quitan al negocio su copia y su celular.';
select nucleo.preparar_puerta('empleo.anotar_postulacion_retirada()');
create trigger acceso_retirado after update of situacion, quitada_en on empleo.postulacion
  for each row
  when ((new.situacion = 'retirada' and old.situacion <> 'retirada') or (new.quitada_en is not null and old.quitada_en is null))
  execute function empleo.anotar_postulacion_retirada();
