-- Valida la clave de control.sesion hacia su sistema, que
-- 20261222090000_acceso_al_sistema.sql agregó con «not valid» (revisión de base
-- de «Entrar con Google», 12-dic-2026). Va en su propia transacción: validar
-- recorre la tabla con un candado que no frena ni las lecturas ni las
-- escrituras, y la migración que agrega la columna ya soltó el suyo.
-- Toda sesión de antes es de Talento, que está en el catálogo: no falla.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '5min';

alter table control.sesion validate constraint sesion_sistema_fkey;
