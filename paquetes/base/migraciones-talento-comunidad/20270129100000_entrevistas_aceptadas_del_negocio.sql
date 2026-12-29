-- R51 de Talento, T4 (RF-TAL-58). Plan:
-- arquitectura/talento/rondas/r51-inicio-del-negocio.
--
-- El índice con que el Inicio del negocio busca sus próximas entrevistas: sin él,
-- la puerta recorre todas las que el negocio tuvo alguna vez.
--
-- Va solo, en su propia transacción: junto al cambio de empleo.politica, tomaría
-- las dos tablas a la vez, y quien cancela una entrevista las pide al revés.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create index entrevista_aceptada_del_negocio on empleo.entrevista (negocio_id, inicia_en)
  where situacion = 'aceptada' and estado = 'activo';
