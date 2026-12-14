-- Los roles que crean las migraciones, con sus atributos y de quién heredan.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- rol coddvisor_app
create role coddvisor_app nologin inherit nobypassrls;

-- rol coddvisor_autenticacion
create role coddvisor_autenticacion nologin inherit nobypassrls;

-- rol coddvisor_libros
create role coddvisor_libros nologin inherit nobypassrls;

-- rol coddvisor_puertas_configuracion: Dueño de las puertas de configuracion (los módulos de cada negocio). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.
create role coddvisor_puertas_configuracion nologin inherit nobypassrls;

-- rol coddvisor_puertas_contabilidad: Dueño de las puertas de contabilidad (contabilizar y revertir). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.
create role coddvisor_puertas_contabilidad nologin inherit nobypassrls;

-- rol coddvisor_puertas_empleo: Dueño de las puertas de empleo (avisos, postulaciones, la cola del equipo). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.
create role coddvisor_puertas_empleo nologin inherit nobypassrls;

-- rol coddvisor_puertas_identidad: Dueño de las puertas de identidad (cuentas, negocios, integrantes). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.
create role coddvisor_puertas_identidad nologin inherit nobypassrls;

-- rol coddvisor_puertas_nucleo: Dueño de las puertas del núcleo y del portero. No entra, no se salta la seguridad por fila y no borra; solo lee lo que piden el portero y el contexto.
create role coddvisor_puertas_nucleo nologin inherit nobypassrls;

-- rol coddvisor_puertas_terceros: Dueño de las puertas de terceros. No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.
create role coddvisor_puertas_terceros nologin inherit nobypassrls;

-- rol coddvisor_puertas_tesoreria: Dueño de las puertas de tesorería (los medios de cobro). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.
create role coddvisor_puertas_tesoreria nologin inherit nobypassrls;

-- rol coddvisor_trabajos
create role coddvisor_trabajos nologin inherit nobypassrls;

-- Lo que recibe el rol que migra:
grant coddvisor_app to migrador with admin option;
grant coddvisor_autenticacion to migrador with admin option;
grant coddvisor_libros to migrador with admin option;
grant coddvisor_puertas_configuracion to migrador with admin option;
grant coddvisor_puertas_configuracion to migrador;
grant coddvisor_puertas_contabilidad to migrador with admin option;
grant coddvisor_puertas_contabilidad to migrador;
grant coddvisor_puertas_empleo to migrador with admin option;
grant coddvisor_puertas_empleo to migrador;
grant coddvisor_puertas_identidad to migrador with admin option;
grant coddvisor_puertas_identidad to migrador;
grant coddvisor_puertas_nucleo to migrador with admin option;
grant coddvisor_puertas_nucleo to migrador;
grant coddvisor_puertas_terceros to migrador with admin option;
grant coddvisor_puertas_terceros to migrador;
grant coddvisor_puertas_tesoreria to migrador with admin option;
grant coddvisor_puertas_tesoreria to migrador;
grant coddvisor_trabajos to migrador with admin option;

-- Los permisos sobre la base:
grant connect on database to public;
grant connect, create, temporary on database to migrador;
