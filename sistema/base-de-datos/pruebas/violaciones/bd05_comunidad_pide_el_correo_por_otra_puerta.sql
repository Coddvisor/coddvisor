-- espera: BD-05
-- La dirección de una cuenta la pide solo comunidad.tomar_correos, al entregar
-- los correos del día. Otra pieza que la pidiera, aunque sea interna, le daría
-- al servicio el correo de cualquier cuenta.
create function prueba.correo_de(p_cuenta uuid) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select identidad.correo_para_la_comunidad(p_cuenta) $$;
comment on function prueba.correo_de(uuid) is 'Pieza de prueba que pide la dirección de una cuenta por su cuenta.';
revoke all on function prueba.correo_de(uuid) from public;
