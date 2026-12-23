-- Lo que la empresa necesita para corregir su identificador y para recibir la
-- razón social de la consulta (RF-TAL-02 y RF-TAL-04; R29 de Talento, T5 y T8).
--
-- nucleo.empresa está en las dos bases, así que su forma y sus permisos van en
-- una común. Las puertas que escriben viven solo en la base pública.
--
-- La columna nace vacía y sin valor por defecto: no reescribe la tabla.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table nucleo.empresa add column razon_social_mirada_en timestamptz;
comment on column nucleo.empresa.razon_social_mirada_en is 'Cuándo se anotó la razón social de la consulta del país: la primera vez que se miró este identificador, o la última en que cambió. Con razon_social vacía, se miró y no se pudo leer. Vacía hasta la primera mirada.';

grant update (identificador_tributario, razon_social, razon_social_mirada_en)
  on nucleo.empresa to coddvisor_puertas_identidad;
grant select on nucleo.empresa to coddvisor_puertas_nucleo;
grant update (razon_social, razon_social_mirada_en) on nucleo.empresa to coddvisor_puertas_nucleo;
