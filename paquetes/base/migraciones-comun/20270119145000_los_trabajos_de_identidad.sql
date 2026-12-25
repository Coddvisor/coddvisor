-- Los trabajos de fondo pueden llamar a una puerta de identidad (RF-TAL-55; R47
-- de Talento, T12). Hasta hoy todos eran de empleo.
--
-- Usar el esquema no da ninguna función ni ninguna tabla: cada puerta para los
-- trabajos se da aparte. Va en una común porque el esquema está en las dos bases.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant usage on schema identidad to coddvisor_trabajos;
