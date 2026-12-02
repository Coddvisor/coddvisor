-- espera: BD-18
-- Sin valor inicial, quien crea la fila tiene que acordarse de decir activo.
alter table prueba.cosa alter column estado drop default;
