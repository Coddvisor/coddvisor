-- La pantalla de Mi perfil a toques ya está en la web (R45 de Talento, T21;
-- RF-TAL-53 y RF-TAL-08): rige el texto que dice todo lo que se envía, y el tope
-- de oficios baja a 5.
--
-- El texto (talento.consentimiento.v2) y la web que lo sabe decir salieron antes,
-- con la solicitud 1. Quien aceptó la versión 1 no envía nada de lo nuevo, y lo ya
-- enviado no cambia. Quien ya tenía más de 5 oficios los conserva.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into empleo.consentimiento_version (numero, clave_de_texto, vigente_desde, incluye_lo_elegido)
  values (2, 'talento.consentimiento.v2', pg_catalog.now(), true);

insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.oficios_del_perfil', '2026-12-28', 5, 'RF-TAL-53, decidido por FA el 23-dic-2026');
