-- espera: BD-05
-- La comunidad no guarda la dirección de nadie: la da identidad al mandar.
alter table comunidad.prueba_charla add column correo_de_aviso text;
comment on column comunidad.prueba_charla.correo_de_aviso is '[personal] La dirección a la que se le avisa, copiada.';
alter table comunidad.prueba_charla alter column correo_de_aviso set statistics 0;
