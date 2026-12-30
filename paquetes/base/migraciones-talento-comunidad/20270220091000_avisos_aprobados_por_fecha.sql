-- R56 de Talento, T14 (RF-TAL-63). Plan: arquitectura/talento/rondas/r56-novedades.
--
-- Lo que el equipo aprobó, por negocio y fecha: lo lee empleo.noticias_del_negocio.
-- Va solo en su archivo: con los dos índices en una transacción, el equipo que retira un aviso a la vez, y toca
-- las mismas tablas al revés, recibía un error (BD-15).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create index revision_del_equipo_aprobadas on control.revision_del_equipo (negocio_id, resuelto_en desc)
  where situacion = 'aprobada' and estado = 'activo';
