-- R55 de Talento, T9 (RF-TAL-62, RF-TAL-47). Plan:
-- arquitectura/talento/rondas/r55-planes, decisión 4.
--
-- «Me interesa este plan», en la página de los planes, es un mensaje a Coddvisor
-- con este asunto. No se elige en «Escríbanos»: el servidor ya aparta los que no
-- son elegibles desde la entrega anterior. Pedirlo no cambia el plan de nadie.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into empleo.asunto_de_mensaje (codigo, clave_de_texto, orden, es_elegible)
values ('otro_plan', 'talento.planes.asunto', 6, false);
