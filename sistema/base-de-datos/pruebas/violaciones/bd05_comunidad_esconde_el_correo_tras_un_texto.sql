-- espera: BD-05
-- Un «--» dentro de un texto no es un comentario: lo que sigue en la línea es
-- una llamada de verdad, y se ve.
create function prueba.correo_escondido(p_cuenta uuid) returns text
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v text;
begin
  v := '--' || identidad.correo_para_la_comunidad(p_cuenta);
  return v;
end
$$;
comment on function prueba.correo_escondido(uuid) is 'Pieza de prueba que esconde la llamada detrás de un texto con dos guiones.';
revoke all on function prueba.correo_escondido(uuid) from public;
