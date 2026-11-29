-- espera: BD-05
-- Una puerta nueva pregunta el permiso sin nombrar identidad.actor_tiene_permiso:
-- une la asignación de quien actúa con identidad.permiso_de_rol, como hace el
-- portero para el soporte. No mira si el permiso es grave, así que un dueño con
-- un solo paso haría lo grave y nada avisaría (revisión del 28-nov-2026). Su
-- dueño es el de las puertas de identidad y nadie más la ejecuta, así que lo
-- único que falta es esto.
create function prueba.dar_algo_grave_por_la_tabla() returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if not exists (
       select 1
       from identidad.asignacion a
       join identidad.permiso_de_rol p on p.rol_codigo = a.rol_codigo
       where a.tenant_id = (select nucleo.tenant_actual())
         and a.membresia_id = (select nucleo.actor_actual())
         and a.archivado_en is null
         and p.permiso_codigo = 'identidad.administrar') then
    raise exception 'sin_permiso' using errcode = 'CV202';
  end if;
end
$$;
comment on function prueba.dar_algo_grave_por_la_tabla() is 'Puerta de prueba que pregunta el permiso leyendo la tabla por su cuenta.';
revoke all on function prueba.dar_algo_grave_por_la_tabla() from public;
alter function prueba.dar_algo_grave_por_la_tabla() owner to coddvisor_identidad;
