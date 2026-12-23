-- contraer: cambia empleo.operacion_de_persona.huella a su mismo tipo (text) solo para vaciar su resumen de pg_statistic (BD-17). No cambia ni reescribe ninguna fila.
--
-- La segunda de tres migraciones, una por tabla; el porqué de la forma y de
-- ir una por tabla está en 20270111100000_la_huella_de_cada_operacion_es_personal.sql.
--
-- empleo.operacion_de_persona.huella es el SHA-256 sin secreto de lo que
-- pidió la persona (empleo.huella), que lleva su celular, su fecha de
-- nacimiento o sus mensajes: quien adivina el dato confirma la huella.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.operacion_de_persona
  alter column huella type text,
  alter column huella set statistics 0;

comment on column empleo.operacion_de_persona.huella is
  '[personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía al olvidarla. No lleva secreto, y lo pedido lleva el celular, la fecha de nacimiento o los mensajes de la persona: confirma el dato a quien lo adivine.';
