-- R21 de Talento, solicitud 4, T55 (RF-TAL-16, RF-TAL-13). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 37 y decisión 25.
--
-- Cada vez que una persona bloquea a un negocio, un disparador lo anota en
-- control.acceso_retirado, en la misma transacción.
--
-- Va en su propio archivo: crear un disparador traba su tabla hasta confirmar, y con
-- dos tablas a la vez se cruzaría con una puerta que las toma en el otro orden.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.anotar_bloqueo() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_postulacion uuid;
begin
  -- Una entrada por cada postulación suya a ese negocio, no solo por la que usó
  -- para bloquearlo: si esa es posterior a la copia, la copia la trae sin ella, y
  -- con cualquiera de las otras se vuelve a poner el bloqueo.
  for v_postulacion in
    select x.id from (select new.postulacion_id as id
                      union
                      select p.id from empleo.postulacion p
                       where p.cuenta_id = new.cuenta_id and p.negocio_id = new.negocio_id) x
     where x.id is not null
     order by x.id
  loop
    perform control.anotar_acceso_retirado('bloqueo', v_postulacion, 'bloqueado', (pg_catalog.now() at time zone 'UTC')::date);
  end loop;
  return null;
end
$$;
comment on function empleo.anotar_bloqueo() is 'El disparador de empleo.bloqueo que anota en control.acceso_retirado que una persona bloqueó a un negocio (RF-TAL-13, RF-TAL-16), con la huella de cada postulación suya a ese negocio: la lista no puede llevar su cuenta ni el negocio, y una copia puede no tener la postulación desde la que lo bloqueó.';
select nucleo.preparar_puerta('empleo.anotar_bloqueo()');
create trigger acceso_retirado after insert on empleo.bloqueo
  for each row execute function empleo.anotar_bloqueo();
