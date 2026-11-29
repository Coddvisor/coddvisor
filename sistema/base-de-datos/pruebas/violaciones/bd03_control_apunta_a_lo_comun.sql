-- espera: BD-03
-- Una tabla de control apunta a una tabla común. La clave foránea traba la fila
-- apuntada cada vez que se escribe, y Postgres anota en ella qué transacción la
-- trabó: la aplicación, que lee lo común, vería cuándo escribió el plano de control.
alter table control.cupo_usado add column charla_id uuid references comunidad.prueba_charla (id);
comment on column control.cupo_usado.charla_id is 'Charla a la que apunta por error.';
