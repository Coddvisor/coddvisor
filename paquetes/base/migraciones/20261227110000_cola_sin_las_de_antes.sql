-- contraer: las funciones de cola sin el intento (20261226100000_cola.sql) dejan que termine, reintente o abandone un mensaje quien ya no lo tiene. Nadie las llama: las reemplazan las de 20261226110000_cola_por_intento.sql.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

drop function cola.terminar(bigint, jsonb);
drop function cola.reintentar(bigint, integer);
drop function cola.abandonar(bigint);
