-- Los roles que crean las migraciones, con sus atributos y de quién heredan.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- rol coddvisor_app
create role coddvisor_app nologin inherit nobypassrls;

-- rol coddvisor_autenticacion
create role coddvisor_autenticacion nologin inherit nobypassrls;

-- rol coddvisor_libros
create role coddvisor_libros nologin inherit nobypassrls;

-- rol coddvisor_trabajos
create role coddvisor_trabajos nologin inherit nobypassrls;

-- Lo que recibe el rol que migra:
grant coddvisor_app to migrador with admin option;
grant coddvisor_autenticacion to migrador with admin option;
grant coddvisor_libros to migrador with admin option;
grant coddvisor_trabajos to migrador with admin option;
