-- espera: BD-18
-- Una regla de más sobre la columna: la fila no se puede eliminar, y la palabra
-- deja de significar lo mismo que en las demás tablas.
alter table prueba.cosa add constraint cosa_estado_sin_eliminar check (estado <> 'eliminado');
