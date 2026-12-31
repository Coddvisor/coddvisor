-- El CV a toques, su propio tipo de página en el contador de visitas (R17 de
-- Talento, T13; RF-TAL-29 y RF-TAL-24).
--
-- Se cuenta que alguien abrió /cv, una vez al entrar: nunca en qué pregunta va
-- ni qué respondió. Solo agrega una fila al catálogo. Las visitas de antes de
-- esta fila quedan en «otra», donde se contaron; y si la web llega antes que
-- esta migración, la base sigue contándolas ahí.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into empleo.tipo_de_pagina (codigo, clave_de_texto, orden, es_el_resto, vigente_desde) values
  ('cv', 'talento.equipo.paginas.cv', 7, false, timestamptz '2026-12-30 00:00:00+00');

comment on column empleo.tipo_de_pagina.codigo is 'El código estable del tipo de página: portada, avisos, aviso, para_negocios, publicar_aviso, cv (el CV a toques, RF-TAL-29) u otra.';
