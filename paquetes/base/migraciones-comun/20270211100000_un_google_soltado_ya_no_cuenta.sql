-- Un Google soltado ya no cuenta como de nadie (RF-TAL-01, RF-TAL-55; R47 de
-- Talento, T42, decisión 12).
--
-- El identificador de Google era único entre todas las filas, también las
-- eliminadas: uno soltado no se podía volver a sumar. Ahora es único entre las
-- que siguen, como ya lo era «una cuenta tiene un solo Google».
--
-- Es más permisiva que la de antes: ninguna fila de hoy la incumple, y el
-- programa de antes sigue funcionando.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create unique index proveedor_cuenta_un_google_en_una_cuenta on control.proveedor_cuenta (proveedor, id_en_proveedor)
  where estado <> 'eliminado';
-- contraer: el índice nuevo cuida lo mismo entre las que siguen.
alter table control.proveedor_cuenta drop constraint proveedor_cuenta_unica;
