-- contraer: cambia empleo.operacion.huella, empleo.operacion_de_persona.huella y control.olvido.resumen a su mismo tipo (text) solo para vaciar su resumen de pg_statistic (BD-17). No cambia ni reescribe ninguna fila.
--
-- Tres columnas con datos de una persona que no tenían marca (plan de R21,
-- fila 18 y decisión 12). Con ella, el inventario de datos personales las
-- cuenta (arquitectura/consultas/datos-personales.json).
-- - Las dos huellas de operación de empleo son el SHA-256 sin secreto de lo
--   pedido (empleo.huella). Lo que pide la persona lleva su celular, su fecha
--   de nacimiento o sus mensajes; lo que pide el negocio, el texto que le
--   escribió. Sin secreto, quien adivina el dato confirma la huella. Firmarlas
--   con el secreto de la base, como identidad.huella, queda para su propia
--   solicitud.
-- - control.olvido.resumen es el SHA-256 sin secreto del id de la cuenta
--   olvidada. Una integrante olvidada conserva su cuenta con su nombre y su
--   correo (identidad.olvidar_cuenta): quien lee la lista y control.cuenta, o
--   tiene una copia, calcula la huella de cada cuenta y sabe quién pidió que
--   la olviden y cuándo. Es un dato personal seudónimo.
--
-- SET STATISTICS 0 impide el resumen que viene, pero no borra el que ANALYZE
-- ya guardó en la base real, con muestras de las huellas. Como en
-- 20270111090000_el_nombre_del_local_es_personal.sql (migraciones-comun):
-- PostgreSQL 17 no tiene pg_clear_attribute_stats y el «postgres» de Supabase
-- no puede borrar de pg_statistic; cambiar la columna a su mismo tipo borra su
-- fila de pg_statistic sin reescribir la tabla ni rehacer sus índices. Vuelve
-- a comprobar las reglas de cada columna (las de la huella válida, la del
-- olvido y la del resumen): lee cada tabla una vez, con ella trabada. Con un
-- millón de operaciones serían unos segundos; hoy son muchas menos, y por eso
-- se hace ahora. Lo comprueban pruebas/marcas-sin-resumen.test.ts (PGlite) y,
-- en la imagen de la base real,
-- aplicaciones/servidor/pruebas/carreras/marcas-sin-resumen-en-supabase.test.ts.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.operacion
  alter column huella type text,
  alter column huella set statistics 0;
alter table empleo.operacion_de_persona
  alter column huella type text,
  alter column huella set statistics 0;
alter table control.olvido
  alter column resumen type text,
  alter column resumen set statistics 0;

comment on column empleo.operacion.huella is
  '[personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía en las de R2, que comparan su aviso. No lleva secreto: la de un mensaje confirma el texto que el negocio le escribió a la persona a quien lo adivine. Se vacía con la postulación (empleo.vaciar_postulacion).';
comment on column empleo.operacion_de_persona.huella is
  '[personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía al olvidarla. No lleva secreto, y lo pedido lleva el celular, la fecha de nacimiento o los mensajes de la persona: confirma el dato a quien lo adivine.';
comment on column control.olvido.resumen is
  '[personal] SHA-256 en hexadecimal del id de la cuenta olvidada. Es un dato personal seudónimo: una integrante olvidada conserva su cuenta con su nombre y su correo (identidad.olvidar_cuenta), y quien lee esta lista y control.cuenta, o tiene una copia, calcula la huella de cada cuenta y sabe quién pidió que la olviden y cuándo.';
