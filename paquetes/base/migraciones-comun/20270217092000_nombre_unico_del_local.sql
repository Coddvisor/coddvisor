-- R60 de Talento, T2 (RF-TAL-32). Dos locales activos de un negocio no llevan el
-- mismo nombre (nucleo.nombre_para_comparar). Uno quitado sí puede repetirlo: al
-- volver a activarlo, el índice lo frena.
--
-- Va en las dos bases porque la tabla es la misma. En la pública ya está: lo creó la
-- migración anterior, junto con la numeración de los que se repetían.
--
-- Errores propios: ninguno. La puerta que suma un local responde con su código
-- (CV490) en la base pública, con la migración que sigue; en la del ERP, donde
-- todavía nadie suma uno, con el 23505 de la tabla.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create unique index if not exists establecimiento_nombre_unico on nucleo.establecimiento
  (tenant_id, nucleo.nombre_para_comparar(nombre)) where estado = 'activo';
-- El nombre es personal: el índice tampoco deja muestras en las estadísticas (BD-17).
alter index nucleo.establecimiento_nombre_unico alter column 2 set statistics 0;
