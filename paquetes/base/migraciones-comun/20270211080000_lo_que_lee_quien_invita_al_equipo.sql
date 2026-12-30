-- Lo que las puertas de identidad leen para invitar al equipo de Coddvisor (RF-TAL-52;
-- R44 de Talento, T23 y T29): cómo se llama cada rol en el catálogo de textos y en qué
-- orden va, y la zona horaria del país, para decir hasta qué día vale la invitación.
--
-- Va en una común porque la función y las dos tablas están en las dos bases: así las dos
-- dicen lo mismo. Solo leer: esos datos los siguen escribiendo las migraciones.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant select (clave_de_texto, orden) on control.rol_del_equipo to coddvisor_puertas_identidad;
grant select on nucleo.parametro_legal to coddvisor_puertas_identidad;
grant execute on function nucleo.parametro_vigente(text, text, date) to coddvisor_puertas_identidad;
