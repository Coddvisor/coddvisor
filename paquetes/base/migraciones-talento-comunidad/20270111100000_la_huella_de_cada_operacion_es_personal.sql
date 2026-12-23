-- contraer: cambia empleo.operacion.huella a su mismo tipo (text) solo para vaciar su resumen de pg_statistic (BD-17). No cambia ni reescribe ninguna fila.
--
-- La primera de tres migraciones, una por tabla, que marcan columnas con
-- datos de una persona que no tenían marca (plan de R21, fila 18 y decisión
-- 12). Con la marca, el inventario de datos personales las cuenta
-- (arquitectura/consultas/datos-personales.json). Las otras dos son
-- 20270111110000_la_huella_de_lo_que_pide_la_persona_es_personal.sql y
-- 20270111120000_el_resumen_del_olvido_es_personal.sql.
--
-- empleo.operacion.huella es el SHA-256 sin secreto de lo que pidió el
-- negocio (empleo.huella); en un mensaje, el texto que le escribió a la
-- persona. Sin secreto, quien adivina el texto confirma la huella. Firmarla
-- con el secreto de la base, como identidad.huella, queda para su propia
-- solicitud.
--
-- SET STATISTICS 0 impide el resumen que viene, pero no borra el que ANALYZE
-- ya guardó en la base real, con muestras de las huellas. Como en
-- 20270111090000_el_nombre_del_local_es_personal.sql (migraciones-comun):
-- PostgreSQL 17 no tiene pg_clear_attribute_stats y el «postgres» de Supabase
-- no puede borrar de pg_statistic; cambiar la columna a su mismo tipo borra su
-- fila de pg_statistic sin reescribir la tabla ni rehacer sus índices (BD-17).
-- Vuelve a comprobar las reglas de la columna: lee la tabla una vez, con ella
-- trabada. Con un millón de operaciones serían segundos; hoy son muchas menos,
-- y por eso se hace ahora. Lo comprueban pruebas/marcas-sin-resumen.test.ts
-- (PGlite) y, en la imagen de la base real,
-- aplicaciones/servidor/pruebas/carreras/marcas-sin-resumen-en-supabase.test.ts.
--
-- Una tabla por migración, y el migrador aplica cada una en su transacción:
-- así la migración nunca tiene trabada una tabla mientras espera otra.
-- empleo.retirar_postulacion toma empleo.operacion_de_persona antes que
-- empleo.operacion, y empleo.olvidar_persona_de las toma al revés: con las
-- tres en una transacción, cualquier orden cerraba un círculo con una de las
-- dos, y la base cortaba a la persona (revisión de concurrencia de R21;
-- aplicaciones/servidor/pruebas/carreras/huellas-con-trafico.test.ts).
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.operacion
  alter column huella type text,
  alter column huella set statistics 0;

comment on column empleo.operacion.huella is
  '[personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía en las de R2, que comparan su aviso. No lleva secreto: la de un mensaje confirma el texto que el negocio le escribió a la persona a quien lo adivine. Se vacía con la postulación (empleo.vaciar_postulacion).';
