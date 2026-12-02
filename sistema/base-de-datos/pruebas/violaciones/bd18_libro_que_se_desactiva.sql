-- espera: BD-18
-- Un libro solo se anexa: su estado no puede pasar a inactivo ni a eliminado.
alter table prueba.movimiento drop constraint movimiento_estado_valido;
alter table prueba.movimiento add constraint movimiento_estado_valido check (estado in ('activo', 'inactivo', 'eliminado'));
