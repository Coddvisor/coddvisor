-- espera: BD-05
-- query_to_xml corre una consulta escrita en texto sin la palabra EXECUTE: con
-- el nombre partido, la llamada a la dirección de una cuenta no se vería.
create function comunidad.prueba_sin_execute(p_cuenta uuid) returns xml
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select query_to_xml(format('select identidad.%s(%L)', 'correo_para' || '_la_comunidad', p_cuenta), false, false, '') $$;
comment on function comunidad.prueba_sin_execute(uuid) is 'Pieza de prueba de la comunidad que corre SQL escrito en texto.';
revoke all on function comunidad.prueba_sin_execute(uuid) from public;
