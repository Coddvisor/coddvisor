-- espera: BD-05
-- Lo mismo, escondido en una pieza interna que no corre con los permisos de su
-- dueño: llamada desde una puerta, igual se saltaría lo grave.
create function prueba.tiene_el_permiso() returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select identidad.actor_tiene_permiso('identidad.invitar', null, null) $$;
comment on function prueba.tiene_el_permiso() is 'Pieza interna de prueba que pregunta el permiso por su cuenta.';
revoke all on function prueba.tiene_el_permiso() from public;
