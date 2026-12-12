-- espera: BD-10
-- El candado en modo réplica no corre en una sesión normal: el libro se puede editar.
alter table prueba.movimiento enable replica trigger inmutable;
