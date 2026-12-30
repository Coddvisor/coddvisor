-- R55 de Talento, T2 (RF-TAL-47, RF-TAL-62). Plan:
-- arquitectura/talento/rondas/r55-planes, decisión 4.
--
-- Pedir otro plan va a ser un mensaje a Coddvisor con su propio asunto, que se
-- ofrece solo en la página de los planes y no en la lista de «Escríbanos». Aquí
-- llega la columna que lo separa; el asunto, en la entrega siguiente, cuando el
-- servidor ya sepa apartarlo. Los que hay se eligen, como hasta hoy.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.asunto_de_mensaje add column es_elegible boolean not null default true;
comment on column empleo.asunto_de_mensaje.es_elegible is 'Si sale en la lista de «Escríbanos». El que no, lo ofrece otra pantalla; la cola del equipo lo nombra igual (RF-TAL-47). Los activos viajan en los catálogos públicos, se elijan o no.';
