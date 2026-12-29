-- R21 de Talento, solicitud 11, T119 (RF-TAL-16, RF-TAL-17). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 39 y decisión 26.
--
-- Cada vez que el equipo retira un aviso, un disparador lo anota en
-- control.acceso_retirado, en la misma transacción y venga de donde venga el cambio.
-- Sin el motivo: el id de un aviso es público, y la lista que sale de la base diría
-- de qué negocio es.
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

create function empleo.anotar_aviso_retirado() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  perform control.anotar_acceso_retirado('aviso', new.aviso_id, 'retirado', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$$;
comment on function empleo.anotar_aviso_retirado() is 'El disparador de control.revision_del_equipo que anota en control.acceso_retirado que el equipo retiró un aviso (RF-TAL-16, RF-TAL-17), sin decir por qué: el negocio dejó de leer a quienes postularon y de escribirles. Rechazar, aprobar o desestimar no anota nada.';
select nucleo.preparar_puerta('empleo.anotar_aviso_retirado()');
create trigger acceso_retirado after update of situacion on control.revision_del_equipo
  for each row when (new.situacion = 'retirada_por_el_equipo' and old.situacion <> 'retirada_por_el_equipo')
  execute function empleo.anotar_aviso_retirado();
-- Ninguna puerta crea un caso ya retirado, pero la base lo acepta: también se anota.
create trigger acceso_retirado_al_nacer after insert on control.revision_del_equipo
  for each row when (new.situacion = 'retirada_por_el_equipo')
  execute function empleo.anotar_aviso_retirado();
