-- contraer: cambia control.olvido.resumen a su mismo tipo (text) solo para vaciar su resumen de pg_statistic (BD-17). No cambia ni reescribe ninguna fila.
--
-- La tercera de tres migraciones, una por tabla; el porqué de la forma y de
-- ir una por tabla está en 20270111100000_la_huella_de_cada_operacion_es_personal.sql.
--
-- control.olvido.resumen es el SHA-256 sin secreto del id de la cuenta
-- olvidada. Una integrante olvidada conserva su cuenta con su nombre y su
-- correo (identidad.olvidar_cuenta): quien lee la lista y control.cuenta, o
-- tiene una copia, calcula la huella de cada cuenta y sabe quién pidió que la
-- olviden y cuándo. Es un dato personal seudónimo (decisión 12 del plan de
-- R21). La lista solo se anexa y el resumen no se vacía al olvidar: es lo que
-- deja el olvido para volver a olvidar al restaurar una copia.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table control.olvido
  alter column resumen type text,
  alter column resumen set statistics 0;

comment on column control.olvido.resumen is
  '[personal] SHA-256 en hexadecimal del id de la cuenta olvidada. Es un dato personal seudónimo: una integrante olvidada conserva su cuenta con su nombre y su correo (identidad.olvidar_cuenta), y quien lee esta lista y control.cuenta, o tiene una copia, calcula la huella de cada cuenta y sabe quién pidió que la olviden y cuándo.';
