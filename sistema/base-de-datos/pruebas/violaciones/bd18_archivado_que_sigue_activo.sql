-- espera: BD-18
-- archivado_en agregado después de preparar la tabla, sin la regla que no deja
-- activa una fila archivada: el reporte contaría lo archivado.
alter table prueba.cosa add column archivado_en timestamptz;
comment on column prueba.cosa.archivado_en is 'Cuándo se archivó la cosa.';
