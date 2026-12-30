-- Qué planes traen las cifras de cada aviso de Talento (RF-TAL-61; R54, T3). Plan:
-- arquitectura/talento/rondas/r54-contratados-y-cifras, decisión 7.
--
-- Mientras un plan no se pueda contratar, los tres las traen (FA, 29-dic-2026). Al
-- ponerlos a la venta, otra migración deja en 0 el que no.
--
-- Va en una común porque configuracion.derecho está en las dos bases, con las mismas
-- filas (BD-15, regla 6). La base del ERP la recibe y nadie la lee ahí.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into configuracion.derecho (plan_codigo, clave, valor) values
  ('gratis', 'talento.cifras_del_aviso', 1),
  ('contrata_seguido', 'talento.cifras_del_aviso', 1),
  ('varias_sedes', 'talento.cifras_del_aviso', 1);
