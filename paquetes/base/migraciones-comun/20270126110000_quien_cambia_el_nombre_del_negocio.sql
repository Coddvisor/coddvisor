-- Quién puede cambiar el nombre de un negocio (RF-TAL-54; R46 de Talento, T4).
--
-- nucleo.tenant está en las dos bases, así que su permiso va en una común. Es de
-- una sola columna: la puerta que la escribe, identidad.cambiar_nombre_del_negocio,
-- vive solo en la base pública, donde el nombre nuevo espera al equipo.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant update (nombre) on nucleo.tenant to coddvisor_puertas_identidad;
