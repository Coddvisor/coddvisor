-- R21 de Talento, solicitud 4, T61 (RF-TAL-16, RNF-PRO-05). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 21 y decisiones 13 y 14.
--
-- El rol con que un flujo revisado de GitHub exporta la lista de olvidados y, al
-- restaurar una copia, vuelve a olvidar. Solo ejecuta esas cinco funciones: no lee
-- ninguna tabla. Quien entra con su clave y lo toma se crea en «Preparar la base
-- de Talento», como los demás (solicitud 5).
--
-- Errores propios: ninguno nuevo (CV028, si el rol ya existe con permisos de más).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Los roles son del clúster: se crea solo si falta, y si ya existe se exige que no
-- tenga permisos de más.
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'coddvisor_olvidos') then
    create role coddvisor_olvidos nologin nosuperuser nobypassrls nocreatedb nocreaterole;
  elsif exists (select 1 from pg_catalog.pg_roles r
                where r.rolname = 'coddvisor_olvidos'
                  and (r.rolsuper or r.rolbypassrls or r.rolcanlogin or r.rolcreatedb or r.rolcreaterole
                       or r.rolreplication
                       or exists (select 1 from pg_catalog.pg_auth_members a where a.member = r.oid)
                       or exists (select 1 from pg_catalog.pg_auth_members a
                                  where a.roleid = r.oid and a.member <> current_user::regrole)
                       or exists (select 1 from pg_catalog.pg_shdepend d
                                  where d.refclassid = 'pg_catalog.pg_authid'::regclass and d.refobjid = r.oid
                                    and d.dbid in (0, (select oid from pg_catalog.pg_database
                                                       where datname = pg_catalog.current_database()))))) then
    raise exception 'El rol coddvisor_olvidos ya existe con permisos de más' using errcode = 'CV028';
  end if;
end
$$;
comment on role coddvisor_olvidos is 'Con este rol corre el flujo que exporta la lista de olvidados y vuelve a olvidar al restaurar una copia (RF-TAL-16): ejecuta sus cinco funciones y nada más. No entra, no se salta la seguridad por fila y no tiene permisos sobre ninguna tabla.';

-- La lista que vive fuera de la base, con la misma forma que recibe volver a olvidar.
create function empleo.lista_de_olvidados()
returns table (id uuid, tipo text, huella text, como_quedo text, dia date)
language sql stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select o.id, o.tipo, o.resumen, null::text, (o.olvidado_en at time zone 'UTC')::date from control.olvido o
  union all
  select a.id, a.tipo, a.resumen, a.como_quedo, a.fecha_de_retiro from control.acceso_retirado a
  order by 1
$$;
comment on function empleo.lista_de_olvidados() is 'La lista que se guarda fuera de la base para poder volver a olvidar después de restaurar una copia (RF-TAL-16, RNF-PRO-05): cada olvido (cuenta o local) y cada acceso retirado (membresia, equipo, postulacion, entrevista o bloqueo), con el id de su entrada, la huella de lo olvidado, cómo quedó (solo en los accesos) y el día en UTC, en el orden en que se anotaron. Es la forma que recibe empleo.volver_a_olvidar. La huella es un dato personal seudónimo. La ejecuta solo el rol del flujo, coddvisor_olvidos.';
select nucleo.preparar_puerta('empleo.lista_de_olvidados()');

grant usage on schema empleo, identidad to coddvisor_olvidos;
grant execute on function
  empleo.lista_de_olvidados(),
  empleo.volver_a_olvidar(jsonb),
  empleo.olvidos_pendientes(jsonb, uuid, uuid),
  identidad.cerrar_todas_las_sesiones(),
  identidad.cancelar_invitaciones_pendientes()
  to coddvisor_olvidos;
