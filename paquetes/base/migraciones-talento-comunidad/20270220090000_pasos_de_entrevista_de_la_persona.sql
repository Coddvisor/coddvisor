-- R56 de Talento, T14 (RF-TAL-63). Plan: arquitectura/talento/rondas/r56-novedades.
--
-- Los pasos de entrevista que da la persona, por negocio y fecha: los lee empleo.noticias_del_negocio.
-- Va solo en su archivo: con los dos índices en una transacción, el equipo que retira un aviso a la vez, y toca
-- las mismas tablas al revés, recibía un error (BD-15).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create index postulacion_evento_de_la_persona_al_negocio on empleo.postulacion_evento (negocio_id, ocurrido_en desc)
  where quien = 'persona' and hacia in ('entrevista_aceptada', 'entrevista_cancelada') and estado = 'activo';
