-- Un local olvidado no vuelve (plan de R21 de Talento, solicitud 3, T32, fila 28
-- y decisión 20; RF-TAL-16, RF-TAL-32): no pierde su fecha, no se vuelve a llenar
-- ni a activar, y nada de lo suyo cambia, por ninguna puerta. Es el
-- olvidado_no_cambia de BD-18. Está siempre encendido: tampoco lo salta quien
-- pasa a session_replication_role = replica.
--
-- Error propio: CV004, un cambio en un local olvidado.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function nucleo.local_olvidado_no_cambia() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  if (new.empresa_id, new.nombre, new.direccion, new.distrito, new.division_territorial, new.zona_horaria, new.estado,
      new.olvidado_en)
     is distinct from
     (old.empresa_id, old.nombre, old.direccion, old.distrito, old.division_territorial, old.zona_horaria, old.estado,
      old.olvidado_en) then
    raise exception 'Un local olvidado no cambia: para volver a tener uno, el negocio suma otro' using errcode = 'CV004';
  end if;
  return new;
end
$$;
revoke execute on function nucleo.local_olvidado_no_cambia() from public;
comment on function nucleo.local_olvidado_no_cambia() is 'Frena (CV004) todo cambio en un local olvidado: ni quitarle su fecha, ni volver a llenarlo, ni reactivarlo (RF-TAL-16, RF-TAL-32).';

create trigger olvidado_no_cambia before update on nucleo.establecimiento
  for each row when (old.olvidado_en is not null)
  execute function nucleo.local_olvidado_no_cambia();
alter table nucleo.establecimiento enable always trigger olvidado_no_cambia;
