-- pg-boss se va (R9 de Talento, solicitud 2, T18; plan de R9, decisión 6).
-- Los trabajos de fondo pasaron a la cola de la base (pgmq y el esquema
-- cola, 20261226090000_pgmq.sql y 20261226100000_cola.sql), y el proceso de
-- pg-boss ya no existe. Su esquema, trabajos, queda vacío de uso: se quita.
--
-- Lo que no se toca:
--   - 20261211100000_trabajos.sql, sellada: el candado la sigue reconociendo
--     por su lista histórica (MIGRACIONES_DE_PROVEEDOR, candado.ts).
--   - El rol coddvisor_trabajos, que usan las funciones empleo.trabajo_*
--     (CV083) y la cola de la base.
--
-- Ninguna base real tiene trabajos de pg-boss: el monorepo todavía no migró
-- ninguna (plan de R9, decisión 6).
--
-- contraer: se quita el esquema trabajos de pg-boss, con todo lo suyo (sus tablas, su tipo, sus funciones y sus permisos); nada fuera de él depende de él (sin-pg-boss.test.ts y la foto del esquema).
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

drop schema trabajos cascade;
