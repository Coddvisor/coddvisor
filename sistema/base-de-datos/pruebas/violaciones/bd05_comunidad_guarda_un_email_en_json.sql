-- espera: BD-05
-- Con otro nombre y en JSON, sigue siendo guardar una dirección.
alter table comunidad.prueba_charla add column emails jsonb;
comment on column comunidad.prueba_charla.emails is '[personal] Las direcciones a las que se les avisa, en JSON.';
alter table comunidad.prueba_charla alter column emails set statistics 0;
