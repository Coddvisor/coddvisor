-- contraer: cambia nucleo.establecimiento.nombre a su mismo tipo (text) solo para vaciar su resumen de pg_statistic (BD-17). No cambia ni reescribe ninguna fila.
--
-- El nombre del local es un dato de una persona: el de una microempresa suele
-- llevar el nombre de su dueña, como la razón social de una persona natural.
-- sistema/ ya lo marcaba (arquitectura/propuestas/datos-personales.md) y aquí
-- faltaba (plan de R21, fila 18 y decisión 12). Con esta marca, el inventario
-- de datos personales lo cuenta (arquitectura/consultas/datos-personales.json).
--
-- SET STATISTICS 0 impide el resumen que viene, pero no borra el que ANALYZE
-- ya guardó en la base real, con muestras de los nombres. PostgreSQL 17 no
-- tiene pg_clear_attribute_stats (llega en la 18), y el «postgres» de Supabase,
-- que migra, no es superusuario y no puede borrar de pg_statistic. Cambiar la
-- columna a su mismo tipo hace que PostgreSQL borre su fila de pg_statistic,
-- sin reescribir la tabla ni rehacer sus índices. Vuelve a comprobar la regla
-- establecimiento_nombre_presente: lee la tabla una vez, con ella trabada.
-- Unos cientos de locales hoy, decenas de miles con cien mil negocios: menos
-- de un segundo. Lo comprueban pruebas/marcas-sin-resumen.test.ts (PGlite, en
-- las dos bases) y, en la imagen de la base real,
-- aplicaciones/servidor/pruebas/carreras/marcas-sin-resumen-en-supabase.test.ts.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table nucleo.establecimiento
  alter column nombre type text,
  alter column nombre set statistics 0;

comment on column nucleo.establecimiento.nombre is
  '[personal] El nombre con que el dueño reconoce el local. El de una microempresa suele llevar el nombre de su dueña. Lo ven la persona citada a una entrevista en el local y el equipo que revisa la dirección; lo público no lo muestra.';
