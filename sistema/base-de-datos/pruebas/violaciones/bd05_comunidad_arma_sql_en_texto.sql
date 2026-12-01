-- espera: BD-05
-- Una función de la comunidad que arma SQL en texto: así una llamada a la
-- dirección de una cuenta pasaría sin que el verificador la vea.
create function comunidad.prueba_armar(p_nombre text) returns text
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v text;
begin
  execute format('select %s(null)', p_nombre) into v;
  return v;
end
$$;
comment on function comunidad.prueba_armar(text) is 'Pieza de prueba de la comunidad que arma SQL en texto.';
revoke all on function comunidad.prueba_armar(text) from public;
