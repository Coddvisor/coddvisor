-- espera: BD-05
-- Una puerta nueva pregunta el permiso con identidad.actor_tiene_permiso, sin
-- pasar por identidad.exigir_permiso: si el permiso es grave, se saltaría los
-- dos pasos y nada avisaría. Su dueño es el de las puertas de identidad y nadie
-- más la ejecuta, así que lo único que falta es esto.
create function prueba.dar_algo_grave() returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if not identidad.actor_tiene_permiso('identidad.administrar', null, null) then
    raise exception 'sin_permiso' using errcode = 'CV202';
  end if;
end
$$;
comment on function prueba.dar_algo_grave() is 'Puerta de prueba que pregunta el permiso por su cuenta.';
revoke all on function prueba.dar_algo_grave() from public;
alter function prueba.dar_algo_grave() owner to coddvisor_identidad;
