-- espera: BD-05
-- En plural y en una lista de texto, sigue siendo guardar direcciones.
alter table comunidad.prueba_charla add column correos_de_aviso text[];
comment on column comunidad.prueba_charla.correos_de_aviso is '[personal] Las direcciones a las que se les avisa, copiadas.';
alter table comunidad.prueba_charla alter column correos_de_aviso set statistics 0;
